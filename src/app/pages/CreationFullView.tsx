import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight, AtSign, Check, Link2, Mail, MapPin, Phone, Plus, UserRound, X } from 'lucide-react';
import { SocialIcon, brandColor } from '../components/SocialIcons';
import { ProfileImageSheet } from '../components/ProfileImageSheet';
import { PageProvider, usePageContext, type Link, type PageData, type PageSource } from '../context/PageContext';
import { ImageProblem, compressImage } from '../lib/compressImage';
import { hasTransparency } from '../lib/imageTransparency';
import { createGuestPageSource } from '../lib/creationDraftSource';
import { readCreationCategory } from '../lib/creationStart';
import { creationSample, templateGroup, withoutSampleLinks } from '../lib/creationTemplates';
import '../../styles/creation-full-view.css';

// Experiment (/signup?step=view): the page itself is the form. It starts empty and
// a guide on the right leads the owner through name → photo → bio → buttons.

type Step = 'name' | 'photo' | 'bio' | 'links';
const STEPS: { id: Step; label: string; hint: string }[] = [
  { id: 'photo', label: 'أضف صورتك', hint: 'ابدأ بصورتك أو شعارك' },
  { id: 'name', label: 'أضف اسمك', hint: 'اسمك أو اسم نشاطك' },
  { id: 'bio', label: 'أضف وصفًا', hint: 'سطر عمّا تقدمه' },
  { id: 'links', label: 'أضف أزرارك', hint: 'كيف يوصلون لك' },
];
const SAMPLE_IMAGE = '/template-samples/mark.svg';
const BIO_IDEAS = {
  personal: ['مصمم جرافيك، أحوّل أفكارك إلى هوية.', 'أشارك تجربتي في التصوير والسفر.', 'مستشار تقني، أساعدك تبدأ مشروعك الرقمي.'],
  business: ['نقدّم خدماتنا بجودة واهتمام بالتفاصيل.', 'كل ما تحتاجه في مكان واحد.', 'تواصل معنا واحجز موعدك بسهولة.'],
  nonprofit: ['معًا نصنع أثرًا يدوم.', 'مبادرة تطوعية لخدمة المجتمع.', 'تبرعك يصل لمن يستحقه.'],
};

