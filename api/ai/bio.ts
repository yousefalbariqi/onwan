import Anthropic from '@anthropic-ai/sdk';
import { getEnv } from '../_lib/runtime.js';
import { pool } from '../_lib/db.js';
import { allowMethods, handleApiError, HttpError, readJsonBody, sendJson } from '../_lib/http.js';

// «مساعدك الذكي» in the chat's bio step (owner, 11 Dec 2026). Works before signup,
// so each address gets a small allowance; the chat falls back to its samples on any error.
const SYSTEM = `أنت كاتب نبذات قصيرة لصفحات «عنوان»، وهي صفحة رابط واحد تجمع حسابات الشخص أو النشاط.
اكتب نبذة واحدة فقط بالعربية الفصحى البسيطة القريبة من الناس.
- من 80 إلى 160 حرفًا، وبحد أقصى سطرين.
- تقول من هو أو وش يقدّم، ولمن، وبأسلوب واثق ودافئ.
- بدون مبالغة مثل «الأفضل» و«الرائد»، وبدون أرقام أو معلومات ما ذكرها العميل.
- بدون إيموجي وبدون هاشتاقات وبدون علامات تنصيص.
- إذا كان المكتوب غير واضح، اكتب نبذة عامة ومحايدة مبنية على الاسم ونوع الصفحة.
- أرجع النبذة وحدها بدون أي شرح.`;

const KINDS: Record<string, string> = { personal: 'صفحة شخصية', business: 'نشاط تجاري', creator: 'صانع محتوى' };
const TASKS: Record<string, string> = {
  idea: 'ابتكر نبذة من كلام العميل عن نفسه.',
  improve: 'حسّن نص العميل وحافظ على معناه.',
  rephrase: 'أعد صياغة النبذة الحالية بأسلوب مختلف وكلمات مختلفة.',
  shorten: 'اختصر النبذة الحالية إلى أقل من 90 حرفًا.',
};
// 10 a day per device, counted in the database (phase47) so it survives restarts.
const DAILY_LIMIT = 10;
const clip = (value: unknown, max: number) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export default async function handler(req: any, res: any) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    const key = getEnv('ANTHROPIC_API_KEY');
    if (!key) throw new HttpError(503, 'المساعد غير متاح الحين.');
    const ip = String(req.headers?.['cf-connecting-ip'] ?? req.headers?.['x-forwarded-for'] ?? 'local');
    const used = await pool.query<{ count: number }>(`insert into ai_bio_uses (ip, count) values ($1, 1)
      on conflict (ip, day) do update set count = ai_bio_uses.count + 1 returning count`, [ip]);
    if (used.rows[0].count > DAILY_LIMIT) throw new HttpError(429, 'خلصت محاولات المساعد لليوم (10). تقدر تكتب النبذة بنفسك أو ترجع بكرة.');
    const body = await readJsonBody(req);
    const task = TASKS[String(body.task)] ? String(body.task) : 'idea';
    const text = clip(body.text, 600);
    if (!text && task !== 'idea') throw new HttpError(400, 'ما فيه نص.');
    const user = [`نوع الصفحة: ${KINDS[String(body.kind)] ?? KINDS.personal}`, `الاسم: ${clip(body.name, 80) || 'غير مذكور'}`,
      `${task === 'idea' || task === 'improve' ? 'كلام العميل' : 'النبذة الحالية'}: ${text || 'لا شيء'}`, `المطلوب: ${TASKS[task]}`].join('\n');
    const client = new Anthropic({ apiKey: key });
    const response = await client.messages.create({
      // Cheapest model (owner, 12 Dec 2026); a bio is two lines, so 300 tokens is plenty.
      model: getEnv('ANTHROPIC_BIO_MODEL') || 'claude-haiku-5-5', max_tokens: 300,
      system: SYSTEM, messages: [{ role: 'user', content: user }],
    } as any);
    const bio = response.content.map(block => block.type === 'text' ? block.text : '').join('').replace(/["«»]/g, '').trim().slice(0, 300);
    if (!bio || response.stop_reason === 'refusal') throw new HttpError(502, 'ما قدرت أكتب نبذة الحين.');
    sendJson(res, 200, { bio });
  } catch (error) { handleApiError(res, error); }
}
