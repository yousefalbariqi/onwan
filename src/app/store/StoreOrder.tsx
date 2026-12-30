import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { ArrowLeft, Check, Clock, Truck, X } from 'lucide-react';
import { signupWithOrder } from '../lib/activation';
import { paymentVerdict } from '../lib/paymentReturn';
import { isStoreHost, ROOT_DOMAIN } from '../lib/site';
import { keepOrderKey, Money, orderKey, storeCall, useShop } from './shop';

type Status = {
  state: 'pending' | 'failed' | 'preparing' | 'ready'; number: string; test: boolean; private: boolean; reason?: string | null;
  items?: { id: string; name: string; quantity: number }[]; shipping?: number; total?: number; email?: string; emailed?: boolean; needsShipping?: boolean; shippingStatus?: string; tracking?: string | null; activated?: boolean;
};
const SHIPPING: Record<string, string> = { preparing: 'نجهّز بطاقتك', shipped: 'بطاقتك في الطريق', delivered: 'وصلت بطاقتك' };

export function StoreOrder() {
  const [params] = useSearchParams(); const { hash } = useLocation(); const { clear } = useShop();
  const id = params.get('id') ?? '';
  const [status, setStatus] = useState<Status | null>(null);
  const [unsure, setUnsure] = useState(false);
  const [error, setError] = useState(''); const [retry, setRetry] = useState(0);
  // The email's link carries the key after #, which browsers never send to a server. Keep it, then hide it.
  useEffect(() => { if (id && hash.length > 10) { keepOrderKey(id, hash.slice(1)); window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); } }, [id, hash]);

  useEffect(() => {
    setUnsure(false);
    let live = true, checks = 0; let timer: ReturnType<typeof setTimeout> | undefined;
    // Geidea adds orderId (the text "null" when no order was made) and responseCode.
    const raw = params.get('orderId') ?? params.get('orderid'); const geideaOrderId = raw && raw !== 'null' && raw !== 'undefined' ? raw : undefined;
    const code = params.get('responseCode');
    if (!geideaOrderId && code && code !== '000') { setStatus({ state: 'failed', number: '', test: false, private: true, reason: code === '073' ? 'أُلغيت عملية الدفع. لم يُخصم أي مبلغ.' : 'لم تكتمل عملية الدفع. لم يُخصم أي مبلغ.' }); return; }
    async function check() {
      try {
        const result = await storeCall<Status>({ action: 'status', id, key: orderKey(id) || hash.slice(1), geideaOrderId, refused: Boolean(code && code !== '000') });
        if (!live) return;
        const verdict = result.state === 'pending' ? paymentVerdict(code, checks + 1) : 'wait';
        setError(''); setUnsure(verdict === 'unsure');
        if (verdict === 'failed') { setStatus({ ...result, state: 'failed', reason: result.reason || 'رجعت من صفحة الدفع وجيديا ما أكدت العملية.' }); return; }
        setStatus(result);
        if (result.state === 'ready' || result.state === 'preparing') clear();
        if ((result.state === 'pending' || result.state === 'preparing') && ++checks < 30) timer = setTimeout(check, checks <= 15 ? 1000 : 5000);
      } catch (problem) { if (live) setError((problem as Error).message); }
    }
    void check(); return () => { live = false; clearTimeout(timer); };
  }, [id, params, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = `${isStoreHost() ? `https://${ROOT_DOMAIN}` : ''}/login${status?.email ? `?email=${encodeURIComponent(status.email)}` : ''}`;

  if (error) return <div className="st-wrap st-blank"><h1>تعذر عرض الطلب</h1><p role="alert">{error}</p><button type="button" className="st-btn is-accent" onClick={() => setRetry(value => value + 1)}>إعادة المحاولة</button></div>;
  if (status?.state === 'pending' && unsure) return <div className="st-wrap st-blank" role="status"><i className="st-mark is-wait"><Clock size={36} /></i><h1>ما وصلنا تأكيد من جيديا</h1>
    <p>انخصم المبلغ من حسابك؟ لا تدفع مرة ثانية، نكمل التأكد ونرسل رابط صفحتك على بريدك. ما انخصم؟ حاول مرة ثانية.</p>
    <Link to="/checkout" className="st-btn is-accent">حاول مرة ثانية</Link><button type="button" className="st-btn is-line" onClick={() => setRetry(value => value + 1)}>تحقق مجددًا</button></div>;
  if (!status || status.state === 'pending') return <div className="st-wrap st-blank" role="status"><i className="st-spin" /><h1>نؤكد دفعتك</h1><p>لحظات ونفتح لك تصميم صفحتك. لا تدفع مرة ثانية.</p>{status && <button type="button" className="st-btn is-line" onClick={() => setRetry(value => value + 1)}>تحقق مجددًا</button>}</div>;
  if (status.state === 'failed') return <div className="st-wrap st-blank"><i className="st-mark is-bad"><X size={38} /></i><h1>لم يكتمل الدفع</h1><p>{status.reason || 'لم يُخصم أي مبلغ.'} سلتك محفوظة.</p><Link to="/checkout" className="st-btn is-accent">حاول مرة ثانية</Link></div>;
  if (status.state === 'preparing') return <div className="st-wrap st-blank" role="status"><i className="st-spin" /><h1>وصلت دفعتك</h1><p>نجهّز لك صفحتك الآن، ونرسل رابطها على بريدك. رقم طلبك <bdi>{status.number}</bdi>.</p></div>;

  return <div className="st-wrap st-done">
    <i className="st-mark"><Check size={40} /></i>
    <h1>تم الدفع، شكرًا لك</h1>
    <p>طلبك رقم <b><bdi>{status.number}</bdi></b>{status.test && ' (عملية تجريبية)'}</p>
    {status.private ? <section className="st-next"><h2>باقي تصمّم صفحتك</h2><p>اضغط «كمّل صفحتك» في الرسالة اللي وصلتك، أو كمّل ببريدك من هنا.</p><a className="st-btn is-accent is-wide" href={signupWithOrder()}>كمّل صفحتك<ArrowLeft size={19} /></a></section> : <>
      {status.activated ? <section className="st-next"><h2>صفحتك جاهزة</h2><p>عدّلها وشاركها من حسابك متى ما تبي.</p><a className="st-btn is-accent is-wide" href={login}>ادخل صفحتك<ArrowLeft size={19} /></a></section>
        : <section className="st-next"><h2>باقي تصمّم صفحتك</h2>
          <p>أسئلة بسيطة، وتشوفها تنبني قدامك.{status.needsShipping && ' وبعد ما تنشرها نربط بطاقتك بها ونشحنها.'}</p>
          <a className="st-btn is-accent is-wide" href={signupWithOrder(id, orderKey(id))}>صمّم صفحتك الآن<ArrowLeft size={19} /></a>
          <small>تبي تكمل بعدين؟ {status.emailed ? 'أرسلنا الرابط على' : 'نرسل الرابط على'} <bdi>{status.email}</bdi></small>
        </section>}
      {status.needsShipping && status.shippingStatus !== 'preparing' && <p className="st-note"><Truck size={22} aria-hidden="true" /><span><b>{SHIPPING[status.shippingStatus ?? ''] ?? 'نجهّز بطاقتك'}</b>{status.tracking && <> رقم التتبع: <bdi>{status.tracking}</bdi></>}</span></p>}
      <dl className="st-totals">{status.items?.map(item => <div key={item.id}><dt>{item.name}</dt><dd>{item.quantity > 1 ? `× ${item.quantity}` : <Check size={18} aria-label="بطاقة واحدة" />}</dd></div>)}<div className="is-total"><dt>المدفوع</dt><dd><Money value={status.total ?? 0} /></dd></div></dl>
    </>}
    <Link to="/" className="st-more">العودة للمتجر</Link>
  </div>;
}
