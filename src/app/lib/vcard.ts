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
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeValue(name)}`, `N:${escapeValue(name)};;;;`, `ORG:${escapeValue(name)}`];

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
  // Contacts need an embedded PNG/JPEG, and iOS shows a contact photo only as
  // a square: a tall or large picture is stored but the card keeps showing
  // the initial. So every logo is cropped to a 300 px square around the focus
  // chosen in the editor (positionX/Y), JPEG for photos, PNG when it may be
  // transparent.
  {
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const focusX = (page.profileStyle?.positionX ?? 50) / 100;
    const focusY = (page.profileStyle?.positionY ?? 50) / 100;
    const sx = (image.naturalWidth - side) * focusX;
    const sy = (image.naturalHeight - side) * focusY;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.max(1, Math.min(300, side));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('تعذر تجهيز شعار جهة الاتصال.');
    const jpeg = /^data:image\/jpeg/i.test(dataUrl);
    if (jpeg) { context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height); }
    if (jpeg) context.drawImage(image, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
    else {
      // A logo is fitted whole inside the square, never cut.
      const size = canvas.width = canvas.height = 300;
      const fit = size / Math.max(image.naturalWidth, image.naturalHeight);
      const w = image.naturalWidth * fit, h = image.naturalHeight * fit;
      context.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
    }
    dataUrl = jpeg ? canvas.toDataURL('image/jpeg', 0.8) : canvas.toDataURL('image/png');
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
