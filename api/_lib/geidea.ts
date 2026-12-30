import { alertOwner } from './alerts.js';
// Geidea Checkout v2 (Saudi PGW). The browser only ever receives a session id;
// a payment counts only after the server re-reads the order from Geidea itself.
import { pool } from './db.js';
import { HttpError } from './http.js';
import { getEnv, requestRuntime } from './runtime.js';
import { getPlans, getAccountSummary, activateSubscription } from './account.js';
import { getPageDataByUserId, savePageData } from './page.js';
import { purgePublicPage } from './publicCache.js';
import { subscriptionPlanTotal } from '../../shared/subscriptionCheckout.js';
import type { SessionUser } from './session.js';

export function geideaConfig() {
  const publicKey = getEnv('GEIDEA_PUBLIC_KEY'); const apiPassword = getEnv('GEIDEA_API_PASSWORD');
  if (!publicKey || !apiPassword) return null;
  return {
    publicKey, apiPassword,
    environment: getEnv('GEIDEA_ENVIRONMENT') === 'live' ? 'live' as const : 'test' as const,
    apiBase: getEnv('GEIDEA_API_BASE') || 'https://api.ksamerchant.geidea.net',
    hppBase: getEnv('GEIDEA_HPP_BASE') || 'https://www.ksamerchant.geidea.net',
    returnOrigin: getEnv('GEIDEA_RETURN_ORIGIN') || 'https://onwan.link',
    callbackOrigin: getEnv('GEIDEA_CALLBACK_ORIGIN') || 'https://onwan.link',
  };
}
export const geideaEnabled = () => geideaConfig() !== null;
function requireConfig() { const c = geideaConfig(); if (!c) throw new HttpError(503, 'الدفع الإلكتروني غير مفعّل حاليًا.', 'payment_not_configured'); return c; }

const amountText = (value: number) => value.toFixed(2);
async function hmacBase64(key: string, data: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(data)));
  let bin = ''; for (const b of sig) bin += String.fromCharCode(b); return btoa(bin);
}
function timestamp() { // "Y/m/d H:i:s" in UTC, as in Geidea's sample
  const d = new Date(); const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}/${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
}
const auth = (c: NonNullable<ReturnType<typeof geideaConfig>>) => 'Basic ' + btoa(`${c.publicKey}:${c.apiPassword}`);

// Opens a payment session for one of our orders. Shared with the shop (store.ts). null: Geidea refused.
export async function createGeideaSession(input: { amount: number; reference: string; email?: string; returnUrl?: string; express?: boolean }): Promise<string | null> {
  const c = requireConfig();
  const ts = timestamp(); const amountStr = amountText(input.amount);
  const signature = await hmacBase64(c.apiPassword, `${c.publicKey}${amountStr}SAR${input.reference}${ts}`);
  const response = await fetch(`${c.apiBase}/payment-intent/api/v2/direct/session`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: auth(c) },
    body: JSON.stringify({
      amount: Number(amountStr), currency: 'SAR', timestamp: ts, merchantReferenceId: input.reference, signature,
      callbackUrl: `${c.callbackOrigin}/api/geidea/callback`,
      ...(input.returnUrl ? { returnUrl: input.returnUrl } : {}),
      language: 'ar', paymentOperation: 'Pay',
      // Embedded in our pay sheet: one-step simple shape (card fields + pay, no address step), no Geidea logo, white header like our sheet, no extra fields or receipt page.
      // Geidea allows only these options (no button/font colors). merchant.name must be Latin.
      appearance: { merchant: { name: 'Onwan' }, showEmail: false, showAddress: false, showPhone: false, receiptPage: false, styles: { hideGeideaLogo: true, headerColor: '#FFFFFF', hppProfile: 'simple' } },
      customer: { email: input.email },
      ...(input.express ? { expressCheckouts: [{ wallet: 'apple-pay', label: 'Apple Pay' }] } : {}),
    }),
  });
  const body: any = await response.json().catch(() => null);
  const sessionId = body?.session?.id;
  if (response.ok && body?.responseCode === '000' && sessionId) return sessionId;
  console.error('[geidea] create session failed', response.status, body?.responseCode, body?.detailedResponseCode, body?.detailedResponseMessage);
  return null;
}
export function geideaPages(sessionId: string, fullPage: boolean) {
  const c = requireConfig();
  return { scriptUrl: `${c.hppBase}/hpp/geideaCheckout.min.js`, ...(fullPage ? { checkoutUrl: `${c.hppBase}/hpp/checkout/?${sessionId}` } : {}) };
}

