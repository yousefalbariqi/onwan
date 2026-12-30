// store.onwan.link: Onwan's own shop (owner, 29 Dec 2026). A guest buys, Geidea takes the
// payment, and a paid order gives one page for a year, held by the email the buyer proved
// before paying (30 Dec 2026). The code behind it is never shown; codes are for Salla.
// Needs database/phase54-store.sql.
import crypto from 'node:crypto';
import { isValidEmailAddress } from '../../shared/accountRules.js';
import { normalizeEmail } from './account.js';
import { createSessionToken, verifySessionToken } from './auth.js';
import { assertNotLocked, clearFailures, recordFailure } from './loginGuard.js';
import { codeFailure, consumeCode, issueCode, OTP_RESEND_SECONDS, resendWaitSeconds } from './otp.js';
import { hadSubscription, sameKey, waitingShopOrder } from './shopOrders.js';
import { makeActivationCodes, visitorKey } from './activationCodes.js';
import { audit, requireText, type Handler } from './admin.js';
import { alertOwner } from './alerts.js';
import { pool } from './db.js';
import { DEMO_PRICES, demoPricesOn } from './demoPrices.js';
import { sendAdminEmail, sendStoreOrderEmail } from './email.js';
import { createGeideaSession, failureReason, findGeideaOrders, geideaConfig, geideaPages, readGeideaOrder } from './geidea.js';
import { HttpError } from './http.js';
import { getEnv, requestRuntime } from './runtime.js';
import { recordPayment } from './services.js';
import { formatActivationCode } from '../../shared/activationCode.js';
import { checkCustomer, FOLLOW_UP, followUpText, whatsappLink, MAX_QUANTITY, needsShipping, saudiMobile, STORE_PRODUCTS, storeProduct, storeTotals, type StoreCatalog, type StoreCustomer, type StoreLine } from '../../shared/store.js';

const SHIPPING_KEY = 'store_shipping_price';
const RENEWAL_KEY = 'store_renewal_price';
const MAX_ORDERS_PER_VISITOR = 12; // in fifteen minutes
// TEST PRICES ONLY, under the same DEMO_PRICES switch as the rest (demoPrices.ts).
const DEMO = { 'nfc-card': 39, 'wallet-card': 39, shipping: 27, renewal: 39 } as const;

const storeOrigin = () => getEnv('STORE_ORIGIN') || `https://store.${getEnv('ROOT_DOMAIN') || 'onwan.link'}`;
const designUrl = (id: string, key: string) => `https://${getEnv('ROOT_DOMAIN') || 'onwan.link'}/signup#order=${id}.${key}`;
export const orderLabel = (number: unknown) => `ONW-${number}`;
const missingTable = (error: unknown) => (error as { code?: string } | null)?.code === '42P01';

export async function getCatalog(): Promise<StoreCatalog & { demoPrices: boolean }> {
  const demo = demoPricesOn();
  let rows: { id: string; price: number | null; is_active: boolean }[] = []; let shipping: number | null = null; let renewal: number | null = null; let site: number | null = null;
  try {
    const [products, setting, annual] = await Promise.all([
      pool.query('select id, price_sar::float as price, is_active from store_products'),
      pool.query('select key, value from settings where key = any($1)', [[SHIPPING_KEY, RENEWAL_KEY]]),
      pool.query("select (price_sar * (1 - coalesce(discount_percent, 0) / 100.0))::float as price from plans where plan = 'annual'"),
    ]);
    rows = products.rows;
    const amount = (key: string) => { const value = setting.rows.find(row => row.key === key)?.value; return typeof value === 'number' ? value : null; };
    shipping = amount(SHIPPING_KEY); renewal = amount(RENEWAL_KEY);
    site = annual.rows[0]?.price ?? null;
  } catch (error) { if (!missingTable(error)) throw error; } // before phase54 the shop is only a window
  if (demo) { shipping ??= DEMO.shipping; renewal ??= DEMO.renewal; site ??= DEMO_PRICES.annual; }
  const products = STORE_PRODUCTS.map(product => {
    const row = rows.find(item => item.id === product.id);
    const price = row ? row.price ?? (demo ? DEMO[product.id] : null) : null;
    // The price struck out beside the offer is a real one: what the same year costs on onwan.link today.
    const listPrice = !product.physical && site !== null && price !== null && site > price ? Math.round(site * 100) / 100 : null;
    return { ...product, price, listPrice, available: Boolean(row?.is_active && price !== null && (!product.physical || shipping !== null)) };
  });
  const payable = geideaConfig() !== null;
  return { open: payable && products.some(product => product.available), shippingPrice: shipping, renewalPrice: renewal, products, demoPrices: demo };
}

