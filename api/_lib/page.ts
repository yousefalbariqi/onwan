import { videoOwnerMatches } from './videoOwnership.js';
import { normalizeTextFormat, type TextFormat } from '../../shared/textFormatting.js';
import { getBinding } from './runtime.js';
import { streamUidFromUrl, verifyStreamVideo } from './stream.js';
import { contentMatchesType, dataUrlHead } from '../../shared/fileSignatures.js';
import type { MediaBucket } from '../video-upload.js';
import { BACKGROUND_VIDEO_TYPES, MAX_BACKGROUND_VIDEO_BYTES, parseVideoSource, parseYouTubeVideoSource } from '../../shared/videoSources.js';
import { arrangeSections, visibleSectionItems } from '../../shared/linkSections.js';
import { expandPageData, hasKept, slimPageData } from '../../shared/pageTransfer.js';
import { PoolClient } from 'pg';
import { pool } from './db.js';
import { HttpError } from './http.js';

type PageRecord = {
  id: string;
  user_id: string;
  display_name: string | null;
  bio: string | null;
  profile_image_url: string | null;
  theme_json: Record<string, unknown> | null;
  wallpaper_json: Record<string, unknown> | null;
  button_style_json: Record<string, unknown> | null;
  profile_style_json: Record<string, unknown> | null;
  custom_colors_json: Record<string, unknown> | null;
  extracted_colors_json: string[] | null;
  typography_json: Record<string, unknown> | null;
  contact_phone: string | null;
  contact_email: string | null;
  translations_json: Record<string, any> | null;
  status: 'draft' | 'published' | 'suspended';
  suspension_message: string | null;
  username: string | null;
};

type LinkRecord = {
  id: string;
  title: string;
  url: string;
  link_type: 'url' | 'file' | null;
  file_category: 'cv' | 'menu' | 'other' | null;
  file_name: string | null;
  file_mime_type: string | null;
  file_size: number | null;
  platform: string | null;
  sort_order: number;
  icon_style: 'color' | 'mono' | null;
  text_position: 'center' | 'right' | null;
  is_hidden: boolean;
  title_en: string | null;
  custom_icon: string | null;
  display_json: Record<string, any> | null;
};

// PAGE-04 / AC-02.03
export const MAX_LINKS = 30;

// FILE-01 / AC-03.01: images and PDF only. Files are still stored inline as
// data URLs; the real storage backend and its limits are pending decision P-02.
const ALLOWED_FILE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];

// Account contact details are private to the owner/staff view. Public contact
// cards use only the contact links the customer explicitly adds to the page.
const PAGE_COLUMNS = `
  p.id,
  p.user_id,
  p.display_name,
  p.bio,
  p.profile_image_url,
  p.theme_json,
  p.wallpaper_json,
  p.button_style_json,
  p.profile_style_json,
  p.custom_colors_json,
  p.extracted_colors_json,
  p.typography_json,
  owner.phone as contact_phone,
  owner.email as contact_email,
  p.translations_json,
  p.status,
  p.suspension_message,
  u.username
`;

// Do not fetch registration contact details for a visitor response.
const PUBLIC_PAGE_COLUMNS = PAGE_COLUMNS
  .replace('owner.phone as contact_phone', 'null as contact_phone')
  .replace('owner.email as contact_email', 'null as contact_email');

const LINK_COLUMNS = `
  id,
  title,
  url,
  link_type,
  file_category,
  file_name,
  file_mime_type,
  file_size,
  platform,
  sort_order,
  icon_style,
  text_position,
  is_hidden,
  title_en,
  custom_icon,
  display_json
`;

const DEFAULT_THEME = {
  id: 'minimal',
  name: 'Minimal',
  background: '#ffffff',
  buttonColor: '#000000',
  buttonTextColor: '#ffffff',
  textColor: '#000000',
};

export const DEFAULT_PAGE_DATA = {
  username: '',
  profileImage: '',
  name: '',
  bio: '',
  links: [] as any[],
  theme: DEFAULT_THEME,
  wallpaper: {
    type: 'color',
    value: '#ffffff',
  },
  buttonStyle: {
    shape: 'rounded',
    border: false,
    shadow: true,
    customColor: undefined,
    useCustomColor: false,
  },
  profileStyle: {
    type: 'circle',
  },
  typography: {},
  customColors: undefined,
  extractedColors: [] as string[],
};

export async function ensurePageForUser(userId: string, client?: PoolClient) {
  const queryable = client ?? pool;

  await queryable.query(
    `
      insert into pages (
        user_id,
        display_name,
        bio,
        profile_image_url,
        theme_json,
        wallpaper_json,
        button_style_json,
        profile_style_json,
        custom_colors_json,
        extracted_colors_json
      )
      values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb)
      on conflict (user_id) do nothing
    `,
    [
      userId,
      DEFAULT_PAGE_DATA.name,
      DEFAULT_PAGE_DATA.bio,
      DEFAULT_PAGE_DATA.profileImage,
      JSON.stringify(DEFAULT_PAGE_DATA.theme),
      JSON.stringify(DEFAULT_PAGE_DATA.wallpaper),
      JSON.stringify(DEFAULT_PAGE_DATA.buttonStyle),
      JSON.stringify(DEFAULT_PAGE_DATA.profileStyle),
      JSON.stringify(DEFAULT_PAGE_DATA.customColors ?? {}),
      JSON.stringify(DEFAULT_PAGE_DATA.extractedColors),
    ],
  );
}

