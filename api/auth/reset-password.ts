import { assertHuman } from '../_lib/turnstile.js';
import { getAccountSummary, normalizeEmail } from '../_lib/account.js';
import { createSessionToken } from '../_lib/auth.js';
import { pool } from '../_lib/db.js';
import { allowMethods, handleApiError, HttpError, readJsonBody, sendJson } from '../_lib/http.js';
import { codeFailure, consumeCode, issueCode } from '../_lib/otp.js';
import { ensurePageForUser, getPageDataByUserId } from '../_lib/page.js';
import { hashPassword, validatePassword } from '../_lib/password.js';
import { getBannedMessage } from '../_lib/session.js';
import { PHONE_HINT, normalizeSaudiMobile } from '../../shared/accountRules.js';

// ACCT-06: one-time code to the registered email, then a new password.
//   { action: 'request', email }
//   { action: 'confirm', email, code, password }
export default async function handler(req: any, res: any) {
  if (!allowMethods(req, res, ['POST'])) {
    return;
  }

  try {
    const body = await readJsonBody(req);
    const email = normalizeEmail(body.email);

    if (!email) {
      throw new HttpError(400, 'البريد الإلكتروني مطلوب.');
    }

    const userResult = await pool.query<{ id: string; status: string; phone: string | null }>(
      'select id, status, phone from users where email = $1 limit 1',
      [email],
    );

    const user = userResult.rows[0];

    if (body.action === 'request') {
      await assertHuman(req, body); // REQ-020
      // Same answer whether or not the email is registered — including when
      // the code could not be issued (cooldown, mail failure) — so the form
      // cannot be used to probe which emails have accounts.
      if (user && user.status === 'active') {
        try {
          await issueCode(email, 'reset_password', 'رمز استعادة كلمة المرور في عنوان:');
        } catch (error) {
          if (!(error instanceof HttpError)) {
            console.error('Failed to send password reset code:', error);
          }
        }
      }

      sendJson(res, 200, { message: 'إن كان البريد مسجلًا لدينا فسيصلك رمز الاستعادة خلال لحظات.' });
      return;
    }

    if (body.action !== 'confirm') {
      throw new HttpError(400, 'طلب غير صالح.');
    }

    const password = String(body.password ?? '');
    const passwordError = validatePassword(password);

    if (passwordError) {
      throw new HttpError(400, passwordError);
    }

    // The first sign-in of a chat account also sets its backup phone.
    const phone = body.phone ? normalizeSaudiMobile(String(body.phone)) : null;
    if (body.phone && !phone) throw new HttpError(400, PHONE_HINT);
    if (user && !user.phone && !phone) throw new HttpError(400, 'أدخل رقم جوال احتياطي.', 'phone_required');

    if (!user || !(await consumeCode(email, 'reset_password', String(body.code ?? '')))) {
      throw await codeFailure(email, 'reset_password');
    }

    if (user.status === 'banned') {
      throw new HttpError(403, getBannedMessage(), 'banned');
    }

    // Receiving the code proves ownership of the mailbox as well.
    const updated = await pool.query<{ session_version: number }>(
      `update users
       set password_hash = $2, phone = coalesce($3, phone), session_version = session_version + 1, email_verified_at = coalesce(email_verified_at, now()), updated_at = now()
       where id = $1 returning session_version`,
      [user.id, hashPassword(password), phone],
    ).catch((error: any) => {
      if (error?.code === '23505') throw new HttpError(409, 'رقم الجوال مسجل بحساب آخر.', 'phone_taken');
      throw error;
    });

    await ensurePageForUser(user.id);

    sendJson(res, 200, {
      token: createSessionToken(user.id, email, undefined, updated.rows[0].session_version),
      pageData: await getPageDataByUserId(user.id),
      account: await getAccountSummary(user.id),
    });
  } catch (error) {
    handleApiError(res, error);
  }
}
