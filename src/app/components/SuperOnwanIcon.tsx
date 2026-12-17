// «سوبر عنوان» (owner, 13 Dec 2026): a superhero chest shield with the Arabic
// «ع» of عنوان in the middle, in place of the heart. Kept simple and bold so
// the letter reads at small sizes (owner: «ما هو بواضح»).
export function SuperOnwanIcon({ size = 16 }: { size?: number }) {
  return <svg className="super-onwan-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5.5 2.5h13l5 6.5L12 22.5.5 9z" fill="#25d366" stroke="#075e54" strokeWidth="1.2" strokeLinejoin="round" />
    <text x="12" y="11" textAnchor="middle" fontSize="12" dominantBaseline="middle" fontWeight="900" fill="#fff" stroke="#075e54" strokeWidth=".5" fontFamily="Cairo, Tajawal, sans-serif">ع</text>
  </svg>;
}
