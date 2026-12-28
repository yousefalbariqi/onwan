import { SuperOnwanIcon } from './SuperOnwanIcon';
import { TemporaryPasswordGate } from './TemporaryPasswordGate';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ExternalLink, Hand, QrCode, ArrowDown, Copy, EyeOff, Trash2, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Eye, Image, Layers, Link2, Check, Loader2, Palette, Pencil, Plus, RectangleHorizontal, Redo2, Settings, Settings2, Share2, Type, Undo2, SquareUser, X } from 'lucide-react';
import { FONT_OPTIONS, usePageContext } from '../context/PageContext';
import { PageView } from './PageView';
import { draftHasContent, editorPreview, withSampleLinks } from '../lib/editorPreview';
import { closeInlinePanel, settleInlinePageMotion } from '../lib/inlinePanelMotion';
import { buttonMetrics } from '../lib/buttonSizes';
import { pageColors } from '../lib/readableColors';
import { MobileHeaderEditor } from './MobileHeaderEditor';
import { EditorAssistant } from './EditorAssistant';
import { LAUNCH_HIDDEN } from '../lib/launchFlags';
import { LeaveGuard } from './LeaveGuard';
import { FormattingTextarea } from './FormattingTextarea';
import { LinkEditor } from './LinkEditor';
import { BackgroundSettings } from './BackgroundSettings';
import { StyleEditor } from './StyleEditor';
import { SharingPanel } from './QRCodeDisplay';
import { PrelaunchTools } from './PrelaunchTools';
import { AccountPanel, attentionCount } from './AccountPanel';
import { CreationInlineTemplates } from './CreationInlineTemplates';
import { MAX_LINKS, pageHost, pageUrl } from '../lib/site';
import { doneKey } from '../lib/keyboard';
import { useMedia, WIDE_CHAT } from '../lib/wideChat';
import { showOnPage, useWideStage } from '../lib/wideEditor';
import './inlinePageEditor.css';
import './inlinePageEditorWide.css';

// Note 28: sample buttons only appear while choosing a look; settings, sharing
// and content show the owner's own page.
const STYLE_PANELS = new Set<string>(['customize', 'wallpaper', 'buttons', 'fonts', 'colors', 'templates', 'style']);
type Panel = 'design' | 'name' | 'bio' | 'image' | 'content' | 'customize' | 'wallpaper' | 'buttons' | 'fonts' | 'colors' | 'templates' | 'style' | 'sharing' | 'settings';
const DESIGN_TABS = [
  { id: 'templates', label: 'الثيم' }, { id: 'wallpaper', label: 'الخلفية' }, { id: 'fonts', label: 'الخطوط' }, { id: 'buttons', label: 'الأزرار' }, { id: 'colors', label: 'الألوان' },
] as const;
type DesignTab = typeof DESIGN_TABS[number]['id'];
const TITLES: Record<Panel, string> = { design: 'التصميم', name: 'الاسم', bio: 'النبذة', image: 'الهوية', content: 'المحتوى', customize: 'تخصيص صفحتك', wallpaper: 'الخلفية', buttons: 'الأزرار', fonts: 'النص', colors: 'الألوان', templates: 'كل الثيمات', style: 'الأسلوب', sharing: 'المشاركة', settings: 'الإعدادات' };