async function loadLinks(pageId: string, includeHidden: boolean, client?: PoolClient) {
  const linksResult = await (client ?? pool).query<LinkRecord>(
    `
      select ${LINK_COLUMNS}
      from page_links
      where page_id = $1 ${includeHidden ? '' : 'and is_hidden = false'}
      order by sort_order asc, id asc
    `,
    [pageId],
  );

  return linksResult.rows;
}

// Owner view: includes hidden buttons.
export async function getPageDataByUserId(userId: string, client?: PoolClient) {
  const pageResult = await (client ?? pool).query<PageRecord>(
    `
      select ${PAGE_COLUMNS.replace('u.username', "coalesce(u.username, case when owner.account_kind = 'nonprofit' then p.suggested_username end) as username")}
      from pages p
      join users owner on owner.id = p.user_id
      left join customer_names u on u.user_id = p.user_id
      where p.user_id = $1
      limit 1
    `,
    [userId],
  );

  const page = pageResult.rows[0];

  if (!page) {
    return null;
  }

  return mapPage(page, await loadLinks(page.id, true, client));
}

export type PublicPageResult =
  | { state: 'published'; pageId: string; pageData: ReturnType<typeof mapPage> }
  | { state: 'suspended'; pageId: string; message: string }
  | { state: 'moved'; username: string };

// Visitor view. A draft (unpaid) page and a banned account do not exist for the
// public (ACCT-02, AC-01.03); a suspended page shows only the administration's
// message (SUB-07, MOD-05); hidden buttons are never sent (PAGE-06).
export async function getPublicPageByUsername(username: string): Promise<PublicPageResult | null> {
  const pageResult = await pool.query<PageRecord>(
    `
      select ${PUBLIC_PAGE_COLUMNS}
      from usernames u
      join pages p on p.user_id = u.user_id
      join users owner on owner.id = u.user_id
      where u.username = $1 and owner.status = 'active' and p.status <> 'draft'
      limit 1
    `,
    [username],
  );

  const page = pageResult.rows[0];

  if (!page) {
    // DOMAIN-02: for 30 days the old name forwards to the new one.
    const redirect = await pool.query<{ username: string }>(
      `select u.username from username_redirects r
       join usernames u on u.user_id = r.user_id
       where r.old_username = $1 and r.expires_at > now() limit 1`,
      [username],
    );

    return redirect.rows[0] ? { state: 'moved', username: redirect.rows[0].username } : null;
  }

  if (page.status === 'suspended') {
    return {
      state: 'suspended',
      pageId: page.id,
      message: page.suspension_message || 'هذه الصفحة متوقفة مؤقتًا.',
    };
  }

  return {
    state: 'published',
    pageId: page.id,
    pageData: mapPage(page, await loadLinks(page.id, true), false),
  };
}

function normalizeLinkUrl(rawUrl: string, title: string) {
  const value = rawUrl.trim();

  if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) {
    return value;
  }

  // Any other scheme (javascript:, data:, ...) must not end up in a public href.
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    throw new HttpError(400, `رابط الزر «${title}» غير مسموح. استخدم رابطًا يبدأ بـ https://`);
  }

  return `https://${value}`;
}

// Note 53: a file stored in R2 by /api/media-upload (content-hashed name).
const MEDIA_FILE_PATH = /^\/media\/files\/[a-zA-Z0-9-]{1,64}\/[a-f0-9]{64}\.(png|jpg|webp|gif|pdf)$/;
const MEDIA_FONT_PATH = /^\/media\/files\/[a-zA-Z0-9-]{1,64}\/[a-f0-9]{64}\.(ttf|otf|woff2|woff)$/;

// Note (9): a custom font is only a stored font file and a plain name — never
// CSS — so nothing can be injected into the page's styles.
function normalizeTypography(value: any) {
  const typography = value && typeof value === 'object' ? { ...value } : {};
  if (typography.customFont) {
    const url = String(typography.customFont.url ?? '');
    if (!MEDIA_FONT_PATH.test(url)) throw new HttpError(400, 'ملف الخط غير صالح. ارفعه من جديد.');
    const name = String(typography.customFont.name ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60) || 'خط مخصص';
    typography.customFont = { url, name };
    // Note 26: the upload is kept while a ready-made font is tried.
    if (typography.useCustomFont === false) typography.useCustomFont = false;
    else delete typography.useCustomFont;
  } else {
    delete typography.customFont;
    delete typography.useCustomFont;
  }
  for (const key of ['headingSize', 'paragraphSize']) if (!['small', 'medium', 'large'].includes(typography[key])) delete typography[key];
  if (typography.bioFormat) {
    typography.bioFormat = normalizeTextFormat(typography.bioFormat, 300);
    if (!typography.bioFormat.length) delete typography.bioFormat;
  }
  return typography;
}

// Templates, step 1: the page-wide media corners and item spacing are fixed words only.
function normalizeButtonStyle(value: any) {
  const style = value && typeof value === 'object' ? { ...value } : { ...DEFAULT_PAGE_DATA.buttonStyle };
  if (!['none', 'small', 'medium', 'large'].includes(style.mediaRadius)) delete style.mediaRadius;
  if (!['compact', 'normal', 'relaxed'].includes(style.spacing)) delete style.spacing;
  return style;
}
const MEDIA_MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf' };
const mediaMime = (value: string) => (MEDIA_FILE_PATH.test(value) ? MEDIA_MIME[value.split('.').pop()!] : '');

