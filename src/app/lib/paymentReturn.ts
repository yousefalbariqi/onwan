// What to tell a buyer who came back from Geidea, while the server has no final word yet.
// A refused or cancelled attempt can stay «in progress» at Geidea for good, and Geidea's own
// answer comes back in the address (responseCode, 000 = done). It is only used for the words on
// the screen: an order becomes paid on the server's check alone.
const SETTLE_CHECKS = 4;   // about four seconds: time for a late «paid» to win over the address
const UNSURE_CHECKS = 15;  // about fifteen seconds without any answer
export type PaymentVerdict = 'wait' | 'failed' | 'unsure';
export function paymentVerdict(responseCode: string | null, checks: number): PaymentVerdict {
  if (responseCode && responseCode !== '000' && checks >= SETTLE_CHECKS) return 'failed';
  return checks >= UNSURE_CHECKS ? 'unsure' : 'wait';
}
