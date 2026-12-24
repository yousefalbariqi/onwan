const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
function load(entry, mocks = {}, globals = {}) {
  const { outputFiles } = buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic', loader: { '.css': 'empty' }, external: ['react', 'react-dom', 'react-router', ...Object.keys(mocks)], define: { 'import.meta.env': '{}' } });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', ...Object.keys(globals), outputFiles[0].text)(name => mocks[name] ?? require(name), module, module.exports, ...Object.values(globals));
  return module.exports;
}
test('insertion preserves normal order, section membership, and missing-anchor fallback', () => {
  const { insertSectionItemAfter } = load('shared/linkSections.ts');
  const items = [{ id: 'one' }, { id: 'two' }];
  assert.deepEqual(insertSectionItemAfter(items, { id: 'new' }, 'one').map(item => item.id), ['one', 'new', 'two']);
  assert.deepEqual(insertSectionItemAfter(items, { id: 'new' }, null).map(item => item.id), ['new', 'one', 'two']);
  assert.deepEqual(insertSectionItemAfter(items, { id: 'new' }, 'missing').map(item => item.id), ['one', 'two', 'new']);
  const grouped = [{ id: 'heading', display: { kind: 'heading', sectionId: 'g' } }, { id: 'member', display: { sectionId: 'g' } }, { id: 'last' }];
  const next = insertSectionItemAfter(grouped, { id: 'new' }, 'member');
  assert.deepEqual(next.map(item => item.id), ['heading', 'member', 'new', 'last']);
  assert.equal(next[2].display.sectionId, 'g');
  assert.deepEqual(grouped.map(item => item.id), ['heading', 'member', 'last']);
});
test('adding a group after a member keeps groups whole', () => {
  const { insertSectionItemAfter } = load('shared/linkSections.ts');
  const items = [{ id: 'g1', display: { kind: 'heading', sectionId: 'old' } }, { id: 'a', display: { sectionId: 'old' } }, { id: 'b', display: { sectionId: 'old' } }, { id: 'last' }];
  const next = insertSectionItemAfter(items, { id: 'g2', display: { kind: 'heading', sectionId: 'new' } }, 'a');
  assert.deepEqual(next.map(item => item.id), ['g1', 'a', 'b', 'g2', 'last']);
});
test('published renderer has normal links and no editing controls; inline controls are opt-in', () => {
  const { mergeWithDefaults } = load('src/app/context/PageContext.tsx');
  const { PageView } = load('src/app/components/PageView.tsx');
  const data = mergeWithDefaults({ name: 'اسمي', bio: 'نبذتي', links: [{ id: 'one', title: 'موقعي', url: 'https://example.org' }] });
  const render = props => renderToStaticMarkup(React.createElement(PageView, { data, variant: 'public', ...props }));
  const publicHtml = render({});
  assert.match(publicHtml, /href="https:\/\/example.org"/);
  assert.doesNotMatch(publicHtml, /onwan-inline|تعديل الاسم|أضف إلى صفحتك/);
  const editorHtml = render({ onIdentityClick() {}, onItemClick() {}, onAddAfter() {}, selectedItemId: 'one' });
  assert.match(editorHtml, /تعديل الاسم/); assert.match(editorHtml, /تعديل الصورة/); assert.match(editorHtml, /تعديل النبذة/);
  assert.match(editorHtml, /أضف إلى صفحتك/); assert.match(editorHtml, /is-selected/);
});
function draftSource({ fail = false, creationToken = null } = {}) {
  const session = new Map(), records = new Map(), writes = [], cloudWrites = [];
  const storage = { getItem: key => session.get(key) ?? null, setItem: (key, value) => session.set(key, value) };
  const templates = { readCreationDraft: () => JSON.parse(session.get('draft') || 'null'), saveCreationDraft: data => { session.set('draft', JSON.stringify(data)); session.set('onwan_guest_creation_stamp', String(Date.now())); return true; } };
  const api = load('src/app/lib/creationDraftSource.ts', {
    './draftRecovery': { readRecovery: async key => records.get(key) ?? null, writeRecovery: async (record, key) => { if (fail) throw Error('quota'); records.set(key, record); writes.push(record); } },
    './creationTemplates': templates,
    './creationCloud': { creationSession: () => creationToken ? { token: creationToken } : null, readCloudCreation: async () => ({}), storeCreationSession() {}, writeCloudCreation: async data => { cloudWrites.push(data); return data; } },
  }, { sessionStorage: storage, crypto });
  return { source: api.createGuestPageSource(), create: api.createGuestPageSource, session, records, writes, cloudWrites };
}
test('guest source saves incomplete forms durably and resumes the same draft across editor modes', async () => {
  const h = draftSource();
  const data = { name: 'اسم', links: [], editorForm: { form: { title: 'ملف غير مكتمل' } } };
  await h.source.saveDraft(data);
  assert.deepEqual((await h.create().load()).pageData, data);
  assert.equal(h.writes[0].owner, 'guest');
  assert.equal(h.source.uploadToken(), null);
});
test('guest snapshots are ordered and an IndexedDB failure is reported instead of claiming a save', async () => {
  const h = draftSource();
  await Promise.all([h.source.saveDraft({ name: 'first', links: [] }), h.create().saveDraft({ name: 'latest', links: [] })]);
  assert.equal((await h.create().load()).pageData.name, 'latest');
  assert.ok(h.writes.at(-1).sequence > h.writes[0].sequence);
  await assert.rejects(draftSource({ fail: true }).source.saveDraft({ name: 'file', links: [] }), /quota/);
});

