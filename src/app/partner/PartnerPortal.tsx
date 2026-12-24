import { useCallback, useEffect, useState } from 'react';
import { digitsOnly } from '../lib/digits';
import { TurnstileBox, useHumanOk } from '../lib/turnstile';
import { Link, useNavigate } from 'react-router';
import QRCode from 'qrcode';
import { ChevronDown, Copy, Download, Gift, LogOut, Pencil, Share2, Wallet, X } from 'lucide-react';
import { BRAND_NAME, ROOT_DOMAIN, partnerLink } from '../lib/site';
import { Badge, Button, Card, Empty, ErrorNote, Field, PLAN_NAMES, formatDate, inputClass, useAction, useLoad } from '../admin/ui';
import { PartnerAccount, getPartnerToken, partnerCall, setPartnerToken } from './partnerApi';
import { PartnerBrand, PartnerStage, partnerButton, partnerDisplay, partnerGlass, partnerInput } from './PartnerPublic';
import { PasswordInput } from '../components/PasswordInput';
import { passwordChecks, passwordProblem } from '../../../shared/accountRules';

function money(value: number) {
  return `${value.toLocaleString('en', { maximumFractionDigits: 2 })} ريال`;
}

function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(link);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }}
      className="flex min-h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-[#0B0B0C]"
    >
      <Copy className="h-3.5 w-3.5" />
      {copied ? 'تم النسخ' : 'نسخ رابط الدفع'}
    </button>
  );
}

// Owner, 23 Dec 2026: the email first, then the system decides. A partner who
// already chose a password types it; a new one (or one who forgot it) gets a
// code by email and then sets a password. Same dark look as the application.
type LoginStep = 'email' | 'password' | 'code' | 'newPassword';