// What Geidea itself says about an order: paid only when it is ours and for the frozen amount.
export async function readGeideaOrder(geideaOrderId: string, ours: { id: string; amount: unknown; currency: string }) {
  const c = requireConfig();
  if (!/^[0-9a-f-]{36}$/i.test(geideaOrderId)) return null;
  const response = await fetch(`${c.apiBase}/pgw/api/v1/direct/order/${geideaOrderId}`, { headers: { authorization: auth(c) } });
  const body: any = await response.json().catch(() => null);
  const o = body?.order;
  if (!response.ok || !o || String(o.merchantReferenceId).toLowerCase() !== ours.id) return null;
  const paid = String(o.status).toLowerCase() === 'success' && String(o.detailedStatus ?? '').toLowerCase() === 'paid';
  const failed = ['failed', 'cancelled', 'expired'].includes(String(o.status).toLowerCase());
  if (paid && (amountText(Number(o.amount)) !== amountText(Number(ours.amount)) || o.currency !== ours.currency)) {
    console.error('[geidea] amount mismatch', ours.id); return null;
  }
  // Which step an unfinished payment stopped at; no buyer details.
  if (!paid) console.warn('[geidea] not paid', ours.id, String(o.status), String(o.detailedStatus ?? ''));
  return { paid, failed, isTest: Boolean(o.isTest) };
}

// Geidea's ids for one of our references, for a buyer who paid and never came back.
export async function findGeideaOrders(reference: string): Promise<string[]> {
  const c = requireConfig();
  const response = await fetch(`${c.apiBase}/pgw/api/v1/direct/order?MerchantReferenceId=${reference}`, { headers: { authorization: auth(c) }, signal: AbortSignal.timeout(8000) });
  const body: any = await response.json().catch(() => null);
  const list: any[] = Array.isArray(body?.orders) ? body.orders : Array.isArray(body) ? body : body?.order ? [body.order] : [];
  return list.filter(o => o?.orderId && String(o.merchantReferenceId ?? '').toLowerCase() === reference).map(o => String(o.orderId));
}

// A partner's customer pays that partner's fixed sale price (getPlans reads the referral).
// Monthly (owner, 11 Dec 2026): the monthly price with its general discount, stored as plan 'monthly'.
async function planTotal(userId: string, plan: 'annual' | 'monthly') {
  const plans = await getPlans(userId);
  const total = subscriptionPlanTotal(plans, plan);
  if (total === null || total <= 0) throw new HttpError(409, 'لم يُحدد سعر الاشتراك بعد.');
  return total;
}