test('durable guest media wins over an older session copy and does not leak into a new tab', async () => {
  const h = draftSource();
  const media = { name: 'with file', links: [{ id: 'pdf', url: 'data:application/pdf;base64,JVBERi0=', fileName: 'report.pdf' }] };
  await h.source.saveDraft(media);
  h.session.set('draft', JSON.stringify({ name: 'old', links: [] }));
  h.session.set('onwan_guest_creation_stamp', '1');
  assert.deepEqual((await h.create().load()).pageData.links, media.links);
  h.session.clear();
  await assert.rejects(h.create().load(), /اختر تصميمًا/);
});

function workspace({ failDraft = false, pending = false, dirtyPage = false, localOnly = true, published = false } = {}) {
  let cursor = 0; const slots = [], actions = [];
  let data = { name: 'اسمي', bio: '', profileImage: '', theme: { background: '#fff', textColor: '#111' }, wallpaper: { type: 'color', value: '#ffffff' }, profileStyle: { type: 'circle' }, buttonStyle: { shape: 'pill' }, links: [{ id: 'first' }, { id: 'last' }] };
  let baseline = structuredClone(data);
  const live = structuredClone(data);
  if (dirtyPage) data = { ...data, bio: 'تعديل محلي' };
  const PageView = () => null, LinkEditor = () => null;
  const noop = () => null;
  const hooks = { ...React, useEffect() {}, useLayoutEffect() {}, useCallback: callback => callback, useRef: value => slots[cursor++] ??= { current: value }, useState: initial => {
    const index = cursor++; if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
    return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
  } };
  const Component = load('src/app/components/InlinePageEditor.tsx', {
    react: hooks,
    '../context/PageContext': { FONT_OPTIONS: [{ id: 'cairo', name: 'Cairo', family: 'Cairo, sans-serif' }], usePageContext: () => ({
      pageData: data, savedDraftData: baseline, savedPageData: live, account: published ? { pageStatus: 'published' } : undefined, enableManualDraftSaving() {},
      discardDraftChanges: async () => { actions.push('discard'); data = structuredClone(baseline); },
      loadingPage: false, saving: false, conflict: false, draftState: 'saved', canUndo: true, canRedo: true,
      saveDraft: async () => { actions.push('draft'); if (failDraft) throw Error('save failed'); baseline = structuredClone(data); },
      save: async () => { actions.push('save'); }, hasPendingChanges: () => pending,
      undo: () => actions.push('undo'), redo: () => actions.push('redo'), updatePageData() {}, moveLink() {},
    }) },
    '../lib/editorPreview': { editorPreview: data => data, withSampleLinks: data => data, draftHasContent: draft => Boolean(draft?.form?.title) },
    './PageView': { PageView }, './LinkEditor': { LinkEditor }, './TemporaryPasswordGate': { TemporaryPasswordGate: noop },
    './MobileHeaderEditor': { MobileHeaderEditor: noop }, './FormattingTextarea': { FormattingTextarea: noop },
    './WallpaperEditor': { WallpaperEditor: noop }, './StyleEditor': { StyleEditor: noop },
    './CreationInlineTemplates': { CreationInlineTemplates: noop },
  }).InlinePageEditor;
  return { actions, PageView, LinkEditor, render() { cursor = 0; return Component({ localOnly, onAdvanced: () => actions.push('advanced'), onBack: () => actions.push('back'), onContinue: () => actions.push('continue'), continueLabel: 'حفظ صفحتي' }); } };
}
function nodes(node, predicate, found = []) {
  if (!node || typeof node !== 'object') return found;
  if (predicate(node)) found.push(node);
  React.Children.forEach(node.props?.children, child => nodes(child, predicate, found)); return found;
}
const settle = () => new Promise(resolve => setImmediate(resolve));
test('workspace has one add control, no repeated insertion slots, and appends through the existing content editor', () => {
  const h = workspace(); let tree = h.render();
  assert.equal(nodes(tree, n => n.type === h.PageView)[0].props.onAddAfter, undefined);
  // Editor constitution step 5: the one add control is «+» in the middle of the dock, not inside the page.
  const add = nodes(tree, n => n.props?.className === 'inline-editor__dock-add'); assert.equal(add.length, 1);
  const page = nodes(tree, n => n.type === h.PageView)[0];
  assert.equal(nodes(page, n => n.props?.className === 'inline-editor__dock-add').length, 0);
  assert.equal(nodes(tree, n => n.props?.className === 'inline-editor__dock-actions').length, 0);
  assert.equal(nodes(tree, n => n.props?.className === 'inline-editor__more-actions').length, 0);
  // Step 12: «+» opens the kinds menu first; choosing «زر» goes straight to its form.
  add[0].props.onClick(); tree = h.render();
  const menu = nodes(tree, n => n.props?.className === 'inline-editor__add-menu')[0]; assert.ok(menu);
  nodes(menu, n => n.props?.role === 'menuitem')[0].props.onClick(); tree = h.render();
  const editor = nodes(tree, n => n.type === h.LinkEditor)[0];
  assert.equal(editor.props.addRequest.afterId, 'last'); assert.equal(editor.props.addRequest.kind, 'link'); assert.equal(editor.props.focusId, null);
  assert.equal(nodes(tree, n => n.props?.className === 'inline-editor__design-tools')[0].props.children.length, 5);
});
test('preview and clean navigation do not send draft writes', async () => {
  const h = workspace(); let tree = h.render();
  nodes(tree, n => n.props?.className === 'inline-editor__preview-action')[0].props.onClick(); await settle();
  tree = h.render(); assert.ok(tree.props.className.includes('is-preview'));
  assert.equal(nodes(tree, n => n.props?.className === 'inline-editor__dock').length, 0);
  assert.equal(nodes(tree, n => n.props?.className === 'inline-editor__dock-add').length, 0);
  assert.equal(nodes(tree, n => n.type === h.PageView)[0].props.onIdentityClick, undefined);
  assert.deepEqual(h.actions, []);
  nodes(tree, n => n.props?.['aria-label'] === 'العودة')[0].props.onClick(); await settle();
  assert.deepEqual(h.actions, ['back']);
});
test('header save retains completion checks and blocks navigation when newer changes remain', async () => {
  for (const pending of [false, true]) {
    const h = workspace({ pending, localOnly: false });
    nodes(h.render(), n => String(n.props?.className).split(' ').includes('inline-editor__save'))[0].props.onClick(); await settle();
    assert.equal(h.actions.includes('save'), true); assert.equal(h.actions.includes('continue'), !pending);
    if (pending) assert.ok(nodes(h.render(), n => n.props?.role === 'alert').length > 0);
  }
});
test('dirty navigation is blocked without silently saving; a failed explicit save keeps the changes', async () => {
  const h = workspace({ failDraft: true, dirtyPage: true });
  // Editor constitution step 1: back is hidden while there are unsaved edits.
  assert.equal(nodes(h.render(), n => n.props?.['aria-label'] === 'العودة').length, 0);
  assert.deepEqual(h.actions, []);
  nodes(h.render(), n => String(n.props?.className).split(' ').includes('inline-editor__save'))[0].props.onClick(); await settle();
  assert.deepEqual(h.actions, ['draft']);
  assert.ok(nodes(h.render(), n => n.props?.role === 'alert').length > 0);
});