function readLines(value: unknown): StoreLine[] {
  const lines = new Map<string, StoreLine>();
  for (const item of Array.isArray(value) ? value.slice(0, 20) : []) {
    const product = storeProduct(item?.id); const quantity = Number(item?.quantity);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY || lines.has(product.id)) throw new HttpError(400, 'راجع السلة ثم حاول مرة ثانية.', 'cart_invalid');
    lines.set(product.id, { id: product.id, quantity });
  }
  if (!lines.size) throw new HttpError(400, 'سلتك فارغة.', 'cart_empty');
  return [...lines.values()];
}

// The email is proved before the payment, so it is never asked for again after it.
const MAX_CODES_PER_VISITOR = 8; // in fifteen minutes; each address has its own daily limit too
const checkoutEmail = (value: unknown) => {
  const email = normalizeEmail(value as string);
  if (!isValidEmailAddress(email)) throw new HttpError(400, 'اكتب بريدًا صحيحًا.', 'customer_invalid');
  return email;
};
export async function sendStoreEmailCode(params: any, req: any) {
  const email = checkoutEmail(params?.email); const visitor = visitorKey(req);
  const wait = await resendWaitSeconds(email, 'store_checkout');
  if (wait) return { retryAfter: wait };
  await pool.query("insert into login_failures (scope, identifier) values ('store_email', $1)", [visitor]);
  const recent = await pool.query("select count(*)::int as n from login_failures where scope = 'store_email' and identifier = $1 and failed_at > now() - interval '15 minutes'", [visitor]);
  if (recent.rows[0].n > MAX_CODES_PER_VISITOR) throw new HttpError(429, 'محاولات كثيرة. جرّب بعد ربع ساعة.', 'too_many');
  await issueCode(email, 'store_checkout', 'رمز تأكيد بريدك في متجر عنوان:');
  return { retryAfter: OTP_RESEND_SECONDS };
}
// What this email already has is said only here, after the mailbox is proved.
export async function verifyStoreEmail(params: any) {
  const email = checkoutEmail(params?.email); const code = String(params?.code ?? '');
  if (!/^\d{4}$/.test(code)) throw new HttpError(400, 'اكتب الرمز من 4 أرقام.', 'code_rejected');
  await assertNotLocked('store_verify', email);
  if (!await consumeCode(email, 'store_checkout', code)) { await recordFailure('store_verify', email); throw await codeFailure(email, 'store_checkout'); }
  await clearFailures('store_verify', email);
  const waiting = await waitingShopOrder(email);
  if (waiting) return { state: 'paid', order: { id: waiting.id, key: waiting.key } };
  if (await hadSubscription(email)) return { state: 'subscribed' };
  return { state: 'ready', token: createSessionToken('store', email, 'store') };
}

