// One link-recognition brain for the signup chat and the editor (owner, 17 Dec 2026):
// a known kind of link gets a ready button name and a built-in icon (lib/linkIcons ids).
// Social platforms are recognised elsewhere (their own name and logo); this covers websites.
const GUESSES: [RegExp, string, string][] = [
  [/salla\.|zid\.|shopify|\/store|store\.|shop\.|\/shop|matjar/, 'متجري', 'store'],
  [/calendly|cal\.com|booking|reserve|\/book/, 'احجز موعد', 'booking'],
  [/maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps|maps\.google|maps\.apple/, 'موقعنا', 'location'],
  [/menu/, 'قائمة الطعام', 'menu'],
  [/behance|dribbble|portfolio/, 'أعمالي', 'camera'],
  [/docs\.google\.com\/forms|forms\.gle|typeform|\/forms?\//, 'النموذج', 'file'],
  [/drive\.google|dropbox|onedrive/, 'الملفات', 'download'],
  [/jobs|careers|\/career/, 'الوظائف', 'jobs'],
  [/donat|ehsan|tabarru|\/give/, 'تبرّع', 'donate'],
];

export function guessLink(url: string): { title: string; icon: string } | null {
  const value = url.toLowerCase();
  const hit = GUESSES.find(([pattern]) => pattern.test(value));
  return hit ? { title: hit[1], icon: hit[2] } : null;
}