test('identity panel leaves a clear inert live preview, expands and closes without a manual save action', async () => {
  const h = workspace(); let tree = h.render();
  nodes(tree, n => n.props?.className === 'inline-editor__design-tools')[0].props.children[0].props.onClick();
  tree = h.render();
  assert.ok(tree.props.className.includes('has-panel'));
  assert.equal(nodes(tree, n => n.type === 'main')[0].props.inert, true);
  assert.equal(nodes(tree, n => n.props?.className === 'inline-editor__sheet-footer').length, 0);
  assert.equal(nodes(tree, n => String(n.props?.className).split(' ').includes('inline-editor__save'))[0].props.disabled, false);
  const handle = nodes(tree, n => n.props?.className === 'inline-editor__handle')[0];
  handle.props.onClick();
  assert.ok(h.render().props.className.includes('is-panel-expanded'));
  nodes(tree, n => n.props?.className === 'inline-editor__done')[0].props.onClick(); await settle();
  assert.equal(h.render().props.className.includes('has-panel'), false);
  assert.deepEqual(h.actions, []);
});


test('panel exit holds its last frame until the native dialog is hidden', async () => {
  const { closeInlinePanel } = load('src/app/lib/inlinePanelMotion.ts', {});
  const order = []; let finish;
  const finished = new Promise(resolve => { finish = resolve; });
  const element = { animate(frames, options) { assert.equal(options.fill, 'forwards'); order.push('animate'); return { finished, cancel() { order.push('release'); } }; }, close() { order.push('hide'); } };
  const closing = closeInlinePanel(element, false);
  assert.deepEqual(order, ['animate']);
  finish(); await closing;
  assert.deepEqual(order, ['animate', 'hide', 'release']);
});
test('reduced motion closes immediately without creating an animation', async () => {
  const { closeInlinePanel } = load('src/app/lib/inlinePanelMotion.ts', {});
  let closed = false;
  await closeInlinePanel({ close() { closed = true; }, animate() { throw Error('unexpected animation'); } }, true);
  assert.equal(closed, true);
});
test('an interrupted exit still hides the panel before releasing its held frame', async () => {
  const { closeInlinePanel } = load('src/app/lib/inlinePanelMotion.ts', {});
  const order = [];
  await closeInlinePanel({ animate() { return { finished: Promise.reject(Error('interrupted')), cancel() { order.push('release'); } }; }, close() { order.push('hide'); } }, false);
  assert.deepEqual(order, ['hide', 'release']);
});


