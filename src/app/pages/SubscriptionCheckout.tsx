import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { CreditCard } from 'lucide-react';
import { PaySheet } from '../components/PaySheet';
import { usePageContext } from '../context/PageContext';
import { accountCall, type Account } from '../lib/api';
import type { subscriptionCheckoutPolicy } from '../../../shared/subscriptionCheckout';
import PaddleSandboxCheckout from '../components/PaddleSandboxCheckout';
import { paddleSandboxRequested } from '../lib/paddleSandbox';

type Quote = { checkout: ReturnType<typeof subscriptionCheckoutPolicy>; account: Account; demoPrices?: boolean; cart?: { cart_number: number; plan: string; total: number; design_price: number | null; nfc_quantity: number; custom_domain: string | null; discount_code?: string | null } | null };
export const checkoutMoney = (value: number) => `${value.toLocaleString('en', { maximumFractionDigits: 2 })} ريال`;

// Geidea popup: the browser only gets a session id; the server re-checks the order before publishing.
function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if ((window as any).GeideaCheckout || (window as any).GeideaExpressCheckout) return resolve();
    const tag = document.createElement('script'); tag.src = src; tag.async = true;
    tag.onload = () => resolve(); tag.onerror = () => reject(new Error('تعذر تحميل صفحة الدفع.'));
    document.head.appendChild(tag);
  });
}
async function startGeideaPopup(src: string, sessionId: string, orderId: string, go: (path: string) => void, fail: (m: string) => void, container?: string) {
  const url = new URL(src); if (url.protocol !== 'https:' || !url.hostname.endsWith('geidea.net')) throw new Error('تعذر فتح رابط دفع آمن.');
  await loadScript(url.href);
  const done = (data: any) => go(`/payment/success?geidea=${encodeURIComponent(orderId)}${data?.orderId ? `&orderId=${encodeURIComponent(data.orderId)}` : ''}`);
  const checkout = new (window as any).GeideaCheckout(done, (data: any) => { if (data?.orderId) done(data); else fail(data?.detailedResponseMessage || data?.detailResponseMessage || 'لم تكتمل عملية الدفع. لم يُخصم أي مبلغ.'); }, () => fail('أُلغيت عملية الدفع.'));
  // Drop-in: Geidea's form (Apple Pay + card) renders inside our own sheet, no separate page.
  if (container) checkout.startPayment(sessionId, null, container); else checkout.startPayment(sessionId);
}

// One-tap Apple Pay: Geidea's own express button opens the Apple Pay sheet directly,
// without the card form. A session is prepared when the sheet opens; on any problem
// we fall back to the normal button, which opens the full form.
function ExpressApplePay({ total, prepare, go, fail, fallback }: { total: number; prepare: () => Promise<{ sessionId?: string; orderId?: string; scriptUrl?: string }>; go: (path: string) => void; fail: (m: string) => void; fallback: ReactNode }) {
  const [state, setState] = useState<'loading' | 'ready' | 'off'>('loading');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const result = await prepare();
      if (!result.sessionId || !result.orderId || !result.scriptUrl) throw new Error('no session');
      const url = new URL(result.scriptUrl); if (url.protocol !== 'https:' || !url.hostname.endsWith('geidea.net')) throw new Error('bad url');
      await loadScript(url.href);
      const Express = (window as any).GeideaExpressCheckout;
      if (!live || !Express || !box.current) throw new Error('no sdk');
      const orderId = result.orderId;
      const done = (data: any) => go(`/payment/success?geidea=${encodeURIComponent(orderId)}${data?.orderId ? `&orderId=${encodeURIComponent(data.orderId)}` : ''}`);
      box.current.id = 'express-checkout';
      new Express().create({ sessionId: result.sessionId, onSuccess: done,
        onError: (data: any) => { if (data?.orderId) done(data); else fail(data?.detailedResponseMessage || 'لم تكتمل عملية الدفع. لم يُخصم أي مبلغ.'); },
        onCancel: () => undefined }).mount('#express-checkout');
      if (live) setState('ready');
    })().catch(() => { if (live) setState('off'); });
    return () => { live = false; };
  }, [total]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    {state !== 'ready' && (state === 'off' ? fallback : <div className="pay-sheet__btn pay-sheet__btn--apple" aria-busy="true"><span dir="ltr" className="pay-sheet__apple-mark">{'\uF8FF'} Pay</span></div>)}
    <div ref={box} className="pay-sheet__express" hidden={state !== 'ready'} />
  </>;
}

