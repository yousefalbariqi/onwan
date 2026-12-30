// Onwan's own shop (store.onwan.link): what is sold, and the rules both sides check.
// Prices are never here: they come from the database (phase54).
export const STORE_PRODUCTS = [
  { id: 'nfc-card', name: 'بطاقة عنوان NFC', physical: true },
  { id: 'wallet-card', name: 'بطاقة عنوان الرقمية', physical: false },
] as const;
export type StoreProductId = (typeof STORE_PRODUCTS)[number]['id'];
// One of each card in an order (owner, 30 Dec 2026).
export const MAX_QUANTITY = 1;

export type StoreLine = { id: StoreProductId; quantity: number };
export type StoreCatalog = {
  open: boolean;
  shippingPrice: number | null;
  renewalPrice: number | null;
  products: { id: StoreProductId; name: string; physical: boolean; price: number | null; listPrice: number | null; available: boolean }[];
};

export const storeProduct = (id: unknown) => STORE_PRODUCTS.find(product => product.id === id);
export const needsShipping = (lines: StoreLine[]) => lines.some(line => storeProduct(line.id)?.physical);
const round = (value: number) => Math.round(value * 100) / 100;

// null: something in the cart cannot be bought now, or its price is not set.
export function storeTotals(lines: StoreLine[], catalog: StoreCatalog) {
  let subtotal = 0;
  for (const line of lines) {
    const product = catalog.products.find(item => item.id === line.id);
    if (!product?.available || product.price === null) return null;
    subtotal += product.price * line.quantity;
  }
  const physical = needsShipping(lines);
  if (!lines.length || (physical && catalog.shippingPrice === null)) return null;
  const shipping = physical ? catalog.shippingPrice! : 0;
  return { subtotal: round(subtotal), shipping: round(shipping), total: round(subtotal + shipping) };
}

const latinDigits = (value: string) => value
  .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
  .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0));

// 05xxxxxxxx, 5xxxxxxxx, +9665xxxxxxxx or 009665… → 9665xxxxxxxx; null when it is not a Saudi mobile.
export function saudiMobile(value: unknown) {
  const digits = latinDigits(String(value ?? '')).replace(/\D/g, '').replace(/^00/, '').replace(/^966/, '').replace(/^0/, '');
  return /^5\d{8}$/.test(digits) ? `966${digits}` : null;
}

// After-sale follow-up (owner, 30 Dec 2026). A buyer's follow-up is an ordinary request in the
// admin's «الطلبات»; it is known by how its text starts, so it needs no new table or type.
export const FOLLOW_UP = 'شراء من المتجر';
export const isFollowUp = (message: unknown) => String(message ?? '').startsWith(FOLLOW_UP);
export type FollowStage = 'setup' | 'delivered' | 'later';
// WhatsApp opens with the text ready; a person reads it and presses send.
export function followUpText(stage: FollowStage, name?: string | null) {
  const hello = `هلا ${String(name ?? '').trim().split(/\s+/)[0] || 'والله'}، معك فريق عنوان 👋`;
  if (stage === 'setup') return `${hello}\nوصلنا طلبك، شكرًا لك. تبي نساعدك تجهّز صفحتك؟`;
  if (stage === 'delivered') return `${hello}\nصفحتك انتشرت ✓ ضفت البطاقة لمحفظة جوالك؟ وتبي نعدّل لك شي في الصفحة؟`;
  return `${hello}\nكيف تجربتك مع بطاقتك إلى الآن؟ يهمنا رأيك.`;
}
export function whatsappLink(phone: unknown, text?: string) {
  const digits = saudiMobile(phone) ?? String(phone ?? '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}` : null;
}

export type StoreCustomer = { name: string; phone: string; email: string; city: string; district: string; address: string; note: string };
export type StoreErrors = Partial<Record<keyof StoreCustomer, string>>;
export function checkCustomer(customer: StoreCustomer, shipping: boolean): StoreErrors {
  const errors: StoreErrors = {};
  if (customer.name.trim().length < 3) errors.name = 'اكتب اسمك الكامل.';
  if (!saudiMobile(customer.phone)) errors.phone = 'اكتب رقم جوال سعودي، مثل 05xxxxxxxx.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email.trim())) errors.email = 'اكتب بريدًا صحيحًا؛ نرسل عليه رابط صفحتك.';
  if (shipping) {
    if (customer.city.trim().length < 2) errors.city = 'اكتب المدينة.';
    if (customer.district.trim().length < 2) errors.district = 'اكتب الحي.';
    if (customer.address.trim().length < 5) errors.address = 'اكتب الشارع ورقم المبنى، أو العنوان الوطني المختصر.';
  }
  return errors;
}