test('dirty header offers save/cancel; save restores next without navigating', async () => {
  const h = workspace({ dirtyPage: true });
  let tree = h.render();
  assert.equal(nodes(tree, n => n.props?.className === 'inline-editor__cancel').length, 1);
  nodes(tree, n => String(n.props?.className).split(' ').includes('inline-editor__save'))[0].props.onClick(); await settle();
  tree = h.render();
  assert.deepEqual(h.actions, ['draft']);
  assert.equal(nodes(tree, n => n.props?.className === 'inline-editor__cancel').length, 0);
  nodes(tree, n => String(n.props?.className).split(' ').includes('inline-editor__save'))[0].props.onClick(); await settle();
  assert.deepEqual(h.actions, ['draft', 'continue']);
});
test('confirmed cancel restores the saved snapshot without a draft write', async () => {
  const h = workspace({ dirtyPage: true });
  nodes(h.render(), n => n.props?.className === 'inline-editor__cancel')[0].props.onClick();
  nodes(h.render(), n => n.props?.className === 'inline-editor__discard-confirm')[0].props.onClick(); await settle();
  assert.deepEqual(h.actions, ['discard']);
  assert.equal(nodes(h.render(), n => n.props?.className === 'inline-editor__cancel').length, 0);
});
test('local recovery keeps unsaved input separate from the last confirmed snapshot', async () => {
  const h = draftSource();
  await h.source.saveDraft({ name: 'saved', links: [] });
  await h.source.backupDraft({ name: 'local edit', links: [] });
  const loaded = await h.create().load();
  assert.equal(loaded.pageData.name, 'local edit');
  assert.equal(loaded.savedDraftData.name, 'saved');
});


