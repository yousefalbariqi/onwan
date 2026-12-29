export const BRAND_NAME = 'عنوان';

// ACCT-03: every page lives on its own subdomain, name.onwan.link.
export const ROOT_DOMAIN: string = import.meta.env.VITE_ROOT_DOMAIN || 'onwan.link';

// PAGE-12: fixed WhatsApp number of the administration (digits with country
// code). The button is hidden until the number is configured.
export const SUPPORT_WHATSAPP: string = (import.meta.env.VITE_SUPPORT_WHATSAPP || '').replace(/\D/g, '');

// Must match USERNAME_PATTERN in api/_lib/username.ts.
export const USERNAME_PATTERN = /^(?=.{1,30}$)(?!.*--)[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

export const MAX_LINKS = 30;

// The control panel and staff/manager sign-in live on admin.onwan.link, off the
// public site. On a local dev host there are no subdomains, so the panel is
// reached at /admin instead; adminLink() gives the right path for each.
export const ADMIN_HOST = `admin.${ROOT_DOMAIN}`;

export function isAdminHost() {
  return typeof window !== 'undefined' && window.location.hostname.toLowerCase() === ADMIN_HOST;
}

export function isLocalHost() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'localhost' || /^[0-9.]+$/.test(host) || host.endsWith('.local');
}

// Partners have two addresses (owner, 23 Dec 2026): partners.onwan.link is the
// application only; partner.onwan.link is the portal (sign-in, orders). On a
// local dev host there are no subdomains, so /partners and /partner are used.
export const PARTNER_HOST = `partner.${ROOT_DOMAIN}`;
export const PARTNERS_APPLY_HOST = `partners.${ROOT_DOMAIN}`;

export function isPartnerHost() {
  return typeof window !== 'undefined' && window.location.hostname.toLowerCase() === PARTNER_HOST;
}

export function isPartnersApplyHost() {
  return typeof window !== 'undefined' && window.location.hostname.toLowerCase() === PARTNERS_APPLY_HOST;
}

// code.onwan.link: where a buyer from the Salla shop enters their code.
export const CODE_HOST = `code.${ROOT_DOMAIN}`;

// The number the shop's buyers write to (owner, 28 Dec 2026): 055 904 6799.
export const CODE_WHATSAPP = '966559046799';

export function isCodeHost() {
  return typeof window !== 'undefined' && window.location.hostname.toLowerCase() === CODE_HOST;
}

// store.onwan.link: Onwan's own shop. On a local or preview host it is at /store.
export const STORE_HOST = `store.${ROOT_DOMAIN}`;

export function isStoreHost() {
  return typeof window !== 'undefined' && window.location.hostname.toLowerCase() === STORE_HOST;
}

export function storeLink(sub = '') {
  return `${isStoreHost() ? '' : '/store'}${sub}` || '/';
}

type PartnerPlace = 'apply' | 'portal' | 'login' | 'new' | `edit/${string}`;

// The right address for each partner screen: a path on its own host, a full
// URL when it lives on the other partner host, or the dev paths locally.
export function partnerLink(place: PartnerPlace) {
  if (isPartnerHost() || isPartnersApplyHost()) {
    if (place === 'apply') return isPartnersApplyHost() ? '/' : `https://${PARTNERS_APPLY_HOST}`;
    const path = place === 'portal' || place === 'login' ? '/' : `/${place}`;
    return isPartnerHost() ? path : `https://${PARTNER_HOST}${path}`;
  }
  if (place === 'apply') return '/partners';
  if (place === 'portal' || place === 'login') return '/partner';
  return `/partner/${place}`;
}

// A path inside the panel: root on the admin subdomain, under /admin in dev.
export function adminLink(sub = '') {
  const base = isAdminHost() ? '' : '/admin';
  return (base + sub) || '/';
}

export function pageHost(username: string) {
  return `${username}.${ROOT_DOMAIN}`;
}

export function pageUrl(username: string) {
  return `https://${pageHost(username)}`;
}

// The page name when the app is opened on name.onwan.link, otherwise null.
export function getSubdomainUsername() {
  if (typeof window === 'undefined') {
    return null;
  }

  const host = window.location.hostname.toLowerCase();
  const suffix = `.${ROOT_DOMAIN}`;

  if (!host.endsWith(suffix)) {
    return null;
  }

  const label = host.slice(0, -suffix.length);

  return label && label !== 'www' && label !== 'nonprofit' && label !== 'admin' && label !== 'partner' && label !== 'partners' && label !== 'code' && label !== 'store' && USERNAME_PATTERN.test(label) ? label : null;
}

// DOMAIN-03: the hostname when the app is opened on an entity's own domain
// (anything that is not ours and not a development host), otherwise null.
export function getCustomHost() {
  if (typeof window === 'undefined') {
    return null;
  }

  const host = window.location.hostname.toLowerCase();
  const ours = host === ROOT_DOMAIN || host.endsWith(`.${ROOT_DOMAIN}`) || host.endsWith('.vercel.app') || host.endsWith('.workers.dev');
  const local = host === 'localhost' || /^[0-9.]+$/.test(host) || host.endsWith('.local');

  return ours || local ? null : host;
}
