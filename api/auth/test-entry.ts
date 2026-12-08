import crypto from 'node:crypto';
import { getAccountSummary } from '../_lib/account.js';
import { createSessionToken } from '../_lib/auth.js';
import { pool } from '../_lib/db.js';
import { allowMethods, handleApiError, HttpError, readJsonBody, sendJson } from '../_lib/http.js';
import { ensurePageForUser, getPageDataByUserId } from '../_lib/page.js';
import { getEnv } from '../_lib/runtime.js';
import { openCreationDraft } from './creation-email.js';

// Owner's test entry (secret /x-lab page). It skips only the mailbox code and,
// on checkout, the money; every other step runs the real code. Accounts it makes
// use the reserved @onwan.test domain so they can be found and removed later.
export const TEST_EMAIL_DOMAIN = '@onwan.test';
export const isTestEmail = (email: unknown) => typeof email === 'string' && email.endsWith(TEST_EMAIL_DOMAIN);

function assertKey(given: unknown) {
  const key = getEnv('TEST_ENTRY_KEY');
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(key ?? '');
  // No key configured, or a wrong one: the endpoint does not exist.
  if (!key || key.length < 16 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new HttpError(404, 'غير موجود.');
}

export default async function handler(req: any, res: any) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    const body = await readJsonBody(req);
    assertKey(body.key);
    if (body.action === 'check') { sendJson(res, 200, { ok: true }); return; }
    if (body.action === 'new') {
      // Same result as a verified creation code, for a fresh test mailbox.
      const email = `t${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}${TEST_EMAIL_DOMAIN}`;
      const key = typeof body.clientKey === 'string' && /^[a-f0-9-]{36}$/i.test(body.clientKey) ? body.clientKey : undefined;
      sendJson(res, 200, await openCreationDraft(email, key)); return;
    }
    if (body.action === 'existing') {
      const user = (await pool.query(
        `select u.id, u.email, u.session_version from users u
         where u.email like $1 and u.status = 'active'
           and exists(select 1 from subscriptions s where s.user_id = u.id and s.status = 'active' and s.expires_at > now())
         order by u.created_at desc limit 1`, ['%' + TEST_EMAIL_DOMAIN])).rows[0];
      if (!user) throw new HttpError(404, 'ما فيه حساب تجريبي مشترك بعد. جرّب «مستخدم جديد» وكمّل حتى الدفع التجريبي أولًا.', 'no_test_account');
      await ensurePageForUser(user.id);
      sendJson(res, 200, {
        token: createSessionToken(user.id, user.email, undefined, user.session_version),
        pageData: await getPageDataByUserId(user.id),
        account: await getAccountSummary(user.id),
      });
      return;
    }
    throw new HttpError(400, 'طلب غير معروف.');
  } catch (error) { handleApiError(res, error); }
}
