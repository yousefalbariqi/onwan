const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { MemoryRouter } = require('react-router');

function load(entry, mocks = {}, globals = {}) {
  const { outputFiles } = buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic',
    external: ['react', 'react-dom', 'react-router', ...Object.keys(mocks)], define: { 'import.meta.env': '{}' } });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', ...Object.keys(globals), outputFiles[0].text)(name => mocks[name] ?? require(name), module, module.exports, ...Object.values(globals));
  return module.exports;
}
function markup(Component, props) {
  // Router emits its expected useLayoutEffect SSR warning, which is not a failure.
  return renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Component, props)));
}
function walk(node, predicate, found = []) {
  if (node == null || typeof node !== 'object') return found;
  if (predicate(node)) found.push(node);
  React.Children.forEach(node.props?.children, child => walk(child, predicate, found));
  return found;
}
function setup(kind, { step = 3, failSave = false } = {}) {
  const events = [], errors = [], links = [];
  const pageData = { name: 'صفحتي', bio: '', profileImage: '', links: [] };
  const context = { pageData, updatePageData() {}, updateProfileStyle() {}, addLink: item => links.push(item), saving: false,
    save: async () => { events.push('save'); if (failSave) throw new Error('save failed'); } };
  const hooks = { ...React, useEffect() {}, useId: () => 'logo', useRef: value => ({ current: value }),
    useState: initial => [typeof initial === 'function' ? initial() : initial, value => { if (typeof value === 'string' && value) errors.push(value); }] };
  const { JourneyOnboarding } = load('src/app/pages/JourneyOnboarding.tsx', {
    react: hooks, 'react-dom': { flushSync: fn => fn() },
    'react-router': { useNavigate: () => route => events.push(route) },
    '../context/PageContext': { usePageContext: () => context },
    '../lib/api': { nonprofitCall: async () => events.push('nonprofit-start') },
    '../lib/journeyOnboarding': { onboardingProgress: () => ({ step, chosen: ['image', 'doc-registration'] }), onboardingPending: () => true,
      saveOnboarding() {}, finishOnboarding: value => events.push(`finished:${value}`) },
  });
  return { tree: JourneyOnboarding({ kind }), events, errors, links };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('standard entry uses the same landing with its own identity and policy links', () => {
  const Landing = load('src/app/pages/JourneyLanding.tsx', {}, { window: { matchMedia: () => ({ matches: true }) }, localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null } }).default;
  const html = markup(Landing, { kind: 'standard' });
  assert.match(html, /أنشئ صفحتك/);
  assert.match(html, /href="\/signup"/);
  assert.match(html, /href="\/reports"/);
  assert.match(html, /href="\/refund"/);
  assert.doesNotMatch(html, /باقة عنوان للجمعيات|منتج مخصص للجمعيات|href="\/nonprofit\//);
});
