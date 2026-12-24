import { journeyPath, type JourneyKind } from '../lib/journey';
import { PUBLIC_PLAN_PRICES } from '../../../shared/planPrices';
import { Link } from 'react-router';
import { useEffect, useState } from 'react';
import { ArrowLeft, ImageIcon, Link2, Images, QrCode, UserPlus } from 'lucide-react';
import { SUPPORT_WHATSAPP } from '../lib/site';
import { OnwanLogo } from '../components/OnwanLogo';
import { BrandFooter } from '../components/BrandFooter';
import { clearLocalAccountData, clearSessionToken, getSessionToken } from '../lib/session';
import { onboardingPending } from '../lib/journeyOnboarding';
// Thmanyah: local preview only (awaiting permission); falls back to Cairo elsewhere.
import { fontCss, partnerDisplay } from '../partner/PartnerPublic';

// Owner, 24 Dec 2026: the home page rebuilt on three methods together:
//  - the landing-page skill: Orient → Match → Demonstrate → (Prove) → De-risk → Convert;
//  - Google ABCD: strong first seconds, the product as hero, people using it, one clear action;
//  - Apple's product-page rules: most visuals are the real interface, one idea per shot,
//    short captions that add to the picture, nothing invented.
// Images arrive later from the owner: fill `src` here and the placeholder turns into the picture.
// No proof section yet: no invented customers, numbers or quotes (add when real ones exist).
const IMG = {
  hero: { src: '/home/hero-person.svg', label: 'صورة ٥ — صاحب محل يمد جواله وعليه صفحته' },
  page: { src: '/home/shot-1.svg', label: 'لقطة ١ — صفحة كاملة' },
  media: { src: '/home/shot-2.svg', label: 'لقطة ٢ — الصور والمقاطع' },
  share: { src: '/home/shot-3.svg', label: 'لقطة ٣ — الباركود وبطاقة المحفظة' },
  contact: { src: '/home/shot-4.svg', label: 'لقطة ٤ — حفظ جهة الاتصال' },
  people: [
    { src: '', label: 'صورة ٦أ — مصوّرة مستقلة' },
    { src: '', label: 'صورة ٦ب — صاحب محل ورد' },
    { src: '', label: 'صورة ٦ج — موظف في مكتبه' },
  ],
  scan: { src: '', label: 'صورة ٧ — زبون يمسح باركود على الكاونتر' },
};