test('guest browser backups and local cancel never call the cloud writer', async () => {
  const h = draftSource();
  await h.source.saveDraft({ name: 'confirmed', links: [] });
  assert.equal(h.cloudWrites.length, 1);
  for (const name of ['one', 'two', 'three']) await h.source.backupDraft({ name, links: [] });
  assert.equal(h.cloudWrites.length, 1);
  const loaded = await h.source.load();
  assert.equal(loaded.pageData.name, 'three');
  await h.source.backupDraft(loaded.savedDraftData);
  assert.equal((await h.source.load()).pageData.name, 'confirmed');
  assert.equal(h.cloudWrites.length, 1);
});


test('header contains only navigation when clean, and direct history/save/cancel while editing', () => {
  for (const dirtyPage of [false, true]) {
    const h = workspace({ dirtyPage });
    const header = nodes(h.render(), n => n.type === 'header' && n.props.className === 'inline-editor__toolbar')[0];
    const buttons = nodes(header, n => n.type === 'button');
    assert.ok(buttons.length > 0);
    assert.equal(nodes(header, n => n.props?.className === 'inline-editor__cancel').length, dirtyPage ? 1 : 0);
    assert.equal(nodes(header, n => n.props?.['aria-label'] === 'مشاركة الصفحة').length, dirtyPage ? 0 : 1);
    if (dirtyPage) {
      assert.equal(nodes(header, n => String(n.props?.className).split(' ').includes('inline-editor__save'))[0].props.disabled, false);
      nodes(header, n => n.props?.['aria-label'] === 'تراجع عن التعديل')[0].props.onClick();
      nodes(header, n => n.props?.['aria-label'] === 'إعادة التعديل')[0].props.onClick();
      assert.deepEqual(h.actions, ['undo', 'redo']);
    }
    assert.equal(nodes(header, n => n.type === 'details').length, 0);
    assert.equal(nodes(header, n => n.props?.['aria-label'] === 'معاينة').length, 0);
    assert.equal(nodes(header, n => n.props?.className === 'inline-editor__history').length, dirtyPage ? 1 : 0);
    assert.equal(nodes(header, n => n.props?.['aria-label'] === 'العودة').length, dirtyPage ? 0 : 1);
  }
});


