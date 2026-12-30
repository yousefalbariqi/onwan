import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, BadgeCheck, BriefcaseBusiness, ChartNoAxesColumn, Check, CheckCheck, ContactRound, FileText, Link2, Mail, MapPin, MessageCircle, Nfc, Palette, Pencil, Phone, Plus, QrCode, ShieldCheck, ShoppingBag, Tag, Trash2, Truck, WalletCards, X, Zap } from 'lucide-react';
import VerifySeal from '../components/VerifySeal';
import { How } from './StoreHow';
import { OnwanMark } from '../components/OnwanLogo';
import { BRAND_PATHS } from '../lib/brandIcons';
import { CODE_WHATSAPP, isStoreHost, ROOT_DOMAIN } from '../lib/site';
import { STORE_PRODUCTS, storeProduct, type StoreProductId } from '../../../shared/store';
import { signupWithOrder } from '../lib/activation';
import { PageDemo } from './PageDemo';
import { REVIEWS, SAMPLES } from './reviews';
import { StoreCheckout } from './StoreCheckout';
import { StoreOrder } from './StoreOrder';
import { amount, Money, PRODUCT_COPY, Shot, ShopProvider, useShop } from './shop';

const SITE = `https://${ROOT_DOMAIN}`;
const whatsapp = (text: string) => `https://wa.me/${CODE_WHATSAPP}?text=${encodeURIComponent(text)}`;
const HELP = whatsapp('مرحبًا، عندي سؤال عن متجر عنوان.');

export function PayMarks() {
  return <span className="st-marks" role="img" aria-label="مدى وفيزا وماستركارد وApple Pay">
    <i className="is-mada"><b /><b />mada</i><i className="is-visa">VISA</i><i className="is-mc"><b /><b /></i><i className="is-apple">Apple Pay</i>
  </span>;
}

function Price({ id }: { id: StoreProductId }) {
  const { catalog, catalogError } = useShop();
  if (!catalog) return catalogError ? <span className="st-soon">تعذر تحميل السعر</span> : <span className="st-price is-loading" aria-label="نحمّل السعر" />;
  const item = catalog.products.find(product => product.id === id);
  if (!item?.available || item.price === null) return <span className="st-soon">غير متوفرة حاليًا</span>;
  return <span className={`st-prices${item.listPrice !== null ? ' is-offer' : ''}`}>{item.listPrice !== null && <del><span className="st-sr">السعر السابق </span>{amount(item.listPrice)}</del>}<Money className="st-price" value={item.price} /></span>;
}

// The phone card and the NFC card are sold together or alone; the page's words follow what is on sale.
const onSale = (catalog: ReturnType<typeof useShop>['catalog'], id: StoreProductId) => Boolean(catalog?.products.find(item => item.id === id)?.available);
const offerOf = (catalog: ReturnType<typeof useShop>['catalog'], id: StoreProductId) => { const item = catalog?.products.find(product => product.id === id); return item?.available && item.listPrice !== null ? item.listPrice : null; };

// What the price does not include, said beside it and not first in the cart.
function PriceNote({ id }: { id: StoreProductId }) {
  const { catalog } = useShop();
  if (catalog && !onSale(catalog, id)) return null;
  const shipping = catalog?.shippingPrice; const renewal = catalog?.renewalPrice;
  return <small className="st-price-note">{!storeProduct(id)!.physical ? 'صفحتك لمدة سنة' : shipping == null ? 'تحتاج شحن' : shipping > 0 ? <>+ الشحن <Money value={shipping} /></> : 'الشحن مجاني'} · {renewal == null ? 'بدون تجديد تلقائي' : <>التجديد اختياري بـ<Money value={renewal} /> للسنة</>}</small>;
}

