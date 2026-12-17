import { useEffect, useRef, useState } from 'react';
import { ChevronUp, Send, Undo2, X } from 'lucide-react';
import { usePageContext } from '../context/PageContext';
import { PhonePreview } from './PhonePreview';
import { getSessionToken } from '../lib/session';
import { FONT_OPTIONS } from '../context/PageContext';
import { loadFont } from '../lib/fonts';
import '../../styles/creation-chat.css';
import { SuperOnwanIcon } from './SuperOnwanIcon';

// «سوبر عنوان بين يديك» (note 102, 12 Dec 2026): a trial of the shape only.
// The reply stays above the page, the writing box sits on the keyboard, and the
// page in between changes live. Answers come from /api/ai/editor (Claude Haiku 5.5).
const WELCOME = 'مرحبا مليون، وش نقدر نخدمك فيه اليوم؟';

type Choices = { kind: 'font' | 'button_shape' | 'button_color' | 'button_size' | 'background' | 'profile_shape'; options: string[] };
type Message = { from: 'me' | 'bot'; text: string; undo?: number; done?: string; choices?: Choices; picked?: string };
// Short ideas take turns in the empty box, so the customer sees what is possible (owner, 13 Dec 2026).
const IDEAS = ['أضف رابط إنستقرام…', 'كبّر الخط…', 'غيّر لون الأزرار…', 'خلّ الخلفية تدرّج…', 'اكتب لي نبذة…', 'خلّ الصورة عريضة…', 'أخفِ زر…'];
const SIZE_LABEL: Record<string, string> = { small: 'صغير', medium: 'وسط', large: 'كبير' };
const PROFILE_LABEL: Record<string, string> = { circle: 'دائرة', rounded: 'ناعم', square: 'مربع', hero: 'عريضة', premium: 'مميزة' };
const SHAPE_LABEL: Record<string, string> = { square: 'مربع', rounded: 'ناعم', pill: 'كبسولة' };
const SHAPE_RADIUS: Record<string, number> = { square: 2, rounded: 6, pill: 99 };
// A tap on a choice becomes the same change the server would send: applied here, no AI call, no tokens.
const choiceAction = (kind: Choices['kind'], value: string) => ({
  font: { type: 'font', font: value }, button_shape: { type: 'buttonShape', shape: value }, button_size: { type: 'buttonSize', size: value },
  button_color: { type: 'buttonColor', color: value }, profile_shape: { type: 'profileShape', shape: value }, background: { type: 'background', color: value },
}[kind]);

