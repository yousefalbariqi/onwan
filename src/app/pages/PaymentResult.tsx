import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Check, Copy, ExternalLink, Share2, User } from 'lucide-react';
import { accountCall } from '../lib/api';
import { usePageContext } from '../context/PageContext';
import { pageHost, pageUrl } from '../lib/site';
import { paymentVerdict } from '../lib/paymentReturn';
import '../../styles/subscription-checkout.css';
import '../../styles/pay-sheet.css';

type Result = { state: 'published' | 'published_pending_payment' | 'publication_pending' | 'failed' | 'pending'; demo: boolean; username: string | null; manualPaymentUrl?: string | null; manualInvoiceUrl?: string | null; amount?: number; reason?: string | null };
export default function PaymentResult() {
  const [params]=useSearchParams();
  if (params.has('order')) return <main className="pay-sheet" dir="rtl"><section className="pay-sheet__inner pay-sheet__result"><h1>رابط تجريبي قديم</h1><p>هذا الرابط لم يعد مدعومًا. راجع حسابك أو تواصل مع الدعم للتحقق من حالته؛ فتح الرابط لا يؤكد دفعًا.</p><Link to="/builder">الانتقال إلى لوحة التحكم</Link></section></main>;
  return <LegacyPaymentResult/>;
}
function LegacyPaymentResult() {
  const [params] = useSearchParams();
  const { isAuthenticated, loadingPage, pageData } = usePageContext();
  const cart = params.get('cart');
  const geidea = params.get('geidea');
  const free = params.get('free');
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!isAuthenticated) return;
    let live = true; let timer: ReturnType<typeof setTimeout> | undefined;
    let checks = 0;
    // Back from Geidea's full page: it adds orderId (the text "null" when no order was made) and responseCode.
    const rawOrder = params.get('orderId') ?? params.get('orderid');
    const geideaOrderId = rawOrder && rawOrder !== 'null' && rawOrder !== 'undefined' ? rawOrder : undefined;
    const code = params.get('responseCode');
    if (geidea && !geideaOrderId && code && code !== '000') {
      setResult({ state: 'failed', reason: code === '073' ? 'أُلغيت عملية الدفع. لم يُخصم أي مبلغ.' : 'لم تكتمل عملية الدفع. لم يُخصم أي مبلغ.' } as Result);
      return () => { live = false; };
    }
    async function check() {
      try {
        const response = free
          ? await accountCall<Result>('checkout.free.status')
          : geidea
          ? await accountCall<Result>('geidea.checkout.status', { order: geidea, geideaOrderId })
          : await accountCall<Result>('checkout.status', { cart });
        if (!live) return;
        setError('');
        // Refused at the bank, but Geidea still calls the order open: say so instead of waiting for good.
        if (geidea && response.state === 'pending' && paymentVerdict(code, checks + 1) === 'failed') { setResult({ ...response, state: 'failed', reason: 'رجعت من صفحة الدفع وجيديا ما أكدت العملية.' }); return; }
        setResult(response);
        // Fast at first so a paid customer sees it at once, then calmer (about 90 s in all).
        if (response.state === 'pending' && ++checks < 30) timer = setTimeout(check, checks <= 15 ? 1000 : 5000);
      } catch (problem) { if (live) setError(problem instanceof Error ? problem.message : 'تعذر تأكيد العملية.'); }
    }
    void check(); return () => { live = false; clearTimeout(timer); };
  }, [isAuthenticated, cart, geidea, free, retry]);
  const published = (result?.state === 'published' || result?.state === 'published_pending_payment') && Boolean(result.username);
  const pendingPayment = result?.state === 'published_pending_payment';
  // From the chat: once published, go straight to the editor's welcome sheet (owner, 11 Dec 2026).
  useEffect(() => { const from = params.get('from'); if (!published || (from !== 'chat' && from !== 'upgrade')) return; const timer = setTimeout(() => window.location.assign(from === 'chat' ? '/builder?welcome=1' : '/builder'), 900); return () => clearTimeout(timer); }, [published, params]);
  const url = published ? pageUrl(result!.username!) : '';
  async function copy() { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setNotice('تعذر النسخ تلقائيًا؛ يمكنك نسخ الرابط الظاهر.'); } }
  async function share() {
    if (!navigator.share) { await copy(); return; }
    try { await navigator.share({ title: 'صفحتي على عنوان', url }); }
    catch (problem) { if ((problem as Error).name !== 'AbortError') setNotice('تعذرت المشاركة؛ يمكنك نسخ الرابط.'); }
  }
  return <main className="pay-sheet" dir="rtl"><section className="pay-sheet__inner pay-sheet__result">
    {loadingPage || !result ? <>{error ? <p role="alert">{error}</p> : <><span className="pay-sheet__circle pay-sheet__circle--spin" aria-hidden="true" /><h1>جارٍ تأكيد الدفع</h1><p>لحظات وتكون صفحتك جاهزة</p><p className="pay-sheet__hint">لا تغلق الصفحة</p></>}</> : published ? <>
      <span className="pay-sheet__circle pay-sheet__circle--ok" aria-hidden="true"><Check size={44} strokeWidth={2.6} /></span>
      <h1>{result.demo ? 'تم التفعيل التجريبي' : pendingPayment ? 'صفحتك منشورة' : 'تم الدفع، صفحتك منشورة'}</h1>
      {pendingPayment ? <p>تقدر تشاركها الآن. بنتواصل معك لإرسال فاتورة الاشتراك ورابط الدفع.</p> : result.amount ? <p>{result.amount.toLocaleString('en', { minimumFractionDigits: 2 })} ريال · اشتراك سنة</p> : null}
      <div className="pay-sheet__page pay-sheet__page--result"><span className="pay-sheet__avatar">{pageData.profileImage ? <img src={pageData.profileImage} alt="" /> : <User size={20} />}</span><div><strong>{pageData.name || 'صفحتك'}</strong><span dir="ltr">{pageHost(result.username!)}</span></div></div>
      {pendingPayment && <p className="pay-sheet__notice">الاشتراك بانتظار السداد. {result.manualInvoiceUrl && <a href={result.manualInvoiceUrl} target="_blank" rel="noopener noreferrer">عرض الفاتورة</a>} {result.manualPaymentUrl && <a href={result.manualPaymentUrl} target="_blank" rel="noopener noreferrer">رابط الدفع</a>}</p>}
      <a href={url} target="_blank" rel="noopener noreferrer" className="pay-sheet__btn pay-sheet__btn--primary"><ExternalLink size={17} />افتح صفحتي</a>
      <div className="pay-sheet__result-actions"><button type="button" onClick={() => void share()}><Share2 size={17} />مشاركة</button><button type="button" onClick={() => void copy()}><Copy size={17} />{copied ? 'تم النسخ' : 'نسخ الرابط'}</button></div>
      <Link to="/builder?welcome=1">الذهاب للوحة التحكم</Link>
    </> : result.state === 'publication_pending' ? <><h1>تم تأكيد الدفع</h1><p>لم يكتمل نشر الصفحة بعد. اشتراكك محفوظ؛ لا تحتاج إلى الدفع مرة ثانية. تواصل مع الدعم من لوحة التحكم لمعالجة النشر.</p><Link to="/builder">لوحة التحكم والدعم</Link></> : result.state === 'failed' ? <><h1>لم تكتمل عملية الدفع</h1>{result.reason && <p className="subscription-checkout__notice" role="alert">{result.reason}</p>}<p>لم يُخصم أي مبلغ. حسابك وتصميمك محفوظان، ويمكنك المحاولة مرة أخرى.</p><Link to="/plan-selection" className="subscription-checkout__pay">حاول مرة أخرى</Link></> : <><span className="pay-sheet__circle pay-sheet__circle--spin" aria-hidden="true" /><h1>جارٍ تأكيد الدفع</h1><p>لم يصل تأكيد موثوق من الخادم بعد. لا تعد الدفع ما دامت العملية قيد التحقق.</p><Link to="/builder">الانتقال إلى لوحة التحكم</Link></>}
    {!loadingPage && !isAuthenticated && <Link to="/login">سجّل الدخول للتحقق من عمليتك</Link>}
    {error && result && <p role="alert" className="pay-sheet__error">{error}</p>}
    {!published && isAuthenticated && <button type="button" className="pay-sheet__btn pay-sheet__btn--primary" onClick={() => setRetry(value => value + 1)}>التحقق مجددًا</button>}
    {notice && <p role="status">{notice}</p>}
  </section></main>;
}
