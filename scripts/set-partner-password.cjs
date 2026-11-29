// Set a new password for a partner account (there is no partner "forgot password" flow yet).
// Usage: node --env-file=.env.local scripts/set-partner-password.cjs partner@email
// Asks for the new password without showing it; stores the same scrypt hash the server uses.
const crypto = require('node:crypto');
const readline = require('node:readline');
const { Client } = require('pg');

const email = String(process.argv[2] ?? '').trim().toLowerCase();
if (!email) { console.error('اكتب بريد الشريك بعد اسم السكربت.'); process.exit(1); }

function ask(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = text => { if (text.includes(question)) process.stdout.write(text); };
    rl.question(question, answer => { rl.close(); process.stdout.write('\n'); resolve(answer); });
  });
}

(async () => {
  const password = await ask('كلمة المرور الجديدة: ');
  if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    console.error('لازم 8 أحرف على الأقل، وفيها حرف كبير وحرف صغير ورقم.'); process.exit(1);
  }
  if (password !== await ask('أعد كتابتها: ')) { console.error('الكلمتان غير متطابقتين.'); process.exit(1); }
  const salt = crypto.randomBytes(16);
  const hash = `scrypt$${salt.toString('base64url')}$${crypto.scryptSync(password, salt, 64).toString('base64url')}`;
  const db = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await db.connect();
  const result = await db.query('update partners set password_hash = $2 where lower(email) = $1 returning shop_name', [email, hash]);
  await db.end();
  if (!result.rowCount) { console.error('ما فيه شريك بهذا البريد.'); process.exit(1); }
  console.log(`تم تغيير كلمة مرور «${result.rows[0].shop_name}». ادخل من https://onwan.link/partner`);
})().catch(error => { console.error(error.message); process.exit(1); });
