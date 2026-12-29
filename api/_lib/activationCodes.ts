import crypto from 'node:crypto';
import type { PoolClient } from 'pg';
import { alertOwner } from './alerts.js';
import { pool } from './db.js';
import { sendNoticeEmail } from './email.js';
import { HttpError } from './http.js';
import { getEnv } from './runtime.js';
import { audit, requireText, type Handler } from './admin.js';
import { ACTIVATION_ALPHABET, ACTIVATION_LENGTH, cleanActivationCode, formatActivationCode, isActivationCode } from '../../shared/activationCode.js';

// Activation codes from the Salla shop (needs database/phase52 and phase53).
type Queryable = Pick<PoolClient, 'query'>;
type CodeRow = { id: string; code: string; used_at: string | null; revoked_at: string | null; email: string | null };

const newCode = () => Array.from({ length: ACTIVATION_LENGTH }, () => ACTIVATION_ALPHABET[crypto.randomInt(ACTIVATION_ALPHABET.length)]).join('');

// A code that already exists is skipped and another is drawn in its place.
export async function makeActivationCodes(db: Queryable, count: number, batch: string, from: { staffId?: string | null; storeOrderId?: string }) {
  const made: string[] = [];
  for (let round = 0; made.length < count && round < 10; round += 1) {
    const fresh = new Set<string>();
    while (fresh.size < count - made.length) fresh.add(newCode());
    // The store column (phase54) is written only for shop orders, so Salla codes keep working before it.
    const rows = await db.query(from.storeOrderId
      ? 'insert into activation_codes (code, batch, store_order_id) select unnest($1::text[]), $2, $3 on conflict (code) do nothing returning code'
      : 'insert into activation_codes (code, batch, created_by) select unnest($1::text[]), $2, $3 on conflict (code) do nothing returning code',
    [[...fresh], batch, from.storeOrderId ?? from.staffId ?? null]);
    made.push(...rows.rows.map(row => row.code as string));
  }
  return made;
}

// Owner, 28 Dec 2026: six wrong tries, then a quarter of an hour. Six characters
// are short enough to guess from many addresses at once, so all wrong tries
// together have a ceiling too.
const MAX_ATTEMPTS = 6;
const MAX_ATTEMPTS_ALL = 200;
const WINDOW_MINUTES = 15;

// The address is kept only as a keyed hash, never as it is.
export function visitorKey(req: any) {
  const ip = String(req?.headers?.['cf-connecting-ip'] ?? 'local');
  return `ip:${crypto.createHmac('sha256', getEnv('SESSION_SECRET') ?? '').update(ip).digest('hex').slice(0, 40)}`;
}

// Each try is counted before the code is looked up, so many at once cannot slip
// past the limit. A right code removes its own mark.
async function limited<T>(who: string, attempt: () => Promise<T>) {
  const { rows: [mark] } = await pool.query("insert into login_failures (scope, identifier) values ('activation', $1) returning id", [who]);
  const forget = () => pool.query('delete from login_failures where id = $1', [mark.id]);
  const { rows: [recent] } = await pool.query(
    `select count(*) filter (where identifier = $1)::int as mine, count(*)::int as everyone,
            ceil(extract(epoch from (min(failed_at) filter (where identifier = $1) + make_interval(mins => $2) - now())) / 60)::int as wait
     from login_failures where scope = 'activation' and failed_at > now() - make_interval(mins => $2)`, [who, WINDOW_MINUTES]);
  if (recent.mine > MAX_ATTEMPTS) {
    await forget();
    throw new HttpError(429, `محاولات كثيرة. جرّب بعد ${Math.max(1, recent.wait)} دقيقة، أو تواصل معنا.`, 'activation_locked');
  }
  if (recent.everyone > MAX_ATTEMPTS_ALL) {
    await forget();
    await alertOwner('activation.guessing', 'محاولات كثيرة لتخمين رموز سلة', new Error(`${MAX_ATTEMPTS_ALL}+ wrong codes in ${WINDOW_MINUTES} minutes`)).catch(() => undefined);
    throw new HttpError(429, 'إدخال الرموز متوقف قليلًا. جرّب بعد ربع ساعة، أو تواصل معنا.', 'activation_locked');
  }
  const result = await attempt();
  await forget();
  return result;
}

const invalid = () => new HttpError(400, 'الرمز غير صحيح. تأكد منه وجرّب مرة ثانية.', 'activation_invalid');
function usable(row: CodeRow | undefined) {
  if (!row || row.revoked_at) throw invalid();
  if (row.used_at) throw new HttpError(409, 'هذا الرمز مستخدم من قبل. إذا فعّلت صفحتك به، سجّل دخولك.', 'activation_used');
  return row;
}

async function find(raw: unknown, db: Queryable, lock = false): Promise<CodeRow | undefined> {
  const clean = cleanActivationCode(raw);
  if (!isActivationCode(clean)) return undefined;
  return (await db.query(`select id, code, used_at, revoked_at, email from activation_codes where code = $1${lock ? ' for update' : ''}`, [clean])).rows[0];
}

// The welcome screen: can this code still be used? Nothing is spent here; only
// the first time it was entered is kept.
export function checkActivationCode(raw: unknown, who: string) {
  return limited(who, async () => {
    const row = usable(await find(raw, pool));
    await pool.query('update activation_codes set entered_at = coalesce(entered_at, now()) where id = $1', [row.id]);
    // The buyer started before: the chat asks for the same email to go on.
    return { ok: true, started: Boolean(row.email) };
  });
}