// On a card: the details, then buying. The cart button is on the product's own page (owner, 30 Dec 2026).
function BuyButtons({ id, card }: { id: StoreProductId; card?: boolean }) {
  const { catalog, lines, add, setCartOpen } = useShop();
  const navigate = useNavigate();
  const inCart = lines.some(line => line.id === id);
  const ready = Boolean(catalog?.open && catalog.products.find(item => item.id === id)?.available);
  const details = card && <Link to={`/product/${id}`} className="st-btn is-line" aria-label={`تفاصيل ${storeProduct(id)!.name}`}>التفاصيل</Link>;
  if (catalog && !ready) return <div className="st-buy">{details}<a className="st-btn" href={whatsapp(`مرحبًا، بلّغوني إذا توفرت ${storeProduct(id)!.name}.`)} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} />بلّغني إذا توفرت</a></div>;
  return <div className="st-buy">
    {details}
    <button type="button" className="st-btn is-accent" disabled={!ready} onClick={() => { add(id); navigate('/checkout'); }}>اشترِ الآن</button>
    {!card && <button type="button" className="st-btn is-line" disabled={!ready} onClick={() => { add(id); setCartOpen(true); }}>{inCart ? <><Check size={19} />في السلة</> : <><ShoppingBag size={19} />أضف للسلة</>}</button>}
  </div>;
}

function Header() {
  const { count, setCartOpen } = useShop();
  return <header className="st-header"><div className="st-wrap">
    <Link to="/" className="st-brand" aria-label="متجر عنوان، الرئيسية"><OnwanMark /><span>عنوان</span><small>المتجر</small></Link>
    <nav aria-label="أقسام المتجر"><Link to="/#cards">البطاقات</Link><Link to="/#steps">كيف تعمل؟</Link><Link to="/#faq">الأسئلة الشائعة</Link></nav>
    <button type="button" className="st-bag" onClick={() => setCartOpen(true)} aria-label={count ? `السلة، فيها ${count}` : 'السلة فارغة'}>
      <ShoppingBag size={21} /><span className="st-bag__word">السلة</span>{count > 0 && <b key={count}>{count}</b>}
    </button>
  </div></header>;
}

function Footer() {
  return <footer className="st-footer"><div className="st-wrap">
    <div><Link to="/" className="st-brand"><OnwanMark /><span>عنوان</span></Link><p>بطاقات أعمال ذكية، وصفحة واحدة تجمع كل ما يعرّف بك.</p></div>
    <nav aria-label="روابط مهمة"><a href={signupWithOrder()}>كمّل صفحتك</a><a href={HELP} target="_blank" rel="noopener noreferrer">واتساب الدعم</a><a href={`${SITE}/terms`}>الشروط والأحكام</a><a href={`${SITE}/refund`}>الإلغاء والاسترجاع</a><a href={`${SITE}/privacy`}>الخصوصية</a></nav>
    <div className="st-footer__pay"><PayMarks /><small>الدفع عبر بوابة جيديا</small></div>
  </div><VerifySeal /></footer>;
}

function CartDrawer() {
  const { cartOpen, setCartOpen, lines, catalog, totals, remove, count } = useShop();
  const box = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  useEffect(() => { const dialog = box.current; if (!dialog) return; if (cartOpen && !dialog.open) dialog.showModal(); if (!cartOpen && dialog.open) dialog.close(); }, [cartOpen]);
  const go = (path: string) => { setCartOpen(false); navigate(path); };
  return <dialog ref={box} className="st-cart" aria-labelledby="st-cart-title" onClose={() => setCartOpen(false)} onClick={event => { if (event.target === box.current) setCartOpen(false); }}>
    <div className="st-cart__in">
      <div className="st-cart__head"><h2 id="st-cart-title">سلتك {count > 0 && <span>({count})</span>}</h2><button type="button" onClick={() => setCartOpen(false)} aria-label="إغلاق السلة"><X size={22} /></button></div>
      {!lines.length ? <div className="st-cart__empty"><ShoppingBag size={44} strokeWidth={1.4} /><b>سلتك فارغة</b><button type="button" className="st-btn" onClick={() => go('/#cards')}>اختر بطاقتك</button></div> : <>
        <ul>{lines.map(line => {
          const product = catalog?.products.find(item => item.id === line.id); const copy = PRODUCT_COPY[line.id];
          return <li key={line.id}>
            <span className={`st-thumb is-${line.id}`}><Shot name={copy.images[0].src} alt="" sizes="96px" /></span>
            <div><b>{storeProduct(line.id)!.name}</b><small>صفحة لمدة سنة · {copy.badge}</small>
              <div className="st-cart__row">{product?.price != null && <Money value={product.price} />}
                <button type="button" className="st-cart__remove" onClick={() => remove(line.id)} aria-label={`حذف ${storeProduct(line.id)!.name}`}><Trash2 size={18} /></button></div>
            </div>
          </li>;
        })}</ul>
        <div className="st-cart__foot">
          {totals ? <Totals /> : catalog && <p className="st-error" role="alert">أحد المنتجات غير متاح الآن. احذفه لتكمل.</p>}
          <button type="button" className="st-btn is-accent is-wide" disabled={!totals || !catalog?.open} onClick={() => go('/checkout')}>إتمام الطلب<ArrowLeft size={19} /></button>
          <PayMarks />
        </div>
      </>}
    </div>
  </dialog>;
}