// REQ-017: the first bytes of an inline file against its declared type.
function inlineContentMatches(dataUrl: string) {
  const declared = /^data:([^;,]+);base64,/i.exec(dataUrl)?.[1] ?? '';
  return contentMatchesType(dataUrlHead(dataUrl), declared);
}

// Note 21: the banner is one more image, checked like the logo.
function normalizeProfileStyle(value: any) {
  const style = value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : { ...DEFAULT_PAGE_DATA.profileStyle };
  if (style.bannerImage !== undefined) style.bannerImage = validateImageValue(style.bannerImage, 'صورة البنر') || undefined;
  if (style.logoSize !== undefined) style.logoSize = Math.min(160, Math.max(56, Number(style.logoSize) || 112));
  for (const key of ['bannerX', 'bannerY']) if (style[key] !== undefined) style[key] = Math.min(100, Math.max(0, Number(style[key]) || 50));
  if (style.bannerZoom !== undefined) style.bannerZoom = Math.min(3, Math.max(1, Number(style.bannerZoom) || 1));
  return style;
}

function validateImageValue(value: unknown, label: string) {
  if (value != null && typeof value !== 'string') throw new HttpError(400, `${label}: المسموح صورة واحدة فقط.`);
  const image = String(value ?? '').trim();
  // The creation gallery's placeholder is not a user-uploaded logo.
  // Older saved drafts may still carry it; an actual profile image is optional.
  if (image === '/template-samples/mark.svg') return '';
  // The ready themes' own background photos, shipped with the site.
  if (/^\/theme-photos\/[a-z-]{1,40}\.webp$/.test(image)) return image;

  if (image && !(mediaMime(image).startsWith('image/') || /^(data:image\/(png|jpeg|webp|gif);base64,|https:\/\/)/i.test(image))) {
    throw new HttpError(400, `${label} يجب أن تكون صورة (PNG أو JPG أو WebP أو GIF).`);
  }
  // REQ-017: an inline image must really be the image it claims to be.
  if (image.startsWith('data:') && !inlineContentMatches(image)) throw new HttpError(400, `${label}: محتوى الصورة لا يطابق نوعها.`);

  return image;
}

// A link's own icon: a library id, or a small uploaded image (cropped to a
// square in the editor, so 200 KB is generous).
const MAX_CUSTOM_ICON_LENGTH = 200_000;

function normalizeCustomIcon(value: unknown, title: string) {
  if (value != null && typeof value !== 'string') throw new HttpError(400, 'المسموح أيقونة واحدة لكل رابط.');
  const icon = String(value ?? '').trim();
  if (!icon) return null;
  if (/^icon:[a-z0-9-]{1,30}$/.test(icon)) return icon;
  if (mediaMime(icon).startsWith('image/')) return icon;
  if (/^data:image\/(png|jpeg|webp);base64,/i.test(icon) && icon.length <= MAX_CUSTOM_ICON_LENGTH && inlineContentMatches(icon)) return icon;
  throw new HttpError(400, `أيقونة الزر «${title}» غير صالحة. استخدم صورة صغيرة (PNG أو JPG أو WebP).`);
}

const DOCUMENT_TYPES = ['registration', 'license', 'fundraising', 'governance'];

function normalizeLinkDisplay(value: any, title: string): { kind?: 'heading' | 'video' | 'text' | 'document'; docType?: string; caption?: 'above' | 'below'; body?: string; bodyEn?: string; bodyFormat?: TextFormat; sectionLayout?: 'list' | 'grid' | 'carousel'; sectionId?: string; layout?: 'card'; image?: string; imageFit?: 'cover' | 'contain'; positionX?: number; positionY?: number; zoom?: number } {
  const sectionId = typeof value?.sectionId === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value.sectionId) ? value.sectionId : undefined;
  if (value?.kind === 'text') {
    const body = value.bodyFormat ? String(value.body ?? '') : String(value.body ?? '').trim();
    const bodyEn = String(value.bodyEn ?? '').trim();
    if (!body.trim() || body.length > 2000 || bodyEn.length > 2000) throw new HttpError(400, 'اكتب نص الفقرة بما لا يتجاوز 2000 حرف لكل لغة.');
    return { kind: 'text', body, ...(normalizeTextFormat(value.bodyFormat, body.length).length ? { bodyFormat: normalizeTextFormat(value.bodyFormat, body.length) } : {}), ...(bodyEn ? { bodyEn } : {}), ...(sectionId ? { sectionId } : {}) };
  }
  // Note 37: a video may show its title and YouTube link above or below it.
  if (value?.kind === 'video') return { kind: 'video', ...(value.caption === 'above' || value.caption === 'below' ? { caption: value.caption } : {}), ...(sectionId ? { sectionId } : {}) };
  // Note 27: an official nonprofit document (a PDF file item).
  if (value?.kind === 'document') {
    if (!DOCUMENT_TYPES.includes(value.docType)) throw new HttpError(400, `نوع الوثيقة «${title}» غير معروف.`);
    return { kind: 'document', docType: value.docType, ...(sectionId ? { sectionId } : {}) };
  }
  if (value?.kind === 'heading') return { kind: 'heading', ...(sectionId ? { sectionId, sectionLayout: value.sectionLayout === 'grid' || value.sectionLayout === 'carousel' ? value.sectionLayout : 'list' } : {}) };
  if (!value || typeof value !== 'object') return {};
  const image = validateImageValue(value.image, `صورة بطاقة «${title}»`);
  if (image.length > 2_000_000) throw new HttpError(400, 'صورة البطاقة كبيرة جدًا. استخدم صورة أصغر.');
  if (value.layout === 'card' && !image) throw new HttpError(400, `أرفق صورة للبطاقة «${title}».`);
  const position = (input: unknown) => typeof input === 'number' && Number.isFinite(input) ? Math.min(100, Math.max(0, input)) : 50;
  return {
    ...(sectionId ? { sectionId } : {}),
    ...(value.layout === 'card' ? { layout: 'card' } : {}),
    ...(image ? { image, imageFit: value.imageFit === 'contain' ? 'contain' : 'cover', positionX: position(value.positionX), positionY: position(value.positionY), ...(typeof value.zoom === 'number' && value.zoom > 1 ? { zoom: Math.min(3, value.zoom) } : {}) } : {}),
  };
}