export async function startStoreCheckout(params: any, req: any) {
  const lines = readLines(params?.lines);
  const shipping = needsShipping(lines);
  const text = (key: keyof StoreCustomer, max: number) => String(params?.customer?.[key] ?? '').trim().slice(0, max);
  const customer: StoreCustomer = { name: text('name', 80), phone: text('phone', 30), email: text('email', 160).toLowerCase(), city: text('city', 60), district: text('district', 60), address: text('address', 200), note: text('note', 300) };
  const wrong = Object.values(checkCustomer(customer, shipping))[0];
  if (wrong) throw new HttpError(400, wrong, 'customer_invalid');
  const config = geideaConfig();
  if (!config) throw new HttpError(503, 'الدفع غير متاح الآن. جرّب لاحقًا.', 'payment_not_configured');
  const catalog = await getCatalog();
  const totals = storeTotals(lines, catalog);
  if (!totals) throw new HttpError(409, 'أحد المنتجات غير متاح الآن. راجع السلة.', 'unavailable');
  if (params.expectedTotal !== totals.total) throw new HttpError(409, 'تغيّر السعر. راجع الإجمالي الجديد ثم اضغط الدفع.', 'price_changed');

  const proof = verifySessionToken(typeof params.emailToken === 'string' ? params.emailToken : undefined);
  if (proof?.kind !== 'store' || proof.email !== customer.email) throw new HttpError(403, 'أكّد بريدك قبل الدفع.', 'email_unverified');
  // Another tab or device may have paid since the email was proved. Never charge twice for one page.
  await settleOpenOrders(customer.email);
  if (await waitingShopOrder(customer.email)) throw new HttpError(409, 'عندك بطاقة مدفوعة على هذا البريد. كمّل صفحتك منها.', 'already_paid');
  if (await hadSubscription(customer.email)) throw new HttpError(409, 'بريدك عليه اشتراك من قبل. جدّده من حسابك، وما خصمنا منك شيء.', 'already_subscribed');

  const visitor = visitorKey(req);
  const recent = await pool.query("select count(*)::int as n from store_orders where visitor = $1 and created_at > now() - interval '15 minutes'", [visitor]);
  if (recent.rows[0].n >= MAX_ORDERS_PER_VISITOR) throw new HttpError(429, 'محاولات كثيرة. جرّب بعد ربع ساعة.', 'too_many');

  const items = lines.map(line => { const product = catalog.products.find(item => item.id === line.id)!; return { id: line.id, name: product.name, quantity: line.quantity, unitPrice: product.price }; });
  const key = crypto.randomBytes(18).toString('base64url');
  const order = (await pool.query(`insert into store_orders (access_key, environment, customer_name, phone, email, city, district, address, note, items, subtotal, shipping, amount, needs_shipping, visitor)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15) returning id, order_number`,
  [key, config.environment, customer.name, saudiMobile(customer.phone), customer.email, ...(shipping ? [customer.city, customer.district, customer.address] : [null, null, null]), customer.note || null,
    JSON.stringify(items), totals.subtotal, totals.shipping, totals.total, shipping, visitor])).rows[0];

  const origin = storeOrigin(); const fullPage = origin.startsWith('https://') && config.returnOrigin.startsWith('https://');
  // The key stays out of the address Geidea sees; the buyer's browser and email have it.
  const sessionId = await createGeideaSession({ amount: totals.total, reference: order.id, email: customer.email, returnUrl: fullPage ? `${origin}/order?id=${order.id}` : undefined });
  if (!sessionId) {
    await pool.query("update store_orders set status = 'failed', updated_at = now() where id = $1", [order.id]);
    throw new HttpError(502, 'تعذر فتح صفحة الدفع الآن. لم يُخصم أي مبلغ؛ حاول مرة أخرى.');
  }
  await pool.query('update store_orders set session_id = $2, updated_at = now() where id = $1', [order.id, sessionId]);
  return { orderId: order.id, key, number: orderLabel(order.order_number), sessionId, ...geideaPages(sessionId, fullPage) };
}

// Geidea's ids for our order, found by our own reference, when nobody brought us one.
async function settleByReference(id: string) {
  for (const geideaId of await findGeideaOrders(id)) await recordStoreResult(id, geideaId);
}
const ownGeideaOrder = (id: string, geideaId: string) => findGeideaOrders(id).then(ids => ids.some(item => item.toLowerCase() === geideaId.toLowerCase()), () => false);
// A buyer who pays again after an unclear attempt: ask about the earlier one first, so nobody pays twice.
async function settleOpenOrders(email: string) {
  const open = await pool.query(`select id from store_orders where email = $1 and status = 'open' and session_id is not null
    and created_at > now() - interval '2 hours' order by created_at desc limit 3`, [email]);
  await Promise.all(open.rows.map(row => settleByReference(row.id).catch(error => console.error('[store] settle', error instanceof HttpError ? error.status : 'internal'))));
}

// Ask Geidea, and mark the order paid only on its word.
export async function recordStoreResult(id: string, geideaOrderId: string) {
  const order = (await pool.query('select * from store_orders where id = $1', [id])).rows[0];
  if (!order || order.paid_at) return;
  const answer = await readGeideaOrder(geideaOrderId, order);
  if (!answer) return;
  if (answer.paid) {
    // A test card must never release real codes once the shop is live.
    if (order.environment === 'live' && answer.isTest) { console.error('[store] test payment on a live order', id); return; }
    await pool.query(`update store_orders set status = 'paid', geidea_order_id = $2, is_test = $3, paid_at = now(), updated_at = now(),
      shipping_status = case when needs_shipping then 'preparing' else 'none' end where id = $1 and paid_at is null`, [id, geideaOrderId, answer.isTest]);
    await fulfillStoreOrder(id);
  } else if (answer.failed) {
    await pool.query("update store_orders set status = 'failed', geidea_order_id = coalesce(geidea_order_id, $2), updated_at = now() where id = $1 and paid_at is null", [id, geideaOrderId]);
  }
}

