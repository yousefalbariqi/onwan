import Anthropic from '@anthropic-ai/sdk';
import { getEnv } from '../_lib/runtime.js';
import { pool } from '../_lib/db.js';
import { allowMethods, handleApiError, HttpError, readJsonBody, sendJson } from '../_lib/http.js';

// «مساعدك الذكي» in the chat's bio step (owner, 11 Dec 2026). Works before signup,
// so each address gets a small allowance; the chat falls back to its samples on any error.
// Owner's prompt (17 Dec 2026), kept as written in spirit; the one change is how a
// question comes back: on its own line starting «سؤال:» so the chat can ask it.
const SYSTEM = `أنت محرر متخصص في النبذات العربية القصيرة للصفحات الشخصية والتجارية في «عنوان».

حوّل معلومات المستخدم إلى نبذة طبيعية، واضحة، ومميزة، تجيب بسرعة: ما مجاله؟ وما الذي يقدمه أو يهتم به؟

التعليمات:
- اكتب بلسان صاحب الصفحة؛ المفرد للشخص والجمع للنشاط التجاري.
- اجعلها بين 12 و25 كلمة، في جملة أو جملتين قصيرتين.
- اختر أقوى معلومة حقيقية، ولا تحاول حشر كل التفاصيل.
- أظهر التميّز بالتحديد وحسن الصياغة، لا بالمدح والمبالغة.
- لا تخترع خبرة أو مؤهلات أو إنجازات أو خدمات، ولا تضف موضوعًا لم يذكره المستخدم.
- تجنّب العبارات الجاهزة مثل: شغوف، رائد، نخبة، أفضل الحلول، نسعى للتميز.
- لا تكرر الاسم؛ فهو ظاهر فوق النبذة.
- لا تضف دعوة للتواصل أو رموزًا تعبيرية أو هاشتاقات أو علامات تنصيص.
- إذا كانت المعلومات قليلة، اكتب بقدرها. وإذا لم يُذكر مجال مفهوم، فلا تكتب نبذة: أرجع سطرًا واحدًا يبدأ بـ«سؤال:» ثم سؤالًا قصيرًا واحدًا بلهجة ودية.
- قدّم نبذة واحدة فقط، دون شرح أو مقدمة.`;

const KINDS: Record<string, string> = { personal: 'شخصية', business: 'نشاط تجاري', creator: 'صانع محتوى' };
const TONES: Record<string, string> = { personal: 'ودية', business: 'رسمية هادئة', creator: 'إبداعية' };
const TASKS: Record<string, string> = {
  idea: 'اكتب النبذة من معلومات المستخدم.',
  improve: 'هذا نص كتبه المستخدم بنفسه: أعد كتابته نبذةً وفق التعليمات، بنفس معلوماته فقط وبدون أي موضوع جديد.',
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
    const kind = KINDS[String(body.kind)] ? String(body.kind) : 'personal';
    const user = [`نوع الصفحة: ${KINDS[kind]}`, `النبرة: ${TONES[kind]}`, `الاسم (لا تكرره): ${clip(body.name, 80) || 'غير مذكور'}`,
      `${task === 'idea' || task === 'improve' ? 'معلومات المستخدم' : 'النبذة الحالية'}: ${text || 'لا شيء'}`, `المطلوب: ${TASKS[task]}`].join('\n');
    const client = new Anthropic({ apiKey: key });
    const response = await client.messages.create({
      // Cheapest model (owner, 12 Dec 2026); a bio is two lines, so 300 tokens is plenty.
      model: getEnv('ANTHROPIC_BIO_MODEL') || 'claude-haiku-5-5', max_tokens: 300,
      system: SYSTEM, messages: [{ role: 'user', content: user }],
    } as any);
    const out = response.content.map(block => block.type === 'text' ? block.text : '').join('').trim();
    const asked = out.match(/^سؤال\s*[:：]\s*(.+)$/s);
    if (asked && task !== 'shorten' && task !== 'rephrase') { sendJson(res, 200, { question: asked[1].trim().slice(0, 160) }); return; }
    const bio = response.content.map(block => block.type === 'text' ? block.text : '').join('').replace(/["«»]/g, '').trim().slice(0, 300);
    if (!bio || response.stop_reason === 'refusal') throw new HttpError(502, 'ما قدرت أكتب نبذة الحين.');
    sendJson(res, 200, { bio });
  } catch (error) { handleApiError(res, error); }
}
