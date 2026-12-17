import crypto from 'node:crypto';
import { pool } from './db.js';
import { HttpError } from './http.js';
import { createSessionToken } from './auth.js';
import { normalizeEmail, startFreeTrial } from './account.js';
import { isValidEmailAddress } from '../../shared/accountRules.js';
import { codeFailure, consumeCode, issueCode, OTP_RESEND_SECONDS } from './otp.js';
import { assertNotLocked, clearFailures, recordFailure } from './loginGuard.js';
import { ensurePageForUser, savePageData, validatePartnerPageDraft } from './page.js';
import { reserveUsername, validateUsername } from './username.js';
import { audit, requireText, type Handler, type Staff } from './admin.js';

// Gift pages (owner, 12 Dec 2026; needs database/phase46-gift-pages.sql).
// An employee prepares a page in the chat and gets a link /c/<token> to send.
// The recipient picks the page address and an email (verified by a code); that
// creates their account, starts the free 30-day trial and publishes the page.
// The token is the only key: long, random, used once.

const newToken = () => crypto.randomBytes(18).toString('base64url');

async function giftByToken(token: unknown) {
  const value = String(token ?? '');
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(value)) throw new HttpError(404, 'الرابط غير صحيح.', 'gift_not_found');
  const row = (await pool.query('select * from gift_pages where token = $1', [value])).rows[0];
  if (!row || row.revoked_at) throw new HttpError(404, 'هذا الرابط لم يعد متاحًا.', 'gift_not_found');
  return row;
}

export const giftAdminHandlers: Record<string, Handler> = {
  'gifts.create': {
    access: 'staff',
    run: async (params, staff: Staff) => {
      const label = requireText(params.label, 'اكتب لمن هذه الصفحة (ملاحظة داخلية).', 2).slice(0, 120);
      const pageData = validatePartnerPageDraft(params.pageData);
      if (!pageData.name) throw new HttpError(400, 'الصفحة تحتاج اسمًا.');
      const token = newToken();
      const row = (await pool.query('insert into gift_pages (token, label, page_json, created_by) values ($1,$2,$3::jsonb,$4) returning id',
        [token, label, JSON.stringify(pageData), staff.id])).rows[0];
      await audit(staff, 'gifts.create', { type: 'gift', id: row.id, label });
      return { id: row.id, path: `/c/${token}` };
    },
  },
  'gifts.list': {
    access: 'staff',
    run: async () => {
      const rows = (await pool.query(`
        select g.id, g.token, g.label, g.created_at, g.first_opened_at, g.last_opened_at, g.open_count, g.claimed_at, g.revoked_at,
               g.user_id, s.name as staff_name, cn.username, g.page_json->>'name' as page_name
        from gift_pages g
        left join staff s on s.id = g.created_by
        left join customer_names cn on cn.user_id = g.user_id
        order by g.created_at desc limit 500`)).rows;
      return {
        gifts: rows.map(row => ({
          id: row.id, label: row.label, pageName: row.page_name, staffName: row.staff_name,
          createdAt: row.created_at, firstOpenedAt: row.first_opened_at, lastOpenedAt: row.last_opened_at,
          openCount: row.open_count, claimedAt: row.claimed_at, revokedAt: row.revoked_at,
          userId: row.user_id, username: row.username,
          path: row.claimed_at || row.revoked_at ? null : `/c/${row.token}`,
        })),
      };
    },
  },
  'gifts.revoke': {
    access: 'staff',
    run: async (params, staff) => {
      const row = (await pool.query('update gift_pages set revoked_at = now() where id = $1 and claimed_at is null and revoked_at is null returning id, label', [String(params.id ?? '')])).rows[0];
      if (!row) throw new HttpError(409, 'الرابط مستلم أو ملغى من قبل.');
      await audit(staff, 'gifts.revoke', { type: 'gift', id: row.id, label: row.label });
      return { ok: true };
    },
  },
};

// The recipient's side: POST /api/gift { action, token, ... }.
export async function runGiftAction(action: string, body: any) {
  if (action === 'open') {
    const gift = await giftByToken(body.token);
    if (gift.claimed_at) return { claimed: true };
    await pool.query('update gift_pages set open_count = open_count + 1, first_opened_at = coalesce(first_opened_at, now()), last_opened_at = now() where id = $1', [gift.id]);
    return { pageData: gift.page_json };
  }

  const gift = await giftByToken(body.token);
  if (gift.claimed_at) throw new HttpError(409, 'هذي الصفحة استُلمت من قبل.', 'gift_claimed');
  const email = normalizeEmail(body.email);
  if (!isValidEmailAddress(email)) throw new HttpError(400, 'أدخل بريدًا إلكترونيًا صحيحًا.');

  if (action === 'sendCode') {
    if ((await pool.query('select 1 from users where email = $1', [email])).rowCount) {
      throw new HttpError(409, 'هذا البريد مرتبط بحساب في عنوان. استخدم بريدًا آخر.', 'account_exists');
    }
    await issueCode(email, 'gift_claim', 'رمز استلام صفحتك في عنوان:');
    return { retryAfter: OTP_RESEND_SECONDS };
  }

  if (action !== 'claim') throw new HttpError(400, 'إجراء غير معروف.');
  const validation = validateUsername(String(body.username ?? ''));
  if (!validation.valid) throw new HttpError(409, validation.reason ?? 'الاسم غير صالح.', 'username_invalid');
  if (!/^\d{4}$/.test(String(body.code ?? ''))) throw new HttpError(400, 'أدخل رمز التحقق من 4 أرقام.');
  await assertNotLocked('gift_claim', email);
  if (!(await consumeCode(email, 'gift_claim', String(body.code)))) {
    await recordFailure('gift_claim', email);
    throw await codeFailure(email, 'gift_claim');
  }
  await clearFailures('gift_claim', email);

  const client = await pool.connect();
  let userId: string;
  try {
    await client.query('begin');
    const locked = (await client.query('select * from gift_pages where id = $1 and claimed_at is null and revoked_at is null for update', [gift.id])).rows[0];
    if (!locked) throw new HttpError(409, 'هذي الصفحة استُلمت من قبل.', 'gift_claimed');
    userId = (await client.query<{ id: string }>('insert into users (email, phone, password_hash, email_verified_at) values ($1, null, null, now()) returning id', [email])).rows[0].id;
    await reserveUsername(client, userId, validation.normalized);
    await ensurePageForUser(userId, client);
    await savePageData(userId, { ...locked.page_json, username: validation.normalized }, { client });
    await startFreeTrial(userId, client);
    await client.query('update gift_pages set claimed_at = now(), user_id = $2 where id = $1', [gift.id, userId]);
    await client.query('commit');
  } catch (error: any) {
    await client.query('rollback');
    if (error?.code === '23505') {
      if (String(error.constraint ?? '').includes('username')) throw new HttpError(409, 'هذا الرابط حُجز للتو. اختر رابطًا آخر.', 'username_taken');
      throw new HttpError(409, 'هذا البريد مرتبط بحساب في عنوان. استخدم بريدًا آخر.', 'account_exists');
    }
    throw error;
  } finally { client.release(); }
  return { token: createSessionToken(userId, email), username: validation.normalized };
}