function PartnerLogin({ onLogin }: { onLogin: (partner: PartnerAccount) => void }) {
  const humanOk = useHumanOk();
  const [step, setStep] = useState<LoginStep>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [pending, setPending] = useState<PartnerAccount | null>(null);
  const action = useAction();
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const row = 'flex min-h-[56px] items-center gap-3 px-5 transition-colors focus-within:bg-white/[0.06]';
  const label = 'w-20 shrink-0 text-[15px] font-bold text-white/90';
  const back = () => { setStep('email'); setPassword(''); setCode(''); setNote(''); };
  const signedIn = (response: { token: string; partner: PartnerAccount; needsPassword?: boolean }, reset = false) => {
    setPartnerToken(response.token);
    if (response.needsPassword || reset) { setPending(response.partner); setPassword(''); setStep('newPassword'); } else onLogin(response.partner);
  };
  const [resetting, setResetting] = useState(false);

  const titles: Record<LoginStep, [string, string]> = {
    email: ['بوابة الشركاء', 'اكتب بريدك للمتابعة'],
    password: ['أهلًا من جديد', 'اكتب كلمة المرور'],
    code: ['رمز الدخول', 'أرسلنا رمزًا من 4 أرقام إلى بريدك'],
    newPassword: ['كلمة مرور جديدة', 'اخترها مرة وحدة، وتدخل بها بعد كذا'],
  };
  const ready = step === 'email' ? emailOk && humanOk
    : step === 'password' ? password.length > 0 && humanOk
    : step === 'code' ? code.length === 4
    : passwordProblem(password) === null;
  const buttonText = { email: 'متابعة', password: 'دخول', code: 'تأكيد الرمز', newPassword: 'حفظ وتفعيل' }[step];

  return (
    <PartnerStage>
      <header className="text-center">
        <PartnerBrand />
        <h1 className="mt-7 text-[40px] font-black leading-[1.1] tracking-tight" style={{ fontFamily: partnerDisplay }}>{titles[step][0]}</h1>
        <p className="mt-3 text-[15px] font-bold text-white/75">{titles[step][1]}</p>
      </header>

      <form
        className="mt-8 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          action.run(async () => {
            if (step === 'email') {
              const answer = await partnerCall<{ next: 'password' | 'code'; message?: string }>('login.start', { email });
              setNote(answer.message ?? '');
              setStep(answer.next);
            } else if (step === 'password') {
              signedIn(await partnerCall('login', { email, password }));
            } else if (step === 'code') {
              signedIn(await partnerCall('login.verifyCode', { email, code }), resetting);
            } else {
              await partnerCall('password.set', { password });
              if (pending) onLogin(pending);
            }
          });
        }}
      >
        <div className={partnerGlass}>
          <label className={row}>
            <span className={label}>البريد</span>
            <input type="email" value={email} onChange={(e) => { setEmail(e.target.value.trim()); if (step !== 'email') back(); }} readOnly={step === 'newPassword'} placeholder="name@example.com" autoComplete="username" className={partnerInput} dir="ltr" style={{ textAlign: 'right' }} />
          </label>
          {step === 'password' && (
            <label className={row}>
              <span className={label}>كلمة المرور</span>
              <div className="min-w-0 flex-1"><PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" className={`${partnerInput} w-full`} dir="ltr" style={{ textAlign: 'right' }} /></div>
            </label>
          )}
          {step === 'code' && (
            <label className={row}>
              <span className={label}>الرمز</span>
              <input value={code} onChange={(e) => setCode(digitsOnly(e.target.value).slice(0, 4))} placeholder="• • • •" inputMode="numeric" autoComplete="one-time-code" className={`${partnerInput} text-center text-2xl tracking-[0.6em]`} dir="ltr" />
            </label>
          )}
          {step === 'newPassword' && (
            <label className={row}>
              <span className={label}>كلمة المرور</span>
              <div className="min-w-0 flex-1"><PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8 أحرف أو أكثر" autoComplete="new-password" className={`${partnerInput} w-full`} dir="ltr" style={{ textAlign: 'right' }} /></div>
            </label>
          )}
        </div>
        {step === 'newPassword' && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 px-2 text-[13px]">
            {passwordChecks(password).map((check) => (
              <li key={check.label} className={check.ok ? 'text-[#7EE2A8]' : 'text-white/60'}>{check.ok ? '✓ ' : ''}{check.label}</li>
            ))}
          </ul>
        )}
        {step === 'code' && note && <p className="px-2 text-[13px] text-white/70">{note}</p>}
        {step !== 'code' && step !== 'newPassword' && <TurnstileBox />}
        {action.error && <p className="px-2 text-[13px] font-bold text-[#FF8A80]">{action.error}</p>}
        <button type="submit" disabled={action.busy || !ready} className={partnerButton} style={{ fontFamily: partnerDisplay }}>
          {action.busy ? 'لحظات…' : buttonText}
        </button>
        {step === 'password' && (
          <button type="button" onClick={() => action.run(async () => { const answer = await partnerCall<{ message: string }>('login.forgot', { email }); setResetting(true); setNote(answer.message); setCode(''); setStep('code'); })} className="block w-full text-center text-[15px] font-bold text-[#FF8A55]">نسيت كلمة المرور؟</button>
        )}
        {step !== 'email' && step !== 'newPassword' && (
          <button type="button" onClick={back} className="block w-full text-center text-[15px] text-white/70">تغيير البريد</button>
        )}
      </form>

      {step === 'email' && <p className="mt-8 text-center text-[15px] text-white/70">شريك جديد؟ <a href={partnerLink('apply')} className="font-bold text-[#FF8A55]">قدّم طلب شراكة</a></p>}
    </PartnerStage>
  );
}

// Owner, 23 Dec 2026: one portal, Apple-style hierarchy. In front: the partner's
// link and its QR code, and one clear «أهدِ صفحة» button. The account numbers are
// detail, opened on demand in a sheet. Below: one log of gifted pages.
const glassCard = 'rounded-[28px] border border-white/15 bg-white/[0.07] shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl';

function LinkHero({ partner }: { partner: PartnerAccount }) {
  // Note 57/65: the partner's own address when the administration set one.
  const link = partner.slug ? `https://${partner.slug}.${ROOT_DOMAIN}` : `${window.location.origin}/via/${partner.id}`;
  const [qr, setQr] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(link, { width: 900, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#0B0B0C', light: '#ffffff' } }).then((url) => alive && setQr(url)).catch(() => undefined);
    return () => { alive = false; };
  }, [link]);
  const flash = (text: string) => { setNotice(text); window.setTimeout(() => setNotice(''), 2000); };
  const copy = async () => { try { await navigator.clipboard.writeText(link); flash('تم نسخ الرابط'); } catch { flash('انسخ الرابط يدويًا'); } };
  const share = async () => { if (!navigator.share) return copy(); try { await navigator.share({ title: BRAND_NAME, url: link }); } catch { /* closed */ } };
  const pill = 'flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 text-[15px] font-bold text-white transition active:scale-[0.97]';

  return (
    <section className={`${glassCard} p-6 text-center`}>
      <p className="text-[13px] font-bold text-white/60">رابطك — كل اشتراك منه يُحسب لك</p>
      <div className="mx-auto mt-5 w-full max-w-[260px] rounded-[24px] bg-white p-4 shadow-[0_0_60px_rgba(255,107,44,0.35)]">
        {qr ? <img src={qr} alt={`رمز QR لرابطك ${link}`} className="aspect-square w-full" /> : <div className="aspect-square w-full animate-pulse rounded-xl bg-black/5" />}
      </div>
      <p dir="ltr" className="mt-5 truncate text-[19px] font-bold text-white">{link.replace('https://', '')}</p>
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={() => void copy()} className={pill}><Copy className="h-4 w-4" />نسخ</button>
        <button type="button" onClick={() => void share()} className={pill}><Share2 className="h-4 w-4" />مشاركة</button>
        {qr && <a href={qr} download="onwan-partner-qr.png" className={pill}><Download className="h-4 w-4" />الرمز</a>}
      </div>
      <p role="status" className="mt-3 h-5 text-[13px] font-bold text-[#FF8A55]">{notice}</p>
    </section>
  );
}

