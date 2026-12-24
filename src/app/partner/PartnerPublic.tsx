import { PageView } from '../components/PageView';
import { digitsOnly } from '../lib/digits';
import { mergeWithDefaults } from '../context/PageContext';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { BRAND_NAME, ROOT_DOMAIN, SUPPORT_WHATSAPP, partnerLink } from '../lib/site';
import { OnwanMark } from '../components/OnwanLogo';
import { useAuthSuccess } from '../lib/useAuthSuccess';
import { Button, ErrorNote, Field, PLAN_NAMES, inputClass, useAction } from '../admin/ui';
import { partnerCall } from './partnerApi';
import { PasswordInput } from '../components/PasswordInput';
import { TurnstileBox, useHumanOk } from '../lib/turnstile';

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4" dir="rtl" style={{ fontFamily: 'Tajawal, sans-serif' }}>
      <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-lg">
        <h1 className="text-xl font-black text-gray-900">{title}</h1>
        {children}
      </div>
    </div>
  );
}

// The partner pages' shared look (owner, 23 Dec 2026): a dark stage with
// Onwan's orange light, used by the application and the portal sign-in.
// LOCAL PREVIEW ONLY: Thmanyah fonts await written permission from thmanyah;
// the files live in local-fonts/ and are never built or deployed. Elsewhere
// the pages fall back to Tajawal/Cairo.
const localFonts = typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1|100\.\d+\.\d+\.\d+|.+\.ts\.net)$/.test(window.location.hostname);
export const fontCss = localFonts ? [
  ['Thmanyah Sans', 'thmanyahsans-Regular', 400], ['Thmanyah Sans', 'thmanyahsans-Bold', 700], ['Thmanyah Sans', 'thmanyahsans-Black', 900],
  ['Thmanyah Display', 'thmanyahserifdisplay-Bold', 700], ['Thmanyah Display', 'thmanyahserifdisplay-Black', 900],
].map(([family, file, weight]) => `@font-face{font-family:'${family}';src:url(/_local-fonts/${file}.woff2) format('woff2');font-weight:${weight};font-display:swap}`).join('') : '';
export const partnerDisplay = "'Thmanyah Display', Cairo, sans-serif";

// tint: a shop's own colour replaces the orange light (front door, phase51).
// contained: fills its box instead of the screen (the panel's live preview).
export function PartnerStage({ children, wide = false, tint, contained = false }: { children: React.ReactNode; wide?: boolean; tint?: string; contained?: boolean }) {
  return (
    // overflow: clip (not hidden): the glows reach past the edges, and a hidden
    // overflow can still be scrolled sideways when a field takes focus.
    <div className={`relative ${contained ? 'h-full overflow-y-auto [overflow-x:clip]' : 'min-h-screen [overflow:clip]'} bg-[#0B0B0C] text-white`} dir="rtl" style={{ fontFamily: "'Thmanyah Sans', Tajawal, sans-serif" }}>
      <style>{`${fontCss}@keyframes onwanDrift{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(24px,18px) scale(1.12)}}`}</style>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 [overflow:clip]">
        <div className="absolute -top-40 -right-24 h-[420px] w-[420px] rounded-full bg-[#FF6B2C] opacity-70 blur-[100px] motion-safe:animate-[onwanDrift_14s_ease-in-out_infinite]" style={tint ? { background: tint } : undefined} />
        <div className="absolute top-40 -left-32 h-[360px] w-[360px] rounded-full bg-[#FFB020] opacity-40 blur-[120px] motion-safe:animate-[onwanDrift_18s_ease-in-out_infinite_reverse]" style={tint ? { background: tint, opacity: 0.3 } : undefined} />
        <div className="absolute bottom-[-160px] right-10 h-[320px] w-[320px] rounded-full bg-[#E6306B] opacity-35 blur-[120px]" style={tint ? { background: tint, opacity: 0.2 } : undefined} />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_30%,#0B0B0C_95%)]" />
      </div>
      <div className={`relative mx-auto px-5 pb-12 pt-10 ${wide ? 'max-w-5xl' : 'max-w-[440px]'}`}>{children}</div>
    </div>
  );
}

// The brand mark on its light tile, like an app icon on a dark Home Screen.
export function PartnerBrand() {
  return (
    <div aria-label={BRAND_NAME} className="inline-flex items-center gap-2.5">
      <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#F8F8F6] shadow-[0_6px_24px_rgba(255,107,44,0.35)]"><OnwanMark className="h-8 w-8" /></span>
      <span className="text-[26px] font-bold leading-none text-white">{BRAND_NAME}</span>
    </div>
  );
}

