import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { PageView } from '../components/PageView';
import { mergeWithDefaults, type PageData } from '../context/PageContext';
import { fetchPublicPage } from '../lib/api';
import { creationTemplates } from '../lib/creationTemplates';

// Landing-page showcase (30 Nov 2026): a published page drawn by the real
// renderer in another theme. Read-only — nothing is saved. The landing page
// embeds it in a frame and switches themes with postMessage.
const TEMPLATES = creationTemplates('personal');

// The landing page's own sample page, kept here so the showcase never
// depends on a real account (?u= still shows a real published page).
const DEMO: Partial<PageData> = {
  username: 'yousef',
  name: 'يوسف حسن المالكي',
  bio: 'أنا يوسف حسن المالكي مطور برمجيات أعمل بشكل خاص في كثير من الأمور الخاصة بالبرمجة وتطويرها في كثير من القطاعات.',
  profileImage: '/home/hero-photo.jpg',
  profileStyle: { type: 'hero', fit: 'cover', positionX: 50, positionY: 30, zoom: 1 },
  links: [
    { id: 'demo-whatsapp', title: 'واتساب', url: 'https://wa.me/966500000000', platform: 'whatsapp' },
    { id: 'demo-cv', title: 'السيرة الذاتية', url: 'https://onwan.link', platform: 'website', customIcon: 'icon:file' },
    { id: 'demo-site', title: 'موقعي', url: 'https://onwan.link', platform: 'website' },
  ],
};

function themed(page: PageData, id: string | null): PageData {
  const template = TEMPLATES.find((item) => item.id === id);
  // The owner's own picture framing and shape always stay as they set them.
  if (template) return mergeWithDefaults({ ...page, ...template.design, profileStyle: page.profileStyle });
  return page;
}

export default function ThemePreview() {
  const [params] = useSearchParams();
  const [page, setPage] = useState<PageData | null>(null);
  const [themeId, setThemeId] = useState(params.get('t'));
  const username = params.get('u') || '';

  useEffect(() => {
    if (!username) { setPage(mergeWithDefaults(DEMO)); return; }
    fetchPublicPage({ username }).then((res) => {
      if (!res.pageData) return;
      // Local runs have no copy of the stored files; read them from the live site.
      const local = /^(localhost|127\.0\.0\.1|\d+\.\d+\.\d+\.\d+)$/.test(window.location.hostname);
      const data = local ? JSON.parse(JSON.stringify(res.pageData).replaceAll('"/media/', '"https://onwan.link/media/')) : res.pageData;
      setPage(mergeWithDefaults(data));
    }).catch(() => {});
  }, [username]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'onwan-theme' && typeof event.data.id === 'string') setThemeId(event.data.id);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Tells the landing page the real page is drawn, so it can show it.
  useEffect(() => {
    if (page) window.parent?.postMessage({ type: 'onwan-ready' }, '*');
  }, [page]);

  if (!page) return null;
  return <PageView data={themed(page, themeId)} variant="preview" />;
}

export const themePreviewIds = () => ({
  templates: TEMPLATES.map((item) => ({ id: item.id, name: item.name })),
});
