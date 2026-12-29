import { allowMethods, handleApiError, HttpError, readJsonBody, sendJson } from './_lib/http.js';
import { getCatalog, startStoreCheckout, storeOrderStatus } from './_lib/store.js';

// store.onwan.link, no session: GET the catalogue; POST { action: checkout | status, ... }.
export default async function handler(req: any, res: any) {
  if (!allowMethods(req, res, ['GET', 'POST'])) return;
  try {
    if (req.method === 'GET') { sendJson(res, 200, await getCatalog()); return; }
    const body = await readJsonBody(req);
    if (body.action === 'checkout') sendJson(res, 200, await startStoreCheckout(body, req));
    else if (body.action === 'status') sendJson(res, 200, await storeOrderStatus(body));
    else throw new HttpError(400, 'إجراء غير معروف.');
  } catch (error) {
    if ((error as any)?.code === '42P01') handleApiError(res, new HttpError(503, 'المتجر قيد التجهيز.', 'store_schema_required'));
    else handleApiError(res, error);
  }
}
