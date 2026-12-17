import { pool } from './db.js';
import { sendAdminEmail } from './email.js';

// Owner, 12 Dec 2026: an important failure emails ADMIN_EMAIL, at most once an
// hour per kind (needs database/phase48-ops-alerts.sql). Never throws: an alert
// must not break the work that raised it.
export async function alertOwner(kind: string, title: string, detail: unknown) {
  try {
    const due = await pool.query(`insert into ops_alerts (kind, last_sent_at, count) values ($1, now(), 1)
      on conflict (kind) do update set count = ops_alerts.count + 1,
        last_sent_at = case when ops_alerts.last_sent_at < now() - interval '1 hour' then now() else ops_alerts.last_sent_at end
      returning last_sent_at = now() as send, count`, [kind]);
    if (!due.rows[0]?.send) return;
    const text = detail instanceof Error ? detail.message : String(detail ?? '');
    await sendAdminEmail(`⚠️ عنوان: ${title}`, [
      title,
      `التفاصيل: ${text.slice(0, 500) || '—'}`,
      `تكرر ${due.rows[0].count} مرة منذ آخر تنبيه من هذا النوع.`,
      'لن يصلك تنبيه آخر من هذا النوع خلال ساعة.',
    ]);
    await pool.query('update ops_alerts set count = 0 where kind = $1', [kind]);
  } catch (error) {
    console.error('[alert] failed', kind, error);
  }
}
