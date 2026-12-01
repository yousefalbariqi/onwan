import { PageData } from '../context/PageContext';
import { pageUrl } from './site';

function escapeValue(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

// Lines longer than 75 octets must be folded (RFC 2426); only the base64
// photo ever gets that long, and it is pure ASCII.
function fold(line: string) {
  const parts: string[] = [];

  for (let index = 0; index < line.length; index += 74) {
    parts.push((index === 0 ? '' : ' ') + line.slice(index, index + 74));
  }

  return parts.join('\r\n');
}

// SHARE-02: name, logo, mobile, email, page link and every visible button. vCard 3.0 is the version
// both iOS and Android contacts import reliably.
export function buildVCard(page: PageData) {
  const name = page.name.trim() || page.username;
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeValue(name)}`, `N:;${escapeValue(name)};;;`, `ORG:${escapeValue(name)}`];

  // The photo sits next to the name: some iOS versions skip a PHOTO that
  // comes after grouped (itemN.) fields.
  const photo = /^data:image\/(png|jpeg);base64,(.+)$/i.exec(page.profileImage);
  if (photo) lines.push(fold(`PHOTO;ENCODING=b;TYPE=${photo[1].toUpperCase()}:${photo[2]}`));

  if (page.bio.trim()) {
    lines.push(`NOTE:${escapeValue(page.bio.trim())}`);
  }

  if (page.contactPhone) {
    lines.push(`TEL;TYPE=CELL:${page.contactPhone}`);
  }

  if (page.contactEmail) {
    lines.push(`EMAIL;TYPE=INTERNET:${page.contactEmail}`);
  }

  // The page link first, then every visible button, each with its own title
  // as the label (itemN.X-ABLabel is how iOS and Android show labelled fields).
  lines.push(`item0.URL:${pageUrl(page.username)}`, `item0.X-ABLabel:${escapeValue(name)}`);
  const seen = new Set([page.contactPhone, page.contactEmail].filter(Boolean).map(v => String(v).toLowerCase()));
  let item = 1;
  for (const link of page.links ?? []) {
    const kind = link.display?.kind;
    if (link.hidden || kind === 'heading' || kind === 'text' || link.linkType === 'file') continue;
    const url = (link.url || '').trim();
    if (!/^(https?:|mailto:|tel:)/i.test(url)) continue;
    const label = escapeValue((link.title || '').trim() || link.platform || 'رابط');
    if (/^mailto:/i.test(url)) {
      const email = decodeURIComponent(url.slice(7).split('?')[0]);
      if (email && !seen.has(email.toLowerCase())) { seen.add(email.toLowerCase()); lines.push(`item${item}.EMAIL;TYPE=INTERNET:${escapeValue(email)}`, `item${item}.X-ABLabel:${label}`); item++; }
      continue;
    }
    if (/^tel:/i.test(url)) {
      const phone = url.slice(4).replace(/[^\d+]/g, '');
      if (phone && !seen.has(phone)) { seen.add(phone); lines.push(`item${item}.TEL:${phone}`, `item${item}.X-ABLabel:${label}`); item++; }
      continue;
    }
    if (seen.has(url.toLowerCase())) continue;
    seen.add(url.toLowerCase());
    lines.push(`item${item}.URL:${escapeValue(url)}`, `item${item}.X-ABLabel:${label}`);
    item++;
  }
  // When the card was made, so a re-saved card is recognised as the newer one.
  lines.push(`REV:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`);

  lines.push('END:VCARD');

  return lines.join('\r\n');
}

// A logo stored as a link (note 53) is read back into the card as base64.
export async function inlinePhoto(page: PageData): Promise<PageData> {
  if (!page.profileImage) return page;
  let dataUrl = page.profileImage;
  if (!dataUrl.startsWith('data:')) {
    // Never a cached copy: the card must carry the logo showing now.
    const response = await fetch(dataUrl, { cache: 'no-store' });
    if (!response.ok) throw new Error('تعذر تحميل شعار جهة الاتصال.');
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) throw new Error('ملف الشعار ليس صورة.');
    dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
  // Contacts need an embedded PNG/JPEG shown as a square. The card's picture
  // is the logo exactly as its frame on the page shows it: the same fill
  // (cover / contain), focus (positionX/Y) and zoom as `object-fit`,
  // `object-position` and `scale()` in PageView, on white so a transparent
  // logo never turns black.
  {
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const size = 300;
    const style = page.profileStyle ?? {};
    const fx = (style.positionX ?? 50) / 100;
    const fy = (style.positionY ?? 50) / 100;
    const zoom = Math.max(1, style.zoom ?? 1);
    const scale = (style.fit === 'contain' ? Math.min : Math.max)(size / image.naturalWidth, size / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    // object-position, then scale() around that same point.
    const ox = fx * size, oy = fy * size;
    const x = ox + ((size - w) * fx - ox) * zoom;
    const y = oy + ((size - h) * fy - oy) * zoom;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('تعذر تجهيز شعار جهة الاتصال.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size, size);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, x, y, w * zoom, h * zoom);
    dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  }
  if (!/^data:image\/(png|jpeg);base64,.+/i.test(dataUrl)) throw new Error('تعذر تجهيز شعار جهة الاتصال.');
  return { ...page, profileImage: dataUrl };
}

export async function downloadVCard(page: PageData) {
  const blob = new Blob([buildVCard(await inlinePhoto(page))], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `${page.username || 'contact'}.vcf`;
  link.click();
  URL.revokeObjectURL(url);
}
