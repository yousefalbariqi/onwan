import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Check, Clock, CreditCard, Crown, Lock, X } from 'lucide-react';
import { useSubscriptionPrices, priceLabel } from '../lib/subscriptionPrices';
import { ApiError, accountCall, type Account } from '../lib/api';
import { startGeideaPopup } from '../pages/SubscriptionCheckout';
import '../../styles/pay-sheet.css';

// The editor's top centre (owner, 11 Dec 2026): pages go live at the end of the
// chat, so the bar shows where the subscription stands. A trial shows its days
// left and opens plans with the real payment; a paid plan shows green.
const daysLeft = (iso: string | null) => iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)) : 0;
const dayWord = (n: number) => n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`;

export function SubscriptionBadge({ account }: { account: Account | null }) {
  const [open, setOpen] = useState(false);
  const sub = account?.subscription;
  if (!sub || account?.pageStatus === 'suspended') return null;
  const trial = (sub.plan as string) === 'trial';
  const active = sub.status === 'active';
  const left = daysLeft(sub.expiresAt);
  const tone = !active ? 'bg-red-50 text-red-700 ring-red-200' : trial ? 'bg-[#FFF0E8] text-[#C2410C] ring-[#FFD9C4]' : 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  const label = !active ? 'انتهى الاشتراك · جدّد' : trial ? `فترة تجريبية · باقي ${dayWord(left)}` : `مشترك · باقي ${dayWord(left)}`;
  return <>
    <button type="button" onClick={() => setOpen(true)} className={`flex h-9 min-w-0 items-center gap-1.5 truncate rounded-full px-3 text-xs font-bold ring-1 sm:text-sm ${tone}`} style={{ fontFamily: 'Cairo, sans-serif' }}>
      {active && !trial ? <Check className="h-4 w-4 shrink-0" /> : <Clock className="h-4 w-4 shrink-0" />}<span className="truncate">{label}</span>
    </button>
    {open && <SubscriptionSheet trial={trial} active={active} left={left} expiresAt={sub.expiresAt} onClose={() => setOpen(false)} />}
  </>;
}

export function SubscriptionSheet({ trial, active, left, expiresAt, onClose }: { trial: boolean; active: boolean; left: number; expiresAt: string | null; onClose: () => void }) {
  const [plan, setPlan] = useState<'annual' | 'monthly'>('annual');
  const [busy, setBusy] = useState(false);
  const [box, setBox] = useState(false);
  const [error, setError] = useState('');
  const paid = active && !trial;
  const pricing = useSubscriptionPrices(!paid);
  const selectedPrice = pricing.quote?.checkoutPrices[plan] ?? null;
  const until = expiresAt ? new Date(expiresAt).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const pay = async () => {
    if (busy) return;
    // Annual or monthly, priced on the server.
    setBusy(true); setError('');
    try {
      const quote = pricing.quote;
      const method = quote?.checkout.methods[0]?.id;
      if (!quote?.checkout.paymentConfigured || !method || selectedPrice === null) throw new Error('الدفع الإلكتروني غير متاح الحين. صفحتك تبقى منشورة.');
      const result = await accountCall<{ sessionId?: string; orderId?: string; scriptUrl?: string; checkoutUrl?: string }>('checkout.start', { plan, method, expectedTotal: selectedPrice });
      if (result.checkoutUrl) { const target = new URL(result.checkoutUrl); if (target.protocol !== 'https:') throw new Error('تعذر فتح رابط دفع آمن.'); window.location.assign(target.href); return; }
      if (!result.sessionId || !result.orderId || !result.scriptUrl) throw new Error('تعذر بدء الدفع. لم يُخصم أي مبلغ.');
      flushSync(() => setBox(true));
      for (let i = 0; i < 50 && !document.getElementById('geidea-checkout'); i++) await new Promise(resolve => setTimeout(resolve, 20));
      if (!document.getElementById('geidea-checkout')) throw new Error('تعذر عرض نموذج الدفع. حاول مرة ثانية.');
      await startGeideaPopup(result.scriptUrl, result.sessionId, result.orderId, path => { window.location.href = `${path}&from=upgrade`; }, message => { setBox(false); setError(message); }, 'geidea-checkout');
    } catch (problem) { if (problem instanceof ApiError && problem.code === 'price_changed') pricing.refresh(); setBox(false); setError(problem instanceof Error ? problem.message : 'تعذر بدء الدفع.'); }
    finally { setBusy(false); }
  };
  const card = (id: 'annual' | 'monthly', title: string, price: string, note: string) => <button type="button" onClick={() => { setPlan(id); setError(''); }} aria-pressed={plan === id} disabled={pricing.quote?.checkoutPrices[id] == null}
    className={`relative w-full rounded-2xl border-2 p-4 text-right transition ${plan === id ? 'border-[#ff6b2c] bg-[#FFF8F4]' : 'border-[#EEE] bg-white'}`}>
    {id === 'annual' && <span className="absolute -top-2.5 left-4 rounded-full bg-[#ff6b2c] px-2.5 py-0.5 text-[11px] font-bold text-white">الأفضل للعميل</span>}
    <span className="flex items-center justify-between gap-2"><b className="text-[15px] text-[#111]">{title}</b><b className="text-[15px] text-[#111]">{price} <span className="text-xs font-normal">ريال</span></b></span>
    <span className="mt-1 block text-xs text-[#737373]">{note}</span>
  </button>;
  return <div dir="rtl" role="dialog" aria-modal="true" aria-labelledby="subscription-sheet-title" className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose} style={{ fontFamily: 'Cairo, sans-serif' }}>
    <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white p-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:rounded-[28px]" onClick={event => event.stopPropagation()}>
      <div className="flex items-center justify-between">
        <h2 id="subscription-sheet-title" className="text-lg font-extrabold text-[#111]">{paid ? 'اشتراكك' : trial && active ? 'فترتك التجريبية' : 'جدّد اشتراكك'}</h2>
        <button type="button" onClick={onClose} aria-label="إغلاق" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2F1ED]"><X className="h-5 w-5" /></button>
      </div>
      {paid ? <div className="mt-5 rounded-2xl bg-emerald-50 p-5 text-center">
        <Crown className="mx-auto h-8 w-8 text-emerald-600" aria-hidden="true" />
        <p className="mt-2 text-[15px] font-bold text-emerald-800">اشتراكك فعّال</p>
        <p className="mt-1 text-sm text-emerald-700">باقي {dayWord(left)}{until && ` · حتى ${until}`}</p>
      </div> : <>
        <p className="mt-2 text-sm leading-7 text-[#555]">{trial && active ? `صفحتك منشورة وباقي على تجربتك ${dayWord(left)}. اشترك الحين وتنضاف الأيام الباقية لاشتراكك.` : 'انتهت فترة اشتراكك. جدّد عشان تبقى صفحتك معك.'}</p>
        {box ? <div id="geidea-checkout" className="pay-sheet__gateway mt-4" /> : <>
          {!pricing.quote && <p role="status">{pricing.error || 'جارٍ تحميل الأسعار…'}</p>}
          {pricing.error && <button type="button" onClick={pricing.refresh}>إعادة المحاولة</button>}
          <div className="mt-5 space-y-3">
            {card('annual', 'الاشتراك السنوي', priceLabel(pricing.quote?.checkoutPrices.annual), 'سنة كاملة · أوفر لك')}
            {card('monthly', 'الاشتراك الشهري', priceLabel(pricing.quote?.checkoutPrices.monthly), 'يتجدد كل شهر')}
          </div>
          <button type="button" disabled={busy || selectedPrice === null} onClick={() => void pay()} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#111] text-[15px] font-bold text-white disabled:opacity-50"><CreditCard className="h-5 w-5" aria-hidden="true" />{busy ? 'جارٍ فتح الدفع…' : 'ادفع الآن'}</button>
          <p className="mt-2 flex items-center justify-center gap-1 text-xs text-[#737373]"><Lock className="h-3.5 w-3.5" aria-hidden="true" />دفع آمن ومشفّر · Apple Pay أو البطاقة</p>
        </>}
        {error && <p role="alert" className="mt-3 text-center text-sm text-red-700">{error}</p>}
      </>}
    </div>
  </div>;
}
