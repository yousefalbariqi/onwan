// A discount code that makes the annual subscription free (owner request,
// 1 Dec 2026: «PARTNER», given to partners for a short time). Only codes that
// bring the total to zero are accepted here: there is nothing to charge, so
// the gateway is skipped and the page is published at once, like a paid one.
// The codes themselves are rows in discount_codes (PAY-03).
// 28 Dec 2026: codes bought in the Salla shop (phase52) are spent here too, so a
// page is activated in one place whichever code it came with.
// 30 Dec 2026: a buyer from store.onwan.link has no code to type. `shop: true` spends the
// paid order held by the account's own proved email.
import { shopYearUsed, waitingShopOrder } from './shopOrders.js';
import { isShopCode, notifyCodeAccepted, spendActivationCode, spentByUser } from './activationCodes.js';
import { pool } from './db.js';
import { HttpError } from './http.js';
import { activateSubscription, getAccountSummary, getPlans, normalizeDiscountCode } from './account.js';
import { getPageDataByUserId, savePageData } from './page.js';
import { purgePublicPage } from './publicCache.js';
import { subscriptionCheckoutPolicy } from '../../shared/subscriptionCheckout.js';
import { cleanActivationCode, formatActivationCode } from '../../shared/activationCode.js';
import type { PoolClient } from 'pg';
import type { SessionUser } from './session.js';

async function freeCode(client: PoolClient | typeof pool, rawCode: unknown, userId: string, lock = false) {
  const code = normalizeDiscountCode(rawCode);
  if (!code) throw new HttpError(400, 'اكتب الكود.');
  const row = (await client.query(
    `select kind, value::float, expires_at, max_uses, used_count, is_active from discount_codes where code = $1${lock ? ' for update' : ''}`,
    [code],
  )).rows[0];
  if (!row || !row.is_active) throw new HttpError(400, 'الكود غير صحيح.');
  if (row.expires_at && new Date(row.expires_at) <= new Date()) throw new HttpError(400, 'انتهت صلاحية هذا الكود.');
  if (row.max_uses !== null && row.used_count >= row.max_uses) throw new HttpError(400, 'انتهى عدد مرات استخدام هذا الكود.');
  const listPrice = subscriptionCheckoutPolicy(await getPlans(userId)).total;
  if (listPrice === null) throw new HttpError(409, 'لم يُحدد سعر الاشتراك بعد.');
  const discount = row.kind === 'percent' ? (listPrice * row.value) / 100 : row.value;
  if (discount < listPrice) throw new HttpError(400, 'هذا الكود لا يُستخدم هنا.');
  return { code, listPrice };
}

// The checks a payment would make, so a free code never publishes a page the
// gateway would have refused.
async function eligible(client: PoolClient | typeof pool, userId: string, { lock = false, bought = false } = {}) {
  const check = (await client.query(`select u.account_kind, u.email_verified_at, u.status,
      exists(select 1 from subscriptions where user_id = u.id and starts_at is not null) as subscribed,
      exists(select 1 from geidea_orders where user_id = u.id and status in ('paid','publication_failed')) as paid,
      exists(select 1 from partner_referrals where user_id = u.id) as referred,
      (select username from customer_names where user_id = u.id) as name
    from users u where u.id = $1${lock ? ' for update of u' : ''}`, [userId])).rows[0];
  if (!check || check.status !== 'active' || !check.email_verified_at || check.account_kind === 'nonprofit') throw new HttpError(403, 'أكمل حسابك وتأكيد بريدك أولًا.');
  // For the first subscription only.
  if (check.subscribed || check.paid) throw new HttpError(409, 'الكود للاشتراك الأول فقط.');
  // A partner's customer already has the partner's own price. A code they
  // bought is honoured all the same.
  if (check.referred && !bought) throw new HttpError(409, 'سعر رابط الشريك خاص ولا يجمع مع كود.');
  return check;
}

export async function checkFreeCode(params: any, user: SessionUser) {
  const bought = await isShopCode(params.code, `user:${user.id}`);
  await eligible(pool, user.id, { bought });
  if (bought) {
    return { code: formatActivationCode(cleanActivationCode(params.code)), listPrice: subscriptionCheckoutPolicy(await getPlans(user.id)).total, total: 0 };
  }
  const { code, listPrice } = await freeCode(pool, params.code, user.id);
  return { code, listPrice, total: 0 };
}

export async function redeemFreeCode(params: any, user: SessionUser) {
  const shop = params.shop === true;
  if (shop ? await shopYearUsed(user.id) : await spentByUser(params.code, user.id)) return { state: 'published', username: (await getPageDataByUserId(user.id))?.username, account: await getAccountSummary(user.id) };
  const order = shop ? await waitingShopOrder(user.email) : null;
  if (shop && !order) throw new HttpError(409, 'ما لقينا بطاقة مدفوعة على بريد حسابك.', 'order_none');
  const paidCode = order?.code ?? params.code;
  const bought = shop || await isShopCode(paidCode, `user:${user.id}`);
  const client = await pool.connect(); let username: string | undefined;
  let spent: Awaited<ReturnType<typeof spendActivationCode>> | undefined;
  try {
    await client.query('begin');
    const check = await eligible(client, user.id, { lock: true, bought });
    if (bought) spent = await spendActivationCode(client, paidCode, user.id);
    const code = spent ? `${shop ? 'STORE' : 'SALLA'}-${spent.code}` : (await freeCode(client, params.code, user.id, true)).code;
    const page = (await client.query('select status,draft_json from pages where user_id=$1 for update', [user.id])).rows[0];
    const data = page?.draft_json ?? await getPageDataByUserId(user.id, client);
    if (!page || page.status === 'suspended' || !check.name || !data?.name?.trim() || data.editorForm) throw new HttpError(409, 'أكمل صفحتك واختر رابطها واحفظها أولًا.');
    const reference = `CODE:${code}`;
    await activateSubscription(user.id, 'annual', reference, client);
    await savePageData(user.id, data, { client });
    await client.query("update pages set status='published',draft_json=null,draft_saved_at=null,draft_base_revision=null where user_id=$1", [user.id]);
    // A zero line in the ledger, so the administration sees how it was paid.
    await client.query(`insert into payments(user_id,kind,amount,reference,label,recorded_by) values($1,'subscription',0,$2,$3,'code')`,
      [user.id, reference, shop ? `اشتراك سنوي مدفوع في متجر عنوان — رمز ${code.slice(6)}` : bought ? `اشتراك سنوي مدفوع في سلة — رمز ${code.slice(6)}` : `اشتراك سنوي مجاني — كود ${code}`]);
    if (!bought) await client.query('update discount_codes set used_count = used_count + 1 where code = $1', [code]);
    username = (await getPageDataByUserId(user.id, client))?.username;
    await client.query('commit');
  } catch (error) { await client.query('rollback'); throw error; } finally { client.release(); }
  // Entered at the checkout by an existing account: it never passed the email step, which notifies.
  if (spent && !spent.wasBound) await notifyCodeAccepted(spent.code, user.email ?? user.phone);
  if (username) await purgePublicPage(username).catch(() => undefined);
  return { state: 'published', username, account: await getAccountSummary(user.id) };
}
