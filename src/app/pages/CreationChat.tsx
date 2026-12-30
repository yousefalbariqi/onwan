import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardPaste, Search, X, Plus, CreditCard, Lock, Rocket, ShieldCheck, Crown, SlidersHorizontal, ArrowLeft, AtSign, Check, FileText, Images, ImagePlus, Link2, RefreshCw, SendHorizontal, Sparkles } from 'lucide-react';
import { SocialIcon } from '../components/SocialIcons';
import { CHAT_PLATFORMS, buildAccount, platformLabel, type ChatPlatform } from '../lib/chatAccounts';
import { parseYouTubeVideoSource } from '../../../shared/videoSources';
import { PhonePreview } from '../components/PhonePreview';
import { PageProvider, mergeWithDefaults, usePageContext, type Link, type PageData, type PageSource } from '../context/PageContext';
import { PhotoCrop } from '../components/PhotoCrop';
import { ProfileImageSheet } from '../components/ProfileImageSheet';
import { ImageProblem, compressImage } from '../lib/compressImage';
import { hasTransparency } from '../lib/imageTransparency';
import { creationSample, creationTemplates, saveTemplateChoice, templateGroup, templatePreviewData, swatchBackground } from '../lib/creationTemplates';
import '../../styles/creation-templates.css';
import { isValidEmailAddress } from '../../../shared/accountRules';
import { VerificationCodeInput } from '../components/VerificationCodeInput';
import { TurnstileBox, useHumanOk } from '../lib/turnstile';
import { bindCreationCode, openShopOrder, resumeShopOrder, clearCreationSession, creationSession, sendCreationCode, storeCreationSession, verifyCreationCode, type CreationSession } from '../lib/creationCloud';
import { createGuestPageSource } from '../lib/creationDraftSource';
import { ApiError, accountCall, checkUsername, signup } from '../lib/api';
import { createPortal, flushSync } from 'react-dom';
import { useSubscriptionPrices, priceLabel } from '../lib/subscriptionPrices';
import { codeStartedBefore, forgetActivationCode, forgetShopLink, keepShopBuyer, SHOP, shopLink, takeActivationCode } from '../lib/activation';
import { CODE_WHATSAPP } from '../lib/site';
import { startGeideaPopup } from './SubscriptionCheckout';
import '../../styles/pay-sheet.css';
import { setSessionToken } from '../lib/session';
import { LEGAL_PAGES } from './SiteLegal';
import { readableArabicSlug } from '../lib/arabicSlug';
import { cleanLinkName, findAvailableLinks, linkCandidates, linkFromEmail } from '../lib/linkSuggestions';
import { CreationCategoryArt } from '../components/CreationCategoryArt';
import { ChatLinkSheet } from '../components/ChatLinkSheet';
import type { CreationCategory } from '../lib/creationStart';
import '../components/mobileHeaderEditor.css';
import '../../styles/creation-chat.css';
import '../../styles/creation-chat-wide.css';
import { OnwanMark } from '../components/OnwanLogo';
import { WIDE_CHAT, chatHead, useMedia } from '../lib/wideChat';

// Side test screen (owner request, 10 Dec 2026): signup as a short chat under
// the live phone. No header, no back, no progress: the phone shows what is
// being edited, the sheet below holds one question at a time. Fixed questions
// for now; the AI takes over the questions later.
type Message = { from: 'bot' | 'me'; text: string; image?: string };
// cards: big picture choices (no keyboard); other: «غير ذلك» opens the keyboard.
type Step = { ask: string; chips: string[]; cards?: { id: CreationCategory; label: string }[]; other?: boolean; photo?: boolean; links?: boolean; field?: 'name' | 'bio'; placeholder: string };
// The three looks the first screen fades between: warm photo, dark sea, plain ivory.
const SHOWCASE = ['dunes', 'marble', 'editorial'];
// Owner (17 Dec 2026): no small circle in the showcase: a wide photo, a full logo, a large portrait.
const PERSONAS = [
  { name: 'سعد يعقوب', bio: 'مصوّر طبيعة وصانع محتوى · رحلات البر والصحراء', image: '/showcase/person.jpg', style: { type: 'hero' as const, fit: 'cover' as const, previewSize: 'small' as const } },
  { name: 'م. خالد محمد', bio: 'مستشار قانوني · عقود الشركات والتحكيم', image: '/showcase/formal.jpg', style: { type: 'rounded' as const, fit: 'cover' as const, previewSize: 'xl' as const } },
  { name: 'شراع للرحلات البحرية', bio: 'رحلات بحرية خاصة وعائلية · احجز رحلتك اليوم', image: '/showcase/logo.png', style: { type: 'square' as const, fit: 'contain' as const, previewSize: 'xl' as const } },
];
const STEPS: Step[] = [
  { ask: 'لمن نجهّز العنوان الرقمي؟', chips: [], cards: [{ id: 'personal', label: 'صفحة شخصية' }, { id: 'business', label: 'نشاط تجاري' }, { id: 'creator', label: 'صانع محتوى' }], placeholder: 'اكتبها من عندك…' },
  // Owner (22 Dec 2026, Apple HIG): taps first, then all typing in one run, so the
  // keyboard rises once: type → photo → links → look → name → bio → email → code →
  // link name; account handles and payment come on full screens at the end.
  { ask: 'وش الصورة اللي تمثّلك؟ 📸', chips: [], photo: true, placeholder: '' },
  // Owner (23 Dec 2026): name and bio before the look, so the look is chosen on a page
  // that already shows its texts. type → photo → links → name → bio → look → email.
  { ask: 'وش تحب تضيف لصفحتك؟', chips: [], links: true, placeholder: '' },
  { ask: 'وش الاسم اللي يطلع في صفحتك؟', chips: [], field: 'name', placeholder: 'اسمك أو اسم نشاطك' },
  { ask: 'اكتب نبذة قصيرة عنك أو عن نشاطك.', chips: [], field: 'bio', placeholder: 'اكتب نبذتك هنا' },
];
const NAME_STEP = STEPS.findIndex(item => item.field === 'name');

// A buyer's page as kept between visits, with the place the chat stopped at.
type SavedChatPage = PageData & { chat?: { v: 1; stage: 'steps' | 'look' | 'link'; step: number; kind: CreationCategory | null; name: string; themeId: string; queued: ChatPlatform[]; raw: Partial<Record<ChatPlatform, string>>; slug: string } };

// The photo editor (move and zoom) is the same one the page uses; it works on
// the page data, so the chat keeps its own in-memory page that saves nowhere.
// Gift mode (owner, 12 Dec 2026): an employee prepares a page for someone in
// this same chat; after the look is approved the page goes to onGift instead of
// the email, link and plan steps, which the recipient does on their own link.
export default function CreationChat({ onGift }: { onGift?: (page: PageData) => void } = {}) {
  const source = useMemo<PageSource>(() => ({
    load: async () => ({ pageData: { ...creationSample('personal'), profileImage: '' } }),
    save: async (pageData: PageData) => ({ pageData }),
  }), []);
  return <PageProvider source={source}><Chat onGift={onGift} /></PageProvider>;
}

