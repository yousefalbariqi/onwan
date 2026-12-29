import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router';
import { Lock, ShoppingBag, Truck, X, Zap } from 'lucide-react';
import { openGeidea } from '../lib/geideaPopup';
import { checkCustomer, needsShipping, storeProduct, type StoreCustomer, type StoreErrors } from '../../../shared/store';
import { ROOT_DOMAIN } from '../lib/site';
import { ManyNote, PayMarks, Stepper, Totals } from './Store';
import { amount, keepOrderKey, Money, PRODUCT_COPY, Shot, storeCall, StoreError, useShop } from './shop';

const FORM_KEY = 'onwan_store_form';
const EMPTY: StoreCustomer = { name: '', phone: '', email: '', city: '', district: '', address: '', note: '' };
const ORDER: (keyof StoreCustomer)[] = ['name', 'phone', 'email', 'city', 'district', 'address', 'note'];
type Started = { orderId: string; key: string; sessionId: string; scriptUrl: string; checkoutUrl?: string };

// What was typed survives a cancelled payment in this tab, and is gone when it closes.
function saved(): StoreCustomer { try { return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(FORM_KEY) ?? '{}') }; } catch { return EMPTY; } }

export function StoreCheckout() {
  const { catalog, lines, totals, reload, setQuantity } = useShop();
  const [form, setForm] = useState(saved);
  const [errors, setErrors] = useState<StoreErrors>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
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
    setBusy(true);
    try {
      const started = await storeCall<Started>({ action: 'checkout', lines, customer: form, expectedTotal: totals.total });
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
    }
  };

  return <form className="st-wrap st-checkout" onSubmit={pay} noValidate>
    <h1>إتمام الطلب</h1>
    <div className="st-checkout__form">
      <fieldset disabled={busy}><legend>بياناتك</legend>
        {field('name', 'الاسم الكامل', { autoComplete: 'name' })}
        <div className="st-two">{field('phone', 'رقم الجوال', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', dir: 'ltr', placeholder: '05xxxxxxxx' })}
          {field('email', 'البريد الإلكتروني', { type: 'email', autoComplete: 'email', dir: 'ltr', placeholder: 'name@example.com' })}</div>
        <p className="st-hint">نرسل رمز التفعيل على بريدك، فتأكد منه.</p>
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
        <div><b>{storeProduct(line.id)!.name}</b><Stepper id={line.id} value={line.quantity} min={0} onChange={value => { if (!busy) setQuantity(line.id, value); }} /><ManyNote id={line.id} quantity={line.quantity} /></div>
        {price != null && <Money value={price * line.quantity} />}</li>; })}</ul>
      <Totals />
      {catalog && !totals && <p className="st-error" role="alert">أحد المنتجات غير متاح الآن. ارجع للسلة واحذفه.</p>}
      {problem && <p className="st-error" role="alert">{problem}</p>}
      <button className="st-btn is-accent is-wide" disabled={busy || !totals || !catalog?.open}><Lock size={18} aria-hidden="true" />{busy ? 'نفتح صفحة الدفع…' : totals ? `ادفع ${amount(totals.total)} ريال` : 'ادفع'}</button>
      <PayMarks />
      <p className="st-hint">تنتقل لصفحة جيديا الآمنة لإدخال بطاقتك. بالدفع توافق على <a href={`https://${ROOT_DOMAIN}/terms`} target="_blank" rel="noopener">الشروط</a> و<a href={`https://${ROOT_DOMAIN}/refund`} target="_blank" rel="noopener">سياسة الاسترجاع</a>.</p>
    </aside>
    <dialog ref={sheet} className="st-gateway" aria-label="الدفع" onClose={() => { setGateway(false); setBusy(false); }}>
      <button type="button" onClick={() => sheet.current?.close()} aria-label="إلغاء الدفع"><X size={22} /></button>{gateway && <div id="geidea-checkout" />}
    </dialog>
  </form>;
}
