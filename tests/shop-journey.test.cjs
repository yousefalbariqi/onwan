// The buyer's way from store.onwan.link to the chat (30 Dec 2026), with the database replaced:
// the rules, and what each answer reveals. The SQL itself is covered by store.integration.cjs.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const { build } = require('esbuild');
process.env.SESSION_SECRET = 'local-test-only';
const ID = '11111111-2222-4333-8444-555555555555', KEY = 'k'.repeat(24), EMAIL = 'buyer@example.com';
const world = {}; let app;
const reset = (change = {}) => Object.assign(world, { order: null, account: false, subscribed: false, otp: true, issued: [], sends: 1, sql: [], shop: null, answer: null }, change);
const paid = (change = {}) => ({ id: ID, key: KEY, access_key: KEY, code: 'ABC234', name: 'خالد', email: EMAIL, paid_at: new Date(), fulfilled_at: new Date(), used_at: null, revoked_at: null, ...change });
const some = value => ({ rows: value ? [value] : [], rowCount: value ? 1 : 0 });
async function query(sql, values = []) {
  world.sql.push(sql); if (world.answer) { const given = world.answer(sql, values); if (given) return given; }
  if (/as key, a\.code/.test(sql)) return some(world.order && !world.order.used_at && !world.order.revoked_at && values[0] === world.order.email && world.order);
  if (/select \* from store_orders where id/.test(sql)) return some(world.shop);
  if (/status = 'open' and session_id is not null/.test(sql)) return some(world.shop && { id: ID });
  if (/from store_products/.test(sql)) return { rows: [{ id: 'wallet-card', price: 1, price_sar: 1, is_active: true }], rowCount: 1 };
  if (/set status = 'paid'/.test(sql)) { world.shop.paid_at = new Date(); world.order = paid(); }
  if (/from store_orders o left join/.test(sql)) return some(values[0] === ID && world.order);
  if (/select 1 from users u where u\.email/.test(sql)) return some(world.subscribed && {});
  if (/select id from users where email/.test(sql)) return some(world.account && { id: 'u' });
  if (/scope = 'store_email'/.test(sql)) return { rows: [{ n: world.sends }], rowCount: 1 };
  if (/creation_email_drafts/.test(sql)) return some({ id: 'draft', email: EMAIL, revision: 0, page_json: null });
  return some(null);
}
const fakes = {
  db: 'export const pool = globalThis.__world.pool;',
  otp: `import { HttpError } from './http.js'; const w = globalThis.__world; export const OTP_RESEND_SECONDS = 60; export const resendWaitSeconds = async () => 0;
    export const issueCode = async (...a) => { w.issued.push(a); }; export const consumeCode = async () => w.otp; export const codeFailure = async () => new HttpError(400, 'wrong', 'code_rejected');`,
};
before(async () => {
  world.pool = { query, connect: async () => ({ query, release() {} }) }; globalThis.__world = world; reset();
  const { outputFiles } = await build({ stdin: { contents: `export { sendStoreEmailCode, verifyStoreEmail, storeOrderStatus, startStoreCheckout, retryStoreOrders } from './api/_lib/store.ts'; export { createSessionToken, verifySessionToken } from './api/_lib/auth.ts';
      export { redeemFreeCode } from './api/_lib/freeCode.ts'; export { sendStoreOrderEmail, sendAdminEmail } from './api/_lib/email.ts'; export { followUpText, whatsappLink, isFollowUp } from './shared/store.ts'; export { shopPhones, shopUsersByPhone } from './api/_lib/shopOrders.ts'; export { default as creationEmail } from './api/auth/creation-email.ts';`, resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'error', external: ['pg', 'cloudflare:sockets', 'pg-native'],
    plugins: [{ name: 'fakes', setup(b) { b.onLoad({ filter: /api\/_lib\/(db|otp)\.ts$/ }, args => ({ contents: fakes[/(\w+)\.ts$/.exec(args.path)[1]], loader: 'ts', resolveDir: `${process.cwd()}/api/_lib` })); } }] });
  const module = { exports: {} }; new Function('require', 'module', 'exports', outputFiles[0].text)(require, module, module.exports); app = module.exports;
});
const call = (body, token) => new Promise(resolve => { let status = 0; app.creationEmail({ method: 'POST', body, headers: token ? { authorization: `Bearer ${token}` } : {} }, { status(value) { status = value; return this; }, setHeader() { return this; }, send(text) { resolve({ status, body: typeof text === 'string' ? JSON.parse(text) : text }); }, json(value) { resolve({ status, body: value }); }, end(text) { resolve({ status, body: JSON.parse(text) }); } }); });
const verify = (email = EMAIL) => app.verifyStoreEmail({ email, code: '1234' });

test('the checkout proves the mailbox first and only then says what it holds', async () => {
  reset({ order: paid() }); assert.deepEqual(await app.sendStoreEmailCode({ email: ' Buyer@Example.com ' }, { headers: {} }), { retryAfter: 60 });
  assert.equal(world.issued[0][0], EMAIL); assert.equal(world.issued[0][1], 'store_checkout'); assert.ok(!world.sql.some(sql => /from users|store_orders/.test(sql)));
  reset({ order: paid(), otp: false }); await assert.rejects(verify(), error => error.code === 'code_rejected'); assert.ok(!world.sql.some(sql => /from users|store_orders/.test(sql)));
  reset({ order: paid() }); assert.deepEqual(await verify(), { state: 'paid', order: { id: ID, key: KEY } });
  reset({ subscribed: true }); assert.deepEqual(await verify(), { state: 'subscribed' });
  reset(); const { state, token } = await verify(); assert.equal(state, 'ready');
  const proof = app.verifySessionToken(token); assert.equal(proof.kind, 'store'); assert.equal(proof.email, EMAIL); assert.ok(proof.exp - Date.now() <= 12 * 3600 * 1000);
  reset({ sends: 9 }); await assert.rejects(app.sendStoreEmailCode({ email: EMAIL }, { headers: {} }), error => error.status === 429); assert.equal(world.issued.length, 0);
});
test('the order link opens the chat with the name and never a code', async () => {
  reset({ order: paid() }); const opened = await call({ action: 'open-order', orderId: ID, key: KEY });
  assert.equal(opened.status, 200); assert.equal(opened.body.name, 'خالد'); assert.equal(opened.body.paid, true); assert.equal(app.verifySessionToken(opened.body.token).kind, 'creation'); assert.ok(!JSON.stringify(opened.body).includes('ABC234'));
  assert.equal((await call({ action: 'open-order', orderId: ID, key: 'x'.repeat(24) })).body.code, 'order_missing');
  for (const [change, code] of [[{ paid_at: null, fulfilled_at: null }, 'order_unpaid'], [{ fulfilled_at: null }, 'order_preparing'], [{ revoked_at: new Date() }, 'order_stopped']]) { reset({ order: paid(change) }); assert.equal((await call({ action: 'open-order', orderId: ID, key: KEY })).body.code, code); }
});
test('the order link gives no session once the email has an account', async () => {
  reset({ order: paid(), account: true }); const { body } = await call({ action: 'open-order', orderId: ID, key: KEY });
  assert.deepEqual(body, { existingAccount: true, email: EMAIL, paid: true, used: false });
});
test('coming back by email finds the paid order; everyone else gets the usual answer', async () => {
  reset({ order: paid() }); const mine = (await call({ action: 'verify', email: EMAIL, code: '1234' })).body; assert.equal(mine.paid, true); assert.equal(mine.name, 'خالد'); assert.ok(!JSON.stringify(mine).includes('ABC234'));
  assert.equal((await call({ action: 'resume-order' }, app.createSessionToken('draft', EMAIL, 'creation'))).body.name, 'خالد');
  assert.equal((await call({ action: 'resume-order' }, app.createSessionToken('store', EMAIL, 'store'))).status, 401);
  reset(); const other = (await call({ action: 'verify', email: EMAIL, code: '1234' })).body; assert.ok(!('paid' in other) && !('name' in other));
  assert.equal((await call({ action: 'resume-order' }, app.createSessionToken('draft', EMAIL, 'creation'))).body.code, 'order_none');
});
test('sign-up still works where the shop tables were never made', async () => {
  reset(); const real = world.pool.query; world.pool.query = async (sql, values) => { if (/store_orders/.test(sql)) throw Object.assign(new Error('no table'), { code: '42P01' }); return query(sql, values); };
  try { assert.equal((await call({ action: 'verify', email: EMAIL, code: '1234' })).body.id, 'draft'); } finally { world.pool.query = real; }
});
test('a broken shop lookup never stops ordinary sign-up, and a buyer is told instead of «no order»', async () => {
  reset(); const real = world.pool.query, log = console.error; console.error = () => {}; world.pool.query = async (sql, values) => { if (/store_orders/.test(sql)) throw new Error('down'); return query(sql, values); };
  try {
    const usual = await call({ action: 'verify', email: EMAIL, code: '1234' }); assert.equal(usual.status, 200); assert.equal(usual.body.id, 'draft'); assert.ok(!('paid' in usual.body));
    assert.equal((await call({ action: 'verify', email: EMAIL, code: '1234', shop: true })).status, 500);
  } finally { world.pool.query = real; console.error = log; }
});
test('publishing with no paid order on the account is refused before anything changes', async () => {
  reset(); await assert.rejects(app.redeemFreeCode({ shop: true }, { id: 'u', email: EMAIL }), error => error.code === 'order_none'); assert.ok(!world.sql.some(sql => /^(begin|insert|update)/.test(sql)));
});
test('the receipt has the button and no code', async () => {
  const real = global.fetch; let mail; process.env.RESEND_API_KEY = 're_local_test';
  global.fetch = async (_url, init) => { mail = JSON.parse(init.body); return Response.json({ id: 'x' }); };
  try { assert.equal(await app.sendStoreOrderEmail(EMAIL, { number: 'ONW-1001', name: 'خالد', items: [{ name: 'بطاقة', quantity: 1 }], total: '39', designUrl: `https://onwan.link/signup#order=${ID}.${KEY}`, orderUrl: 'https://store.onwan.link/order', shipping: false }, 'k'), true); } finally { global.fetch = real; }
  assert.match(mail.html, /كمّل صفحتك/); assert.ok(mail.html.includes(`#order=${ID}.${KEY}`)); assert.ok(!/رمز التفعيل|code\.onwan/.test(mail.html)); require('node:fs').writeFileSync(process.env.MAIL_OUT || '/dev/null', mail.html);
});

// Geidea replaced: what it answers for one order of ours.
const GEIDEA = '33333333-2222-4333-8444-555555555555';
async function withGeidea(order, run) {
  const real = globalThis.fetch; const asked = [];
  Object.assign(process.env, { GEIDEA_PUBLIC_KEY: 'k', GEIDEA_API_PASSWORD: 'p' });
  globalThis.fetch = async url => { asked.push(String(url)); const one = { orderId: GEIDEA, merchantReferenceId: ID, amount: 1, currency: 'SAR', ...order }; return new Response(JSON.stringify(/MerchantReferenceId=/.test(url) ? { orders: [one] } : { order: one })); };
  try { return await run(asked); } finally { globalThis.fetch = real; delete process.env.GEIDEA_PUBLIC_KEY; delete process.env.GEIDEA_API_PASSWORD; }
}
const open = () => ({ id: ID, order_number: 1, amount: 1, currency: 'SAR', status: 'open', session_id: 's', environment: 'live', access_key: KEY, items: [], subtotal: 1, shipping: 0, paid_at: null, fulfilled_at: null });
test('a buyer who returns with no payment number is still found by our reference', async () => {
  reset({ shop: open() }); await withGeidea({ status: 'Success', detailedStatus: 'Paid' }, () => app.storeOrderStatus({ id: ID, key: KEY }));
  assert.ok(world.sql.some(sql => /set status = 'paid'/.test(sql)));
  reset({ shop: open() }); await withGeidea({ status: 'Success', detailedStatus: 'Paid', amount: 5 }, () => app.storeOrderStatus({ id: ID, key: KEY }));
  assert.ok(!world.sql.some(sql => /set status = 'paid'/.test(sql)), 'another amount is never accepted');
});
test('a refused attempt says why, and stays unpaid', async () => {
  reset({ shop: open() }); const refused = { status: 'InProgress', transactions: [{ type: 'Authentication', status: 'Failed' }] };
  const answer = await withGeidea(refused, () => app.storeOrderStatus({ id: ID, geideaOrderId: GEIDEA, refused: true }));
  assert.equal(answer.state, 'pending'); assert.match(answer.reason, /رمز التحقق/); assert.ok(!world.sql.some(sql => /set status = 'paid'/.test(sql)));
  const other = await withGeidea(refused, () => app.storeOrderStatus({ id: ID, geideaOrderId: '44444444-2222-4333-8444-555555555555', refused: true })); assert.equal(other.reason, undefined);
});
test('paying again after an unclear attempt asks about the first one, and never charges twice', async () => {
  reset(); const { token } = await verify(); reset({ shop: open() });
  await withGeidea({ status: 'Success', detailedStatus: 'Paid' }, async asked => {
    await assert.rejects(app.startStoreCheckout({ lines: [{ id: 'wallet-card', quantity: 1 }], customer: { name: 'خالد العتيبي', phone: '0555555555', email: EMAIL }, emailToken: token, expectedTotal: 1 }, { headers: {} }), error => error.code === 'already_paid');
    assert.ok(!asked.some(url => /session/.test(url)), 'no second payment page is opened');
  });
});

test('a new order reaches the owner with the buyer, WhatsApp and the order', async () => {
  const mails = []; const real = globalThis.fetch;
  Object.assign(process.env, { GEIDEA_PUBLIC_KEY: 'k', GEIDEA_API_PASSWORD: 'p', RESEND_API_KEY: 're_local_test', ADMIN_EMAIL: 'owner@example.com' });
  reset({ shop: { ...open(), environment: 'test', customer_name: 'خالد <العتيبي>', phone: '966555555555', email: EMAIL, items: [{ name: 'بطاقة عنوان الرقمية', quantity: 1 }] } });
  world.answer = sql => /insert into activation_codes/.test(sql) ? { rows: [{ code: 'ABC234' }], rowCount: 1 } : null;
  globalThis.fetch = async (url, init) => {
    if (/resend/.test(url)) { mails.push(JSON.parse(init.body)); return Response.json({ id: 'x' }); }
    const one = { orderId: GEIDEA, merchantReferenceId: ID, amount: 1, currency: 'SAR', status: 'Success', detailedStatus: 'Paid' }; return Response.json(/MerchantReferenceId=/.test(url) ? { orders: [one] } : { order: one });
  };
  try { await app.storeOrderStatus({ id: ID, key: KEY }); } finally { globalThis.fetch = real; for (const name of ['GEIDEA_PUBLIC_KEY', 'GEIDEA_API_PASSWORD', 'ADMIN_EMAIL']) delete process.env[name]; }
  const mail = mails.find(item => item.to[0] === 'owner@example.com' || item.to === 'owner@example.com');
  assert.match(mail.html, /\+966555555555/); assert.match(mail.html, /https:\/\/wa\.me\/966555555555\?text=/); assert.ok(mail.html.includes(`section=store&amp;order=${ID}`)); assert.ok(!mail.html.includes('<العتيبي>'));
});
test('a live page opens one follow-up, and a fault there never holds back a paid order', async () => {
  reset(); await app.retryStoreOrders(); const asked = world.sql.find(sql => /insert into support_requests/.test(sql)); assert.match(asked, /not exists/); assert.match(asked, /used_at > now\(\)/);
  reset(); world.answer = sql => { if (/support_requests/.test(sql)) throw Object.assign(new Error('x'), { code: '23514' }); }; await app.retryStoreOrders();
  assert.ok(world.sql.some(sql => /paid_at is not null and fulfilled_at is null/.test(sql)));
});
test('the buyer phone comes from the order, and a missing shop table changes nothing', async () => {
  reset(); world.answer = sql => /o\.phone from/.test(sql) ? { rows: [{ id: 'u1', phone: '966555555555' }] } : null; assert.deepEqual(await app.shopPhones(['u1', null]), { u1: '966555555555' });
  world.answer = () => { throw Object.assign(new Error('x'), { code: '42P01' }); }; assert.deepEqual(await app.shopPhones(['u1']), {}); assert.deepEqual(await app.shopUsersByPhone('0555555555'), []);
  assert.equal(app.whatsappLink('0555555555'), 'https://wa.me/966555555555'); assert.equal(app.whatsappLink(null), null); assert.ok(app.isFollowUp('شراء من المتجر ONW-1001')); assert.match(app.followUpText('delivered', 'خالد العتيبي'), /^هلا خالد،/);
});
