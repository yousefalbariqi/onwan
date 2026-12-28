import { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, Gift } from 'lucide-react';
import { OnwanMark } from '../components/OnwanLogo';
import { BRAND_PATHS } from '../lib/brandIcons';
// Thmanyah: local preview only until its owner permits web use; Cairo elsewhere.
import { fontCss } from '../partner/PartnerPublic';
import { signupWithCode, signupWithoutCode } from '../lib/activation';
import { CODE_WHATSAPP } from '../lib/site';
import { ACTIVATION_LENGTH, cleanActivationCode, formatActivationCode } from '../../../shared/activationCode';
import '../../styles/code-entry.css';

// code.onwan.link (owner, 28 Dec 2026): a buyer from the Salla shop enters the
// code they received, then builds the page in the usual chat with nothing to pay.
const OFFER_AFTER = 4;
const WHATSAPP = `https://wa.me/${CODE_WHATSAPP}?text=${encodeURIComponent('مرحبًا، أحتاج مساعدة في رمز اشتراك عنوان.')}`;

function WhatsAppIcon({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={BRAND_PATHS.whatsapp} /></svg>;
}

export default function CodeEntry() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [misses, setMisses] = useState(0);
  const [locked, setLocked] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const full = code.length === ACTIVATION_LENGTH;
  const offer = locked || misses >= OFFER_AFTER;

  useEffect(() => {
    document.title = 'رمز الاشتراك | عنوان';
    // The browser's own bars and the space behind a pull take the page's colour.
    const meta = document.querySelector('meta[name="theme-color"]');
    const was = meta?.getAttribute('content') ?? '#ffffff';
    meta?.setAttribute('content', '#0b0b0c'); document.documentElement.classList.add('is-code-entry');
    return () => { meta?.setAttribute('content', was); document.documentElement.classList.remove('is-code-entry'); };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!full) { setError(`الرمز ${ACTIVATION_LENGTH} خانات، حروف وأرقام.`); field.current?.focus(); return; }
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/gift', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'checkCode', code }) });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.ok) { window.location.assign(signupWithCode(code, result.started)); return; }
      if (result.code === 'activation_invalid' || result.code === 'activation_used') setMisses(value => value + 1);
      setLocked(result.code === 'activation_locked');
      setError(result.error || 'تعذر التحقق من الرمز، جرّب مرة ثانية.');
      field.current?.focus();
    } catch { setError('ما قدرنا نتصل. تأكد من الإنترنت وجرّب مرة ثانية.'); }
    setBusy(false);
  };

  return <div className="code-entry" dir="rtl">
    <style>{fontCss}</style>
    <main className="code-entry__card">
      <div className="code-entry__logo"><OnwanMark className="code-entry__mark" /><span>عنوان</span></div>
      {!offer && <Gift className="code-entry__gift" size={52} strokeWidth={1.6} aria-hidden="true" />}
      <h1 className={offer ? 'is-close' : undefined}>مرحبًا بك في عنوان</h1>
      <p className="code-entry__lead">خطوات بسيطة ويصبح عنوانك جاهزًا</p>
      <form onSubmit={submit} noValidate>
        <label htmlFor={`${id}-code`}>رمز الاشتراك</label>
        <input ref={field} id={`${id}-code`} dir="ltr" value={formatActivationCode(code)} placeholder="XXX-XXX"
          onChange={event => { setCode(cleanActivationCode(event.target.value).slice(0, ACTIVATION_LENGTH)); setError(''); }}
          aria-invalid={Boolean(error)} aria-describedby={`${id}-note`} autoCapitalize="characters" autoComplete="one-time-code" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
        <p id={`${id}-note`} className={`code-entry__note${error ? ' is-error' : ''}`} role={error ? 'alert' : undefined}>{error || 'الرمز الذي استلمته بعد الشراء من سلة'}</p>
        <button type="submit" className="code-entry__go" disabled={busy}>{busy ? 'نتحقق من الرمز…' : misses ? 'جرّب مرة ثانية' : 'متابعة'}</button>
      </form>
      {offer && <section className="code-entry__offer">
        <h2>ما عندك رمز؟</h2>
        <p>صمّم صفحتك الآن، وادفع عند التفعيل.</p>
        <a href={signupWithoutCode()}>أكمل بدون رمز</a>
      </section>}
      <a className="code-entry__help" href={WHATSAPP} target="_blank" rel="noopener noreferrer">
        <span className="code-entry__help-icon"><WhatsAppIcon size={20} /></span>
        <span><b>تحتاج مساعدة؟</b><small>راسلنا على الواتساب</small></span>
        <ChevronLeft size={18} aria-hidden="true" />
      </a>
    </main>
    <a className="code-entry__float" href={WHATSAPP} target="_blank" rel="noopener noreferrer" aria-label="تواصل معنا على الواتساب"><WhatsAppIcon size={28} /></a>
  </div>;
}