// One page for the order, once, tied to the buyer's email, whichever of the callback, the page and the cron comes first.
export async function fulfillStoreOrder(id: string) {
  const client = await pool.connect(); let done: any;
  try {
    await client.query('begin');
    const order = (await client.query('select * from store_orders where id = $1 for update', [id])).rows[0];
    if (order?.paid_at && !order.fulfilled_at) {
      const codes = await makeActivationCodes(client, 1, `المتجر ${orderLabel(order.order_number)}`, { storeOrderId: id });
      if (codes.length !== 1) throw new Error('could not draw an activation code');
      await client.query('update activation_codes set email = $2, entered_at = now() where store_order_id = $1', [id, order.email]);
      if (order.environment === 'live') await recordPayment(client, { userId: null, kind: 'store', amount: Number(order.amount), reference: `GEIDEA:${order.geidea_order_id}`, label: `المتجر ${orderLabel(order.order_number)}`, recordedBy: 'geidea' });
      await client.query('update store_orders set fulfilled_at = now(), updated_at = now() where id = $1', [id]);
      done = order;
    }
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    await alertOwner('store.fulfill', 'طلب مدفوع في المتجر لم تُجهَّز صفحته (يُعاد كل دقيقة)', error);
    throw error;
  } finally { client.release(); }
  if (!done) return;
  await emailStoreOrder(id);
  await sendAdminEmail(`طلب جديد ${orderLabel(done.order_number)}${done.environment === 'test' ? ' (تجريبي)' : ''}`, [
    ...done.items.map((item: { name: string; quantity: number }) => `${item.name} × ${item.quantity}`), `الإجمالي: ${Number(done.amount)} ريال`,
    done.needs_shipping ? `الشحن إلى: ${done.city}` : 'بدون شحن',
    `العميل: ${done.customer_name}`, `الجوال: +${done.phone}`, `البريد: ${done.email}`,
  ], [
    { label: 'راسله على واتساب', url: whatsappLink(done.phone, followUpText('setup', done.customer_name))! },
    { label: 'افتح الطلب', url: `https://admin.${getEnv('ROOT_DOMAIN') || 'onwan.link'}/?section=store&order=${id}` },
  ]);
}

async function emailStoreOrder(id: string, force = false) {
  const order = (await pool.query(`update store_orders set email_attempts = email_attempts + 1, updated_at = now()
    where id = $1 and fulfilled_at is not null and ($2 or (emailed_at is null and email_attempts < 5)) returning *`, [id, force])).rows[0];
  if (!order) return false;
  const sent = await sendStoreOrderEmail(order.email, {
    number: orderLabel(order.order_number), name: order.customer_name, items: order.items, total: Number(order.amount).toLocaleString('en', { maximumFractionDigits: 2 }),
    designUrl: designUrl(id, order.access_key), orderUrl: `${storeOrigin()}/order?id=${id}#${order.access_key}`, shipping: order.needs_shipping,
  }, `store-order:${id}${force ? `:${order.email_attempts}` : ''}`);
  if (sent) await pool.query('update store_orders set emailed_at = now() where id = $1', [id]);
  return sent;
}

// The order page. Without the key it says only whether the payment arrived.
export async function storeOrderStatus(params: any) {
  const id = String(params?.id ?? '').toLowerCase();
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new HttpError(404, 'لم نجد هذا الطلب.');
  const find = async () => (await pool.query('select * from store_orders where id = $1', [id])).rows[0];
  let order = await find();
  if (!order) throw new HttpError(404, 'لم نجد هذا الطلب.');
  if (!order.paid_at) {
    const geideaId = String(params?.geideaOrderId ?? '');
    await (geideaId ? recordStoreResult(id, geideaId) : order.session_id ? settleByReference(id) : Promise.resolve()).catch(error => console.error('[store] verify', error instanceof HttpError ? error.status : 'internal'));
  } else if (!order.fulfilled_at) await fulfillStoreOrder(id).catch(() => undefined);
  order = await find();
  const base = {
    state: order.fulfilled_at ? 'ready' : order.paid_at ? 'preparing' : order.status === 'failed' ? 'failed' : 'pending',
    number: orderLabel(order.order_number), test: order.environment === 'test',
    // An unfinished order can already hold a refused attempt: say why the bank refused it.
    ...(order.status === 'failed' ? { reason: await failureReason(order.geidea_order_id) }
      : !order.paid_at && params?.refused === true && /^[0-9a-f-]{36}$/i.test(String(params?.geideaOrderId ?? '')) && await ownGeideaOrder(id, params.geideaOrderId) ? { reason: await failureReason(params.geideaOrderId) } : {}),
  };
  if (!sameKey(params?.key, order.access_key)) return { ...base, private: true };
  return { ...base, private: false, items: order.items, subtotal: Number(order.subtotal), shipping: Number(order.shipping), total: Number(order.amount), email: order.email, emailed: Boolean(order.emailed_at),
    needsShipping: order.needs_shipping, shippingStatus: order.shipping_status, tracking: order.tracking, 
    activated: Boolean((await pool.query('select 1 from activation_codes where store_order_id = $1 and used_at is not null limit 1', [id])).rowCount) };
}