export function Totals() {
  const { totals, lines } = useShop();
  if (!totals) return null;
  const physical = lines.some(line => storeProduct(line.id)?.physical);
  return <dl className="st-totals">
    <div><dt>المنتجات</dt><dd><Money value={totals.subtotal} /></dd></div>
    <div><dt>الشحن</dt><dd>{!physical ? 'بدون شحن' : totals.shipping ? <Money value={totals.shipping} /> : 'مجاني'}</dd></div>
    <div className="is-total"><dt>الإجمالي</dt><dd><Money value={totals.total} /></dd></div>
  </dl>;
}

const FEATURES: [typeof Link2, string, string][] = [
  [Link2, 'رابط باسمك', 'اسمك.onwan.link، ولا يتغير مهما عدّلت.'],
  [Palette, 'تصميم يشبهك', 'غيّر الألوان والخلفية والأزرار والخط.'],
  [ContactRound, 'حفظ جهة الاتصال', 'العالم يحفظون رقمك بضغطة.'],
  [QrCode, 'رمز QR خاص', 'نزّله صورة، واطبعه على تغليفك أو كاونترك.'],
  [WalletCards, 'بطاقة في المحفظة', 'أضفها إلى Apple Wallet أو Google Wallet.'],
  [ChartNoAxesColumn, 'إحصائيات الزيارات', 'اعرف كم شخص زار صفحتك.'],
];
const PLACES = [['counter', 'الكاونتر'], ['box', 'التغليف'], ['van', 'السيارة'], ['talk', 'العرض']];
const faq = (renewal: number | null | undefined, nfc: boolean): [string, string][] => ([
  nfc && ['وش الفرق بين البطاقتين؟', 'بطاقة NFC تعطيك الطريقتين: بطاقة ملموسة تقرّبها من الجوال، ومعها بطاقة لمحفظة جوالك. والرقمية للمحفظة فقط، وبدون شحن. الصفحة ومزاياها نفسها، فما تحتاج تشتري الاثنتين لنفس الشخص.'],
  ['وش يصير بعد السنة؟', `ما نخصم منك شيئًا تلقائيًا. إذا حاب تكمل، تجدد من حسابك${renewal == null ? '' : ` بـ${amount(renewal)} ريال للسنة`} وتبقى صفحتك وبطاقتك تشتغل بنفس الرابط.`],
  nfc && ['متى تنشحن بطاقة NFC؟', 'بعد ما تنشر صفحتك. نربط البطاقة بها أولًا ثم نشحنها، فكل ما خلصتها أسرع بدأنا أسرع.'],
  ['وش يصير بعد الدفع؟', 'تضغط «صمّم صفحتك» وتجاوب على أسئلة بسيطة، وتنطلق صفحتك وبطاقتك.'],
  ['وقفت قبل ما أخلص، كيف أكمل؟', 'افتح «كمّل صفحتك» في آخر المتجر واكتب بريدك، أو اضغط الزر في رسالة الطلب. تكمل من حيث وقفت، ومن أي جهاز.'],
  ['هل يحتاج العالم تطبيق عشان يفتحون صفحتي؟', `لا. يمسحون رمز QR بكاميرا الجوال، وتنفتح صفحتك في المتصفح.${nfc ? ' وبطاقة NFC تحتاج جوالًا يدعم التقنية.' : ''}`],
  ['أقدر أعدّل صفحتي بعد ما أنشرها؟', 'نعم، في أي وقت من الجوال أو الكمبيوتر، والرابط والبطاقة ما يتغيرون.'],
  ['أقدر أشتري أكثر من بطاقة؟', 'الطلب الواحد فيه بطاقة وحدة من كل نوع. وإذا تبي بطاقات لفريقك، راسلنا على الواتساب.'],
] as (false | [string, string])[]).filter(item => item !== false);