function normalizeLinks(rawLinks: unknown) {
  const links = Array.isArray(rawLinks) ? rawLinks : [];

  if (links.length > MAX_LINKS) {
    throw new HttpError(400, `الحد الأقصى ${MAX_LINKS} زرًا في الصفحة.`);
  }

  return arrangeSections(links.map((link: any) => {
    const title = String(link.title ?? '').trim();
    const url = String(link.url ?? '').trim();
    const isFile = link.linkType === 'file';
    if (['heading', 'text'].includes(link.display?.kind) && (link.display?.image || link.customIcon)) {
      throw new HttpError(400, 'العناوين والفقرات والمجموعات لا تقبل صورًا أو أيقونات مخصصة.');
    }
    if (link.display?.kind === 'video' && link.display?.image) {
      throw new HttpError(400, 'صورة البطاقة متاحة للروابط والملفات فقط.');
    }
    const common = {
      id: String(link.id ?? ''),
      titleEn: String(link.titleEn ?? '').trim().slice(0, 255) || null,
      customIcon: normalizeCustomIcon(link.customIcon, title),
      display: normalizeLinkDisplay(link.display, title),
    };

    // The editor supports unnamed groups; only a section heading may omit its title.
    const isUnnamedGroup = common.display.kind === 'heading' && Boolean(common.display.sectionId);
    if ((!title && !isUnnamedGroup) || title.length > 120) throw new HttpError(400, 'اكتب عنوانًا لا يتجاوز 120 حرفًا.');
    if (common.display.kind === 'heading' || common.display.kind === 'text') return {
      ...common, title, url: '', linkType: 'url', fileCategory: null, fileName: null, fileMimeType: null,
      fileSize: null, platform: 'custom', iconStyle: 'color', textPosition: 'right', hidden: Boolean(link.hidden), customIcon: null,
    };
    if (!url) {
      // Note 25: a platform chosen at nonprofit signup waits for its link —
      // kept for the owner, never shown to visitors (always hidden).
      if (!isFile && link.platform && !['custom', 'file'].includes(link.platform) && common.display.kind !== 'video') return {
        ...common, title, url: '', linkType: 'url', fileCategory: null, fileName: null, fileMimeType: null, fileSize: null,
        platform: link.platform, iconStyle: link.iconStyle ?? 'color', textPosition: link.textPosition ?? 'center', hidden: true,
      };
      // Note 13: a clip, picture, file or official document chosen at nonprofit
      // signup waits the same way until it is attached in the editor.
      if (link.hidden && (isFile || common.display.kind === 'video' || common.display.kind === 'document')) return {
        ...common, title, url: '', linkType: isFile ? 'file' : 'url', fileCategory: isFile ? 'other' : null, fileName: null, fileMimeType: null, fileSize: null,
        platform: isFile ? 'file' : link.platform ?? 'custom', iconStyle: 'color', textPosition: 'center', hidden: true,
      };
      throw new HttpError(400, 'كل زر يحتاج عنوانًا ورابطًا أو ملفًا.');
    }

    if (common.display.kind === 'video' && !parseYouTubeVideoSource(url)) throw new HttpError(400, `رابط الفيديو «${title}» غير مدعوم. استخدم رابط فيديو يوتيوب محددًا.`);
    if (isFile && common.display.kind === 'video') throw new HttpError(400, 'أضف الفيديو برابط تشغيل، وليس كملف مرفق.');
    if (common.display.kind === 'document' && (!isFile || (mediaMime(url) || (/^data:([^;,]+);base64,/i.exec(url)?.[1]?.toLowerCase() ?? '')) !== 'application/pdf')) {
      throw new HttpError(400, `الوثيقة «${title}» يجب أن تكون ملف PDF.`);
    }
    if (isFile) {
      const mimeType = mediaMime(url) || (/^data:([^;,]+);base64,/i.exec(url)?.[1]?.toLowerCase() ?? '');

      if (!ALLOWED_FILE_MIME_TYPES.includes(mimeType)) {
        throw new HttpError(400, `ملف الزر «${title}» غير مدعوم. المسموح: الصور وملفات PDF فقط.`);
      }
      if (url.startsWith('data:') && !inlineContentMatches(url)) throw new HttpError(400, `محتوى ملف الزر «${title}» لا يطابق نوعه.`);

      return {
        ...common,
        title,
        url,
        linkType: 'file',
        fileCategory: ['cv', 'menu', 'other'].includes(String(link.fileCategory)) ? link.fileCategory : 'other',
        fileName: link.fileName ? String(link.fileName).trim() : null,
        fileMimeType: mimeType,
        fileSize: Number.isFinite(Number(link.fileSize)) ? Number(link.fileSize) : null,
        platform: 'file',
        iconStyle: link.iconStyle ?? 'color',
        textPosition: link.textPosition ?? 'center',
        hidden: Boolean(link.hidden),
      };
    }

    return {
      ...common,
      title,
      url: normalizeLinkUrl(url, title),
      linkType: 'url',
      fileCategory: null,
      fileName: null,
      fileMimeType: null,
      fileSize: null,
      platform: link.platform ?? 'custom',
      iconStyle: link.iconStyle ?? 'color',
      textPosition: link.textPosition ?? 'center',
      hidden: Boolean(link.hidden),
    };
  }));
}

