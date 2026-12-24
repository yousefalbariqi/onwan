import { PARTNER_REF } from '../lib/api';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { BRAND_NAME, ROOT_DOMAIN, getSubdomainUsername, isLocalHost } from '../lib/site';
import { partnerCall } from './partnerApi';
import Landing from '../pages/Landing';
import { PartnerStage, partnerButton, partnerDisplay } from './PartnerPublic';
import { OnwanMark } from '../components/OnwanLogo';
import { Images, Link2, QrCode, UserPlus } from 'lucide-react';

// What the administration sets once in the panel (phase51). Every field is
// optional: without it the door shows the shop name on Onwan's own light.
export type DoorSettings = { orgName?: string; displayName?: string; logo?: string; color?: string; tagline?: string };

// The four things a page gives, each with the real product shot from the home page.
const DOOR_SCENES = [
  { src: '/home/phone-page-general.webp', crop: '0%', icon: Link2, title: 'رابط واحد باسمك', text: 'تعريفك وروابطك وتواصلك في صفحة وحدة، على رابط تختاره.' },
  { src: '/home/phone-media-general.webp', crop: '-38%', icon: Images, title: 'صورك ومقاطعك', text: 'اعرض أعمالك وخدماتك بالصور والفيديو.' },
  { src: '/home/phone-share-general.webp', crop: '-38%', icon: QrCode, title: 'باركود وبطاقة محفظة', text: 'رمز QR يفتح صفحتك، وبطاقة في محفظة الجوال.' },
  { src: '/home/phone-contact-general.webp', crop: '-38%', icon: UserPlus, title: 'حفظ جهة الاتصال', text: 'يحفظون رقمك وبياناتك في جوالهم بضغطة.' },
];
const DOOR_STEPS = ['اختر اسم رابطك', 'صمّم صفحتك', 'انشرها وشاركها'];