// Glass rows and the one prominent button, shared by both partner pages.
export const partnerGlass = 'divide-y divide-white/10 overflow-hidden rounded-[26px] border border-white/15 bg-white/[0.07] shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl';
export const partnerInput = 'min-w-0 flex-1 bg-transparent py-3.5 text-[17px] text-white placeholder:text-white/45 caret-[#FF6B2C] focus:outline-none';
export const partnerButton = 'relative flex min-h-[58px] w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-l from-[#FFB020] via-[#FF6B2C] to-[#FF3D7F] text-[18px] font-black text-white shadow-[0_10px_40px_rgba(255,107,44,0.5)] transition active:scale-[0.98] disabled:from-white/10 disabled:via-white/10 disabled:to-white/10 disabled:text-white/55 disabled:shadow-none';

// B2B-01 / note 54: partnership application — the brand, a heading, three
// short benefits, then a short form with no password. The account opens after approval, and
// sign-in is by a code sent to the email.
export function PartnerApply() {
  const humanOk = useHumanOk();
  const [form, setForm] = useState({ shopName: '', email: '', phone: '', city: '' });
  const [done, setDone] = useState('');
  // Fix 3: flag a wrong email once the person leaves the field, not while typing.
  const [emailTouched, setEmailTouched] = useState(false);
  const action = useAction();
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: event.target.value });
  const field = 'min-w-0 flex-1 bg-transparent py-3.5 text-[17px] text-white placeholder:text-white/45 caret-[#FF6B2C] focus:outline-none';
  const ready = form.shopName.trim().length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) && form.phone.length >= 9 && form.city.trim().length > 1;
  const emailBad = emailTouched && form.email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  // Fix 1: say what is still missing instead of a silent grey button.
  const missing = [
    form.shopName.trim().length > 1 ? '' : 'الاسم',
    form.phone.length >= 9 ? '' : 'الجوال',
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ? '' : 'البريد',
    form.city.trim().length > 1 ? '' : 'المدينة',
  ].filter(Boolean);

  // Bold redesign (23 Dec 2026): a dark stage with Onwan's orange light, giant
  // gradient type and a frosted-glass form. Apple rules kept: inputs right under
  // one heading, one prominent button, 4.5:1 contrast, motion only when allowed.
  const display = partnerDisplay;
  const stage = (children: React.ReactNode) => <PartnerStage>{children}</PartnerStage>;

  if (done) {
    return stage(
      <div className="flex min-h-[80vh] flex-col items-center justify-center text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#FFB020] to-[#FF6B2C] text-4xl font-black text-[#0B0B0C] shadow-[0_0_60px_rgba(255,107,44,0.55)]">✓</span>
        <h1 className="mt-6 text-[34px] font-black leading-tight" style={{ fontFamily: display }}>شكرًا لك</h1>
        <p className="mt-3 text-[17px] leading-8 text-white/75">سيتم التواصل معك بأسرع وقت.</p>
        {SUPPORT_WHATSAPP && (
          <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="mt-8 flex min-h-[52px] w-full items-center justify-center rounded-2xl border border-white/15 bg-white/[0.07] text-[15px] font-bold text-white backdrop-blur-xl">
            للاستفسار: واتساب <span dir="ltr" className="ms-1 text-white/70">+{SUPPORT_WHATSAPP}</span>
          </a>
        )}
      </div>
    );
  }


  return stage(
    <>
      <header className="text-center">
        <div aria-label={BRAND_NAME} className="inline-flex items-center gap-2.5">
          {/* The mark sits on its own light tile, like an app icon on a dark Home Screen. */}
          <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#F8F8F6] shadow-[0_6px_24px_rgba(255,107,44,0.35)]"><OnwanMark className="h-8 w-8" /></span>
          <span className="text-[26px] font-bold leading-none text-white">{BRAND_NAME}</span>
        </div>
        <h1 className="mt-7 text-[46px] font-black leading-[1.05] tracking-tight" style={{ fontFamily: display }}>
          كن شريكًا
        </h1>
        {/* Two short benefits as quiet text: no pills, no repeated dots. */}
        <p className="mt-4 flex items-center justify-center gap-3 text-[15px] font-bold text-white/80">
          <span>ربح من أول اشتراك</span>
          <span aria-hidden="true" className="h-4 w-px bg-white/25" />
          <span>بوابة سهلة</span>
        </p>
      </header>

      <form className="mt-8 space-y-4" onSubmit={(event) => { event.preventDefault(); action.run(async () => setDone((await partnerCall('apply', { ...form, contactName: form.shopName })).message)); }}>
        <div className="divide-y divide-white/10 overflow-hidden rounded-[26px] border border-white/15 bg-white/[0.07] shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
          {([
            ['shopName', 'الاسم', 'اسمك أو اسم منشأتك', { autoComplete: 'name' }],
            ['phone', 'الجوال', '05XXXXXXXX', { dir: 'ltr', inputMode: 'numeric' as const, autoComplete: 'tel-national' }],
            ['email', 'البريد', 'name@example.com', { dir: 'ltr', type: 'email', autoComplete: 'email' }],
            ['city', 'المدينة', 'مثل: الرياض', { autoComplete: 'address-level2' }],
          ] as const).map(([key, label, placeholder, extra]) => (
            <label key={key} className="flex min-h-[56px] items-center gap-3 px-5 transition-colors focus-within:bg-white/[0.06]">
              <span className="w-16 shrink-0 text-[15px] font-bold text-white/90">{label}</span>
              <input value={form[key]} onChange={key === 'phone' ? (e) => setForm({ ...form, phone: e.target.value.replace(/[^0-9]/g, '') }) : key === 'email' ? (e) => setForm({ ...form, email: e.target.value.trim() }) : set(key)} onBlur={key === 'email' ? () => setEmailTouched(true) : undefined} aria-invalid={key === 'email' && emailBad ? true : undefined} placeholder={placeholder} className={field} {...extra} style={extra && 'dir' in extra ? { textAlign: 'right' } : undefined} />
            </label>
          ))}
        </div>
        {emailBad && <p className="-mt-1 px-2 text-[13px] font-bold text-[#FF8A80]">البريد غير صحيح، تأكد منه مثل name@example.com</p>}
        <TurnstileBox />
        <ErrorNote message={action.error} />
        <button type="submit" disabled={action.busy || !ready || !humanOk} className="relative flex min-h-[58px] w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-l from-[#FFB020] via-[#FF6B2C] to-[#FF3D7F] text-[18px] font-black text-white shadow-[0_10px_40px_rgba(255,107,44,0.5)] transition active:scale-[0.98] disabled:from-white/10 disabled:via-white/10 disabled:to-white/10 disabled:text-white/55 disabled:shadow-none" style={{ fontFamily: display }}>
          {action.busy ? 'لحظات…' : 'إرسال طلب الشراكة'}
        </button>
        {missing.length > 0 && <p className="text-center text-[13px] text-white/60">باقي: {missing.join('، ')}</p>}
      </form>
      {/* One address for everyone: existing partners sign in from here. */}
      <p className="mt-8 text-center text-[15px] text-white/70">شريك من قبل؟ <a href={partnerLink('login')} className="font-bold text-[#FF8A55]">ادخل البوابة</a></p>
    </>
  );
}