// `aside`: this card is not on sale while the other one is, so it steps back.
// What a page can hold; every one of these is a link type in the page editor. A string is a brand mark.
const OPENS = [['whatsapp', 'واتساب'], ['snapchat', 'سناب'], ['instagram', 'انستقرام'], [BriefcaseBusiness, 'أعمالي'], ['tiktok', 'تيك توك'], [Tag, 'الأسعار'], ['twitter', 'إكس'], [MapPin, 'موقعي'], ['youtube', 'يوتيوب'], [Phone, 'اتصال'], ['linkedin', 'لينكدإن'], [FileText, 'ملفاتي'], ['telegram', 'تيليجرام'], [Mail, 'الإيميل']] as const;

// One large card, and the page passing under it like a news strip. A tap stops the strip.
function OpenCard({ nfc }: { nfc: boolean }) {
  const [still, setStill] = useState(false);
  return <div className={`st-open ${nfc ? 'is-nfc' : 'is-wallet'}`}>
    <div className="st-open__card" role="img" aria-label="مثال على بطاقة عنوان باسم يوسف، مستشار تقني">
      <b className="st-open__logo"><i />عنوان</b><bdi>yousef.onwan.link</bdi>
      <div className="st-open__owner"><img src="/store/owner.webp" width="186" height="186" alt="" loading="lazy" /><strong>يوسف</strong><span>مستشار تقني</span></div>
      {nfc ? <Nfc className="st-open__tap" /> : <img className="st-open__qr" src="/store/qr-yousef.svg" alt="" loading="lazy" />}
    </div>
    <p className="st-sr">تجمع صفحتك: {OPENS.map(([, label]) => label).join('، ')}.</p>
    <button type="button" className="st-open__page" aria-pressed={still} aria-label="إيقاف حركة الشريط" onClick={() => setStill(!still)}>
      <span className="st-open__strip" aria-hidden="true">{[0, 1].map(copy => <span key={copy}>{OPENS.map(([Icon, label]) => <span key={label}>{typeof Icon === 'string' ? <svg viewBox="0 0 24 24" width="25" height="25" fill="currentColor"><path d={BRAND_PATHS[Icon]} /></svg> : <Icon size={25} />}{label}</span>)}</span>)}</span>
    </button>
  </div>;
}

function Reviews() {
  const list = REVIEWS.length ? REVIEWS : SAMPLES; const sample = !REVIEWS.length;
  if (!list.length) return null;
  return <section className="st-wrap st-reviews" aria-labelledby="st-reviews">
    <h2 id="st-reviews">آراء العملاء{sample && <span className="st-badge">نص تجريبي</span>}</h2>
    <ul tabIndex={0} aria-labelledby="st-reviews">{list.map(({ text, name, role }) => <li key={text}><blockquote>{text}</blockquote><div><i aria-hidden="true">{name[0]}</i><b>{name}</b><span>{role}</span></div></li>)}</ul>
  </section>;
}

