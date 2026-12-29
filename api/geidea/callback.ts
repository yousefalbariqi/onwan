import { allowMethods, handleApiError, sendJson } from '../_lib/http.js';
import { handleGeideaCallback } from '../_lib/geidea.js';
import { handleStoreCallback } from '../_lib/store.js';

// Geidea posts here when an order reaches a final state. The body is only a hint:
// handleGeideaCallback re-reads the order from Geidea before anything is published.
export default async function handler(req:any,res:any) {
  if(!allowMethods(req,res,['POST'])) return;
  try {
    let body:any=req.body;
    if(typeof req.text==='function') body=JSON.parse(await req.text() || '{}');
    // A subscription or a shop order: each one ignores a reference that is not its own.
    await handleGeideaCallback(body);
    await handleStoreCallback(body);
    sendJson(res,200,{received:true});
  } catch(error) { handleApiError(res,error); }
}
