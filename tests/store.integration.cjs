// The shop against a real PostgreSQL, with Geidea and mail replaced. Disposable LOCAL database only: load
// database/schema-live-2026-12-22.sql, then phase52, phase53 and phase54 into a database
// named onwan_test_*, and set STORE_TEST_DATABASE_URL.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const { Pool } = require('pg');
const url = process.env.STORE_TEST_DATABASE_URL;

test('shop: checkout, payment proof, codes and delivery', { skip: !url }, async t => {
  const target = new URL(url);
  assert.ok(['localhost', '127.0.0.1'].includes(target.hostname) && target.pathname.startsWith('/onwan_test_'));
  Object.assign(process.env, { DATABASE_URL: url, SESSION_SECRET: 'local-test-only', RESEND_API_KEY: 're_local_test', GEIDEA_PUBLIC_KEY: 'pk', GEIDEA_API_PASSWORD: 'pw', GEIDEA_ENVIRONMENT: 'live', ADMIN_EMAIL: 'owner@example.com' });
  delete process.env.DEMO_PRICES; delete process.env.STORE_ORIGIN; delete process.env.GEIDEA_RETURN_ORIGIN;
  const { outputFiles } = buildSync({ stdin: { contents: `export * from './api/_lib/store.ts'; export { getPlans } from './api/_lib/account.ts'; export { waitingShopOrder, openShopOrder } from './api/_lib/shopOrders.ts'; export { createSessionToken } from './api/_lib/auth.ts'; export { redeemFreeCode } from './api/_lib/freeCode.ts'; export { pool as appPool } from './api/_lib/db.ts'; export { default as callback } from './api/geidea/callback.ts';`, resolveDir: process.cwd() },
    bundle: true, platform: 'node', format: 'cjs', write: false, external: ['pg', 'cloudflare:sockets', 'pg-native'], logLevel: 'error' });
  const module = { exports: {} }; new Function('require', 'module', 'exports', outputFiles[0].text)(require, module, module.exports);
  const app = module.exports; const db = new Pool({ connectionString: url, max: 4 });
  const sessions = [], mails = [], geidea = new Map(); let mailDown = false;
  const realFetch = global.fetch;
  global.fetch = async (input, init) => {
    const address = String(input);
    if (address.includes('resend.com')) { mails.push(JSON.parse(init.body)); return mailDown ? new Response('{"name":"application_error","message":"down"}', { status: 500 }) : Response.json({ id: 'x' }); }
    if (address.endsWith('/direct/session')) { sessions.push(JSON.parse(init.body)); return Response.json({ responseCode: '000', session: { id: `s-${sessions.length}` } }); }
    const ref = /MerchantReferenceId=(.+)$/.exec(address);
    if (ref) return Response.json({ orders: [...geidea].filter(([, o]) => o.merchantReferenceId === ref[1]).map(([orderId, o]) => ({ orderId, merchantReferenceId: o.merchantReferenceId })) });
    const order = geidea.get(address.split('/').pop()); return order ? Response.json({ order }) : new Response('{}', { status: 404 });
  };
  const staff = { id: null, name: 'مدير', role: 'manager' };
  const admin = (action, params = {}, who = staff) => app.storeAdminHandlers[action].run(params, who, {});
  let visitor = 0; const from = () => ({ headers: { 'cf-connecting-ip': `10.0.0.${++visitor}` } });
  const customer = { name: 'عميل تجربة', phone: '٠٥٥ ٥٥٥ ٥٥٥٥', email: 'Buyer@Example.com', city: 'الرياض', district: 'النرجس', address: 'شارع ١٢، مبنى ٥' };
  // Each order gets its own proved email: one paid page at a time for one address.
  let buyers = 0; const proofOf = email => app.createSessionToken('store', email.trim().toLowerCase(), 'store');
  const buy = (lines, expectedTotal, extra = {}, req = from()) => { const email = extra.email ?? `Buyer${++buyers}@Example.com`; return app.startStoreCheckout({ lines, customer: { ...customer, email, ...extra }, emailToken: proofOf(email), expectedTotal }, req); };
  const pay = (started, change = {}) => { const id = crypto.randomUUID(); geidea.set(id, { merchantReferenceId: started.orderId, status: 'Success', detailedStatus: 'Paid', amount: sessions.find(s => s.merchantReferenceId === started.orderId).amount, currency: 'SAR', isTest: false, ...change }); return id; };
  const notify = (started, id) => new Promise(resolve => app.callback({ method: 'POST', body: { order: { orderId: id, merchantReferenceId: started.orderId } } }, { status() { return this; }, setHeader() { return this; }, send: resolve }));
  const codesOf = async id => (await db.query('select code from activation_codes where store_order_id = $1', [id])).rowCount;
  const refused = code => error => error.code === code;
  try {
    await db.query("truncate store_orders, activation_codes, login_failures, payments, ops_alerts cascade; update store_products set price_sar = null, is_active = true; delete from settings where key in ('store_shipping_price','store_renewal_price')");
    const nfc = [{ id: 'nfc-card', quantity: 1 }], wallet = [{ id: 'wallet-card', quantity: 1 }];

    await t.test('nothing is sold before the manager sets a price', async () => {
      assert.equal((await app.getCatalog()).open, false);
      await assert.rejects(buy(wallet, 0), refused('unavailable'));
      await admin('store.setProduct', { id: 'nfc-card', price: '100', active: true });
      assert.equal((await app.getCatalog()).open, false, 'a card that ships also needs the delivery fee');
      await admin('store.setShipping', { price: '25' }); await admin('store.setProduct', { id: 'wallet-card', price: '80.5', active: true });
      assert.equal((await app.getCatalog()).open, true);
      await assert.rejects(admin('store.setProduct', { id: 'wallet-card', price: '', active: true }));
    });
    await t.test('the server prices the cart and checks the buyer', async () => {
      await assert.rejects(buy(nfc, 1), refused('price_changed'));
      await assert.rejects(buy([{ id: 'nfc-card', quantity: -1 }], 1), refused('cart_invalid'));
      await assert.rejects(buy([], 0), refused('cart_empty'));
      await assert.rejects(buy(wallet, 80.5, { phone: '0112345678' }), refused('customer_invalid'));
      await assert.rejects(buy(nfc, 125, { city: '' }), refused('customer_invalid'));
      assert.equal(sessions.length, 0);
    });
    await t.test('a paid order gives one page, tied to the proved email and with no code shown, however many notices arrive', async () => {
      const started = await buy(nfc, 125, { email: 'Buyer@Example.com' }); const session = sessions.at(-1);
      assert.equal(session.amount, 125); assert.match(started.checkoutUrl, /^https:\/\/www\.ksamerchant\.geidea\.net\//);
      assert.equal(session.returnUrl, `https://store.onwan.link/order?id=${started.orderId}`); assert.ok(!JSON.stringify(session).includes(started.key));
      const row = (await db.query('select phone, email from store_orders')).rows[0]; assert.deepEqual(row, { phone: '966555555555', email: 'buyer@example.com' });
      assert.equal((await app.storeOrderStatus({ id: started.orderId, key: started.key })).state, 'pending');
      const paid = pay(started); mails.length = 0;
      await Promise.all([notify(started, paid), notify(started, paid), app.storeOrderStatus({ id: started.orderId, key: started.key, geideaOrderId: paid })]);
      const mine = await app.storeOrderStatus({ id: started.orderId, key: started.key });
      assert.equal(mine.state, 'ready'); assert.equal(mine.codes, undefined); assert.equal(mine.activated, false); assert.equal(mine.shippingStatus, 'preparing');
      assert.equal(await codesOf(started.orderId), 1); assert.equal((await db.query("select 1 from payments where kind = 'store'")).rowCount, 1);
      const toBuyer = mails.filter(mail => mail.to[0] === 'buyer@example.com'); assert.equal(toBuyer.length, 1); const { code } = (await db.query('select code from activation_codes where store_order_id = $1', [started.orderId])).rows[0];
      assert.ok(toBuyer[0].html.includes(`/signup#order=${started.orderId}.${started.key}`)); assert.ok(!mails.some(mail => mail.html.includes(code) || mail.html.includes(`${code.slice(0, 3)}-${code.slice(3)}`)));
      assert.equal((await app.waitingShopOrder('buyer@example.com')).id, started.orderId); assert.equal(await app.waitingShopOrder('other@example.com'), null);
      assert.deepEqual(await app.openShopOrder(started.orderId, started.key), { email: 'buyer@example.com', name: customer.name, used: false });
      await assert.rejects(app.openShopOrder(started.orderId, 'x'.repeat(24)), refused('order_missing'));
      await assert.rejects(buy(wallet, 80.5, { email: 'buyer@example.com' }), refused('already_paid'));
      const stranger = await app.storeOrderStatus({ id: started.orderId, key: 'x'.repeat(24) });
      assert.deepEqual(Object.keys(stranger).sort(), ['number', 'private', 'state', 'test'].sort());
    });
    await t.test('nothing is charged without a proved email, or to someone who already subscribed', async () => {
      const send = (email, emailToken) => app.startStoreCheckout({ lines: wallet, customer: { ...customer, email }, emailToken, expectedTotal: 80.5 }, from());
      const before = sessions.length;
      await assert.rejects(send('a@example.com'), refused('email_unverified')); await assert.rejects(send('a@example.com', proofOf('b@example.com')), refused('email_unverified'));
      await assert.rejects(send('a@example.com', app.createSessionToken('x', 'a@example.com', 'creation')), refused('email_unverified'));
      const { id } = (await db.query("insert into users (email) values ('had@example.com') on conflict (email) do update set email = excluded.email returning id")).rows[0];
      await db.query("insert into subscriptions (user_id, plan, status, starts_at, expires_at) values ($1,'annual','active',now(),now() + interval '1 year')", [id]);
      await assert.rejects(send('had@example.com', proofOf('had@example.com')), refused('already_subscribed'));
      assert.equal(sessions.length, before); await db.query('delete from subscriptions where user_id = $1', [id]);
    });
    await t.test('a wrong amount, another order, a test card or a failed payment releases nothing', async () => {
      for (const change of [{ amount: 1 }, { currency: 'USD' }, { merchantReferenceId: crypto.randomUUID() }, { isTest: true }, { status: 'Failed', detailedStatus: 'Failed' }]) {
        const started = await buy(wallet, 80.5); const id = pay(started, change); await notify(started, id);
        const status = await app.storeOrderStatus({ id: started.orderId, key: started.key, geideaOrderId: id });
        assert.equal(status.state, change.status ? 'failed' : 'pending'); assert.equal(await codesOf(started.orderId), 0);
      }
    });
    await t.test('a closed window and a mail outage are finished by the minute job', async () => {
      const started = await buy(wallet, 80.5); pay(started); mailDown = true;
      await db.query("update store_orders set created_at = now() - interval '5 minutes' where id = $1", [started.orderId]);
      await app.retryStoreOrders();
      assert.equal((await app.storeOrderStatus({ id: started.orderId, key: started.key })).emailed, false); assert.equal(await codesOf(started.orderId), 1);
      mailDown = false; await db.query("update store_orders set updated_at = now() - interval '5 minutes'"); await app.retryStoreOrders();
      assert.equal((await app.storeOrderStatus({ id: started.orderId, key: started.key })).emailed, true); assert.equal(await codesOf(started.orderId), 1);
    });
    await t.test('staff ship an order; only the manager sees whole codes', async () => {
      const order = (await admin('store.get')).orders.find(item => item.needsShipping && item.status === 'paid');
      assert.match(order.codes[0].code, /^\w{3}-\w{3}$/);
      assert.equal((await admin('store.get', {}, { ...staff, role: 'staff' })).orders.find(item => item.id === order.id).codes[0].code, '•••-•••');
      await admin('store.ship', { id: order.id, status: 'shipped', tracking: 'TRK1' });
      assert.equal((await admin('store.get')).orders.find(item => item.id === order.id).tracking, 'TRK1');
      const unpaid = (await admin('store.get')).orders.find(item => item.status !== 'paid'); await assert.rejects(admin('store.ship', { id: unpaid.id, status: 'shipped' }));
    });
    await t.test('a shop buyer renews at the shop price; everyone else at the site price', async () => {
      await admin('store.setRenewal', { price: '39' }); assert.equal((await app.getCatalog()).renewalPrice, 39);
      const offer = async () => (await app.getCatalog()).products.find(item => item.id === 'wallet-card').listPrice;
      await db.query("insert into plans (plan, price_sar, discount_percent) values ('annual', 192.24, null) on conflict (plan) do update set price_sar = 192.24, discount_percent = null"); assert.equal(await offer(), 192.24);
      await db.query("update plans set price_sar = 50 where plan = 'annual'"); assert.equal(await offer(), null, 'no struck price unless the site really costs more');
      const user = async email => (await db.query('insert into users (email) values ($1) on conflict (email) do update set email = excluded.email returning id', [email])).rows[0].id;
      const annual = async id => (await app.getPlans(id)).find(plan => plan.plan === 'annual').priceSar;
      const [mine, other] = [await user('shop-renew@example.com'), await user('site-renew@example.com')];
      await db.query("insert into plans (plan, price_sar) values ('annual', 192.24) on conflict (plan) do update set price_sar = excluded.price_sar");
      const site = (await app.getPlans()).find(plan => plan.plan === 'annual').priceSar;
      await db.query('update activation_codes set user_id = $1, used_at = now() where id = (select id from activation_codes where store_order_id is not null and user_id is null limit 1)', [mine]);
      assert.equal(await annual(mine), 39); assert.equal(await annual(other), site); assert.notEqual(site, 39);
    });
    await t.test('one visitor cannot flood the shop with orders', async () => {
      const req = from(); for (let i = 0; i < 12; i += 1) await buy(wallet, 80.5, {}, req);
      await assert.rejects(buy(wallet, 80.5, {}, req), refused('too_many'));
    });
  } finally { global.fetch = realFetch; await db.end(); await app.appPool.end(); }
});