// Geidea's notice is only a hint about which order to ask it about.
export async function handleStoreCallback(body: any) {
  const o = body?.order ?? body;
  const geideaId = String(o?.orderId ?? o?.id ?? ''); const ref = String(o?.merchantReferenceId ?? '').toLowerCase();
  if (!/^[0-9a-f-]{36}$/.test(ref) || !geideaId) return;
  const run = () => recordStoreResult(ref, geideaId).catch(error => { if (!missingTable(error)) console.error('[store] callback', error instanceof HttpError ? error.status : 'internal'); });
  const runtime = requestRuntime();
  if (runtime?.defer) runtime.defer(run); else await run();
}

// A buyer whose page went live gets one follow-up in the admin's «الطلبات», due the next day.
// The order's number in the text is what keeps it to one, however often this runs.
async function openFollowUps() {
  await pool.query(`insert into support_requests (user_id, type, message, due_at)
    select a.user_id, 'message', $1::text || ' ONW-' || o.order_number || E'\\n' || o.customer_name || E'\\nنشر صفحته. تأكد إن البطاقة في محفظته، واسأله إذا يبي تعديل.', now() + interval '1 day'
    from activation_codes a join store_orders o on o.id = a.store_order_id
    where a.user_id is not null and a.revoked_at is null and a.used_at > now() - interval '30 days' and o.environment = 'live'
      and not exists (select 1 from support_requests r where r.user_id = a.user_id and r.message like $1::text || ' ONW-' || o.order_number || E'\\n%')`, [FOLLOW_UP]);
}

// Every minute: finish what a closed window or a lost notice left behind.
export async function retryStoreOrders() {
  // On its own: a fault here must never hold back a paid order.
  await openFollowUps().catch(error => { if (!missingTable(error)) console.error('[store] follow-up', (error as { code?: string })?.code ?? 'internal'); });
  try {
    for (const row of (await pool.query('select id from store_orders where paid_at is not null and fulfilled_at is null order by updated_at limit 10')).rows) await fulfillStoreOrder(row.id).catch(() => undefined);
    for (const row of (await pool.query("select id from store_orders where fulfilled_at is not null and emailed_at is null and email_attempts < 5 and updated_at < now() - interval '2 minutes' order by updated_at limit 5")).rows) await emailStoreOrder(row.id);
    const open = await pool.query(`select id from store_orders where status = 'open' and session_id is not null
      and created_at < now() - interval '2 minutes' and created_at > now() - interval '2 days' order by updated_at limit 5`);
    for (const row of open.rows) {
      await pool.query('update store_orders set updated_at = now() where id = $1', [row.id]);
      try { await settleByReference(row.id); }
      catch (error) { console.error('[store] recover order', error instanceof HttpError ? error.status : 'internal'); }
    }
  } catch (error) { if (!missingTable(error)) throw error; }
}

const orderId = (params: any) => { const id = String(params?.id ?? ''); if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(400, 'رقم الطلب غير صالح.'); return id; };
function price(value: unknown, zero = false) {
  const number = Number(value);
  if (value === '' || value === null || value === undefined || !Number.isFinite(number) || number < 0 || (!zero && number === 0) || number > 100000) throw new HttpError(400, 'اكتب مبلغًا صحيحًا بالريال.');
  return Math.round(number * 100) / 100;
}
const SHIPPING_STEPS = ['preparing', 'shipped', 'delivered'];