const otherEmail = () => new HttpError(409, 'هذا الرمز مرتبط ببريد ثاني. اكتب البريد اللي بدأت فيه.', 'activation_bound');

// Owner, 29 Dec 2026: support hears once about each code accepted for an email.
// Never throws: the buyer goes on even when the mail service is down.
export async function notifyCodeAccepted(code: string, email: string) {
  const shown = formatActivationCode(code);
  const sent = await sendNoticeEmail(getEnv('SUPPORT_EMAIL') || 'support@onwan.link', `كود سلة مقبول: ${shown}`, [
    'عميل أدخل كود سلة، وتم قبوله وربطه ببريده.',
    `الكود: ${shown}`,
    `بريد العميل: ${email}`,
    `الوقت: ${new Date().toLocaleString('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short' })} (بتوقيت الرياض)`,
    'تفاصيله في الإدارة: «أكواد التفعيل».',
  ], `salla-code-accepted:${code}`);
  if (!sent) console.error('[salla-code] support notice was not sent');
}

// The buyer has just proved this email: from here on the code is theirs alone.
export async function bindActivationCode(raw: unknown, email: string, who: string) {
  const accepted = await limited(who, async () => {
    const row = usable(await find(raw, pool));
    // Only the request that ties the code gets a row here, so a return visit or
    // two requests at once cannot notify twice.
    const first = await pool.query(`update activation_codes set email = $2, entered_at = coalesce(entered_at, now())
      where id = $1 and email is null and used_at is null and revoked_at is null`, [row.id, email]);
    if (first.rowCount) return row.code;
    const again = await pool.query('select 1 from activation_codes where id = $1 and email = $2 and used_at is null and revoked_at is null', [row.id, email]);
    if (!again.rowCount) throw otherEmail();
    return null;
  });
  if (accepted) await notifyCodeAccepted(accepted, email);
}

// The checkout's code box takes both kinds. Anything shaped like a shop code is
// counted here, so an account cannot guess freely; when it is not one of ours
// (or phase52 has not run) it goes on to the discount codes, still counted.
const NOT_OURS = Symbol('not a shop code');
export async function isShopCode(raw: unknown, who: string) {
  if (!isActivationCode(cleanActivationCode(raw))) return false;
  try {
    await limited(who, async () => {
      const row = await find(raw, pool).catch(error => { if (error?.code === '42P01') return undefined; throw error; });
      if (!row) throw NOT_OURS;
      usable(row);
    });
    return true;
  } catch (error) { if (error === NOT_OURS) return false; throw error; }
}

// The answer to a finished activation can be lost on the way; asking again is not an error.
export async function spentByUser(raw: unknown, userId: string) {
  if (!isActivationCode(cleanActivationCode(raw))) return false;
  return Boolean((await pool.query('select 1 from activation_codes where code = $1 and user_id = $2 and used_at is not null', [cleanActivationCode(raw), userId]).catch(() => null))?.rowCount);
}

// Inside the activation's own transaction: the row lock lets one account win.
export async function spendActivationCode(client: Queryable, raw: unknown, userId: string) {
  const row = usable(await find(raw, client, true));
  if (row.email && !(await client.query('select 1 from users where id = $1 and email = $2', [userId, row.email])).rowCount) throw otherEmail();
  await client.query('update activation_codes set entered_at = coalesce(entered_at, now()), used_at = now(), user_id = $2 where id = $1', [row.id, userId]);
  return { code: row.code, wasBound: Boolean(row.email) };
}

export const activationAdminHandlers: Record<string, Handler> = {
  'activationCodes.create': {
    access: 'manager',
    run: async (params, staff) => {
      const batch = requireText(params.batch, 'اكتب اسمًا للدفعة.', 2).slice(0, 80);
      const count = Number(params.count);
      if (!Number.isInteger(count) || count < 1 || count > 500) throw new HttpError(400, 'العدد من 1 إلى 500.');
      const made = (await makeActivationCodes(pool, count, batch, { staffId: staff.id })).length;
      await audit(staff, 'activationCodes.create', { type: 'activation_codes', id: batch, label: `${batch} (${made})` });
      return { made };
    },
  },
  'activationCodes.list': {
    access: 'manager',
    run: async () => ({
      codes: (await pool.query(`select a.id, a.code, a.batch, a.created_at as "createdAt", a.entered_at as "enteredAt",
          a.used_at as "usedAt", a.revoked_at as "revokedAt", a.user_id as "userId", a.email, cn.username
        from activation_codes a left join customer_names cn on cn.user_id = a.user_id
        order by coalesce(a.used_at, a.entered_at) desc nulls last, a.created_at desc, a.code limit 2000`)).rows
        .map(row => ({ ...row, code: formatActivationCode(row.code) })),
    }),
  },
  'activationCodes.revoke': {
    access: 'manager',
    run: async (params, staff) => {
      const row = (await pool.query('update activation_codes set revoked_at = now() where id = $1 and used_at is null and revoked_at is null returning id, batch', [String(params.id ?? '')])).rows[0];
      if (!row) throw new HttpError(409, 'الرمز مستخدم أو ملغى من قبل.');
      await audit(staff, 'activationCodes.revoke', { type: 'activation_codes', id: row.id, label: row.batch });
      return { ok: true };
    },
  },
};