function GiftButton({ disabled }: { disabled: boolean }) {
  const navigate = useNavigate();
  // A clear transition into the gift flow; the browser's view transition when it has one.
  const go = () => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(() => navigate(partnerLink('new')));
    else navigate(partnerLink('new'));
  };
  return (
    <button type="button" disabled={disabled} onClick={go} className={`${partnerButton} !min-h-[76px] flex-col !rounded-[28px] gap-0.5`} style={{ fontFamily: partnerDisplay }}>
      <span className="flex items-center gap-2 text-[22px]"><Gift className="h-6 w-6" />أهدِ صفحة</span>
      <span className="text-[13px] font-bold text-white/85" style={{ fontFamily: 'inherit' }}>جهّز صفحة لشخص معيّن وأرسل له رابطها</span>
    </button>
  );
}

// The account numbers: detail, so they live in a sheet opened on demand.
function AccountSheet({ partner, onClose }: { partner: PartnerAccount; onClose: () => void }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const loadSummary = useCallback(
    // The end date is inclusive for the person choosing it.
    () => partnerCall('summary', { from: from || null, to: to ? new Date(new Date(to).getTime() + 86400000).toISOString() : null }),
    [from, to],
  );
  const summary = useLoad<any>(loadSummary);
  const totals = summary.data?.totals;
  const activate = useAction();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const stat = (label: string, value: React.ReactNode, big = false) => (
    <div className="rounded-2xl bg-white/[0.06] p-4">
      <div className="text-[13px] text-white/60">{label}</div>
      <div className={`mt-1 font-black text-white ${big ? 'text-[26px]' : 'text-[18px]'}`}>{value}</div>
    </div>
  );
  const dateInput = 'min-h-10 rounded-xl border border-white/15 bg-white/[0.06] px-3 text-[14px] text-white [color-scheme:dark]';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label="حسابي" onClick={(e) => e.stopPropagation()} className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-[32px] border border-white/10 bg-[#161618] px-5 pb-8 pt-3 text-white sm:rounded-[32px]">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/25 sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="text-[24px] font-black" style={{ fontFamily: partnerDisplay }}>حسابي</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-white/70">
          من <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={dateInput} />
          إلى <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={dateInput} />
        </div>
        {summary.error && <p className="mt-3 text-[13px] font-bold text-[#FF8A80]">{summary.error}</p>}
        {totals && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="col-span-2">{stat('المتبقي لك', money(totals.remaining), true)}</div>
            {stat('عدد العملاء', totals.customers)}
            {stat('المستحق', money(totals.earned))}
            {stat('المصروف', money(totals.paid))}
            {stat('آخر صرف', formatDate(totals.lastPayoutAt))}
          </div>
        )}
        {totals?.renewalsUnpriced > 0 && <p className="mt-3 text-[13px] leading-6 text-white/60">لديك {totals.renewalsUnpriced} تجديدًا لم تُحتسب قيمته بعد؛ تضاف إلى المستحق عند احتسابها.</p>}
        {summary.data?.payouts.length > 0 && (
          <ul className="mt-5 divide-y divide-white/10 rounded-2xl bg-white/[0.04] px-4 text-[14px]">
            {summary.data.payouts.map((payout: any, index: number) => (
              <li key={index} className="flex min-h-12 items-center justify-between gap-3">
                <span>صرف {money(payout.amount)}{payout.note && <span className="ms-2 text-[12px] text-white/50">{payout.note}</span>}</span>
                <span className="text-[12px] text-white/50">{formatDate(payout.paid_at)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 rounded-2xl bg-white/[0.04] p-4 text-[14px] leading-6 text-white/75">
          {partner.priceAnnual === null ? 'لم تحدد الإدارة سعرك بعد. تواصل معنا لتفعيل البيع.' : partner.saleAnnual === null ? <>
            <p>سعرك جاهز، فعّله لتبدأ البيع.</p>
            <button type="button" disabled={activate.busy} onClick={() => activate.run(async () => { await partnerCall('storefront.save', {}); window.location.reload(); })} className="mt-3 min-h-11 rounded-full bg-white px-5 font-bold text-[#0B0B0C]">{activate.busy ? 'جارٍ التفعيل…' : 'تفعيل السعر'}</button>
          </> : <>اشتراك سنوي بـ <b className="text-white">{partner.saleAnnual} ريال</b>، ربحك من كل اشتراك جديد <b className="text-white">{Math.round((partner.saleAnnual - partner.priceAnnual) * 100) / 100} ريال</b>.</>}
          {activate.error && <p className="mt-2 font-bold text-[#FF8A80]">{activate.error}</p>}
        </div>
      </section>
    </div>
  );
}

type LogEntry = { key: string; name: string; number: number; username?: string; date: string; status: string; tone: string; order?: any; kind: 'draft' | 'awaiting' | 'done' | 'cancelled'; detail?: string };

// One log of every gifted page, newest first, its state as a quiet label.
function GiftLog({ partner, stopped }: { partner: PartnerAccount; stopped: boolean }) {
  const loadOrders = useCallback(() => partnerCall('orders.list'), []);
  const orders = useLoad<any>(loadOrders);
  const action = useAction(orders.reload);
  const [open, setOpen] = useState<string | null>(null);
  const data = orders.data;
  const entries: LogEntry[] = data ? [
    ...(data.drafts ?? []).map((o: any) => ({ key: `d${o.id}`, name: o.customer_name, number: o.order_number, username: o.username, date: o.created_at, status: o.ready_at ? 'جاهز للإرسال' : 'قيد التجهيز', tone: 'text-white/70', order: o, kind: 'draft' as const })),
    ...(data.awaiting ?? []).map((o: any) => ({ key: `a${o.id}`, name: o.customer_name, number: o.order_number, username: o.username, date: o.created_at, status: o.revision_requested_at ? 'طلب تعديل' : o.with_design && !o.approved_at ? 'بانتظار موافقته' : 'بانتظار الدفع', tone: o.revision_requested_at ? 'text-[#FF8A80]' : 'text-[#FFC266]', order: o, kind: 'awaiting' as const, detail: o.revision_note })),
    ...(data.completed ?? []).map((o: any) => ({ key: `c${o.order_number}`, name: o.customer_name, number: o.order_number, date: o.completed_at, status: `مكتمل · ${money(o.commission)}`, tone: 'text-[#7EE2A8]', kind: 'done' as const })),
    ...(data.cancelled ?? []).map((o: any) => ({ key: `x${o.order_number}`, name: o.customer_name, number: o.order_number, date: o.cancelled_at, status: 'ملغى', tone: 'text-white/40', kind: 'cancelled' as const })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) : [];
  const small = 'flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-[13px] font-bold text-white';
  const cancel = (o: any) => window.confirm(`إلغاء الطلب #${o.order_number}؟`) && action.run(() => partnerCall('orders.cancel', { id: o.id }));

  return (
    <section className={`${glassCard} p-5`}>
      <h2 className="px-1 text-[20px] font-black" style={{ fontFamily: partnerDisplay }}>سجل الصفحات المهداة</h2>
      {(orders.error || action.error) && <p className="mt-3 px-1 text-[13px] font-bold text-[#FF8A80]">{orders.error || action.error}</p>}
      {data && entries.length === 0 && <p className="mt-6 pb-4 text-center text-[15px] text-white/60">ما أهديت صفحات بعد. ابدأ من «أهدِ صفحة».</p>}
      <ul className="mt-3 divide-y divide-white/10">
        {entries.map((entry) => {
          const actionable = entry.kind === 'draft' || entry.kind === 'awaiting';
          const expanded = open === entry.key;
          return (
            <li key={entry.key}>
              <button type="button" disabled={!actionable} aria-expanded={actionable ? expanded : undefined} onClick={() => setOpen(expanded ? null : entry.key)} className="flex min-h-[60px] w-full items-center gap-3 px-1 text-start">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-bold text-white">{entry.name}</span>
                  <span className="block truncate text-[12px] text-white/50">#{entry.number}{entry.username && <> · <span dir="ltr">{entry.username}.{ROOT_DOMAIN}</span></>} · {formatDate(entry.date)}</span>
                </span>
                <span className={`shrink-0 text-[13px] font-bold ${entry.tone}`}>{entry.status}</span>
                {actionable && <ChevronDown className={`h-4 w-4 shrink-0 text-white/40 transition-transform ${expanded ? 'rotate-180' : ''}`} />}
              </button>
              {expanded && entry.order && (
                <div className="flex flex-wrap gap-2 px-1 pb-4">
                  {entry.detail && <p className="w-full rounded-xl bg-[#FF8A80]/10 p-3 text-[13px] leading-6 text-[#FFB4AE]">طلبه: {entry.detail}</p>}
                  {entry.kind === 'awaiting' && <CopyLink link={entry.order.payLink} />}
                  {!stopped && <Link to={partnerLink(`edit/${entry.order.id}`)} className={small}><Pencil className="h-3.5 w-3.5" />{entry.kind === 'draft' ? (entry.order.ready_at ? 'مراجعة وإرسال' : 'متابعة التصميم') : 'تعديل التصميم'}</Link>}
                  {entry.kind === 'awaiting' && !stopped && (
                    <button type="button" disabled={action.busy} className={small} onClick={() => action.run(async () => { const response = await partnerCall('orders.resend', { id: entry.order.id }); if (!response.emailed && !partner.testMode) throw new Error('تعذر إرسال البريد. انسخ الرابط وأرسله له.'); })}>
                      {entry.order.revision_requested_at ? 'إرسال النسخة المعدّلة' : 'إعادة الإرسال بالبريد'}
                    </button>
                  )}
                  <button type="button" disabled={action.busy} className={`${small} !bg-transparent !text-[#FF8A80]`} onClick={() => cancel(entry.order)}>إلغاء</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {data && <p className="mt-2 px-1 text-[12px] leading-5 text-white/45">الطلب غير المدفوع يختفي بعد {data.windowDays} أيام، والملغى يبقى 30 يومًا.</p>}
    </section>
  );
}

function Dashboard({ partner, onLogout }: { partner: PartnerAccount; onLogout: () => void }) {
  const [account, setAccount] = useState(false);
  const stopped = partner.status !== 'active';
  const round = 'flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 text-[14px] font-bold text-white backdrop-blur-xl';

  return (
    <PartnerStage wide>
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-bold text-white/55">بوابة شركاء {BRAND_NAME}</p>
          <h1 className="truncate text-[28px] font-black leading-tight" style={{ fontFamily: partnerDisplay }}>{partner.shopName}</h1>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => setAccount(true)} className={round}><Wallet className="h-4 w-4" />حسابي</button>
          <button type="button" onClick={onLogout} aria-label="خروج" className={`${round} !px-3`}><LogOut className="h-4 w-4" /></button>
        </div>
      </header>

      {stopped && <p className="mt-5 rounded-2xl border border-[#FFC266]/30 bg-[#FFC266]/10 p-4 text-[14px] leading-6 text-[#FFD9A0]">حسابك موقوف حاليًا: لا يمكن إهداء صفحات جديدة. سجلاتك وعمولاتك محفوظة. تواصل مع إدارة {BRAND_NAME}.</p>}

      {/* Phone: QR, then the gift button, then the log. Desktop: QR beside them. */}
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
        <div className="lg:sticky lg:top-8"><LinkHero partner={partner} /></div>
        <div className="space-y-5">
          <GiftButton disabled={stopped} />
          <GiftLog partner={partner} stopped={stopped} />
        </div>
      </div>

      {account && <AccountSheet partner={partner} onClose={() => setAccount(false)} />}
    </PartnerStage>
  );
}

export default function PartnerPortal() {
  const [partner, setPartner] = useState<PartnerAccount | null>(null);
  const [checking, setChecking] = useState(Boolean(getPartnerToken()));

  useEffect(() => {
    document.title = `شركاء ${BRAND_NAME}`;

    if (!getPartnerToken()) return;

    partnerCall<{ partner: PartnerAccount }>('me')
      .then((response) => setPartner(response.partner))
      .catch(() => setPartnerToken(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return <div className="min-h-screen bg-[#0B0B0C]" />;
  }

  return (
    <div dir="rtl" style={{ fontFamily: 'Tajawal, sans-serif' }}>
      {partner ? (
        <Dashboard
          partner={partner}
          onLogout={() => {
            setPartnerToken(null);
            setPartner(null);
          }}
        />
      ) : (
        <PartnerLogin onLogin={setPartner} />
      )}
    </div>
  );
}
