import { runGiftAction } from './_lib/gifts.js';
import { allowMethods, handleApiError, HttpError, readJsonBody, sendJson } from './_lib/http.js';

// Gift pages, the recipient's side (no session): POST { action: open | sendCode | claim, token, ... }.
export default async function handler(req: any, res: any) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    const body = await readJsonBody(req);
    sendJson(res, 200, await runGiftAction(String(body.action ?? ''), body));
  } catch (error) {
    if ((error as any)?.code === '42P01') handleApiError(res, new HttpError(503, 'الصفحات المُهداة تحتاج تهيئة قاعدة البيانات (phase46).', 'gift_schema_required'));
    else handleApiError(res, error);
  }
}
