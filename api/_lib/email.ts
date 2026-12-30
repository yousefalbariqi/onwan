import { getEnv } from './runtime.js';
import crypto from 'node:crypto';
import { Resend } from 'resend';

function getResend(): Resend {
  return new Resend(getEnv('RESEND_API_KEY'));
}

function getFromEmail(): string {
  return getEnv('EMAIL_FROM') || 'عنوان <onboarding@resend.dev>';
}

export function generateOtp(): string {
  // 4 digits (owner decision, 19 Oct 2026); OTP_MAX_ATTEMPTS in otp.ts keeps guessing out of reach.
  return crypto.randomInt(1000, 10000).toString();
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function sendOtpEmail(to: string, code: string, intro = 'رمز التحقق الخاص بك:'): Promise<void> {
  const resend = getResend();
  const from = getFromEmail();

  const { error } = await resend.emails.send({
    from,
    to: [to],
    subject: 'رمز التحقق - عنوان',
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 400px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #059669;">عنوان</h2>
        <p>${escapeHtml(intro)}</p>
        <div style="background: #f0fdf4; border: 2px solid #059669; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #059669;">${code}</span>
        </div>
        <p style="color: #6b7280; font-size: 14px;">صالح لمدة 10 دقائق. لا تشاركه مع أحد.</p>
      </div>
    `,
  });

  if (error) {
    void import('./alerts.js').then(m => m.alertOwner('email.otp', 'أكواد التحقق ما توصل للعملاء (خدمة البريد)', error.message));
    throw new Error(`Failed to send email: ${error.message}`);
  }
}

// A plain notice to a beneficiary (e.g. MOD-04: why content was rejected).
// Best-effort, like the admin copy below.
export async function sendNoticeEmail(to: string, subject: string, lines: string[], idempotencyKey?: string): Promise<boolean> {
  try {
    const { error } = await getResend().emails.send({
      from: getFromEmail(),
      to: [to],
      subject,
      html: `<div dir="rtl" style="font-family: Arial, sans-serif;">${lines
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('')}</div>`,
    }, idempotencyKey ? { idempotencyKey } : undefined);

    if (error) {
      console.error('Failed to send notice email:', error.message);
    }

    return !error;
  } catch (error) {
    console.error('Failed to send notice email:', error);
    return false;
  }
}

// The shop's receipt: what was bought, and the one button that opens the buyer's page.
export async function sendStoreOrderEmail(to: string, order: { number: string; name: string; items: { name: string; quantity: number }[]; total: string; designUrl: string; orderUrl: string; shipping: boolean }, idempotencyKey: string): Promise<boolean> {
  try {
    const { error } = await getResend().emails.send({
      from: getFromEmail(), to: [to], subject: `شكرًا لك، طلبك ${order.number} وصلنا`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111111;line-height:1.8;">
        <h2 style="margin:0 0 12px;">شكرًا ${escapeHtml(order.name)}، وصلنا طلبك</h2>
        <p style="margin:0;">باقي تصمّم صفحتك. أسئلة بسيطة، وتنطلق.</p>
        <p style="margin:20px 0;"><a href="${escapeHtml(order.designUrl)}" style="display:inline-block;padding:14px 28px;border-radius:12px;background:#111111;color:#ffffff;text-decoration:none;font-weight:bold;">كمّل صفحتك</a></p>
        <p style="margin:0 0 20px;color:#5A554E;">تقدر توقف وترجع من نفس الزر، ومن أي جهاز. الرابط خاص فيك، فلا ترسله لأحد.</p>
        ${order.shipping ? '<p><b>بطاقتك تنتظر صفحتك.</b> بعد ما تنشرها نربط البطاقة بها ونشحنها لك.</p>' : ''}
        <div style="padding:14px 18px;border-radius:12px;background:#F8F8F6;border:1px solid #C9C0B4;">
          <p style="margin:0;">رقم الطلب: <b dir="ltr">${escapeHtml(order.number)}</b></p>
          ${order.items.map(item => `<p style="margin:0;">${escapeHtml(item.name)}${item.quantity > 1 ? ` × ${item.quantity}` : ''}</p>`).join('')}
          <p style="margin:0;">المدفوع: <b>${escapeHtml(order.total)} ريال</b></p>
        </div>
        <p><a href="${escapeHtml(order.orderUrl)}" style="color:#C2410C;">تفاصيل الطلب</a></p>
      </div>`,
    }, { idempotencyKey });
    if (error) console.error('Failed to send store order email:', error.message);
    return !error;
  } catch (error) { console.error('Failed to send store order email:', error); return false; }
}

// Copy of reports/requests to the administration mailbox (PUB-03, REQ-01).
// The record is already saved in the database, so a missing mailbox or a
// failed send must not fail the visitor's request.
export async function sendAdminEmail(subject: string, lines: string[], links: { label: string; url: string }[] = []): Promise<void> {
  const to = getEnv('ADMIN_EMAIL');

  if (!to) {
    console.warn('ADMIN_EMAIL is not configured; admin notification skipped.');
    return;
  }

  try {
    const { error } = await getResend().emails.send({
      from: getFromEmail(),
      to: [to],
      subject,
      html: `<div dir="rtl" style="font-family: Arial, sans-serif;">${lines
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('')}${links
        .map(({ label, url }) => `<p><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#111111;color:#ffffff;font-weight:bold;text-decoration:none;">${escapeHtml(label)}</a></p>`)
        .join('')}</div>`,
    });

    if (error) {
      console.error('Failed to send admin email:', error.message);
    }
  } catch (error) {
    console.error('Failed to send admin email:', error);
  }
}
