import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MAX_QUANTITY, storeProduct, storeTotals, type StoreCatalog, type StoreLine, type StoreProductId } from '../../../shared/store';

export type Catalog = StoreCatalog & { demoPrices?: boolean };
const CART_KEY = 'onwan_store_cart';
const ORDERS_KEY = 'onwan_store_orders';

function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') ?? fallback; } catch { return fallback; }
}
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window: the cart lives in memory */ } }
function cleanLines(value: unknown): StoreLine[] {
  const seen = new Set<string>();
  return (Array.isArray(value) ? value : []).filter(line => {
    const good = storeProduct(line?.id) && Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= MAX_QUANTITY && !seen.has(line.id);
    if (good) seen.add(line.id);
    return good;
  });
}

// The key that opens an order's codes: kept by the browser that bought it.
export const orderKey = (id: string) => read<Record<string, string>>(ORDERS_KEY, {})[id] ?? '';
export const keepOrderKey = (id: string, key: string) => write(ORDERS_KEY, { ...read<Record<string, string>>(ORDERS_KEY, {}), [id]: key });

export class StoreError extends Error { constructor(message: string, readonly code?: string) { super(message); } }
export async function storeCall<T>(body?: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/store', body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  } catch { throw new StoreError('ما قدرنا نتصل. تأكد من الإنترنت وجرّب مرة ثانية.'); }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new StoreError(result?.error || 'حدث خطأ. جرّب مرة ثانية.', result?.code);
  return result as T;
}

export const amount = (value: number) => value.toLocaleString('en', { maximumFractionDigits: 2 });
export function Money({ value, className }: { value: number; className?: string }) {
  return <span className={className}><bdi>{amount(value)}</bdi> <small>ريال</small></span>;
}

type Shop = {
  catalog: Catalog | null; catalogError: string; reload: () => Promise<void>;
  lines: StoreLine[]; count: number; totals: ReturnType<typeof storeTotals>;
  setQuantity: (id: StoreProductId, quantity: number) => void; add: (id: StoreProductId, quantity?: number) => void; clear: () => void;
  cartOpen: boolean; setCartOpen: (open: boolean) => void;
};
const Context = createContext<Shop | null>(null);
export const useShop = () => useContext(Context)!;

