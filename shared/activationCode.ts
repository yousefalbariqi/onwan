// Activation codes from the Salla shop: 12 characters, shown as XXXX-XXXX-XXXX.
// No 0/O, 1/I/L or U, so a code read from a phone or paper is not mistyped.
export const ACTIVATION_ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export const ACTIVATION_LENGTH = 12;

// Whatever was typed or pasted: Arabic digits, spaces, dashes and small letters are fine.
export function cleanActivationCode(value: unknown) {
  return String(value ?? '')
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
    .toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function isActivationCode(clean: string) {
  return clean.length === ACTIVATION_LENGTH && [...clean].every(char => ACTIVATION_ALPHABET.includes(char));
}

export function formatActivationCode(clean: string) {
  return clean.slice(0, ACTIVATION_LENGTH).replace(/(.{4})(?=.)/g, '$1-');
}
