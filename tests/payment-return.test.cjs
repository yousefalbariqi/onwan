// A payment that did not finish must never leave the buyer waiting for good.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const { build } = require('esbuild');
let verdict;
before(async () => {
  const { outputFiles } = await build({ entryPoints: ['src/app/lib/paymentReturn.ts'], bundle: true, platform: 'node', format: 'cjs', write: false });
  const module = { exports: {} }; new Function('module', 'exports', outputFiles[0].text)(module, module.exports); verdict = module.exports.paymentVerdict;
});
test('a refused attempt is told as failed, after a short wait for a late «paid»', () => {
  assert.equal(verdict('100', 1), 'wait'); assert.equal(verdict('100', 4), 'failed'); assert.equal(verdict('073', 4), 'failed');
});
test('a done or silent answer is never called failed; it becomes «unsure»', () => {
  for (const code of ['000', null]) { assert.equal(verdict(code, 4), 'wait'); assert.equal(verdict(code, 15), 'unsure'); assert.equal(verdict(code, 30), 'unsure'); }
});
