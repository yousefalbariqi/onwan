import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { PaySheet } from '../components/PaySheet';
import { subscriptionCheckoutPolicy } from '../../../shared/subscriptionCheckout';
import { usePageContext } from '../context/PageContext';
import { Account, Plan, accountCall } from '../lib/api';

type RenewalQuote = {
  account: Account;
  plans: { plan: Plan; priceSar: number | null }[];
};

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString('ar-u-ca-gregory-nu-latn', { dateStyle: 'long' }) : '—');

export default function Renewal() {
  const navigate = useNavigate();
  const { isAuthenticated, loadingPage, setAccount, pageData } = usePageContext();
  const [quote, setQuote] = useState<RenewalQuote | null>(null);
  const [plan, setPlan] = useState<Plan>('annual');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loadingPage && !isAuthenticated) navigate('/login');
  }, [isAuthenticated, loadingPage, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;

    accountCall<RenewalQuote>('renewal.quote')
      .then((response) => {
        setQuote(response);
        setAccount(response.account);
        setPlan('annual'); // Note 32: renewal is annual only, one button.
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'تعذر تحميل التجديد.'));
  }, [isAuthenticated, setAccount]);

  const subscription = quote?.account.subscription;
  const selected = quote?.plans.find((item) => item.plan === plan);
  const invoice = subscription?.renewalInvoice;
  const features = subscriptionCheckoutPolicy((quote?.plans ?? []).map(item => ({ ...item, discountPercent: null }))).features;
  const total = selected?.priceSar ?? null;

  const submit = async () => {
    try {
      setBusy(true);
      setError('');
      const response = await accountCall('renewal.submit', { plan });
      setAccount(response.account);

      if (response.checkoutUrl) {
        window.location.href = response.checkoutUrl;
        return;
      }

      // Local journey review only. It deliberately never marks the invoice paid.
      navigate(`/payment/demo?${new URLSearchParams({ invoice: String(response.invoiceNumber), total: String(response.total), type: 'renewal' }).toString()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إصدار فاتورة التجديد.');
    } finally {
      setBusy(false);
    }
  };

  return <PaySheet title="جدّد اشتراكك" onBack={() => navigate('/builder')} name={pageData.name} image={pageData.profileImage} username={pageData.username}
    loading={!quote} loadError={!quote ? error : ''}
    status={!subscription ? undefined : subscription.status === 'expired' ? { text: 'انتهى اشتراكك، وصفحتك محفوظة', tone: 'bad' } : { text: `ينتهي اشتراكك في ${formatDate(subscription.expiresAt)}` }}
    total={total} monthly={total === null ? null : Math.round(total / 12 * 100) / 100} features={features}
    foot="دفع آمن، ويمتد اشتراكك سنة فور الدفع">
    <button type="button" className="pay-sheet__btn pay-sheet__btn--primary" disabled={busy || total === null} onClick={() => void submit()}>{busy ? 'لحظات…' : invoice ? 'أكمل الدفع' : 'جدّد الآن'}</button>
    {error && quote && <p role="alert" className="pay-sheet__error">{error}</p>}
  </PaySheet>;
}