// The customer's side of the link a partner sends them.
export function PayOrder() {
  const { token } = useParams();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  // Note 64: the customer sees the real page first, then approves or asks for changes.
  const [stage, setStage] = useState<'review' | 'checkout' | 'changes' | 'changesSent'>('review');
  const [note, setNote] = useState('');
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  // Note 57: the test payment (DEMO_PRICES only) and the link it returns.
  const [setupLink, setSetupLink] = useState('');

  useEffect(() => {
    partnerCall('order.view', { token })
      .then((response) => {
        setData(response);
        // Without a design there is nothing to review: straight to the order.
        if (!response.order.withDesign) setStage('checkout');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'تعذر تحميل الطلب.'));
  }, [token]);

  if (error) return <Shell title="رابط الطلب"><ErrorNote message={error} /></Shell>;
  if (!data) return <Shell title="رابط الطلب"><p className="text-sm text-gray-500">جاري التحميل...</p></Shell>;

  const { order } = data;
  const open = order.status === 'awaiting_payment' && data.pageData !== null;
  const run = async (step: () => Promise<void>) => {
    setBusy(true);
    setActionError('');
    try { await step(); } catch (err) { setActionError(err instanceof Error ? err.message : 'تعذر تنفيذ الطلب.'); } finally { setBusy(false); }
  };
  const whatsapp = order.partnerPhone ? `https://wa.me/${String(order.partnerPhone).replace(/\D/g, '').replace(/^0/, '966')}` : '';
  const sheet = 'w-full max-w-md rounded-t-[28px] bg-[#F5F5F3] px-5 pb-7 pt-5 sm:rounded-[28px]';
  const primary = 'flex min-h-[52px] w-full items-center justify-center rounded-2xl text-[17px] font-bold text-white disabled:opacity-50';

  const checkout = (
    <div className="space-y-4">
      {!setupLink && <h2 className="text-center text-[22px] font-black text-[#111111]" style={{ fontFamily: 'Cairo, sans-serif' }}>مراجعة الطلب</h2>}
      {setupLink ? (
        <FinishAccount setupLink={setupLink} username={order.username} />
      ) : (
        <>
          <dl className="divide-y divide-[#E7E7E7] overflow-hidden rounded-2xl bg-white text-[15px]">
            {[
              ['رابط الصفحة', <span dir="ltr">{order.username}.{ROOT_DOMAIN}</span>],
              ['عن طريق', order.shopName],
              [`اشتراك ${PLAN_NAMES[order.plan]}`, `${order.price} ريال`],
              ...(order.withDesign ? [['التصميم', order.designPrice ? `${order.designPrice} ريال` : 'مجانًا']] : []),
            ].map(([label, value]) => <div key={String(label)} className="flex min-h-[48px] items-center justify-between gap-3 px-4"><dt className="text-[#737373]">{label}</dt><dd className="font-bold text-[#111111]">{value}</dd></div>)}
            <div className="flex min-h-[52px] items-center justify-between px-4 text-[17px]"><dt className="font-black">الإجمالي</dt><dd className="font-black">{order.total} ريال</dd></div>
          </dl>
          {/* Note 62: the customer reads and accepts the terms themself. */}
          <ul className="space-y-1.5 rounded-2xl bg-white px-4 py-3 text-[13px] leading-6 text-[#262626]">
            <li>• يبدأ الاشتراك وتُنشر الصفحة بعد تأكيد الدفع فقط.</li>
            <li>• الصفحة والحساب ملكك وحدك، ولا يملك الشريك أي صلاحية عليهما بعد الدفع.</li>
            {order.withDesign && <li>• صفحتك مجهزة مسبقًا بالتصميم الذي عاينته، وتستطيع إدارتها وتعديلها بعد الشراء.</li>}
            {!order.withDesign && <li>• بعد الشراء، صمّم صفحتك بنفسك باستخدام أدوات {BRAND_NAME}.</li>}
          </ul>
          <label className="flex items-start gap-2 px-1 text-[13px] text-[#262626]"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1 h-4 w-4 accent-[#FF6B2C]" />اطلعت على تفاصيل الطلب والشروط وأوافق عليها.</label>
          {open && data.testMode ? (
            <>
              <button disabled={busy || !terms} onClick={() => run(async () => setSetupLink((await partnerCall('order.testPay', { token, termsAccepted: true })).setupLink))} className={`${primary} bg-[#16A34A]`}>{busy ? 'لحظات…' : `ادفع ${order.total} ريال (تجريبي)`}</button>
              <p className="text-center text-xs font-bold text-[#9a5b00]">وضع الاختبار — لا تُحصَّل أي مبالغ.</p>
            </>
          ) : open ? (
            <p className="rounded-xl bg-[#ff9500]/12 px-4 py-3 text-[13px] leading-6 text-[#9a5b00]">الدفع الإلكتروني عبر بوابة عنوان يُفعَّل قريبًا. بعد إتمام الدفع تُنشر صفحتك ويصلك على بريدك رابط إنشاء كلمة المرور.</p>
          ) : order.status === 'completed' ? (
            <p className="rounded-xl bg-[#16A34A]/12 px-4 py-3 text-[13px] text-[#15803D]">تم تأكيد الدفع وصفحتك منشورة. وصلك على بريدك رابط إنشاء كلمة المرور.</p>
          ) : <p className="rounded-xl bg-white px-4 py-3 text-[13px] text-[#737373]">انتهت مهلة هذا الطلب. تواصل مع الشريك.</p>}
          {actionError && <ErrorNote message={actionError} />}
          {order.withDesign && open && <button onClick={() => setStage('review')} className="block w-full text-center text-[15px] text-[#C2410C]">العودة إلى التصميم</button>}
        </>
      )}
    </div>
  );

  // Without a design: the order on its own.
  if (!order.withDesign || !data.pageData) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F5F3] p-4" dir="rtl" style={{ fontFamily: 'Tajawal, sans-serif' }}>
        <div className="w-full max-w-md">{checkout}</div>
      </main>
    );
  }

  // With a design: the page itself, as it will be published, under a slim bar.
  return (
    <div dir="rtl" style={{ fontFamily: 'Tajawal, sans-serif' }}>
      <div className="sticky top-0 z-40 border-b border-black/5 bg-white/90 px-4 py-2.5 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] leading-5 text-[#111111]"><b>تصميم صفحتك جاهز للمراجعة</b><span className="text-[#737373]"> · الدفع مطلوب للتفعيل</span></p>
          {open && (
            <div className="flex gap-2">
              <button onClick={() => { setActionError(''); setStage('changes'); }} className="rounded-full bg-[#F5F5F3] px-4 py-2 text-[13px] font-bold text-[#111111]">طلب تعديل</button>
              <button disabled={busy} onClick={() => run(async () => { await partnerCall('order.approve', { token }); setStage('checkout'); })} className="rounded-full bg-[#FF6B2C] px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50">موافق، متابعة الدفع</button>
            </div>
          )}
        </div>
      </div>

      {/* The real public page; its own links work, nothing can be edited. */}
      <PageView data={mergeWithDefaults({ ...data.pageData, username: order.username })} variant="public" />

      {stage !== 'review' && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center sm:p-4" onClick={() => !busy && setStage('review')}>
          <section className={`${sheet} max-h-[92dvh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
            {stage === 'checkout' && checkout}
            {stage === 'changes' && (
              <div className="space-y-4">
                <h2 className="text-center text-[22px] font-black text-[#111111]" style={{ fontFamily: 'Cairo, sans-serif' }}>طلب تعديل</h2>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} maxLength={1000} placeholder="ما الذي تريد تغييره؟ مثل: لون الأزرار، صورة الغلاف، نص الوصف…" className="w-full resize-none rounded-2xl bg-white p-4 text-[16px] leading-7 text-[#111111] placeholder:text-[#D4D4D4] focus:outline-none" />
                {actionError && <ErrorNote message={actionError} />}
                <button disabled={busy || note.trim().length < 3} onClick={() => run(async () => { await partnerCall('order.requestChanges', { token, note }); setStage('changesSent'); })} className={`${primary} bg-[#111111]`}>{busy ? 'لحظات…' : 'إرسال للشريك'}</button>
                {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="block text-center text-[15px] font-bold text-[#15803D]">أو تواصل مع {order.shopName} على واتساب</a>}
              </div>
            )}
            {stage === 'changesSent' && (
              <div className="space-y-3 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#111111] text-2xl text-white">✓</span>
                <h2 className="text-[22px] font-black text-[#111111]" style={{ fontFamily: 'Cairo, sans-serif' }}>وصل طلبك للشريك</h2>
                <p className="text-[15px] leading-7 text-[#737373]">يعدّل {order.shopName} التصميم ويرسل لك النسخة الجديدة على هذا الرابط نفسه.</p>
                <button onClick={() => setStage('review')} className="block w-full text-center text-[15px] text-[#C2410C]">العودة إلى التصميم</button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

// Note 73: straight after paying — a code to the account's email plus a
// password, then the customer is signed in and lands in their editor. The
// emailed set-password link stays as the fallback.
function FinishAccount({ setupLink, username }: { setupLink: string; username: string }) {
  const token = setupLink.split('/welcome/')[1] ?? '';
  const onSuccess = useAuthSuccess();
  const [sent, setSent] = useState<{ email: string } | null>(null);
  const [wait, setWait] = useState(0);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async () => {
    try {
      setError('');
      const response = await partnerCall<{ email: string; retryAfter: number }>('welcome.sendCode', { token });
      setSent(response);
      setWait(response.retryAfter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال الرمز.');
    }
  };
  useEffect(() => { void send(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try { onSuccess(await partnerCall('welcome.complete', { token, code, password })); }
        catch (err) { setError(err instanceof Error ? err.message : 'تعذر إنشاء الحساب.'); }
        finally { setBusy(false); }
      }}
    >
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#16A34A] text-2xl text-white">✓</span>
        <h2 className="mt-3 text-[22px] font-black text-[#111111]" style={{ fontFamily: 'Cairo, sans-serif' }}>تم الدفع بنجاح!</h2>
        <p className="mt-1 text-[15px] text-[#737373]">بقيت خطوة واحدة للدخول إلى صفحتك <span dir="ltr">{username}.{ROOT_DOMAIN}</span></p>
      </div>
      <div className="divide-y divide-[#E7E7E7] overflow-hidden rounded-2xl bg-white">
        <label className="block px-4 py-2">
          <span className="text-[13px] text-[#737373]">{sent ? <>الرمز المرسل إلى <span dir="ltr">{sent.email}</span></> : 'رمز التأكيد'}</span>
          <input value={code} onChange={(e) => { setCode(digitsOnly(e.target.value).slice(0, 4)); setError(''); }} inputMode="numeric" autoComplete="one-time-code" placeholder="• • • •" aria-label="رمز التأكيد" className="w-full bg-transparent py-2 text-center text-2xl tracking-[0.6em] text-[#111111] placeholder:text-[#D4D4D4] focus:outline-none" dir="ltr" />
        </label>
        <label className="block px-4 py-2">
          <span className="text-[13px] text-[#737373]">كلمة المرور (8 أحرف على الأقل)</span>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" aria-label="كلمة المرور" className="w-full bg-transparent py-2 text-[17px] text-[#111111] focus:outline-none" dir="ltr" />
        </label>
      </div>
      {error && <p role="alert" className="px-1 text-[13px] text-[#DC2626]">{error}</p>}
      <button type="submit" disabled={busy || code.length !== 4 || password.length < 8} className="flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#111111] text-[17px] font-bold text-white disabled:bg-[#E7E7E7] disabled:text-[#737373]" style={{ fontFamily: 'Cairo, sans-serif' }}>
        {busy ? 'لحظات…' : 'إنشاء حسابي والدخول'}
      </button>
      <button type="button" disabled={wait > 0} onClick={() => void send()} className="block w-full text-center text-[15px] text-[#C2410C] disabled:text-[#737373]">
        {wait > 0 ? `إعادة إرسال الرمز بعد ${wait} ث` : 'إعادة إرسال الرمز'}
      </button>
      <p className="text-center text-xs leading-5 text-[#737373]">إن غادرت الآن، تستطيع إكمال هذه الخطوة لاحقًا من الرابط الآمن في بريدك.</p>
    </form>
  );
}

// B2B-05: first entry — the customer creates their own password.
export function Welcome() {
  const { token } = useParams();
  const [info, setInfo] = useState<{ email: string; username: string } | null>(null);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();
  const onSuccess = useAuthSuccess();

  useEffect(() => {
    partnerCall('welcome.view', { token })
      .then(setInfo)
      .catch((err) => setError(err instanceof Error ? err.message : 'الرابط غير صالح.'));
  }, [token]);

  if (error) {
    return (
      <Shell title="إنشاء كلمة المرور">
        <ErrorNote message={error} />
        <Link to="/reset-password" className="block text-center text-sm font-semibold text-emerald-700 hover:underline">
          نسيت كلمة المرور
        </Link>
      </Shell>
    );
  }

  return (
    <Shell title={`مرحبًا بك في ${BRAND_NAME}`}>
      {info && (
        <>
          <p className="text-sm text-gray-700">
            صفحتك <span dir="ltr" className="font-semibold">{info.username}.{ROOT_DOMAIN}</span> جاهزة. هذا الحساب مستقل وملكك وحدك: الشريك الذي
            سجّلك لا يملك كلمة مرورك ولا يستطيع الدخول أو التعديل.
          </p>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              action.run(async () => onSuccess(await partnerCall('welcome.setPassword', { token, password })));
            }}
          >
            <Field label="بريد الدخول">
              <input value={info.email} readOnly className={`${inputClass} bg-gray-50`} dir="ltr" />
            </Field>
            <Field label="كلمة المرور (8 أحرف على الأقل)">
              <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} dir="ltr" autoComplete="new-password" autoFocus />
            </Field>
            <ErrorNote message={action.error} />
            <Button tone="primary" type="submit" className="w-full" disabled={action.busy || password.length < 8}>
              حفظ كلمة المرور والدخول
            </Button>
          </form>
        </>
      )}
    </Shell>
  );
}
