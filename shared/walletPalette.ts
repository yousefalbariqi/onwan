export type WalletRgb = [number, number, number];
const css = (rgb: WalletRgb) => `rgb(${rgb.join(', ')})`;
export function walletPalette(accent: WalletRgb, bold = false) {
  if (bold) {
    // Full brand colour with a clearly visible lighter card pattern.
    // Pick white or near-black text, whichever has the higher contrast.
    const [r, g, b] = accent.map(c => c / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    const lum = .2126 * r + .7152 * g + .0722 * b;
    const dark = 1.05 / (lum + .05) > (lum + .05) / .0625;
    const toward = (target: number, amount: number) => accent.map(c => Math.round(c * (1 - amount) + target * amount)) as WalletRgb;
    const pattern = dark ? toward(255, .55) : toward(0, .35);
    return { body: accent, strip: pattern, backgroundColor: css(accent), stripColor: css(pattern), foregroundColor: dark ? 'rgb(255, 255, 255)' : 'rgb(28, 30, 29)', labelColor: dark ? 'rgb(255, 255, 255)' : 'rgb(69, 77, 71)' };
  }
  const mix = (amount: number) => accent.map(channel => Math.round(channel * amount + 255 * (1 - amount))) as WalletRgb;
  const body = mix(.10);
  const strip = mix(.24);
  return { body, strip, backgroundColor: css(body), stripColor: css(strip), foregroundColor: 'rgb(28, 30, 29)', labelColor: 'rgb(69, 77, 71)' };
}
export function walletPaletteFromHex(hex: string) {
  return walletPalette([1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16)) as WalletRgb);
}
