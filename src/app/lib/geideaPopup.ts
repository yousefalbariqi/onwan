// Geidea's own payment form inside our page. The browser only gets a session id; the server re-checks the order.
// One download per script, shared by the early preload and the payment start.
const scripts = new Map<string, Promise<void>>();
function loadScript(src: string) {
  if ((window as any).GeideaCheckout) return Promise.resolve();
  if (!scripts.has(src)) scripts.set(src, new Promise<void>((resolve, reject) => {
    const tag = document.createElement('script'); tag.src = src; tag.async = true;
    tag.onload = () => resolve(); tag.onerror = () => { scripts.delete(src); reject(new Error('تعذر تحميل صفحة الدفع.')); };
    document.head.appendChild(tag);
  }));
  return scripts.get(src)!;
}
export async function openGeidea(src: string, sessionId: string, done: (geideaOrderId?: string) => void, fail: (message: string) => void, container?: string) {
  const url = new URL(src); if (url.protocol !== 'https:' || !url.hostname.endsWith('geidea.net')) throw new Error('تعذر فتح رابط دفع آمن.');
  await loadScript(url.href);
  const checkout = new (window as any).GeideaCheckout((data: any) => done(data?.orderId), (data: any) => { if (data?.orderId) done(data.orderId); else fail(data?.detailedResponseMessage || data?.detailResponseMessage || 'لم تكتمل عملية الدفع. لم يُخصم أي مبلغ.'); }, () => fail('أُلغيت عملية الدفع.'));
  // Drop-in: Geidea's form (Apple Pay + card) renders inside our own sheet, no separate page.
  if (container) checkout.startPayment(sessionId, null, container); else checkout.startPayment(sessionId);
}