export async function startGeideaCheckout(params: any, user: SessionUser) {
  // Express: Geidea's own Apple Pay button, which opens the Apple Pay sheet straight away.
  const express = params?.express === 'apple-pay';
  const c = requireConfig();
  // Price lookup runs alongside the checks below instead of before them (each DB round trip is slow).
  const plan: 'annual' | 'monthly' = params?.plan === 'monthly' ? 'monthly' : 'annual';
  const amountPromise = planTotal(user.id, plan); amountPromise.catch(() => undefined);
  const client = await pool.connect(); let order: any; let amount: number;
  try {
    await client.query('begin');
    // One round trip for every precondition (was five separate queries).
    const check = (await client.query(`select u.account_kind, u.email_verified_at, u.status,
        exists(select 1 from subscriptions where user_id = u.id and status = 'active' and plan <> 'trial' and expires_at > now()) as active, -- a trial may upgrade (11 Dec 2026)
        exists(select 1 from geidea_orders where user_id = u.id and status in ('paid','publication_failed')) as paid,
        (select username from customer_names where user_id = u.id) as name,
        r.sale_annual, r.floor_annual, p.status as partner_status, r.user_id is not null as referred
      from users u
      left join partner_referrals r on r.user_id = u.id and r.converted_order_id is null
      left join partners p on p.id = r.partner_id
      where u.id = $1 for update of u`, [user.id])).rows[0];
    if (!check || check.status !== 'active' || !check.email_verified_at || check.account_kind === 'nonprofit') throw new HttpError(403, 'أكمل حسابك وتأكيد بريدك قبل الدفع.');
    if (check.active) throw new HttpError(409, 'اشتراكك فعّال بالفعل.');
    // Partner customers use this same path. Check the partner before charging: activation
    // records the partner's commission and refuses a stopped partner, which must not happen after payment.
    if (check.referred && (check.partner_status !== 'active' || check.sale_annual == null || check.floor_annual == null)) throw new HttpError(409, 'عرض الشريك غير متاح حاليًا. تواصل مع الإدارة.');
    if (plan === 'monthly' && check.referred) throw new HttpError(409, 'عرض الشريك للاشتراك السنوي فقط.');
    if (check.paid) throw new HttpError(409, 'تم استلام دفعتك ونعمل على نشر صفحتك. لا تدفع مرة ثانية.');
    const page = (await client.query('select status,draft_json,draft_saved_at from pages where user_id=$1 for update', [user.id])).rows[0];
    const data = page?.draft_json ?? await getPageDataByUserId(user.id, client);
    const name = check.name;
    if (!page || page.status === 'suspended' || !name || !data?.name?.trim() || data.editorForm) throw new HttpError(409, 'أكمل صفحتك واختر رابطها واحفظها قبل الدفع.');
    amount = await amountPromise;
    if (typeof params?.expectedTotal !== 'number' || !Number.isFinite(params.expectedTotal) || params.expectedTotal !== amount) {
      throw new HttpError(409, 'تغير السعر. راجع المبلغ الجديد واضغط الدفع مرة أخرى.', 'price_changed');
    }
    // The plan column (phase44) is written only for monthly, so annual keeps working before the migration.
    order = (await client.query(plan === 'monthly'
      ? `insert into geidea_orders(user_id,environment,amount,page_json,draft_saved_at,username,plan) values($1,$2,$3,$4::jsonb,$5,$6,'monthly') returning *`
      : `insert into geidea_orders(user_id,environment,amount,page_json,draft_saved_at,username) values($1,$2,$3,$4::jsonb,$5,$6) returning *`,
      [user.id, c.environment, amount, JSON.stringify(data), page.draft_saved_at, name])).rows[0];
    await client.query('commit');
  } catch (error) { await client.query('rollback'); throw error; } finally { client.release(); }

  const sessionId = await createGeideaSession({
    amount, reference: order.id, email: user.email ?? undefined, express,
    returnUrl: c.returnOrigin.startsWith('https://') ? `${c.returnOrigin}/payment/success?geidea=${order.id}` : undefined,
  });
  if (!sessionId) {
    await pool.query("update geidea_orders set status='failed',updated_at=now() where id=$1", [order.id]);
    throw new HttpError(502, 'تعذر فتح صفحة الدفع الآن. لم يُخصم أي مبلغ؛ حاول مرة أخرى.');
  }
  await pool.query('update geidea_orders set session_id=$2,updated_at=now() where id=$1', [order.id, sessionId]);
  // Geidea's full payment page (stable, and the bank's verification page works there). It returns to
  // /payment/success, which needs an https return address; locally (http) the embedded form is used.
  const fullPage = c.returnOrigin.startsWith('https://');
  return { orderId: order.id, sessionId, ...geideaPages(sessionId, fullPage) };
}

// Ask Geidea for the order and accept it only if it is ours, paid, and for the frozen amount.
async function verifyWithGeidea(geideaOrderId: string, ourId: string) {
  const order = (await pool.query('select * from geidea_orders where id=$1', [ourId])).rows[0];
  if (!order) return null;
  const answer = await readGeideaOrder(geideaOrderId, order);
  return answer && { ...answer, order };
}

export async function recordGeideaResult(ourId: string, geideaOrderId: string) {
  const result = await verifyWithGeidea(geideaOrderId, ourId);
  if (!result) return;
  if (result.paid) {
    await pool.query(`update geidea_orders set status='paid',geidea_order_id=$2,is_test=$3,paid_at=now(),updated_at=now()
      where id=$1 and paid_at is null`, [ourId, geideaOrderId, result.isTest]);
    await fulfillGeideaOrder(ourId);
  } else if (result.failed) {
    await pool.query("update geidea_orders set status='failed',geidea_order_id=coalesce(geidea_order_id,$2),updated_at=now() where id=$1 and paid_at is null", [ourId, geideaOrderId]);
  }
}