// The door itself, shared by the shop's link and the panel's live preview.
// One fixed theme (owner, 23 Dec 2026); only the five saved fields change it.
export function DoorView({ shopName, door, start, login, contained = false }: { shopName: string | null; door?: DoorSettings; start: string; login: string; contained?: boolean }) {
  const name = door?.displayName || shopName;
  const tint = door?.color;
  const accent = tint ?? '#FF6B2C';
  const cta = (big = true) => (
    <a href={start} aria-disabled={!name} className={`${partnerButton} ${big ? '' : '!min-h-12 !w-auto px-6 !text-[15px]'} ${name ? '' : 'pointer-events-none opacity-40'}`} style={{ fontFamily: partnerDisplay, ...(tint ? { background: tint, boxShadow: `0 10px 40px ${tint}80` } : {}) }}>ابدأ عنوانك الرقمي</a>
  );
  const logoTile = (size: string) => door?.logo
    ? <span className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-[22%] bg-white p-[12%]`}><img src={door.logo} alt={name ? `شعار ${name}` : 'الشعار'} className="max-h-full max-w-full object-contain" /></span>
    : null;

  return (
    <PartnerStage tint={tint} contained={contained}>
      {/* Header: the shop on the right, sign-in on the left, like a store's own site. */}
      <header className={`${contained ? 'sticky -mx-5 -mt-10 mb-10' : 'fixed inset-x-0'} top-0 z-20 border-b border-white/10 bg-[#0B0B0C]/60 backdrop-blur-xl`}>
        <div className="mx-auto flex h-14 max-w-[440px] items-center justify-between gap-3 px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {logoTile('h-8 w-8')}
            <span className="truncate text-[16px] font-bold">{name ?? ''}</span>
          </div>
          <a href={login} className="shrink-0 rounded-full border border-white/15 bg-white/[0.08] px-4 py-1.5 text-[14px] font-bold">دخول</a>
        </div>
      </header>
      {!contained && <div className="h-10" aria-hidden="true" />}

      {/* Hero */}
      <section className="text-center">
        {door?.logo && <div className="mb-6 flex justify-center">{logoTile('h-24 w-24 shadow-[0_10px_50px_rgba(0,0,0,0.45)]')}</div>}
        <p className="text-[15px] font-bold" style={{ color: tint ? 'rgba(255,255,255,0.7)' : '#FF8A55' }}>{name ? `من ${name}` : ''}</p>
        <h1 className="mt-2 text-[44px] font-black leading-[1.1] tracking-tight" style={{ fontFamily: partnerDisplay }}>
          عنوانك
          <span className="block" style={{ color: accent }}>الرقمي</span>
        </h1>
        <p className="mx-auto mt-4 max-w-[330px] text-[17px] leading-8 text-white/75">{door?.tagline || 'صفحة وحدة تجمع روابطك وتواصلك، برابط باسمك.'}</p>
        {door?.orgName && door.orgName !== name && <p className="mt-2 text-[13px] text-white/50">{door.orgName}</p>}
        <div className="mt-8">{cta()}</div>
        <p className="mt-4 text-[15px] text-white/70">عندك حساب؟ <a href={login} className="font-bold text-white underline decoration-white/30 underline-offset-4">ادخل</a></p>
        {/* The product itself, as on the home page. */}
        <div className="relative mx-auto mt-12 w-[230px]">
          <div aria-hidden="true" className="absolute inset-x-6 bottom-0 top-10 rounded-full blur-[60px]" style={{ background: accent, opacity: 0.45 }} />
          <img src={DOOR_SCENES[0].src} alt="صفحة على عنوان في الجوال" className="relative w-full drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]" />
        </div>
      </section>

      {/* What the page gives: one line each, Apple-style. */}
      <section className="mt-16 space-y-4">
        <h2 className="text-center text-[28px] font-black leading-tight" style={{ fontFamily: partnerDisplay }}>كل ما يعرّف بك<br />في رابط واحد</h2>
        <div className="grid grid-cols-2 gap-3 pt-4">
          {DOOR_SCENES.map(({ src, crop, icon: Icon, title, text }) => (
            <article key={title} className="overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.06] backdrop-blur-xl">
              <div className="h-36 overflow-hidden bg-gradient-to-b from-white/[0.06] to-transparent px-4 pt-4">
                {/* Each card shows the part of the shot that tells its story, not the same top. */}
                <img src={src} alt="" loading="lazy" className="mx-auto w-[78%]" style={{ marginTop: crop }} />
              </div>
              <div className="p-4">
                <Icon className="h-5 w-5" style={{ color: accent }} aria-hidden="true" />
                <h3 className="mt-2 text-[15px] font-black">{title}</h3>
                <p className="mt-1 text-[13px] leading-6 text-white/65">{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Three steps */}
      <section className="mt-16 text-center">
        <h2 className="text-[28px] font-black" style={{ fontFamily: partnerDisplay }}>جاهزة بدقائق</h2>
        <ol className="mt-6 space-y-3 text-start">
          {DOOR_STEPS.map((step, index) => (
            <li key={step} className="flex items-center gap-4 rounded-[20px] border border-white/10 bg-white/[0.05] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[17px] font-black text-white" style={{ background: accent }}>{index + 1}</span>
              <span className="text-[17px] font-bold">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Closing call */}
      <section className="mt-16 rounded-[32px] border border-white/10 bg-white/[0.06] p-7 text-center backdrop-blur-xl">
        {logoTile('mx-auto mb-4 h-14 w-14') ?? null}
        <h2 className="text-[26px] font-black leading-tight" style={{ fontFamily: partnerDisplay }}>جاهز تبدأ؟</h2>
        <p className="mt-2 text-[15px] text-white/70">{name ? `${name} يجهّز لك عنوانك الرقمي.` : ''}</p>
        <div className="mt-6">{cta()}</div>
      </section>

      <footer className="flex items-center justify-center gap-2 pt-10 text-[13px] text-white/50">
        بالشراكة مع
        <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[#F8F8F6]"><OnwanMark className="h-4 w-4" /></span>
        <span className="font-bold text-white/80">{BRAND_NAME}</span>
      </footer>
    </PartnerStage>
  );
}

// Owner, 23 Dec 2026: the shop's own link (test11.onwan.link) is a front door.
// The journey itself (signup, payment, sign-in) happens on onwan.link, so
// «ابدأ صفحتك» goes to /via/<partner> there and the partner is remembered for
// the commission exactly as before.
export function PartnerDoor({ partnerId }: { partnerId: string }) {
  const [shop, setShop] = useState<{ shopName: string; door?: DoorSettings } | null>(null);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    let active = true;
    partnerCall<{ partner: { shopName: string; door?: DoorSettings } }>('storefront.view', { partnerId })
      .then((r) => { if (!active) return; setShop(r.partner); if (r.partner.door?.displayName || r.partner.shopName) document.title = r.partner.door?.displayName || r.partner.shopName; })
      .catch(() => active && setClosed(true));
    return () => { active = false; };
  }, [partnerId]);

  // Locally there are no subdomains: stay on this host so the preview works.
  const home = isLocalHost() ? '' : `https://${ROOT_DOMAIN}`;

  if (closed) {
    return (
      <PartnerStage>
        <div className="flex min-h-[calc(100dvh-88px)] flex-col items-center justify-center text-center">
          <h1 className="text-[32px] font-black leading-tight" style={{ fontFamily: partnerDisplay }}>هذا الرابط غير متاح حاليًا</h1>
          <p className="mt-3 text-[16px] text-white/70">تقدر تسوي صفحتك أو تدخل حسابك من {BRAND_NAME} مباشرة.</p>
          <a href={`${home}/`} className={`${partnerButton} mt-8`} style={{ fontFamily: partnerDisplay }}>اذهب إلى {BRAND_NAME}</a>
        </div>
      </PartnerStage>
    );
  }
  return <DoorView shopName={shop?.shopName ?? null} door={shop?.door} start={`${home}/via/${partnerId}`} login={`${home}/login`} />;
}

// onwan.link/via/<partner>: remembers the partner quietly and shows the normal
// home page; the partner's price appears at checkout. On the shop's own host
// the front door is shown instead.
export default function PartnerStorefront({ partnerId: givenId }: { partnerId?: string } = {}) {
  const params = useParams();
  const partnerId = givenId ?? params.partnerId;
  const onPartnerHost = Boolean(givenId) && Boolean(getSubdomainUsername());
  useEffect(() => {
    if (onPartnerHost) return;
    let active = true;
    partnerCall('storefront.view', { partnerId }).then(r => {
      if (!active) return;
      // First partner wins: a later partner link does not take a visitor already brought by another.
      if (!localStorage.getItem(PARTNER_REF)) localStorage.setItem(PARTNER_REF, r.partner.id);
      // Note 68: an account that is already signed in is not attached; only a new signup is.
      window.history.replaceState(null, '', '/');
    }).catch(() => undefined);
    return () => { active = false; };
  }, [partnerId, onPartnerHost]);
  if (onPartnerHost && partnerId) return <PartnerDoor partnerId={partnerId} />;
  return <Landing />;
}
