import crypto from 'node:crypto';
import type { PoolClient } from 'pg';
import { pool } from './db.js';
import { HttpError } from './http.js';
import { getEnv } from './runtime.js';
import { audit, requireText, type Handler } from './admin.js';
import { ACTIVATION_ALPHABET, ACTIVATION_LENGTH, cleanActivationCode, formatActivationCode, isActivationCode } from '../../shared/activationCode.js';

// Activation codes from the Salla shop (needs database/phase52-activation-codes.sql).
type Queryable = Pick<PoolClient, 'query'>;
type CodeRow = { id: string; hint: string; used_at: string | null; revoked_at: string | null };

const hashCode = (clean: string) => crypto.createHash('sha256').update(clean).digest('hex');
const newCode = () => Array.from({ length: ACTIVATION_LENGTH }, () => ACTIVATION_ALPHABET[crypto.randomInt(ACTIVATION_ALPHABET.length)]).join('');

// Guessing is already hopeless (30^12 codes); this keeps one address from trying
// in bulk. Phones on one network can share an address, so it is not too tight.
const MAX_ATTEMPTS = 10;
const WINDOW_MINUTES = 15;

// The address is kept only as a keyed hash, never as it is.
export function visitorKey(req: any) {
  const ip = String(req?.headers?.['cf-connecting-ip'] ?? 'local');
  return `ip:${crypto.createHmac('sha256', getEnv('SESSION_SECRET') ?? '').update(ip).digest('hex').slice(0, 40)}`;
}

// Each try is counted before the code is looked up, so many at once cannot slip
// past the limit. A right code removes its own mark.
async function limited<T>(who: string, attempt: () => Promise<T>) {
  const { rows: [mark] } = await pool.query("insert into login_failures (scope, identifier) values ('activation', $1) returning id", [who]);
  const forget = () => pool.query('delete from login_failures where id = $1', [mark.id]);
  const { rows: [recent] } = await pool.query(
    `select count(*)::int as tries, ceil(extract(epoch from (min(failed_at) + make_interval(mins => $2) - now())) / 60)::int as wait
     from login_failures where scope = 'activation' and identifier = $1 and failed_at > now() - make_interval(mins => $2)`, [who, WINDOW_MINUTES]);
  if (recent.tries > MAX_ATTEMPTS) {
    await forget();
    throw new HttpError(429, `محاولات كثيرة. جرّب بعد ${Math.max(1, recent.wait)} دقيقة، أو تواصل معنا.`, 'activation_locked');
  }
  const result = await attempt();
  await forget();
  return result;
}

function usable(row: CodeRow | undefined) {
  if (!row || row.revoked_at) throw new HttpError(400, 'الرمز غير صحيح. تأكد منه وجرّب مرة ثانية.', 'activation_invalid');
  if (row.used_at) throw new HttpError(409, 'هذا الرمز مستخدم من قبل. إذا فعّلت صفحتك به، سجّل دخولك.', 'activation_used');
  return row;
}

async function find(raw: unknown, db: Queryable, lock = false): Promise<CodeRow | undefined> {
  const clean = cleanActivationCode(raw);
  if (!isActivationCode(clean)) return undefined;
  return (await db.query(`select id, hint, used_at, revoked_at from activation_codes where code_hash = $1${lock ? ' for update' : ''}`, [hashCode(clean)])).rows[0];
}

// The welcome screen: is this a code that can still be used? Nothing is spent here.
export function checkActivationCode(raw: unknown, who: string) {
  return limited(who, async () => { usable(await find(raw, pool)); return { ok: true }; });
}

// The checkout's code box takes both kinds; anything that is not one of ours
// (or a database without phase52) goes on to the discount codes.
export async function isShopCode(raw: unknown) {
  return Boolean(await find(raw, pool).catch(error => { if (error?.code === '42P01') return undefined; throw error; }));
}

// Inside the activation's own transaction: the row lock lets one account win.
export async function spendActivationCode(client: Queryable, raw: unknown, userId: string) {
  const row = usable(await find(raw, client, true));
  await client.query('update activation_codes set used_at = now(), user_id = $2 where id = $1', [row.id, userId]);
  return row;
}

export const activationAdminHandlers: Record<string, Handler> = {
  'activationCodes.create': {
    access: 'manager',
    run: async (params, staff) => {
      const batch = requireText(params.batch, 'اكتب اسمًا للدفعة.', 2).slice(0, 80);
      const count = Number(params.count);
      if (!Number.isInteger(count) || count < 1 || count > 500) throw new HttpError(400, 'العدد من 1 إلى 500.');
      const codes = new Set<string>();
      while (codes.size < count) codes.add(newCode());
      const list = [...codes];
      await pool.query(`insert into activation_codes (code_hash, hint, batch, created_by)
        select hash, hint, $3, $4 from unnest($1::text[], $2::text[]) as fresh(hash, hint)`,
        [list.map(hashCode), list.map(code => code.slice(-4)), batch, staff.id]);
      await audit(staff, 'activationCodes.create', { type: 'activation_codes', id: batch, label: `${batch} (${count})` });
      return { codes: list.map(formatActivationCode) };
    },
  },
  'activationCodes.list': {
    access: 'manager',
    run: async () => ({
      batches: (await pool.query(`select batch, min(created_at) as "createdAt", count(*)::int as total,
          count(used_at)::int as used, count(*) filter (where used_at is null and revoked_at is null)::int as available
        from activation_codes group by batch order by min(created_at) desc`)).rows,
    }),
  },
};