export async function fulfillGeideaOrder(id: string) {
  const client = await pool.connect(); let username: string | undefined;
  try {
    await client.query('begin');
    const ownerId = (await client.query('select user_id from geidea_orders where id=$1', [id])).rows[0]?.user_id;
    if (!ownerId) { await client.query('commit'); return; }
    const owner = (await client.query('select status,email_verified_at,account_kind from users where id=$1 for update', [ownerId])).rows[0];
    const order = (await client.query('select * from geidea_orders where id=$1 for update', [id])).rows[0];
    if (!order?.paid_at || order.fulfilled_at) { await client.query('commit'); return; }
    const page = (await client.query('select status,draft_json,draft_saved_at from pages where user_id=$1 for update', [ownerId])).rows[0];
    const name = (await client.query('select username from customer_names where user_id=$1', [ownerId])).rows[0]?.username;
    // Note 62: two checkout tabs can both be paid. The second payment must not add another
    // year or another revenue row: hold it for a refund instead.
    const reference = `GEIDEA:${order.environment}:${order.geidea_order_id}`;
    const alreadyActive = (await client.query("select 1 from subscriptions where user_id=$1 and status='active' and plan<>'trial' and expires_at>now() and payment_reference is distinct from $2", [ownerId, reference])).rowCount;
    if (alreadyActive) {
      await client.query("update geidea_orders set status='needs_refund',updated_at=now() where id=$1", [id]);
      void alertOwner('geidea.refund', 'دفعة مكررة تحتاج استرجاع للعميل', `طلب ${id}`);
      await client.query('commit');
      console.error('[geidea] duplicate payment held for refund', id);
      return;
    }
    if (owner?.status !== 'active' || owner.account_kind === 'nonprofit' || !page || page.status === 'suspended' || name !== order.username) throw new HttpError(409, 'تحتاج الصفحة مراجعة قبل النشر.');
    const plan = order.plan === 'monthly' ? 'monthly' : 'annual';
    await activateSubscription(ownerId, plan, `GEIDEA:${order.environment}:${order.geidea_order_id}`, client);
    await savePageData(ownerId, order.page_json, { client });
    const unchanged = String(page.draft_saved_at) === String(order.draft_saved_at);
    if (unchanged) await client.query('update pages set draft_json=null,draft_saved_at=null,draft_base_revision=null where user_id=$1', [ownerId]);
    else if (page.draft_json) await client.query('update pages set draft_json=$2::jsonb,draft_saved_at=$3,draft_base_revision=published_revision where user_id=$1', [ownerId, JSON.stringify(page.draft_json), page.draft_saved_at]);
    await client.query("update pages set status='published' where user_id=$1", [ownerId]);
    // Test-environment payments are not revenue.
    if (order.environment === 'live' && !order.is_test) {
      const viaPartner = (await client.query('select 1 from partner_orders where user_id=$1 and payment_reference=$2', [ownerId, `GEIDEA:${order.environment}:${order.geidea_order_id}`])).rowCount;
      await client.query(`insert into payments(user_id,kind,amount,reference,label,recorded_by) values($1,$2,$3,$4,$5,'geidea')`,
        [ownerId, viaPartner ? 'partner_subscription' : 'subscription', order.amount, `GEIDEA:${order.geidea_order_id}`, viaPartner ? 'اشتراك سنوي عبر شريك — Geidea' : plan === 'monthly' ? 'اشتراك شهري — Geidea' : 'اشتراك سنوي — Geidea']);
    }
    await client.query("update geidea_orders set status='published',fulfilled_at=now(),updated_at=now() where id=$1", [id]);
    username = (await getPageDataByUserId(ownerId, client))?.username;
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    await pool.query("update geidea_orders set status='publication_failed',updated_at=now() where id=$1 and paid_at is not null and fulfilled_at is null", [id]);
    await alertOwner('geidea.publish', 'عميل دفع وصفحته ما انتشرت (يُعاد المحاولة كل دقيقة)', error);
    throw error;
  } finally { client.release(); }
  if (username) await purgePublicPage(username).catch(() => undefined);
}

