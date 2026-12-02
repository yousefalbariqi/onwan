import { useState, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronUp, Loader2, Lock, User } from 'lucide-react';
import { pageHost } from '../lib/site';
import '../../styles/pay-sheet.css';

// Note 32: activation and renewal share one short sheet: the page, the yearly
// price with its monthly equivalent, three features (the rest behind a toggle),
// then the payment buttons.
export const payMoney = (value: number) => value.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function PaySheet({ title, onBack, name, image, username, status, total, monthly, features = [], loading, loadError, onRetry, children, foot, was, extra }: {
  title: string; onBack: () => void; name?: string; image?: string; username?: string;
  status?: { text: string; tone?: 'bad' }; total: number | null; monthly?: number | null; features?: string[];
  loading?: boolean; loadError?: string; onRetry?: () => void; children?: ReactNode; foot?: ReactNode;
  // A code took the price down: `was` is the price before it; `extra` sits above the buttons.
  was?: number | null; extra?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const shown = open ? features : features.slice(0, 3);
  return <main className="pay-sheet" dir="rtl"><div className="pay-sheet__inner">
    <header className="pay-sheet__head"><button type="button" className="pay-sheet__back" onClick={onBack} aria-label="رجوع"><ArrowRight size={22} /></button><h1>{title}</h1><span /></header>
    {loading ? <div className="pay-sheet__loading" role="status">{loadError ? <><p role="alert">{loadError}</p>{onRetry && <button type="button" className="pay-sheet__btn pay-sheet__btn--secondary" onClick={onRetry}>إعادة المحاولة</button>}</> : <><Loader2 className="animate-spin" />جارٍ التحميل…</>}</div> : <>
      {username && <div className="pay-sheet__page"><span className="pay-sheet__avatar">{image ? <img src={image} alt="" /> : <User size={20} />}</span><div><strong>{name || 'صفحتك'}</strong><span>{pageHost(username)}</span></div></div>}
      {status && <p className="pay-sheet__status" data-tone={status.tone} role="status">{status.text}</p>}
      {was != null && total === 0 ? <>
        <p className="pay-sheet__price pay-sheet__price--free"><s>{payMoney(was)} ريال</s><strong>مجانًا</strong></p>
        <p className="pay-sheet__sub">اشتراك سنة كاملة بدون أي دفع</p>
      </> : <>
        <p className="pay-sheet__price">{total === null ? <strong style={{ fontSize: 22 }}>السعر غير متاح</strong> : <><strong>{payMoney(total)}</strong><span>ريال / سنة</span></>}</p>
        <p className="pay-sheet__sub">{monthly ? `يعني ${payMoney(monthly)} ريال في الشهر · شامل الضريبة` : 'شامل ضريبة القيمة المضافة'}</p>
      </>}
      {features.length > 0 && <section className="pay-sheet__features" aria-label="مزايا الاشتراك"><ul>{shown.map(item => <li key={item}><Check size={17} aria-hidden="true" />{item}</li>)}</ul>
        {features.length > 3 && <button type="button" className="pay-sheet__more" aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? <>إخفاء<ChevronUp size={15} /></> : <>عرض كل المزايا ({features.length})<ChevronDown size={15} /></>}</button>}</section>}
      {extra}
      <div className="pay-sheet__actions">{children}</div>
      <p className="pay-sheet__foot"><Lock size={12} style={{ display: 'inline', verticalAlign: '-1px' }} aria-hidden="true" /> {foot ?? 'دفع آمن، وتنشر صفحتك فور الدفع'}</p>
    </>}
  </div></main>;
}
