// What a paid order from store.onwan.link gives its buyer: one page for a year, held by the
// email they proved before paying (owner, 30 Dec 2026). The buyer never sees a code; inside,
// the order still has one row in activation_codes, so a page is activated in one place.
import crypto from 'node:crypto';
import type { PoolClient } from 'pg';
import { pool } from './db.js';
import { HttpError } from './http.js';

type Queryable = Pick<PoolClient, 'query'>;
export type ShopOrder = { id: string; key: string; code: string; name: string };

// Sign-up must keep working where the shop's tables were never made.
const noShop = (error: unknown) => ['42P01', '42703'].includes((error as { code?: string } | null)?.code ?? '');

// The paid order this email has not made a page with yet. Call it only after the mailbox is proved.
export async function waitingShopOrder(email: string | null | undefined, db: Queryable = pool): Promise<ShopOrder | null> {
  if (!email) return null;
  try {
    return (await db.query(`select o.id, o.access_key as key, a.code, o.customer_name as name
      from activation_codes a join store_orders o on o.id = a.store_order_id
      where a.email = $1 and a.used_at is null and a.revoked_at is null and o.fulfilled_at is not null
      order by o.paid_at limit 1`, [email])).rows[0] ?? null;
  } catch (error) { if (noShop(error)) return null; throw error; }
}

// For screens everyone uses (sign-up, the subscription page): a fault in the shop's lookup is
// logged and read as «no order», so it can never stop someone who has nothing to do with the shop.
export const shopOrderIfAny = (email: string | null | undefined) => waitingShopOrder(email)
  .catch(error => { console.error('[shop] lookup skipped', (error as { code?: string } | null)?.code ?? 'internal'); return null; });

// An account that already had its year: the shop sells a first one only, so it must not be charged.
export async function hadSubscription(email: string) {
  return Boolean((await pool.query(`select 1 from users u where u.email = $1 and (u.account_kind = 'nonprofit'
    or exists(select 1 from subscriptions where user_id = u.id and starts_at is not null)
    or exists(select 1 from geidea_orders where user_id = u.id and status in ('paid','publication_failed')))`, [email])).rowCount);
}

// A shop buyer's account has no phone of its own; the number is on the order. For the admin's
// screens only, and never a reason for them to fail.
export async function shopPhones(userIds: (string | null)[]): Promise<Record<string, string>> {
  const ids = userIds.filter(Boolean);
  if (!ids.length) return {};
  try {
    const rows = (await pool.query(`select distinct on (a.user_id) a.user_id as id, o.phone from activation_codes a join store_orders o on o.id = a.store_order_id
      where a.user_id = any($1::uuid[]) and a.used_at is not null order by a.user_id, o.paid_at desc`, [ids])).rows;
    return Object.fromEntries(rows.map(row => [row.id, row.phone]));
  } catch (error) { console.error('[shop] phones skipped', (error as { code?: string } | null)?.code ?? 'internal'); return {}; }
}
export async function shopUsersByPhone(typed: string): Promise<string[]> {
  const digits = typed.replace(/[\s+-]/g, '').replace(/^(00966|966|0)/, '');
  if (!/^\d{4,}$/.test(digits)) return [];
  try { return (await pool.query('select a.user_id as id from activation_codes a join store_orders o on o.id = a.store_order_id where a.user_id is not null and o.phone like $1 limit 50', [`%${digits}%`])).rows.map(row => row.id); }
  catch (error) { console.error('[shop] phone search skipped', (error as { code?: string } | null)?.code ?? 'internal'); return []; }
}

export async function shopYearUsed(userId: string) {
  try { return Boolean((await pool.query('select 1 from activation_codes where user_id = $1 and used_at is not null and store_order_id is not null limit 1', [userId])).rowCount); }
  catch (error) { if (noShop(error)) return false; throw error; }
}

export function sameKey(given: unknown, expected: string) {
  const a = Buffer.from(String(given ?? '')); const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// «صمّم صفحتك»: the order's own link, held by the buyer's browser and their mailbox.
export async function openShopOrder(rawId: unknown, key: unknown) {
  const id = String(rawId ?? '').toLowerCase();
  const missing = () => new HttpError(404, 'ما لقينا هذا الطلب.', 'order_missing');
  if (!/^[0-9a-f-]{36}$/.test(id)) throw missing();
  const row = (await pool.query(`select o.access_key, o.customer_name as name, o.paid_at, o.fulfilled_at, a.email, a.used_at, a.revoked_at
    from store_orders o left join activation_codes a on a.store_order_id = o.id where o.id = $1 order by a.revoked_at nulls first limit 1`, [id])
    .catch(error => { if (noShop(error)) throw missing(); throw error; })).rows[0];
  if (!row || !sameKey(key, row.access_key)) throw missing();
  if (!row.paid_at) throw new HttpError(409, 'دفع هذا الطلب ما اكتمل.', 'order_unpaid');
  if (!row.fulfilled_at) throw new HttpError(409, 'وصلت دفعتك، ونجهّز طلبك. جرّب بعد دقيقة.', 'order_preparing');
  if (row.revoked_at || !row.email) throw new HttpError(409, 'هذا الطلب موقوف. راسلنا ونساعدك.', 'order_stopped');
  return { email: row.email as string, name: row.name as string, used: Boolean(row.used_at) };
}
