import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Search } from 'lucide-react';
import { PhonePreview } from '../components/PhonePreview';
import { VerificationCodeInput } from '../components/VerificationCodeInput';
import { mergeWithDefaults, type PageData } from '../context/PageContext';
import { checkUsername } from '../lib/api';
import { setSessionToken } from '../lib/session';
import { isValidEmailAddress } from '../../../shared/accountRules';
import { findAvailableLinks, linkCandidates, cleanLinkName } from '../lib/linkSuggestions';
import { readableArabicSlug } from '../lib/arabicSlug';
import '../components/mobileHeaderEditor.css';
import '../../styles/creation-chat.css';

// Gift pages (owner, 12 Dec 2026; phase 46). Someone opens the link an
// employee sent: «نجهّز صفحتك» plays, then a short chat with each line as its
// own message, the page address, the email with a code, and the page is theirs
// on the free 30-day trial.
type Message = { from: 'bot' | 'me'; text: string };
type Mode = 'loading' | 'gone' | 'intro' | 'chat' | 'slug' | 'email' | 'code' | 'done';

async function giftCall<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch('/api/gift', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'تعذر الاتصال، جرّب مرة ثانية.'), { code: data.code });
  return data;
}

export default function GiftClaim() {
  const { token = '' } = useParams();
  const [page, setPage] = useState<PageData | null>(null);
  const [mode, setMode] = useState<Mode>('loading');
  const [goneText, setGoneText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [typing, setTyping] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  // Each line arrives after the «يكتب…» dots, like the signup chat.
  const say = (texts: string[], then?: () => void) => {
    let delay = 0;
    setTyping(true);
    texts.forEach((text, index) => {
      // Typing time grows with the message, like someone really writing it.
      delay += Math.min(2600, 700 + text.length * 30) + (index === 0 ? 0 : 350);
      window.setTimeout(() => {
        setMessages(items => [...items, { from: 'bot', text }]);
        if (index === texts.length - 1) { setTyping(false); then?.(); }
      }, delay);
    });
  };
  const me = (text: string) => setMessages(items => [...items, { from: 'me', text }]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [messages, typing, mode]);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return; started.current = true;
    giftCall<{ pageData?: PageData; claimed?: boolean }>({ action: 'open', token }).then(result => {
      if (result.claimed || !result.pageData) { setGoneText('هذي الصفحة استُلمت من قبل. إذا كانت لك، سجّل الدخول ببريدك.'); setMode('gone'); return; }
      setPage(mergeWithDefaults(result.pageData));
      setSlug(cleanLinkName(readableArabicSlug(result.pageData.name || '')));
      setMode('intro');
      window.setTimeout(() => {
        setMode('chat');
        say([
          'حيّاك، مرحبا ألف 👋',
          'جهّزنا لك صفحة خاصة لك يا طويل العمر ✨',
          'وإذا ما عجبك تصميمنا 💔 لا تشيل هم، يمديك تعدّل كل شيء بعدين على راحتك 🫡',
          'باقي لنا شيئين بس:',
          '**اختر اسم الرابط** 🔗',
        ], () => setMode('slug'));
      }, 3200);
    }).catch(problem => { setGoneText(problem instanceof Error ? problem.message : 'هذا الرابط لم يعد متاحًا.'); setMode('gone'); });
  }, [token]);

  // The address: format at once, availability from the server.
  const [slug, setSlug] = useState('');
  const [slugState, setSlugState] = useState<{ name: string; status: 'checking' | 'available' | 'unavailable' | 'error'; reason?: string }>({ name: '', status: 'checking' });
  const [slugOptions, setSlugOptions] = useState<string[]>([]);
  const slugFormatOk = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(slug) && slug.length >= 3;
  const slugReady = slugFormatOk && slugState.name === slug && slugState.status === 'available';
  useEffect(() => {
    if (mode !== 'slug' || !slugFormatOk) return;
    let live = true; const controller = new AbortController();
    setSlugState({ name: slug, status: 'checking' }); setSlugOptions([]);
    const timer = setTimeout(() => { checkUsername(slug, controller.signal).then(result => {
      if (!live) return;
      setSlugState({ name: slug, status: result.available ? 'available' : 'unavailable', reason: result.reason || undefined });
      if (!result.available) findAvailableLinks(linkCandidates(slug, '', result.status), candidate => checkUsername(candidate, controller.signal)).then(options => { if (live) setSlugOptions(options.slice(0, 3)); }).catch(() => {});
    }).catch(() => { if (live) setSlugState({ name: slug, status: 'error', reason: 'تعذر التحقق، جرّب مرة ثانية.' }); }); }, 400);
    return () => { live = false; clearTimeout(timer); controller.abort(); };
  }, [slug, mode, slugFormatOk]);
  const chooseSlug = () => {
    if (!slugReady) return;
    (document.activeElement as HTMLElement | null)?.blur();
    me(`${slug}.onwan.link`); setMode('chat');
    say(['**وش بريدك؟** ✉️', 'عشان تقدر تدخل وتعدّل صفحتك من أي جهاز.'], () => setMode('email'));
  };

  // The email, then a 4-digit code: claiming creates the account.
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(0);
  useEffect(() => { if (!wait) return; const timer = window.setTimeout(() => setWait(value => Math.max(0, value - 1)), 1000); return () => window.clearTimeout(timer); }, [wait]);
  const sendCode = async () => {
    const value = email.trim().toLowerCase().replace(/\s+/g, '');
    if (!isValidEmailAddress(value)) { setError('البريد ناقص شيء، تأكد منه.\nمثال: name@gmail.com'); return; }
    setBusy(true); setError('');
    try {
      const result = await giftCall<{ retryAfter: number }>({ action: 'sendCode', token, email: value });
      if (mode === 'email') me(value);
      setEmail(value); setWait(result.retryAfter); setCode(''); setMode('code');
      (document.activeElement as HTMLElement | null)?.blur();
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'ما قدرنا نرسل الرمز.'); }
    finally { setBusy(false); }
  };
  const claim = async (typed: string) => {
    setBusy(true); setError('');
    try {
      const result = await giftCall<{ token: string }>({ action: 'claim', token, email, code: typed, username: slug });
      setSessionToken(result.token);
      setMode('done');
      say(['تم، صفحتك صارت جاهزة 🎉']);
    } catch (problem) {
      const failure = problem as Error & { code?: string };
      if (failure.code?.startsWith('username_')) { setMode('slug'); setSlugState({ name: slug, status: 'unavailable', reason: failure.message }); setMessages(items => [...items, { from: 'bot', text: failure.message }]); return; }
      setError(failure.message || 'ما قدرنا نكمل، جرّب مرة ثانية.'); setCode('');
    } finally { setBusy(false); }
  };

  if (mode === 'loading') return <div className="creation-chat" dir="rtl" />;
  if (mode === 'gone' || !page) return <div className="creation-chat" dir="rtl" style={{ display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
    <div><div style={{ fontSize: 44 }}>🎁</div><p style={{ fontSize: 18, fontWeight: 800, marginTop: 12, whiteSpace: 'pre-line' }}>{goneText}</p>
      <a href="/login" className="creation-chat__bio-go" style={{ display: 'inline-block', marginTop: 16, padding: '12px 22px' }}>تسجيل الدخول</a></div>
  </div>;

  const wall = page.wallpaper?.type === 'image' || page.wallpaper?.type === 'video' ? '#111' : page.wallpaper?.value || '#111';

  return <div className={`creation-chat${mode === 'intro' ? ' is-finale' : ''}`} dir="rtl">
    <section className="creation-chat__stage" aria-label="معاينة صفحتك">
      {/* The address step shows the browser's search bar, like the signup chat. */}
      <div className={`creation-chat__phone${mode === 'slug' ? ' is-browser' : ''}`}>
        {mode === 'slug' ? <div className="creation-chat__browser" dir="ltr" aria-hidden="true">
          <span className="creation-chat__browser-label">Suggestions</span>
          <span className="creation-chat__browser-row"><Search size={14} /><span>{slug || 'yourname'}.onwan.link</span></span>
          <span className="creation-chat__browser-bar"><span className="creation-chat__browser-field"><span>{slug || 'yourname'}.onwan.link</span><i className="creation-chat__browser-caret" /><b>✕</b></span><span className="creation-chat__browser-close">✕</span></span>
        </div> : <PhonePreview data={page} interactive={false} />}
      </div>
    </section>
    <section className="creation-chat__sheet" aria-label="المحادثة">
      <div ref={list} className="creation-chat__messages" role="log" aria-live="polite">
        {messages.map((message, index) => <p key={index} className={`creation-chat__bubble is-${message.from}`}>
          {message.text.split(/\*\*(.+?)\*\*/).map((part, i) => i % 2 ? <strong key={i} className="creation-chat__ask">{part}</strong> : part)}
        </p>)}
        {typing && <p className="creation-chat__bubble is-bot creation-chat__dots" aria-label="يكتب…"><span /><span /><span /></p>}

        {mode === 'slug' && <form className="creation-chat__bio-card creation-chat__slug" onSubmit={event => { event.preventDefault(); chooseSlug(); }}>
          <label className="creation-chat__slug-box" dir="ltr" data-state={!slug ? '' : !slugFormatOk ? 'bad' : slugReady ? 'ok' : slugState.name === slug && slugState.status !== 'checking' ? 'bad' : ''}>
            <input value={slug} aria-label="رابط صفحتك" placeholder="yourname" maxLength={30} autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="url" enterKeyHint="next" onChange={event => setSlug(event.target.value.toLowerCase().replace(/\s+/g, ''))} />
            <span>.onwan.link</span>
          </label>
          <p role="status" className={`creation-chat__slug-status${slug && !slugFormatOk || slugState.name === slug && (slugState.status === 'unavailable' || slugState.status === 'error') ? ' is-bad' : slugReady ? ' is-ok' : ''}`}>
            {!slug ? 'اكتب اسم الرابط' : !slugFormatOk ? 'استخدم حروفًا إنجليزية أو أرقامًا، من 3 خانات على الأقل' : slugState.name !== slug || slugState.status === 'checking' ? 'نتأكد إنه متاح…' : slugReady ? '✓ الرابط متاح' : slugState.reason || 'الرابط مأخوذ'}
          </p>
          {slugOptions.length > 0 && slugState.name === slug && slugState.status === 'unavailable' && <div className="creation-chat__slug-options">{slugOptions.map(option => <button type="button" key={option} dir="ltr" onClick={() => setSlug(option)}>{option}</button>)}</div>}
          <button type="submit" className="creation-chat__bio-go" disabled={!slugReady}>التالي</button>
        </form>}

        {mode === 'email' && <form className="creation-chat__bio-card creation-chat__slug" onSubmit={event => { event.preventDefault(); void sendCode(); }}>
          <label className="creation-chat__slug-box" dir="ltr">
            <input type="email" value={email} aria-label="بريدك" placeholder="name@gmail.com" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" enterKeyHint="send" onChange={event => { setEmail(event.target.value); setError(''); }} />
          </label>
          {error && <p role="alert" className="creation-chat__error" style={{ whiteSpace: 'pre-line' }}>{error}</p>}
          <button type="submit" className="creation-chat__bio-go" disabled={busy || !email.trim()}>{busy ? 'نرسل الرمز…' : 'التالي'}</button>
        </form>}

        {mode === 'code' && <div className="creation-chat__bio-card creation-chat__code">
          <p className="creation-chat__code-note">{busy ? 'لحظة، نجهّز صفحتك باسمك…' : <>أدخل الرمز المرسل إلى <bdi dir="ltr">{email}</bdi> 📩</>}</p>
          <VerificationCodeInput value={code} autoFocus disabled={busy} invalid={Boolean(error)} onChange={value => { setCode(value); setError(''); if (value.length === 4 && value !== code) void claim(value); }} />
          {error && <p role="alert" className="creation-chat__error">{error}</p>}
          <div className="creation-chat__code-row">
            <button type="button" disabled={busy || wait > 0} onClick={() => void sendCode()}>{wait > 0 ? `إعادة الإرسال بعد ${wait} ثانية` : 'إعادة إرسال الرمز'}</button>
            <button type="button" disabled={busy} onClick={() => { setError(''); setCode(''); setMode('email'); }}>تغيير البريد</button>
          </div>
        </div>}

        {mode === 'done' && !typing && <div className="creation-chat__bio-card">
          <button type="button" className="creation-chat__bio-go" onClick={() => { window.location.href = '/builder?welcome=1'; }}>ادخل صفحتك</button>
        </div>}
      </div>
    </section>
    {mode === 'intro' && <div className="creation-chat__finale" style={{ background: wall, color: page.theme?.textColor || '#fff' }} role="status">
      <h2 className="creation-chat__finale-title"><span>نجهّز صفحتك ✨</span><span>لحظات…</span></h2>
      <div className="creation-chat__finale-phone"><div className="creation-chat__finale-tilt" style={{ background: wall }}><PhonePreview data={page} interactive={false} /></div></div>
    </div>}
  </div>;
}