function Chat({ onGift }: { onGift?: (page: PageData) => void }) {
  const { pageData, updatePageData, updateProfileStyle } = usePageContext();
  const photo = pageData.profileImage && pageData.profileImage !== '/template-samples/mark.svg' ? pageData.profileImage : '';
  const [cropping, setCropping] = useState(false);
  const uploadId = 'creation-chat-photo';
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // A code bought in the Salla shop (28 Dec 2026): the same chat, with no plans or payment
  // at the end. The email comes first, so the code is theirs and every step is kept.
  const [activation, setActivation] = useState(() => onGift ? null : takeActivationCode());
  // A buyer from store.onwan.link (owner, 30 Dec 2026) comes with the email proved and the
  // year paid: the same questions, without the email, the plans or a code.
  const shop = activation === SHOP;
  const [owned, setOwned] = useState(false);
  const [step, setStep] = useState(activation ? STEPS.length : 0);
  const [messages, setMessages] = useState<Message[]>([]);
  // WhatsApp's «يكتب…» dots: each question arrives after a short typing pause,
  // and the choices show only once it has finished.
  const [botTyping, setBotTyping] = useState(false);
  // Laptop, desktop and tablet (owner, 28 Dec 2026): one question in a card beside the
  // page. `fine` is a mouse or trackpad: only then does a field take focus by itself.
  const wide = useMedia(WIDE_CHAT);
  const fine = useMedia('(hover: hover) and (pointer: fine)');
  const wideNow = useRef(wide); wideNow.current = wide;
  const say = (texts: string[]) => {
    // The card changes in one step; dots would only make it shrink and grow again.
    if (wideNow.current) { setBotTyping(false); setMessages(items => [...items, ...texts.map(text => ({ from: 'bot' as const, text }))]); return; }
    let delay = 0;
    setBotTyping(true);
    texts.forEach((text, index) => {
      delay += index === 0 ? (texts.length === 1 ? 500 : 650) : 900;
      window.setTimeout(() => {
        setMessages(items => [...items, { from: 'bot', text }]);
        if (index === texts.length - 1) setBotTyping(false);
      }, delay);
    });
  };
  // A card the owner just asked for by a tap comes at once, no dots (owner, 10 Dec 2026).
  const show = (text: string) => setMessages(items => [...items, { from: 'bot', text }]);
  const started = useRef(false);
  useEffect(() => { if (started.current) return; started.current = true; if (activation) { void startWithCode(activation); return; } say(onGift ? ['جهّز صفحة العميل 🎁\nكل شيء ما عدا اسم الرابط والبريد، هذولي يختارهم صاحب الصفحة.', STEPS[0].ask] : [`حياك الله 👋 ${STEPS[0].ask}`]); }, []);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [keyboard, setKeyboard] = useState(false);
  // Name step (owner, 23 Dec 2026): the screen takes its keyboard-open shape before
  // the keyboard comes, with the keyboard's room kept empty under a line. Rising and
  // falling then move nothing. `reserve` is read by the viewport code below.
  const reserve = useRef(false);
  const refit = useRef<() => void>(() => {});
  const [typing, setTyping] = useState(false);
  const current = STEPS[Math.min(step, STEPS.length - 1)];
  const done = step >= STEPS.length;

  // The screen always fills exactly what is visible: when the keyboard opens
  // the visible height shrinks and the phone and sheet glide to fit it,
  // instead of iOS scrolling the page under the keyboard.
  // A tap on the bottom field: the chat lands on it at once, in the same frame
  // the keyboard starts rising, not after a delay (owner's recording, 11 Dec 2026).
  const snapToField = () => {
    const box = list.current, room = spacer.current;
    if (!box || !room || !document.activeElement?.closest('.creation-chat__input')) return;
    window.clearTimeout(settleTimer.current);
    room.style.height = '0px';
    box.scrollTop = box.scrollHeight;
  };
  useEffect(() => {
    const viewport = window.visualViewport;
    // iOS reports the new height only once the keyboard has finished rising, so
    // the sheet used to follow late. On a tap of a field it starts moving at once,
    // to the keyboard height last seen on this phone, at the keyboard's own pace;
    // the real height corrects it when it arrives (owner, 11 Dec 2026).
    let guess = Number(localStorage.getItem('onwan_keyboard_height')) || Math.round(window.innerHeight * .42);
    let check = 0, waiting = false;
    const typingField = (el: Element | null) => !!el && root.current?.contains(el) === true && /^(INPUT|TEXTAREA)$/.test(el.tagName) && (el as HTMLInputElement).type !== 'file' && (el as HTMLInputElement).type !== 'checkbox';
    const rise = (event: FocusEvent) => {
      // A laptop has no on-screen keyboard to make room for, and a tablet reports its own.
      if (wideNow.current || !typingField(event.target as Element) || (event.target as Element).closest('.creation-chat__input') || (viewport?.height ?? window.innerHeight) < window.innerHeight * .8) return;
      root.current?.style.setProperty('--chat-height', `${window.innerHeight - guess}px`);
      window.clearTimeout(check); waiting = true;
      check = window.setTimeout(() => { waiting = false; fit(); }, 700); // no keyboard came (hardware keyboard): undo
    };
    const fall = () => window.setTimeout(() => {
      if (wideNow.current || typingField(document.activeElement)) return;
      window.clearTimeout(check);
      waiting = false;
      root.current?.style.setProperty('--chat-height', `${reserve.current ? window.innerHeight - guess : window.innerHeight}px`);
      check = window.setTimeout(fit, 700);
    }, 0);
    document.addEventListener('focusin', rise); document.addEventListener('focusout', fall);
    const fit = () => {
      const height = viewport?.height ?? window.innerHeight;
      if (wideNow.current) {
        // Only a real on-screen keyboard (touch, not a trackpad zoom) shortens the wide layout.
        const up = window.matchMedia('(any-pointer: coarse)').matches && (viewport?.scale ?? 1) < 1.05 && height < window.innerHeight * .8 && typingField(document.activeElement);
        window.clearTimeout(check); waiting = false;
        if (up) { root.current?.style.setProperty('--chat-height', `${height}px`); root.current?.style.setProperty('--chat-top', `${viewport?.offsetTop ?? 0}px`); }
        else { root.current?.style.removeProperty('--chat-height'); root.current?.style.removeProperty('--chat-top'); }
        setKeyboard(up);
        return;
      }
      // While the predicted rise runs, a full-height reading is the keyboard not yet reported.
      if (waiting && height >= window.innerHeight * .8) return;
      waiting = false;
      if (height < window.innerHeight * .8) { guess = window.innerHeight - height; try { localStorage.setItem('onwan_keyboard_height', String(guess)); } catch { /* Guess stays in memory. */ } }
      // Typing in the bottom bar (owner, 11 Dec 2026): nothing follows the keyboard.
      // The screen keeps its full height, the question and field sit right under
      // the preview, and the keyboard simply rises over the empty part below.
      // Note 79 (owner, 11 Dec 2026): the bar now rises with the keyboard like the
      // code step — the preview shrinks on top, and all returns when it closes.
      const bar = false;
      const held = reserve.current && height >= window.innerHeight * .8 ? window.innerHeight - guess : height;
      document.documentElement.style.setProperty('--kbd-room', `${window.innerHeight - held}px`);
      root.current?.style.setProperty('--chat-height', `${bar ? window.innerHeight : held}px`);
      // iOS pans the page up while the keyboard rises; pull it back instead of
      // chasing the pan, which moved the whole screen mid-rise (owner's recording).
      if ((viewport?.offsetTop ?? 0) > 0) window.scrollTo(0, 0);
      requestAnimationFrame(() => root.current?.style.setProperty('--chat-top', `${bar ? 0 : viewport?.offsetTop ?? 0}px`));
      setKeyboard(height < window.innerHeight * .8);
      snapToField();
    };
    fit(); refit.current = fit;
    // Note 74: while typing, iOS nudges the visual viewport on each keystroke to keep
    // the caret in view. Answering every nudge (scroll back, move the sheet) fought
    // it and shook the screen; a scroll with the same height is now left alone.
    let lastHeight = viewport?.height ?? window.innerHeight;
    const onScroll = () => {
      const height = viewport?.height ?? window.innerHeight;
      if (Math.abs(height - lastHeight) < 2 && typingField(document.activeElement)) return;
      lastHeight = height; fit();
    };
    const onResize = () => { lastHeight = viewport?.height ?? window.innerHeight; fit(); };
    viewport?.addEventListener('resize', onResize); viewport?.addEventListener('scroll', onScroll);
    return () => { viewport?.removeEventListener('resize', onResize); viewport?.removeEventListener('scroll', onScroll); document.removeEventListener('focusin', rise); document.removeEventListener('focusout', fall); window.clearTimeout(check); };
  }, []);
  // Typing also counts as keyboard-open: a hardware keyboard (or the simulator)
  // never shrinks the viewport, yet the phone should still make room.
  const [focused, setFocused] = useState(false);
  const [barFocus, setBarFocus] = useState(false);
  const [tall, setTall] = useState(false);
  useEffect(() => { if (!text) { setTall(false); if (input.current) input.current.style.height = ''; } }, [text]);
  useEffect(() => {
    // Focus in: the phone starts shrinking in the same frame as the keyboard; focus out waits a tick.
    const check = (event: FocusEvent) => {
      const a = event.type === 'focusin' ? event.target as HTMLElement : null;
      if (a && root.current?.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !['file', 'checkbox'].includes((a as HTMLInputElement).type)) { setFocused(true); setBarFocus(!!a.closest('.creation-chat__input')); return; }
      later();
    };
    const later = () => setTimeout(() => { const a = document.activeElement; setBarFocus(!!a?.closest('.creation-chat__input')); setFocused(!!a && root.current?.contains(a) === true && /^(INPUT|TEXTAREA)$/.test(a.tagName) && (a as HTMLInputElement).type !== 'file' && (a as HTMLInputElement).type !== 'checkbox'); }, 0);
    document.addEventListener('focusin', check); document.addEventListener('focusout', check);
    return () => { document.removeEventListener('focusin', check); document.removeEventListener('focusout', check); };
  }, []);
  // Pulling the chat down past its top while typing puts the keyboard away,
  // so the phone comes back into view (owner, 10 Dec 2026).
  const pull = useRef<number | null>(null);
  // The pull counts from the moment the list reaches its top, so a drag that
  // first scrolls back through the chat still brings the phone back.
  const pullStart = (event: { touches: { clientY: number }[] | TouchList }) => { pull.current = (list.current?.scrollTop ?? 1) <= 0 ? event.touches[0].clientY : null; };
  const pullMove = (event: { touches: { clientY: number }[] | TouchList }) => {
    if (!focused) return;
    const y = event.touches[0].clientY;
    if (pull.current === null) { if ((list.current?.scrollTop ?? 1) <= 0) pull.current = y; return; }
    if (y - pull.current > 40) { pull.current = null; (document.activeElement as HTMLElement | null)?.blur(); }
  };
  useEffect(() => { const previous = document.title; document.title = 'لنبنِ صفحتك — عنوان'; return () => { document.title = previous; }; }, []);
  // Like a chat that makes room: the owner's latest answer rises to the top of
  // the list, so the new question and its choices sit below it in full view.
  // The space under the messages is sized so every answer can reach the same
  // spot, and the move waits until the keyboard and sizes have settled, so the
  // chat moves once instead of jolting several times.
  const spacer = useRef<HTMLDivElement>(null);
  const settleTimer = useRef(0);
  const messageCount = useRef(0);
  const messageTotal = useRef(0); messageTotal.current = messages.length;
  const settle = () => {
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      const box = list.current, room = spacer.current; if (!box || !room) return;
      const active = wideNow.current ? null : document.activeElement as HTMLElement | null;
      const row = active?.closest<HTMLElement>('.creation-chat__accounts label');
      if (row) {
        // The focused account's name row goes to the top, so its field and the
        // next one sit clear above the keyboard.
        room.style.height = `${box.clientHeight}px`;
        const top = box.scrollTop + row.getBoundingClientRect().top - box.getBoundingClientRect().top - 14;
        box.scrollTo({ top, behavior: 'smooth' });
        return;
      }
      // Typing in the bottom bar: no spacer, the chat sits on the field, so the
      // question is read right above the cursor (owner's review, 11 Dec 2026).
      if (active?.closest('.creation-chat__input')) {
        room.style.height = '0px';
        box.scrollTop = box.scrollHeight;
        return;
      }
      // Wide card (28 Dec 2026): a new question starts from its top; nothing else moves.
      if (wideNow.current) {
        room.style.height = '0px';
        const count = messageTotal.current;
        if (count !== messageCount.current) { messageCount.current = count; box.scrollTop = 0; }
        return;
      }
      // Messages-style (22 Dec 2026): no empty room under the chat. The newest part
      // sits at the bottom, right above the bar or keyboard; only when the new
      // question and its choices are taller than the space does the question
      // stay at the top instead. One move per answer, and none when only the
      // keyboard or sizes change.
      const mine = box.querySelectorAll<HTMLElement>('.is-me');
      // Looks step: the question itself rises to the top, so the tiles show in full (owner, 10 Dec 2026).
      const looksAsk = box.querySelector('.creation-chat__themes, .creation-chat__slug, .creation-chat__terms, .creation-chat__plans')?.previousElementSibling as HTMLElement | null;
      const reply = mine[mine.length - 1];
      // Note 115: the question stays in view above the reply.
      const asked = reply?.previousElementSibling as HTMLElement | null;
      const last = looksAsk ?? (asked?.classList.contains('is-bot') ? asked : reply);
      room.style.height = '0px';
      const end = box.scrollHeight - box.clientHeight;
      const top = last ? Math.min(end, last.offsetTop - 14) : end;
      const grew = messageCount.current !== box.querySelectorAll('.creation-chat__bubble').length;
      messageCount.current = box.querySelectorAll('.creation-chat__bubble').length;
      box.scrollTo({ top, behavior: grew && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
    }, 60);
  };
  useLayoutEffect(settle, [messages, keyboard, focused, botTyping]);
  useEffect(() => {
    const box = list.current; if (!box) return;
    const watch = new ResizeObserver(settle);
    watch.observe(box);
    return () => { watch.disconnect(); window.clearTimeout(settleTimer.current); };
  }, []);

  // The name question follows the first answer (owner wording, 10 Dec 2026).
  const [kind, setKind] = useState<CreationCategory | null>(null);
  const NAME_ASK: Record<string, string> = { personal: 'وش الاسم اللي تفضله؟', business: 'وش اسم نشاطك؟', creator: 'وش الاسم اللي يعرفك فيه جمهورك؟' };
  const askOf = (index: number, chosen = kind) => STEPS[index].field === 'name' && chosen ? NAME_ASK[chosen] : STEPS[index].ask;

  // Pick → the same move-and-zoom editor → «تم» sends it. «إزالة» clears it
  // and the question waits again.
  const pickPhoto = async (file?: File) => {
    if (!file) return;
    try {
      const compressed = await compressImage(file, 1600, { allowSvg: true });
      const transparent = await hasTransparency(compressed);
      updatePageData({ profileImage: compressed });
      updateProfileStyle({ fit: transparent ? 'contain' : 'cover', zoom: 1, positionX: 50, positionY: 50 });
      setCropping(true);
    } catch (problem) {
      say([problem instanceof ImageProblem ? problem.message : 'ما قدرنا نجهّز الصورة، جرّب صورة ثانية.']);
    }
  };

  const answer = (value: string, image?: string) => {
    const reply = value.trim();
    if (!reply) return;
    const skip = reply === 'تخطَّ';
    if (current.field === 'name') setName(reply);
    if (current.field === 'bio' && !skip) setBio(reply);
    const next = Math.min(step + 1, STEPS.length - 1);
    setMessages(items => [...items, { from: 'me', text: reply, image }]);
    const chosen = STEPS[0].cards?.find(card => card.label === reply)?.id ?? kind;
    if (step === 0) { setKind(chosen); if (chosen !== kind) setThemeId(''); }
    // The name comes next: open the keyboard inside this tap (iOS allows it only here);
    // it rises while the short dots run.
    // The bio waits for «أكتب بنفسي» so the phone stays in full view (owner, 10 Dec 2026).
    // The question then comes at once, without dots, so the keyboard, the bar and
    // the question move in one pass instead of three (owner's recording, 11 Dec 2026).
    // Like WhatsApp (owner, 11 Dec 2026): the question and the field show, and the
    // keyboard opens when the owner taps the field, so the full preview stays first.
    if (STEPS[next].field === 'name') show(askOf(next, chosen));
    // Leaving a typed answer the keyboard closes: the next question comes in the same pass.
    else if (next !== step) { if (current.field || image) show(askOf(next, chosen)); else say([askOf(next, chosen)]); }
    // Typed answer → typed question (name → bio): the field changes element, so
    // focus moves to the new one inside this same tap and the keyboard stays up.
    const typingNow = Boolean(document.activeElement?.closest('.creation-chat__input'));
    // The shop already knows the buyer's name: it waits in the field, to keep or change.
    flushSync(() => { setText(shop && STEPS[next].field === 'name' ? name : ''); setStep(next); });
    if (typingNow && STEPS[next].field) input.current?.focus({ preventScroll: true });
    // Back to the choices: put the keyboard away unless the next question needs typing.
    setTyping(false);
    // Like Messages: the keyboard stays up; it goes down only when the next
    // question has nothing to type (the effect after showInput does that).
  };

  // Bio (owner's design, 10 Dec 2026): write it yourself, or «ابتكر لي» asks one
  // question by page type and suggests a line. The owner approves every text;
  // «العودة للسابق» walks back through earlier versions.
  // DESIGN STAGE: the AI is not wired yet, so suggestions are fixed sample lines.
  type BioMode = 'pick' | 'ask' | 'idea' | 'mine' | 'suggest' | 'done';
  const [bioMode, setBioMode] = useState<BioMode>(activation ? 'done' : 'ask');
  const [draft, setDraft] = useState('');
  const [history, setHistory] = useState<{ text: string; mode: BioMode }[]>([]);
  const IDEA_ASK: Record<string, string> = { personal: 'وش مجالك، ووش تحب الناس يعرفون عنك؟', business: 'وش تقدم لعملائك؟ ووش يميز نشاطك؟', creator: 'وش المحتوى اللي تقدمه؟ ولمن تقدمه؟' };
  const SAMPLES: Record<string, string[]> = {
    personal: ['أشارك هنا اهتماماتي وأعمالي، وتلقون كل طرق التواصل معي في مكان واحد.', 'هنا تعرفون عني أكثر، وتوصلون لي بسهولة.'],
    business: ['نقدّم لعملائنا خدمة تهتم بالتفاصيل، وتلقون هنا كل طرق التواصل معنا.', 'جودة وخدمة قريبة منكم، وكل روابطنا في مكان واحد.'],
    creator: ['أصنع محتوى قريب منكم، وتلقون هنا كل حساباتي في مكان واحد.', 'محتوى يومي يفيدكم ويسليكم، وكل حساباتي هنا.'],
  };
  const sampleFor = (index: number) => { const list = SAMPLES[kind ?? 'personal']; return list[index % list.length]; };
  const bioContext = useRef('');
  const remember = () => setHistory(items => [...items, { text: draft, mode: bioMode }]);
  // «مساعدك الذكي»: the real writer; the samples stay as the fallback when it is down.
  const ai = async (task: 'idea' | 'improve' | 'rephrase' | 'shorten', source: string, fallback: string) => {
    setBotTyping(true);
    let next = fallback;
    try {
      const response = await fetch('/api/ai/bio', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task, text: source, kind, name }) });
      const result = await response.json().catch(() => null);
      // No clear field: the writer asks one short question instead of guessing.
      if (response.ok && typeof result?.question === 'string' && result.question.trim()) {
        bioContext.current = source; setBotTyping(false); setBioMode('idea'); say([result.question.trim()]); return;
      }
      if (response.ok && typeof result?.bio === 'string' && result.bio.trim()) next = result.bio.trim();
    } catch { /* keep the fallback */ }
    setDraft(next.slice(0, 300)); setBioMode('suggest'); setBotTyping(false);
  };
  const bioSubmit = (value: string) => {
    const reply = value.trim(); if (!reply) return;
    setMessages(items => [...items, { from: 'me', text: reply }]);
    setText('');
    if (bioMode === 'idea') { const before = bioContext.current; bioContext.current = ''; setHistory([]); void ai('idea', before ? `${before}\n${reply}` : reply, sampleFor(0)); return; }
    // 23 Dec 2026 (owner): no «تحسين النص / متابعة» card; sending the bio moves on.
    finishBio(reply.slice(0, 300));
  };
  const askIdea = () => {
    setMessages(items => [...items, { from: 'me', text: 'ابتكر لي ✨' }]);
    setBioMode('idea'); say([IDEA_ASK[kind ?? 'personal']]);
  };
  const writeMine = () => { setBioMode('ask'); setText(''); };
  const goBack = () => { const last = history[history.length - 1]; if (!last) return; setHistory(items => items.slice(0, -1)); setDraft(last.text); setBioMode(last.mode); };
  const finishBio = (final: string) => {
    setBio(final); setDraft(''); setHistory([]); setBioMode('done');
    // The keyboard goes down: the look comes next as taps.
    (document.activeElement as HTMLElement | null)?.blur();
    setText('');
    say([`اختر شكل صفحتك 🎨\n${wide ? 'اضغط على أي شكل وشوفه على صفحتك.' : 'اضغط على أي شكل وشوفه على صفحتك فوق.'}`]);
    setTheming(true);
  };
  const toEmail = () => {
    const final = bio;
    setStep(STEPS.length);
    // Gift: the page goes to the employee now; handles first if any were picked.
    if (onGift) { if (pendingTyping) openAccounts(); else onGift(mergeWithDefaults(pageToSave(added, final))); return; }
    // Email (owner, 10 Dec 2026): the ask first, then the reason, as two messages (note 73).
    // The bio field becomes the email field: focus moves inside this same tap so
    // iOS keeps the keyboard up instead of dropping and raising it.
    if (owned) {
      setText(''); setSlug(value => value || cleanLinkName(readableArabicSlug(name)) || linkFromEmail(email));
      setSaveMode('link'); show('اختر رابط صفحتك 🔗\nتشاركه مع مجتمعك، ويلقونك فيه بمحركات البحث.');
      return;
    }
    flushSync(() => { setText(''); setSaveMode('email'); });
    say(['اكتب بريدك 📧', 'عشان نحفظ صفحتك وترجع تكمل تصميمك بأي وقت 💾']);
  };
  const skipBio = () => { setText(''); setMessages(items => [...items, { from: 'me', text: 'تخطي' }]); finishBio(''); };

  // Links (owner's design, 10 Dec 2026): a menu of four, a grid of accounts,
  // then ONE card with every chosen account's field, filled top to bottom with
  // the keyboard's «التالي», no back-and-forth with the bot per account.
  type LinkMode = 'menu' | 'social' | 'form' | 'url' | 'urlFix' | 'image' | 'file' | 'title';
  const [linkMode, setLinkMode] = useState<LinkMode>('menu');
  // A card swap changes the chat's height: place it again.
  useLayoutEffect(settle, [linkMode]);
  const [picked, setPicked] = useState<ChatPlatform[]>([]);
  const [values, setValues] = useState<Partial<Record<ChatPlatform, string>>>({});
  const [wrong, setWrong] = useState<ChatPlatform[]>([]);
  const [added, setAdded] = useState<Link[]>([]);
  const [pending, setPending] = useState<Omit<Link, 'id' | 'title'> | null>(null);
  const [fixed, setFixed] = useState('');
  const fields = useRef<Partial<Record<ChatPlatform, HTMLInputElement | null>>>({});
  const filled = picked.filter(id => (values[id] ?? '').trim()).length;
  const openMenu = (label: string) => {
    setMessages(items => [...items, { from: 'me', text: label }]);
    if (label === 'تواصل اجتماعي') { setPicked([]); setLinkMode('social'); show('اختر حسابات التواصل اللي تبي تضيفها.'); return; }
    // Owner (17 Dec 2026): the link, its name and icon in one sheet.
    if (label === 'رابط خارجي') { setLinkSheet(true); return; }
    setLinkMode(label === 'ملف' ? 'file' : 'image');
    show(label === 'ملف' ? 'اختر الملف اللي تبي تضيفه.' : 'اختر الصورة اللي تبي تضيفها.');
  };
  const [linkSheet, setLinkSheet] = useState(false);
  const closeLinkSheet = () => { setLinkSheet(false); setMessages(items => items.slice(0, -1)); };
  const addFromSheet = (link: Omit<Link, 'id'>) => {
    setLinkSheet(false);
    setAdded(items => [...items, { ...link, id: `link-${Date.now()}` }]);
    setMessages(items => [...items, { from: 'me', text: link.title }]);
    say(['تمت إضافة الرابط ✓', 'تبي تضيف شيء ثاني؟']);
  };
  const again = () => say([added.length || queued.length ? 'تبي تضيف شيء ثاني؟' : 'وش تحب تضيف لصفحتك؟']);
  const backToMenu = () => { setPending(null); (document.activeElement as HTMLElement | null)?.blur(); setText(''); setLinkMode('menu'); setMessages(items => [...items, { from: 'me', text: 'رجوع' }]); again(); };

  // External link: a right link goes on to its button name; one we can mend
  // (no https, a space, «htps») is offered back as «هل تقصد هذا الرابط؟»; the
  // rest is asked again with an example. We mend the spelling only and say so.
  const suggestTitle = (url: string) => {
    let host = ''; try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
    const known: [RegExp, string][] = [[/salla|zid|shopify|store|shop|matjar/, 'متجري'], [/calendly|cal\.com|booking/, 'احجز موعد'], [/maps|goo\.gl/, 'موقعنا'],
      [/linktr|bio/, 'روابطي'], [/behance|dribbble|portfolio/, 'أعمالي'], [/youtube|youtu\.be/, 'يوتيوب'], [/docs\.google|forms/, 'النموذج'], [/drive\.google|dropbox/, 'الملفات']];
    const hit = known.find(([pattern]) => pattern.test(url.toLowerCase()));
    if (hit) return hit[1];
    const word = host.split('.')[0] ?? '';
    return word ? word[0].toUpperCase() + word.slice(1) : '';
  };
  const urlSubmit = (raw: string) => {
    const value = raw.trim(); if (!value) return;
    setMessages(items => [...items, { from: 'me', text: value }]); setText('');
    if (isUrl(value)) { askTitle({ url: value, platform: 'website', linkType: 'url' }); return; }
    const mended = mendUrl(value);
    // Note 118: only the https was missing, so the link is sound: no question.
    if (mended && mended === `https://${value}`) { askTitle({ url: mended, platform: 'website', linkType: 'url' }); return; }
    if (mended) { input.current?.blur(); setFixed(mended); setLinkMode('urlFix'); return; }
    say(['الرابط غير صحيح، تأكد منه وأرسله مرة ثانية.\nمثال: https://example.com']);
  };
  const askTitle = (link: Omit<Link, 'id' | 'title'>) => {
    // Note 119: a name is suggested from the link and sits in the field, ready to edit.
    setPending(link); setLinkMode('title'); setText(link.linkType === 'url' ? suggestTitle(link.url) : '');
    say([link.linkType === 'url' ? 'وش تبي يكون اسم الزر؟ اقترحت لك اسم، عدّله لو تبي.' : 'وش تبي يكون اسم الزر؟']);
  };
  const titleSubmit = (raw: string) => {
    const title = raw.trim().slice(0, 80); if (!title || !pending) return;
    setMessages(items => [...items, { from: 'me', text: title }]); setText('');
    setAdded(items => [...items, { ...pending, title, id: `link-${Date.now()}` }]);
    setPending(null); setLinkMode('menu');
    say([pending.linkType === 'file' ? 'تمت إضافة الملف ✓' : pending.platform === 'website' ? 'تمت إضافة الرابط ✓' : 'تمت إضافة الصورة ✓', 'تبي تضيف شيء ثاني؟']);
  };

  // Photo and file: the same limits as the page editor (LinkEditor): images
  // 3 MB, PDF 10 MB. Nothing is uploaded here yet; the phone shows it locally.
  const [fileError, setFileError] = useState('');
  const pickAttachment = (file: File | undefined, kind: 'image' | 'file') => {
    if (!file) return;
    const okType = kind === 'file' ? file.type === 'application/pdf' : ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type);
    const max = kind === 'file' ? 10 : 3;
    if (!okType) { setFileError(kind === 'file' ? 'الملف لازم يكون PDF.' : 'الصورة لازم تكون PNG أو JPG أو WebP أو GIF.'); return; }
    if (file.size > max * 1024 * 1024) { setFileError(`حجم ${kind === 'file' ? 'الملف' : 'الصورة'} أكبر من ${max} ميجابايت.`); return; }
    setFileError('');
    const url = URL.createObjectURL(file);
    setMessages(items => [...items, kind === 'image' ? { from: 'me', text: file.name, image: url } : { from: 'me', text: `📄 ${file.name}` }]);
    askTitle({ url, platform: 'file', linkType: 'file', fileCategory: 'other', fileName: file.name, fileMimeType: file.type, fileSize: file.size });
  };
  // Owner's note (17 Dec 2026): accounts remember what was added; picking one
  // again opens it filled, and saving replaces it (an emptied field removes it).
  const [saved, setSaved] = useState<Partial<Record<ChatPlatform, string>>>({});
  // Owner (22 Dec 2026): picking accounts is taps only; their handles are typed
  // later on one full screen, after the link name.
  const [queued, setQueued] = useState<ChatPlatform[]>([]);
  const [accountsSheet, setAccountsSheet] = useState(false);
  // One-pass links screen (owner, 22 Dec 2026): accounts, an external link and a
  // YouTube video are ticked now and typed once at the end; photos and a PDF come
  // straight from the phone. No «anything else?» loop.
  const [moreAccounts, setMoreAccounts] = useState(false);
  const pendingTyping = queued.length;
  // Owner (22 Dec 2026): one method for all four cards, like an iOS Settings list.
  // A card opens a sheet listing what was added (shown like page buttons, each with
  // ✕) and «أضف…». Adding, or tapping an item, opens its details: preview, name and
  // link. Nothing focuses on its own, so the keyboard rises only on a tapped field.
  const [sheet, setSheet] = useState<ContentKind | null>(null);
  const [cdraft, setCdraft] = useState<ContentDraft | null>(null);
  const [sheetError, setSheetError] = useState('');
  const [photoCrop, setPhotoCrop] = useState<string | null>(null);
  const originals = useRef<Record<string, string>>({});
  const itemsOf = (kind: ContentKind) => added.filter(link => link.id.startsWith(`content-${kind}-`));
  const blurNow = () => (document.activeElement as HTMLElement | null)?.blur();
  // Apple-style push: the details slide in from the reading side; «‹» slides back.
  const [pushDir, setPushDir] = useState<'in' | 'out'>('in');
  const [askDelete, setAskDelete] = useState(false);
  // Reading the clipboard needs https (live site); on plain-http testing the button hides.
  const canPaste = typeof navigator !== 'undefined' && Boolean(navigator.clipboard?.readText);
  const openSheet = (kind: ContentKind) => { setSheet(kind); setCdraft(null); setSheetError(''); setAskDelete(false); };
  const closeSheet = () => { blurNow(); setSheet(null); setCdraft(null); setPhotoCrop(null); setAskDelete(false); };
  const sheetBack = () => { blurNow(); setPushDir('out'); setCdraft(null); setSheetError(''); setAskDelete(false); };
  const startNew = () => { setSheetError(''); setPushDir('in'); setCdraft({ id: null, title: '', url: '', file: null }); };
  const editItem = (link: Link) => {
    setSheetError(''); setPushDir('in');
    setCdraft({ id: link.id, title: link.title, url: link.linkType === 'url' ? link.url : '', original: originals.current[link.id], look: link.display?.kind === 'video' || link.display?.layout === 'card' ? 'media' : 'button',
      file: link.linkType === 'file' ? { url: link.url, name: link.fileName ?? '', type: link.fileMimeType ?? '', size: link.fileSize ?? 0 } : null });
  };
  const pickContentFile = (file: File | undefined, kind: 'image' | 'file') => {
    if (!file) return;
    const okType = kind === 'file' ? file.type === 'application/pdf' : ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type);
    const max = kind === 'file' ? 10 : 3;
    if (!okType) { setSheetError(kind === 'file' ? 'الملف لازم يكون PDF.' : 'الصورة لازم تكون PNG أو JPG أو WebP أو GIF.'); return; }
    if (file.size > max * 1024 * 1024) { setSheetError(`حجم ${kind === 'file' ? 'الملف' : 'الصورة'} أكبر من ${max} ميجابايت.`); return; }
    setSheetError('');
    const url = URL.createObjectURL(file);
    if (kind === 'image') { setPhotoCrop(url); return; }
    setPushDir('in');
    setCdraft(current => ({ ...(current ?? { id: null, title: file.name.replace(/\.pdf$/i, '').slice(0, 80), url: '' }), file: { url, name: file.name, type: file.type, size: file.size } }));
  };
  const keepPhoto = (url: string) => {
    const original = photoCrop ?? undefined;
    setPushDir('in');
    setCdraft(current => ({ ...(current ?? { id: null, title: '', url: '' }), original, file: { url, name: 'photo.jpg', type: 'image/jpeg', size: Math.round(url.length * .75) } }));
    setPhotoCrop(null);
  };
  const draftVideo = sheet === 'video' && cdraft?.url.trim() ? parseYouTubeVideoSource(cdraft.url.trim()) : null;
  const draftVideoId = draftVideo?.src.match(/embed\/([\w-]{6,})/)?.[1];
  const draftLinkUrl = sheet === 'link' && cdraft?.url.trim() ? (isUrl(cdraft.url.trim()) ? cdraft.url.trim() : mendUrl(cdraft.url.trim())) : '';
  const sheetDefault = sheet === 'image' ? 'صورة' : sheet === 'file' ? 'ملف' : sheet === 'video' ? 'مقطع فيديو' : (draftLinkUrl && suggestTitle(draftLinkUrl)) || 'رابط';
  const sheetReady = !cdraft || (sheet === 'image' || sheet === 'file' ? Boolean(cdraft.file) : Boolean(cdraft.url.trim()));
  const saveDraft = () => {
    if (!sheet || !cdraft) return;
    const id = cdraft.id ?? `content-${sheet}-${Date.now()}`; const title = (cdraft.title.trim() || sheetDefault).slice(0, 80);
    let link: Link;
    if (sheet === 'image' || sheet === 'file') {
      if (!cdraft.file) { setSheetError(sheet === 'image' ? 'اختر صورة أولًا.' : 'اختر ملفًا أولًا.'); return; }
      link = { id, title, url: cdraft.file.url, platform: 'file', linkType: 'file', fileCategory: 'other', fileName: cdraft.file.name, fileMimeType: cdraft.file.type, fileSize: cdraft.file.size, ...(sheet === 'image' && cdraft.look === 'media' ? { display: { layout: 'card', image: cdraft.file.url, imageFit: 'cover' } } : {}) } as Link;
      if (cdraft.original) originals.current[id] = cdraft.original;
    } else if (sheet === 'link') {
      if (!draftLinkUrl) { setSheetError('الرابط غير صحيح. مثال: https://example.com'); return; }
      link = { id, title, url: draftLinkUrl, platform: 'website', linkType: 'url' };
    } else {
      if (!draftVideo) { setSheetError('الصق رابط مقطع من يوتيوب.'); return; }
      link = { id, title, url: draftVideo.url, platform: 'youtube', linkType: 'url', ...(cdraft.look === 'media' ? { display: { kind: 'video' } } : {}) } as Link;
    }
    blurNow();
    setAdded(items => items.some(item => item.id === id) ? items.map(item => item.id === id ? link : item) : [...items, link]);
    setPushDir('out'); setCdraft(null);
  };
  const deleteItem = (id: string) => { blurNow(); setAdded(items => items.filter(item => item.id !== id)); setPushDir('out'); setCdraft(null); setAskDelete(false); };
  // Tapping an account opens its own sheet at once (23 Dec 2026, HIG: ask at the moment
  // you need it): the field on top, then «وين ألقاه؟» inline. «لاحقًا» keeps it for the
  // accounts screen at the end, so the quick path stays quick.
  const [acct, setAcct] = useState<ChatPlatform | null>(null);
  const [acctValue, setAcctValue] = useState('');
  const [acctError, setAcctError] = useState('');
  const acctRaw = useRef<Partial<Record<ChatPlatform, string>>>({});
  const acctLink = (id: ChatPlatform) => added.find(link => link.id.startsWith(`acct-${id}-`));
  const openAcct = (id: ChatPlatform) => { setAcct(id); setAcctValue(acctRaw.current[id] ?? ''); setAcctError(''); };
  const closeAcct = () => { blurNow(); setAcct(null); };
  const acctLater = () => { if (acct && !acctLink(acct)) setQueued(list => list.includes(acct) ? list : [...list, acct]); closeAcct(); };
  const saveAcct = () => {
    if (!acct) return;
    if (/[\u0600-\u06ff]/.test(acctValue)) { setAcctError('اكتبه بالحروف الإنجليزية، مثل ما يظهر في حسابك.'); return; }
    const built = buildAccount(acct, acctValue);
    if (!built) { setAcctError(acct === 'whatsapp' ? 'الرقم غير صحيح. مثال: 5x xxx xxxx' : 'تأكد من المكتوب.'); return; }
    const old = acctLink(acct); const link = { ...built, id: old?.id ?? `acct-${acct}-${Date.now()}`, platform: acct } as Link;
    acctRaw.current[acct] = acctValue.trim();
    setAdded(items => old ? items.map(item => item.id === old.id ? link : item) : [...items, link]);
    setQueued(list => list.filter(item => item !== acct)); closeAcct();
  };
  const removeAcct = () => { if (!acct) return; const old = acctLink(acct); delete acctRaw.current[acct]; setAdded(items => items.filter(item => item.id !== old?.id)); setQueued(list => list.filter(item => item !== acct)); closeAcct(); };
  const toggleQueued = (id: ChatPlatform) => setQueued(list => list.includes(id) ? list.filter(item => item !== id) : [...list, id]);
  const linksDone = () => {
    const parts = [...queued.map(platformLabel), ...added.map(link => link.title)];
    finishLinks(parts.length ? parts.join('، ') : 'تخطي');
  };
  const startForm = () => {
    if (!picked.length) return;
    setMessages(items => [...items, { from: 'me', text: picked.map(platformLabel).join('، ') }]);
    setQueued(list => [...list, ...picked.filter(id => !list.includes(id))]);
    setLinkMode('menu');
    say(['تمام ✓ تكتب حساباتك في الأخير مرة وحدة.', 'تبي تضيف شيء ثاني؟']);
  };
  const openAccounts = () => {
    setPicked(queued); setValues(Object.fromEntries(queued.map(id => [id, saved[id] ?? '']))); setWrong([]);
    setAccountsSheet(true);
  };
  const afterAccounts = async (fresh: Link[]) => {
    setAccountsSheet(false); setQueued([]);
    const links = [...added, ...fresh];
    if (onGift) { onGift(mergeWithDefaults(pageToSave(links))); return; }
    try { await createGuestPageSource().saveDraft!(mergeWithDefaults({ ...pageToSave(links), username: slug })); } catch { /* The account step asks again if this copy is lost. */ }
    if (fresh.length) { const count = fresh.length === 1 ? 'حساب واحد' : fresh.length === 2 ? 'حسابين' : `${fresh.length} حسابات`; show(`تمت إضافة ${count} ✓`); }
    setSaveMode('terms'); show(activation ? 'آخر خطوة ✍️\nوافق على الشروط وسياسة الخصوصية، وتنطلق صفحتك.' : 'آخر شيء قبل الباقة ✍️\nوافق على الشروط وسياسة الخصوصية.');
  };
  const nextField = (id: ChatPlatform) => {
    const at = picked.indexOf(id);
    if (at < picked.length - 1) fields.current[picked[at + 1]]?.focus(); else saveAccounts();
  };
  const saveAccounts = () => {
    const bad = picked.filter(id => (values[id] ?? '').trim() && !buildAccount(id, values[id]!));
    setWrong(bad);
    if (bad.length) { fields.current[bad[0]]?.focus(); return; }
    const fresh = picked.flatMap(id => { const link = buildAccount(id, values[id] ?? ''); return link ? [{ ...link, id: `${id}-${Date.now()}`, platform: id }] : []; });
    const removed = picked.filter(id => saved[id] && !(values[id] ?? '').trim());
    (document.activeElement as HTMLElement | null)?.blur();
    if (accountsSheet) {
      setAdded(items => [...items, ...fresh]); void afterAccounts(fresh); return;
    }
    if (!fresh.length && !removed.length) return;
    setAdded(items => [...items.filter(link => link.linkType === 'file' || !picked.includes(link.platform as ChatPlatform) || !saved[link.platform as ChatPlatform]), ...fresh]);
    setSaved(map => { const next = { ...map }; picked.forEach(id => { const value = (values[id] ?? '').trim(); if (value) next[id] = value; else delete next[id]; }); return next; });
    if (!fresh.length) { setMessages(items => [...items, { from: 'me', text: removed.map(platformLabel).join('، ') }]); setLinkMode('menu'); say(['تم الحذف ✓', 'تبي تضيف شيء ثاني؟']); return; }
    setMessages(items => [...items, { from: 'me', text: fresh.map(link => `${link.title}: ${values[link.platform]!.trim()}`).join('\n') }]);
    setLinkMode('menu');
    const count = fresh.length === 1 ? 'حساب واحد' : fresh.length === 2 ? 'حسابين' : `${fresh.length} حسابات`;
    say([`تمت إضافة ${count} ✓`, 'تبي تضيف شيء ثاني؟']);
  };
  const finishLinks = (label: string) => {
    setMessages(items => [...items, { from: 'me', text: label }]);
    // Then the typing run: the name, then the bio.
    if (shop) setText(name);
    setStep(NAME_STEP); show(askOf(NAME_STEP));
  };
  // Looks (owner, 10 Dec 2026): the same tiles as the old looks screen, inside
  // the chat; a tap repaints the phone at once, and the phone grows meanwhile.
  const [theming, setTheming] = useState(false);
  // Owner (22 Dec 2026): tap the preview to see the whole page; the chat drops to
  // a strip at the bottom (like Apple Maps' sheet). Tap the strip to bring it back.
  const [peek, setPeek] = useState(false);
  const lowerChat = () => { if (wide || reserve.current) return; (document.activeElement as HTMLElement | null)?.blur(); setPeek(true); };
  const looks = creationTemplates(templateGroup(kind));
  const [themeId, setThemeId] = useState('');
  const [allLooks, setAllLooks] = useState(false);
  // Two rows first: seven looks and «+N المزيد»; «تخصيص لاحقًا» sits under the approve button (owner, 10 Dec 2026).
  // Desktop (note 80): room for every look, so no «المزيد».
  const shownLooks = allLooks || wide ? looks : looks.slice(0, 7);
  const customizeLater = () => show('هذي بداية بس 🎨 بعد ما تخلص تقدر تخصص صفحتك كاملة: الألوان والخطوط والخلفية وشكل الأزرار.');
  const activeTheme = looks.find(look => look.id === themeId) ?? looks[0];
  // Owner (17 Dec 2026): before the first answer the preview shows what a page
  // can look like, fading between three very different looks every 5 s. It
  // stops for good once a page type is chosen; reduced motion keeps the first.
  // Owner (17 Dec 2026): the looks sit side by side like pages and slide
  // across every 5 s; a copy of the first at the end lets the loop continue
  // without sliding back, then the reel jumps home unseen.
  const [showcase, setShowcase] = useState(0);
  const [showcaseJump, setShowcaseJump] = useState(false);
  const showcasing = kind === null && !themeId;
  useEffect(() => {
    if (!showcasing || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // The first slide comes soon after the page opens, so quick visitors see it move.
    const next = () => { setShowcaseJump(false); setShowcase(index => index + 1); };
    let timer = 0;
    const first = window.setTimeout(() => { next(); timer = window.setInterval(next, 5000); }, 1800);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [showcasing]);
  const showcaseEnd = () => { if (showcase >= SHOWCASE.length) { setShowcaseJump(true); setShowcase(0); } };
  const previewTheme = showcasing ? looks.find(look => look.id.endsWith(`-${SHOWCASE[0]}`)) ?? activeTheme
    // Owner (17 Dec 2026): after the type is chosen and before a look is picked, the page is plain white.
    : themeId ? activeTheme : looks.find(look => look.id.endsWith('-paper')) ?? activeTheme;
  const approveTheme = () => {
    saveTemplateChoice(templateGroup(kind), activeTheme.id);
    setTheming(false);
    setMessages(items => [...items, { from: 'me', text: activeTheme.name }]);
    // Name and bio came earlier (23 Dec 2026): the look leads to the email.
    toEmail();
  };

  // Saving with the same cloud calls as the old email screen: send a code,
  // verify it (green boxes), then save this page to the verified mailbox.
  type SaveMode = null | 'email' | 'fix' | 'code' | 'saving' | 'done' | 'existing' | 'link' | 'accounts' | 'terms' | 'activate' | 'refused' | 'nothing' | 'plan';
  const [saveMode, setSaveMode] = useState<SaveMode>(null);
  const [email, setEmail] = useState('');
  const [fixedEmail, setFixedEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeOk, setCodeOk] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [wait, setWait] = useState(0);
  const [sending, setSending] = useState(false);
  // Coming from the email field with the keyboard up: the code boxes take focus at once.
  const [codeFocus, setCodeFocus] = useState(false);
  const humanOk = useHumanOk();
  const verified = useRef<(CreationSession & { pageData?: unknown }) | null>(null);
  useEffect(() => { if (!wait) return; const timer = window.setTimeout(() => setWait(value => Math.max(0, value - 1)), 1000); return () => window.clearTimeout(timer); }, [wait]);
  const sendCode = async (address: string) => {
    if (sending) return;
    if (!humanOk) { show('لحظة، نتأكد من الاتصال… جرّب بعد ثواني.'); setSaveMode('email'); return; }
    setSending(true); setEmail(address);
    const fromBar = Boolean(document.activeElement?.closest('.creation-chat__input'));
    try {
      const result = await sendCreationCode(address);
      // The explanation sits in the code card itself, next to the boxes (owner's review, 11 Dec 2026).
      setWait(result.retryAfter); setCode(''); setCodeOk(false); setCodeError(''); setCodeFocus(fromBar); setSaveMode('code');
    } catch (problem) {
      setSaveMode('email');
      say([problem instanceof Error ? problem.message : 'ما قدرنا نرسل الرمز، جرّب مرة ثانية.']);
    } finally { setSending(false); }
  };
  const emailSubmit = (raw: string) => {
    const value = raw.trim().toLowerCase().replace(/\s+/g, '');
    if (!value) return;
    setMessages(items => [...items, { from: 'me', text: value }]); setText('');
    if (isValidEmailAddress(value) && !mendEmail(value)) { void sendCode(value); return; }
    const fix = mendEmail(value);
    if (fix) { input.current?.blur(); setFixedEmail(fix); setSaveMode('fix'); return; }
    say([value.includes('@') ? 'البريد ناقص شيء، تأكد منه وأرسله مرة ثانية.\nمثال: name@gmail.com' : 'البريد ناقص علامة @\nمثال: name@gmail.com']);
  };
  const saveNow = async (typed: string) => {
    if (sending || (!verified.current && typed.length !== 4)) return;
    setSending(true); setCodeError('');
    let result: Awaited<ReturnType<typeof verifyCreationCode>> | undefined;
    try {
      if (!verified.current) {
        result = await verifyCreationCode(email, typed, undefined, shop ? undefined : activation ?? undefined, shop || undefined);
        if (result.existingAccount) { setSaveMode('existing'); say([result.paid ? 'عندك بطاقة مدفوعة ✓\nوبريدك عليه حساب من قبل. سجّل دخولك وانشر صفحتك بدون دفع.' : shop ? 'بريدك عليه حساب من قبل 👋\nسجّل دخولك وكمّل من صفحتك.' : activation ? 'بريدك عليه حساب من قبل 👋\nسجّل دخولك واكتب رمزك في خانة الكود وقت النشر، أو استخدم بريد ثاني.' : 'بريدك مرتبط بحساب موجود 👋\nسجّل الدخول وتصميمك محفوظ على هذا الجهاز.']); return; }
        if (shop && !result.paid) { setCode(''); setSaveMode('nothing'); say(['ما لقينا بطاقة مدفوعة على هذا البريد.\nيمكن اشتريت ببريد ثاني؟']); return; }
        verified.current = result;
        setCodeOk(true);
        await new Promise(resolve => window.setTimeout(resolve, 450));
      }
      storeCreationSession(verified.current!);
      if (shop) { keepShopBuyer(); forgetShopLink(); }
      if (activation) { openOwned(verified.current!.pageData as SavedChatPage | null, result?.name); return; }
      // Bought in the shop, then started here as anyone would: nothing left to pay.
      if (result?.paid) { keepShopBuyer(); setActivation(SHOP); setOwned(true); }
      setSaveMode('saving');
      await createGuestPageSource().saveDraft!(mergeWithDefaults(pageToSave()));
      setSlug(cleanLinkName(readableArabicSlug(name)) || linkFromEmail(email));
      setSaveMode('link');
      show(result?.paid ? 'عندك بطاقة مدفوعة ✓ وصفحتك محفوظة.' : 'تم! صفحتك محفوظة ✓'); show('اختر رابط صفحتك 🔗\nتشاركه مع مجتمعك، ويلقونك فيه بمحركات البحث.');
    } catch (problem) {
      const message = problem instanceof Error ? problem.message : 'ما قدرنا نحفظ صفحتك، جرّب مرة ثانية.';
      if (activation && codeProblem(problem, message)) return;
      if (verified.current) { setSaveMode('code'); show(message); } else { setCodeError(message); setCode(''); }
    } finally { setSending(false); }
  };
  // Code refused before anything was built.
  const codeProblem = (problem: unknown, message: string) => {
    const reason = (problem as { code?: string })?.code;
    if (reason === 'activation_bound') {
      verified.current = null; clearCreationSession(); setCode(''); setCodeOk(false); setSaveMode('email'); say([message]);
      return true;
    }
    if (reason !== 'activation_used' && reason !== 'activation_invalid') return false;
    forgetActivationCode(); setActivateError(reason === 'activation_used' ? message : 'رمزك ما عاد يعمل.'); setSaveMode('refused');
    return true;
  };
  const askBuyerEmail = () => {
    setSaveMode('email');
    say([shop ? 'حياك الله 👋\nاكتب البريد اللي اشتريت فيه، ونكمل صفحتك.' : codeStartedBefore() ? 'حياك من جديد 👋\nاكتب البريد اللي بدأت فيه، ونكمل من حيث وقفت.' : 'رمزك مقبول ✓ واشتراكك سنة مدفوع.\nاكتب بريدك، نربط رمزك فيه ونحفظ شغلك 💾']);
  };
  // From the shop: the order's link opens the page; this device's own session does too.
  const startFromShop = async () => {
    const order = shopLink(), session = creationSession();
    if (!order && !session) { askBuyerEmail(); return; }
    setBotTyping(true);
    try {
      let page: SavedChatPage | null, buyer: string | undefined;
      if (order) {
        const result = await openShopOrder(order.id, order.key);
        if (result.existingAccount) {
          forgetActivationCode(); setEmail(result.email); setSaveMode('existing');
          say([result.used ? 'صفحتك جاهزة من هذا الطلب ✓\nسجّل دخولك وعدّلها متى ما تبي.' : 'عندك بطاقة مدفوعة ✓\nوبريدك عليه حساب من قبل. سجّل دخولك وانشر صفحتك بدون دفع.']); return;
        }
        verified.current = result; page = result.pageData as SavedChatPage | null; buyer = result.name;
      } else {
        const result = await resumeShopOrder(session!);
        verified.current = { ...session!, revision: result.revision }; page = result.pageData as SavedChatPage | null; buyer = result.name;
      }
      storeCreationSession(verified.current!); setEmail(verified.current!.email); keepShopBuyer(); forgetShopLink();
      openOwned(page, buyer);
    } catch (problem) {
      setBotTyping(false);
      const reason = (problem as { code?: string })?.code, message = problem instanceof Error ? problem.message : '';
      if (reason === 'creation_completed') { setEmail(session?.email ?? ''); setSaveMode('existing'); say(['حسابك جاهز وباقي النشر ✓\nسجّل دخولك وانشر صفحتك بدون دفع.']); return; }
      if (reason === 'order_stopped' || reason === 'order_unpaid' || reason === 'order_preparing') { setActivateError(message); setSaveMode('refused'); return; }
      forgetShopLink(); askBuyerEmail();
    }
  };
  // Back on the same device: the kept session opens the page with no new email code.
  const startWithCode = async (shopCode: string) => {
    if (shopCode === SHOP) { await startFromShop(); return; }
    const session = creationSession();
    if (!session) { askBuyerEmail(); return; }
    setBotTyping(true);
    try {
      const result = await bindCreationCode(session, shopCode);
      verified.current = { ...session, revision: result.revision };
      storeCreationSession(verified.current); setEmail(session.email);
      openOwned(result.pageData as SavedChatPage | null);
    } catch (problem) {
      setBotTyping(false);
      if ((problem as { code?: string })?.code === 'creation_completed') { setEmail(session.email); setSaveMode('existing'); say(['حسابك جاهز وباقي التفعيل ✓\nسجّل دخولك واكتب رمزك في خانة الكود وقت النشر.']); return; }
      if (codeProblem(problem, problem instanceof Error ? problem.message : '')) return;
      askBuyerEmail();
    }
  };
  // The email is proved and the code is theirs: a new chat, or the one they left.
  const openOwned = (page: SavedChatPage | null, buyer = '') => {
    const kept = page?.chat;
    if (page) {
      if (page.profileImage && page.profileImage !== '/template-samples/mark.svg') updatePageData({ profileImage: page.profileImage, profileStyle: page.profileStyle });
      setName(kept ? kept.name : page.name === 'صفحتي' ? '' : page.name); setBio(page.bio ?? ''); setAdded(page.links ?? []);
    }
    const known = (kept?.name || (page && page.name !== 'صفحتي' ? page.name : '') || buyer).trim();
    if (shop && known) setName(known);
    setOwned(true); setText('');
    if (!kept?.kind) {
      setSaveMode(null); setBioMode('ask'); setStep(0);
      say([`${page ? `حياك من جديد 👋${shop ? ' عندك بطاقة مدفوعة ✓' : ''}` : shop ? 'شكرًا لك، دفعتك وصلت ✓ خلنا نصمّم صفحتك.' : 'تم ✓ رمزك صار مرتبط ببريدك.'}\n${STEPS[0].ask}`]);
      return;
    }
    setKind(kept.kind); setThemeId(kept.themeId); setQueued(kept.queued ?? []); acctRaw.current = kept.raw ?? {}; setSlug(kept.slug ?? '');
    const back = shop ? 'حياك من جديد 👋 عندك بطاقة مدفوعة، ونكمل من حيث وقفت.\n' : 'حياك من جديد 👋 شغلك محفوظ.\n';
    if (kept.stage === 'link') { setStep(STEPS.length); setBioMode('done'); setSaveMode('link'); say([`${back}اختر رابط صفحتك 🔗`]); return; }
    const at = Math.min(Math.max(kept.step, 0), STEPS.length - 1);
    setSaveMode(null); setStep(at);
    if (kept.stage === 'look') { setBioMode('done'); setTheming(true); say([`${back}اختر شكل صفحتك 🎨`]); return; }
    if (shop && STEPS[at].field === 'name') setText(known);
    setBioMode('ask'); say([`${back}${askOf(at, kept.kind)}`]);
  };
  // The link step: format first (instant), then availability from the server.
  // The link is only chosen here; it goes live after the plan is picked.
  const [slug, setSlug] = useState('');
  const [slugState, setSlugState] = useState<{ name: string; status: 'checking' | 'available' | 'unavailable' | 'error'; reason?: string; kind?: string }>({ name: '', status: 'checking' });
  const [slugOptions, setSlugOptions] = useState<string[]>([]);
  const slugFormatOk = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug) && slug.length >= 3;
  useEffect(() => {
    if (saveMode !== 'link' || !slugFormatOk) return;
    let live = true; const controller = new AbortController();
    setSlugState({ name: slug, status: 'checking' }); setSlugOptions([]);
    const timer = setTimeout(() => { checkUsername(slug, controller.signal).then(result => {
      if (!live) return;
      setSlugState({ name: slug, status: result.available ? 'available' : 'unavailable', reason: result.reason || undefined, kind: result.status });
      if (!result.available) findAvailableLinks(linkCandidates(slug, email, result.status), candidate => checkUsername(candidate, controller.signal)).then(options => { if (live) setSlugOptions(options.slice(0, 3)); }).catch(() => {});
    }).catch(() => { if (live) setSlugState({ name: slug, status: 'error', reason: 'تعذر التحقق، جرّب مرة ثانية.' }); }); }, 400);
    return () => { live = false; clearTimeout(timer); controller.abort(); };
  }, [slug, saveMode, slugFormatOk]);
  const [opening, setOpening] = useState<'no' | 'go' | 'in'>('no');
  const slugReady = slugFormatOk && slugState.name === slug && slugState.status === 'available';
  const chooseSlug = async () => {
    if (!slugReady || opening !== 'no') return;
    try { await createGuestPageSource().saveDraft!(mergeWithDefaults({ ...pageToSave(), username: slug })); } catch { /* The account step asks for the link again if this copy is lost. */ }
    (document.activeElement as HTMLElement | null)?.blur();
    setMessages(items => [...items, { from: 'me', text: `${slug}.onwan.link` }]);
    // «Go»: the address bar loads, then the page opens in the frame.
    setOpening('go');
    await new Promise(resolve => window.setTimeout(resolve, 1100));
    setOpening('in'); window.setTimeout(() => setOpening('no'), 700);
    show(activation ? 'اخترت رابطك ✓' : 'اخترت رابطك ✓\nيتفعّل بعد ما تختار باقتك.');
    if (pendingTyping) { setSaveMode('accounts'); openAccounts(); return; }
    setSaveMode('terms'); show(activation ? 'آخر خطوة ✍️\nوافق على الشروط وسياسة الخصوصية، وتنطلق صفحتك.' : 'آخر شيء قبل الباقة ✍️\nوافق على الشروط وسياسة الخصوصية.');
  };
  // Plan step (prices decided 25 Oct 2026). Paying needs an account, so the
  // choice is kept and the account screen comes next, then payment with it picked.
  // Offer (free 30 days or subscribe) → plans → checkout summary. The trial
  // is available separately from the 12-month annual subscription.
  const [planPick, setPlanPick] = useState<'annual' | 'monthly'>('annual');
  const [planView, setPlanView] = useState<'offer' | 'pick' | 'pay'>('offer');
  const pricing = useSubscriptionPrices(saveMode === 'plan');
  const selectedPrice = pricing.quote?.checkoutPrices[planPick] ?? null;
  const planPrice = priceLabel(selectedPrice);
  const annualPrice = pricing.quote?.checkoutPrices.annual ?? null;
  const [finale, setFinale] = useState(false);
  // Free trial (owner, 11 Dec 2026): the finale is where the page goes live.
  // The server starts the 30-day trial and publishes while the scene plays.
  const [trialError, setTrialError] = useState('');
  const startTrial = async () => {
    setTrialError('');
    setMessages(items => [...items, { from: 'me', text: 'أطلق صفحتي مجانًا' }]);
    (document.activeElement as HTMLElement | null)?.blur();
    const started = Date.now();
    window.setTimeout(() => setFinale(true), 350);
    try {
      await accountCall('trial.start');
      window.setTimeout(() => { window.location.href = '/builder?welcome=1'; }, Math.max(0, 3400 - (Date.now() - started)));
    } catch (problem) {
      setFinale(false);
      setTrialError(problem instanceof Error ? problem.message : 'ما قدرنا نطلق صفحتك، جرّب مرة ثانية.');
    }
  };
  // The shop code takes the place of the plan step. The server checks it again
  // and publishes; a refused code says why, then offers help or the plans.
  const [activating, setActivating] = useState(false);
  const [activateError, setActivateError] = useState('');
  const [codeRefused, setCodeRefused] = useState(false);
  const activateWithCode = async (shopCode: string) => {
    setActivating(true); setActivateError('');
    const began = Date.now();
    try {
      await accountCall('checkout.redeem', shopCode === SHOP ? { shop: true } : { code: shopCode });
      forgetActivationCode();
      (document.activeElement as HTMLElement | null)?.blur();
      setFinale(true);
      window.setTimeout(() => { window.location.href = '/builder?welcome=1'; }, Math.max(2600, 3400 - (Date.now() - began)));
    } catch (problem) {
      setActivating(false);
      const message = problem instanceof Error ? problem.message : 'ما قدرنا نفعّل صفحتك، جرّب مرة ثانية.';
      if (problem instanceof ApiError && (['activation_used', 'activation_invalid', 'activation_bound', 'order_none'].includes(problem.code ?? ''))) {
        forgetActivationCode(); setCodeRefused(true);
        setActivateError(problem.code === 'activation_invalid' ? 'رمزك ما عاد يعمل.' : message);
        return;
      }
      setActivateError(message);
    }
  };
  // Real payment in the chat (owner, 11 Dec 2026): the Geidea drop-in (Apple Pay
  // and card) opens inside the pay card. On success the finale plays, then the
  // payment result page confirms with the server and publishes. The gateway
  // takes the annual plan only.
  const [paying, setPaying] = useState(false);
  const [payBox, setPayBox] = useState(false);
  const [payError, setPayError] = useState('');
  const payNow = async () => {
    if (paying) return;
    // Never charge the annual price for a monthly choice.
    setPaying(true); setPayError('');
    try {
      const quote = pricing.quote;
      const method = quote?.checkout.methods[0]?.id;
      if (!quote?.checkout.paymentConfigured || !method || selectedPrice === null) throw new Error('الدفع الإلكتروني غير متاح الحين. حسابك وتصميمك محفوظين.');
      const result = await accountCall<{ sessionId?: string; orderId?: string; scriptUrl?: string; checkoutUrl?: string }>('checkout.start', { plan: planPick, method, expectedTotal: selectedPrice });
      if (result.checkoutUrl) { const target = new URL(result.checkoutUrl); if (target.protocol !== 'https:') throw new Error('تعذر فتح رابط دفع آمن.'); window.location.assign(target.href); return; }
      if (!result.sessionId || !result.orderId || !result.scriptUrl) throw new Error('تعذر بدء الدفع. لم يُخصم أي مبلغ.');
      flushSync(() => setPayBox(true));
      for (let i = 0; i < 50 && !document.getElementById('geidea-checkout'); i++) await new Promise(resolve => setTimeout(resolve, 20));
      if (!document.getElementById('geidea-checkout')) throw new Error('تعذر عرض نموذج الدفع. حاول مرة ثانية.');
      await startGeideaPopup(result.scriptUrl, result.sessionId, result.orderId, path => {
        setMessages(items => [...items, { from: 'me', text: 'تم الدفع ✓' }]);
        (document.activeElement as HTMLElement | null)?.blur();
        window.setTimeout(() => setFinale(true), 350);
        window.setTimeout(() => { window.location.href = `${path}&from=chat`; }, 3400);
      }, message => { setPayBox(false); setPayError(message); }, 'geidea-checkout');
    } catch (problem) { if (problem instanceof ApiError && problem.code === 'price_changed') pricing.refresh(); setPayBox(false); setPayError(problem instanceof Error ? problem.message : 'تعذر بدء الدفع.'); }
    finally { setPaying(false); }
  };
  // Terms in the chat (owner, 11 Dec 2026): tick here, or open «اقرأ» as a
  // sheet with the tick on top. The tick creates the account with no phone or
  // password; both are set on the first sign-in after an email code.
  const [termsSheet, setTermsSheet] = useState(false);
  const [termsBusy, setTermsBusy] = useState(false);
  const [termsError, setTermsError] = useState('');
  const acceptTerms = async () => {
    if (termsBusy) return;
    const session = verified.current;
    if (!session) { setTermsError('أعد التحقق من بريدك.'); return; }
    setTermsSheet(false); setTermsBusy(true); setTermsError('');
    try {
      // The buyer's page was kept step by step; the account takes exactly what is on the screen.
      if (activation) await createGuestPageSource().saveDraft!({ ...chatPage(), username: slug });
      const result = await signup({ username: slug, email: session.email, passwordless: true, organizationName: (name || 'صفحتي').trim(), creationToken: session.token, termsAccepted: true });
      setSessionToken(result.token);
      clearCreationSession();
      setMessages(items => [...items, { from: 'me', text: 'أوافق على الشروط ✓' }]);
      if (activation) { setSaveMode('activate'); void activateWithCode(activation); return; }
      setSaveMode('plan');
      show('حسابك جاهز ✓'); show('الخطوة الأخيرة: اختر باقتك 💳');
    } catch (problem) {
      const message = problem instanceof Error ? problem.message : 'ما قدرنا ننشئ حسابك، جرّب مرة ثانية.';
      if (problem instanceof ApiError && problem.code?.startsWith('username_')) { setSaveMode('link'); setSlugState({ name: slug, status: 'unavailable', reason: message }); show(message); return; }
      setTermsError(message);
    } finally { setTermsBusy(false); }
  };
  const helpLink = `https://wa.me/${CODE_WHATSAPP}?text=${encodeURIComponent(shop ? 'مرحبًا، اشتريت من متجر عنوان وأبي أكمل صفحتي.' : 'مرحبًا، رمز اشتراكي من سلة ما تفعّل.')}`;
  const openPlans = () => { setMessages(items => [...items, { from: 'me', text: 'اختر اشتراكك' }]); setPlanView('pick'); say(['اختر اللي يناسبك 👇']); };
  const choosePlan = () => { setMessages(items => [...items, { from: 'me', text: planPick === 'annual' ? 'الاشتراك السنوي' : 'الاشتراك الشهري' }]); setPlanView('pay'); say(['تمام! راجع طلبك 🧾']); };
  const changeEmail = () => {
    verified.current = null; clearCreationSession(); setCode(''); setCodeOk(false); setCodeError('');
    setMessages(items => [...items, { from: 'me', text: 'تغيير البريد' }]);
    setText(''); setSaveMode('email');
    say(['وش بريدك؟']);
  };

  // The bar shows only when typing is needed. Note 72: like the name step, no step
  // opens the keyboard by itself; it opens when the field is tapped.
  const urlBar = current.links && (linkMode === 'url' || linkMode === 'title');
  const emailBar = saveMode === 'email';
  const showInput = !botTyping && (urlBar || emailBar || (current.field === 'bio' ? bioMode === 'ask' || bioMode === 'idea' : Boolean(current.field) || typing));
  const openOther = () => { setTyping(true); };
  // Keyboard as part of the screen (Apple HIG, Virtual keyboards; owner, 22 Dec 2026):
  // while the bot answers, a focused bar stays where it is so the keyboard does
  // not drop and rise again between two typed questions. Once the next step has
  // nothing to type, the keyboard goes down in one move.
  const typingInBar = typeof document !== 'undefined' && Boolean(document.activeElement?.closest('.creation-chat__input'));
  const barOpen = showInput || (botTyping && (barFocus || typingInBar));
  useEffect(() => {
    if (!barOpen && !botTyping && document.activeElement?.closest('.creation-chat__input')) (document.activeElement as HTMLElement).blur();
  }, [barOpen, botTyping]);

  // While typing the name or bio, the phone shows it live.
  // While the name question waits, the name spot types a hint and erases it
  // again, with a caret, so it is clear where the answer will appear. It stops
  // as soon as the owner starts typing.
  const hintOn = current.field === 'name' && !text && !botTyping;
  // The bio gets the same «هنا» tag, under the name where it will show.
  // Note 71: the photo step points at the circle too, and the circle glows.
  const photoHintOn = Boolean(current.photo) && !photo && !botTyping && !cropping;
  // Note 109: the ring is measured on the preview's photo, so it fits any size.
  const glow = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!photoHintOn) return;
    const place = () => {
      const ring = glow.current, frame = root.current?.querySelector<HTMLIFrameElement>('.creation-chat__phone iframe');
      const stage = ring?.parentElement, doc = frame?.contentDocument;
      const pic = doc?.querySelector<HTMLElement>('.rounded-full.overflow-hidden');
      if (!ring || !frame || !stage || !doc || !pic) return;
      const box = frame.getBoundingClientRect(), base = stage.getBoundingClientRect(), scale = box.width / doc.documentElement.clientWidth;
      const at = pic.getBoundingClientRect(), size = at.width * scale + 8;
      Object.assign(ring.style, { width: `${size}px`, height: `${size}px`, marginLeft: '0', left: `${box.left - base.left + (at.left + at.width / 2) * scale - size / 2}px`, top: `${box.top - base.top + (at.top + at.height / 2) * scale - size / 2}px` });
    };
    place();
    const timer = window.setInterval(place, 400);
    return () => window.clearInterval(timer);
  }, [photoHintOn]);
  const bioHintOn = current.field === 'bio' && (bioMode === 'pick' || bioMode === 'ask') && !text && !botTyping;
  const hint = useTypewriter(hintOn ? (kind === 'business' ? 'اسم نشاطك هنا' : 'اسمك يظهر هنا') : bioHintOn ? 'نبذتك تظهر هنا' : '', 3);
  const liveName = current.field === 'name' && text ? text : hintOn ? hint : name;
  const liveBio = current.field === 'bio' && bioMode !== 'done' ? (text || draft || bio || (bioHintOn ? hint : '')) : bio;
  const sample = creationSample('personal');
  // Picked accounts show on the page before their handles are typed, so the look is chosen with them.
  const queuedLinks = [...queued.map(id => ({ id: `queued-${id}`, title: platformLabel(id), url: 'https://example.com', platform: id }) as Link)];
  const pageToSave = (links: Link[] = added, bioText = bio) => templatePreviewData({ ...sample, profileImage: photo || '', profileStyle: photo ? pageData.profileStyle : sample.profileStyle, name: name || 'صفحتي', bio: bioText, links }, activeTheme);
  const previewBase = mergeWithDefaults(templatePreviewData({ ...sample, profileImage: photo || '', profileStyle: photo ? pageData.profileStyle : sample.profileStyle, name: liveName || 'اسمك', bio: liveBio, links: theming && !added.length && !queuedLinks.length ? sample.links.map(link => ({ ...link, url: link.url || 'https://example.com' })) : [...added, ...queuedLinks] }, previewTheme));
  // Owner (17 Dec 2026): the empty photo placeholder is small, so it does not dominate the preview.
  // Note 134 (owner, 22 Dec 2026): until a look is picked the chat shows a plain
  // white page with a round photo; the large-photo layout waits for a chosen look.
  const plainBase = !themeId && !showcasing ? { ...previewBase, profileStyle: { ...previewBase.profileStyle, type: 'circle' as const } } : previewBase;
  const preview = photo ? plainBase : { ...plainBase, profileStyle: { ...plainBase.profileStyle, previewSize: 'small' as const } };
  // The buyer's work is kept after every step, with the place the chat stopped at.
  const chatPage = () => ({ ...mergeWithDefaults(pageToSave()), chat: { v: 1, stage: saveMode ? 'link' : theming ? 'look' : 'steps', step: Math.min(step, STEPS.length - 1), kind, name, themeId, queued, raw: acctRaw.current, slug } }) as SavedChatPage;
  const keeping = owned && !termsBusy && (!saveMode || saveMode === 'link' || saveMode === 'accounts' || saveMode === 'terms');
  const movedAway = useRef(false);
  useEffect(() => {
    if (!keeping) return;
    const timer = window.setTimeout(() => {
      // A failed save is tried again with the next step, and once more before the account is made.
      createGuestPageSource().saveDraft!(chatPage()).catch(problem => {
        if (problem?.code !== 'creation_conflict' || movedAway.current) return;
        movedAway.current = true; show('صفحتك انفتحت من جهاز ثاني. حدّث هذي الصفحة عشان تكمل من آخر نسخة.');
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [keeping, step, theming, saveMode, kind, name, bio, photo, pageData.profileStyle, added, queued, themeId, slug]);
  const showcasePage = (index: number) => {
    const persona = PERSONAS[index % PERSONAS.length];
    const look = looks.find(item => item.id.endsWith(`-${SHOWCASE[index % SHOWCASE.length]}`)) ?? activeTheme;
    const base = mergeWithDefaults(templatePreviewData({ ...sample, profileImage: persona.image, name: persona.name, bio: persona.bio, links: [] }, look));
    return { ...base, profileStyle: { ...base.profileStyle, ...persona.style } };
  };

  const nameHold = (current.field === 'name' || (current.field === 'bio' && (bioMode === 'ask' || bioMode === 'idea')) || (saveMode === 'email' && !sending) || saveMode === 'code' || saveMode === 'link') && !botTyping && !wide;
  useEffect(() => { reserve.current = nameHold; refit.current(); }, [nameHold, wide]);

  // ── Wide layout ──
  const stage = theming ? 5 : saveMode ? 6 : Math.min(step, STEPS.length - 1);
  // A shop buyer gives the email first and picks the link last, so theirs is one step longer.
  const total = onGift ? 6 : activation && !shop ? 8 : 7;
  const at = shop ? (saveMode && !owned ? 1 : Math.min(stage + 1, total)) : activation ? (saveMode && !owned ? 1 : stage + 2) : Math.min(stage + 1, total);
  const canGoBack = wide && !botTyping && !sending && (theming || (!saveMode && step > 0 && !done) || (saveMode === 'email' && !activation));
  // One question back, with what was answered still in place.
  const stepBack = () => {
    const to = stage - 1;
    setMessages(items => [...items, { from: 'me', text: 'رجوع' }]);
    setLinkMode('menu'); setSaveMode(null); setTheming(to === 5);
    if (to === 5) { setStep(4); setText(''); show('اختر شكل صفحتك 🎨\nاضغط على أي شكل وشوفه على صفحتك.'); return; }
    setBioMode('ask'); setText(to === 4 ? bio : to === 3 ? name : ''); setStep(to);
    show(askOf(to));
  };
  const linkCount = added.length + queued.length;
  const linkNames = [...added.map(link => link.title), ...queued.map(platformLabel)];
  const chips = stage === 6 ? [] : [
    stage > 0 && kind && STEPS[0].cards?.find(card => card.id === kind)?.label,
    stage > 1 && photo && 'الصورة ✓',
    stage > 2 && linkCount > 0 && (linkCount < 3 ? linkNames.join('، ') : `${linkNames[0]} و${linkCount - 1} غيره`),
    stage > 3 && name, stage > 4 && bio && 'النبذة ✓',
  ].filter(Boolean) as string[];
  const head = wide ? (() => {
    if (saveMode === 'email' && sending) return { status: '', title: 'نرسل لك الرمز…', notes: [email] };
    if (saveMode === 'code') return { status: '', title: codeOk ? 'تم التحقق ✓' : 'اكتب رمز التحقق', notes: [`أرسلناه إلى \u2068${email}\u2069`] };
    if (saveMode === 'saving') return { status: '', title: 'تم التحقق ✓', notes: ['نحفظ صفحتك…'] };
    if (saveMode === 'fix') return { status: '', title: 'تقصد هذا البريد؟', notes: [] };
    if (saveMode === 'refused') return { status: '', title: shop ? 'طلبك يحتاج مراجعة' : 'رمزك ما يعمل', notes: [] };
    if (saveMode === 'activate') return { status: '', title: activating ? 'نفعّل صفحتك…' : 'باقي التفعيل', notes: [] };
    const words = chatHead(messages);
    if (stage === 0 && !kind) words.notes = [...words.notes, 'خطوات بسيطة، وتشوف صفحتك تنبني قدامك.'];
    if (!saveMode && !theming && current.field === 'name') words.notes = [...words.notes, kind === 'personal' ? 'يظهر في أعلى صفحتك، وتقدر تغيّره بعدين.' : 'يظهر اسم نشاطك في أعلى صفحتك، وتقدر تغيّره بعدين.'];
    if (!saveMode && !theming && current.field === 'bio') words.notes = [...words.notes, 'اختيارية، وتظهر تحت اسمك.'];
    if (saveMode === 'email') words.notes = [...words.notes, 'نرسل لك عليه رمز تحقق، ولا يظهر في صفحتك.'];
    return words;
  })() : null;
  // With a mouse, the question's field is ready to type in; a tablet waits for the tap.
  useEffect(() => {
    if (!wide || !fine) return;
    if (showInput && !sending) input.current?.focus({ preventScroll: true });
    else if (saveMode === 'link') root.current?.querySelector<HTMLInputElement>('.creation-chat__slug-box input')?.focus({ preventScroll: true });
  }, [wide, fine, showInput, sending, step, saveMode, bioMode, linkMode]);
  // A window over the card: focus goes in, stays in, and returns to the button that opened it.
  const windowOpen = Boolean(acct || sheet || termsSheet);
  useEffect(() => {
    if (!wide || !windowOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const behind = [...(root.current?.querySelectorAll<HTMLElement>('.creation-chat__sheet, .creation-chat__top') ?? [])];
    behind.forEach(element => { element.inert = true; });
    const dialog = root.current?.querySelector<HTMLElement>('.creation-chat__csheet, .creation-chat__legal');
    // On a tablet the window itself takes focus, so the keyboard waits for a tap.
    if (dialog) dialog.tabIndex = -1;
    (fine && dialog?.querySelector<HTMLElement>('input[dir]') || dialog)?.focus({ preventScroll: true });
    return () => { behind.forEach(element => { element.inert = false; }); opener?.focus?.({ preventScroll: true }); };
  }, [wide, windowOpen]);
  useEffect(() => { if (wide && fine && cdraft && !cdraft.id) root.current?.querySelector<HTMLElement>('.creation-chat__csheet input:not([type=file])')?.focus({ preventScroll: true }); }, [Boolean(cdraft)]);
  useEffect(() => {
    if (!wide || !windowOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || photoCrop) return;
      if (askDelete) setAskDelete(false); else if (acct) closeAcct(); else if (sheet) closeSheet(); else setTermsSheet(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  });
  return <div ref={root} className={wide ? `creation-chat is-wide${keyboard ? ' is-kbd' : ''}${finale ? ' is-finale' : ''}` : `creation-chat${nameHold ? ' is-hold is-keyboard is-bio' : ''}${barFocus ? ' is-top' : ''}${peek ? ' is-peek' : ''}${finale ? ' is-finale' : ''}${theming ? ' is-themes' : ''}${barFocus || keyboard || focused ? ` is-keyboard${barFocus || current.field || saveMode === 'email' || saveMode === 'code' || saveMode === 'link' ? ' is-bio' : ''}${tall ? ' is-tall' : ''}` : ''}`} dir="rtl">
    {wide && <header className="creation-chat__top">
      <span className="creation-chat__logo"><OnwanMark /><b>عنوان</b></span>
      <span className="creation-chat__steps" role="img" aria-label={`الخطوة ${at} من ${total}`}>{Array.from({ length: total }, (_, index) => <i key={index} className={index < at ? 'is-on' : ''} />)}<span>{at} من {total}</span></span>
      {!onGift && !activation && !saveMode && current.cards && !botTyping ? <a href="/login">عندك حساب؟ <b>سجّل دخولك</b></a> : <span />}
    </header>}
    <section className="creation-chat__stage" aria-label="معاينة صفحتك" onClick={() => { if (!peek && !photoHintOn && !showcasing) lowerChat(); }}>
      <div className={`creation-chat__phone${saveMode === 'link' ? ' is-browser' : ''}${opening === 'in' ? ' is-opening' : ''}`}>
        {saveMode === 'link' && <div className="creation-chat__browser" dir="ltr" aria-hidden="true">
          <span className="creation-chat__browser-label">Suggestions</span>
          <span className="creation-chat__browser-row"><Search size={14} /><span>{slug || 'yourname'}.onwan.link</span></span>
          <span className="creation-chat__browser-bar"><span className={`creation-chat__browser-field${opening === 'go' ? ' is-going' : ''}`}><span>{slug || 'yourname'}.onwan.link</span><i className="creation-chat__browser-caret" /><b>✕</b></span><span className="creation-chat__browser-close">✕</span></span>
        </div>}
        {saveMode !== 'link' && (showcasing
          ? <div className="creation-chat__reel"><div className={`creation-chat__track${showcaseJump ? ' is-jump' : ''}`} style={{ transform: `translateX(calc(${showcase} * (100% + 16px)))` }} onTransitionEnd={showcaseEnd}>
            {[...SHOWCASE, SHOWCASE[0]].map((id, index) => <div key={`${id}-${index}`} className="creation-chat__slide" aria-hidden={index !== showcase}><PhonePreview data={showcasePage(index)} interactive={false} /></div>)}
          </div></div>
          : <PhonePreview data={preview} interactive={false} />)}
      </div>
      {(hintOn || bioHintOn || photoHintOn) && <span className={`creation-chat__pointer${bioHintOn ? ' is-bio' : ''}${photoHintOn ? ' is-photo' : ''}`} aria-hidden="true">هنا</span>}
      {photoHintOn && <span ref={glow} className="creation-chat__photo-glow" aria-hidden="true" />}
      {wide && <small className="creation-chat__caption">{showcasing ? 'أمثلة من صفحات عنوان' : 'صفحتك تتغيّر وأنت تكتب'}</small>}
    </section>
    <input id={uploadId} type="file" accept="image/*" hidden onChange={event => { void pickPhoto(event.target.files?.[0]); event.target.value = ''; }} />
    {cropping && photo && <ProfileImageSheet uploadId={uploadId} startAtCrop minZoom={0.3}
      onClose={() => { setCropping(false); answer('صورتي', photo); }}
      onRemoveInCrop={() => { setCropping(false); updatePageData({ profileImage: '' }); }}
      onRemove={() => updatePageData({ profileImage: '' })} />}
    {/* Full screens (owner, 22 Dec 2026, Apple style): the handles and the payment
        each take the whole screen, like an iOS sheet in its large size. */}
    {accountsSheet && <section className="creation-chat__cover" role="dialog" aria-modal="true" aria-labelledby="creation-accounts-title">
      {/* Apple sheet bar (HIG Sheets): ✕ leaves without adding, ✓ saves. */}
      <div className="creation-chat__cover-bar">
        <button type="button" aria-label="تخطي بدون إضافة" onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); void afterAccounts([]); }}>✕</button>
        <b>حساباتك وروابطك</b>
        <button type="submit" form="creation-accounts-form" className="is-done" aria-label="حفظ"><Check size={20} strokeWidth={3} aria-hidden="true" /></button>
      </div>
      <header className="creation-chat__cover-head"><h2 id="creation-accounts-title">حساباتك وروابطك</h2><p>اكتبها مرة وحدة، وتطلع في صفحتك.</p></header>
      <form id="creation-accounts-form" className="creation-chat__bio-card creation-chat__accounts" onSubmit={event => { event.preventDefault(); saveAccounts(); }}>
          <h4>أدخل حساباتك.</h4>
          {picked.map((id, index) => { const p = CHAT_PLATFORMS.find(item => item.id === id)!; return <label key={id} className={wrong.includes(id) ? 'is-wrong' : ''}>
            <span className="creation-chat__account-name"><SocialIcon platform={id} size={20} />{p.label}</span>
            <span className="creation-chat__account-field">
              {p.field === 'handle' && <i aria-hidden="true">@</i>}
              <input ref={el => { fields.current[id] = el; }} dir="ltr" value={values[id] ?? ''} placeholder={p.placeholder}
                inputMode={p.field === 'tel' ? 'tel' : p.field === 'email' ? 'email' : p.field === 'url' ? 'url' : 'text'} autoCapitalize="off" autoCorrect="off" spellCheck={false}
                enterKeyHint={index < picked.length - 1 ? 'next' : 'done'}
                onFocus={settle}
                onChange={event => { setValues(v => ({ ...v, [id]: event.target.value })); setWrong(list => list.filter(item => item !== id)); }}
                onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); nextField(id); } }} />
            </span>
            {wrong.includes(id) && <small>{p.id === 'whatsapp' ? 'اكتب رقم جوال صحيح يبدأ بـ 05.' : p.id === 'phone' ? 'اكتب رقم صحيح.' : p.id === 'email' ? 'اكتب بريد صحيح.' : p.id === 'location' ? 'الصق رابط الموقع من الخرائط.' : 'تأكد من الحساب.'}</small>}
          </label>; })}
          <button type="submit" className="creation-chat__bio-go">حفظ ومتابعة</button>
        </form>
    </section>}
    {acct && (() => { const meta = CHAT_PLATFORMS.find(item => item.id === acct)!; const guide = ACCOUNT_GUIDES[acct] ?? {}; const editing = Boolean(acctLink(acct)); return <div className="creation-chat__sheet-wrap" onClick={event => { if (event.target === event.currentTarget) closeAcct(); }}>
      <form className="creation-chat__csheet creation-chat__acct" role="dialog" aria-modal="true" aria-labelledby="creation-acct-title" onSubmit={event => { event.preventDefault(); saveAcct(); }}>
        <span className="creation-chat__sheet-grab" aria-hidden="true" />
        <header className="creation-chat__acct-head">
          <SocialIcon platform={acct} size={44} />
          <h3 id="creation-acct-title">{meta.label}</h3>
        </header>
        <label className="creation-chat__acct-label" htmlFor="creation-acct-input">{guide.field ?? 'اسم المستخدم'}</label>
        <div className="creation-chat__group">
          <label className="creation-chat__cell is-field is-acct" dir="ltr">
            {acct === 'whatsapp' ? <em dir="ltr">🇸🇦 +966</em> : meta.field === 'handle' ? <em dir="ltr">@</em> : null}
            <input id="creation-acct-input" dir="ltr" value={acctValue} placeholder={acct === 'whatsapp' ? '5x xxx xxxx' : meta.field === 'handle' ? 'username' : meta.placeholder}
              inputMode={meta.field === 'tel' ? 'tel' : meta.field === 'email' ? 'email' : meta.field === 'url' ? 'url' : 'text'} autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done"
              onChange={event => { const value = event.target.value.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0)); setAcctValue(value); setAcctError(/[\u0600-\u06ff]/.test(value) ? 'اكتبه بالحروف الإنجليزية، مثل ما يظهر في حسابك.' : ''); }} />
          </label>
        </div>
        {acctError ? <p role="alert" className="creation-chat__error">{acctError}</p> : guide.example && <p className="creation-chat__foot" dir="auto">{guide.example}</p>}
        <div className="creation-chat__acct-actions">
          <button type="submit" className="creation-chat__bio-go" disabled={!acctValue.trim()}>{editing ? 'حفظ' : 'إضافة'}</button>
          {editing
            ? <button type="button" className="is-danger" onClick={removeAcct}>حذف الحساب</button>
            : <button type="button" onClick={acctLater}>أضيفه لاحقًا</button>}
          <button type="button" onClick={closeAcct}>إلغاء</button>
        </div>
      </form>
    </div>; })()}
    {sheet && (() => { const card = CONTENT_CARDS.find(c => c.kind === sheet)!; const one = { image: 'صورة', file: 'ملف', link: 'رابط', video: 'مقطع' }[sheet]; return <div className="creation-chat__sheet-wrap" onClick={event => { if (event.target === event.currentTarget) closeSheet(); }}>
      <form className="creation-chat__csheet" role="dialog" aria-modal="true" aria-labelledby="creation-sheet-title" onSubmit={event => { event.preventDefault(); if (cdraft) saveDraft(); else closeSheet(); }}>
        <div className="creation-chat__nav">
          {cdraft
            ? <button type="button" className="is-back" onClick={sheetBack}><ChevronRight size={22} aria-hidden="true" />{card.label}</button>
            : <span />}
          <b id="creation-sheet-title">{cdraft ? (cdraft.id ? `تعديل ال${one}` : `${one} جديد${sheet === 'image' ? 'ة' : ''}`) : card.label}</b>
          {cdraft
            ? <button type="submit" className="is-main" disabled={!sheetReady}>{cdraft.id ? 'حفظ' : 'إضافة'}</button>
            : <button type="submit" className="is-main">تم</button>}
        </div>
        <div key={cdraft ? `d-${cdraft.id ?? 'new'}` : 'list'} className={`creation-chat__pane is-${pushDir}`}>
        {!cdraft && <div className="creation-chat__group">
          {itemsOf(sheet).map(item => <button key={item.id} type="button" className="creation-chat__cell" onClick={() => editItem(item)}>
            {sheet === 'image' ? <img src={item.url} alt="" /> : <i style={{ background: card.color || '#ff0000' }}>{sheet === 'file' ? <FileText size={18} color="#fff" aria-hidden="true" /> : sheet === 'video' ? <SocialIcon platform="youtube" size={18} /> : <Link2 size={18} color="#fff" aria-hidden="true" />}</i>}
            <span>{item.title}</span><ChevronLeft size={18} aria-hidden="true" />
          </button>)}
          {sheet === 'image' || sheet === 'file'
            ? <label className="creation-chat__cell is-add"><input type="file" hidden accept={sheet === 'image' ? 'image/png,image/jpeg,image/webp,image/gif' : 'application/pdf'} onChange={event => { pickContentFile(event.target.files?.[0], sheet); event.target.value = ''; }} />
                <Plus size={22} aria-hidden="true" /><span>{sheet === 'image' ? 'أضف صورة' : 'أضف ملف PDF'}</span></label>
            : <button type="button" className="creation-chat__cell is-add" onClick={startNew}><Plus size={22} aria-hidden="true" /><span>{sheet === 'video' ? 'أضف مقطع من يوتيوب' : 'أضف رابط'}</span></button>}
        </div>}
        {!cdraft && <p className="creation-chat__foot">{sheet === 'image' ? 'كل صورة تظهر زرًا في صفحتك، حتى 3 ميجابايت.' : sheet === 'file' ? 'كل ملف يظهر زرًا في صفحتك، حتى 10 ميجابايت.' : sheet === 'video' ? 'المقطع يشتغل داخل صفحتك.' : 'كل رابط يظهر زرًا في صفحتك.'}</p>}
        {cdraft && <>
          <div className="creation-chat__group">
            {(sheet === 'link' || sheet === 'video') && <label className="creation-chat__cell is-field">
              <span>الرابط</span>
              <input dir="ltr" value={cdraft.url} placeholder={sheet === 'video' ? 'youtu.be/…' : 'example.com'} inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="next"
                onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); (event.currentTarget.closest('form')?.querySelector('input[name=title]') as HTMLInputElement | null)?.focus(); } }}
                onChange={event => { const value = event.target.value; setCdraft(current => current && { ...current, url: value }); setSheetError(''); }} />
            </label>}
            {(sheet === 'link' || sheet === 'video') && !cdraft.url.trim() && canPaste && <button type="button" className="creation-chat__cell is-add" onClick={async () => { try { const text = (await navigator.clipboard.readText()).trim(); if (text) { setCdraft(current => current && { ...current, url: text }); setSheetError(''); } else setSheetError('الحافظة فاضية. انسخ الرابط أولًا.'); } catch { setSheetError('ما قدرنا نقرأ الحافظة. اضغط مطولًا على خانة الرابط واختر «لصق».'); } }}><ClipboardPaste size={20} aria-hidden="true" /><span>لصق الرابط</span></button>}
            <label className="creation-chat__cell is-field">
              <span>الاسم</span>
              <input name="title" value={cdraft.title} autoFocus={!cdraft.id && (sheet === 'image' || sheet === 'file')} placeholder={`مثال: ${sheetDefault}`} maxLength={80} enterKeyHint="done" onChange={event => { const value = event.target.value; setCdraft(current => current && { ...current, title: value }); }} />
            </label>
          </div>
          {sheet === 'video' && !cdraft.url.trim() && <ol className="creation-chat__howto">
            <li>افتح المقطع في تطبيق يوتيوب.</li>
            <li>اضغط «مشاركة» ثم «نسخ الرابط».</li>
            <li>ارجع هنا واضغط {canPaste ? '«لصق الرابط»' : 'مطولًا على خانة الرابط واختر «لصق»'}.</li>
          </ol>}
          <p className="creation-chat__foot">{(sheet === 'image' || sheet === 'video') && cdraft.look === 'media' ? 'هذا الاسم يظهر مع ' + (sheet === 'video' ? 'المقطع' : 'الصورة') + ' في صفحتك.' : 'هذا الاسم يظهر على الزر في صفحتك.'}</p>
          {/* Rule (owner, 23 Dec 2026): fields always first, previews under them, so the keyboard never hides what is being typed. */}
          {sheet === 'image' && cdraft.file && <div className="creation-chat__hero"><img src={cdraft.file.url} alt="" />
            <button type="button" onClick={() => setPhotoCrop(cdraft.original ?? cdraft.file!.url)}>تعديل</button></div>}
          {sheet === 'file' && cdraft.file && <div className="creation-chat__hero is-file"><i><FileText size={34} color="#fff" aria-hidden="true" /></i><small dir="ltr">{cdraft.file.name}</small>
            <label>تغيير الملف<input type="file" hidden accept="application/pdf" onChange={event => { pickContentFile(event.target.files?.[0], 'file'); event.target.value = ''; }} /></label></div>}
          {sheet === 'video' && draftVideoId && <div className="creation-chat__hero is-video"><img src={`https://i.ytimg.com/vi/${draftVideoId}/mqdefault.jpg`} alt="" /><SocialIcon platform="youtube" size={30} /></div>}
          {(sheet === 'image' || sheet === 'video') && <>
            <p className="creation-chat__head">الشكل في صفحتك</p>
            <div className="creation-chat__looks" role="radiogroup" aria-label="الشكل في صفحتك">
              {(['button', 'media'] as const).map(look => { const on = (cdraft.look ?? 'button') === look; const name = cdraft.title.trim() || sheetDefault; return <button key={look} type="button" role="radio" aria-checked={on} className={on ? 'is-on' : ''} onClick={() => setCdraft(current => current && { ...current, look })}>
                <span className="creation-chat__look">{look === 'button'
                  ? <i className="is-btn">{sheet === 'video' ? <SocialIcon platform="youtube" size={14} /> : <Images size={14} aria-hidden="true" />}<em>{name}</em></i>
                  : <i className="is-media">{sheet === 'video' ? (draftVideoId ? <img src={`https://i.ytimg.com/vi/${draftVideoId}/mqdefault.jpg`} alt="" /> : null) : cdraft.file ? <img src={cdraft.file.url} alt="" /> : null}{sheet === 'video' && <SocialIcon platform="youtube" size={18} />}<em>{name}</em></i>}</span>
                <b>{look === 'button' ? 'زر' : sheet === 'video' ? 'مقطع يشتغل' : 'صورة كاملة'}</b>
                {on && <Check size={14} strokeWidth={3} aria-hidden="true" />}
              </button>; })}
            </div>
          </>}
          {sheetError && <p role="alert" className="creation-chat__error">{sheetError}</p>}
          {cdraft.id && <div className="creation-chat__group"><button type="button" className="creation-chat__cell is-danger" onClick={() => { blurNow(); setAskDelete(true); }}>حذف ال{one}</button></div>}
        </>}
        {!cdraft && sheetError && <p role="alert" className="creation-chat__error">{sheetError}</p>}
        </div>
      </form>
      {askDelete && cdraft?.id && <div className="creation-chat__action" onClick={event => { if (event.target === event.currentTarget) setAskDelete(false); }}>
        <div role="alertdialog" aria-label={`حذف ال${one}`}>
          <div className="creation-chat__action-group"><p>سيُحذف «{cdraft.title || sheetDefault}» من صفحتك.</p><button type="button" className="is-danger" onClick={() => deleteItem(cdraft.id!)}>حذف ال{one}</button></div>
          <button type="button" className="is-cancel" onClick={() => setAskDelete(false)}>إلغاء</button>
        </div>
      </div>}
      {photoCrop && <PhotoCrop src={photoCrop} onDone={keepPhoto} onCancel={() => setPhotoCrop(null)} />}
    </div>; })()}
    {saveMode === 'plan' && <section className="creation-chat__cover" role="dialog" aria-modal="true" aria-labelledby="creation-plan-title">
      <header className="creation-chat__cover-head"><h2 id="creation-plan-title">باقتك</h2></header>
      {planView === 'offer' && <div className="creation-chat__plans creation-chat__offers">
          <div className="creation-chat__offer">
            <Rocket className="creation-chat__offer-icon is-blue" size={28} aria-hidden="true" />
            <h4>صفحتك جاهزة للانطلاق!</h4>
            <p>استمتع بجميع مزايا عنوان مجانًا لمدة 30 يومًا.</p>
            <small>بدون بطاقة بنكية أو التزام بالدفع.</small>
            <button type="button" className="creation-chat__offer-ghost" onClick={() => void startTrial()}>أطلق صفحتك مجانًا <ArrowLeft size={16} aria-hidden="true" /></button>
            {trialError && <p role="alert" className="creation-chat__error">{trialError}</p>}
          </div>
          <div className="creation-chat__offer is-premium">
            <Crown className="creation-chat__offer-icon is-gold" size={28} aria-hidden="true" />
            <h4>خلّ عنوانك دايم معك!</h4>
            <p>عنوانك الخاص، بكامل مزاياه، طوال العام.</p>
            <strong className="creation-chat__offer-big">12 شهر</strong>
            <button type="button" className="creation-chat__bio-go" onClick={openPlans}>اختر اشتراكك <ArrowLeft size={16} aria-hidden="true" /></button>
          </div>
        </div>}
        {planView === 'pick' && <div className="creation-chat__bio-card creation-chat__plans">
          <Crown className="creation-chat__offer-icon is-gold" size={28} aria-hidden="true" />
          <h4>خلّ عنوانك دايم معك!</h4>
          <p className="creation-chat__plans-sub">جميع المزايا، مهما كان اشتراكك.</p>
          {!pricing.quote && <p role="status">{pricing.error || 'جارٍ تحميل الأسعار…'}</p>}
          {pricing.error && <button type="button" onClick={pricing.refresh}>إعادة المحاولة</button>}
          <div role="radiogroup" aria-label="الباقات">
            {([['annual', 'الاشتراك السنوي', priceLabel(annualPrice), 'سنة', annualPrice === null ? 'السعر غير متاح حاليًا.' : `ما يعادل ${priceLabel(Math.round(annualPrice / 12 * 100) / 100)} ريال شهريًا.`], ['monthly', 'الاشتراك الشهري', priceLabel(pricing.quote?.checkoutPrices.monthly), 'شهر', 'مرونة الاشتراك شهرًا بشهر.']] as const).map(([id, title, price, period, note]) => <button key={id} type="button" role="radio" aria-checked={planPick === id} disabled={pricing.quote?.checkoutPrices[id] == null} className={`creation-chat__plan${planPick === id ? ' is-on' : ''}`} onClick={() => setPlanPick(id)}>
              <span className="creation-chat__plan-dot" aria-hidden="true" />
              <span className="creation-chat__plan-body">
                <span className="creation-chat__plan-name">{title}</span>
                <span className="creation-chat__plan-price"><strong>{price}</strong> ريال <small>/ {period}</small></span>
                <span className="creation-chat__plan-note">{note}</span>
              </span>
            </button>)}
          </div>
          <button type="button" className="creation-chat__bio-go" disabled={selectedPrice === null} onClick={choosePlan}>اشترك الآن — {planPrice} ريال <ArrowLeft size={17} aria-hidden="true" /></button>
          <button type="button" className="creation-chat__bio-back" onClick={() => setPlanView('offer')}>رجوع</button>
        </div>}
        {planView === 'pay' && <div className="creation-chat__bio-card creation-chat__plans creation-chat__pay">
          <ShieldCheck className="creation-chat__offer-icon is-green" size={30} aria-hidden="true" />
          <h4>إتمام الاشتراك</h4>
          <div className="creation-chat__pay-row"><span>{planPick === 'annual' ? 'اشتراك عنوان السنوي' : 'اشتراك عنوان الشهري'}</span><b>{planPrice} ريال</b></div>
          <div className="creation-chat__pay-total"><span>الإجمالي</span><strong>{planPrice} ريال</strong></div>
          {payBox ? <div id="geidea-checkout" className="pay-sheet__gateway" />
            : <button type="button" className="creation-chat__bio-go" disabled={paying || selectedPrice === null} onClick={() => void payNow()}><CreditCard size={17} aria-hidden="true" /> {paying ? 'جارٍ فتح الدفع…' : 'ادفع الآن'}</button>}
          {pricing.error && <p role="alert">{pricing.error} <button type="button" onClick={pricing.refresh}>إعادة المحاولة</button></p>}
          {payError && <p role="alert" className="creation-chat__error">{payError}</p>}
          <p className="creation-chat__pay-safe"><Lock size={13} aria-hidden="true" /> دفع آمن ومشفّر</p>
          <button type="button" className="creation-chat__bio-back" onClick={() => setPlanView('pick')}>تغيير الباقة</button>
        </div>}
    </section>}
    {linkSheet && <ChatLinkSheet mendUrl={mendUrl} onAdd={addFromSheet} onClose={closeLinkSheet} />}
    <section className="creation-chat__sheet" aria-label="المحادثة" onClickCapture={event => { if (peek) { event.preventDefault(); event.stopPropagation(); setPeek(false); } }}>
      <button type="button" className="creation-chat__grab" aria-label={peek ? 'ارفع المحادثة' : 'اعرض صفحتك كاملة'} onClick={() => { if (!peek) lowerChat(); }}>
        <span aria-hidden="true" />{peek && <b>اضغط للرجوع للمحادثة</b>}
      </button>
      <div ref={list} className="creation-chat__messages" role="log" aria-live="polite" onTouchStart={pullStart} onTouchMove={pullMove}>
        {head && !(botTyping && !messages.length) && <div className="creation-chat__head-wide">
          {(canGoBack || chips.length > 0) && <div className="creation-chat__done">
            {canGoBack && <button type="button" onClick={stepBack}><ChevronRight size={18} aria-hidden="true" />رجوع</button>}
            {chips.map(chip => <span key={chip} dir="auto">{chip}</span>)}
          </div>}
          {!botTyping && <>
            {head.status && <p className="creation-chat__status">{head.status}</p>}
            <h1>{head.title.replace('👋 ', '👋\n')}</h1>
            {head.notes.map(note => <p key={note}>{note}</p>)}
          </>}
        </div>}
        {!wide && messages.map((message, index) => message.image
          ? <img key={index} className="creation-chat__bubble is-me creation-chat__photo" src={message.image} alt="صورتك" />
          : <p key={index} className={`creation-chat__bubble is-${message.from}`}>{message.text.split(/\*\*(.+?)\*\*/).map((part, i) => i % 2 ? <strong key={i} className="creation-chat__ask">{part}</strong> : part)}</p>)}
        {botTyping && <p className="creation-chat__bubble is-bot creation-chat__dots" aria-label="يكتب…"><span /><span /><span /></p>}
        {current.photo && !botTyping && <div className="creation-chat__upload" onDragOver={event => { if (wide) event.preventDefault(); }} onDrop={event => { if (!wide) return; event.preventDefault(); void pickPhoto(event.dataTransfer.files?.[0]); }}>
          <label htmlFor={uploadId}>
            <span className="creation-chat__upload-icon" aria-hidden="true"><Plus size={68} strokeWidth={2.4} /></span>
            <b>{wide && photo ? 'غيّر الصورة' : 'أضف صورتك أو شعارك'}</b>
            <small>{wide && fine ? 'اسحبها هنا أو اضغط للاختيار. أي مقاس، وحنا نضبطها.' : 'أي مقاس، وحنا نضبطها لصفحتك.'}</small>
          </label>
          {wide && photo ? <button type="button" onClick={() => answer('صورتي', photo)}>التالي</button> : <button type="button" onClick={() => answer('تخطي')}>تخطي</button>}
        </div>}
        {current.field === 'bio' && !botTyping && bioMode === 'pick' && <div className="creation-chat__bio-actions">
          <button type="button" className="is-pill" onClick={askIdea}><Sparkles size={17} />ابتكر لي</button>
          <button type="button" className="is-pill" onPointerDown={event => event.preventDefault()} onClick={writeMine}>أكتب بنفسي</button>
          <button type="button" onClick={skipBio}>تخطي</button>
        </div>}
        {/* The typing run (22 Dec 2026): the bio opens ready to type; these keep the keyboard up. */}
        {/* Owner (28 Dec 2026): the bio is optional again. On a phone the button sits under the field. */}
        {current.field === 'bio' && !saveMode && !nameHold && !wide && !botTyping && bioMode === 'ask' && !text.trim() && <div className="creation-chat__bio-actions">
          <button type="button" onClick={skipBio}>تخطي</button>
        </div>}
        {current.field === 'bio' && !botTyping && (bioMode === 'mine' || bioMode === 'suggest') && <div className={`creation-chat__bio-card${bioMode === 'mine' ? ' is-attached' : ''}`}>
          {bioMode === 'suggest' && <h4><Sparkles size={17} />النبذة المقترحة</h4>}
          {/* Their own text is the bubble right above: only its actions here. */}
          {bioMode === 'suggest' && <p>{draft}</p>}
          <div className="creation-chat__bio-actions">
            {bioMode === 'mine'
              ? <button type="button" className="is-pill" onClick={() => { remember(); void ai('improve', draft, sampleFor(0)); }}><Sparkles size={17} />تحسين النص</button>
              : <>
                <button type="button" className="is-pill" onClick={() => { remember(); void ai('rephrase', draft, sampleFor(history.length + 1)); }}><RefreshCw size={16} />إعادة الصياغة</button>
                <button type="button" className="is-pill" onClick={() => { remember(); void ai('shorten', draft, `${draft.split('،')[0].replace(/[.]$/, '')}.`); }}>اختصار</button>
              </>}
          </div>
          <button type="button" className="creation-chat__bio-go" onClick={() => finishBio(draft)}>{bioMode === 'mine' ? 'متابعة' : 'اعتماد ومتابعة'}</button>
          {bioMode === 'suggest' && history.length > 0 && <button type="button" className="creation-chat__bio-back" onClick={goBack}>العودة للسابق</button>}
        </div>}
        {saveMode === 'fix' && !botTyping && <div className="creation-chat__bio-card">
          <h4>تقصد هذا البريد؟</h4>
          <p className="creation-chat__url" dir="ltr">{fixedEmail}</p>
          <button type="button" className="creation-chat__bio-go" onClick={() => { setMessages(items => [...items, { from: 'me', text: 'إيه، صح' }]); void sendCode(fixedEmail); }}>إيه، صح</button>
          <button type="button" className="creation-chat__bio-back" onClick={() => { setText(fixedEmail); setSaveMode('email'); }}>تعديل</button>
        </div>}
        {(saveMode === 'email' || saveMode === 'code') && <TurnstileBox />}
        {saveMode === 'email' && sending && <div className="creation-chat__bio-card creation-chat__code"><p className="creation-chat__code-note">جارٍ إرسال الرمز إلى <bdi dir="ltr">{email}</bdi>…</p></div>}
        
        {saveMode === 'terms' && <TurnstileBox />}
        {saveMode === 'terms' && !botTyping && <div className="creation-chat__bio-card creation-chat__terms">
          <label className="creation-chat__tick"><input type="checkbox" checked={termsBusy} disabled={termsBusy} onChange={() => void acceptTerms()} /><span>أوافق على الشروط والأحكام وسياسة الخصوصية</span></label>
          <button type="button" className="creation-chat__terms-read" onClick={() => setTermsSheet(true)}>اقرأ الشروط</button>
          {termsBusy && <p className="creation-chat__slug-status">جارٍ إنشاء حسابك…</p>}
          {termsError && <p role="alert" className="creation-chat__error">{termsError}</p>}
        </div>}
        {saveMode === 'refused' && <div className="creation-chat__bio-card">
          <p role="alert" className="creation-chat__error">{activateError}</p>
          <a className="creation-chat__bio-go creation-chat__link-btn" href={helpLink} target="_blank" rel="noopener noreferrer">راسلنا على الواتساب</a>
          <button type="button" className="creation-chat__bio-back" onClick={() => window.location.reload()}>{shop ? 'جرّب مرة ثانية' : 'أكمل بدون رمز'}</button>
        </div>}
        {saveMode === 'nothing' && !botTyping && <div className="creation-chat__bio-card">
          <button type="button" className="creation-chat__bio-go" onClick={changeEmail}>جرّب بريد ثاني</button>
          <a className="creation-chat__bio-back creation-chat__link-btn" href={helpLink} target="_blank" rel="noopener noreferrer">راسلنا على الواتساب</a>
          <button type="button" className="creation-chat__bio-back" onClick={() => { forgetActivationCode(); clearCreationSession(); window.location.reload(); }}>صمّم الآن وادفع في الأخير</button>
        </div>}
        {saveMode === 'activate' && <div className="creation-chat__bio-card">
          {activating ? <p className="creation-chat__slug-status" role="status">نجهّز صفحتك…</p> : <>
            {activateError && <p role="alert" className="creation-chat__error">{activateError}</p>}
            <p className="creation-chat__slug-status">صفحتك وحسابك محفوظين.</p>
            {codeRefused
              ? <a className="creation-chat__bio-go creation-chat__link-btn" href={helpLink} target="_blank" rel="noopener noreferrer">راسلنا على الواتساب</a>
              : <button type="button" className="creation-chat__bio-go" onClick={() => activation && void activateWithCode(activation)}>جرّب مرة ثانية</button>}
            {codeRefused && <button type="button" className="creation-chat__bio-back" onClick={() => { setActivation(null); setSaveMode('plan'); }}>أكمل باختيار باقة</button>}
          </>}
        </div>}
        {saveMode === 'existing' && !botTyping && <div className="creation-chat__bio-card">
          <a className="creation-chat__bio-go creation-chat__link-btn" href={`/login?email=${encodeURIComponent(email)}`}>تسجيل الدخول</a>
          <button type="button" className="creation-chat__bio-back" onClick={changeEmail}>استخدم بريد ثاني</button>
        </div>}
        {theming && !botTyping && <div className="creation-chat__themes">
          <div className="creation-chat__themes-grid" role="radiogroup" aria-label="أشكال الصفحة">
            {shownLooks.map(look => <button key={look.id} type="button" role="radio" aria-checked={look.id === themeId} aria-label={`شكل ${look.name}`} className={`creation-themes__option${look.id === themeId ? ' is-selected' : ''}`} onClick={() => setThemeId(look.id)}>
              <span className="creation-themes__thumbnail"><span className="creation-themes__swatch is-mini" aria-hidden="true" style={{ background: swatchBackground(look.design), color: look.design.theme.textColor }}>
                <span className="creation-themes__mini-avatar" style={{ background: look.design.theme.textColor }} />
                <span className="creation-themes__mini-name" style={{ background: look.design.theme.textColor }} />
                {[0, 1].map(i => <span key={i} className="creation-themes__button-sample creation-themes__mini-button" style={{
                  background: look.design.buttonStyle.border ? 'transparent' : look.design.theme.buttonColor,
                  borderRadius: look.design.buttonStyle.shape === 'pill' ? '999px' : look.design.buttonStyle.shape === 'square' ? '2px' : '5px',
                  border: look.design.buttonStyle.border ? `1px solid ${look.design.theme.textColor}` : 'none',
                }} />)}
              </span>{look.id === themeId && <span className="creation-themes__selected-mark"><Check size={13} strokeWidth={3} aria-hidden="true" /></span>}</span>
            </button>)}
            {!allLooks && !wide && looks.length > 7 && <button type="button" className="creation-themes__option creation-chat__look-extra" onClick={() => setAllLooks(true)}><span className="creation-themes__thumbnail"><span className="creation-themes__swatch is-mini"><strong dir="ltr">+{looks.length - 7}</strong><b>المزيد</b></span></span></button>}
          </div>
        </div>}
        {current.links && !done && !theming && !botTyping && linkMode === 'menu' && <div className="creation-chat__pick">
          <h4>حساباتك</h4>
          <div className="creation-chat__pick-accounts">
            {(moreAccounts ? CHAT_PLATFORMS : CHAT_PLATFORMS.filter(p => ['whatsapp', 'instagram', 'snapchat', 'twitter', 'tiktok', 'youtube', 'phone'].includes(p.id))).map(p => <button key={p.id} type="button" aria-pressed={Boolean(acctLink(p.id))} className={acctLink(p.id) || queued.includes(p.id) ? 'is-on' : ''} onClick={() => openAcct(p.id)}>
              <SocialIcon platform={p.id} size={24} /><span>{p.label}</span>{acctLink(p.id) ? <Check className="creation-chat__pick-tick" size={14} strokeWidth={3} aria-hidden="true" /> : queued.includes(p.id) && <small className="creation-chat__pick-later">لاحقًا</small>}
            </button>)}
            {!moreAccounts && <button type="button" className="is-more" onClick={() => setMoreAccounts(true)}><span className="creation-chat__pick-dots" aria-hidden="true">•••</span><span>المزيد</span></button>}
          </div>
          <h4>أضف لصفحتك</h4>
          <div className="creation-chat__pick-content">
            {CONTENT_CARDS.map(card => { const count = itemsOf(card.kind).length; const item = count ? { title: count === 1 ? itemsOf(card.kind)[0].title : `${count} ${card.many}` } : undefined; return <button key={card.kind} type="button" className={item ? 'is-on' : ''} onClick={() => openSheet(card.kind)}>
              {card.kind === 'video' ? <SocialIcon platform="youtube" size={22} /> : <card.Icon size={22} color={card.color} aria-hidden="true" />}
              <span>{card.label}</span><small>{item ? item.title : wide ? card.hint.replace('جوالك', 'جهازك') : card.hint}</small>
              {item && <Check className="creation-chat__pick-tick" size={14} strokeWidth={3} aria-hidden="true" />}
            </button>; })}
          </div>
          <button type="button" className="creation-chat__bio-go" onClick={linksDone}>{queued.length || added.length ? 'التالي' : 'تخطي'}</button>
        </div>}
        {current.links && !done && !theming && !botTyping && linkMode === 'social' && <div className="creation-chat__menu">
          <div className="creation-chat__platforms">
            {CHAT_PLATFORMS.map(p => <button key={p.id} type="button" className={picked.includes(p.id) ? 'is-on' : ''} aria-pressed={picked.includes(p.id)}
              onClick={() => setPicked(list => list.includes(p.id) ? list.filter(id => id !== p.id) : [...list, p.id])}>
              <SocialIcon platform={p.id} size={26} />{p.label}
              {saved[p.id] && <small className="is-added">مضاف ✓ · تعديل</small>}
            </button>)}
          </div>
          <button type="button" className="creation-chat__bio-go" disabled={!picked.length} onClick={startForm}>متابعة{picked.length ? ` (${picked.length})` : ''}</button>
          <button type="button" className="creation-chat__bio-back" onClick={backToMenu}>رجوع</button>
        </div>}
        {/* While typing a link or its name the owner can still step back to the menu. */}
        {current.links && !done && !theming && !botTyping && (linkMode === 'url' || linkMode === 'title') && <div className="creation-chat__bio-actions">
          <button type="button" onPointerDown={event => event.preventDefault()} onClick={backToMenu}>رجوع</button>
        </div>}
        {current.links && !done && !theming && !botTyping && linkMode === 'urlFix' && <div className="creation-chat__bio-card">
          <h4>هل تقصد هذا الرابط؟</h4>
          <p className="creation-chat__url" dir="ltr">{fixed}</p>
          <small className="creation-chat__note">صححت صيغة الرابط، لكن لم أتحقق من أنه يعمل.</small>
          <button type="button" className="creation-chat__bio-go" onClick={() => { setMessages(items => [...items, { from: 'me', text: 'إضافة الرابط' }]); askTitle({ url: fixed, platform: 'website', linkType: 'url' }); }}>إضافة الرابط</button>
          <button type="button" className="creation-chat__bio-back" onClick={() => { setText(fixed); setLinkMode('url'); }}>تعديل</button>
        </div>}
        {current.links && !done && !theming && !botTyping && (linkMode === 'image' || linkMode === 'file') && <div className="creation-chat__upload">
          <label htmlFor="creation-chat-attach">
            <span className="creation-chat__upload-icon" aria-hidden="true">{linkMode === 'file' ? <FileText size={26} /> : <ImagePlus size={26} />}</span>
            <b>{linkMode === 'file' ? 'إضافة ملف' : 'إضافة صورة'}</b>
            <small>{linkMode === 'file' ? 'ملف PDF حتى 10 ميجابايت.' : 'PNG أو JPG أو WebP أو GIF، حتى 3 ميجابايت.'}</small>
            {fileError && <small className="creation-chat__error">{fileError}</small>}
            <span className="creation-chat__upload-cta">{linkMode === 'file' ? 'اختر ملف' : 'اختر صورة'}</span>
          </label>
          <button type="button" onClick={() => { setFileError(''); backToMenu(); }}>رجوع</button>
          <input id="creation-chat-attach" type="file" hidden accept={linkMode === 'file' ? 'application/pdf' : 'image/png,image/jpeg,image/webp,image/gif'}
            onChange={event => { pickAttachment(event.target.files?.[0], linkMode === 'file' ? 'file' : 'image'); event.target.value = ''; }} />
        </div>}
        
        {current.cards && !typing && !botTyping && <div className="creation-chat__cards">
          {current.cards.map(card => <button key={card.id} type="button" onClick={() => answer(card.label)}>
            <span className="creation-chat__art" aria-hidden="true"><CreationCategoryArt category={card.id} /></span><span className="creation-chat__card-label">{card.label}</span><ChevronLeft className="creation-chat__card-go" size={18} aria-hidden="true" />
          </button>)}
        </div>}
        {/* 11 Dec 2026 (owner): someone who already has an account can leave from
            the first question only; once they answer, the chat no longer offers it. */}
        {!onGift && !wide && current.cards && !typing && !botTyping && !shop && <a className="creation-chat__login" href="/login">عندك حساب؟ <b>سجّل دخولك</b></a>}
        <div ref={spacer} className="creation-chat__room" aria-hidden="true" />
      </div>
      {!botTyping && (current.chips.length > 0 || (current.other && !typing)) && <div className="creation-chat__chips">
        {current.chips.map(chip => <button key={chip} type="button" onClick={() => answer(chip)}>{chip}</button>)}
        {current.other && !typing && <button type="button" className="is-other" onClick={openOther}>غير ذلك</button>}
      </div>}
      {/* Code and link name sit fixed above the keyboard like the typing bar (owner's
          recording, 22 Dec 2026): inside the scrolling chat iOS pushed the page up to
          reach them and the screen went blank. */}
      {(((saveMode === 'code' || saveMode === 'saving') && !botTyping) || (saveMode === 'link' && !botTyping)) && <div className="creation-chat__dock is-card">
        {(saveMode === 'code' || saveMode === 'saving') && !botTyping && <div className="creation-chat__bio-card creation-chat__code">
          <p className="creation-chat__code-note">{saveMode === 'saving' ? 'تم التحقق ✓ جارٍ حفظ صفحتك…' : codeOk ? 'تم التحقق ✓' : <>أدخل الرمز المرسل إلى <bdi dir="ltr">{email}</bdi> 📩</>}</p>
          <VerificationCodeInput autoFocus={codeFocus || (wide && fine)} value={code} onChange={value => { setCode(value); setCodeError(''); if (value.length === 4 && value !== code) void saveNow(value); }} invalid={Boolean(codeError) && !codeOk} success={codeOk} disabled={sending || Boolean(verified.current)} />
          {codeError && <p role="alert" className="creation-chat__error">{codeError}</p>}
          {saveMode === 'saving' ? null : verified.current ? <button type="button" className="creation-chat__bio-go" disabled={sending} onClick={() => void saveNow('')}>إعادة محاولة الحفظ</button> : <div className="creation-chat__code-row">
            <button type="button" disabled={sending || wait > 0} onClick={() => void sendCode(email)}>{wait > 0 ? `إعادة الإرسال بعد ${wait} ثانية` : 'إعادة إرسال الرمز'}</button>
            <button type="button" disabled={sending} onClick={changeEmail}>تغيير البريد</button>
          </div>}
        </div>}
        {saveMode === 'link' && !botTyping && <form className="creation-chat__bio-card creation-chat__slug" onSubmit={event => { event.preventDefault(); void chooseSlug(); }}>
          <label className="creation-chat__slug-box" dir="ltr" data-state={!slug ? '' : !slugFormatOk ? 'bad' : slugReady ? 'ok' : slugState.name === slug && slugState.status !== 'checking' ? 'bad' : ''}>
            <input value={slug} aria-label="رابط صفحتك" placeholder="yourname" maxLength={30} autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="url" enterKeyHint="next" onChange={event => setSlug(event.target.value.toLowerCase().replace(/\s+/g, ''))} />
            <span>.onwan.link</span>
          </label>
          <p className="creation-chat__slug-example">مثال: <bdi dir="ltr">{slug || 'yourname'}.onwan.link</bdi></p>
          <p role="status" className={`creation-chat__slug-status${slug && !slugFormatOk || slugState.name === slug && (slugState.status === 'unavailable' || slugState.status === 'error') ? ' is-bad' : slugReady ? ' is-ok' : ''}`}>
            {!slug ? 'اكتب اسم الرابط' : !slugFormatOk ? 'استخدم حروفًا إنجليزية أو أرقامًا، من 3 خانات على الأقل' : slugState.name !== slug || slugState.status === 'checking' ? 'صيغة الرابط صحيحة، نتأكد إنه متاح…' : slugReady ? '✓ الرابط متاح' : slugState.reason || 'الرابط مأخوذ'}
          </p>
          {slugOptions.length > 0 && slugState.name === slug && slugState.status === 'unavailable' && <div className="creation-chat__slug-options">{slugOptions.map(option => <button type="button" key={option} dir="ltr" onClick={() => setSlug(option)}>{option}</button>)}</div>}
          <button type="submit" className="creation-chat__bio-go" disabled={!slugReady || opening !== 'no'}>التالي</button>
        </form>}
      </div>}
      {theming && !botTyping && <div className="creation-chat__dock">
        <button type="button" className="creation-chat__bio-go" disabled={!themeId} onClick={approveTheme}>{themeId ? `اعتمد شكل ${activeTheme.name}` : 'اختر شكل'}</button>
        <button type="button" className="creation-chat__later" onClick={customizeLater}><SlidersHorizontal size={15} aria-hidden="true" />خصّص بعدين</button>
      </div>}
      <form className={`creation-chat__input${barOpen ? '' : ' is-hidden'}`} onSubmit={event => { event.preventDefault(); if (botTyping || sending) return; if (current.links && linkMode === 'url') urlSubmit(text); else if (current.links && linkMode === 'title') titleSubmit(text); else if (emailBar) emailSubmit(text); else if (current.field === 'bio') bioSubmit(text); else answer(text); }}>
        {current.field === 'bio' && !emailBar && !urlBar
          // The bio takes a few lines like WhatsApp (owner, 11 Dec 2026): the return
          // key starts a new line, the field grows to three lines, the arrow sends.
          ? <textarea ref={input as never} rows={1} value={text}
            onKeyDown={event => { if (wide && fine && event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }}
            onTouchEnd={event => { if (document.activeElement !== event.currentTarget) { event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); } }}
            onFocus={() => { snapToField(); requestAnimationFrame(snapToField); }}
            onChange={event => { setText(event.target.value); const el = event.target; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, nameHold ? 132 : wide ? 160 : 96)}px`; setTall(el.scrollHeight > 56); }}
            placeholder={current.placeholder} enterKeyHint="enter" maxLength={300} />
          : <input ref={input} value={text}
          // A plain tap lets iOS pan the page toward the field and drift back,
          // which shook the screen. Focusing here without scrolling opens the
          // same keyboard with nothing moving (owner's recording, 11 Dec 2026).
          onTouchEnd={event => { if (document.activeElement !== event.currentTarget) { event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); } }}
          onFocus={() => { snapToField(); requestAnimationFrame(snapToField); }} onBlur={() => { if (!text.trim() && !current.field) setTyping(false); }} onChange={event => setText(event.target.value)} placeholder={emailBar ? 'name@gmail.com' : urlBar ? (linkMode === 'url' ? 'https://example.com' : 'مثال: متجري') : current.placeholder} dir={emailBar || (current.links && linkMode === 'url') ? 'ltr' : undefined} type={emailBar ? 'email' : 'text'} autoComplete={emailBar ? 'email' : current.field === 'name' && kind === 'personal' ? 'name' : 'off'} spellCheck={emailBar || (current.links && linkMode === 'url') ? false : undefined}
          inputMode={emailBar ? 'email' : current.links && linkMode === 'url' ? 'url' : undefined} autoCapitalize={emailBar || (current.links && linkMode === 'url') ? 'off' : undefined} autoCorrect={emailBar || (current.links && linkMode === 'url') ? 'off' : undefined} enterKeyHint="send" maxLength={current.field === 'bio' ? 300 : 80} />}
        {/* The page's bio rule: 300 characters at most, counted as in the editor. */}
        {current.field === 'bio' && bioMode === 'ask' && text && !nameHold && !wide && <span className={`creation-chat__count${text.length >= 280 ? ' is-near' : ''}`} dir="ltr">{text.length}/300</span>}
        {/* As in WhatsApp: the send arrow appears once there is something to send. */}
        {nameHold && !keyboard && createPortal(<div className="creation-chat__kbd-room" aria-hidden="true" onClick={() => input.current?.focus()} />, document.body)}
        <button type="submit" aria-label={wide ? undefined : 'إرسال'} className={(text.trim() && !botTyping) || nameHold ? 'is-ready' : ''} disabled={!text.trim() || botTyping || (wide && sending)}>{wide ? emailBar ? 'أرسل الرمز' : 'التالي' : <SendHorizontal size={20} fill="currentColor" />}</button>
      </form>
      {wide && fine && showInput && !sending && <p className="creation-chat__enter">{current.field === 'bio' && !emailBar && !urlBar ? 'اضغط \u2068Enter\u2069 للتالي، ولسطر جديد \u2068Shift + Enter\u2069' : 'أو اضغط Enter من لوحة المفاتيح'}</p>}
      {nameHold && saveMode === 'email' && <p className="creation-chat__hold-note">نرسل لك عليه رمز تحقق، ولا يظهر في صفحتك.</p>}
      {nameHold && !saveMode && current.field === 'name' && <p className="creation-chat__hold-note">{kind === 'personal' ? 'يظهر اسمك في أعلى صفحتك، وتقدر تغيّره بعدين.' : 'يظهر اسم نشاطك في أعلى صفحتك، وتقدر تغيّره بعدين.'}</p>}
      {(nameHold || (wide && !botTyping && !theming)) && !saveMode && current.field === 'bio' && bioMode === 'ask' && <div className="creation-chat__hold-ai">
        <div className="creation-chat__hold-row">{text.trim() ? <span /> : <button type="button" onClick={skipBio}>تخطي النبذة</button>}<span className={text.length >= 280 ? 'is-near' : ''} dir="ltr">{text.length}/300</span></div>
        {/* The AI bio help is off until it is better (owner, 23 Dec 2026). */}
      </div>}
    </section>
    {termsSheet && <div className="creation-chat__sheet-back" onClick={() => setTermsSheet(false)}>
      <div className="creation-chat__legal" role="dialog" aria-modal="true" aria-label="الشروط وسياسة الخصوصية" onClick={event => event.stopPropagation()}>
        <span className="creation-chat__legal-grab" aria-hidden="true" />
        <label className="creation-chat__tick is-top"><input type="checkbox" checked={false} onChange={() => void acceptTerms()} /><span>أوافق على الشروط والأحكام وسياسة الخصوصية</span></label>
        <div className="creation-chat__legal-body">
          {(['terms', 'privacy'] as const).map(id => <section key={id}><h3>{LEGAL_PAGES[id].title}</h3>{LEGAL_PAGES[id].sections.map((part, i) => <div key={i}>{part.heading && <h4>{part.heading}</h4>}<p>{part.body}</p></div>)}</section>)}
        </div>
        <button type="button" className="creation-chat__bio-back" onClick={() => setTermsSheet(false)}>إغلاق</button>
      </div>
    </div>}
    {finale && <div className="creation-chat__finale" style={{ background: swatchBackground(activeTheme.design), color: activeTheme.design.theme.textColor }} role="status">
      <h2 className="creation-chat__finale-title"><span>صفحتك صارت جاهزة ✨</span><span>نكمل اللمسات الأخيرة…</span></h2>
      <div className="creation-chat__finale-phone"><div className="creation-chat__finale-tilt" style={{ background: swatchBackground(activeTheme.design) }}><PhonePreview data={mergeWithDefaults(pageToSave())} interactive={false} /></div></div>
    </div>}
  </div>;
}

// Types the text letter by letter, holds it, erases it, and starts again;
// after `rounds` times it stops with the text shown.
function useTypewriter(full: string, rounds = Infinity) {
  const [shown, setShown] = useState('');
  useEffect(() => {
    if (!full) { setShown(''); return; }
    let length = 0, growing = true, timer = 0, round = 0;
    const tick = () => {
      if (growing) length++; else length--;
      setShown(full.slice(0, length));
      let wait = growing ? 110 : 45;
      if (length >= full.length) { if (++round >= rounds) return; growing = false; wait = 1400; }
      else if (length <= 0) { growing = true; wait = 500; }
      timer = window.setTimeout(tick, wait);
    };
    timer = window.setTimeout(tick, 400);
    return () => window.clearTimeout(timer);
  }, [full]);
  return shown;
}

// A link we accept as it is: http(s), a host with a dot, no spaces.
// Account sheet text (23 Dec 2026, owner: short, Apple-style text examples, no long guide).
const ACCOUNT_GUIDES: Partial<Record<ChatPlatform, { ask?: string; field?: string; example?: string }>> = {
  whatsapp: { ask: 'اكتب رقم جوالك اللي عليه واتساب.', field: 'رقم الجوال', example: 'مثال: 5x xxx xxxx' },
  phone: { ask: 'الرقم اللي يتصل عليه زوّار صفحتك.', field: 'رقم الاتصال', example: 'مثال: 05x xxx xxxx أو 9200xxxxx' },
  snapchat: { example: 'مثال: ahmad_99 أو snapchat.com/add/ahmad_99' },
  instagram: { example: 'مثال: ahmad_99 أو instagram.com/ahmad_99' },
  twitter: { example: 'مثال: ahmad_99 أو x.com/ahmad_99' },
  tiktok: { example: 'مثال: ahmad_99 أو tiktok.com/@ahmad_99' },
  youtube: { ask: 'اكتب اسم قناتك.', field: 'اسم القناة', example: 'مثال: ahmad_99 أو youtube.com/@ahmad_99' },
  linkedin: { ask: 'الصق رابط حسابك في لينكدإن.', field: 'الرابط أو اسم المستخدم', example: 'مثال: linkedin.com/in/ahmad-99' },
  telegram: { example: 'مثال: ahmad_99 أو t.me/ahmad_99' },
  facebook: { ask: 'اكتب اسم صفحتك أو الصق رابطها.', field: 'الصفحة', example: 'مثال: facebook.com/ahmad99' },
  email: { ask: 'البريد اللي يراسلك عليه زوّار صفحتك.', field: 'البريد', example: 'مثال: name@example.com' },
  location: { ask: 'الصق رابط موقعك من الخرائط.', field: 'رابط الموقع', example: 'من خرائط Google أو Apple: مشاركة ← نسخ الرابط' },
  spotify: { ask: 'الصق رابط حسابك أو البودكاست.', field: 'الرابط', example: 'مثال: open.spotify.com/…' },
  discord: { ask: 'الصق رابط الدعوة لسيرفرك.', field: 'رابط الدعوة', example: 'مثال: discord.gg/abc123' },
};
type ContentKind = 'image' | 'file' | 'link' | 'video';
type ContentDraft = { id: string | null; title: string; url: string; file: { url: string; name: string; type: string; size: number } | null; original?: string; look?: 'button' | 'media' };
const CONTENT_CARDS: { kind: ContentKind; label: string; many: string; hint: string; Icon: typeof Images; color: string }[] = [
  { kind: 'image', label: 'صور', many: 'صور', hint: 'من جوالك', Icon: Images, color: '#5aa58a' },
  { kind: 'file', label: 'ملفات PDF', many: 'ملفات', hint: 'من جوالك', Icon: FileText, color: '#9a76d1' },
  { kind: 'link', label: 'روابط خارجية', many: 'روابط', hint: 'موقع أو متجر', Icon: Link2, color: '#5b86d6' },
  { kind: 'video', label: 'مقاطع فيديو', many: 'مقاطع', hint: 'من يوتيوب', Icon: Link2, color: '' },
];
const isUrl = (value: string) => /^https?:\/\/([\w-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(value);
// Mends the common slips only (missing or misspelled https, spaces, a trailing
// dot); returns '' when the result still is not a link.
function mendUrl(raw: string) {
  let v = raw.trim().replace(/\s+/g, '').replace(/[.,،]+$/, '');
  v = v.replace(/^h?t+p+s?(?:[:;]\/*|\/+)/i, '');
  if (!/^https?:\/\//i.test(v)) v = `https://${v.replace(/^\/+/, '')}`;
  v = v.replace(/^https?:\/\//i, m => m.toLowerCase());
  return isUrl(v) ? v : '';
}

// Common slips in the mailbox name: offer the fix instead of a dry error.
const MAIL_FIX: Record<string, string> = { gmial: 'gmail', gmal: 'gmail', gmai: 'gmail', gamil: 'gmail', gmil: 'gmail', gmaill: 'gmail', hotmial: 'hotmail', hotmal: 'hotmail', hotmil: 'hotmail', outlok: 'outlook', outloo: 'outlook', yaho: 'yahoo', yahooo: 'yahoo', iclod: 'icloud', icoud: 'icloud', iclud: 'icloud' };
function mendEmail(value: string) {
  const at = value.lastIndexOf('@'); if (at < 1) return '';
  const user = value.slice(0, at); let host = value.slice(at + 1).replace(/[.,،]+$/, '');
  const [first, ...rest] = host.split('.');
  const known = MAIL_FIX[first] ?? first;
  let tld = rest.join('.');
  if (['gmail', 'hotmail', 'outlook', 'yahoo', 'icloud'].includes(known) && (!tld || /^(co|cm|con|comm|om|vom)$/.test(tld))) tld = 'com';
  host = tld ? `${known}.${tld}` : known;
  const fixed = `${user}@${host}`;
  return fixed !== value && isValidEmailAddress(fixed) ? fixed : '';
}