// The review queue keeps what was published, without megabytes of inline
// file bodies.
function buildReviewSnapshot(pageData: any, links: ReturnType<typeof normalizeLinks>) {
  const trim = (value: unknown) => {
    const text = String(value ?? '');
    return text.startsWith('data:') ? `[ملف مضمّن ${text.slice(5, text.indexOf(';'))}]` : text;
  };

  return {
    name: pageData.name ?? '',
    bio: pageData.bio ?? '',
    profileImage: trim(pageData.profileImage),
    wallpaper: { ...(pageData.wallpaper ?? {}), value: trim(pageData.wallpaper?.value), ...(pageData.wallpaper?.poster ? { poster: trim(pageData.wallpaper.poster) } : {}) },
    contactPhone: pageData.contactPhone ?? '',
    contactEmail: pageData.contactEmail ?? '',
    translations: pageData.translations ?? {},
    // Note (9): a custom font's link is part of what was saved.
    ...(pageData.typography?.customFont ? { customFont: pageData.typography.customFont } : {}),
    links: links.map((link) => ({
      title: link.title,
      titleEn: link.titleEn,
      url: trim(link.url),
      linkType: link.linkType,
      fileName: link.fileName,
      fileSize: link.fileSize,
      customIcon: link.customIcon ? trim(link.customIcon) : undefined,
      display: { ...link.display, ...('image' in link.display ? { image: trim(link.display.image) } : {}) },
      hidden: link.hidden,
    })),
  };
}

// PAGE-16: a manually entered English name and description.
function normalizeTranslations(value: any) {
  const en = value?.en ?? {};
  const name = String(en.name ?? '').trim().slice(0, 255);
  const bio = String(en.bio ?? '').trim().slice(0, 500);

  return name || bio ? { en: { name, bio } } : {};
}

// FILE-02 / PERM-19: what leaves the page is archived, not destroyed.
export async function archiveLinks(client: PoolClient | typeof pool, pageId: string, linkIds: string[] | null, deletedBy: string) {
  await client.query(
    `insert into deleted_links (page_id, link_json, deleted_by)
     select page_id, to_jsonb(l) - 'page_id', $3
     from page_links l
     where l.page_id = $1 and ($2::uuid[] is null or l.id = any($2::uuid[]))`,
    [pageId, linkIds, deletedBy],
  );
}

// PAGE-07: this is the explicit «حفظ». It publishes the edit and (PAGE-01,
// MOD-01) queues it for the administration's later review. A save made by an
// employee on the customer's behalf (PERM-01) is recorded as already reviewed.
// What is stored now: the source of values sent as KEPT, and of the uploaded
// video already verified by an earlier save.
async function loadStoredForSave(userId: string, withLinks: boolean, client?: PoolClient) {
  const page = await (client ?? pool).query<{ id: string; profile_image_url: string | null; wallpaper_json: Record<string, any> | null }>(
    'select id, profile_image_url, wallpaper_json from pages where user_id = $1 limit 1',
    [userId],
  );
  const row = page.rows[0];
  if (!row) return null;
  const links = withLinks
    ? (await (client ?? pool).query<{ id: string; url: string; custom_icon: string | null; display_json: Record<string, any> | null }>(
        'select id, url, custom_icon, display_json from page_links where page_id = $1',
        [row.id],
      )).rows
    : [];
  return {
    profileImage: row.profile_image_url || '',
    wallpaper: row.wallpaper_json || {},
    links: links.map((link) => ({ id: link.id, url: link.url, customIcon: link.custom_icon || undefined, display: link.display_json || {} })),
  };
}

// Reject inline binary data before any write, including unknown JSON fields.
function rejectInlineFiles(value: unknown): void {
  if (typeof value === 'string' && /^\s*data:/i.test(value)) {
    throw new HttpError(400, 'يجب رفع الصور والملفات إلى Cloudflare قبل الحفظ. أعد رفع الملف ثم حاول مجددًا.');
  }
  if (Array.isArray(value)) value.forEach(rejectInlineFiles);
  else if (value && typeof value === 'object') Object.values(value).forEach(rejectInlineFiles);
}