export const storeAdminHandlers: Record<string, Handler> = {
  'store.get': {
    access: 'staff',
    run: async (_params, staff) => {
      try {
        const [catalog, orders, codes] = await Promise.all([
          getCatalog(),
          pool.query(`select id, order_number as "number", environment, status, customer_name as "name", phone, email, city, district, address, note, items, amount::float as total, shipping::float,
              needs_shipping as "needsShipping", shipping_status as "shippingStatus", tracking, geidea_order_id as "geideaId", paid_at as "paidAt", fulfilled_at as "fulfilledAt", emailed_at as "emailedAt", created_at as "createdAt"
            from store_orders order by created_at desc limit 500`),
          pool.query(`select a.store_order_id as "orderId", a.code, a.used_at as "usedAt", a.revoked_at as "revokedAt", a.user_id as "userId", cn.username
            from activation_codes a left join customer_names cn on cn.user_id = a.user_id where a.store_order_id is not null order by a.code`),
        ]);
        const active = (await pool.query('select id, is_active from store_products')).rows;
        return { ready: true, paymentReady: geideaConfig() !== null, environment: geideaConfig()?.environment ?? null, catalog: { ...catalog, products: catalog.products.map(product => ({ ...product, active: active.find(row => row.id === product.id)?.is_active ?? false })) },
          orders: orders.rows.map(row => ({ ...row, number: orderLabel(row.number),
            // Codes are worth money: only the manager sees them whole.
            codes: codes.rows.filter(code => code.orderId === row.id).map(code => ({ code: staff.role === 'manager' ? formatActivationCode(code.code) : '•••-•••', used: Boolean(code.usedAt), revoked: Boolean(code.revokedAt), userId: code.userId, username: code.username })) })) };
      } catch (error) { if (missingTable(error) || (error as any)?.code === '42703') return { ready: false }; throw error; }
    },
  },
  'store.setProduct': {
    access: 'manager',
    run: async (params, staff) => {
      const product = storeProduct(params.id);
      if (!product) throw new HttpError(400, 'منتج غير معروف.');
      const value = price(params.price); const active = params.active === true;
      await pool.query('insert into store_products (id, price_sar, is_active) values ($1,$2,$3) on conflict (id) do update set price_sar = $2, is_active = $3, updated_at = now()', [product.id, value, active]);
      await audit(staff, 'store.setProduct', { type: 'store_product', id: product.id, label: product.name }, { price: value, active });
      return { ok: true };
    },
  },
  'store.setShipping': {
    access: 'manager',
    run: async (params, staff) => {
      const value = price(params.price, true);
      await pool.query('insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()', [SHIPPING_KEY, JSON.stringify(value)]);
      await audit(staff, 'store.setShipping', { type: 'setting', id: SHIPPING_KEY, label: 'شحن المتجر' }, { value });
      return { ok: true };
    },
  },
  'store.setRenewal': {
    access: 'manager',
    run: async (params, staff) => {
      const value = price(params.price);
      await pool.query('insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()', [RENEWAL_KEY, JSON.stringify(value)]);
      await audit(staff, 'store.setRenewal', { type: 'setting', id: RENEWAL_KEY, label: 'تجديد مشتري المتجر' }, { value });
      return { ok: true };
    },
  },
  'store.ship': {
    access: 'staff',
    run: async (params, staff) => {
      const id = orderId(params); const status = String(params.status ?? '');
      if (!SHIPPING_STEPS.includes(status)) throw new HttpError(400, 'حالة الشحن غير معروفة.');
      const tracking = String(params.tracking ?? '').trim().slice(0, 120) || null;
      const row = (await pool.query('update store_orders set shipping_status = $2, tracking = $3, updated_at = now() where id = $1 and paid_at is not null and needs_shipping returning order_number', [id, status, tracking])).rows[0];
      if (!row) throw new HttpError(409, 'هذا الطلب غير مدفوع أو لا يحتاج شحنًا.');
      await audit(staff, 'store.ship', { type: 'store_order', id, label: orderLabel(row.order_number) }, { status, tracking });
      return { ok: true };
    },
  },
  'store.resend': {
    access: 'staff',
    run: async (params, staff) => {
      const id = orderId(params);
      if (!await emailStoreOrder(id, true)) throw new HttpError(502, 'لم يُرسل البريد. جرّب مرة ثانية.');
      await audit(staff, 'store.resend', { type: 'store_order', id, label: requireText(params.number, 'رقم الطلب مطلوب.') });
      return { ok: true };
    },
  },
};
