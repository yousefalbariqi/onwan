import type { Link } from '../context/PageContext';

// Accounts the signup chat offers (owner's grid, 10 Dec 2026). Only platforms
// the page already draws an icon for; Spotify, Threads and «أخرى» come with
// the external-link step.
export type ChatPlatform = 'whatsapp' | 'instagram' | 'snapchat' | 'twitter' | 'tiktok' | 'linkedin' | 'telegram' | 'youtube' | 'facebook' | 'phone' | 'email' | 'location' | 'threads' | 'spotify' | 'twitch' | 'kick' | 'discord' | 'pinterest';
export const CHAT_PLATFORMS: { id: ChatPlatform; label: string; field: 'tel' | 'handle' | 'email' | 'url'; placeholder: string }[] = [
  { id: 'whatsapp', label: 'واتساب', field: 'tel', placeholder: '05xxxxxxxx' },
  { id: 'instagram', label: 'إنستقرام', field: 'handle', placeholder: 'اسم الحساب' },
  { id: 'snapchat', label: 'سناب شات', field: 'handle', placeholder: 'اسم الحساب' },
  { id: 'twitter', label: 'إكس', field: 'handle', placeholder: 'اسم الحساب' },
  { id: 'tiktok', label: 'تيك توك', field: 'handle', placeholder: 'اسم الحساب' },
  { id: 'linkedin', label: 'لينكدإن', field: 'handle', placeholder: 'اسم الحساب أو الرابط' },
  { id: 'telegram', label: 'تلغرام', field: 'handle', placeholder: 'اسم الحساب' },
  { id: 'youtube', label: 'يوتيوب', field: 'handle', placeholder: 'اسم القناة' },
  { id: 'facebook', label: 'فيسبوك', field: 'handle', placeholder: 'اسم الصفحة أو الرابط' },
  // 14 Dec 2026 (owner): a call number differs from the WhatsApp one; email and map location too.
  { id: 'phone', label: 'اتصال', field: 'tel', placeholder: '05xxxxxxxx أو 9200xxxxx' },
  { id: 'email', label: 'البريد', field: 'email', placeholder: 'name@example.com' },
  { id: 'location', label: 'الموقع', field: 'url', placeholder: 'رابط الموقع من خرائط Google أو Apple' },
  // 22 Dec 2026 (owner): six more under «المزيد».
  { id: 'threads', label: 'ثريدز', field: 'handle', placeholder: 'اسم الحساب' },
  { id: 'spotify', label: 'سبوتيفاي', field: 'url', placeholder: 'رابط حسابك أو البودكاست' },
  { id: 'twitch', label: 'تويتش', field: 'handle', placeholder: 'اسم القناة' },
  { id: 'kick', label: 'كيك', field: 'handle', placeholder: 'اسم القناة' },
  { id: 'discord', label: 'ديسكورد', field: 'url', placeholder: 'رابط الدعوة discord.gg/…' },
  { id: 'pinterest', label: 'بنترست', field: 'handle', placeholder: 'اسم الحساب' },
];
export const platformLabel = (id: ChatPlatform) => CHAT_PLATFORMS.find(p => p.id === id)?.label ?? id;

const saudi = (raw: string) => { const d = raw.replace(/\D/g, '').replace(/^00/, ''); return d.startsWith('966') ? d : `966${d.replace(/^0/, '')}`; };
const BASE: Record<Exclude<ChatPlatform, 'whatsapp' | 'phone' | 'email' | 'location'>, string> = {
  instagram: 'https://instagram.com/', snapchat: 'https://snapchat.com/add/', twitter: 'https://x.com/', tiktok: 'https://tiktok.com/@',
  linkedin: 'https://linkedin.com/in/', telegram: 'https://t.me/', youtube: 'https://youtube.com/@', facebook: 'https://facebook.com/',
  threads: 'https://www.threads.net/@', spotify: 'https://open.spotify.com/user/', twitch: 'https://twitch.tv/', kick: 'https://kick.com/',
  discord: 'https://discord.gg/', pinterest: 'https://pinterest.com/',
};

// The owner may type a name, @name or paste the whole link; all three work.
// A wrong WhatsApp number gives null so the field can say so.
export function buildAccount(platform: ChatPlatform, raw: string): Omit<Link, 'id'> | null {
  // Arabic-Indic and Persian digits are read as Western digits (٠٥٥… = 055…).
  const v = raw.trim().replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0));
  if (!v) return null;
  const title = platformLabel(platform);
  if (platform === 'whatsapp') return saudi(v).length === 12 ? { title, url: `https://wa.me/${saudi(v)}`, platform } : null;
  if (platform === 'phone') { const d = v.replace(/[^\d+]/g, ''); return /^\+?\d{7,15}$/.test(d) ? { title, url: `tel:${d}`, platform } : null; }
  if (platform === 'email') return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) ? { title, url: `mailto:${v}`, platform } : null;
  if (platform === 'location') { const u = /^https?:/i.test(v) ? v : `https://${v}`; return /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.apple\.com|maps\.apple)\S*/i.test(u) ? { title, url: u, platform } : null; }
  if (/^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}\/\S+/i.test(v)) return { title, url: /^https?:/i.test(v) ? v : `https://${v}`, platform };
  const name = v.replace(/^@/, '').replace(/\s+/g, '');
  return name ? { title, url: `${BASE[platform]}${name}`, platform } : null;
}
