import { HttpError } from './http.js';

// Kept as a tombstone for old clients and internal imports. Publishing before
// payment is retired; this path must not read or mutate any account data.
export async function publishWithManualPayment(_params: unknown, _user: { id: string }): Promise<never> {
  throw new HttpError(410, 'النشر قبل السداد لم يعد متاحًا. اختر التجربة المجانية أو أكمل الدفع من صفحتك.', 'manual_publication_retired');
}
