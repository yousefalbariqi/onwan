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

// The shop's receipt: what was bought and the activation codes that came with it.
export async function sendStoreOrderEmail(to: string, order: { number: string; name: string; items: { name: string; quantity: number }[]; total: string; codes: string[]; activationUrl: string; orderUrl: string; shipping: boolean }, idempotencyKey: string): Promise<boolean> {
  const code = (value: string) => `<div dir="ltr" style="margin:8px 0;padding:14px;border-radius:12px;background:#F8F8F6;border:1px solid #C9C0B4;text-align:center;font-size:24px;font-weight:bold;letter-spacing:4px;">${escapeHtml(value)}</div>`;
  try {
    const { error } = await getResend().emails.send({
      from: getFromEmail(), to: [to], subject: `طلبك ${order.number} من متجر عنوان`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111111;line-height:1.8;">
        <h2 style="margin:0 0 12px;">شكرًا ${escapeHtml(order.name)}، وصلنا طلبك</h2>
        <p style="margin:0;">رقم الطلب: <b dir="ltr">${escapeHtml(order.number)}</b></p>
        ${order.items.map(item => `<p style="margin:0;">${escapeHtml(item.name)} × ${item.quantity}</p>`).join('')}
        <p style="margin:0 0 20px;">المدفوع: <b>${escapeHtml(order.total)} ريال</b></p>
        <h3 style="margin:0;">${order.codes.length > 1 ? 'رموز التفعيل، رمز لكل بطاقة' : 'رمز التفعيل'}</h3>
        ${order.codes.map(code).join('')}
        <p>كل رمز يفعّل صفحة عنوان لمدة سنة، ويعمل مرة واحدة. لا تشاركه إلا مع صاحب البطاقة.</p>
        <p><a href="${escapeHtml(order.activationUrl)}" style="display:inline-block;padding:14px 28px;border-radius:12px;background:#111111;color:#ffffff;text-decoration:none;font-weight:bold;">فعّل صفحتك</a></p>
        ${order.shipping ? '<p><b>بطاقتك تنتظر تفعيل صفحتك.</b> فعّلها بالرمز، وبعدها نربط البطاقة بها ونشحنها لك.</p>' : ''}
        <p><a href="${escapeHtml(order.orderUrl)}" style="color:#C2410C;">متابعة الطلب</a></p>
      </div>`,
    }, { idempotencyKey });
    if (error) console.error('Failed to send store order email:', error.message);
    return !error;
  } catch (error) { console.error('Failed to send store order email:', error); return false; }
}

// Copy of reports/requests to the administration mailbox (PUB-03, REQ-01).
// The record is already saved in the database, so a missing mailbox or a
// failed send must not fail the visitor's request.
export async function sendAdminEmail(subject: string, lines: string[]): Promise<void> {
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
        .join('')}</div>`,
    });

    if (error) {
      console.error('Failed to send admin email:', error.message);
    }
  } catch (error) {
    console.error('Failed to send admin email:', error);
  }
}
