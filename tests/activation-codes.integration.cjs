// Salla shop codes against a real PostgreSQL. Disposable LOCAL database only: load
// database/schema-live-2026-12-22.sql and database/phase52 and phase53 into
// a database named onwan_test_*, then set ACTIVATION_TEST_DATABASE_URL.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const { Pool } = require('pg');
const url = process.env.ACTIVATION_TEST_DATABASE_URL;

test('shop codes: limits, one use, and activation with no payment', { skip: !url }, async t => {
  const target = new URL(url);
  assert.ok(['localhost', '127.0.0.1'].includes(target.hostname) && target.pathname.startsWith('/onwan_test_'));
  process.env.DATABASE_URL = url; process.env.SESSION_SECRET = 'local-test-only';
  const { outputFiles } = buildSync({ stdin: { contents: `
    export * from './api/_lib/activationCodes.ts'; export { redeemFreeCode, checkFreeCode } from './api/_lib/freeCode.ts';
    export { pool as appPool } from './api/_lib/db.ts'; export { default as creationEmail } from './api/auth/creation-email.ts'; export { default as signup } from './api/auth/signup.ts'; export { default as creationDraft } from './api/creation-draft.ts';`, resolveDir: process.cwd() },
    bundle: true, platform: 'node', format: 'cjs', write: false, external: ['pg', 'cloudflare:sockets', 'pg-native'], logLevel: 'error' });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', outputFiles[0].text)(require, module, module.exports);
  const app = module.exports;
  const db = new Pool({ connectionString: url, max: 4 });
  const staff = { id: null, name: 'مدير', role: 'manager' };
  const run = (action, params = {}) => app.activationAdminHandlers[action].run(params, staff, {});
  const refused = code => error => error.code === code;
  let people = 0;
  // No live mail: what would have gone to Resend is kept here.
  process.env.RESEND_API_KEY = 're_local_test'; delete process.env.SUPPORT_EMAIL;
  const mails = []; let mailDown = false; const realFetch = global.fetch;
  global.fetch = async (url, init) => {
    assert.match(String(url), /^https:\/\/api\.resend\.com\/emails/);
    mails.push({ ...JSON.parse(init.body), key: new Headers(init.headers).get('idempotency-key') });
    return mailDown ? new Response('{"name":"application_error","message":"down"}', { status: 500 }) : Response.json({ id: 'local' });
  };
  const customer = async () => {
    const n = ++people;
    const id = (await db.query('insert into users (email, email_verified_at) values ($1, now()) returning id', [`buyer${n}@example.com`])).rows[0].id;
    await db.query('insert into username_reservations (username, user_id) values ($1, $2)', [`buyer-${n}`, id]);
    await db.query(`insert into pages (user_id, display_name, status, draft_json) values ($1, 'مقهى', 'draft', $2::jsonb)`, [id, JSON.stringify({ name: 'مقهى', username: `buyer-${n}`, bio: 'قهوة', links: [], theme: {}, socialLinks: [] })]);
    return { id };
  };
  try {
    await db.query('truncate users, activation_codes, creation_email_drafts, verification_codes,  login_failures, discount_codes, payments cascade');
    await db.query("insert into plans (plan, price_sar) values ('annual', 180), ('monthly', 19) on conflict (plan) do update set price_sar = excluded.price_sar");

    assert.deepEqual(await run('activationCodes.create', { batch: 'سلة', count: 100 }), { made: 100 });
    await assert.rejects(run('activationCodes.create', { batch: 'سلة', count: 501 }));
    const { codes } = await run('activationCodes.list');
    assert.equal(codes.length, 100);
    assert.ok(codes.every(row => /^[2-9A-HJKMNP-TV-Z]{3}-[2-9A-HJKMNP-TV-Z]{3}$/.test(row.code)));
    const next = () => codes.pop().code;

    await t.test('a right code, however it is typed, is accepted and its date kept', async () => {
      const code = next();
      await app.checkActivationCode(` ${code.toLowerCase().replace('-', ' ')} `, 'ip:a');
      const first = (await db.query('select entered_at, used_at from activation_codes where code = $1', [code.replace('-', '')])).rows[0];
      assert.ok(first.entered_at); assert.equal(first.used_at, null);
      await app.checkActivationCode(code, 'ip:a');
      assert.deepEqual((await db.query('select entered_at from activation_codes where code = $1', [code.replace('-', '')])).rows[0].entered_at, first.entered_at);
      assert.equal((await db.query('select 1 from login_failures')).rowCount, 0, 'right codes leave no mark');
    });

    await t.test('six wrong tries, then a wait, even for a right code and for many at once', async () => {
      const results = await Promise.allSettled(Array.from({ length: 20 }, () => app.checkActivationCode('ZZZZZZ', 'ip:b')));
      assert.ok(results.filter(item => item.reason?.code === 'activation_invalid').length <= 6);
      for (let i = 0; i < 6; i += 1) await app.checkActivationCode('ZZZZZZ', 'ip:c').catch(() => {});
      await assert.rejects(app.checkActivationCode(next(), 'ip:c'), refused('activation_locked'));
      await app.checkActivationCode(next(), 'ip:d');
      await db.query("update login_failures set failed_at = now() - interval '16 minutes'");
      await app.checkActivationCode(next(), 'ip:c');
    });

    await t.test('guessing from many addresses has a ceiling', async () => {
      await db.query("insert into login_failures (scope, identifier) select 'activation', 'ip:' || n from generate_series(1, 200) n");
      await assert.rejects(app.checkActivationCode(next(), 'ip:new'), refused('activation_locked'));
      await db.query('delete from login_failures');
    });

    await t.test('the last step publishes for a year with nothing to pay', async () => {
      const user = await customer(); const code = next();
      const result = await app.redeemFreeCode({ code }, user);
      assert.equal(result.state, 'published');
      const row = (await db.query(`select p.status, p.draft_json, s.plan, s.status as sub, s.expires_at > now() + interval '364 days' as year, a.used_at, a.entered_at,
        pay.amount::float as amount, pay.label from pages p join subscriptions s using (user_id) join activation_codes a using (user_id) join payments pay using (user_id) where p.user_id = $1`, [user.id])).rows[0];
      assert.equal(row.status, 'published'); assert.equal(row.draft_json, null); assert.equal(row.plan, 'annual'); assert.equal(row.sub, 'active');
      assert.ok(row.year && row.used_at && row.entered_at); assert.equal(row.amount, 0); assert.match(row.label, /سلة/);
      assert.equal((await app.redeemFreeCode({ code }, user)).state, 'published', 'a lost answer can be asked for again');
      await assert.rejects(app.checkActivationCode(code, 'ip:e'), refused('activation_used'));
    });

    await t.test('two people, one code, at the same moment: one wins and the other keeps a draft', async () => {
      const pair = [await customer(), await customer()]; const code = next();
      const results = await Promise.allSettled(pair.map(user => app.redeemFreeCode({ code }, user)));
      assert.deepEqual(results.map(item => item.status).sort(), ['fulfilled', 'rejected']);
      const lost = pair[results.findIndex(item => item.status === 'rejected')];
      assert.equal(results.find(item => item.status === 'rejected').reason.code, 'activation_used');
      const page = (await db.query('select status, draft_json from pages where user_id = $1', [lost.id])).rows[0];
      assert.equal(page.status, 'draft'); assert.ok(page.draft_json);
      assert.equal((await db.query('select 1 from subscriptions where user_id = $1', [lost.id])).rowCount, 0);
    });

    await t.test('an account cannot guess through the checkout box, and discount codes still work', async () => {
      const user = await customer(); await db.query('delete from login_failures');
      for (let i = 0; i < 6; i += 1) await assert.rejects(app.checkFreeCode({ code: 'ZZZZZZ' }, user));
      await assert.rejects(app.checkFreeCode({ code: next() }, user), refused('activation_locked'));
      await db.query("insert into discount_codes (code, kind, value) values ('PARTNER', 'percent', 100)");
      assert.equal((await app.redeemFreeCode({ code: 'partner' }, await customer())).state, 'published');
      assert.equal((await db.query("select used_count from discount_codes where code = 'PARTNER'")).rows[0].used_count, 1);
    });

    await t.test('the email right after the code: the code is theirs, the page comes back, and the account is clean', async () => {
      await db.query('delete from login_failures');
      const call = async (handler, body, { token, method = 'POST' } = {}) => {
        let status = 200, out = '';
        const res = { setHeader() {}, getHeader() {}, status(value) { status = value; return res; }, writeHead(value) { status = value; }, json(value) { out = JSON.stringify(value); return res; }, send(value) { out = value; return res; }, end(value) { if (value) out = value; }, get statusCode() { return status; }, set statusCode(value) { status = value; } };
        await handler({ method, headers: token ? { authorization: `Bearer ${token}` } : {}, body, query: {} }, res);
        return { status, ...JSON.parse(out || '{}') };
      };
      const verify = async (email, activationCode) => {
        await db.query("insert into verification_codes (email, code, purpose, expires_at) values ($1, '1234', 'creation_draft', now() + interval '5 minutes')", [email]);
        return call(app.creationEmail, { action: 'verify', email, code: '1234', activationCode });
      };
      const code = next();
      const mine = await verify('owner@example.com', code);
      assert.ok(mine.token); assert.equal(mine.pageData, null);
      assert.equal((await run('activationCodes.list')).codes.find(row => row.code === code).email, 'owner@example.com');
      assert.equal((await app.checkActivationCode(code, 'ip:g')).started, true);
      assert.equal((await verify('other@example.com', code)).code, 'activation_bound');
      await assert.rejects(app.redeemFreeCode({ code }, await customer()), refused('activation_bound'));

      const page = { name: 'مقهى', bio: '', links: [], theme: {}, socialLinks: [], chat: { v: 1, stage: 'steps', step: 3 } };
      assert.equal((await call(app.creationDraft, { pageData: page, revision: mine.revision, operationId: 'one' }, { token: mine.token, method: 'PATCH' })).status, 200);
      assert.deepEqual((await call(app.creationEmail, { action: 'bind-code', activationCode: code }, { token: mine.token })).pageData, page, 'same device');
      assert.deepEqual((await verify('owner@example.com', code)).pageData, page, 'another device');
      assert.equal((await call(app.creationEmail, { action: 'bind-code', activationCode: code })).status, 401);

      const account = await call(app.signup, { username: 'owner-cafe', email: 'owner@example.com', passwordless: true, organizationName: 'مقهى', creationToken: mine.token, termsAccepted: true });
      assert.ok(account.token);
      const user = (await db.query("select u.id, p.draft_json from users u join pages p on p.user_id = u.id where email = 'owner@example.com'")).rows[0];
      assert.equal(user.draft_json.chat, undefined, 'the chat position never reaches the page');
      assert.equal((await app.redeemFreeCode({ code }, user)).state, 'published');
      // Without a shop code the same door behaves as before.
      const visitor = await verify('visitor@example.com');
      assert.ok(visitor.token);
    });

    await t.test('support hears once when a code is accepted for an email', async () => {
      await db.query('delete from login_failures'); mails.length = 0;
      const code = next();
      await app.checkActivationCode(code, 'ip:h');
      assert.equal(mails.length, 0, 'typing the code alone is not yet tied to an email');
      await Promise.all([1, 2, 3].map(() => app.bindActivationCode(code, 'notify@example.com', 'ip:h')));
      await app.bindActivationCode(code, 'notify@example.com', 'ip:h');
      await assert.rejects(app.bindActivationCode(code, 'thief@example.com', 'ip:h'), refused('activation_bound'));
      await assert.rejects(app.bindActivationCode('ZZZZZZ', 'thief@example.com', 'ip:h'), refused('activation_invalid'));
      assert.equal(mails.length, 1);
      assert.deepEqual(mails[0].to, ['support@onwan.link']);
      assert.ok(mails[0].subject.includes(code) && mails[0].html.includes('notify@example.com') && mails[0].key);

      const bound = await customer(); await db.query("update users set email = 'notify@example.com' where id = $1", [bound.id]);
      await app.redeemFreeCode({ code }, { ...bound, email: 'notify@example.com' });
      assert.equal(mails.length, 1, 'activation of a tied code is not a second notice');

      const direct = await customer(); const other = next();
      await app.redeemFreeCode({ code: other }, { ...direct, email: 'direct@example.com' });
      assert.equal(mails.length, 2, 'an existing account at the checkout');
      assert.ok(mails[1].html.includes('direct@example.com') && mails[1].subject.includes(other));

      mailDown = true; const third = next();
      await app.bindActivationCode(third, 'down@example.com', 'ip:h');
      mailDown = false;
      assert.equal((await run('activationCodes.list')).codes.find(row => row.code === third).email, 'down@example.com', 'a mail failure never stops the buyer');
    });

    await t.test('a cancelled code stops working; a used one cannot be cancelled', async () => {
      const row = codes.pop(); await run('activationCodes.revoke', { id: row.id });
      await assert.rejects(app.checkActivationCode(row.code, 'ip:f'), refused('activation_invalid'));
      await assert.rejects(app.redeemFreeCode({ code: row.code }, await customer()), refused('activation_invalid'));
      const used = (await run('activationCodes.list')).codes.find(item => item.usedAt);
      await assert.rejects(run('activationCodes.revoke', { id: used.id }));
    });
  } finally { global.fetch = realFetch; await db.end(); await app.appPool.end?.(); }
});
