import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Search, CreditCard, Lock, Rocket, ShieldCheck, Crown, SlidersHorizontal, ArrowLeft, AtSign, Check, FileText, Images, ImagePlus, Link2, RefreshCw, SendHorizontal, Sparkles } from 'lucide-react';
import { SocialIcon } from '../components/SocialIcons';
import { CHAT_PLATFORMS, buildAccount, platformLabel, type ChatPlatform } from '../lib/chatAccounts';
import { PhonePreview } from '../components/PhonePreview';
import { PageProvider, mergeWithDefaults, usePageContext, type Link, type PageData, type PageSource } from '../context/PageContext';
import { ProfileImageSheet } from '../components/ProfileImageSheet';
import { ImageProblem, compressImage } from '../lib/compressImage';
import { hasTransparency } from '../lib/imageTransparency';
import { creationSample, creationTemplates, saveTemplateChoice, templateGroup, templatePreviewData, swatchBackground } from '../lib/creationTemplates';
import '../../styles/creation-templates.css';
import { isValidEmailAddress } from '../../../shared/accountRules';
import { VerificationCodeInput } from '../components/VerificationCodeInput';
import { TurnstileBox, useHumanOk } from '../lib/turnstile';
import { clearCreationSession, labCall, labKey, sendCreationCode, storeCreationSession, verifyCreationCode, type CreationSession } from '../lib/creationCloud';
import { createGuestPageSource } from '../lib/creationDraftSource';
import { ApiError, accountCall, checkUsername, signup } from '../lib/api';
import { flushSync } from 'react-dom';
import { useSubscriptionPrices, priceLabel } from '../lib/subscriptionPrices';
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
  { ask: 'وش الاسم اللي يطلع في صفحتك؟', chips: [], field: 'name', placeholder: 'اسمك أو اسم نشاطك' },
  // The photo fills the circle above the name (owner order, 10 Dec 2026: type, name, photo, bio).
  { ask: 'وش الصورة اللي تمثّلك؟ 📸', chips: [], photo: true, placeholder: '' },
  { ask: 'اكتب نبذة قصيرة عنك أو عن نشاطك.', chips: [], field: 'bio', placeholder: 'اكتب نبذتك هنا' },
  { ask: 'وش تحب تضيف لصفحتك؟', chips: [], links: true, placeholder: '' },
];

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
  const [step, setStep] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  // WhatsApp's «يكتب…» dots: each question arrives after a short typing pause,
  // and the choices show only once it has finished.
  const [botTyping, setBotTyping] = useState(false);
  const say = (texts: string[]) => {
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
  useEffect(() => { if (started.current) return; started.current = true; say(onGift ? ['جهّز صفحة العميل 🎁\nكل شيء ما عدا اسم الرابط والبريد، هذولي يختارهم صاحب الصفحة.', STEPS[0].ask] : [`حياك الله 👋 ${STEPS[0].ask}`]); }, []);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [keyboard, setKeyboard] = useState(false);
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
      if (!typingField(event.target as Element) || (event.target as Element).closest('.creation-chat__input') || (viewport?.height ?? window.innerHeight) < window.innerHeight * .8) return;
      root.current?.style.setProperty('--chat-height', `${window.innerHeight - guess}px`);
      window.clearTimeout(check); waiting = true;
      check = window.setTimeout(() => { waiting = false; fit(); }, 700); // no keyboard came (hardware keyboard): undo
    };
    const fall = () => window.setTimeout(() => {
      if (typingField(document.activeElement)) return;
      window.clearTimeout(check);
      waiting = false;
      root.current?.style.setProperty('--chat-height', `${window.innerHeight}px`);
      check = window.setTimeout(fit, 700);
    }, 0);
    document.addEventListener('focusin', rise); document.addEventListener('focusout', fall);
    const fit = () => {
      const height = viewport?.height ?? window.innerHeight;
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
      root.current?.style.setProperty('--chat-height', `${bar ? window.innerHeight : height}px`);
      // iOS pans the page up while the keyboard rises; pull it back instead of
      // chasing the pan, which moved the whole screen mid-rise (owner's recording).
      if ((viewport?.offsetTop ?? 0) > 0) window.scrollTo(0, 0);
      requestAnimationFrame(() => root.current?.style.setProperty('--chat-top', `${bar ? 0 : viewport?.offsetTop ?? 0}px`));
      setKeyboard(height < window.innerHeight * .8);
      snapToField();
    };
    fit();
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
  const settle = () => {
    window.clearTimeout(settleTimer.current);
    settleTimer.current = window.setTimeout(() => {
      const box = list.current, room = spacer.current; if (!box || !room) return;
      const active = document.activeElement as HTMLElement | null;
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
      // Wide screens (desktop, iPad landscape; note 80): a plain chat anchored on the
      // field, history above — nothing rises, keyboard or not.
      // Note 81: the chat reads top-down like a document and the field follows the
      // last question; the sheet scrolls so the newest part sits in the upper middle.
      if (window.matchMedia('(min-width: 1024px)').matches) {
        room.style.height = '0px';
        const sheet = box.parentElement; if (!sheet) return;
        const end = sheet.scrollHeight - parseFloat(getComputedStyle(sheet).paddingBottom || '0');
        sheet.scrollTo({ top: Math.max(0, end - sheet.clientHeight * .7), behavior: 'smooth' });
        return;
      }
      const mine = box.querySelectorAll<HTMLElement>('.is-me');
      // Looks step: the question itself rises to the top, so the tiles show in full (owner, 10 Dec 2026).
      const looksAsk = box.querySelector('.creation-chat__themes, .creation-chat__slug, .creation-chat__terms, .creation-chat__plans')?.previousElementSibling as HTMLElement | null;
      const reply = mine[mine.length - 1];
      // Note 115: the question stays in view above the reply.
      const asked = reply?.previousElementSibling as HTMLElement | null;
      const last = looksAsk ?? (asked?.classList.contains('is-bot') ? asked : reply);
      if (!last) { room.style.height = '0px'; box.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const below = box.scrollHeight - room.offsetHeight - last.offsetTop + 14;
      room.style.height = `${Math.max(0, box.clientHeight - below)}px`;
      box.scrollTo({ top: last.offsetTop - 14, behavior: 'smooth' });
    }, 160);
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
    if (step === 0) setKind(chosen);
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
    setText(''); setStep(next);
    // Back to the choices: put the keyboard away unless the next question needs typing.
    setTyping(false);
    input.current?.blur();
  };

  // Bio (owner's design, 10 Dec 2026): write it yourself, or «ابتكر لي» asks one
  // question by page type and suggests a line. The owner approves every text;
  // «العودة للسابق» walks back through earlier versions.
  // DESIGN STAGE: the AI is not wired yet, so suggestions are fixed sample lines.
  type BioMode = 'pick' | 'ask' | 'idea' | 'mine' | 'suggest';
  const [bioMode, setBioMode] = useState<BioMode>('pick');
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
    setText(''); input.current?.blur();
    if (bioMode === 'idea') { const before = bioContext.current; bioContext.current = ''; setHistory([]); void ai('idea', before ? `${before}\n${reply}` : reply, sampleFor(0)); return; }
    setHistory([]); setDraft(reply.slice(0, 300)); setBioMode('mine');
  };
  const askIdea = () => {
    setMessages(items => [...items, { from: 'me', text: 'ابتكر لي ✨' }]);
    setBioMode('idea'); say([IDEA_ASK[kind ?? 'personal']]);
  };
  const writeMine = () => { setBioMode('ask'); setText(''); };
  const goBack = () => { const last = history[history.length - 1]; if (!last) return; setHistory(items => items.slice(0, -1)); setDraft(last.text); setBioMode(last.mode); };
  const finishBio = (final: string) => {
    setBio(final); setDraft(''); setHistory([]);
    const next = step + 1;
    setStep(next); say([askOf(next)]); input.current?.blur();
  };
  const skipBio = () => { setMessages(items => [...items, { from: 'me', text: 'تخطي' }]); finishBio(''); };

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
  const again = () => say([added.length ? 'تبي تضيف شيء ثاني؟' : 'وش تحب تضيف لصفحتك؟']);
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
    input.current?.blur();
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
  const startForm = () => {
    if (!picked.length) return;
    setMessages(items => [...items, { from: 'me', text: picked.map(platformLabel).join('، ') }]);
    setValues(Object.fromEntries(picked.map(id => [id, saved[id] ?? '']))); setWrong([]); setLinkMode('form');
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
    if (!fresh.length && !removed.length) return;
    (document.activeElement as HTMLElement | null)?.blur();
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
    say(['اختر شكل صفحتك 🎨\nاضغط على أي شكل وشوفه على صفحتك فوق.']);
    setStep(STEPS.length); setTheming(true);
  };
  // Looks (owner, 10 Dec 2026): the same tiles as the old looks screen, inside
  // the chat; a tap repaints the phone at once, and the phone grows meanwhile.
  const [theming, setTheming] = useState(false);
  const looks = creationTemplates(templateGroup(kind));
  const [themeId, setThemeId] = useState('');
  const [allLooks, setAllLooks] = useState(false);
  // Two rows first: seven looks and «+N المزيد»; «تخصيص لاحقًا» sits under the approve button (owner, 10 Dec 2026).
  // Desktop (note 80): room for every look, so no «المزيد».
  const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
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
    if (onGift) { onGift(mergeWithDefaults(pageToSave())); return; }
    // Email (owner, 10 Dec 2026): ask in the chat, the keyboard opens in this tap.
    // The question and the field come together; the keyboard opens on a tap of the
    // field, so the reason for the email is read first (owner's review, 11 Dec 2026).
    setText(''); setSaveMode('email'); input.current?.blur();
    // Note 73: the ask first, then the reason, as two messages.
    say(['اكتب بريدك 📧', 'عشان نحفظ صفحتك وترجع تكمل تصميمك بأي وقت 💾']);
  };

  // Saving with the same cloud calls as the old email screen: send a code,
  // verify it (green boxes), then save this page to the verified mailbox.
  type SaveMode = null | 'email' | 'fix' | 'code' | 'saving' | 'done' | 'existing' | 'link' | 'terms' | 'plan';
  const [saveMode, setSaveMode] = useState<SaveMode>(null);
  const [email, setEmail] = useState('');
  const [fixedEmail, setFixedEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeOk, setCodeOk] = useState(false);
  const [codeError, setCodeError] = useState('');
  const [wait, setWait] = useState(0);
  const [sending, setSending] = useState(false);
  const humanOk = useHumanOk();
  const verified = useRef<(CreationSession & { pageData?: unknown }) | null>(null);
  useEffect(() => { if (!wait) return; const timer = window.setTimeout(() => setWait(value => Math.max(0, value - 1)), 1000); return () => window.clearTimeout(timer); }, [wait]);
  const sendCode = async (address: string) => {
    if (sending) return;
    if (!humanOk) { show('لحظة، نتأكد من الاتصال… جرّب بعد ثواني.'); setSaveMode('email'); return; }
    setSending(true); setEmail(address); input.current?.blur();
    try {
      const result = await sendCreationCode(address);
      // The explanation sits in the code card itself, next to the boxes (owner's review, 11 Dec 2026).
      setWait(result.retryAfter); setCode(''); setCodeOk(false); setCodeError(''); setSaveMode('code');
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
  const saveNow = async (typed: string, lab = false) => {
    if (sending || (!lab && typed.length !== 4)) return;
    setSending(true); setCodeError('');
    try {
      if (!verified.current) {
        const result = lab ? await labCall<CreationSession & { existingAccount?: boolean }>('new', {}) : await verifyCreationCode(email, typed);
        if (result.existingAccount) { setSaveMode('existing'); say(['بريدك مرتبط بحساب موجود 👋\nسجّل الدخول وتصميمك محفوظ على هذا الجهاز.']); return; }
        verified.current = result;
        setCodeOk(true);
        await new Promise(resolve => window.setTimeout(resolve, 450));
      }
      storeCreationSession(verified.current!);
      setSaveMode('saving');
      await createGuestPageSource().saveDraft!(mergeWithDefaults(pageToSave()));
      setSlug(cleanLinkName(readableArabicSlug(name)) || linkFromEmail(email));
      setSaveMode('link');
      show('تم! صفحتك محفوظة ✓'); show('اختر رابط صفحتك 🔗\nتشاركه مع مجتمعك، ويلقونك فيه بمحركات البحث.');
    } catch (problem) {
      const message = problem instanceof Error ? problem.message : 'ما قدرنا نحفظ صفحتك، جرّب مرة ثانية.';
      if (verified.current) { setSaveMode('code'); show(message); } else { setCodeError(message); setCode(''); }
    } finally { setSending(false); }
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
    setSaveMode('terms');
    show('اخترت رابطك ✓\nيتفعّل بعد ما تختار باقتك.'); show('آخر شيء قبل الباقة ✍️\nوافق على الشروط وسياسة الخصوصية.');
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
      const result = await signup({ username: slug, email: session.email, passwordless: true, organizationName: (name || 'صفحتي').trim(), creationToken: session.token, termsAccepted: true });
      setSessionToken(result.token);
      clearCreationSession();
      setMessages(items => [...items, { from: 'me', text: 'أوافق على الشروط ✓' }]);
      setSaveMode('plan');
      show('حسابك جاهز ✓'); show('الخطوة الأخيرة: اختر باقتك 💳');
    } catch (problem) {
      const message = problem instanceof Error ? problem.message : 'ما قدرنا ننشئ حسابك، جرّب مرة ثانية.';
      if (problem instanceof ApiError && problem.code?.startsWith('username_')) { setSaveMode('link'); setSlugState({ name: slug, status: 'unavailable', reason: message }); show(message); return; }
      setTermsError(message);
    } finally { setTermsBusy(false); }
  };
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
  const emailBar = saveMode === 'email' && !sending;
  const showInput = !botTyping && (urlBar || emailBar || (current.field === 'bio' ? bioMode === 'ask' || bioMode === 'idea' : Boolean(current.field) || typing));
  const openOther = () => { setTyping(true); };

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
  const liveBio = current.field === 'bio' ? (text || draft || bio || (bioHintOn ? hint : '')) : bio;
  const sample = creationSample('personal');
  const pageToSave = () => templatePreviewData({ ...sample, profileImage: photo || '', profileStyle: photo ? pageData.profileStyle : sample.profileStyle, name: name || 'صفحتي', bio, links: added }, activeTheme);
  const previewBase = mergeWithDefaults(templatePreviewData({ ...sample, profileImage: photo || '', profileStyle: photo ? pageData.profileStyle : sample.profileStyle, name: liveName || 'اسمك', bio: liveBio, links: theming && !added.length ? sample.links.map(link => ({ ...link, url: link.url || 'https://example.com' })) : [...added, ...[]] }, previewTheme));
  // Owner (17 Dec 2026): the empty photo placeholder is small, so it does not dominate the preview.
  const preview = photo ? previewBase : { ...previewBase, profileStyle: { ...previewBase.profileStyle, previewSize: 'small' as const } };
  const showcasePage = (index: number) => {
    const persona = PERSONAS[index % PERSONAS.length];
    const look = looks.find(item => item.id.endsWith(`-${SHOWCASE[index % SHOWCASE.length]}`)) ?? activeTheme;
    const base = mergeWithDefaults(templatePreviewData({ ...sample, profileImage: persona.image, name: persona.name, bio: persona.bio, links: [] }, look));
    return { ...base, profileStyle: { ...base.profileStyle, ...persona.style } };
  };

  return <div ref={root} className={`creation-chat${finale ? ' is-finale' : ''}${theming ? ' is-themes' : ''}${barFocus || keyboard || focused ? ` is-keyboard${barFocus || current.field || saveMode === 'email' || saveMode === 'code' || saveMode === 'link' ? ' is-bio' : ''}${tall ? ' is-tall' : ''}` : ''}`} dir="rtl">
    <section className="creation-chat__stage" aria-label="معاينة صفحتك">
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
    </section>
    <input id={uploadId} type="file" accept="image/*" hidden onChange={event => { void pickPhoto(event.target.files?.[0]); event.target.value = ''; }} />
    {cropping && photo && <ProfileImageSheet uploadId={uploadId} startAtCrop minZoom={0.3}
      onClose={() => { setCropping(false); answer('صورتي', photo); }}
      onRemoveInCrop={() => { setCropping(false); updatePageData({ profileImage: '' }); }}
      onRemove={() => updatePageData({ profileImage: '' })} />}
    {linkSheet && <ChatLinkSheet mendUrl={mendUrl} onAdd={addFromSheet} onClose={closeLinkSheet} />}
    <section className="creation-chat__sheet" aria-label="المحادثة">
      <div ref={list} className="creation-chat__messages" role="log" aria-live="polite" onTouchStart={pullStart} onTouchMove={pullMove}>
        {messages.map((message, index) => message.image
          ? <img key={index} className="creation-chat__bubble is-me creation-chat__photo" src={message.image} alt="صورتك" />
          : <p key={index} className={`creation-chat__bubble is-${message.from}`}>{message.text.split(/\*\*(.+?)\*\*/).map((part, i) => i % 2 ? <strong key={i} className="creation-chat__ask">{part}</strong> : part)}</p>)}
        {botTyping && <p className="creation-chat__bubble is-bot creation-chat__dots" aria-label="يكتب…"><span /><span /><span /></p>}
        {current.photo && !botTyping && <div className="creation-chat__upload">
          <label htmlFor={uploadId}>
            <span className="creation-chat__upload-icon" aria-hidden="true"><ImagePlus size={26} /></span>
            <b>أضف صورتك أو شعارك</b>
            <small>أي مقاس، وحنا نضبطها لصفحتك.</small>
          </label>
          <button type="button" onClick={() => answer('تخطي')}>تخطي</button>
        </div>}
        {current.field === 'bio' && !botTyping && bioMode === 'pick' && <div className="creation-chat__bio-actions">
          <button type="button" className="is-pill" onClick={askIdea}><Sparkles size={17} />ابتكر لي</button>
          <button type="button" className="is-pill" onPointerDown={event => event.preventDefault()} onClick={writeMine}>أكتب بنفسي</button>
          <button type="button" onClick={skipBio}>تخطي</button>
        </div>}
        {current.field === 'bio' && !botTyping && bioMode === 'ask' && !text && <div className="creation-chat__bio-actions">
          <button type="button" className="is-pill" onClick={askIdea}><Sparkles size={17} />ابتكر لي</button>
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
        {(saveMode === 'code' || saveMode === 'saving') && !botTyping && <div className="creation-chat__bio-card creation-chat__code">
          <p className="creation-chat__code-note">{saveMode === 'saving' ? 'تم التحقق ✓ جارٍ حفظ صفحتك…' : codeOk ? 'تم التحقق ✓' : <>أدخل الرمز المرسل إلى <bdi dir="ltr">{email}</bdi> 📩</>}</p>
          <VerificationCodeInput value={code} onChange={value => { setCode(value); setCodeError(''); if (value.length === 4 && value !== code) void saveNow(value); }} invalid={Boolean(codeError) && !codeOk} success={codeOk} disabled={sending || Boolean(verified.current)} />
          {codeError && <p role="alert" className="creation-chat__error">{codeError}</p>}
          {saveMode === 'saving' ? null : verified.current ? <button type="button" className="creation-chat__bio-go" disabled={sending} onClick={() => void saveNow('', true)}>إعادة محاولة الحفظ</button> : <div className="creation-chat__code-row">
            <button type="button" disabled={sending || wait > 0} onClick={() => void sendCode(email)}>{wait > 0 ? `إعادة الإرسال بعد ${wait} ثانية` : 'إعادة إرسال الرمز'}</button>
            <button type="button" disabled={sending} onClick={changeEmail}>تغيير البريد</button>
          </div>}
        </div>}
        {saveMode === 'email' && !botTyping && labKey() && <div className="creation-chat__bio-actions"><button type="button" onClick={() => void saveNow('', true)}>تخطّي البريد (تجربة)</button></div>}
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
        {saveMode === 'plan' && !botTyping && planView === 'offer' && <div className="creation-chat__plans creation-chat__offers">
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
        {saveMode === 'plan' && !botTyping && planView === 'pick' && <div className="creation-chat__bio-card creation-chat__plans">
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
        {saveMode === 'plan' && !botTyping && planView === 'pay' && <div className="creation-chat__bio-card creation-chat__plans creation-chat__pay">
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
        {saveMode === 'terms' && <TurnstileBox />}
        {saveMode === 'terms' && !botTyping && <div className="creation-chat__bio-card creation-chat__terms">
          <label className="creation-chat__tick"><input type="checkbox" checked={termsBusy} disabled={termsBusy} onChange={() => void acceptTerms()} /><span>أوافق على الشروط والأحكام وسياسة الخصوصية</span></label>
          <button type="button" className="creation-chat__terms-read" onClick={() => setTermsSheet(true)}>اقرأ الشروط</button>
          {termsBusy && <p className="creation-chat__slug-status">جارٍ إنشاء حسابك…</p>}
          {termsError && <p role="alert" className="creation-chat__error">{termsError}</p>}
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
        {current.links && !done && !botTyping && linkMode === 'menu' && <div className="creation-chat__menu">
          <div className="creation-chat__menu-grid">
            <button type="button" onClick={() => openMenu('تواصل اجتماعي')}><AtSign size={24} color="#e07a4f" />تواصل اجتماعي</button>
            <button type="button" onClick={() => openMenu('رابط خارجي')}><Link2 size={24} color="#5b86d6" />رابط خارجي</button>
            <button type="button" onClick={() => openMenu('صورة')}><Images size={24} color="#5aa58a" />صورة</button>
            <button type="button" onClick={() => openMenu('ملف')}><FileText size={24} color="#9a76d1" />ملف</button>
          </div>
          <button type="button" className="creation-chat__menu-skip" onClick={() => finishLinks(added.length ? 'اكتفيت — التالي' : 'تخطي')}>{added.length ? 'اكتفيت — التالي' : 'تخطي'}<ArrowLeft size={17} /></button>
        </div>}
        {current.links && !done && !botTyping && linkMode === 'social' && <div className="creation-chat__menu">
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
        {current.links && !done && !botTyping && (linkMode === 'url' || linkMode === 'title') && <div className="creation-chat__bio-actions">
          <button type="button" onPointerDown={event => event.preventDefault()} onClick={backToMenu}>رجوع</button>
        </div>}
        {current.links && !done && !botTyping && linkMode === 'urlFix' && <div className="creation-chat__bio-card">
          <h4>هل تقصد هذا الرابط؟</h4>
          <p className="creation-chat__url" dir="ltr">{fixed}</p>
          <small className="creation-chat__note">صححت صيغة الرابط، لكن لم أتحقق من أنه يعمل.</small>
          <button type="button" className="creation-chat__bio-go" onClick={() => { setMessages(items => [...items, { from: 'me', text: 'إضافة الرابط' }]); askTitle({ url: fixed, platform: 'website', linkType: 'url' }); }}>إضافة الرابط</button>
          <button type="button" className="creation-chat__bio-back" onClick={() => { setText(fixed); setLinkMode('url'); }}>تعديل</button>
        </div>}
        {current.links && !done && !botTyping && (linkMode === 'image' || linkMode === 'file') && <div className="creation-chat__upload">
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
        {current.links && !done && !botTyping && linkMode === 'form' && <form className="creation-chat__bio-card creation-chat__accounts" onSubmit={event => { event.preventDefault(); saveAccounts(); }}>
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
          <button type="submit" className="creation-chat__bio-go" disabled={!filled}>إضافة الحسابات ({filled}/{picked.length})</button>
          <button type="button" className="creation-chat__bio-back" onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); setLinkMode('social'); }}>رجوع</button>
        </form>}
        {current.cards && !typing && !botTyping && <div className="creation-chat__cards">
          {current.cards.map(card => <button key={card.id} type="button" onClick={() => answer(card.label)}>
            <span className="creation-chat__art" aria-hidden="true"><CreationCategoryArt category={card.id} /></span><span className="creation-chat__card-label">{card.label}</span><ChevronLeft className="creation-chat__card-go" size={18} aria-hidden="true" />
          </button>)}
        </div>}
        {/* 11 Dec 2026 (owner): someone who already has an account can leave from
            the first question only; once they answer, the chat no longer offers it. */}
        {!onGift && current.cards && !typing && !botTyping && <a className="creation-chat__login" href="/login">عندك حساب؟ <b>سجّل دخولك</b></a>}
        <div ref={spacer} className="creation-chat__room" aria-hidden="true" />
      </div>
      {!botTyping && (current.chips.length > 0 || (current.other && !typing)) && <div className="creation-chat__chips">
        {current.chips.map(chip => <button key={chip} type="button" onClick={() => answer(chip)}>{chip}</button>)}
        {current.other && !typing && <button type="button" className="is-other" onClick={openOther}>غير ذلك</button>}
      </div>}
      {theming && !botTyping && <div className="creation-chat__dock">
        <button type="button" className="creation-chat__bio-go" disabled={!themeId} onClick={approveTheme}>{themeId ? `اعتمد شكل ${activeTheme.name}` : 'اختر شكل'}</button>
        <button type="button" className="creation-chat__later" onClick={customizeLater}><SlidersHorizontal size={15} aria-hidden="true" />خصّص بعدين</button>
      </div>}
      <form className={`creation-chat__input${showInput ? '' : ' is-hidden'}`} onSubmit={event => { event.preventDefault(); if (current.links && linkMode === 'url') urlSubmit(text); else if (current.links && linkMode === 'title') titleSubmit(text); else if (emailBar) emailSubmit(text); else if (current.field === 'bio') bioSubmit(text); else answer(text); }}>
        {current.field === 'bio' && !emailBar && !urlBar
          // The bio takes a few lines like WhatsApp (owner, 11 Dec 2026): the return
          // key starts a new line, the field grows to three lines, the arrow sends.
          ? <textarea ref={input as never} rows={1} value={text}
            onTouchEnd={event => { if (document.activeElement !== event.currentTarget) { event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); } }}
            onFocus={() => { snapToField(); requestAnimationFrame(snapToField); }}
            onChange={event => { setText(event.target.value); const el = event.target; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 96)}px`; setTall(el.scrollHeight > 56); }}
            placeholder={current.placeholder} enterKeyHint="enter" maxLength={300} />
          : <input ref={input} value={text}
          // A plain tap lets iOS pan the page toward the field and drift back,
          // which shook the screen. Focusing here without scrolling opens the
          // same keyboard with nothing moving (owner's recording, 11 Dec 2026).
          onTouchEnd={event => { if (document.activeElement !== event.currentTarget) { event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); } }}
          onFocus={() => { snapToField(); requestAnimationFrame(snapToField); }} onBlur={() => { if (!text.trim() && !current.field) setTyping(false); }} onChange={event => setText(event.target.value)} placeholder={emailBar ? 'name@gmail.com' : urlBar ? (linkMode === 'url' ? 'https://example.com' : 'مثال: متجري') : current.placeholder} dir={emailBar || (current.links && linkMode === 'url') ? 'ltr' : undefined} type={emailBar ? 'email' : 'text'} autoComplete={emailBar ? 'email' : 'off'}
          inputMode={emailBar ? 'email' : current.links && linkMode === 'url' ? 'url' : undefined} autoCapitalize={emailBar || (current.links && linkMode === 'url') ? 'off' : undefined} autoCorrect={emailBar || (current.links && linkMode === 'url') ? 'off' : undefined} enterKeyHint="send" maxLength={current.field === 'bio' ? 300 : 80} />}
        {/* The page's bio rule: 300 characters at most, counted as in the editor. */}
        {current.field === 'bio' && bioMode === 'ask' && text && <span className={`creation-chat__count${text.length >= 280 ? ' is-near' : ''}`} dir="ltr">{text.length}/300</span>}
        {/* As in WhatsApp: the send arrow appears once there is something to send. */}
        <button type="submit" aria-label="إرسال" className={text.trim() ? 'is-ready' : ''} disabled={!text.trim()}><SendHorizontal size={20} fill="currentColor" /></button>
      </form>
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
