import { journeyPath, type JourneyKind } from '../lib/journey';
import { PUBLIC_PLAN_PRICES } from '../../../shared/planPrices';
import { Link } from 'react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BadgeCheck, History, Link2, QrCode, UserPlus, Wallet, Images, Megaphone } from 'lucide-react';
import { SUPPORT_WHATSAPP } from '../lib/site';
import { OnwanLogo } from '../components/OnwanLogo';
import { BrandFooter } from '../components/BrandFooter';
import { clearLocalAccountData, clearSessionToken, getSessionToken } from '../lib/session';
import { onboardingPending } from '../lib/journeyOnboarding';


// Each scene keeps the original product image and its captions together.
const SLIDES = [
  { src: '/home/phone-page-general.webp', alt: 'صفحة شخصية على «عنوان» في الجوال: الاسم والنبذة وأزرار واتساب والأعمال والأسعار' /* Note 59 */, top: { icon: BadgeCheck, text: 'وثائقكم الرسمية\nفي صفحتكم' }, bottom: { icon: Link2, text: 'رابط واحد\nلكل شيء' } },
  { src: '/home/phone-media-general.webp', alt: 'صفحة عنوان تعرض مقاطع الفيديو والصور وروابط المبادرات', top: { icon: Images, text: 'مقاطعكم وصوركم\nفي صفحة واحدة' }, bottom: { icon: Megaphone, text: 'عرّفوا بمبادراتكم\nوقرّبوا أثركم' } },
  { src: '/home/phone-share-general.webp', alt: 'بطاقة الجمعية في محفظة Apple Wallet مع رمز QR يفتح الصفحة', top: { icon: Wallet, text: 'في كل وقت معك\nمعلومات الجمعية' }, bottom: { icon: QrCode, text: 'رمز QR\nيفتح صفحتكم' } },
  { src: '/home/phone-contact-general.webp', alt: 'زر حفظ جهة الاتصال في صفحة الجمعية، وبطاقة الجمعية محفوظة في جهات اتصال الآيفون بالجوال والبريد والرابط', top: { icon: UserPlus, text: 'حفظ جهة الاتصال\nبضغطة واحدة' }, bottom: { icon: History, text: 'بياناتكم في جوالهم\nلسنوات' } },
];
function Scene() {
  const slides = SLIDES.map((slide, index) => ({ ...slide, alt: ['صفحة عنوان تجمع التعريف وروابط التواصل', 'الصور والمقاطع في صفحة عنوان', 'بطاقة عنوان في المحفظة مع رمز QR', 'حفظ جهة الاتصال من صفحة عنوان'][index], top: { ...slide.top, text: ['هويتك وروابطك\nفي صفحتك', 'مقاطعك وصورك\nفي صفحة واحدة', 'في كل وقت معك\nمعلوماتك', 'حفظ جهة الاتصال\nبضغطة واحدة'][index] }, bottom: { ...slide.bottom, text: ['رابط واحد\nلكل شيء', 'عرّف بخدماتك\nوشارك أعمالك', 'رمز QR\nيفتح صفحتك', 'بياناتك في جوالهم\nلسنوات'][index] } }));
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  activeRef.current = active;
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = viewport.current;
    if (!root) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
      }
    }, { root, threshold: 0.6 });
    Array.from(root.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, []);
  // The gallery advances by itself every 4 s; any touch or key stops it for good.
  const [auto, setAuto] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (!auto) return;
    const timer = window.setInterval(() => goTo((activeRef.current + 1) % slides.length), 4000);
    return () => window.clearInterval(timer);
  }, [auto]); // eslint-disable-line react-hooks/exhaustive-deps
  const goTo = (index: number) => {
    const root = viewport.current;
    const card = root?.children[index] as HTMLElement | undefined;
    if (!root || !card) return;
    // Relative geometry avoids browser differences in RTL scrollLeft values.
    root.scrollBy({ left: card.getBoundingClientRect().right - root.getBoundingClientRect().right,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  return (
    <section className="landing-gallery" aria-label="اكتشف إمكانات عنوان" aria-roledescription="معرض شرائح">
      <div className="landing-gallery__viewport" ref={viewport} dir="rtl" tabIndex={0}
        onPointerDown={() => setAuto(false)} onWheel={() => setAuto(false)}
        aria-label="صور المنتج، اسحب للتنقل بين البطاقات"
        onKeyDown={(event) => {
          setAuto(false);
          const next = event.key === 'ArrowLeft' ? active + 1 : event.key === 'ArrowRight' ? active - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? slides.length - 1 : null;
          if (next !== null) { event.preventDefault(); goTo(Math.max(0, Math.min(slides.length - 1, next))); }
        }}>
        {slides.map((item, index) => (
          <div key={item.src} data-index={index} className={`landing-gallery__card landing-gallery__card--${index}`}
            role="group" aria-roledescription="شريحة" aria-label={`${index + 1} من ${slides.length}`}>
            <div className="landing-gallery__art">
              <img src={item.src} alt={item.alt} draggable={false} width={768} height={1100}
                loading={index === 0 ? 'eager' : 'lazy'} decoding="async" />
              <div className="landing-gallery__chip landing-gallery__chip--top" aria-hidden="true">
                <item.top.icon size={18} />{item.top.text}
              </div>
              <div className="landing-gallery__chip landing-gallery__chip--bottom" aria-hidden="true">
                <item.bottom.icon size={18} />{item.bottom.text}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="landing-gallery__controls">
        <span className="landing-gallery__hint">اسحب لاكتشاف المزيد</span>
        <div className="landing-gallery__dots" aria-label="اختيار البطاقة">
          {slides.map((item, index) => <button key={item.src} type="button"
            aria-label={`عرض البطاقة ${index + 1}: ${item.top.text.replace('\n', ' ')}`}
            aria-current={active === index ? 'true' : undefined} onClick={() => { setAuto(false); goTo(index); }}><span /></button>)}
        </div>
      </div>
    </section>
  );
}

export default function JourneyLanding({ kind = 'standard' }: { kind?: JourneyKind }) {
  const path = (page = '') => journeyPath(kind, page);
  useEffect(() => {
    const previous = document.title;
    document.title = 'عنوان — كل ما يعرّف بك في رابط واحد';
    return () => { document.title = previous; };
  }, []);
  const signedIn = Boolean(getSessionToken());
  return (
    <div dir="rtl" className="flex min-h-[100svh] flex-col bg-[#F8F8F6] text-[#111111]" style={{ fontFamily: 'Cairo, sans-serif' }}>
      {/* Note 68: one floating white pill holds the logo and both actions. */}
      <header className="sticky top-0 z-30 mx-auto w-full max-w-6xl px-3 pt-3 sm:px-6 sm:pt-5">
        <div className="flex items-center justify-between gap-2 rounded-full border border-[#E7E7E7] bg-white/95 py-1.5 pe-1.5 ps-3 shadow-sm sm:py-2 sm:pe-2 sm:ps-4 backdrop-blur">
          <a href="#" aria-label={"عنوان — الرئيسية"} className="flex items-center gap-3"><OnwanLogo /></a>
          <div className="flex shrink-0 items-center gap-1">
            {/* Note 23: a signed-in association comes back here, still signed in. */}
            {signedIn ? (
              <button type="button" onClick={() => { clearSessionToken(); clearLocalAccountData(); window.location.assign(path()); }} className="min-h-11 whitespace-nowrap rounded-full bg-[#F1F1EF] px-3 text-[13px] sm:px-4 sm:text-sm transition hover:bg-[#E7E7E5]">تسجيل الخروج</button>
            ) : (
              <Link to={path('login')} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-[#F1F1EF] px-3 text-[13px] sm:px-4 sm:text-sm transition hover:bg-[#E7E7E5] focus-visible:outline-2 focus-visible:outline-offset-4">تسجيل الدخول</Link>
            )}
            <Link to={path(signedIn ? (onboardingPending(kind) ? 'onboarding' : 'builder') : 'signup')} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-[#FF6B2C] px-3 text-[13px] sm:px-4 sm:text-sm font-bold text-white transition hover:bg-[#F25A18] focus-visible:outline-2 focus-visible:outline-offset-4">{signedIn ? 'صفحتي' : 'أنشئ صفحتك'}</Link>
          </div>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-7 px-4 pb-6 pt-2 sm:px-6 sm:pt-6 lg:grid-cols-2 lg:gap-12">
        {/* Owner (17 Dec 2026): the story animation opens the page in place of the
            headline and the picture cards, with «أنشئ صفحتك» right under it. */}
        <div className="flex min-w-0 flex-col items-center text-center">
          {/* A soft sage stage behind the story (owner chose it, 17 Dec 2026): it
              matches the story's green and lets the orange button below stand out. */}
          <div className="relative w-full overflow-hidden rounded-[2rem] bg-[linear-gradient(180deg,#E9F1EC_0%,#DCE9E1_100%)]">
          <h1 className="sr-only">عنوان — رابط واحد يعرّف بك، وطرق كثيرة لمشاركته</h1>
          <iframe src="/home/onwan-story.html" title="كيف يعمل عنوان: صفحتك، بطاقة NFC، المحفظة، رمز QR، والرابط في النبذة" loading="eager" className="block w-full border-0 bg-transparent" style={{ height: 'min(calc(100svh - 220px), 700px)', minHeight: 420 }} />
          </div>
          <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link to={path(signedIn ? (onboardingPending(kind) ? 'onboarding' : 'builder') : 'signup')} className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-[#FF6B2C] px-8 py-3.5 text-base font-bold text-white shadow-md shadow-[#FF6B2C]/25 transition hover:bg-[#F25A18] active:scale-[0.98] focus-visible:outline-[#FF6B2C] focus-visible:outline-2 focus-visible:outline-offset-4 sm:w-auto sm:text-lg">{signedIn ? ('متابعة تصميم صفحتك') : ('أنشئ صفحتك')} <ArrowLeft size={19} aria-hidden="true" /></Link>
            {SUPPORT_WHATSAPP && <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center px-2 text-sm font-bold underline underline-offset-4">تواصلوا معنا</a>}
          </div>
        </div>
        <div className="flex min-w-0 flex-col items-center gap-3 pb-4">
          {/* Owner (17 Dec 2026): the picture cards stay, under the story; the annual plan comes last. */}
          <Scene />
          <div className="relative isolate mx-6 w-[calc(100%_-_3rem)] max-w-[25rem] py-3">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 inset-y-1 -z-10 rounded-full bg-[#FF6B2C]/[0.08] blur-xl" />
            {/* Note 1: the plan and above all the amount read at a glance. */}
            <p className="flex flex-col items-center text-center text-[#111111]">
              <span className="text-lg font-bold leading-8">{'اشتراك سنوي'}</span>
              <span className="mt-1 flex items-baseline justify-center gap-2 text-[#FF6B2C]">
                <span className="text-5xl font-black leading-tight">{PUBLIC_PLAN_PRICES.annual.toLocaleString('ar-SA')}</span>
                <span className="text-base font-bold">ريال فقط في السنة</span>
              </span>
              {/* Note 61: say up front that designing is free and payment comes at activation. */}
              <span className="mt-2 text-sm text-[#737373]">صمّم صفحتك مجانًا، وادفع عند التفعيل</span>
            </p>
            {/* Note 35: the page ends with an action, not only a price. */}
            <Link to={path(signedIn ? (onboardingPending(kind) ? 'onboarding' : 'builder') : 'signup')} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-[#FF6B2C] px-8 py-3 text-base font-bold text-white transition hover:bg-[#F25A18] active:scale-[0.98] focus-visible:outline-[#FF6B2C] focus-visible:outline-2 focus-visible:outline-offset-4">{signedIn ? ('متابعة تصميم صفحتك') : ('أنشئ صفحتك')} <ArrowLeft size={19} aria-hidden="true" /></Link>
          </div>
        </div>
      </main>
      <BrandFooter kind={kind} />
    </div>
  );
}