function Picture({ src, label, alt, className = '' }: { src: string; label: string; alt: string; className?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" decoding="async" className={`h-full w-full object-cover ${className}`} />;
  return (
    <div role="img" aria-label={alt} className={`flex h-full w-full flex-col items-center justify-center gap-2 border-2 border-dashed border-[#FF6B2C]/30 bg-[#FF6B2C]/[0.04] p-4 text-center text-[13px] font-bold text-[#FF6B2C]/70 ${className}`}>
      <ImageIcon size={26} aria-hidden="true" />{label}
    </div>
  );
}

// The hero's moving part: a name typing itself into a real Onwan address.
const NAMES = ['qahwa', 'studio', 'ward', 'ahmad'];
function TypedAddress() {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [text, setText] = useState(reduced ? NAMES[0] : '');
  useEffect(() => {
    if (reduced) return;
    let word = 0, len = 0, back = false, wait = 0;
    const timer = window.setInterval(() => {
      if (wait > 0) { wait -= 1; return; }
      const name = NAMES[word];
      len += back ? -1 : 1;
      if (len === name.length) { back = true; wait = 14; }
      if (len === 0) { back = false; word = (word + 1) % NAMES.length; wait = 3; }
      setText(name.slice(0, len));
    }, 110);
    return () => window.clearInterval(timer);
  }, [reduced]);
  return (
    <p dir="ltr" aria-label="اسمك.onwan.link" className="mx-auto inline-flex min-h-14 items-center rounded-full border border-[#E7E7E7] bg-white px-6 font-mono text-[20px] font-bold shadow-sm sm:text-[24px]">
      <span className="text-[#FF6B2C]">{text}</span>
      <span aria-hidden="true" className="mx-px inline-block h-6 w-[2px] animate-pulse bg-[#FF6B2C] motion-reduce:animate-none" />
      <span className="text-[#737373]">.onwan.link</span>
    </p>
  );
}

const SHOTS = [
  { img: IMG.page, icon: Link2, title: 'رابط واحد باسمك', text: 'تعريفك وروابطك وتواصلك في صفحة وحدة.' },
  { img: IMG.media, icon: Images, title: 'أعمالك تتكلم عنك', text: 'صورك ومقاطعك في مكان واحد.' },
  { img: IMG.share, icon: QrCode, title: 'يوصلونك بلمسة', text: 'رمز QR وبطاقة في محفظة الجوال.' },
  { img: IMG.contact, icon: UserPlus, title: 'رقمك في جوالهم', text: 'يحفظون بياناتك بضغطة.' },
];
const STEPS = [
  { title: 'اختر اسم رابطك', text: 'اسمك.onwan.link' },
  { title: 'صمّم صفحتك', text: 'مجانًا، وبدون خبرة.' },
  { title: 'فعّلها وشاركها', text: 'رابط، وباركود، ومحفظة.' },
];
const FAQ = [
  { q: 'متى أدفع؟', a: 'تصمم صفحتك مجانًا، وتدفع عند التفعيل فقط.' },
  { q: 'أحتاج خبرة في التصميم؟', a: 'لا. تختار وتكتب، والصفحة ترتّب نفسها.' },
  { q: 'أقدر أعدّل صفحتي بعدين؟', a: 'نعم، في أي وقت، والتعديل يظهر على نفس الرابط.' },
];

export default function HomeLanding({ kind = 'standard' }: { kind?: JourneyKind }) {
  const path = (page = '') => journeyPath(kind, page);
  useEffect(() => {
    const previous = document.title;
    document.title = 'عنوان — عنوانك الرقمي';
    return () => { document.title = previous; };
  }, []);
  const signedIn = Boolean(getSessionToken());
  const startTo = path(signedIn ? (onboardingPending(kind) ? 'onboarding' : 'builder') : 'signup');
  const startLabel = signedIn ? 'متابعة تصميم صفحتك' : 'ابدأ عنوانك الرقمي';
  const cta = (extra = '') => (
    <Link to={startTo} className={`inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#FF6B2C] px-8 text-[17px] font-bold text-white shadow-lg shadow-[#FF6B2C]/25 transition hover:bg-[#F25A18] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF6B2C] ${extra}`}>
      {startLabel} <ArrowLeft size={19} aria-hidden="true" />
    </Link>
  );
  const h2 = 'text-[30px] font-black leading-tight sm:text-[40px] [font-family:var(--display)]';

  return (
    <div dir="rtl" className="flex min-h-[100svh] [--display:'Thmanyah_Display',Cairo,sans-serif] flex-col bg-[#F8F8F6] text-[#111111]" style={{ fontFamily: "'Thmanyah Sans', Cairo, sans-serif" }}>
      <style>{fontCss}</style>
      <header className="sticky top-0 z-30 mx-auto w-full max-w-6xl px-3 pt-3 sm:px-6 sm:pt-5">
        <div className="flex items-center justify-between gap-2 rounded-full border border-[#E7E7E7] bg-white/95 py-1.5 pe-1.5 ps-3 shadow-sm backdrop-blur sm:py-2 sm:pe-2 sm:ps-4">
          <a href="#" aria-label="عنوان — الرئيسية" className="flex items-center gap-3"><OnwanLogo /></a>
          <div className="flex shrink-0 items-center gap-1">
            {signedIn ? (
              <button type="button" onClick={() => { clearSessionToken(); clearLocalAccountData(); window.location.assign(path()); }} className="min-h-11 whitespace-nowrap rounded-full bg-[#F1F1EF] px-3 text-[13px] transition hover:bg-[#E7E7E5] sm:px-4 sm:text-sm">تسجيل الخروج</button>
            ) : (
              <Link to={path('login')} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-[#F1F1EF] px-3 text-[13px] transition hover:bg-[#E7E7E5] sm:px-4 sm:text-sm">تسجيل الدخول</Link>
            )}
            <Link to={startTo} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-[#FF6B2C] px-3 text-[13px] font-bold text-white transition hover:bg-[#F25A18] sm:px-4 sm:text-sm">{signedIn ? 'صفحتي' : 'ابدأ'}</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        {/* 1 · Orient + Attention: one idea, the address itself, the action. */}
        <section className="grid items-center gap-10 pb-16 pt-10 text-center lg:grid-cols-2 lg:pt-16 lg:text-start">
          <div>
            <h1 style={{ fontFamily: partnerDisplay }} className="text-[48px] font-black leading-[1.05] tracking-tight sm:text-[64px]">عنوانك<span className="block text-[#FF6B2C]">الرقمي</span></h1>
            <p className="mx-auto mt-5 max-w-[30rem] text-[18px] leading-8 text-[#525252] lg:mx-0">مثل عنوان بيتك، لكن لكل من يبحث عنك: صفحة وحدة تجمع تعريفك وروابطك وتواصلك.</p>
            <div className="mt-6"><TypedAddress /></div>
            <div className="mt-7 flex flex-col items-center gap-3 lg:items-start">
              {cta('w-full sm:w-auto')}
              <p className="text-[14px] text-[#737373]">صمّم مجانًا، وادفع عند التفعيل</p>
            </div>
          </div>
          <div className="mx-auto aspect-[1312/1199] w-full max-w-[32rem]">
            <Picture {...IMG.hero} className="!object-contain" alt="صاحب محل يعرض صفحته على عنوان في جواله" />
          </div>
        </section>

        {/* 2 · Demonstrate, Apple-site style: four phones on one line, floating
            on the page with no box or glow, each with its short caption under it.
            On a phone the same line scrolls sideways. */}
        <section className="py-16">
          <h2 className={`${h2} text-center`}>كل ما يعرّف بك<br />في رابط واحد</h2>
          <div dir="rtl" className="-mx-4 mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-[14%] pb-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-8 lg:overflow-visible lg:px-0">
            {SHOTS.map(({ img, title, text }) => (
              <figure key={title} className="w-[72%] max-w-[17rem] shrink-0 snap-center text-center lg:w-auto lg:max-w-none">
                {/* The files are a wide canvas with the phone in it: show just the phone. */}
                <div className="relative aspect-[456/889] w-full overflow-hidden [mask-image:linear-gradient(to_bottom,#000_82%,transparent)]">
                  {img.src
                    ? <img src={img.src} alt={title} loading="lazy" decoding="async" width={984} height={899} className="absolute h-auto max-w-none mix-blend-multiply" style={{ width: '215.8%', top: '-1.1%', left: '-58.3%' }} />
                    : <Picture {...img} alt={title} />}
                </div>
                <figcaption className="mt-5">
                  <h3 className="text-[20px] font-black">{title}</h3>
                  <p className="mt-1 text-[15px] leading-6 text-[#737373]">{text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* 4 · How it works: input → process → output. */}
        <section className="py-16 text-center">
          <h2 className={h2}>جاهزة بدقائق</h2>
          <ol className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-[1.75rem] border border-[#E7E7E7] bg-white p-6">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FF6B2C] text-[18px] font-black text-white">{(i + 1).toLocaleString('ar-SA')}</span>
                <h3 className="mt-4 text-[18px] font-black">{step.title}</h3>
                <p dir={i === 0 ? 'ltr' : undefined} className="mt-1 text-[14px] text-[#737373]">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 6 · Decision details: the price, plainly. */}
        <section className="py-16 text-center">
          <h2 className={h2}>سعر واضح</h2>
          <div className="mx-auto mt-10 grid max-w-2xl gap-4 sm:grid-cols-2">
            <div className="rounded-[1.75rem] border border-[#E7E7E7] bg-white p-6">
              <p className="text-[16px] font-bold">شهري</p>
              <p className="mt-2"><span className="text-[40px] font-black">{PUBLIC_PLAN_PRICES.monthly.toLocaleString('ar-SA')}</span> <span className="text-[15px] text-[#737373]">ريال / شهر</span></p>
            </div>
            <div className="relative rounded-[1.75rem] border-2 border-[#FF6B2C] bg-white p-6">
              <span className="absolute -top-3 start-1/2 -translate-x-1/2 rounded-full bg-[#FF6B2C] px-3 py-0.5 text-[12px] font-bold text-white rtl:translate-x-1/2">الأفضل للعميل</span>
              <p className="text-[16px] font-bold">سنوي</p>
              <p className="mt-2 text-[#FF6B2C]"><span className="text-[40px] font-black">{PUBLIC_PLAN_PRICES.annual.toLocaleString('ar-SA')}</span> <span className="text-[15px]">ريال / سنة</span></p>
            </div>
          </div>
          <p className="mt-4 text-[14px] text-[#737373]">صمّم مجانًا، وادفع عند التفعيل</p>
        </section>

        {/* 7 · De-risk: the questions people ask before clicking. */}
        <section className="mx-auto max-w-2xl py-16">
          <h2 className={`${h2} text-center`}>أسئلة سريعة</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group rounded-[1.25rem] border border-[#E7E7E7] bg-white px-5">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between text-[17px] font-bold">{q}<span aria-hidden="true" className="text-[#FF6B2C] transition group-open:rotate-45">+</span></summary>
                <p className="pb-5 text-[15px] leading-7 text-[#525252]">{a}</p>
              </details>
            ))}
          </div>
          {SUPPORT_WHATSAPP && <p className="mt-6 text-center text-[15px]">سؤال ثاني؟ <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">تواصل معنا</a></p>}
        </section>

        {/* 8 · Convert: the same one action. */}
        <section className="my-16 rounded-[2.5rem] bg-[#111111] px-6 py-14 text-center text-white">
          <h2 className={h2}>اسمك ينتظر عنوانه</h2>
          <p className="mt-3 text-[17px] text-white/70">ابدأ الآن، وما تدفع إلا لما تفعّل.</p>
          <div className="mt-8">{cta()}</div>
        </section>
      </main>
      <BrandFooter kind={kind} />
    </div>
  );
}
