const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const { outputFiles } = buildSync({ entryPoints: ['src/app/lib/wideEditor.ts'], bundle: true, platform: 'node', format: 'cjs', write: false, external: ['react'] });
const module_ = { exports: {} };
new Function('require', 'module', 'exports', outputFiles[0].text)(require, module_, module_.exports);
const { phoneFit } = module_.exports;

test('the drawn phone always fits its canvas and stays readable on short laptops', () => {
  for (const [width, height] of [[908, 836], [840, 616], [740, 544], [740, 387], [400, 1116], [1400, 1016]]) {
    const { scale, height: phone } = phoneFit(width, height);
    assert.ok((390 + 20) * scale <= width, `${width}x${height} too wide`);
    assert.ok((phone + 20) * scale <= height, `${width}x${height} too tall`);
    assert.ok(scale >= .8 && scale <= 1, `${width}x${height} scale ${scale}`);
  }
});
