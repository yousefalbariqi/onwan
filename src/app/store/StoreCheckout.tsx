import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router';
import { Check, Lock, ShoppingBag, Truck, X, Zap } from 'lucide-react';
import { openGeidea } from '../lib/geideaPopup';
import { checkCustomer, needsShipping, storeProduct, type StoreCustomer, type StoreErrors } from '../../../shared/store';
import { VerificationCodeInput } from '../components/VerificationCodeInput';
import { signupWithOrder } from '../lib/activation';
import { ROOT_DOMAIN } from '../lib/site';
import { PayMarks, Totals } from './Store';
import { amount, keepOrderKey, Money, PRODUCT_COPY, Shot, storeCall, StoreError, useShop } from './shop';

const FORM_KEY = 'onwan_store_form', PROOF_KEY = 'onwan_store_proof';
const EMPTY: StoreCustomer = { name: '', phone: '', email: '', city: '', district: '', address: '', note: '' };
const ORDER: (keyof StoreCustomer)[] = ['name', 'phone', 'email', 'city', 'district', 'address', 'note'];
type Started = { orderId: string; key: string; sessionId: string; scriptUrl: string; checkoutUrl?: string };

// What was typed survives a cancelled payment in this tab, and is gone when it closes.
function saved(): StoreCustomer { try { return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(FORM_KEY) ?? '{}') }; } catch { return EMPTY; } }

// The email is proved once, before the payment (owner, 30 Dec 2026); nothing after it asks again.
type Proof = { email: string; token: string };
const mailOf = (form: StoreCustomer) => form.email.trim().toLowerCase();
function savedProof(): Proof | null { try { return JSON.parse(sessionStorage.getItem(PROOF_KEY) ?? 'null'); } catch { return null; } }
// Geidea shows its Apple Pay button only where the browser offers it. Pages opened inside other apps often do not.
const applePayBlocked = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)) && !('ApplePaySession' in window);
type Checked = { state: 'ready'; token: string } | { state: 'subscribed' } | { state: 'paid'; order: { id: string; key: string } };

