import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { ArrowLeft, Check, Copy, Truck, X } from 'lucide-react';
import { CODE_HOST, isStoreHost } from '../lib/site';
import { keepOrderKey, Money, orderKey, storeCall, useShop } from './shop';

type Status = {
  state: 'pending' | 'failed' | 'preparing' | 'ready'; number: string; test: boolean; private: boolean; reason?: string | null;
  items?: { id: string; name: string; quantity: number }[]; shipping?: number; total?: number; email?: string; emailed?: boolean; needsShipping?: boolean; shippingStatus?: string; tracking?: string | null; codes?: string[];
};
const SHIPPING: Record<string, string> = { preparing: 'نجهّز بطاقتك', shipped: 'بطاقتك في الطريق', delivered: 'وصلت بطاقتك' };

export function StoreOrder() {
  const [params] = useSearchParams(); const { hash } = useLocation(); const { clear } = useShop();
  const id = params.get('id') ?? '';
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState(''); const [retry, setRetry] = useState(0); const [copied, setCopied] = useState('');
  // The email's link carries the key after #, which browsers never send to a server. Keep it, then hide it.
  useEffect(() => { if (id && hash.length > 10) { keepOrderKey(id, hash.slice(1)); window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); } }, [id, hash]);

  useEffect(() => {
    let live = true, checks = 0; let timer: ReturnType<typeof setTimeout> | undefined;
    // Geidea adds orderId (the text "null" when no order was made) and responseCode.
    const raw = params.get('orderId') ?? params.get('orderid'); const geideaOrderId = raw && raw !== 'null' && raw !== 'undefined' ? raw : undefined;
    const code = params.get('responseCode');
    if (!geideaOrderId && code && code !== '000') { setStatus({ state: 'failed', number: '', test: false, private: true, reason: code === '073' ? 'أُلغيت عملية الدفع. لم يُخصم أي مبلغ.' : 'لم تكتمل عملية الدفع. لم يُخصم أي مبلغ.' }); return; }
    async function check() {
      try {
        const result = await storeCall<Status>({ action: 'status', id, key: orderKey(id) || hash.slice(1), geideaOrderId });
        if (!live) return;
        setStatus(result); setError('');
        if (result.state === 'ready' || result.state === 'preparing') clear();
        if ((result.state === 'pending' || result.state === 'preparing') && ++checks < 30) timer = setTimeout(check, checks <= 15 ? 1000 : 5000);
      } catch (problem) { if (live) setError((problem as Error).message); }
    }
    void check(); return () => { live = false; clearTimeout(timer); };
  }, [id, params, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  const copy = async (code: string) => { try { await navigator.clipboard.writeText(code); setCopied(code); setTimeout(() => setCopied(''), 1600); } catch { /* the code stays on screen to copy by hand */ } };
  const activate = isStoreHost() ? `https://${CODE_HOST}` : '/code';

  if (error) return <div className="st-wrap st-blank"><h1>تعذر عرض الطلب</h1><p role="alert">{error}</p><button type="button" className="st-btn is-accent" onClick={() => setRetry(value => value + 1)}>إعادة المحاولة</button></div>;
  if (!status || status.state === 'pending') return <div className="st-wrap st-blank" role="status"><i className="st-spin" /><h1>نؤكد دفعتك</h1><p>لحظات ويظهر رمز التفعيل. لا تدفع مرة ثانية.</p>{status && <button type="button" className="st-btn is-line" onClick={() => setRetry(value => value + 1)}>تحقق مجددًا</button>}</div>;
  if (status.state === 'failed') return <div className="st-wrap st-blank"><i className="st-mark is-bad"><X size={38} /></i><h1>لم يكتمل الدفع</h1><p>{status.reason || 'لم يُخصم أي مبلغ.'} سلتك محفوظة.</p><Link to="/checkout" className="st-btn is-accent">حاول مرة ثانية</Link></div>;
  if (status.state === 'preparing') return <div className="st-wrap st-blank" role="status"><i className="st-spin" /><h1>وصلت دفعتك</h1><p>نجهّز رمز التفعيل الآن، ونرسله على بريدك. رقم طلبك <bdi>{status.number}</bdi>.</p></div>;

  const many = (status.codes?.length ?? 0) > 1;
  return <div className="st-wrap st-done">
    <i className="st-mark"><Check size={40} /></i>
    <h1>تم الدفع، شكرًا لك</h1>
    <p>طلبك رقم <b><bdi>{status.number}</bdi></b>{status.test && ' (عملية تجريبية)'}</p>
    {status.private ? <p className="st-note">أرسلنا رمز التفعيل وتفاصيل الطلب على بريدك. افتح الطلب من الرابط الموجود فيه.</p> : <>
      {status.needsShipping && status.shippingStatus === 'preparing' && <p className="st-note is-todo"><Truck size={22} aria-hidden="true" /><span><b>{many ? 'بطاقاتك تنتظر تفعيل صفحاتها' : 'بطاقتك تنتظر تفعيل صفحتك'}</b> أدخل {many ? 'كل رمز' : 'الرمز'} وجهّز الصفحة، وبعدها نربط البطاقة ونشحنها لك.</span></p>}
      <section className="st-codes"><h2>{many ? 'رموز التفعيل، رمز لكل بطاقة' : 'رمز التفعيل'}</h2>
        {status.codes?.map(code => <button key={code} type="button" onClick={() => void copy(code)} aria-label={`نسخ الرمز ${code}`}><b dir="ltr">{code}</b><span>{copied === code ? <><Check size={17} />نُسخ</> : <><Copy size={17} />نسخ</>}</span></button>)}
        <a className="st-btn is-accent is-wide" href={activate}>فعّل صفحتك الآن<ArrowLeft size={19} /></a>
        <p>{status.emailed ? <>أرسلنا نسخة على <bdi>{status.email}</bdi></> : <>نرسل نسخة على <bdi>{status.email}</bdi>. احفظ الرمز عندك أيضًا.</>}</p>
      </section>
      {status.needsShipping && status.shippingStatus !== 'preparing' && <p className="st-note"><Truck size={22} aria-hidden="true" /><span><b>{SHIPPING[status.shippingStatus ?? ''] ?? 'نجهّز بطاقتك'}</b>{status.tracking && <> رقم التتبع: <bdi>{status.tracking}</bdi></>}</span></p>}
      <dl className="st-totals">{status.items?.map(item => <div key={item.id}><dt>{item.name}</dt><dd>{item.quantity > 1 ? `× ${item.quantity}` : <Check size={18} aria-label="بطاقة واحدة" />}</dd></div>)}<div className="is-total"><dt>المدفوع</dt><dd><Money value={status.total ?? 0} /></dd></div></dl>
    </>}
    <Link to="/" className="st-more">العودة للمتجر</Link>
  </div>;
}