function ProductCard({ id, aside }: { id: StoreProductId; aside?: boolean }) {
  const copy = PRODUCT_COPY[id]; const product = storeProduct(id)!; const { catalog } = useShop();
  const gone = Boolean(catalog) && !onSale(catalog, id);
  return <article className={`st-card is-${id}${aside ? ' is-aside' : ''}`}>
    <Link to={`/product/${id}`} className="st-card__art" tabIndex={-1} aria-hidden="true"><Shot name={copy.images[0].src} alt="" />{offerOf(catalog, id) !== null ? <span className="st-badge is-offer">عرض الافتتاح</span> : !gone && <span className="st-badge">{product.physical ? <Truck size={16} /> : <Zap size={16} />}{copy.badge}</span>}</Link>
    <div className="st-card__body">
      <div className="st-card__top"><h3><Link to={`/product/${id}`}>{product.name}</Link></h3><Price id={id} /></div>
      <PriceNote id={id} />
      <p>{copy.line}</p>
      {!gone && <ul className="st-checks">{copy.receives.map(item => <li key={item}><Check size={19} aria-hidden="true" />{item}</li>)}</ul>}
      <BuyButtons id={id} card />
    </div>
  </article>;
}

function Home() {
  const { catalog } = useShop();
  const cardsRef = useRef<HTMLElement>(null); const [past, setPast] = useState(false);
  // Phones: once the cards are scrolled past, the price and the buy button stay within reach.
  // The margin reaches far below, so only «above the screen» counts as out of it, however far a jump goes.
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setPast(!entry.isIntersecting), { rootMargin: '0px 0px 1000000px 0px' });
    watch.observe(cardsRef.current!); return () => watch.disconnect();
  }, []);
  const prices = catalog?.products.flatMap(product => product.available && product.price !== null ? [product.price] : []) ?? [];
  const nfc = onSale(catalog, 'nfc-card'); const offer = offerOf(catalog, 'wallet-card');
  const cards = [...STORE_PRODUCTS].sort((a, b) => Number(onSale(catalog, b.id)) - Number(onSale(catalog, a.id)) || (nfc ? 0 : Number(a.physical) - Number(b.physical)));
  // One card on sale and one not: the one you can buy takes the full width.
  const lead = prices.length > 0 && prices.length < cards.length;
  return <>
    <section className="st-hero">
      <div className="st-hero__copy">
        {offer !== null && <span className="st-badge is-offer">عرض الافتتاح</span>}
        <h1><span>بطاقة واحدة</span></h1>
        <p>رقمك وواتسابك وأعمالك في صفحة باسمك. {nfc ? 'قرّبها من أي جوال، ويشوفها العالم.' : 'العالم يمسحون بطاقتك، ويوصلون لك.'}</p>
      </div>
      <OpenCard nfc={nfc} />
    </section>

    <section id="cards" ref={cardsRef} className="st-wrap st-section st-shop">
      <div className="st-title"><h2>اختر بطاقتك</h2><p>مع كل بطاقة صفحة باسمك لمدة سنة.{nfc && ' وبطاقة NFC تجمع لك البطاقة الملموسة وبطاقة المحفظة.'}</p></div>
      <div id="buy" className={`st-cards${lead ? ' is-lead' : ''}`}>{cards.map(product => <ProductCard key={product.id} id={product.id} aside={lead && !onSale(catalog, product.id)} />)}</div>
      <ul className="st-trust"><li><BadgeCheck size={21} />صفحة لمدة سنة مع كل بطاقة</li><li><Zap size={21} />تصمّم صفحتك بعد الدفع مباشرة</li><li><ShieldCheck size={21} />دفع آمن عبر جيديا</li></ul>
    </section>

    <Reviews />

    <section className="st-ways" aria-labelledby="st-ways-title"><div className="st-wrap">
      <h2 id="st-ways-title">جهّزها وشاركها بطريقتك</h2>
      <ul>
        <li className="is-edit"><h3>تعديل</h3><p>أضف زر أو صورة، وغيّر اللون، وكله من جوالك.</p><div className="st-way"><Shot name="card-6" alt="شاشة تعديل الصفحة من الجوال" sizes="(min-width: 861px) 620px, 92vw" /></div></li>
        <li className="is-card"><h3>بطاقة</h3><p>{nfc ? 'ملموسة تقرّبها من الجوال، أو في محفظة جوالك.' : 'في محفظة جوالك، جاهزة وين ما قابلت العالم.'}</p><div className="st-way"><Shot name={nfc ? 'tap' : 'card-0'} alt="" sizes="(min-width: 861px) 900px, 160vw" /></div></li>
        <li className="is-link"><h3>رابط</h3><p>أرسله في الواتساب، أو حطه في حساباتك.</p><div className="st-way st-chat" aria-hidden="true">
          <div className="st-chat__top"><i>ن</i><b>نورة<small>متصلة الآن</small></b></div>
          <span>عطني رقمك وأعمالك<time dir="ltr">9:41</time></span>
          <span className="is-mine"><i><img src="/store/person.jpg" alt="" width="320" height="320" loading="lazy" decoding="async" /><b>خالد<small>تصوير تجاري</small></b></i><em>تفضّلي، كل شيء هنا</em><u dir="ltr">khalid.onwan.link</u><time dir="ltr">9:41 <CheckCheck size={16} /></time></span>
        </div></li>
        <li className="is-qr"><h3>باركود</h3><p>صورة واحدة تطبعها وين ما كان العالم.</p><div className="st-places">{PLACES.map(([src, name]) => <figure key={src}><img src={`/store/at-${src}.webp`} alt={`رمز QR على ${name}`} width="640" height="800" loading="lazy" decoding="async" /><figcaption>{name}</figcaption></figure>)}</div></li>
      </ul>
    </div></section>

    <section className="st-page" aria-labelledby="st-page-title"><div className="st-wrap">
      <div className="st-page__head"><h2 id="st-page-title">عدّل صفحتك متى ما تبي، وبطاقتك ما تتغير</h2><p>تغيّر رقمك أو أسعارك؟ عدّلها من جوالك، والعالم يشوفون الجديد من نفس البطاقة. جرّبها:</p></div>
      <PageDemo />
      <ul className="st-features">{FEATURES.map(([Icon, title, text]) => <li key={title}><Icon size={24} strokeWidth={1.8} aria-hidden="true" /><div><b>{title}</b><span>{text}</span></div></li>)}</ul>
    </div></section>

    <section id="steps" className="st-route"><div className="st-wrap">
      <div className="st-title"><h2>من الشراء إلى المشاركة</h2><Link to="/#buy" className="st-btn is-accent">{prices.length ? 'اشترِ بطاقتك' : 'شوف البطاقات'}<ArrowLeft size={19} /></Link></div>
      <ol className="st-steps">
        <li><h3>اشترِ بطاقتك</h3><p>أضفها للسلة، واكتب جوالك وبريدك، وادفع.</p></li>
        <li><h3>صمّم صفحتك</h3><p>جاوب على أسئلة بسيطة، وتشوفها تنبني قدامك.{nfc && ' بطاقة NFC نشحنها لك بعد هذه الخطوة.'}</p></li>
        <li><h3>شارك عنوانك</h3><p>{nfc ? 'قرّب بطاقتك من الجوال، أو افتحها من محفظتك.' : 'افتح بطاقتك من محفظة جوالك، وخلّ العالم يمسحون الرمز.'}</p></li>
      </ol>
    </div></section>

    <section id="faq" className="st-wrap st-section st-faq">
      <div><h2>الأسئلة الشائعة</h2><p>عندك سؤال ثاني؟</p><a className="st-btn is-line" href={HELP} target="_blank" rel="noopener noreferrer">راسلنا على الواتساب</a></div>
      <div>{faq(catalog?.renewalPrice, nfc).map(([question, answer]) => <details key={question}><summary>{question}<Plus size={20} aria-hidden="true" /></summary><p>{answer}</p></details>)}</div>
    </section>
    {prices.length > 0 && past && <div className="st-bar"><span><small>{prices.length > 1 ? 'بطاقات عنوان، تبدأ من' : cards[0].name}</small><Money value={Math.min(...prices)} /></span><Link to="/#buy" className="st-btn is-accent">اشترِ بطاقتك</Link></div>}
  </>;
}

