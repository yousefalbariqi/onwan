import { cleanActivationCode, isActivationCode } from '../../../shared/activationCode';
import { ROOT_DOMAIN, isCodeHost, isStoreHost } from './site';

// The shop code between the welcome screen and the end of the chat. It crosses
// from code.onwan.link in the part after «#», which is never sent to a server.
const KEY = 'onwan_activation_code';

export function signupWithCode(code: string, started = false) {
  return `${isCodeHost() ? `https://${ROOT_DOMAIN}` : ''}/signup#code=${cleanActivationCode(code)}${started ? '&started' : ''}`;
}

// No code: the usual sign-up, where they pay at the end.
export function signupWithoutCode() {
  return `${isCodeHost() ? `https://${ROOT_DOMAIN}` : ''}/signup#code=`;
}

// The code was already tied to an email, maybe on another device.
let startedBefore = false;
export const codeStartedBefore = () => startedBefore;

// A buyer from store.onwan.link (30 Dec 2026) has no code: the paid order is found by their
// email. In the chat this mark stands where a Salla buyer's code would be.
export const SHOP = 'shop';
const SHOP_KEY = 'onwan_shop_buyer', ORDER_KEY = 'onwan_shop_order';
// «كمّل صفحتك» with no order: the email is asked for once, and a reload goes back to the usual start.
let fromShop = false;
export type ShopLink = { id: string; key: string };

// From the shop to the chat, in the part after «#». With no order the chat asks for the email.
export function signupWithOrder(id = '', key = '') {
  return `${isStoreHost() ? `https://${ROOT_DOMAIN}` : ''}/signup#order=${id && key ? `${id}.${key}` : ''}`;
}
// Kept for this tab until the order opens, so a reload does not lose it.
export function shopLink(): ShopLink | null {
  try { const [id, key] = (sessionStorage.getItem(ORDER_KEY) ?? '').split('.'); return id && key ? { id, key } : null; } catch { return null; }
}
export function forgetShopLink() { try { sessionStorage.removeItem(ORDER_KEY); } catch { /* Nothing was kept. */ } }
// Only once the server has said the order is paid: this device then goes on by itself.
export function keepShopBuyer() { try { localStorage.setItem(SHOP_KEY, '1'); } catch { /* The email brings them back. */ } }

export function takeActivationCode(): string | null {
  try {
    const order = window.location.hash.match(/^#order=([\w-]*)\.?([\w-]*)$/);
    if (order) {
      localStorage.removeItem(KEY); fromShop = true;
      if (order[1] && order[2]) sessionStorage.setItem(ORDER_KEY, `${order[1]}.${order[2]}`); else sessionStorage.removeItem(ORDER_KEY);
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    } else if (window.location.hash.startsWith('#code=')) { localStorage.removeItem(SHOP_KEY); forgetShopLink(); fromShop = false; }
    if (fromShop || sessionStorage.getItem(ORDER_KEY) || localStorage.getItem(SHOP_KEY)) return SHOP;
    const given = window.location.hash.match(/^#code=([^&]*)(&started)?$/);
    if (given) {
      const code = cleanActivationCode(decodeURIComponent(given[1]));
      if (isActivationCode(code)) localStorage.setItem(KEY, code); else localStorage.removeItem(KEY);
      startedBefore = Boolean(given[2]);
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    const kept = localStorage.getItem(KEY) ?? '';
    return isActivationCode(kept) ? kept : null;
  } catch { return null; }
}

export function forgetActivationCode() { fromShop = false; try { localStorage.removeItem(KEY); localStorage.removeItem(SHOP_KEY); forgetShopLink(); } catch { /* Nothing was kept. */ } }