export function EditorAssistant({ open, onOpen, onMinimize, onEnd }: { open: boolean; onOpen: () => void; onMinimize: () => void; onEnd: () => void }) {
  const { pageData, updatePageData, updateWallpaper, updateButtonStyle, updateProfileStyle, updateTypography, addLink, updateLink, removeLink, moveLink, undo, canUndo } = usePageContext();
  // The whole conversation, WhatsApp style: newest at the bottom, next to the writing box.
  const [messages, setMessages] = useState<Message[]>([{ from: 'bot', text: WELCOME }]);
  const [typing, setTyping] = useState(false);
  const [used, setUsed] = useState<number | null>(null);
  const [idea, setIdea] = useState(0);
  const [text, setText] = useState('');
  useEffect(() => { if (!open || text) return; const timer = window.setInterval(() => setIdea(i => (i + 1) % IDEAS.length), 2800); return () => window.clearInterval(timer); }, [open, text]);
  const [keyboard, setKeyboard] = useState(0);
  const [view, setView] = useState({ top: 0, height: 0 });
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Opening the keyboard must not move the page (owner, 12 Dec 2026): iOS
  // scrolls to the focused box, so the scroll is put straight back, and the
  // writing box rides on top of the keyboard instead.
  useEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    // The page behind is pinned in place (owner, 12 Dec 2026: «كل شيء قاعد
    // يتحرك في الخلفية»), so the keyboard can't scroll it while the chat is up.
    const keep = window.scrollY;
    // A fixed body made iOS pan the chat off screen, so the page is only scrolled
    // to the top under the full cover and put back where it was on close.
    window.scrollTo(0, 0);
    // A tap on the box made iOS scroll the long editor page (scrollY 487 in the
    // simulator) and drag the chat down with it; while open there is nothing to scroll.
    document.documentElement.classList.add('is-assistant-open');
    // Same cure as the signup chat (CreationChat.tsx, 11 Dec 2026): iOS reports the
    // keyboard only after it has risen, so on focus the chat moves at once to the
    // keyboard height last seen on this phone; the real reading corrects it later.
    const full = window.innerHeight;
    let guess = Number(localStorage.getItem('onwan_keyboard_height')) || Math.round(full * .42);
    let check = 0, waiting = false, lastHeight = viewport?.height ?? full;
    const set = (top: number, height: number, up: boolean) => { setView({ top, height }); setKeyboard(up ? full - height : 0); };
    const fit = () => {
      const height = viewport?.height ?? full;
      if (waiting && height >= full * .8) return; // keyboard not reported yet
      waiting = false;
      if (height < full * .8) { guess = full - height; try { localStorage.setItem('onwan_keyboard_height', String(guess)); } catch { /* memory only */ } }
      // iOS pans the page while the keyboard rises; pull it back, don't chase it.
      if ((viewport?.offsetTop ?? 0) > 0) window.scrollTo(0, 0);
      requestAnimationFrame(() => set(viewport?.offsetTop ?? 0, height, height < full * .8));
    };
    const rise = (event: FocusEvent) => {
      if (event.target !== input.current || (viewport?.height ?? full) < full * .8) return;
      set(0, full - guess, true);
      window.clearTimeout(check); waiting = true;
      check = window.setTimeout(() => { waiting = false; fit(); }, 700);
    };
    const fall = () => window.setTimeout(() => {
      if (document.activeElement === input.current) return;
      window.clearTimeout(check); waiting = false;
      set(0, full, false);
      check = window.setTimeout(fit, 700);
    }, 0);
    // Note 74: each keystroke nudges the viewport; a nudge with the same height is left alone.
    const onScroll = () => {
      const height = viewport?.height ?? full;
      if (Math.abs(height - lastHeight) < 2 && document.activeElement === input.current) return;
      lastHeight = height; fit();
    };
    const onResize = () => { lastHeight = viewport?.height ?? full; fit(); };
    document.addEventListener('focusin', rise); document.addEventListener('focusout', fall);
    viewport?.addEventListener('resize', onResize); viewport?.addEventListener('scroll', onScroll);
    input.current?.focus({ preventScroll: true });
    fit();
    return () => {
      document.removeEventListener('focusin', rise); document.removeEventListener('focusout', fall);
      viewport?.removeEventListener('resize', onResize); viewport?.removeEventListener('scroll', onScroll);
      window.clearTimeout(check);
      document.documentElement.classList.remove('is-assistant-open');
      window.scrollTo(0, keep);
    };
  }, [open]);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [messages, typing]);
  // WhatsApp style (owner, 13 Dec 2026: «ليش لازم أنزل كل مرة»): when the
  // keyboard opens or closes the chat shrinks or grows, and the newest message
  // must stay in sight. Kept pinned for the keyboard's rise (~0.4 s).
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const pin = () => { box.scrollTop = box.scrollHeight; };
    pin();
    const frames: number[] = [];
    const until = performance.now() + 450;
    const step = () => { pin(); if (performance.now() < until) frames.push(requestAnimationFrame(step)); };
    frames.push(requestAnimationFrame(step));
    return () => frames.forEach(cancelAnimationFrame);
  }, [view.height, keyboard]);

  // Each change the server sends is applied here, through the same editor
  // functions the tools use, so it is saved and undone like a hand edit.
  const apply = (action: any) => {
    if (action.type === 'name') updatePageData({ name: action.name });
    else if (action.type === 'bio') updatePageData({ bio: action.bio });
    else if (action.type === 'background') updateWallpaper({ type: 'color', value: action.color });
    else if (action.type === 'buttonShape') updateButtonStyle({ shape: action.shape });
    else if (action.type === 'font') updateTypography({ font: action.font });
    else if (action.type === 'addLink') addLink({ title: action.title, url: action.url, platform: action.platform, ...(action.display ? { display: action.display } : {}) } as any);
    else if (action.type === 'updateLink') updateLink(action.id, { url: action.url });
    else if (action.type === 'removeLink') removeLink(action.id);
    else if (action.type === 'gradient') updateWallpaper({ type: 'gradient', value: action.value });
    else if (action.type === 'buttonColor') updateButtonStyle({ customColor: action.color, useCustomColor: true });
    else if (action.type === 'buttonTextColor') updateButtonStyle({ textColor: action.color });
    else if (action.type === 'buttonSize') updateButtonStyle({ size: action.size, heightPx: undefined, fontPx: undefined, iconPx: undefined });
    else if (action.type === 'buttonBorderShadow') updateButtonStyle({ border: action.border, shadow: action.shadow });
    else if (action.type === 'textColors') updatePageData({ customColors: { ...pageData.customColors, nameColor: action.name, bioColor: action.bio } });
    else if (action.type === 'renameLink') updateLink(action.id, { title: action.title });
    else if (action.type === 'hideLink') updateLink(action.id, { hidden: action.hidden });
    else if (action.type === 'profileShape') updateProfileStyle({ type: action.shape });
    else if (action.type === 'profileZoom') updateProfileStyle({ zoom: action.zoom });
    else if (action.type === 'moveLink') moveLink(action.id, action.direction);
    else return false;
    return true;
  };

  const send = async () => {
    const request = text.trim();
    if (!request || typing) return;
    const history = [...messages.slice(1), { from: 'me' as const, text: request }];
    setMessages(items => [...items.map(item => ({ ...item, undo: 0 })), { from: 'me', text: request }]);
    setText('');
    setTyping(true);
    try {
      const token = getSessionToken();
      const response = await fetch('/api/ai/editor', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ messages: history, page: { name: pageData.name, bio: pageData.bio, wallpaper: pageData.wallpaper, buttonStyle: pageData.buttonStyle, typography: pageData.typography, profileStyle: { type: pageData.profileStyle?.type, zoom: pageData.profileStyle?.zoom }, hasImage: !!pageData.profileImage, links: pageData.links.map(({ id, title, url, platform, hidden }) => ({ id, title, url, platform, hidden })) } }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'ما قدرت أوصل لسوبر عنوان الحين.');
      const choices = (result.actions ?? []).find((a: any) => a.type === 'choices') as Choices | undefined;
      if (choices?.kind === 'font') choices.options.forEach(loadFont);
      const applied = (result.actions ?? []).filter((a: any) => a.type !== 'choices').filter(apply);
      if (typeof result.used === 'number') setUsed(result.used);
      // What really changed goes back with the history, so the assistant never believes a change it only talked about.
      setMessages(items => [...items, { from: 'bot', text: result.reply, undo: applied.length, done: applied.map((a: any) => a.type).join('، '), choices }]);
    } catch (error) {
      setMessages(items => [...items, { from: 'bot', text: error instanceof Error ? error.message : 'صار خطأ، جرّب مرة ثانية.' }]);
    } finally { setTyping(false); }
  };

  // Picking from a list: a second pick replaces the first (undo it, then apply).
  const pick = (index: number, value: string) => {
    const message = messages[index];
    if (!message.choices || message.picked === value) return;
    if (message.picked && canUndo) undo();
    apply(choiceAction(message.choices.kind, value));
    setMessages(items => items.map((item, i) => i === index ? { ...item, picked: value, undo: 1, done: `${message.choices!.kind}=${value}` } : item));
  };

  // One «تراجع» takes back everything the last answer changed.
  const undoLast = (count: number) => {
    if (!canUndo) return;
    for (let step = 0; step < count; step++) undo();
    setMessages(items => [...items.map(item => ({ ...item, undo: 0 })), { from: 'bot', text: 'رجّعتها مثل ما كانت.' }]);
  };

  // ✕ keeps the conversation: the full page comes back with a bar above the
  // tools; pressing it raises the chat again like a bottom sheet.
  if (!open) {
    const last = [...messages].reverse().find(message => message.from === 'bot')?.text ?? '';
    return <div className="editor-assistant__peek">
      <button type="button" className="editor-assistant__peek-open" onClick={onOpen} aria-label="ارجع للمحادثة مع سوبر عنوان">
        <span className="editor-assistant__peek-grip" aria-hidden="true" />
        <span className="editor-assistant__peek-row">
          <span className="editor-assistant__peek-text">{last}</span>
          <ChevronUp size={20} aria-hidden="true" />
        </span>
      </button>
      <button type="button" className="editor-assistant__peek-end" aria-label="إنهاء المحادثة" onClick={onEnd}><X size={16} /></button>
    </div>;
  }

  // Same screen as the signup chat (owner, 12 Dec 2026): the live page on top,
  // the white chat sheet under it. While typing the chat takes the whole screen