test('tapping the small preview closes the tools without saving or discarding, and the tool reopens', async () => {
  const h = workspace({ dirtyPage: true });
  let tree = h.render();
  nodes(tree, n => n.props?.className === 'inline-editor__design-tools')[0].props.children[0].props.onClick();
  tree = h.render();
  assert.equal(nodes(tree, n => n.type === 'main')[0].props.inert, true);
  const target = nodes(tree, n => n.props?.className === 'inline-editor__preview-dismiss')[0];
  assert.equal(target.props['aria-label'], 'تكبير معاينة الصفحة وإغلاق لوحة الأدوات');
  target.props.onClick(); await settle();
  tree = h.render();
  assert.equal(tree.props.className.includes('has-panel'), false);
  assert.equal(nodes(tree, n => n.props?.className === 'inline-editor__cancel').length, 1);
  assert.deepEqual(h.actions, []);
  nodes(tree, n => n.props?.className === 'inline-editor__design-tools')[0].props.children[0].props.onClick();
  assert.ok(h.render().props.className.includes('has-panel'));
  assert.deepEqual(h.actions, []);
});


test('an idle cancelled page animation cannot block closing an expanded panel', { timeout: 1000 }, async () => {
  const { settleInlinePageMotion } = load('src/app/lib/inlinePanelMotion.ts');
  await settleInlinePageMotion({ playState: 'idle', finished: new Promise(() => {}) });
});


test('creation video uploads use the scoped creation credential instead of requiring account login', () => {
  assert.equal(draftSource({ creationToken: 'creation-only-token' }).source.uploadToken(), 'creation-only-token');
  assert.equal(draftSource().source.uploadToken(), null);
});


test('mobile dock matches the requested desktop section order', () => {
  const h = workspace();
  const nav = nodes(h.render(), n => n.props?.className === 'inline-editor__design-tools')[0];
  assert.deepEqual(nav.props.children.map(button => button.props['aria-label'] ?? button.props.children[1].props.children), ['المحتوى', 'الهوية', 'إضافة محتوى', 'التصميم', 'الإعدادات']);
});


test('prelaunch settings save before continuing and stay put if saving fails', async () => {
  // The dock has no sharing tool any more; settings is the prelaunch panel.
  {
    for (const failDraft of [false, true]) {
      const h = workspace({ dirtyPage: true, failDraft });
      nodes(h.render(), n => n.type === 'button' && n.key === 'settings')[0].props.onClick();
      const preview = nodes(h.render(), n => n.props?.kind === 'settings' && typeof n.props?.onContinue === 'function')[0];
      assert.ok(preview); assert.equal(preview.props.needsSave, true);
      preview.props.onContinue(); await settle();
      assert.deepEqual(h.actions, failDraft ? ['draft'] : ['draft', 'continue']);
      if (failDraft) assert.ok(nodes(h.render(), n => n.props?.role === 'alert').length);
    }
  }
});
test('clean prelaunch settings continue without another draft write', async () => {
  const h = workspace();
  nodes(h.render(), n => n.type === 'button' && n.key === 'settings')[0].props.onClick();
  const preview = nodes(h.render(), n => n.props?.kind === 'settings' && typeof n.props?.onContinue === 'function')[0];
  assert.equal(preview.props.needsSave, false);
  preview.props.onContinue(); await settle();
  assert.deepEqual(h.actions, ['continue']);
});

test('notes 126/127: «حفظ» never publishes; saved edits show a pulsing «انشر»', async () => {
  const h = workspace({ dirtyPage: true, localOnly: false, published: true });
  const keep = nodes(h.render(), n => String(n.props?.className).includes('inline-editor__save--keep'))[0];
  assert.equal(nodes(h.render(), n => n.props?.className === 'inline-editor__cancel').length, 1);
  keep.props.onClick(); await settle();
  assert.deepEqual(h.actions, ['draft'], 'save keeps the edit for the owner without publishing');
  const publish = nodes(h.render(), n => n.props?.className === 'inline-editor__publish-now')[0];
  assert.ok(publish, 'saved but not live: «انشر» appears');
  publish.props.onClick(); await settle();
  assert.deepEqual(h.actions, ['draft', 'save']);
});