// Called by the result page after Geidea redirects back. Shape matches checkout.status.
// Why a payment failed, in plain Arabic, from Geidea's own record of the last failed step.
const DECLINE_REASONS: Record<string, string> = {
  '57': 'بطاقتك لا تسمح بالدفع الإلكتروني. فعّل المدفوعات الإلكترونية من تطبيق البنك ثم أعد المحاولة.',
  '51': 'الرصيد غير كافٍ في البطاقة.',
  '54': 'البطاقة منتهية الصلاحية.',
  '05': 'رفض البنك العملية. تواصل مع البنك أو جرّب بطاقة أخرى.',
  '61': 'تجاوزت الحد المسموح للبطاقة. جرّب بطاقة أخرى أو راجع البنك.',
  '65': 'تجاوزت عدد العمليات المسموح للبطاقة. جرّب لاحقًا أو بطاقة أخرى.',
};
export async function failureReason(geideaOrderId: string | null) {
  const c = geideaConfig();
  if (!c || !geideaOrderId) return null;
  try {
    const response = await fetch(`${c.apiBase}/pgw/api/v1/direct/order/${geideaOrderId}`, { headers: { authorization: auth(c) } });
    const transactions: any[] = (await response.json())?.order?.transactions ?? [];
    const failed = [...transactions].reverse().find(t => String(t?.status).toLowerCase() !== 'success');
    if (!failed) return null;
    const code = String(failed.codes?.acquirerCode ?? '');
    if (DECLINE_REASONS[code]) return DECLINE_REASONS[code];
    if (String(failed.type).toLowerCase() === 'authentication') return 'لم يكتمل التحقق من البنك (رمز التحقق). أعد المحاولة.';
    return 'رفضت البطاقة العملية. جرّب بطاقة أخرى أو تواصل مع البنك.';
  } catch { return null; }
}

export async function geideaCheckoutStatus(params: any, user: SessionUser) {
  requireConfig();
  const id = String(params.order ?? '');
  const find = () => pool.query('select * from geidea_orders where id::text=$1 and user_id=$2', [id, user.id]);
  let order = (await find()).rows[0];
  if (!order) throw new HttpError(404, 'لم نجد عملية الدفع.');
  if (!order.paid_at && order.status !== 'failed') {
    const geideaId = String(params.geideaOrderId ?? order.geidea_order_id ?? '');
    if (geideaId) await recordGeideaResult(order.id, geideaId).catch(error => console.error('[geidea] verify', error instanceof HttpError ? error.status : 'internal'));
  } else if (order.status === 'paid' || order.status === 'publication_failed') await fulfillGeideaOrder(order.id).catch(() => undefined);
  order = (await find()).rows[0];
  // Note 62: a duplicate payment leaves the page as it is (already published by the first one).
  const state = order.status === 'published' || order.status === 'needs_refund' ? 'published' : order.status === 'failed' ? 'failed'
    : order.paid_at ? 'publication_pending' : 'pending';
  return { state, demo: false, test: order.environment === 'test', amount: Number(order.amount), username: state === 'published' ? order.username : null, duplicate: order.status === 'needs_refund',
    ...(state === 'failed' ? { reason: await failureReason(order.geidea_order_id) } : {}),
    ...(state === 'published' ? { account: await getAccountSummary(user.id) } : {}) };
}

export async function retryGeideaFulfillment() {
  const rows = await pool.query("select id from geidea_orders where status in ('paid','publication_failed') order by updated_at limit 10");
  for (const row of rows.rows) await fulfillGeideaOrder(row.id).catch(() => undefined);
  await recoverOpenGeideaOrders().catch(error => console.error('[geidea] recover', error instanceof HttpError ? error.status : 'internal'));
}

// A customer may pay and close the window before returning, and the callback may
// never arrive. Ask Geidea by our own reference for open orders from the last two days.
async function recoverOpenGeideaOrders() {
  const c = geideaConfig();
  if (!c) return;
  const rows = await pool.query(`select id from geidea_orders where status='open' and session_id is not null
    and created_at < now() - interval '2 minutes' and created_at > now() - interval '2 days' order by updated_at limit 5`);
  for (const row of rows.rows) {
    await pool.query('update geidea_orders set updated_at=now() where id=$1', [row.id]);
    try {
      // recordGeideaResult re-reads the order by Geidea's id and checks reference and amount.
      for (const geideaId of await findGeideaOrders(row.id)) await recordGeideaResult(row.id, geideaId);
    } catch (error) { console.error('[geidea] recover order', error instanceof HttpError ? error.status : 'internal'); }
  }
}

// Webhook: never trust the body; it only tells us which order to re-check with Geidea.
export async function handleGeideaCallback(body: any) {
  const o = body?.order ?? body;
  const geideaId = String(o?.orderId ?? o?.id ?? ''); const ref = String(o?.merchantReferenceId ?? '').toLowerCase();
  if (!/^[0-9a-f-]{36}$/.test(ref) || !geideaId) return;
  const run = () => recordGeideaResult(ref, geideaId).catch(error => console.error('[geidea] callback', error instanceof HttpError ? error.status : 'internal'));
  const runtime = requestRuntime();
  if (runtime?.defer) runtime.defer(run); else await run();
}
