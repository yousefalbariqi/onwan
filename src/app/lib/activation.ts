import { cleanActivationCode, isActivationCode } from '../../../shared/activationCode';
import { ROOT_DOMAIN, isCodeHost } from './site';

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

export function takeActivationCode(): string | null {
  try {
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

export function forgetActivationCode() { try { localStorage.removeItem(KEY); } catch { /* Nothing was kept. */ } }
