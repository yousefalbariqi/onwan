const { test } = require('node:test'); const assert = require('node:assert/strict'); const { buildSync } = require('esbuild');
function load(entry, mocks) { const { outputFiles } = buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', write: false, external: Object.keys(mocks) }); const module = { exports: {} }; new Function('require', 'module', 'exports', outputFiles[0].text)(name => mocks[name] ?? require(name), module, module.exports); return module.exports; }
class HttpError extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code; } }

// A fake transaction: answers the reads startFreeTrial makes and records every write.
function setup(page) {
  const sql = []; const saved = [];
  const client = { query: async (text, params) => {
    sql.push(text);
    if (text.includes('email_verified_at')) return { rowCount: 1, rows: [{}] };
    if (text.startsWith('select 1 from subscriptions')) return { rowCount: 0, rows: [] };
    if (text.startsWith('select 1 from usernames')) return { rowCount: 1, rows: [{}] };
    if (text.includes('draft_json from pages')) return { rowCount: page ? 1 : 0, rows: page ? [page] : [] };
    return { rowCount: 1, rows: [] };
  }, release() {} };
  const { startFreeTrial } = load('api/_lib/account.ts', {
    './http.js': { HttpError },
    './db.js': { pool: { connect: async () => client, query: client.query } },
    './page.js': { savePageData: async (id, data, options) => { assert.equal(options.client, client); saved.push({ id, data }); } },
    './partnerReferral.js': { convertReferral: async () => {}, getReferralOffer: async () => null },
    './demoPrices.js': { DEMO_PRICES: {}, demoPricesOn: () => false },
  });
  return { startFreeTrial, sql, saved };
}

test('starting the free trial publishes the chat design, not just the status (note 123)', async () => {
  const design = { name: 'صفحتي', bio: 'نبذة', links: [{ title: 'واتساب', url: 'https://wa.me/966500000000' }], theme: { id: 'sea' } };
  const h = setup({ status: 'draft', draft_json: design });
  await h.startFreeTrial('owner');
  assert.deepEqual(h.saved, [{ id: 'owner', data: design }]);
  assert.ok(h.sql.some(s => s.includes('draft_json = null')), 'the published draft is cleared');
  const publish = h.sql.findIndex(s => s.includes("status = 'published'"));
  assert.ok(publish > h.sql.findIndex(s => s.includes('draft_json from pages')), 'content is saved before the page goes live');
  assert.equal(h.sql.at(-1), 'commit');
});

test('an unfinished form stays in the draft while the rest goes live', async () => {
  const h = setup({ status: 'draft', draft_json: { name: 'صفحتي', editorForm: { type: 'link' } } });
  await h.startFreeTrial('owner');
  assert.deepEqual(h.saved[0].data, { name: 'صفحتي' });
  assert.ok(!h.sql.some(s => s.includes('draft_json = null')));
});

test('no draft and a suspended page publish no content', async () => {
  for (const page of [{ status: 'draft', draft_json: null }, { status: 'suspended', draft_json: { name: 'x' } }]) {
    const h = setup(page);
    await h.startFreeTrial('owner');
    assert.equal(h.saved.length, 0);
  }
});