const POINT_ICONS = { 'nfc-card': [Nfc, ContactRound, Pencil, ChartNoAxesColumn], 'wallet-card': [ContactRound, Pencil, ChartNoAxesColumn, QrCode] };

function Product() {
  const { id } = useParams(); const product = storeProduct(id);
  const [shown, setShown] = useState(0);
  useEffect(() => setShown(0), [id]);
  if (!product) return <Navigate to="/" replace />;
  const copy = PRODUCT_COPY[product.id]; const other = STORE_PRODUCTS.find(item => item.id !== product.id)!;
  const image = copy.images[shown] ?? copy.images[0]; const { catalog } = useShop(); const gone = Boolean(catalog) && !onSale(catalog, product.id); const offer = offerOf(catalog, product.id);
  return <div className="st-wrap st-product">
    <nav className="st-crumbs" aria-label="مسار الصفحة"><Link to="/">المتجر</Link><span aria-hidden="true">/</span><span>{product.name}</span></nav>
    <div className={`st-gallery is-${product.id}`}>
      <div className="st-gallery__main"><Shot key={image.src} name={image.src} alt={image.alt} eager /></div>
      <div className="st-gallery__thumbs">{copy.images.map((item, index) => <button key={item.src} type="button" aria-pressed={index === shown} aria-label={`الصورة ${index + 1}: ${item.alt}`} onClick={() => setShown(index)}><Shot name={item.src} alt="" sizes="96px" /></button>)}</div>
      <p className="st-gallery__note" aria-live="polite">{image.note ?? 'الصور توضيحية.'}</p>
    </div>
    <div className="st-info">
      {offer !== null ? <span className="st-badge is-offer">عرض الافتتاح</span> : !gone && <span className="st-badge">{product.physical ? <Truck size={16} /> : <Zap size={16} />}{copy.badge}</span>}
      <h1>{product.name}</h1>
      <Price id={product.id} /><PriceNote id={product.id} />
      <p className="st-info__lead">{copy.line}</p>
      <ul className="st-points">{copy.points.map((text, index) => { const Icon = POINT_ICONS[product.id][index]; return <li key={text}><Icon size={27} strokeWidth={1.8} aria-hidden="true" />{text}</li>; })}</ul>
      <BuyButtons id={product.id} />
      <PayMarks />
    </div>
    <How id={product.id} />
    <Link to={`/product/${other.id}`} className={`st-other is-${other.id}`}><Shot name={PRODUCT_COPY[other.id].images[0].src} alt="" sizes="180px" /><span><small>شوف أيضًا</small><b>{other.name}</b>{PRODUCT_COPY[other.id].short}</span><ArrowLeft size={22} aria-hidden="true" /></Link>
  </div>;
}