// REQ-006: one background, with one poster only when it is a video.
function normalizeWallpaper(input: any) {
  const value = input ?? DEFAULT_PAGE_DATA.wallpaper;
  if (!value || typeof value !== 'object' || Array.isArray(value) || !['color', 'gradient', 'image', 'video'].includes(value.type)) {
    throw new HttpError(400, 'اختر خلفية واحدة: لون أو تدرج أو صورة أو فيديو.');
  }
  if (typeof value.value !== 'string') throw new HttpError(400, 'المسموح خلفية واحدة فقط.');
  const result: Record<string, any> = { type: value.type, value: value.value };
  for (const key of ['position', 'positionX', 'positionY', 'zoom', 'dim']) {
    if (typeof value[key] === 'string' || typeof value[key] === 'number') result[key] = value[key];
  }
  // The browser's average colour of a photo/video background, for the Wallet card.
  if (['image', 'video'].includes(value.type) && typeof value.tint === 'string' && /^#[0-9a-f]{6}$/i.test(value.tint)) result.tint = value.tint;
  if (value.type === 'image') {
    if (['cover', 'contain', 'tile'].includes(value.fit)) result.fit = value.fit;
    if (typeof value.fileName === 'string') result.fileName = value.fileName.slice(0, 255);
    if (typeof value.fileSize === 'number') result.fileSize = value.fileSize;
    validateImageValue(value.value, 'صورة الخلفية');
    if (value.preview) result.preview = validateImageValue(value.preview, 'المعاينة الخفيفة للخلفية');
  }
  if (value.type === 'video') {
    if (typeof value.posterFromVideo === 'boolean') result.posterFromVideo = value.posterFromVideo;
    if (value.poster) result.poster = validateImageValue(value.poster, 'غلاف الفيديو');
    if (typeof value.uploaded === 'boolean') result.uploaded = value.uploaded;
    if (typeof value.fileName === 'string') result.fileName = value.fileName;
    if (typeof value.fileSize === 'number') result.fileSize = value.fileSize;
  }
  return result;
}

// Full editor drafts from partners use the same content validators as saved pages.
export function validatePartnerPageDraft(input: any, partnerId?: string) {
  const raw = input && typeof input === 'object' ? input : {};
  const data = { ...raw, wallpaper: normalizeWallpaper(raw.wallpaper) };
  rejectInlineFiles(data);
  if (JSON.stringify(data).length > 30_000_000) throw new HttpError(413, 'حجم تصميم الصفحة كبير جدًا.');
  const profileImage = validateImageValue(data.profileImage, 'الصورة / الشعار');
  if (data.profileStyle) data.profileStyle = normalizeProfileStyle(data.profileStyle);
  const links = normalizeLinks(data.links);
  if (data.wallpaper?.type === 'image') validateImageValue(data.wallpaper.value, 'صورة الخلفية');
  if (data.wallpaper?.type === 'video') {
    if ((data.wallpaper.uploaded && (!partnerId || !String(data.wallpaper.value).startsWith(`/media/wallpapers/${partnerId}/`))) || !parseVideoSource(String(data.wallpaper.value ?? ''), true)) {
      throw new HttpError(400, 'استخدم رابط HTTPS مباشرًا للفيديو في طلب الشريك؛ الرفع متاح بعد تفعيل حساب العميل.');
    }
    if (data.wallpaper.poster) validateImageValue(data.wallpaper.poster, 'الصورة البديلة للفيديو');
  }
  return { ...data, name: String(data.name ?? '').trim().slice(0, 160), bio: String(data.bio ?? '').trim(), profileImage, links };
}

export async function savePageData(userId: string, sentPageData: any, options: { staffName?: string; slimResponse?: boolean; client?: PoolClient; mediaOwnerId?: string } = {}) {
  const sentKept = hasKept(sentPageData ?? {});
  const stored = sentKept || sentPageData?.wallpaper?.uploaded ? await loadStoredForSave(userId, sentKept, options.client) : null;
  const pageData = sentKept ? expandPageData(sentPageData, stored) : sentPageData;
  if (!pageData) throw new HttpError(409, 'تغيّرت صفحتك من مكان آخر. أعد تحميل المحرر ثم احفظ مرة أخرى.');
  rejectInlineFiles(pageData);
  const links = normalizeLinks(pageData.links);
  const profileImage = validateImageValue(pageData.profileImage, 'الصورة / الشعار');
  const wallpaper = normalizeWallpaper(pageData.wallpaper);

  let videoOwner = options.mediaOwnerId ?? userId;
  if (wallpaper.type === 'video' && wallpaper.uploaded) {
    const uploadedOwner = /^\/media\/wallpapers\/([a-zA-Z0-9-]{1,64})\//.exec(String(wallpaper.value))?.[1];
    if (uploadedOwner && await videoOwnerMatches(uploadedOwner, videoOwner, options.client ?? pool)) videoOwner = uploadedOwner;
  }
  if (wallpaper.type === 'video') {
    if (!parseVideoSource(String(wallpaper.value ?? ''), true)) throw new HttpError(400, 'خلفية الفيديو تحتاج رابط HTTPS مباشرًا لملف MP4 أو WebM.');
    if (wallpaper.poster) validateImageValue(wallpaper.poster, 'الصورة البديلة للفيديو');
    // The same uploaded file was checked when it was first saved; asking the
    // storage again on every save only slowed saving down.
    const alreadyVerified = stored?.wallpaper?.uploaded && stored.wallpaper.type === 'video' && stored.wallpaper.value === wallpaper.value && typeof stored.wallpaper.fileSize === 'number';
    if (wallpaper.uploaded && !alreadyVerified && !streamUidFromUrl(String(wallpaper.value)) && String(wallpaper.value).startsWith('/media/') && !String(wallpaper.value).startsWith(`/media/wallpapers/${videoOwner}/`)) {
      throw new HttpError(403, 'فيديو الخلفية لا يتبع ملفات حسابك.');
    }
    if (wallpaper.uploaded && alreadyVerified) {
      // Videos uploaded before the move to R2 (Vercel Blob URLs) stay valid as saved.
      wallpaper.fileSize = stored!.wallpaper.fileSize;
    } else if (wallpaper.uploaded && streamUidFromUrl(String(wallpaper.value))) {
      // REQ-023: a Stream video must belong to this account (checked once).
      const video = await verifyStreamVideo(String(wallpaper.value), videoOwner);
      wallpaper.fileSize = video?.size ?? undefined;
    } else if (wallpaper.uploaded) {
      const value = String(wallpaper.value);
      if (!value.startsWith(`/media/wallpapers/${videoOwner}/`)) throw new HttpError(403, 'فيديو الخلفية لا يتبع ملفات حسابك.');
      const media = getBinding<MediaBucket>('MEDIA');
      if (!media) throw new HttpError(503, 'تخزين الفيديو غير متاح الآن. حاول لاحقًا.');
      const file = await media.head(value.slice('/media/'.length));
      if (!file) throw new HttpError(400, 'لم نجد فيديو الخلفية المرفوع. ارفعه مرة أخرى.');
      if (file.size > MAX_BACKGROUND_VIDEO_BYTES || !BACKGROUND_VIDEO_TYPES.includes(file.httpMetadata?.contentType ?? '')) throw new HttpError(400, 'فيديو الخلفية يجب أن يكون MP4 أو WebM بحجم لا يتجاوز 20 MB.');
      wallpaper.fileSize = file.size;
    }

  }
  if (wallpaper.type === 'image') {
    validateImageValue(wallpaper.value, 'صورة الخلفية');
  }

  const client = options.client ?? await pool.connect();

  try {
    if (!options.client) await client.query('begin');
    await ensurePageForUser(userId, client);

    const pageResult = await client.query<{ id: string }>(
      `
        update pages
        set
          display_name = $2,
          bio = $3,
          profile_image_url = $4,
          theme_json = $5::jsonb,
          wallpaper_json = $6::jsonb,
          button_style_json = $7::jsonb,
          profile_style_json = $8::jsonb,
          custom_colors_json = $9::jsonb,
          extracted_colors_json = $10::jsonb,
          typography_json = $11::jsonb,
          translations_json = $12::jsonb,
          updated_at = now()
        where user_id = $1
        returning id
      `,
      [
        userId,
        String(pageData.name ?? '').trim(),
        pageData.typography?.bioFormat?.length ? String(pageData.bio ?? '') : String(pageData.bio ?? '').trim(),
        profileImage,
        JSON.stringify(pageData.theme ?? DEFAULT_PAGE_DATA.theme),
        JSON.stringify(wallpaper),
        JSON.stringify(normalizeButtonStyle(pageData.buttonStyle)),
        JSON.stringify(normalizeProfileStyle(pageData.profileStyle)),
        JSON.stringify(pageData.customColors ?? {}),
        JSON.stringify(pageData.extractedColors ?? []),
        JSON.stringify(normalizeTypography(pageData.typography)),
        JSON.stringify(normalizeTranslations(pageData.translations)),
      ],
    );

    const pageId = pageResult.rows[0]?.id;

    if (!pageId) {
      throw new Error('Page not found');
    }

    const currentLinks = normalizeLinks((await getPageDataByUserId(userId, client))?.links ?? []);
    if (JSON.stringify(currentLinks) !== JSON.stringify(links)) {
      // Buttons the editor no longer sends were deleted by this save. Ids are
      // kept across saves (the editor matches unchanged files by id); anything
      // else, or a repeated id, gets a new one.
      const seenIds = new Set<string>();
      const rowIds = links.map((link) => {
        const id = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(link.id) && !seenIds.has(link.id.toLowerCase()) ? link.id.toLowerCase() : null;
        if (id) seenIds.add(id);
        return id;
      });
      const keptIds = rowIds.filter((id): id is string => Boolean(id));
      const removed = await client.query<{ id: string }>(
        'select id from page_links where page_id = $1 and not (id = any($2::uuid[]))',
        [pageId, keptIds],
      );

      if (removed.rowCount) {
        await archiveLinks(client, pageId, removed.rows.map((row) => row.id), options.staffName ?? 'العميل');
      }

      if (keptIds.length) {
        const foreign = await client.query('select id from page_links where id=any($1::uuid[]) and page_id<>$2', [keptIds, pageId]);
        if (foreign.rowCount) throw new HttpError(409, 'يوجد تعارض في معرفات المحتوى. أعد تحميل النسخة قبل الحفظ.');
      }
      await client.query('delete from page_links where page_id = $1 and not (id = any($2::uuid[]))', [pageId, keptIds]);

      // One round trip for every button (instead of one per button): a saved
      // page has up to MAX_LINKS of them and each trip to the database adds latency.
      if (links.length) {
        await client.query(
          `
            insert into page_links (
              id, page_id, title, url, link_type, file_category, file_name, file_mime_type, file_size,
              platform, sort_order, icon_style, text_position, is_hidden, title_en, custom_icon, display_json
            )
            select coalesce(r.id, gen_random_uuid()), $1, r.title, r.url, r.link_type, r.file_category, r.file_name, r.file_mime_type, r.file_size,
                   r.platform, r.sort_order, r.icon_style, r.text_position, r.is_hidden, r.title_en, r.custom_icon, r.display_json
            from jsonb_to_recordset($2::jsonb) as r(
              id uuid, title text, url text, link_type text, file_category text, file_name text, file_mime_type text,
              file_size integer, platform text, sort_order integer, icon_style text, text_position text,
              is_hidden boolean, title_en text, custom_icon text, display_json jsonb
            )
            on conflict (id) do update set
              title=excluded.title, url=excluded.url, link_type=excluded.link_type, file_category=excluded.file_category, file_name=excluded.file_name, file_mime_type=excluded.file_mime_type, file_size=excluded.file_size, platform=excluded.platform, sort_order=excluded.sort_order, icon_style=excluded.icon_style, text_position=excluded.text_position, is_hidden=excluded.is_hidden, title_en=excluded.title_en, custom_icon=excluded.custom_icon, display_json=excluded.display_json
            where page_links.page_id=excluded.page_id and
              (page_links.title, page_links.url, page_links.link_type, page_links.file_category, page_links.file_name, page_links.file_mime_type, page_links.file_size, page_links.platform, page_links.sort_order, page_links.icon_style, page_links.text_position, page_links.is_hidden, page_links.title_en, page_links.custom_icon, page_links.display_json)
              is distinct from (excluded.title, excluded.url, excluded.link_type, excluded.file_category, excluded.file_name, excluded.file_mime_type, excluded.file_size, excluded.platform, excluded.sort_order, excluded.icon_style, excluded.text_position, excluded.is_hidden, excluded.title_en, excluded.custom_icon, excluded.display_json)
          `,
          [
            pageId,
            JSON.stringify(
              links.map((link, index) => ({
                id: rowIds[index],
                title: link.title,
                url: link.url,
                link_type: link.linkType,
                file_category: link.fileCategory,
                file_name: link.fileName,
                file_mime_type: link.fileMimeType,
                file_size: link.fileSize,
                platform: link.platform,
                sort_order: index,
                icon_style: link.iconStyle,
                text_position: link.textPosition,
                is_hidden: link.hidden,
                title_en: link.titleEn,
                custom_icon: link.customIcon,
                display_json: link.display ?? null,
              })),
            ),
          ],
        );
      }

    }

    await client.query(
      `insert into content_reviews (page_id, snapshot_json, status, reviewed_by, reviewed_at)
       values ($1, $2::jsonb, $3, $4, $5)`,
      [
        pageId,
        JSON.stringify(buildReviewSnapshot(pageData, links)),
        options.staffName ? 'accepted' : 'pending',
        options.staffName ?? null,
        options.staffName ? new Date() : null,
      ],
    );

    if (!options.client) await client.query('commit');
  } catch (error) {
    if (!options.client) await client.query('rollback');
    throw error;
  } finally {
    if (!options.client) client.release();
  }

  if (options.client) return pageData;
  const saved = await getPageDataByUserId(userId);
  // The editor already holds every unchanged file it just sent.
  return options.slimResponse && saved ? slimPageData(saved, pageData) : saved;
}

function mapPage(page: PageRecord, links: LinkRecord[], includeHidden = true) {
  return {
    username: page.username ?? '',
    profileImage: page.profile_image_url || '',
    name: page.display_name || '',
    bio: page.bio || '',
    contactPhone: includeHidden ? page.contact_phone || '' : '',
    contactEmail: includeHidden ? page.contact_email || '' : '',
    translations: page.translations_json || {},
    links: (includeHidden ? arrangeSections : visibleSectionItems)(links.map((link) => ({
      id: link.id,
      title: link.title,
      url: link.url,
      linkType: link.link_type || 'url',
      fileCategory: link.file_category || undefined,
      fileName: link.file_name || undefined,
      fileMimeType: link.file_mime_type || undefined,
      fileSize: link.file_size || undefined,
      platform: link.platform || 'custom',
      iconStyle: link.icon_style || 'color',
      textPosition: link.text_position || 'center',
      hidden: link.is_hidden,
      titleEn: link.title_en || undefined,
      customIcon: link.custom_icon || undefined,
      display: link.display_json || {},
    }))),
    theme: page.theme_json || DEFAULT_PAGE_DATA.theme,
    wallpaper: page.wallpaper_json || DEFAULT_PAGE_DATA.wallpaper,
    buttonStyle: page.button_style_json || DEFAULT_PAGE_DATA.buttonStyle,
    profileStyle: page.profile_style_json || DEFAULT_PAGE_DATA.profileStyle,
    typography: page.typography_json || {},
    customColors:
      page.custom_colors_json && Object.keys(page.custom_colors_json).length > 0
        ? page.custom_colors_json
        : undefined,
    extractedColors: page.extracted_colors_json || [],
  };
}

// PAGE-15: one visit per public load of a published page.
export async function recordVisit(pageId: string) {
  await pool.query(
    `insert into page_visits_daily (page_id, day, views) values ($1, current_date, 1)
     on conflict (page_id, day) do update set views = page_visits_daily.views + 1`,
    [pageId],
  );
}

export async function getVisitStats(userId: string) {
  const result = await pool.query<{ total: number; last30: number }>(
    `select coalesce(sum(v.views), 0)::int as total,
            coalesce(sum(v.views) filter (where v.day > current_date - 30), 0)::int as last30
     from page_visits_daily v join pages p on p.id = v.page_id
     where p.user_id = $1`,
    [userId],
  );
  // REQ-025: days older than a year live on per month and still count in the total.
  const older = await pool.query<{ total: number }>(
    'select coalesce(sum(m.views), 0)::int as total from page_visits_monthly m join pages p on p.id = m.page_id where p.user_id = $1',
    [userId],
  ).catch(() => null);

  return { ...result.rows[0], total: result.rows[0].total + (older?.rows[0]?.total ?? 0) };
}