type Kind = 'whatsapp' | 'phone' | 'location' | 'instagram' | 'snapchat' | 'tiktok' | 'twitter' | 'email' | 'other';
const KINDS: { id: Kind; label: string }[] = [
  { id: 'whatsapp', label: 'واتساب' }, { id: 'phone', label: 'اتصال' }, { id: 'location', label: 'الموقع' },
  { id: 'instagram', label: 'انستقرام' }, { id: 'snapchat', label: 'سناب' }, { id: 'tiktok', label: 'تيك توك' },
  { id: 'twitter', label: 'إكس' }, { id: 'email', label: 'بريد' }, { id: 'other', label: 'رابط آخر' },
];
const saudi = (raw: string) => { const d = raw.replace(/\D/g, '').replace(/^00/, ''); return d.startsWith('966') ? d : `966${d.replace(/^0/, '')}`; };
const handle = (raw: string) => raw.trim().replace(/^@/, '').replace(/^https?:\/\/\S+\//, '');
function KindIcon({ kind }: { kind: Kind }) {
  if (kind === 'phone') return <Phone size={20} />;
  if (kind === 'location') return <MapPin size={20} />;
  if (kind === 'email') return <Mail size={20} />;
  if (kind === 'other') return <Link2 size={20} />;
  return <SocialIcon platform={kind} size={20} />;
}
// Brand-coloured tiles, like the platforms grid the owner pointed to (6 Dec 2026).
const TILE_COLOR: Partial<Record<Kind, string>> = { phone: '#34c759', location: '#ea4335', email: '#0a84ff', other: '#1c1a17' };
function KindTile({ kind }: { kind: Kind }) {
  const bg = TILE_COLOR[kind] ?? brandColor(kind === 'twitter' ? 'twitter' : kind);
  const fg = kind === 'snapchat' ? '#111' : '#fff';
  return <span className="full-view__tile" style={{ background: bg, color: fg }}>
    {kind === 'phone' ? <Phone size={22} /> : kind === 'location' ? <MapPin size={22} /> : kind === 'email' ? <Mail size={22} /> : kind === 'other' ? <Link2 size={22} /> : <SocialIcon platform={kind} size={22} color={fg} />}
  </span>;
}
function buildLink(kind: Kind, value: string, title: string): Omit<Link, 'id'> | null {
  const v = value.trim();
  if (!v) return null;
  switch (kind) {
    case 'whatsapp': return saudi(v).length >= 12 ? { title: 'تواصل واتساب', url: `https://wa.me/${saudi(v)}`, platform: 'whatsapp' } : null;
    case 'phone': return saudi(v).length >= 12 ? { title: 'اتصل بي', url: `tel:+${saudi(v)}`, platform: 'custom', customIcon: 'icon:phone' } : null;
    case 'instagram': return { title: 'انستقرام', url: `https://instagram.com/${handle(v)}`, platform: 'instagram' };
    case 'snapchat': return { title: 'سناب شات', url: `https://snapchat.com/add/${handle(v)}`, platform: 'snapchat' };
    case 'tiktok': return { title: 'تيك توك', url: `https://tiktok.com/@${handle(v)}`, platform: 'tiktok' };
    case 'twitter': return { title: 'إكس', url: `https://x.com/${handle(v)}`, platform: 'twitter' };
    case 'email': return /\S+@\S+\.\S+/.test(v) ? { title: 'راسلني', url: `mailto:${v}`, platform: 'email' } : null;
    case 'location': return { title: title.trim() || 'موقعنا', url: /^https?:/.test(v) ? v : `https://maps.google.com/?q=${encodeURIComponent(v)}`, platform: 'website', customIcon: 'icon:location' };
    case 'other': return { title: title.trim() || 'رابطي', url: /^https?:/.test(v) ? v : `https://${v}`, platform: 'website' };
  }
}
const FIELD: Partial<Record<Kind, { placeholder: string; mode: 'tel' | 'email' | 'url' | 'text'; prefix?: string }>> = {
  whatsapp: { placeholder: '05xxxxxxxx', mode: 'tel' }, phone: { placeholder: '05xxxxxxxx', mode: 'tel' },
  instagram: { placeholder: 'اسم الحساب', mode: 'text', prefix: '@' }, snapchat: { placeholder: 'اسم الحساب', mode: 'text', prefix: '@' },
  tiktok: { placeholder: 'اسم الحساب', mode: 'text', prefix: '@' }, twitter: { placeholder: 'اسم الحساب', mode: 'text', prefix: '@' },
  email: { placeholder: 'name@example.com', mode: 'email' }, location: { placeholder: 'رابط قوقل ماب', mode: 'url' }, other: { placeholder: 'example.com', mode: 'url' },
};

function Guided({ source }: { source: PageSource }) {
  const navigate = useNavigate();
  const { pageData, loadingPage, updatePageData, updateProfileStyle, addLink, removeLink } = usePageContext();
  const group = useMemo(() => templateGroup(readCreationCategory()), []);
  const sample = useMemo(() => creationSample(group), [group]);
  const uploadId = useId();
  const name = pageData.name === sample.name ? '' : pageData.name;
  const bio = pageData.bio === sample.bio ? '' : pageData.bio;
  const image = pageData.profileImage === SAMPLE_IMAGE ? '' : pageData.profileImage;
  const links = withoutSampleLinks(pageData.links).filter(link => link.url);
  const [skipped, setSkipped] = useState<Set<Step>>(new Set());
  // Buttons picked in the grid but not filled yet: they wait on the page as
  // «أكمله» until the owner adds the account or number.
  const [pending, setPending] = useState<Kind[]>([]);
  const [chosen, setChosen] = useState<Kind[]>([]);
  const done = (s: Step) => s === 'name' ? !!name.trim() : s === 'photo' ? !!image || skipped.has('photo') : s === 'bio' ? !!bio.trim() || skipped.has('bio') : links.length > 0 || pending.length > 0 || skipped.has('links');
  const firstOpen = STEPS.find(s => !done(s.id))?.id ?? null;
  const [step, setStep] = useState<Step | null>(null);
  const current = step ?? firstOpen;
  const [editing, setEditing] = useState<Step | null>(null);
  const [kind, setKind] = useState<Kind | null>(null);
  const [value, setValue] = useState('');
  const [title, setTitle] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [sheet, setSheet] = useState<'menu' | 'crop' | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [bottom, setBottom] = useState(0);
  const input = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const body = useRef<HTMLElement>(null);
  const spots = { photo: useRef<HTMLButtonElement>(null), name: useRef<HTMLInputElement>(null), bio: useRef<HTMLTextAreaElement>(null), links: useRef<HTMLDivElement>(null) };
  const [pointerTop, setPointerTop] = useState<number | null>(null);
  const count = STEPS.filter(s => done(s.id)).length;
  const complete = count === STEPS.length;

  useEffect(() => { const previous = document.title; document.title = 'صمّم صفحتك — عنوان'; return () => { document.title = previous; }; }, []);
  // Keep the small input bar sitting right on top of the iPhone keyboard.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const place = () => setBottom(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    place(); vv.addEventListener('resize', place); vv.addEventListener('scroll', place);
    return () => { vv.removeEventListener('resize', place); vv.removeEventListener('scroll', place); };
  }, []);
  // The guide's button sits level with the spot it points at.
  useLayoutEffect(() => {
    const measure = () => {
      const el = current ? spots[current].current : null;
      const box = body.current?.getBoundingClientRect();
      if (!el || !box) { setPointerTop(null); return; }
      const r = el.getBoundingClientRect();
      setPointerTop(r.top - box.top + Math.min(r.height, 96) / 2);
    };
    measure(); window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  });
  // The bio stays open until the owner is done with it: iOS drops focus before
  // a tap on an idea lands, so a lost focus alone never closes it.
  // The bio grows with its text, like the page's own line, never a fixed box.
  const grow = (el: HTMLTextAreaElement) => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; };
  useLayoutEffect(() => { if (spots.bio.current) grow(spots.bio.current); }, [bio]);
  const finishBio = () => { if (spots.bio.current?.value.trim()) advance('bio'); else setEditing(null); };
  const picked = useRef(false);
  useEffect(() => { if (editing) window.setTimeout(() => { input.current?.focus(); }, 30); }, [editing, kind]);

  const open = (s: Step) => {
    setStep(s); setFieldError('');
    if (s === 'photo') { if (image) setSheet('menu'); else fileInput.current?.click(); return; }
    if (s === 'name' || s === 'bio') { spots[s].current?.focus(); return; }
    setKind(null); setValue(''); setTitle(''); setEditing(s);
  };
  const advance = (from: Step) => {
    setEditing(null); setKind(null);
    const next = STEPS.slice(STEPS.findIndex(s => s.id === from) + 1).find(s => !done(s.id) && s.id !== from)?.id ?? null;
    setStep(next);
    // Typing fields are focused by the owner's own key or tap (iOS opens no keyboard otherwise).
    if (next === 'links') window.setTimeout(() => open(next), 250);
  };
  const skip = (s: Step) => { setSkipped(prev => new Set(prev).add(s)); advance(s); };
  const pick = async (file: File) => {
    const mine = ++request.current;
    setError(''); setPreparing(true);
    try {
      const compressed = await compressImage(file, 1600, { allowSvg: true });
      const transparent = await hasTransparency(compressed);
      if (mine !== request.current) return;
      updatePageData({ profileImage: compressed });
      updateProfileStyle({ fit: transparent ? 'contain' : 'cover', zoom: 1, positionX: 50, positionY: 50 });
      setSheet('crop');
    } catch (problem) {
      if (mine === request.current) setError(problem instanceof ImageProblem ? problem.message : 'تعذّر تجهيز الصورة. حاول مجددًا.');
    } finally { if (mine === request.current) setPreparing(false); }
  };
  const addButton = () => {
    if (!kind) return;
    const link = buildLink(kind, value, title);
    if (!link) { setFieldError(kind === 'email' ? 'اكتب بريدًا صحيحًا.' : 'اكتب رقمًا صحيحًا يبدأ بـ 05.'); return; }
    addLink(link); setPending(p => p.filter(k => k !== kind)); setKind(null); setValue(''); setTitle(''); setFieldError('');
    if (filling) { setFilling(false); setEditing(null); }
  };
  const [filling, setFilling] = useState(false);
  const fill = (k: Kind) => { setStep('links'); setEditing('links'); setFilling(true); setKind(k); setValue(''); setTitle(''); setFieldError(''); };
  const confirmChosen = () => { setPending(p => [...p, ...chosen.filter(k => !p.includes(k))]); setChosen([]); setEditing(null); setStep(null); };
  const myLocation = () => navigator.geolocation?.getCurrentPosition(
    pos => { addLink({ title: 'موقعنا', url: `https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`, platform: 'website', customIcon: 'icon:location' }); setKind(null); },
    () => setFieldError('ما قدرنا نحدد موقعك. الصق رابط قوقل ماب بدلًا منه.'),
  );
  const next = async () => {
    if (!name.trim()) { open('name'); return; }
    setSaving(true); setError('');
    try {
      const data: PageData = { ...pageData, name: name.trim(), bio: bio.trim(), profileImage: image, links: withoutSampleLinks(pageData.links) };
      await source.saveDraft!(data);
      navigate('/signup?step=templates');
    } catch { setError('تعذّر حفظ بياناتك. حاول مجددًا.'); setSaving(false); }
  };
  const target = (s: Step) => `${current === s && !done(s) ? ' is-target' : ''}${editing === s ? ' is-editing' : ''}`;
  const placeholders = Math.max(1, 3 - links.length - pending.length);

  return <div className="full-view" dir="rtl">
    <header className="full-view__bar">
      <RouterLink to="/signup?step=start" className="full-view__back" aria-label="رجوع"><ArrowRight size={22} aria-hidden="true" /></RouterLink>
      <button type="button" className={`full-view__next${complete ? ' is-ready' : ''}`} disabled={saving || loadingPage} onClick={() => void next()}>{saving ? 'جارٍ…' : 'التالي'}<ArrowLeft size={18} aria-hidden="true" /></button>
    </header>
    <div className="full-view__steps" role="progressbar" aria-label="الخطوة 2 من 4" aria-valuemin={0} aria-valuemax={4} aria-valuenow={2}><span /></div>

    <main ref={body} className="full-view__body">
      <aside className="full-view__guide" aria-label="خطوات صفحتك">
        <div className="full-view__guide-box">
          <span>{complete ? 'جاهزة' : `${count} من 4`}</span>
          <strong>{complete ? 'صفحتك جاهزة 🎉' : STEPS.find(s => s.id === current)?.hint}</strong>
        </div>
        {current && !editing && pointerTop !== null && <button type="button" key={current} className="full-view__pointer" style={{ top: pointerTop }} onClick={() => open(current)}>
          {STEPS.find(s => s.id === current)?.label}
        </button>}
      </aside>

      <section className={`full-view__page${complete ? ' is-complete' : ''}`} aria-label="صفحتك">
        <input ref={fileInput} id={uploadId} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void pick(f); }} />
        <button ref={spots.photo} type="button" className={`full-view__avatar${target('photo')}`} onClick={() => open('photo')} aria-label={image ? 'خيارات الصورة' : 'أضف صورة'} disabled={preparing}>
          {image ? <img src={image} alt="" style={{ objectFit: pageData.profileStyle.fit ?? 'cover', objectPosition: `${pageData.profileStyle.positionX ?? 50}% ${pageData.profileStyle.positionY ?? 50}%`, transform: `scale(${pageData.profileStyle.zoom ?? 1})` }} /> : <UserRound size={40} aria-hidden="true" />}
          {!image && <span className="full-view__plus" aria-hidden="true"><Plus size={14} strokeWidth={3} /></span>}
        </button>
        {preparing && <p className="full-view__status" role="status">جارٍ تجهيز الصورة…</p>}
        {/* The name and bio are real fields typed right where they show (owner, 6 Dec 2026):
            the owner's own tap focuses them, which is what makes iOS open the keyboard. */}
        <form className="full-view__name-form" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; if (done('bio')) spots.name.current?.blur(); else spots.bio.current?.focus(); }}>
          <input ref={spots.name} className={`full-view__name${name ? '' : ' is-empty'}${target('name')}`} aria-label="الاسم" value={name} maxLength={80} autoComplete="name" placeholder={editing === 'name' ? 'اسمك هنا' : 'اسمك'} enterKeyHint="next"
            onFocus={e => { setStep('name'); setEditing('name'); e.currentTarget.scrollIntoView({ block: 'center', behavior: 'smooth' }); }}
            onChange={e => updatePageData({ name: e.target.value })} onBlur={e => { if (e.relatedTarget === spots.bio.current) return; if (name.trim()) advance('name'); else setEditing(null); }} />
        </form>
        <form className="full-view__bio-form" onSubmit={e => { e.preventDefault(); spots.bio.current?.blur(); }}>
          <textarea ref={spots.bio} className={`full-view__bio${bio ? '' : ' is-empty'}${target('bio')}`} aria-label="الوصف" rows={1} value={bio} maxLength={300} placeholder={editing === 'bio' ? 'سطر عمّا تقدمه' : 'وصف قصير'} enterKeyHint="done"
            onFocus={e => { setStep('bio'); setEditing('bio'); e.currentTarget.scrollIntoView({ block: 'center', behavior: 'smooth' }); }}
            onChange={e => { updatePageData({ bio: e.target.value }); grow(e.currentTarget); }} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.blur(); } }}
            onBlur={() => window.setTimeout(() => {
              // iOS drops focus before a tap on an idea lands; give the tap time to count.
              if (picked.current) { picked.current = false; return; }
              if (document.activeElement !== spots.bio.current) finishBio();
            }, 600)}
            />
          {editing === 'bio' && <>
            {!bio && <div className="full-view__chips">{BIO_IDEAS[group].filter(idea => idea !== sample.bio).map(idea => <button key={idea} type="button" onClick={() => { picked.current = true; updatePageData({ bio: idea }); spots.bio.current?.blur(); advance('bio'); }}>{idea}</button>)}</div>}
            <button type="button" className="full-view__skip" onClick={() => { picked.current = true; spots.bio.current?.blur(); if (bio.trim()) advance('bio'); else skip('bio'); }}>{bio.trim() ? 'تم' : 'تخطَّ'}</button>
          </>}
        </form>
        <div ref={spots.links} className="full-view__links">
          {links.map(link => <div key={link.id} className="full-view__link">
            <SocialIcon platform={link.platform} customIcon={link.customIcon} size={18} /><span>{link.title}</span>
          </div>)}
          {pending.map(k => <button key={k} type="button" className="full-view__link is-pending" onClick={() => fill(k)}>
            <KindIcon kind={k} /><span>{KINDS.find(x => x.id === k)?.label}</span><em>أكمله</em>
          </button>)}
          {Array.from({ length: placeholders }, (_, i) => <button key={i} type="button" className={`full-view__link is-empty${i === 0 ? target('links') : ''}`} onClick={() => open('links')} aria-label="أضف زر">
            {i === 0 && <Plus size={16} aria-hidden="true" />}
          </button>)}
        </div>
        {error && <p className="full-view__error" role="alert">{error}</p>}
      </section>
    </main>

    {editing === 'links' && <div className={`full-view__dock${kind ? '' : ' is-tall'}`} style={{ bottom }} role="dialog" aria-label={STEPS.find(s => s.id === editing)?.label}>
      {editing === 'links' && <div>
        {!kind ? <>
          <div className="full-view__dock-head"><label>وين يلقونك؟</label><button type="button" className="full-view__skip" onClick={() => (links.length || pending.length ? advance('links') : skip('links'))}>تخطَّ</button></div>
          <p className="full-view__sub">اختر أكثر من واحد، وتكمّل حساباتك بعدين.</p>
          <div className="full-view__kinds">{KINDS.map(k => { const on = chosen.includes(k.id) || pending.includes(k.id); return <button key={k.id} type="button" className={on ? 'is-on' : ''} aria-pressed={on}
            onClick={() => { if (pending.includes(k.id)) return; setChosen(c => c.includes(k.id) ? c.filter(x => x !== k.id) : [...c, k.id]); }}>
            {on && <span className="full-view__check" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>}<KindTile kind={k.id} /><span>{k.label}</span></button>; })}</div>
          <button type="button" className="full-view__add" disabled={!chosen.length} onClick={confirmChosen}>{chosen.length ? `أضف ${chosen.length === 1 ? 'زرًا' : `${chosen.length} أزرار`}` : 'اختر من فوق'}</button>
        </> : <form onSubmit={e => { e.preventDefault(); addButton(); }}>
          <div className="full-view__dock-head"><button type="button" className="full-view__skip" onClick={() => { if (filling) { setFilling(false); setEditing(null); } setKind(null); }}><ArrowRight size={16} /> {KINDS.find(k => k.id === kind)?.label}</button></div>
          {kind === 'location' && <button type="button" className="full-view__locate" onClick={myLocation}><MapPin size={16} /> موقعي الحالي</button>}
          {(kind === 'other' || kind === 'location') && <input className="full-view__title" value={title} onChange={e => setTitle(e.target.value)} placeholder={kind === 'location' ? 'اسم الزر: موقعنا' : 'اسم الزر: متجري'} />}
          <div className="full-view__row">
            <div className="full-view__field">{FIELD[kind]?.prefix && <span>{FIELD[kind]?.prefix === '@' ? <AtSign size={15} /> : FIELD[kind]?.prefix}</span>}
              <input ref={input} dir="ltr" inputMode={FIELD[kind]?.mode === 'tel' ? 'tel' : FIELD[kind]?.mode === 'email' ? 'email' : FIELD[kind]?.mode === 'url' ? 'url' : 'text'} value={value} placeholder={FIELD[kind]?.placeholder} autoCapitalize="off" autoCorrect="off" onChange={e => { setValue(e.target.value); setFieldError(''); }} />
            </div>
            <button type="submit" className="full-view__ok" disabled={!value.trim()}>أضف</button>
          </div>
          {fieldError && <p className="full-view__error" role="alert">{fieldError}</p>}
        </form>}
      </div>}
      <button type="button" className="full-view__close" aria-label="إغلاق" onClick={() => setEditing(null)}><X size={16} /></button>
    </div>}
    {editing && <div className="full-view__scrim" onClick={() => setEditing(null)} aria-hidden="true" />}

    {sheet && !!image && <ProfileImageSheet uploadId={uploadId} startAtCrop={sheet === 'crop'} minZoom={0.3}
      onClose={() => { setSheet(null); if (step === 'photo' || current === 'photo') advance('photo'); }}
      onRemove={() => { request.current++; updatePageData({ profileImage: '', extractedColors: [] }); }} />}
  </div>;
}

export default function CreationFullView() {
  const source = useMemo<PageSource>(() => {
    const guest = createGuestPageSource({ cloud: false });
    return { ...guest, load: () => guest.load().catch(() => { const pageData = creationSample(templateGroup(readCreationCategory())) as PageData; return { pageData, savedDraftData: pageData }; }) };
  }, []);
  return <PageProvider source={source}><Guided source={source} /></PageProvider>;
}