export function InlinePageEditor({ localOnly = false, savedLabel, onAdvanced, onBack, onContinue, continueLabel = 'التالي' }: { localOnly?: boolean; savedLabel?: string; onAdvanced: () => void; onBack?: () => void; onContinue?: () => void; continueLabel?: string }) {
  const { addLink, removeLink, updateLink, moveLink, restoreDraft } = usePageContext();
  const { pageData, updatePageData, saveDraft, save, saving, loadingPage, conflict, hasPendingChanges, undo, redo, canUndo, canRedo, savedDraftData, savedPageData, discardDraftChanges, enableManualDraftSaving, account, logout } = usePageContext();
  const baseline = savedDraftData ?? savedPageData;
  const hasEdits = Boolean(baseline && JSON.stringify(pageData) !== JSON.stringify(baseline));
  const [contentEpoch, setContentEpoch] = useState(0);
  const [discardOpen, setDiscardOpen] = useState(false);
  // Owner (17 Dec 2026): one «حفظ» button; on a live page it asks publish or draft.
  const [publishOpen, setPublishOpen] = useState(false);
  const publishDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = publishDialog.current;
    if (publishOpen && element && !element.open) element.showModal();
    if (!publishOpen && element?.open) element.close();
  }, [publishOpen]);
  const discardDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { enableManualDraftSaving(); }, [enableManualDraftSaving]);
  useEffect(() => {
    const element = discardDialog.current;
    if (discardOpen && element && !element.open) { element.showModal(); element.querySelector<HTMLButtonElement>('button:last-child')?.focus(); }
    if (!discardOpen && element?.open) element.close();
  }, [discardOpen]);
  const [preview, setPreview] = useState(false);
  // «سوبر عنوان»: off, open (chat sheet), or peek (a bar above the tools that brings the chat back).
  const [assistant, setAssistant] = useState<'off' | 'open' | 'peek'>('off');
  const [chosenPanel, setPanel] = useState<Panel | null>(null);
  // Laptop, desktop and tablet (owner, 28 Dec 2026): the tools stay open beside the page,
  // so there is always a section showing. The phone keeps its sheet.
  const wide = useMedia(WIDE_CHAT);
  const panel: Panel | null = wide ? (preview ? null : chosenPanel ?? 'content') : chosenPanel;
  const [templateControls, setTemplateControls] = useState<HTMLDivElement | null>(null);
  const [panelClosing, setPanelClosing] = useState(false);
  const pageElement = useRef<HTMLElement>(null);
  const previousBounds = useRef<DOMRect | null>(null);
  const pageMotion = useRef<Animation | null>(null);
  const [expanded, setExpanded] = useState(false);
  const dragStart = useRef<number | null>(null);
  const dragged = useRef(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [addRequest, setAddRequest] = useState<{ requestId: number; afterId: string | null }>();
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const sheetInput = useRef<HTMLInputElement>(null);
  const sequence = useRef(0);
  const closing = useRef(false);
  const usedKeyboard = useRef(false);
  const pendingMedia = useRef(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const mediaState = useCallback((busy: boolean) => { pendingMedia.current = busy; setMediaBusy(busy); }, []);

  const stageElement = useRef<HTMLDivElement>(null);
  useWideStage(wide && !preview && !loadingPage, workspace, stageElement);
  const [leaveForm, setLeaveForm] = useState(0);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const capturePage = () => {
    if (wide) return;
    previousBounds.current = pageElement.current?.getBoundingClientRect() ?? null;
    pageMotion.current?.cancel();
  };
  useLayoutEffect(() => {
    const element = pageElement.current;
    const before = previousBounds.current;
    previousBounds.current = null;
    if (!element || !before || !element.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const after = element.getBoundingClientRect();
    const width = element.offsetWidth;
    if (!width || !after.width) return;
    // Keep the same visible rectangle across normal-flow/fixed layout changes.
    const layoutLeft = after.left - (width - after.width) / 2;
    const frame = (bounds: DOMRect) => ({
      transformOrigin: '0 0',
      transform: `translate(${bounds.left - layoutLeft}px, ${bounds.top - after.top}px) scale(${bounds.width / width})`,
    });
    pageMotion.current = element.animate([frame(before), frame(after)], { duration: 280, easing: 'cubic-bezier(.22, .68, 0, 1)' });
    return () => { pageMotion.current?.cancel(); };
  }, [panel, panelClosing]);

  // Step 8 (owner, 17 Dec 2026): editing a button deep in the page shows that
  // button in the small preview and holds it there; closing the panel returns
  // the page to where the owner was.
  const pageScroll = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (wide) return;
    if (panel && pageScroll.current === null) pageScroll.current = window.scrollY;
    if (!panel && pageElement.current) { pageElement.current.scrollTop = 0; if (pageElement.current.parentElement) pageElement.current.parentElement.scrollTop = 0; }
    if (!panel && pageScroll.current !== null) { window.scrollTo({ top: pageScroll.current }); pageScroll.current = null; }
    const page = pageElement.current;
    if (panel !== 'content' || !selected || !page) return;
    const item = page.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(selected)}"]`);
    if (!item) return;
    // Measure once the opening motion has settled, then glide to the button.
    const show = () => {
      const stage = page.parentElement;
      if (!stage || !item.isConnected) return;
      // What the owner sees is where the page and the clipped stage overlap.
      const pageBox = page.getBoundingClientRect();
      const stageBox = stage.getBoundingClientRect();
      const top = Math.max(pageBox.top, stageBox.top);
      const height = Math.min(pageBox.bottom, stageBox.bottom) - top;
      const shown = item.getBoundingClientRect();
      if (height <= 0 || (shown.top >= top && shown.bottom <= top + height)) return;
      const delta = shown.top - top - (height - shown.height) / 2;
      // A long page scrolls inside itself (in unscaled pixels); whatever it
      // can't cover, the clipped stage moves.
      const scale = pageBox.height / page.offsetHeight || 1;
      const pageTarget = Math.min(Math.max(0, page.scrollTop + delta / scale), page.scrollHeight - page.clientHeight);
      const rest = delta - (pageTarget - page.scrollTop) * scale;
      if (pageTarget !== page.scrollTop) page.scrollTo({ top: pageTarget, behavior: 'smooth' });
      if (Math.abs(rest) > 1) stage.scrollTo({ top: Math.max(0, stage.scrollTop + rest), behavior: 'smooth' });
    };
    const motion = pageMotion.current;
    if (motion && motion.playState === 'running') void motion.finished.then(show, show); else requestAnimationFrame(show);
  }, [panel]);
  // Wide: the item being edited is ringed on the page and glides into view inside the phone.
  const ringed = wide && panel === 'content' ? editingItem : null;
  useEffect(() => {
    if (!ringed) return;
    const frame = requestAnimationFrame(() => {
      const page = pageElement.current;
      showOnPage(page, page?.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(ringed)}"]`));
    });
    return () => cancelAnimationFrame(frame);
  }, [ringed]);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const opened = Boolean(panel && !element.open);
    if (opened) element.show();
    // Every tool opens at its top, not where the previous tool was scrolled to.
    if (panel) { const scroller = element.querySelector<HTMLElement>('.inline-editor__sheet-scroll'); if (scroller) scroller.scrollTop = 0; }
    if (!panel) { if (element.open) element.close(); if (usedKeyboard.current) returnFocus.current?.focus({ preventScroll: true }); }
    // Showing the tools must not take the keyboard's place: an iPad would open its keyboard on arrival.
    if (wide) { if (opened) (document.activeElement as HTMLElement | null)?.blur(); return; }
    if (panel === 'name') sheetInput.current?.focus();
    else if (panel) { const sheet = element.querySelector<HTMLElement>('.inline-editor__sheet'); if (sheet) { sheet.tabIndex = -1; sheet.focus({ preventScroll: true }); } }
  }, [panel, wide]);
  useEffect(() => {
    const viewport = window.visualViewport;
    let settle: number | undefined;
    let frame = 0;
    // Last real keyboard viewport, so the next focus can jump straight to it.
    let knownKeyboard = 0;
    const isTyping = (active: Element | null) => active instanceof HTMLTextAreaElement || (active instanceof HTMLElement && active.isContentEditable)
      || (active instanceof HTMLInputElement && !['range', 'color', 'file', 'checkbox', 'radio', 'button'].includes(active.type));
    const resize = (predicted?: number) => {
      const element = workspace.current;
      if (!element) return;
      // iOS can keep reporting the small viewport after the keyboard closes,
      // so the keyboard only counts while a text field actually has focus.
      const typing = isTyping(document.activeElement);
      const visible = viewport?.height ?? window.innerHeight;
      const real = typing && visible < window.innerHeight * .8;
      if (real) knownKeyboard = visible;
      const keyboard = real || (typing && !!predicted);
      const height = real ? visible : keyboard ? predicted! : window.innerHeight;
      // Follow the keyboard directly; a CSS transition here makes the sheet lag and jump.
      element.dataset.viewportMoving = '1';
      window.clearTimeout(settle);
      settle = window.setTimeout(() => { delete element.dataset.viewportMoving; }, 360);
      if (!keyboard && window.scrollY && element.classList.contains('has-panel')) window.scrollTo(0, 0);
      if (keyboard) element.dataset.keyboard = '1'; else delete element.dataset.keyboard;
      element.style.setProperty('--inline-viewport', `${height}px`);
      // The page is drawn as a phone (390 wide) and the sheet crops its lower part.
      element.style.setProperty('--inline-preview-scale', String(Math.min(keyboard ? .62 : .5, (window.innerWidth - 32) / 390)));
      element.style.setProperty('--inline-viewport-top', `${keyboard ? viewport?.offsetTop ?? 0 : 0}px`);
    };
    // iOS can finish closing the keyboard without a last viewport event.
    const timers: number[] = [];
    const afterBlur = () => { timers.push(window.setTimeout(() => resize(), 90), window.setTimeout(() => resize(), 420)); };
    // iOS fires several resize/scroll events per frame while the keyboard
    // slides; apply only the last one each frame so the sheet moves once.
    const queue = () => { if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; resize(); }); };
    // Take the keyboard layout on the tap itself instead of waiting for iOS,
    // so the sheet moves once rather than up, blank, then back.
    const beforeKeyboard = (event: FocusEvent) => {
      if (!isTyping(event.target as Element) || !workspace.current?.contains(event.target as Node)) return;
      if (knownKeyboard && !workspace.current.dataset.keyboard) resize(knownKeyboard);
    };
    document.addEventListener('focusout', afterBlur);
    document.addEventListener('focusin', beforeKeyboard);
    resize(); viewport?.addEventListener('resize', queue); viewport?.addEventListener('scroll', queue); window.addEventListener('resize', queue);
    return () => { window.clearTimeout(settle); window.cancelAnimationFrame(frame); timers.forEach(window.clearTimeout); document.removeEventListener('focusout', afterBlur); document.removeEventListener('focusin', beforeKeyboard); viewport?.removeEventListener('resize', queue); viewport?.removeEventListener('scroll', queue); window.removeEventListener('resize', queue); };
  }, [loadingPage]);
  // Note 14: while editing the name or bio, the preview shows that very text.
  useEffect(() => {
    const page = pageElement.current;
    const root = workspace.current;
    if (!page || !root) return;
    root.style.removeProperty('--inline-focus-y');
    if (panel !== 'name' && panel !== 'bio') return;
    const frame = window.requestAnimationFrame(() => {
      const target = page.querySelector<HTMLElement>(panel === 'name' ? 'h1' : '.page-composition-content h1 ~ p, .page-composition-content .onwan-inline-target p');
      if (!target) return;
      const bounds = page.getBoundingClientRect();
      const scale = bounds.width / page.offsetWidth || 1;
      root.style.setProperty('--inline-focus-y', `${Math.max(0, (target.getBoundingClientRect().top - bounds.top) / scale - 70)}px`);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [panel]);
  // Focus only returns to the page for keyboard users; a finger leaves no ring behind.
  useEffect(() => {
    const keys = (event: KeyboardEvent) => { if (event.key === 'Tab') usedKeyboard.current = true; };
    const pointer = () => { usedKeyboard.current = false; };
    window.addEventListener('keydown', keys, true);
    window.addEventListener('pointerdown', pointer, true);
    return () => { window.removeEventListener('keydown', keys, true); window.removeEventListener('pointerdown', pointer, true); };
  }, []);
  // Editor constitution step 3: a save says who sees it; a publish is celebrated and points to sharing.
  const [savedFlash, setSavedFlash] = useState<'draft' | 'live' | null>(null);
  const savedTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(savedTimer.current), []);
  const flash = (kind: 'draft' | 'live' = 'draft') => {
    setSavedFlash(kind);
    window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setSavedFlash(null), kind === 'live' ? 5000 : 2600);
  };
  const persist = async () => {
    setError('');
    if (!hasEdits) return;
    await saveDraft();
    flash();
  };
  const canPublish = account?.pageStatus === 'published' && !localOnly;
  const draftPending = canPublish && Boolean(savedDraftData) && JSON.stringify(savedDraftData) !== JSON.stringify(savedPageData);
  const publishNow = async () => {
    setError('');
    try { await save(); setPublishOpen(false); flash('live'); }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'تعذر النشر. تعديلاتك باقية، حاول مجددًا.'); }
  };
  const draftNow = async () => {
    setError('');
    try { await persist(); setPublishOpen(false); }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'تعذر الحفظ. حاول مجددًا.'); }
  };
  // A one-time hint: the page itself is the editor.
  const [hint, setHint] = useState(() => { try { return !localStorage.getItem('onwan_editor_hint_v1'); } catch { return false; } });
  const dismissHint = () => { setHint(false); try { localStorage.setItem('onwan_editor_hint_v1', '1'); } catch { /* The hint may simply show again. */ } };
  // Editor constitution step 41: «تم» during an upload is a clear wish to finish, so the sheet
  // waits for the upload, says so on the button, and closes by itself once it's ready.
  const [closeWhenReady, setCloseWhenReady] = useState(false);
  useEffect(() => { if (!panel) setCloseWhenReady(false); }, [panel]);
  useEffect(() => { if (closeWhenReady && !mediaBusy) { setCloseWhenReady(false); void close(); } }, [closeWhenReady, mediaBusy]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = async () => {
    if (closing.current) return;
    if (pendingMedia.current) { setError(''); setCloseWhenReady(true); return; }
    // Wide: the tools never close; «تم» only takes the open form back to the list.
    if (wide) { setLeaveForm(value => value + 1); return; }
    closing.current = true;
    // Drop the keyboard first, so the sheet goes down in one move.
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    try {
      capturePage();
      setPanelClosing(true);
      await closeInlinePanel(dialog.current, typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      // The page animation starts after React commits the new layout, slightly
      // after the sheet. Let it finish before cleaning up its layout effect.
      await settleInlinePageMotion(pageMotion.current);
      setPanel(null); setPanelClosing(false); setExpanded(false); setSelected(null);
      // X means done: the next visit starts at the list, unless half-typed work needs finishing.
      if (panel === 'content' && !draftHasContent(pageData.editorForm)) { if (pageData.editorForm) updatePageData({ editorForm: undefined }); setFocusId(null); setContentEpoch(value => value + 1); }
    }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'تعذر حفظ التعديلات. حاول مجددًا.'); }
    finally { closing.current = false; }
  };
  const leave = async (action: () => void, requireClean = false) => {
    if (pendingMedia.current) { setError('انتظر اكتمال تجهيز الملف أو الصورة قبل المتابعة.'); return; }
    if (requireClean && hasEdits) { setError('احفظ تعديلاتك أو ألغِها قبل الانتقال.'); return; }
    try { action(); } catch (problem) { setError(problem instanceof Error ? problem.message : 'تعذر حفظ المسودة.'); }
  };
  // Opening «المحتوى» always shows the list; only «إضافة» hides it (owner bug, 17 Dec 2026).
  const [listRequest, setListRequest] = useState(0);
  // «التصميم» reopens the last tab the owner used there, so it's one tap again.
  const [designTab, setDesignTab] = useState<DesignTab>(() => { try { const saved = localStorage.getItem('onwan_design_tab'); return DESIGN_TABS.some(tab => tab.id === saved) ? saved as DesignTab : 'templates'; } catch { return 'templates'; } });
  const pickDesignTab = (tab: DesignTab) => { setDesignTab(tab); try { localStorage.setItem('onwan_design_tab', tab); } catch { /* Remembered for this visit only. */ } };
  const open = (value: Panel) => { if (closing.current) return; if (DESIGN_TABS.some(tab => tab.id === value)) pickDesignTab(value as DesignTab); if (value === 'content') setListRequest(n => n + 1); if (hint) dismissHint(); returnFocus.current = typeof document === 'undefined' ? null : document.activeElement as HTMLElement; capturePage(); setPanelClosing(false); setExpanded(false); setPanel(value); setError(''); };
  // Wide: a section button on its own section goes back to that section's start.
  const openSection = (value: Panel) => {
    if (value === 'content' && panel === 'content') setLeaveForm(n => n + 1);
    if (value === 'design') setPushDir('back');
    open(value);
  };
  // The page's name and bio are fields of «الهوية» on a wide screen: one tap lands in the right one.
  const editIdentity = (field: 'name' | 'bio' | 'image') => {
    open('image');
    if (field === 'image') { setPhotoMenu(n => n + 1); return; }
    window.setTimeout(() => {
      const input = dialog.current?.querySelector<HTMLElement>(field === 'name' ? '.identity-editor__text > input' : '.identity-editor__text textarea, .identity-editor__text [contenteditable="true"]');
      input?.focus({ preventScroll: true }); input?.scrollIntoView({ block: 'center' });
    }, 0);
  };
  const pickItem = (id: string) => {
    open('content');
    // Sample buttons shown while choosing a look aren't real items.
    if (pageData.links.some(link => link.id === id)) setFocusId(id);
  };
  // Design sheets push sideways like iOS navigation: forward from «التصميم», back to it.
  const [pushDir, setPushDir] = useState<'forward' | 'back'>('forward');
  const inDesign = panel !== null && DESIGN_TABS.some(tab => tab.id === panel);
  const push = (value: Panel, dir: 'forward' | 'back' = 'forward') => {
    setPushDir(dir); setExpanded(false); setPanel(value);
    if (DESIGN_TABS.some(tab => tab.id === value)) pickDesignTab(value as DesignTab);
    const scroller = dialog.current?.querySelector<HTMLElement>('.inline-editor__sheet-scroll'); if (scroller) scroller.scrollTop = 0;
  };
  const slide = (node: React.ReactNode) => <div key={panel} className="inline-editor__push" data-dir={pushDir}>{node}</div>;
  // Editor constitution step 8: long press on an item gives its actions in place.
  const [itemMenu, setItemMenu] = useState<{ id: string; top: number; box?: { left: number; top: number; width: number; height: number } } | null>(null);
  // Step 9: deleting is immediate; a toast offers «تراجع» instead of asking first.
  const [undoNote, setUndoNote] = useState<string | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(undoTimer.current), []);
  const deleted = (title: string) => showUndo(`انحذف «${title || 'العنصر'}»`);
  const showUndo = (text: string) => {
    setUndoNote(text); window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndoNote(null), 5000);
  };
  const menuItem = itemMenu ? pageData.links.find(link => link.id === itemMenu.id) : undefined;
  const canOpenLink = Boolean(menuItem?.url && !['text', 'heading'].includes(menuItem.display?.kind ?? ''));
  const menuIndex = menuItem ? pageData.links.indexOf(menuItem) : -1;
  const isGroupHeading = Boolean(menuItem?.display?.kind === 'heading' && menuItem.display.sectionId);
  const itemAction = (action: 'edit' | 'up' | 'down' | 'copy' | 'hide' | 'delete') => {
    const item = menuItem; setItemMenu(null);
    if (!item) return;
    if (action === 'edit' || (action === 'delete' && isGroupHeading)) { setSelected(item.id); setFocusId(item.id); open('content'); return; }
    if (action === 'up' || action === 'down') moveLink(item.id, action);
    // Editor constitution step 50: every quick action answers with «تراجع», like delete does.
    if (action === 'copy') { const { id: _id, ...copy } = item; addLink(copy, undefined, item.id); showUndo(`تكرّر «${item.title || 'العنصر'}»`); }
    if (action === 'hide') { updateLink(item.id, { hidden: !item.hidden }); showUndo(item.hidden ? `رجع «${item.title || 'العنصر'}» للزوار` : `أخفينا «${item.title || 'العنصر'}» عن الزوار`); }
    if (action === 'delete') { removeLink(item.id); deleted(item.title); }
  };
  // Step 12: «+» shows the kinds right above it; choosing one opens its form directly.
  const [addMenu, setAddMenu] = useState(false);
  // Editor constitution step 27: «شارك» opens a short menu; «إرسال الرابط…» is the phone's own share sheet.
  const [shareMenu, setShareMenu] = useState(false);
  const [photoMenu, setPhotoMenu] = useState(0);
  // Step 44 (owner, 23 Dec 2026): leaving with saved-but-unpublished edits offers «نشر» or «حذف التعديلات»
  // (back to the live page). It's a message, not a guard: the browser's own back is never blocked.
  const [leaveOpen, setLeaveOpen] = useState(false);
  const dropDraft = async () => {
    if (!savedPageData) return;
    setError('');
    try {
      restoreDraft(savedPageData);
      await new Promise(resolve => window.setTimeout(resolve, 0));
      await saveDraft();
      setLeaveOpen(false); onBack?.();
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'تعذر حذف التعديلات. حاول مجددًا.'); }
  };
  const publishAndLeave = async () => {
    setError('');
    try { await save(); setLeaveOpen(false); onBack?.(); }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'تعذر النشر. تعديلاتك باقية، حاول مجددًا.'); }
  };
  const [contentTitle, setContentTitle] = useState<string | null>(null);
  // Step 32: once the page has two buttons, a one-time tip reveals the long-press actions.
  const [pressTip, setPressTip] = useState(() => { try { return !localStorage.getItem('onwan_press_tip_v1'); } catch { return false; } });
  const dismissPressTip = () => { setPressTip(false); try { localStorage.setItem('onwan_press_tip_v1', '1'); } catch { /* It may show again next visit. */ } };
  const showPressTip = pressTip && !hint && pageData.links.filter(link => !link.hidden && (link.url || link.linkType === 'file')).length >= 2;
  const [copied, setCopied] = useState(false);
  const shareUrl = pageData.username ? pageUrl(pageData.username) : '';
  const shareAction = async (action: 'send' | 'copy' | 'more') => {
    setShareMenu(false);
    if (action === 'more' || !shareUrl) { open('sharing'); return; }
    if (action === 'send' && typeof navigator.share === 'function') {
      try { await navigator.share({ title: pageData.name, url: shareUrl }); } catch { /* Closing the share sheet is not an error. */ }
      return;
    }
    // Clipboard API is missing on plain http (e.g. testing over Tailscale) and in some in-app browsers; fall back to a hidden textarea.
    const copyFallback = () => {
      const box = document.createElement('textarea');
      box.value = shareUrl; box.setAttribute('readonly', ''); box.style.position = 'fixed'; box.style.opacity = '0';
      document.body.appendChild(box); box.select(); box.setSelectionRange(0, shareUrl.length);
      const ok = document.execCommand('copy'); box.remove(); return ok;
    };
    let ok = false;
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(shareUrl); ok = true; } } catch { /* try the fallback */ }
    if (!ok) { try { ok = copyFallback(); } catch { ok = false; } }
    if (ok) { setCopied(true); window.setTimeout(() => setCopied(false), 1800); } else open('sharing');
  };
  // Step 15: remember what was there before adding, so the new item can be shown once the sheet closes.
  const addBaseline = useRef<Set<string> | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  useEffect(() => {
    if (panel || !addBaseline.current) return;
    const before = addBaseline.current; addBaseline.current = null;
    const added = pageData.links.find(link => !before.has(link.id));
    if (!added) return;
    const timer = window.setTimeout(() => {
      const item = pageElement.current?.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(added.id)}"]`);
      item?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      setJustAdded(added.id);
    }, 340);
    const clear = window.setTimeout(() => setJustAdded(null), 2200);
    return () => { window.clearTimeout(timer); window.clearTimeout(clear); };
  }, [panel]);
  useEffect(() => {
    if (!justAdded) return;
    const item = pageElement.current?.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(justAdded)}"]`);
    item?.classList.add('onwan-just-added');
    return () => item?.classList.remove('onwan-just-added');
  }, [justAdded]);
  const addContent = (kind?: 'link' | 'file' | 'text' | 'group') => {
    addBaseline.current = new Set(pageData.links.map(link => link.id));
    setAddMenu(false); setSelected(null); setFocusId(null);
    setAddRequest({ requestId: ++sequence.current, afterId: pageData.links.at(-1)?.id ?? null, kind });
    open('content');
  };
  // Computer shortcuts: ⌘S saves, ⌘Z / ⇧⌘Z undo and redo (Ctrl on Windows). Inside a field the browser's own undo stays.
  useEffect(() => {
    if (!wide || preview) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector('dialog:modal, [aria-modal="true"]')) return;
      // Esc steps back once: an open menu, then a design page, then an open form.
      if (event.key === 'Escape') { if (itemMenu || shareMenu) { setItemMenu(null); setShareMenu(false); } else if (inDesign) push('design', 'back'); else if (panel === 'content') void close(); return; }
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.code;
      if (key === 'KeyS') { event.preventDefault(); if (hasEdits && !saving && !conflict && !mediaBusy) void persist().catch(problem => setError(problem instanceof Error ? problem.message : 'تعذر الحفظ. حاول مجددًا.')); return; }
      if (key !== 'KeyZ' && key !== 'KeyY') return;
      if ((event.target as HTMLElement).closest?.('input:not([type="range"], [type="checkbox"], [type="color"]), textarea, [contenteditable="true"]')) return;
      event.preventDefault();
      if (saving || mediaBusy) return;
      if (key === 'KeyY' || event.shiftKey) { if (canRedo) redo(); } else if (canUndo) undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const [continuing, setContinuing] = useState(false);
  const continueBusy = useRef(false);
  const finish = async (saveFirst = false) => {
    if (continueBusy.current || saving || conflict || loadingPage) return;
    if (pendingMedia.current) { setError('انتظر اكتمال تجهيز الملف أو الصورة قبل المتابعة.'); return; }
    try {
      setError('');
      if (hasEdits && !saveFirst) { setError('احفظ تعديلاتك أو ألغِها قبل المتابعة.'); return; }
      if (!onContinue) return;
      if (pageData.editorForm) throw new Error('أكمل العنصر المفتوح أو ألغِه قبل المتابعة.');
      continueBusy.current = true; setContinuing(true);
      if (localOnly) { if (hasEdits) await saveDraft(); onContinue(); return; }
      await save();
      if (hasPendingChanges()) throw new Error('لديك تعديلات أحدث؛ احفظها قبل المتابعة.');
      onContinue();
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'تعذر حفظ الصفحة.'); }
    finally { continueBusy.current = false; setContinuing(false); }
  };
  // Editor phase 1: the dock is for how the page looks, nothing else.
  // Owner (17 Dec 2026): four sections for building the page; sharing acts on
  // the whole page, so it sits in the top bar beside «معاينة».
  const designTools = [
    { id: 'content' as const, label: 'المحتوى', Icon: Layers },
    { id: 'image' as const, label: 'الهوية', Icon: SquareUser },
    { id: 'design' as const, label: 'التصميم', Icon: Palette },
    ...(wide ? [{ id: 'sharing' as const, label: 'المشاركة', Icon: Share2 }] : []),
    { id: 'settings' as const, label: 'الإعدادات', Icon: Settings },
  ];
  const section = panel === 'name' || panel === 'bio' ? 'image' : panel && STYLE_PANELS.has(panel) ? 'design' : panel;
  // Each tool shows its current state, so the page's look reads from the dock.
  const buttonRadius = ({ pill: 999, rounded: 7, square: 1 } as Record<string, number>)[pageData.buttonStyle.shape] ?? 7;
  const buttonFill = pageData.buttonStyle.useCustomColor && pageData.buttonStyle.customColor ? pageData.buttonStyle.customColor : pageData.theme.buttonColor;
  const pageBackground = pageData.wallpaper.type === 'gradient' || pageData.wallpaper.type === 'color' ? pageData.wallpaper.value : pageData.theme.background;
  const pageFont = FONT_OPTIONS.find(font => font.id === pageData.typography?.font)?.family;
  const toolPreview = (id: string) => {
    if (id === 'templates') return <span className="inline-editor__art-theme" style={{ background: pageBackground, color: pageData.theme.textColor, fontFamily: pageFont }}>أب<i style={{ background: pageData.buttonStyle.border ? 'transparent' : buttonFill, borderColor: buttonFill, borderRadius: buttonRadius }} /></span>;
    if (id === 'wallpaper' && pageData.wallpaper.type !== 'image' && pageData.wallpaper.type !== 'video') return <span className="inline-editor__art-fill" style={{ background: pageBackground }} />;
    if (id === 'fonts') return <span className="inline-editor__art-font" style={{ fontFamily: pageFont }}>أب</span>;
    if (id === 'buttons') return <i className="inline-editor__art-button" style={{ background: pageData.buttonStyle.border ? 'transparent' : buttonFill, borderColor: buttonFill, borderRadius: buttonRadius }} />;
    if (id === 'colors') return <span className="inline-editor__art-colors"><i style={{ background: pageData.theme.background }} /><i style={{ background: buttonFill }} /><i style={{ background: pageData.theme.textColor }} /></span>;
    return null;
  };
  const addStyle = {
    color: pageData.customColors?.paragraphColor || pageData.customColors?.bioColor || pageColors(pageData).text,
    minHeight: Math.max(44, buttonMetrics(pageData.buttonStyle).height),
    borderRadius: ({ pill: '999px', rounded: '12px', square: '0px' } as Record<string, string>)[pageData.buttonStyle.shape] || '16px',
  };

  // Editor constitution step 26: the page's outline appears at once instead of a spinner (same shape as the visitor page's skeleton).
  if (loadingPage) return <div className={`inline-editor__loading inline-editor__skeleton${wide ? ' is-wide' : ''}`} role="status" aria-label="جارٍ تحميل الصفحة" aria-busy="true" dir="rtl">
    <div className="inline-editor__skeleton-bar" aria-hidden="true"><i /><i /></div>
    <div className="inline-editor__skeleton-page" aria-hidden="true"><b className="is-avatar" /><b className="is-name" /><b className="is-line" /><b className="is-line is-short" />{[0, 1, 2].map(item => <b key={item} className="is-button" />)}</div>
    <div className="inline-editor__skeleton-dock" aria-hidden="true">{[0, 1, 2, 3, 4].map(item => <i key={item} />)}</div>
  </div>;
  return <div ref={workspace} className={`inline-editor${wide ? ' is-wide' : ''}${preview ? ' is-preview' : ''}${hasEdits ? ' is-editing' : ''}${panel && !panelClosing && !wide ? ' has-panel' : ''}${expanded && !wide ? ' is-panel-expanded' : ''}${assistant === 'peek' ? ' has-assistant-peek' : ''}${hint && !preview && !panel ? ' has-first-hint' : ''}`} dir="rtl" data-panel={panel ?? undefined} style={{ '--inline-tint': pageData.theme.background } as React.CSSProperties} onKeyDown={event => { if (panel && !wide && !discardOpen && event.key === 'Escape') { event.preventDefault(); void close(); } }}>
    <header className="inline-editor__toolbar">
      <div className="inline-editor__tools">
        {/* Editor constitution, step 1 (owner, 23 Dec 2026): the bar follows the page's state.
            Editing: undo/redo · cancel/save. Saved: preview/share · publish. Live: preview · «منشور» + share.
            Back only shows when nothing is unsaved, so no «save first?» prompt is needed. */}
        {onBack && !hasEdits && <button type="button" aria-label="العودة" disabled={saving || mediaBusy} onClick={() => { if (draftPending) { setError(''); setLeaveOpen(true); } else void leave(onBack, true); }}><ChevronRight size={20} /></button>}
        <h1 className="sr-only">{preview ? 'معاينة' : 'محرر الصفحة'}</h1>
        {wide && <span className="inline-editor__address"><b>{pageData.name || 'صفحتك'}</b>{pageData.username && <bdi dir="ltr">{pageHost(pageData.username)}</bdi>}</span>}
        {(hasEdits || wide) && !preview && <div className="inline-editor__history" role="group" aria-label="سجل التعديلات المحلية">
          <button type="button" aria-label="تراجع عن التعديل" title="تراجع" disabled={!canUndo || saving || mediaBusy} onClick={undo}><Undo2 size={19} /></button>
          <button type="button" aria-label="إعادة التعديل" title="إعادة" disabled={!canRedo || saving || mediaBusy} onClick={redo}><Redo2 size={19} /></button>
          {/* Editor constitution step 43: see the whole page before saving. */}
          {!wide && <button type="button" aria-label="معاينة الصفحة قبل الحفظ" title="معاينة" disabled={saving || mediaBusy} onClick={() => void leave(() => { setPreview(true); setPanel(null); })}><Eye size={19} /></button>}
        </div>}
        {!preview && !hasEdits && !wide && <button type="button" className="inline-editor__preview-action" aria-label="معاينة الصفحة" title="معاينة" disabled={saving || mediaBusy} onClick={() => void leave(() => { setPreview(true); setPanel(null); })}><Eye size={18} aria-hidden="true" /></button>}
        {!preview && !hasEdits && !wide && !(canPublish && !draftPending) && <button type="button" className="inline-editor__share-action" aria-label="مشاركة الصفحة" title="مشاركة" disabled={mediaBusy} onClick={() => open('sharing')}><Share2 size={18} aria-hidden="true" /></button>}
      </div>
      <div className="inline-editor__tools">
        {wide && !preview && <button type="button" className="inline-editor__preview-action" title="شوف صفحتك مثل ما يشوفها الزائر على الكمبيوتر" disabled={saving || mediaBusy} onClick={() => void leave(() => setPreview(true))}><Eye size={18} aria-hidden="true" /><span>معاينة</span></button>}
        {preview && <button type="button" aria-label="تحرير الصفحة" onClick={() => setPreview(false)}><Pencil size={18} />تحرير</button>}
        {preview ? null : hasEdits ? <>
          <button type="button" className="inline-editor__cancel" disabled={saving || mediaBusy} onClick={() => { setError(''); setDiscardOpen(true); }}>إلغاء</button>
          {/* Note 126 (owner, 22 Dec 2026): «حفظ» keeps the edit for the owner only; «انشر» is the only way to visitors. */}
          <button type="button" className="inline-editor__save inline-editor__save--keep" disabled={saving || conflict || mediaBusy} onClick={() => void persist().catch(problem => setError(problem instanceof Error ? problem.message : 'تعذر الحفظ. حاول مجددًا.'))}>{saving && <Loader2 size={15} className="animate-spin" />}<span>حفظ</span></button>
        </> : draftPending
          // Note 126: saved but not live yet: «انشر» pulses with an arrow up until it is published.
          ? <button type="button" className="inline-editor__publish-now" disabled={saving || conflict || mediaBusy} aria-label="انشر آخر تعديلاتك للزوار" onClick={() => { setError(''); void publishNow(); }}>{saving ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={16} aria-hidden="true" />}<span className="inline-editor__publish-label">نشر التعديلات<small>محفوظة لك فقط</small></span></button>
          : canPublish
          // Note 99: nothing new to publish: a quiet status, and sharing becomes the main action.
          ? <><span className="inline-editor__published" role="status"><Check size={18} aria-hidden="true" />منشور</span>
            <button type="button" className="inline-editor__save inline-editor__share-main" aria-haspopup="menu" aria-expanded={shareMenu} disabled={mediaBusy} onClick={() => setShareMenu(value => !value)}><Share2 size={16} aria-hidden="true" /><span>شارك</span></button></>
          : onContinue && <button type="button" className="inline-editor__save" disabled={saving || loadingPage || conflict || mediaBusy} onClick={() => void finish()}><span>{continueLabel.includes('حفظ') ? 'التالي' : continueLabel}</span>{saving ? <Loader2 size={18} className="animate-spin" /> : <ChevronLeft size={18} aria-hidden="true" />}</button>}

      </div>
    </header>
    <p className="sr-only" role="status" aria-live="polite">{hasEdits ? 'تعديلات لم تُحفظ بعد' : 'لا توجد تعديلات محلية معلقة'}</p>
    {error && (!panel || wide) && <p className="inline-editor__error" role="alert">{error}</p>}
    {/* Editor constitution step 35: the draft state lives inside «نشر التعديلات» instead of a bar over the page. */}
    {!preview && <p className="sr-only">اضغط على أي عنصر لتعديله، أو أضف محتوى جديدًا.</p>}
    <div ref={stageElement} className="inline-editor__stage">
    <main ref={pageElement} inert={panel && !wide ? true : undefined} className={`inline-editor__page${preview ? ' is-preview' : ''}`}>
      <PageView data={preview ? pageData : panel && STYLE_PANELS.has(panel) ? withSampleLinks(editorPreview(pageData)) : editorPreview(pageData)} variant="public" showIncomplete={!preview && (!panel || (wide && !STYLE_PANELS.has(panel)))}
        selectedItemId={wide ? ringed : preview || panel ? null : selected}
        onIdentityClick={preview ? undefined : field => { if (wide) { editIdentity(field); return; } setSelected(field); if (field === 'image') setPhotoMenu(n => n + 1); open(field); }}
        onItemClick={preview ? undefined : id => { if (wide) { pickItem(id); return; } const node = panel ? null : document.querySelector<HTMLElement>(`.inline-editor__page [data-item-id="${CSS.escape(id)}"]`); if (node) { /* Owner, 23 Dec 2026: one tap opens the item menu, like the long press. */ const box = node.getBoundingClientRect(); if (hint) dismissHint(); if (pressTip) dismissPressTip(); setItemMenu({ id, top: box.bottom, box: { left: box.left, top: box.top, width: box.width, height: box.height } }); return; } setSelected(id); setFocusId(id); open('content'); }}
        onItemLongPress={preview || (panel && !wide) ? undefined : (id, box) => { if (!pageData.links.some(link => link.id === id)) return; if (hint) dismissHint(); if (pressTip) dismissPressTip(); setItemMenu({ id, top: box.bottom, box: { left: box.left, top: box.top, width: box.width, height: box.height } }); }}>
        {/* Editor constitution step 14: an empty page invites the first button instead of showing nothing. */}
        {!preview && (!panel || (wide && !STYLE_PANELS.has(panel))) && !pageData.links.some(link => link.url || link.linkType === 'file' || ['heading', 'text'].includes(link.display?.kind ?? '')) && <button type="button" className="inline-editor__empty-invite" style={{ color: addStyle.color }} aria-haspopup={wide ? undefined : 'menu'} onClick={() => { if (wide) addContent('link'); else setAddMenu(true); }}>
          <b>صفحتك تنتظر أول زر</b><span>واتساب، موقعك، حساباتك…</span><i><Plus size={16} aria-hidden="true" />أضف أول زر</i>
        </button>}
      </PageView>
    </main>
    {panel && !wide && !panelClosing && !expanded && <button type="button" className="inline-editor__preview-dismiss" aria-label="تكبير معاينة الصفحة وإغلاق لوحة الأدوات" disabled={saving || mediaBusy} onClick={() => void close()} />}
    </div>
    {savedFlash === 'draft' && <p className="inline-editor__toast inline-editor__toast--draft" role="status"><b>انحفظت لك فقط</b><span>زوارك ما يشوفونها إلا بعد «نشر التعديلات»</span></p>}
    {savedFlash === 'live' && <div className="inline-editor__toast inline-editor__toast--live" role="status"><b><Check size={17} aria-hidden="true" />انتشرت! زوارك يشوفونها الحين</b><button type="button" onClick={() => { setSavedFlash(null); open('sharing'); }}><Share2 size={15} aria-hidden="true" />شارك رابطك</button></div>}
    {itemMenu && menuItem && <div className={`inline-editor__item-menu-backdrop${itemMenu.box ? ' is-spotlight' : ''}`} onClick={() => setItemMenu(null)} onContextMenu={event => { event.preventDefault(); setItemMenu(null); }}>
      {/* Step 51: the pressed item stays bright and ringed while everything else dims. */}
      {itemMenu.box && <span className="inline-editor__item-spotlight" aria-hidden="true" style={{ left: itemMenu.box.left - 6, top: itemMenu.box.top - 6, width: itemMenu.box.width + 12, height: itemMenu.box.height + 12 }} />}
      <div className="inline-editor__item-menu" role="menu" aria-label={`أوامر «${menuItem.title || 'العنصر'}»`} style={{ top: Math.min(itemMenu.top + 8, (typeof window === 'undefined' ? 800 : window.innerHeight) - (canOpenLink ? 376 : 330)), ...(wide && itemMenu.box ? { insetInline: 'auto', left: itemMenu.box.left + itemMenu.box.width / 2 - 130 } : {}) }} onClick={event => event.stopPropagation()}>
        {/* Editor constitution step 46: check where a button goes without publishing first. */}
        {canOpenLink && <a role="menuitem" className="inline-editor__item-menu-link" href={menuItem.url} target="_blank" rel="noopener noreferrer" onClick={() => setItemMenu(null)}>فتح الرابط<ExternalLink size={18} aria-hidden="true" /></a>}
        <button type="button" role="menuitem" onClick={() => itemAction('edit')}>تعديل<Pencil size={18} aria-hidden="true" /></button>
        <button type="button" role="menuitem" disabled={menuIndex <= 0} onClick={() => itemAction('up')}>نقل لفوق<ArrowUp size={18} aria-hidden="true" /></button>
        <button type="button" role="menuitem" disabled={menuIndex >= pageData.links.length - 1} onClick={() => itemAction('down')}>نقل لتحت<ArrowDown size={18} aria-hidden="true" /></button>
        {!isGroupHeading && <button type="button" role="menuitem" disabled={pageData.links.length >= MAX_LINKS} onClick={() => itemAction('copy')}>تكرار<Copy size={18} aria-hidden="true" /></button>}
        <button type="button" role="menuitem" onClick={() => itemAction('hide')}>{menuItem.hidden ? 'إظهار للزوار' : 'إخفاء عن الزوار'}<EyeOff size={18} aria-hidden="true" /></button>
        <button type="button" role="menuitem" className="is-danger" onClick={() => itemAction('delete')}>حذف<Trash2 size={18} aria-hidden="true" /></button>
      </div>
    </div>}
    {showPressTip && !wide && !preview && !panel && !itemMenu && <div className="inline-editor__press-tip" role="note"><Hand size={20} aria-hidden="true" /><span>اضغط على أي زر: تعدّله، تنقله، تكرره، تخفيه أو تحذفه.</span><button type="button" onClick={dismissPressTip}>فهمت</button></div>}
    {leaveOpen && <div className="inline-editor__item-menu-backdrop inline-editor__leave-backdrop" onClick={() => setLeaveOpen(false)}>
      <div className="inline-editor__leave-sheet" role="dialog" aria-modal="true" aria-labelledby="inline-leave-title" onClick={event => event.stopPropagation()}>
        <div className="inline-editor__leave-group">
          <p id="inline-leave-title">تعديلاتك محفوظة لك، بس ما انتشرت لزوارك</p>
          {error && <p role="alert" className="inline-editor__leave-error">{error}</p>}
          <button type="button" disabled={saving} onClick={() => void publishAndLeave()}>{saving ? 'جارٍ النشر…' : 'نشر التعديلات'}</button>
          <button type="button" className="is-danger" disabled={saving} onClick={() => void dropDraft()}>حذف التعديلات</button>
        </div>
        <button type="button" className="inline-editor__leave-cancel" onClick={() => setLeaveOpen(false)}>إلغاء</button>
      </div>
    </div>}
    {shareMenu && (!panel || wide) && <div className="inline-editor__item-menu-backdrop" onClick={() => setShareMenu(false)}>
      <div className="inline-editor__item-menu inline-editor__share-menu" role="menu" aria-label="مشاركة صفحتك" onClick={event => event.stopPropagation()}>
        <button type="button" role="menuitem" onClick={() => void shareAction('send')}>إرسال الرابط…<Share2 size={18} aria-hidden="true" /></button>
        <button type="button" role="menuitem" onClick={() => void shareAction('copy')}>نسخ الرابط<Copy size={18} aria-hidden="true" /></button>
        <button type="button" role="menuitem" onClick={() => void shareAction('more')}>رمز QR وكل الخيارات<QrCode size={18} aria-hidden="true" /></button>
      </div>
    </div>}
    {copied && <p className="inline-editor__toast" role="status"><Check size={17} aria-hidden="true" />نسخنا رابط صفحتك</p>}
    {addMenu && !preview && !panel && <div className="inline-editor__add-menu-backdrop" onClick={() => setAddMenu(false)}>
      <div className="inline-editor__add-menu" role="menu" aria-label="ماذا تضيف؟" onClick={event => event.stopPropagation()}>
        {([['link', 'زر', Link2], ['file', 'صورة أو ملف', Image], ['text', 'نص', Type], ['group', 'مجموعة', Layers]] as const).map(([kind, label, Icon]) => <button type="button" role="menuitem" key={kind} disabled={pageData.links.length >= MAX_LINKS} onClick={() => addContent(kind)}><Icon size={22} aria-hidden="true" /><span>{label}</span></button>)}
      </div>
    </div>}
    {undoNote && <div className="inline-editor__undo-toast" role="status"><span>{undoNote}</span><button type="button" onClick={() => { undo(); setUndoNote(null); window.clearTimeout(undoTimer.current); }}>تراجع</button></div>}
    {!LAUNCH_HIDDEN.superOnwan && assistant !== 'off' && !preview && <EditorAssistant open={assistant === 'open'} onOpen={() => { setPanel(null); setAssistant('open'); }} onMinimize={() => setAssistant('peek')} onEnd={() => setAssistant('off')} />}
    {!preview && assistant !== 'open' && <footer className="inline-editor__dock">
      <nav className="inline-editor__design-tools" aria-label="أدوات الهوية">
        {designTools.map(({ id, label, Icon }) => <button type="button" key={id} data-section={id} aria-haspopup={wide ? undefined : 'dialog'} aria-current={wide && section === id ? 'true' : undefined} onClick={() => wide ? openSection(id) : open(id)}>
          <span className={`inline-editor__tool-art inline-editor__tool-art--${id}`} aria-hidden="true" >
            {/* Editor constitution step 37 (owner, 23 Dec 2026): plain symbols only, no live photo or theme previews in the dock. */}
            <Icon size={25} strokeWidth={1.6} />
          </span><span>{label}</span>
          {id === 'settings' && !localOnly && attentionCount(account) > 0 && <b className="inline-editor__badge" aria-label={`${attentionCount(account)} يحتاج انتباهك`}>{attentionCount(account).toLocaleString('ar-SA')}</b>}
        </button>).flatMap((button, index) => index === 2 && !wide
          // Editor constitution step 5: the most frequent action, always in the middle of the dock.
          ? [<button type="button" key="add" className="inline-editor__dock-add" aria-label={addMenu ? 'إغلاق قائمة الإضافة' : 'إضافة محتوى'} aria-haspopup="menu" aria-expanded={addMenu} onClick={() => setAddMenu(value => !value)}>{addMenu ? <X size={24} aria-hidden="true" /> : <Plus size={24} aria-hidden="true" />}</button>, button]
          : [button])}
      </nav>

    </footer>}

    {!localOnly && <TemporaryPasswordGate />}
    <dialog ref={dialog} className="inline-editor__dialog" aria-labelledby="inline-panel-title" onCancel={event => { event.preventDefault(); void close(); }} onClick={event => { if (event.target === event.currentTarget && !wide) void close(); }}>
      <div className="inline-editor__sheet">
        <header className="inline-editor__sheet-header"><div><button type="button" className="inline-editor__handle" aria-label={expanded ? 'تصغير لوحة الأدوات' : 'توسيع لوحة الأدوات'} aria-expanded={expanded} onClick={() => { if (!dragged.current) setExpanded(!expanded); dragged.current = false; }} onPointerDown={event => { dragged.current = false; dragStart.current = event.clientY; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerUp={event => { if (dragStart.current !== null && Math.abs(event.clientY - dragStart.current) > 24) { dragged.current = true; setExpanded(event.clientY < dragStart.current); dragStart.current = null; } }} onPointerCancel={() => { dragStart.current = null; }} /><div ref={setTemplateControls} className="inline-editor__template-controls" hidden={panel !== 'templates' || !localOnly} />{inDesign && <button type="button" className="inline-editor__sheet-back" onClick={() => push('design', 'back')}><ChevronRight size={20} aria-hidden="true" />التصميم</button>}<h2 className={panel === 'templates' && localOnly ? 'sr-only' : undefined} id="inline-panel-title">{panel === 'content' && contentTitle ? contentTitle : panel ? TITLES[panel] : 'أدوات الصفحة'}</h2></div>
          {/* Editor constitution step 7: «تم» says «I'm finished», the arrow only said «shrink». */}
          {(!wide || (panel === 'content' && contentTitle)) && <button type="button" className="inline-editor__done" onPointerUp={event => { event.preventDefault(); void close(); }} onClick={() => void close()} disabled={saving} aria-busy={closeWhenReady || undefined}>{closeWhenReady ? <><Loader2 size={15} className="animate-spin" aria-hidden="true" />جارٍ الرفع…</> : 'تم'}</button>}</header>
        {mediaBusy && <p role="status" className="px-4 py-2 text-sm text-[#737373]">جارٍ تجهيز الوسائط…</p>}
        {error && !wide && <p className="inline-editor__error" role="alert">{error}</p>}
        <fieldset disabled={saving} className="inline-editor__sheet-scroll" data-builder-panel-scroll>
          <div hidden={panel !== 'content'}>
            <LinkEditor key={contentEpoch} onTitle={setContentTitle} onDeleted={deleted} mobileOverview inline draftSave externalSave onBusyChange={mediaState} focusId={focusId} onFocused={() => setFocusId(null)} addRequest={addRequest} listRequest={listRequest} onCommitted={() => { if (!wide) void close(); }} onEditing={setEditingItem} leaveRequest={leaveForm} />
          </div>
          {panel === 'name' && <label className="inline-editor__field">اسم الصفحة<input {...doneKey} ref={sheetInput} value={pageData.name} maxLength={80} onChange={event => updatePageData({ name: event.target.value })} /></label>}
          {panel === 'bio' && <div className="inline-editor__field"><label>نبذة الصفحة</label><FormattingTextarea value={pageData.bio} format={pageData.typography?.bioFormat} onChange={(bio, bioFormat) => updatePageData({ bio, typography: { ...pageData.typography, bioFormat } })} className="w-full resize-none rounded-xl border border-[#ddd8cb] bg-white p-3 text-base" aria-label="نبذة الصفحة" maxLength={300} rows={5} /></div>}
          {panel === 'image' && <MobileHeaderEditor logoZoomOut logoBanner essentials onBusyChange={mediaState} photoMenuRequest={photoMenu} />}
          {panel === 'customize' && <div className="inline-editor__customize">{[
            { id: 'wallpaper' as const, label: 'الخلفية', Icon: Image }, { id: 'fonts' as const, label: 'الخطوط', Icon: Type }, { id: 'colors' as const, label: 'الألوان', Icon: Palette }, { id: 'buttons' as const, label: 'الأزرار', Icon: Settings2 }, { id: 'image' as const, label: 'الصورة والهوية', Icon: Pencil }, { id: 'templates' as const, label: 'الثيمات', Icon: Layers },
          ] .map(item => <button key={item.id} type="button" onClick={() => open(item.id)}><item.Icon size={23} />{item.label}</button>)}{<button type="button" className="inline-editor__preview-toggle" aria-label={preview ? 'تحرير الصفحة' : 'معاينة'} aria-pressed={preview} onClick={() => void leave(() => { setPreview(!preview); setPanel(null); })}>{preview ? <Pencil size={18} /> : <Eye size={18} />}<span>{preview ? 'تحرير' : 'معاينة'}</span></button>}</div>}
          {panel === 'design' && <div key="design" className="inline-editor__push" data-dir={pushDir}>
            {/* Editor constitution step 6 (owner, 23 Dec 2026): a few themes first, «more» and each detail open as a neighbouring sheet. */}
            <CreationInlineTemplates limit={6} onApplied={name => showUndo(`طبّقنا ثيم «${name}»`)} />
            <button type="button" className="inline-editor__more-themes" onClick={() => push('templates')}>المزيد من الثيمات<ChevronLeft size={18} aria-hidden="true" /></button>
            <div className="inline-editor__design-rows">{([['colors', 'الألوان', Palette], ['wallpaper', 'الخلفية', Image], ['buttons', 'الأزرار', RectangleHorizontal], ['fonts', 'الخط', Type]] as const).map(([id, label, Icon]) => <button type="button" key={id} onClick={() => push(id)}><Icon size={20} aria-hidden="true" /><span>{label}</span><span className="inline-editor__design-row-art" aria-hidden="true">{toolPreview(id)}</span><ChevronLeft size={18} aria-hidden="true" /></button>)}</div>
          </div>}
          {panel === 'wallpaper' && slide(<BackgroundSettings onBusyChange={mediaState} />)}
          {panel === 'style' && <><StyleEditor onBusyChange={mediaState} embedded /><div className="inline-editor__customize"><button type="button" onClick={() => void leave(() => { setPreview(true); setPanel(null); })}><Eye size={20} />معاينة الصفحة</button></div></>}
          {(panel === 'sharing' || panel === 'settings') && localOnly && <PrelaunchTools kind={panel} needsSave={hasEdits} busy={continuing || saving} disabled={!onContinue || conflict || loadingPage || mediaBusy} onContinue={() => void finish(true)} />}
          {(panel === 'settings' || panel === 'sharing') && !localOnly && (panel === 'sharing' ? <SharingPanel username={pageData.username} /> : <AccountPanel />)}
          {(panel === 'fonts' || panel === 'colors' || panel === 'buttons') && slide(<StyleEditor key={panel} onBusyChange={mediaState} initialTab={panel === 'fonts' ? 'text' : panel} embedded single />)}
          {panel === 'templates' && slide(<CreationInlineTemplates controlsTarget={templateControls} onSearchOpen={() => setExpanded(true)} onApplied={name => showUndo(`طبّقنا ثيم «${name}»`)} />)}
        </fieldset>

      </div>
    </dialog>
    <LeaveGuard active={hasEdits && !saving} onSave={persist} />
    <dialog ref={publishDialog} className="inline-editor__discard inline-editor__publish" aria-labelledby="inline-publish-title" onCancel={event => { event.preventDefault(); setPublishOpen(false); }}>
      <h2 id="inline-publish-title">حفظ تعديلات الصفحة</h2>
      <p>كيف تبي تحفظ تعديلاتك؟</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" className="inline-editor__publish-go" disabled={saving} onClick={() => void publishNow()}>{saving ? 'جارٍ نشر التعديلات…' : 'نشر التعديلات'}<small>تظهر التعديلات للزوار مباشرة</small></button>
      {hasEdits && <button type="button" disabled={saving} onClick={() => void draftNow()}>حفظ كمسودة<small>احتفظ بتعديلاتك دون نشرها</small></button>}
      <button type="button" className="inline-editor__publish-back" onClick={() => setPublishOpen(false)}>متابعة التحرير</button>
    </dialog>
    {/* Editor constitution step 40: an iOS action sheet — the message and the red choice together, «متابعة التعديل» apart below. */}
    <dialog ref={discardDialog} className="inline-editor__discard inline-editor__action-sheet" aria-labelledby="inline-discard-title" onCancel={event => { event.preventDefault(); setDiscardOpen(false); }} onClick={event => { if (event.target === event.currentTarget) setDiscardOpen(false); }}>
      <div className="inline-editor__action-group">
      <h2 id="inline-discard-title">إلغاء التعديلات؟</h2>
      <p>ترجع الصفحة لآخر حفظ. الصفحة المنشورة ما تتغير.</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" className="inline-editor__discard-confirm" disabled={saving} onClick={() => void discardDraftChanges().then(() => { setContentEpoch(value => value + 1); setError(''); setDiscardOpen(false); if (panel && !wide) void close(); }).catch(problem => setError(problem instanceof Error ? problem.message : 'تعذر استرجاع النسخة المحلية.'))}>تجاهل التعديلات</button>
      </div>
      <button type="button" className="inline-editor__action-cancel" autoFocus onClick={() => setDiscardOpen(false)}>متابعة التعديل</button>
    </dialog>
  </div>;
}

// «سوبر عنوان» as a WhatsApp-style speech bubble (owner, 13 Dec 2026). The
// words change now and then; with unsaved edits the bar is crowded, so it
// shrinks to the heart and typing dots and leaves room for «حفظ».
const ASSISTANT_LINES = ['سوبر عنوان جاهز 💪', 'تبي أعدّل لك شي؟', 'قل لي وأنا أسويه', 'سوبر عنوان بين يديك'];
// With unsaved edits the bar is tight, so short words take turns instead of the dots (owner, 13 Dec 2026).
const COMPACT_LINES = ['سوبر', 'عنوان', 'معك', 'حياك', 'هنا', 'ياهوو', 'أنا هنا'];
function AssistantBubble({ compact, onOpen }: { compact: boolean; onOpen: () => void }) {
  const [line, setLine] = useState(0);
  useEffect(() => {
    setLine(0);
    const lines = compact ? COMPACT_LINES : ASSISTANT_LINES;
    // The first change comes quickly so the eye is caught on arrival (owner, 13 Dec 2026), then every 6 s.
    const next = () => setLine(index => (index + 1) % lines.length);
    let timer = 0;
    const first = window.setTimeout(() => { next(); timer = window.setInterval(next, compact ? 1600 : 6000); }, compact ? 1600 : 2200);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [compact]);
  return <button type="button" className={`inline-editor__assistant${compact ? ' is-compact' : ''}`} onClick={onOpen} aria-label="افتح سوبر عنوان">
    <SuperOnwanIcon size={24} />
    {compact
      ? <span key={line} className="inline-editor__assistant-line">{COMPACT_LINES[line % COMPACT_LINES.length]}</span>
      : <span key={line} className="inline-editor__assistant-line">{ASSISTANT_LINES[line % ASSISTANT_LINES.length]}</span>}
  </button>;
}