export function ShopProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState('');
  const [lines, setLines] = useState<StoreLine[]>(() => cleanLines(read(CART_KEY, [])));
  const [cartOpen, setCartOpen] = useState(false);
  const reload = useCallback(async () => {
    setCatalogError('');
    try { setCatalog(await storeCall<Catalog>()); } catch (error) { setCatalogError((error as Error).message); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => write(CART_KEY, lines), [lines]);
  // Two tabs share one cart.
  useEffect(() => {
    const sync = (event: StorageEvent) => { if (event.key === CART_KEY) setLines(cleanLines(read(CART_KEY, []))); };
    window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync);
  }, []);
  const setQuantity = useCallback((id: StoreProductId, quantity: number) => setLines(old => {
    const next = Math.min(MAX_QUANTITY, quantity);
    if (next < 1) return old.filter(line => line.id !== id);
    return old.some(line => line.id === id) ? old.map(line => line.id === id ? { id, quantity: next } : line) : [...old, { id, quantity: next }];
  }), []);
  const add = useCallback((id: StoreProductId, quantity = 1) => setLines(old => {
    const had = old.find(line => line.id === id)?.quantity ?? 0; const next = Math.min(MAX_QUANTITY, had + quantity);
    return had ? old.map(line => line.id === id ? { id, quantity: next } : line) : [...old, { id, quantity: next }];
  }), []);
  const clear = useCallback(() => setLines([]), []);
  const value = useMemo(() => ({
    catalog, catalogError, reload, lines, count: lines.reduce((sum, line) => sum + line.quantity, 0), totals: catalog ? storeTotals(lines, catalog) : null,
    setQuantity, add, clear, cartOpen, setCartOpen,
  }), [catalog, catalogError, reload, lines, setQuantity, add, clear, cartOpen]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

// Words and pictures of each product. Its price and availability come from the server.
export const PRODUCT_COPY: Record<StoreProductId, { line: string; short: string; suits: string; long: string; badge: string; images: { src: string; alt: string; note?: string }[]; receives: string[]; use: string; delivery: string }> = {
  'nfc-card': {
    line: 'لمسة وحدة، ويعرف العالم كل شيء عنك.',
    short: 'بطاقة ملموسة تقرّبها من أي جوال وتنفتح صفحتك، ومعها بطاقة لمحفظة جوالك.',
    suits: 'تناسبك إذا تقابل العالم وجهًا لوجه: زيارات، معارض، محل.',
    long: 'قرّبها من الجوال، ويضغط اللي قدامك على الإشعار ويشوف كل شيء عنك. وإذا تغيّر رقمك تعدّل الصفحة، والبطاقة نفسها تبقى.',
    badge: 'تحتاج شحن',
    images: [{ src: 'nfc', alt: 'بطاقة عنوان السوداء فوق بطاقة بلون بيج' }, { src: 'tap', alt: 'بطاقة عنوان قريبة من جوال وصفحة صاحبها مفتوحة' }, { src: 'hero', alt: 'بطاقة عنوان بجانب جوال' }],
    receives: ['بطاقة NFC واحدة مرتبطة بصفحتك', 'صفحة باسمك لمدة سنة كاملة', 'رمز تفعيل يعمل مرة واحدة', 'بطاقة لمحفظة جوالك ورمز QR'],
    use: 'تعمل مع الجوالات التي تدعم NFC. وللجوالات الأخرى، يمسح اللي قدامك رمز QR من جوالك.',
    delivery: 'يوصلك رمز التفعيل بعد الدفع. فعّل صفحتك به أولًا، لأننا نربط البطاقة بصفحتك قبل ما نشحنها.',
  },
  'wallet-card': {
    line: 'في جوالك اليوم، والعالم يوصلون لك بمسحة.',
    short: 'بطاقة في محفظة جوالك فقط، يمسح العالم رمزها وتنفتح صفحتك.',
    suits: 'تناسبك إذا تبي تبدأ اليوم، بدون بطاقة ملموسة ولا شحن.',
    long: 'بطاقة رقمية تضيفها إلى Apple Wallet أو Google Wallet. تفتحها، ويمسح اللي قدامك الرمز بكاميرته، وتنفتح له صفحتك.',
    badge: 'بدون شحن',
    images: [
      { src: 'card-1', alt: 'بطاقة عنوان في محفظة الجوال، وبجانبها الصفحة التي تفتحها وشاشة تعديلها', note: 'بطاقة في محفظتك، وصفحة باسمك، وتعديل من جوالك.' },
      { src: 'card-2', alt: 'بطاقة المحفظة وعليها صورة صاحبها ورابطه ورمزه واسمه', note: 'صورتك واسمك ورابطك ورمزك في بطاقة وحدة.' },
      { src: 'card-3', alt: 'صفحة عنوان على الجوال: الصورة والنبذة وزر الواتساب', note: 'هذي الصفحة اللي تنفتح بعد المسح.' },
      { src: 'card-4', alt: 'شاشة تعديل الصفحة من الجوال، وفيها إضافة زر أو صورة أو نص وتغيير اللون', note: 'عدّلها بنفسك من جوالك، في أي وقت.' },
      { src: 'card-5', alt: 'بطاقة المحفظة بثلاثة ألوان: فاتح وبرتقالي غامق وأخضر', note: 'لون بطاقتك من لون صفحتك.' },
    ],
    receives: ['بطاقة لمحفظة جوالك', 'صفحة باسمك لمدة سنة كاملة', 'رمز تفعيل يعمل مرة واحدة', 'رمز QR تنزّله صورة وتطبعه'],
    use: 'العالم يمسحون الرمز بكاميرا الجوال، بدون أي تطبيق.',
    delivery: 'لا يوجد شحن. يوصلك رمز التفعيل بعد الدفع، وتضيف البطاقة لمحفظتك من صفحتك.',
  },
};

export function Shot({ name, alt, eager, sizes = '(min-width: 900px) 600px, 92vw' }: { name: string; alt: string; eager?: boolean; sizes?: string }) {
  return <img src={`/store/${name}-1400.webp`} srcSet={`/store/${name}-700.webp 700w, /store/${name}-1400.webp 1400w`} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />;
}
