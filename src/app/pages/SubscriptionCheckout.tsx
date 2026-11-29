import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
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
// One download per script, shared by the early preload and the payment start.
const scripts = new Map<string, Promise<void>>();
function loadScript(src: string) {
  if ((window as any).GeideaCheckout) return Promise.resolve();
  if (!scripts.has(src)) scripts.set(src, new Promise<void>((resolve, reject) => {
    const tag = document.createElement('script'); tag.src = src; tag.async = true;
    tag.onload = () => resolve(); tag.onerror = () => { scripts.delete(src); reject(new Error('تعذر تحميل صفحة الدفع.')); };
    document.head.appendChild(tag);
  }));
  return scripts.get(src)!;
}
async function startGeideaPopup(src: string, sessionId: string, orderId: string, go: (path: string) => void, fail: (m: string) => void, container?: string) {
  const url = new URL(src); if (url.protocol !== 'https:' || !url.hostname.endsWith('geidea.net')) throw new Error('تعذر فتح رابط دفع آمن.');
  await loadScript(url.href);
  const done = (data: any) => go(`/payment/success?geidea=${encodeURIComponent(orderId)}${data?.orderId ? `&orderId=${encodeURIComponent(data.orderId)}` : ''}`);
  const checkout = new (window as any).GeideaCheckout(done, (data: any) => { if (data?.orderId) done(data); else fail(data?.detailedResponseMessage || data?.detailResponseMessage || 'لم تكتمل عملية الدفع. لم يُخصم أي مبلغ.'); }, () => fail('أُلغيت عملية الدفع.'));
  // Drop-in: Geidea's form (Apple Pay + card) renders inside our own sheet, no separate page.
  if (container) checkout.startPayment(sessionId, null, container); else checkout.startPayment(sessionId);
}

type StartResult = { checkoutUrl?: string; state?: string; cartNumber?: number; sessionId?: string; orderId?: string; scriptUrl?: string };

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
  const early = useRef<Promise<StartResult> | null>(null);
  useEffect(() => { void loadScript('https://www.ksamerchant.geidea.net/hpp/geideaCheckout.min.js').catch(() => undefined); }, []);
  useEffect(() => { if (!loadingPage && !isAuthenticated) navigate('/login', { replace: true }); }, [loadingPage, isAuthenticated, navigate]);
  useEffect(() => {
    if (!isAuthenticated) return;
    let live = true; setError('');
    // Prepare Geidea's session at the same time as the price, not after it (saves ~2 s).
    // The server prices it itself and refuses accounts that cannot pay, so a wasted early start is harmless.
    if (attempt === 0 && !early.current) { early.current = accountCall<StartResult>('checkout.start', { plan: 'annual', method: 'card' }); early.current.catch(() => undefined); }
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
      const prepared = viaGateway ? early.current : null; early.current = null;
      const result = (prepared ? await prepared.catch(() => null) : null)
        ?? await accountCall<StartResult>(viaGateway ? 'checkout.start' : 'checkout.publish', { plan: 'annual', method: chosen, expectedTotal: policy.total });
      if (result.sessionId && result.orderId && result.scriptUrl) {
        // Draw the box now (not "some time soon"), and make sure it exists before Geidea looks for it:
        // a missing box is what produced «null is not an object (evaluating 'a.classList')».
        flushSync(() => setEmbedded(true));
        for (let i = 0; i < 50 && !document.getElementById('geidea-checkout'); i++) await new Promise(resolve => setTimeout(resolve, 20));
        if (!document.getElementById('geidea-checkout')) throw new Error('تعذر عرض نموذج الدفع. حدّث الصفحة وحاول مرة أخرى.');
        await startGeideaPopup(result.scriptUrl, result.sessionId, result.orderId, path => navigate(path), message => { setEmbedded(false); setError(message); }, 'geidea-checkout');
      } else if (result.checkoutUrl) {
        const target = new URL(result.checkoutUrl); if (target.protocol !== 'https:') throw new Error('تعذر فتح رابط دفع آمن.');
        window.location.assign(target.href);
      } else if (result.cartNumber) window.location.assign(`/payment/success?cart=${encodeURIComponent(result.cartNumber)}`);
      else throw new Error('تعذر بدء الدفع. لم يتم تأكيد أي عملية.');
    } catch (problem) { setEmbedded(false); setError(problem instanceof Error ? problem.message : 'تعذر بدء الدفع.'); }
    finally { running.current = false; setBusy(false); }
  }
  const gateway = policy?.paymentConfigured ? policy.methods : [];
  const card = gateway[0];
  // Geidea's form (Apple Pay + mada/Visa/Mastercard) opens by itself: no extra tap before it.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || loadingPage || !ready || !card || embedded || error) return;
    autoStarted.current = true; void pay(card.id);
  }, [ready, card?.id, loadingPage]); // eslint-disable-line react-hooks/exhaustive-deps
  if (paddleSandboxRequested(import.meta.env) && quote && !quote.checkout.paymentConfigured) {
    return <PaddleSandboxCheckout ready={Boolean(quote && isAuthenticated && !loadingPage)} email={quote?.account.email}
      features={policy?.features ?? []} loadError={error} retry={() => setAttempt(value => value + 1)} saveDraft={saveDraft}
      prepareCheckout={currencyCode => accountCall('paddle.checkout.start',{currencyCode})} />;
  }
  return <PaySheet title="فعّل صفحتك" onBack={() => navigate('/builder')} name={pageData.name} image={pageData.profileImage} username={pageData.username}
    loading={!policy} loadError={error} onRetry={() => setAttempt(value => value + 1)}
    status={active ? { text: 'اشتراكك فعّال بالفعل.' } : extras ? { text: 'لديك سلة سابقة فيها خيارات إضافية.' } : quote?.demoPrices ? { text: 'السعر المعروض تجريبي.' } : undefined}
    total={policy?.total ?? null} monthly={policy?.monthlyEquivalent} features={policy?.features}
    foot={policy?.paymentConfigured ? undefined : 'تنشر صفحتك الآن، ونرسل لك رابط الدفع'}>
    {embedded ? <div id="geidea-checkout" className="pay-sheet__gateway" />
      : active ? <Link className="pay-sheet__btn pay-sheet__btn--primary" to="/builder">الانتقال إلى لوحة التحكم</Link>
      : extras ? <Link className="pay-sheet__btn pay-sheet__btn--primary" to="/plan-selection?extras=1">مراجعة السلة</Link>
      : gateway.length && card ? (error ? <button type="button" className="pay-sheet__btn pay-sheet__btn--primary" disabled={!ready || busy} onClick={() => void pay(card.id)}>حاول مرة أخرى</button>
        // Shape of Geidea's form while it prepares, so the page never looks empty or stuck.
        : <div className="pay-sheet__skeleton" role="status" aria-label="جارٍ تجهيز الدفع"><i className="is-dark" /><i className="is-line" /><i /><span><i /><i /></span><i /><i className="is-pay" /></div>)
 : <button type="button" className="pay-sheet__btn pay-sheet__btn--primary" disabled={!canPublish || busy} onClick={() => void pay()}>{busy ? 'جارٍ نشر صفحتك…' : policy?.total === null ? 'النشر غير متاح حاليًا' : 'انشر صفحتي'}</button>}
    {error && policy && <p role="alert" className="pay-sheet__error">{error}</p>}
    <p className="pay-sheet__notice" style={{ fontSize: 11, color: '#8a8c81', margin: 0 }}>بالمتابعة توافق على <Link to="/terms">الشروط</Link> و<Link to="/privacy">الخصوصية</Link></p>
  </PaySheet>;
}
