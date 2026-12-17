import { useState } from 'react';
import { PageView } from '../components/PageView';
import { mergeWithDefaults, type PageData } from '../context/PageContext';

// «مختبر الصورة» (local only, /header-lab): every test picture in every
// header shape, drawn by the real page renderer, so header decisions are made
// on all cases at once. Nothing is saved. Pictures: public/header-lab.

const IMAGES: { id: string; label: string; src: string }[] = [
  // Real pictures first (13 Dec 2026): the site's own photos and Onwan logos.
  { id: 'real-person', label: 'حقيقية: صورة شخص', src: '/home/hero-photo.jpg' },
  { id: 'real-portrait', label: 'حقيقية: صورة طولية', src: '/home/q-van.jpg' },
  { id: 'real-logo-full', label: 'حقيقي: شعار عريض شفاف', src: '/header-lab/real-logo-full.png' },
  { id: 'real-logo-mark', label: 'حقيقي: شعار شفاف', src: '/header-lab/real-logo-mark.png' },
  { id: 'real-logo-white', label: 'حقيقي: شعار أبيض شفاف', src: '/header-lab/real-logo-white.png' },
  { id: 'photo-portrait', label: 'صورة طولية', src: '/header-lab/photo-portrait.jpg' },
  { id: 'photo-landscape', label: 'صورة عرضية', src: '/header-lab/photo-landscape.jpg' },
  { id: 'photo-square', label: 'صورة مربعة', src: '/header-lab/photo-square.jpg' },
  { id: 'photo-small', label: 'صورة صغيرة الدقة', src: '/header-lab/photo-small.jpg' },
  { id: 'logo-square', label: 'شعار شفاف مربع', src: '/header-lab/logo-square.png' },
  { id: 'logo-wide', label: 'شعار شفاف عريض', src: '/header-lab/logo-wide.png' },
  { id: 'logo-tall', label: 'شعار شفاف طويل', src: '/header-lab/logo-tall.png' },
  { id: 'logo-padded', label: 'شعار بهوامش فاضية', src: '/header-lab/logo-padded.png' },
  { id: 'logo-white-bg', label: 'شعار بخلفية بيضاء', src: '/header-lab/logo-white-bg.png' },
  { id: 'logo-color-bg', label: 'شعار بخلفية ملونة', src: '/header-lab/logo-color-bg.png' },
  { id: 'icon-tiny', label: 'أيقونة صغيرة جدًا', src: '/header-lab/icon-tiny.png' },
  { id: 'none', label: 'بدون صورة', src: '' },
];

const SHAPES = [
  { id: 'circle', label: 'دائرة' },
  { id: 'rounded', label: 'مربع ناعم' },
  { id: 'square', label: 'مربع' },
  { id: 'hero', label: 'صورة كاملة' },
  { id: 'banner', label: 'غلاف مع شعار' },
] as const;

const BACKGROUNDS = [
  { id: 'light', label: 'خلفية فاتحة', theme: { background: '#f3f1ec', textColor: '#1c1c1a', buttonColor: '#1c1c1a', buttonTextColor: '#ffffff' } },
  { id: 'dark', label: 'خلفية غامقة', theme: { background: '#141a2e', textColor: '#f6f4ee', buttonColor: '#f6f4ee', buttonTextColor: '#141a2e' } },
];

function page(src: string, shape: string, bg: typeof BACKGROUNDS[number]): PageData {
  return mergeWithDefaults({
    username: 'lab', name: 'اسم الجهة', bio: 'نبذة قصيرة للتجربة.', profileImage: src,
    theme: { id: 'lab', name: 'lab', ...bg.theme },
    wallpaper: { type: 'color', value: bg.theme.background },
    profileStyle: { type: shape as PageData['profileStyle']['type'], fit: 'cover', ...(shape === 'banner' ? { bannerImage: '/header-lab/photo-landscape.jpg' } : {}) },
    links: [{ id: 'l1', title: 'زر تجريبي', url: 'https://example.com', platform: 'website' }],
  } as Partial<PageData>);
}

export default function HeaderLab() {
  const [bg, setBg] = useState(BACKGROUNDS[0]);
  const [only, setOnly] = useState('');
  const rows = only ? IMAGES.filter((image) => image.id === only) : IMAGES;
  return (
    <main dir="rtl" className="min-h-screen bg-[#e9e7e1] p-4" style={{ fontFamily: 'Tajawal, sans-serif' }}>
      <header className="sticky top-0 z-10 mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 shadow">
        <h1 className="text-lg font-black">مختبر الصورة</h1>
        {BACKGROUNDS.map((item) => <button key={item.id} type="button" onClick={() => setBg(item)} className={`rounded-full px-3 py-1 text-sm font-bold ${bg.id === item.id ? 'bg-black text-white' : 'bg-[#f2f2f2]'}`}>{item.label}</button>)}
        <select value={only} onChange={(event) => setOnly(event.target.value)} className="rounded-lg bg-[#f2f2f2] p-1 text-sm">
          <option value="">كل الصور</option>
          {IMAGES.map((image) => <option key={image.id} value={image.id}>{image.label}</option>)}
        </select>
      </header>
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-3">
          <thead><tr><th />{SHAPES.map((shape) => <th key={shape.id} className="text-sm">{shape.label}<div className="text-[10px] font-normal text-[#777]">{shape.id}</div></th>)}</tr></thead>
          <tbody>
            {rows.map((image) => (
              <tr key={image.id}>
                <th className="w-24 align-top text-sm">{image.label}<div className="text-[10px] font-normal text-[#777]">{image.id}</div></th>
                {SHAPES.map((shape) => (
                  <td key={shape.id} className="align-top">
                    <div className="h-[330px] w-[195px] overflow-hidden rounded-2xl bg-white shadow-sm">
                      <div className="w-[390px] origin-top-right scale-50">
                        <PageView data={page(image.src, shape.id, bg)} variant="preview" />
                      </div>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
