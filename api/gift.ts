import { checkActivationCode, visitorKey } from './_lib/activationCodes.js';
import { runGiftAction } from './_lib/gifts.js';
import { allowMethods, handleApiError, HttpError, readJsonBody, sendJson } from './_lib/http.js';

// Gift pages, the recipient's side (no session): POST { action: open | sendCode | claim, token, ... }.
// Shop codes, before there is an account: POST { action: checkCode, code }.
export default async function handler(req: any, res: any) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    const body = await readJsonBody(req);
    if (body.action === 'checkCode') { sendJson(res, 200, await checkActivationCode(body.code, visitorKey(req))); return; }
    sendJson(res, 200, await runGiftAction(String(body.action ?? ''), body));
  } catch (error) {
    if ((error as any)?.code === '42P01') handleApiError(res, new HttpError(503, 'هذه الخدمة تحتاج تهيئة قاعدة البيانات (phase46 وphase52).', 'gift_schema_required'));
    else handleApiError(res, error);
  }
}