// Acceptance marks for the card button (simple drawn marks, no external images).
function CardMarks() {
  return <span className="pay-sheet__marks" dir="ltr" aria-hidden="true">
    <span className="pay-sheet__mark pay-sheet__mark--mada"><i /><i />mada</span>
    <span className="pay-sheet__mark pay-sheet__mark--visa">VISA</span>
    <span className="pay-sheet__mark pay-sheet__mark--mc"><i /><i /></span>
  </span>;
}

export default function SubscriptionCheckout() {
  const navigate = useNavigate();
  const { pageData, isAuthenticated, loadingPage, setAccount, saveDraft } = usePageContext();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [method, setMethod] = useState('');
  const [busy, setBusy] = useState(false);
  const [embedded, setEmbedded] = useState(false);
  const running = useRef(false);
  useEffect(() => { if (!loadingPage && !isAuthenticated) navigate('/login', { replace: true }); }, [loadingPage, isAuthenticated, navigate]);
  useEffect(() => {
    if (!isAuthenticated) return;
    let live = true; setError('');
    accountCall<Quote>('cart.quote').then(result => { if (!live) return; setQuote(result); setAccount(result.account); }).catch(problem => { if (live) setError(problem.message); });
    return () => { live = false; };
  }, [isAuthenticated, attempt, setAccount]);
  const policy = quote?.checkout;
  const active = quote?.account.subscription?.status === 'active' && Boolean(quote.account.subscription.expiresAt && new Date(quote.account.subscription.expiresAt) > new Date());
  const extras = Boolean(quote?.cart && (quote.cart.plan !== 'annual' || quote.cart.design_price !== null || quote.cart.nfc_quantity > 0 || quote.cart.custom_domain || quote.cart.discount_code || quote.cart.total !== policy?.total));
  const ready = Boolean(policy && policy.total !== null && !active && !extras && pageData.username);
  const canPay = Boolean(ready && policy?.paymentConfigured && policy.methods.some(item => item.id === method));
  const canPublish = Boolean(ready && policy?.manualPublication && !policy.paymentConfigured);
  async function pay(chosen = method) {
    const viaGateway = Boolean(ready && policy?.paymentConfigured && policy.methods.some(item => item.id === chosen));
    if ((!viaGateway && !canPublish) || running.current || !policy) return;
    setMethod(chosen);
    running.current = true; setBusy(true); setError('');
    try {
      await saveDraft();
      const result = await accountCall<{ checkoutUrl?: string; state?: string; cartNumber?: number; sessionId?: string; orderId?: string; scriptUrl?: string }>(viaGateway ? 'checkout.start' : 'checkout.publish', { plan: 'annual', method: chosen, expectedTotal: policy.total });
      if (result.sessionId && result.orderId && result.scriptUrl) {
        setEmbedded(true);
        await new Promise(resolve => requestAnimationFrame(() => resolve(null)));
        await startGeideaPopup(result.scriptUrl, result.sessionId, result.orderId, path => navigate(path), message => { setEmbedded(false); setError(message); }, 'geidea-checkout');
      } else if (result.checkoutUrl) {
        const target = new URL(result.checkoutUrl); if (target.protocol !== 'https:') throw new Error('تعذر فتح رابط دفع آمن.');
        window.location.assign(target.href);
      } else if (result.cartNumber) window.location.assign(`/payment/success?cart=${encodeURIComponent(result.cartNumber)}`);
      else throw new Error('تعذر بدء الدفع. لم يتم تأكيد أي عملية.');
    } catch (problem) { setEmbedded(false); setError(problem instanceof Error ? problem.message : 'تعذر بدء الدفع.'); }
    finally { running.current = false; setBusy(false); }
  }
  if (paddleSandboxRequested(import.meta.env) && quote?.account.kind !== 'nonprofit' && !quote?.checkout.paymentConfigured) {
    return <PaddleSandboxCheckout ready={Boolean(quote && isAuthenticated && !loadingPage)} email={quote?.account.email}
      features={policy?.features ?? []} loadError={error} retry={() => setAttempt(value => value + 1)} saveDraft={saveDraft}
      prepareCheckout={currencyCode => accountCall('paddle.checkout.start',{currencyCode})} />;
  }
  // Note 32: one short sheet; each payment button pays straight away.
  const gateway = policy?.paymentConfigured ? policy.methods : [];
  // Apple Pay only where the browser can actually pay with it (Safari on Apple devices with a card in Wallet).
  const applePay = typeof window !== 'undefined' && Boolean((window as any).ApplePaySession?.canMakePayments?.());
  const card = gateway[0];
  return <PaySheet title="فعّل صفحتك" onBack={() => navigate('/builder')} name={pageData.name} image={pageData.profileImage} username={pageData.username}
    loading={!policy} loadError={error} onRetry={() => setAttempt(value => value + 1)}
    status={active ? { text: 'اشتراكك فعّال بالفعل.' } : extras ? { text: 'لديك سلة سابقة فيها خيارات إضافية.' } : quote?.demoPrices ? { text: 'السعر المعروض تجريبي.' } : undefined}
    total={policy?.total ?? null} monthly={policy?.monthlyEquivalent} features={policy?.features}
    foot={policy?.paymentConfigured ? undefined : 'تنشر صفحتك الآن، ونرسل لك رابط الدفع'}>
    {embedded ? <div id="geidea-checkout" className="pay-sheet__gateway" />
      : active ? <Link className="pay-sheet__btn pay-sheet__btn--primary" to="/builder">الانتقال إلى لوحة التحكم</Link>
      : extras ? <Link className="pay-sheet__btn pay-sheet__btn--primary" to="/plan-selection?extras=1">مراجعة السلة</Link>
      : gateway.length ? <>
        {applePay && card && (ready && policy?.total ? <ExpressApplePay total={policy.total} go={path => navigate(path)} fail={message => setError(message)}
          prepare={async () => { await saveDraft(); return accountCall('checkout.start', { plan: 'annual', method: card.id, expectedTotal: policy.total, express: 'apple-pay' }); }}
          fallback={<button type="button" className="pay-sheet__btn pay-sheet__btn--apple" disabled={busy} onClick={() => void pay(card.id)} aria-label="ادفع بـ Apple Pay"><span dir="ltr" className="pay-sheet__apple-mark">{'\uF8FF'} Pay</span></button>} />
          : <button type="button" className="pay-sheet__btn pay-sheet__btn--apple" disabled aria-label="ادفع بـ Apple Pay"><span dir="ltr" className="pay-sheet__apple-mark">{'\uF8FF'} Pay</span></button>)}
        {card && <button type="button" className={`pay-sheet__btn ${applePay ? 'pay-sheet__btn--secondary' : 'pay-sheet__btn--primary'}`} disabled={!ready || busy} onClick={() => void pay(card.id)} aria-label="ادفع بالبطاقة: مدى، فيزا، ماستركارد">{busy && method === card.id ? 'جارٍ فتح الدفع…' : <><span>ادفع بالبطاقة</span><CardMarks /></>}</button>}
      </> : <button type="button" className="pay-sheet__btn pay-sheet__btn--primary" disabled={!canPublish || busy} onClick={() => void pay()}>{busy ? 'جارٍ نشر صفحتك…' : policy?.total === null ? 'النشر غير متاح حاليًا' : 'انشر صفحتي'}</button>}
    {error && policy && <p role="alert" className="pay-sheet__error">{error}</p>}
    <p className="pay-sheet__notice" style={{ fontSize: 11, color: '#8a8c81', margin: 0 }}>بالمتابعة توافق على <Link to="/terms">الشروط</Link> و<Link to="/privacy">الخصوصية</Link></p>
  </PaySheet>;
}