function Scroll() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    document.title = pathname.startsWith('/product/') ? `${storeProduct(pathname.split('/')[2])?.name ?? 'المنتج'} | متجر عنوان` : pathname === '/checkout' ? 'إتمام الطلب | متجر عنوان' : pathname === '/order' ? 'طلبك | متجر عنوان' : 'متجر عنوان | بطاقات أعمال ذكية';
    const target = pathname === '/' && /^#[a-z]+$/.test(hash) ? document.querySelector(hash) : null;
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    // `key` is new on every tap, so the same link works again after scrolling back up.
  }, [pathname, hash, key]);
  return null;
}

function Shell({ children }: { children: ReactNode }) {
  const { catalog, catalogError, reload } = useShop();
  const { pathname } = useLocation();
  return <div className="st" dir="rtl">
    {catalog?.demoPrices && <p className="st-demo">أسعار تجريبية للمعاينة، وليست أسعار البيع.</p>}
    <Header />
    {catalogError && <p className="st-wrap st-error" role="alert">{catalogError} <button type="button" onClick={() => void reload()}>إعادة المحاولة</button></p>}
    <main key={pathname}>{children}</main>
    <Footer /><CartDrawer />
  </div>;
}

export default function Store() {
  // On store.onwan.link the shop is at the root; on a local or preview host, under /store.
  return <BrowserRouter basename={isStoreHost() ? undefined : '/store'}><ShopProvider><Scroll /><Shell><Routes>
    <Route index element={<Home />} />
    <Route path="product/:id" element={<Product />} />
    <Route path="checkout" element={<StoreCheckout />} />
    <Route path="order" element={<StoreOrder />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Shell></ShopProvider></BrowserRouter>;
}