// so more messages fit (owner, 13 Dec 2026); the page comes back when the keyboard closes.
  return <div className={`creation-chat editor-assistant${keyboard > 80 ? ' is-keyboard' : ''}`}
    style={view.height ? { '--chat-top': `${view.top}px`, '--chat-height': `${view.height}px` } as React.CSSProperties : undefined}>
    {/* A tap anywhere on the page above closes the chat, like ✕ (owner, 13 Dec 2026). */}
    <section className="creation-chat__stage" aria-label="معاينة صفحتك، اضغط للرجوع لها" onClick={onMinimize}>
      <div className="creation-chat__phone"><PhonePreview interactive={false} /></div>
    </section>
    <section className="creation-chat__sheet" aria-label="سوبر عنوان">
      <button type="button" className="editor-assistant__close" aria-label="إغلاق المساعد" onClick={onMinimize}><X size={18} /></button>
      <div ref={list} className="creation-chat__messages" role="log" aria-live="polite">
        {messages.map((message, index) => <div key={index} className={`creation-chat__bubble is-${message.from}`}>
          {message.from === 'bot' && index === 0 && <span className="editor-assistant__name"><SuperOnwanIcon size={20} />سوبر عنوان</span>}
          <p>{message.text}</p>
          {message.choices && <div className="editor-assistant__choices" role="listbox" aria-label="اختر">
            {message.choices.options.map(value => {
              const kind = message.choices!.kind;
              const font = kind === 'font' ? FONT_OPTIONS.find(f => f.id === value) : undefined;
              const label = font ? font.name : kind === 'button_size' ? SIZE_LABEL[value] : kind === 'profile_shape' ? PROFILE_LABEL[value] : value;
              return <button key={value} type="button" role="option" aria-selected={message.picked === value} aria-label={label}
                className={`editor-assistant__choice is-${kind}${message.picked === value ? ' is-picked' : ''}`} onClick={() => pick(index, value)}>
                {font && <span style={{ fontFamily: font.family }}>أبجد</span>}
                {(kind === 'button_color' || kind === 'background') && <span className="editor-assistant__swatch" style={{ background: value }} />}
                {kind === 'button_shape' && <><span className="editor-assistant__shape" style={{ borderRadius: SHAPE_RADIUS[value] }} /><small>{SHAPE_LABEL[value]}</small></>}
                {kind === 'button_size' && <><span className={`editor-assistant__size is-${value}`} /><small>{SIZE_LABEL[value]}</small></>}
                {kind === 'profile_shape' && <><span className={`editor-assistant__pic is-${value}`} /><small>{PROFILE_LABEL[value]}</small></>}
              </button>;
            })}
          </div>}
          {!!message.undo && canUndo && <button type="button" className="editor-assistant__undo" onClick={() => undoLast(message.undo ?? 0)}><Undo2 size={13} aria-hidden="true" />تراجع</button>}
        </div>)}
        {typing && <p className="creation-chat__bubble is-bot creation-chat__dots" aria-label="يكتب…"><span /><span /><span /></p>}
      </div>
      <form className="creation-chat__input" onSubmit={event => { event.preventDefault(); send(); }}>
        <input ref={input} value={text}
          // A tap on the box lets iOS scroll the page and drag the chat away; the
          // first opening (focus from code, without scrolling) never moved, so a tap
          // opens the keyboard the same way.
          onTouchEnd={event => { if (document.activeElement !== input.current) { event.preventDefault(); input.current?.focus({ preventScroll: true }); } }} onChange={event => setText(event.target.value)} placeholder={IDEAS[idea]} aria-label="اكتب وش تبي في صفحتك" enterKeyHint="send" />
        {/* This month's allowance, a quiet ring like a battery (owner, 13 Dec 2026). */}
        {used !== null && <span className={`editor-assistant__usage${used > .85 ? ' is-low' : ''}`} role="img" aria-label={`استخدمت ${Math.round(used * 100)}٪ من رصيد هذا الشهر`} title={`استخدمت ${Math.round(used * 100)}٪ من رصيد هذا الشهر`}
          style={{ '--used': `${Math.max(used, .02) * 360}deg` } as React.CSSProperties} />}
        <button type="submit" aria-label="إرسال" className={text.trim() ? 'is-ready' : ''} disabled={!text.trim()}><Send size={18} /></button>
      </form>
    </section>
  </div>;
}