function EmailCheck({ email, wait: first, onProved, onClose }: { email: string; wait: number; onProved: (token: string) => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [code, setCode] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [wait, setWait] = useState(first); const [found, setFound] = useState<Checked | null>(null);
  useEffect(() => { const dialog = box.current!; if (!dialog.open) dialog.showModal(); dialog.querySelector('input')?.focus(); }, []);
  useEffect(() => { if (!wait) return; const timer = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(timer); }, [wait]);
  const check = async (value: string) => {
    setCode(value); setError('');
    if (value.length !== 4 || busy) return;
    setBusy(true);
    try {
      const result = await storeCall<Checked>({ action: 'email-verify', email, code: value });
      setFound(result); if (result.state === 'ready') setTimeout(() => onProved(result.token), 450);
    } catch (problem) { setError((problem as Error).message); setCode(''); } finally { setBusy(false); }
  };
  const again = async () => {
    setBusy(true); setError('');
    try { setWait((await storeCall<{ retryAfter: number }>({ action: 'email-send', email })).retryAfter); setCode(''); } catch (problem) { setError((problem as Error).message); } finally { setBusy(false); }
  };
  return <dialog ref={box} className="st-verify" aria-labelledby="st-verify-title" onClose={onClose}>
    <button type="button" className="st-verify__x" onClick={() => box.current?.close()} aria-label="إغلاق"><X size={22} /></button>
    {found?.state === 'paid' ? <><h2 id="st-verify-title">عندك بطاقة مدفوعة</h2><p>ما تحتاج تدفع مرة ثانية. كمّل صفحتك من حيث وقفت.</p><a className="st-btn is-accent is-wide" href={signupWithOrder(found.order.id, found.order.key)}>كمّل صفحتك</a></>
      : found?.state === 'subscribed' ? <><h2 id="st-verify-title">عندك صفحة على هذا البريد</h2><p>ما خصمنا منك شيء. ادخل حسابك لتعديل صفحتك أو تجديدها، أو اشترِ ببريد ثاني.</p><a className="st-btn is-accent is-wide" href={`https://${ROOT_DOMAIN}/login?email=${encodeURIComponent(email)}`}>ادخل حسابك</a><button type="button" className="st-verify__link" onClick={() => box.current?.close()}>استخدم بريد ثاني</button></>
      : <><h2 id="st-verify-title">أكّد بريدك</h2><p>أرسلنا رمزًا من 4 أرقام على <bdi dir="ltr">{email}</bdi></p>
        <VerificationCodeInput value={code} onChange={value => void check(value)} invalid={Boolean(error)} success={found?.state === 'ready'} disabled={busy || Boolean(found)} describedBy="st-verify-error" autoFocus />
        <p id="st-verify-error" className="st-error" role="alert">{error}</p>
        <div className="st-verify__row"><button type="button" className="st-verify__link" disabled={busy || wait > 0} onClick={() => void again()}>{wait > 0 ? <>إعادة الإرسال بعد <bdi>{wait}</bdi> ثانية</> : 'أرسل رمزًا جديدًا'}</button><button type="button" className="st-verify__link" onClick={() => box.current?.close()}>تعديل البريد</button></div></>}
  </dialog>;
}

export function StoreCheckout() {
  const { catalog, lines, totals, reload, remove } = useShop();
  const [form, setForm] = useState(saved);
  const [errors, setErrors] = useState<StoreErrors>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [proof, setProof] = useState(savedProof);
  const [asking, setAsking] = useState<{ email: string; wait: number } | null>(null);
  const [gateway, setGateway] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);
  const id = useId(); const navigate = useNavigate();
  const shipping = needsShipping(lines);
  useEffect(() => { try { sessionStorage.setItem(FORM_KEY, JSON.stringify(form)); } catch { /* private window */ } }, [form]);
  // Coming back from Geidea with the browser's back button must not leave the button waiting.
  useEffect(() => { const back = (event: PageTransitionEvent) => { if (event.persisted) setBusy(false); }; window.addEventListener('pageshow', back); return () => window.removeEventListener('pageshow', back); }, []);

  if (!lines.length) return <div className="st-wrap st-blank"><ShoppingBag size={48} strokeWidth={1.4} /><h1>سلتك فارغة</h1><Link to="/#cards" className="st-btn is-accent">اختر بطاقتك</Link></div>;

  const field = (key: keyof StoreCustomer, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <div className={`st-field${errors[key] ? ' is-bad' : ''}`}>
    <label htmlFor={`${id}-${key}`}>{label}</label>
    <input id={`${id}-${key}`} value={form[key]} {...props} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `${id}-${key}-e` : undefined}
      onChange={event => { setForm({ ...form, [key]: event.target.value }); setErrors({ ...errors, [key]: undefined }); }}
      onBlur={() => { if (form[key].trim()) setErrors(old => ({ ...old, [key]: checkCustomer(form, shipping)[key] })); }} />
    {errors[key] && <p id={`${id}-${key}-e`}>{errors[key]}</p>}
  </div>;

  const pay = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !totals) return;
    const wrong = checkCustomer(form, shipping); setErrors(wrong); setProblem('');
    const first = ORDER.find(key => wrong[key]);
    if (first) { document.getElementById(`${id}-${first}`)?.focus(); return; }
    const email = mailOf(form);
    if (proof?.email === email) { await open(proof.token); return; }
    setBusy(true);
    try { setAsking({ email, wait: (await storeCall<{ retryAfter: number }>({ action: 'email-send', email })).retryAfter }); }
    catch (error) { setProblem((error as Error).message); }
    setBusy(false);
  };
  const keep = (next: Proof | null) => { setProof(next); try { if (next) sessionStorage.setItem(PROOF_KEY, JSON.stringify(next)); else sessionStorage.removeItem(PROOF_KEY); } catch { /* private window */ } };
  const open = async (emailToken: string) => {
    if (!totals) return;
    setBusy(true);
    try {
      const started = await storeCall<Started>({ action: 'checkout', lines, customer: form, emailToken, expectedTotal: totals.total });
      keepOrderKey(started.orderId, started.key);
      if (started.checkoutUrl) {
        const target = new URL(started.checkoutUrl);
        if (target.protocol !== 'https:' || !target.hostname.endsWith('geidea.net')) throw new Error('تعذر فتح رابط دفع آمن.');
        window.location.assign(target.href); return;
      }
      // Geidea looks for its container at once, so it must be on the page before the form starts.
      flushSync(() => setGateway(true)); sheet.current?.showModal();
      await openGeidea(started.scriptUrl, started.sessionId, geideaId => navigate(`/order?id=${started.orderId}${geideaId ? `&orderId=${encodeURIComponent(geideaId)}` : ''}`), message => { sheet.current?.close(); setProblem(message); }, 'geidea-checkout');
    } catch (error) {
      sheet.current?.close();
      setProblem((error as Error).message); setBusy(false);
      if (error instanceof StoreError && (error.code === 'price_changed' || error.code === 'unavailable')) void reload();
      // The proof is short-lived, and what the email holds may have changed: the next press checks it again.
      if (error instanceof StoreError && ['email_unverified', 'already_paid', 'already_subscribed'].includes(error.code ?? '')) keep(null);
    }
  };

  return <form className="st-wrap st-checkout" onSubmit={pay} noValidate>
    <h1>إتمام الطلب</h1>
    <div className="st-checkout__form">
      <fieldset disabled={busy}><legend>بياناتك</legend>
        {field('name', 'الاسم الكامل', { autoComplete: 'name' })}
        <div className="st-two">{field('phone', 'رقم الجوال', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', dir: 'ltr', placeholder: '05xxxxxxxx' })}
          {field('email', 'البريد الإلكتروني', { type: 'email', autoComplete: 'email', dir: 'ltr', placeholder: 'name@example.com' })}</div>
        {form.email && proof?.email === mailOf(form) ? <p className="st-hint is-ok"><Check size={17} aria-hidden="true" />تم تأكيد بريدك</p> : <p className="st-hint">نؤكد بريدك برمز قبل الدفع، وبه ترجع لصفحتك متى ما تبي.</p>}
      </fieldset>
      {shipping ? <fieldset disabled={busy}><legend>عنوان الشحن</legend>
        <div className="st-two">{field('city', 'المدينة', { autoComplete: 'address-level2' })}{field('district', 'الحي', { autoComplete: 'address-level3' })}</div>
        {field('address', 'الشارع ورقم المبنى، أو العنوان الوطني المختصر', { autoComplete: 'street-address' })}
        {field('note', 'ملاحظة للتوصيل (اختياري)', { maxLength: 300 })}
        <p className="st-note"><Truck size={21} aria-hidden="true" />{PRODUCT_COPY['nfc-card'].delivery}</p>
      </fieldset> : <p className="st-note"><Zap size={21} aria-hidden="true" />{PRODUCT_COPY['wallet-card'].delivery}</p>}
    </div>
    <aside className="st-summary" aria-label="ملخص الطلب"><h2>طلبك</h2>
      <ul>{lines.map(line => { const price = catalog?.products.find(item => item.id === line.id)?.price; return <li key={line.id}>
        <span className={`st-thumb is-${line.id}`}><Shot name={PRODUCT_COPY[line.id].images[0].src} alt="" sizes="72px" /></span>
        <div><b>{storeProduct(line.id)!.name}</b><button type="button" className="st-remove" disabled={busy} onClick={() => remove(line.id)}>حذف</button></div>
        {price != null && <Money value={price} />}</li>; })}</ul>
      <Totals />
      {catalog && !totals && <p className="st-error" role="alert">أحد المنتجات غير متاح الآن. ارجع للسلة واحذفه.</p>}
      {problem && <p className="st-error" role="alert">{problem}</p>}
      <button className="st-btn is-accent is-wide" disabled={busy || !totals || !catalog?.open}><Lock size={18} aria-hidden="true" />{busy ? 'لحظة…' : totals ? `ادفع ${amount(totals.total)} ريال` : 'ادفع'}</button>
      <PayMarks />
      {applePayBlocked() && <p className="st-hint">ما يظهر لك Apple Pay في هذا المتصفح. افتح المتجر من Safari، أو ادفع ببطاقتك.</p>}
      <p className="st-hint">تنتقل لصفحة جيديا الآمنة لإدخال بطاقتك. بالدفع توافق على <a href={`https://${ROOT_DOMAIN}/terms`} target="_blank" rel="noopener">الشروط</a> و<a href={`https://${ROOT_DOMAIN}/refund`} target="_blank" rel="noopener">سياسة الاسترجاع</a>.</p>
    </aside>
    {asking && <EmailCheck email={asking.email} wait={asking.wait} onClose={() => setAsking(null)} onProved={token => { setAsking(null); keep({ email: asking.email, token }); void open(token); }} />}
    <dialog ref={sheet} className="st-gateway" aria-label="الدفع" onClose={() => { setGateway(false); setBusy(false); }}>
      <button type="button" onClick={() => sheet.current?.close()} aria-label="إلغاء الدفع"><X size={22} /></button>{gateway && <div id="geidea-checkout" />}
    </dialog>
  </form>;
}
