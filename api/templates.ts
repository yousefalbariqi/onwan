import { runTemplateAction } from './_lib/pageTemplates.js';
import { requireUser } from './_lib/session.js';
import { allowMethods, handleApiError, HttpError, readJsonBody, sendJson } from './_lib/http.js';

// The template gallery for signed-in customers (moved from the removed nonprofit endpoint).
export default async function handler(req: any, res: any) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    const user = await requireUser(req, res); if (!user) return;
    const body = await readJsonBody(req);
    if (!String(body.action ?? '').startsWith('templates.')) throw new HttpError(400, 'إجراء غير معروف.');
    sendJson(res, 200, await runTemplateAction(body.action, body));
  } catch (error) { handleApiError(res, error); }
}
