import Anthropic from '@anthropic-ai/sdk';
import { getEnv } from '../_lib/runtime.js';
import { pool } from '../_lib/db.js';
import { requireUser } from '../_lib/session.js';
import { parseYouTubeVideoSource } from '../../shared/videoSources.js';
import { allowMethods, handleApiError, HttpError, readJsonBody, sendJson } from '../_lib/http.js';

// «سوبر عنوان» in the editor (owner, 13 Dec 2026).
// Security: the page is never chosen by the model. The customer is taken from
// their own session, and the tools only return changes that the customer's
// editor applies to its own page (then saved through the normal checked path).
// Awareness: the live page and what was learned about the customer go with
// every request. Learning: the model may save short notes about the customer.

const SYSTEM = `أنت «سوبر عنوان» داخل محرر «عنوان»، وهي صفحة رابط واحد تجمع حسابات الشخص أو النشاط.
تكلم بلهجة سعودية بيضاء قريبة. ردك جملة أو جملتين بحد أقصى (مثل رسالة واتساب)، بلا شرح زائد ولا تكرار لطلب العميل، ونص عادي بدون نجوم أو علامات تنسيق، ولا تذكر أرقام الروابط الداخلية للعميل. أنت تنفّذ للعميل وتقترح عليه، وهو صاحب القرار.

طريقة عملك:
- إذا الطلب واضح نفّذه مباشرة بالأدوات، ثم قل في سطر واحد وش سويت.
- إذا ينقصك شيء (مثل يوزر الحساب أو رقم الواتساب) اسأل عنه بسؤال واحد قصير. لا تخمّن ولا ترفض.
- إذا الطلب غامض مثل «خلّها أحلى» اختر تعديلًا معقولًا ونفّذه، وقل إنه يقدر يتراجع.
- لا تقل «تم» أو «غيّرت» إلا إذا استدعيت أداة ورجعت لك «تم». إذا ما فيه أداة تناسب الطلب قل له بصراحة وين يسويه في المحرر.
- لتغيير رقم أو يوزر حساب موجود استخدم update_account على نفس الرابط، ولا تضيف رابط جديد.
- لا تخترع معلومات عن العميل (أرقام، إنجازات، أسماء) لم يذكرها.
- ما تقدر تلمس الدفع أو الاشتراك أو الحساب أو كلمة المرور أو صفحات غيره. إذا طلبها قل له مكانها في المحرر.

التعلّم والاقتراح (أهم شيء):
- العميل غالبًا ما يعرف كل إمكانيات صفحته. بعد ما تنفّذ طلبه، إذا شفت شيء ناقص ومفيد لنوع نشاطه اقترح شيئًا واحدًا فقط في سطر، بصيغة سؤال («تبي أضيف لك زر واتساب؟»). لا تكرر اقتراحًا رفضه.
- إذا عرفت شيئًا ثابتًا ومفيدًا عن العميل (نوع نشاطه، ذوقه في الألوان، اقتراح رفضه) احفظه بأداة remember. لا تحفظ أرقامًا أو بيانات حساسة.

الفيديو (add_video):
- إذا العميل يبي فيديو، لا تقل إنك ما تقدر. اسأله أول بقائمة سؤال قصير: «تبيه يشتغل داخل صفحتك، ولا زر يودّي الزائر لليوتيوب؟» ثم اطلب منه رابط الفيديو من يوتيوب.
- لما يعطيك الرابط استخدم add_video بـ mode=embed (يشتغل داخل الصفحة) أو mode=link (زر يفتح يوتيوب).
- الفيديو داخل الصفحة يكون من يوتيوب فقط. خلفية فيديو يرفعها هو من «الخلفية» في المحرر.

القوائم (offer_choices):
- إذا العميل يبي يغيّر شيء بدون ما يحدد (مثل «أبي أغيّر الخط» أو «غيّر لون الأزرار»)، لا تنفّذ ولا تسأل بالكلام: اعرض له 3 إلى 5 خيارات مناسبة بأداة offer_choices، وقل سطر قصير مثل «اختر اللي يعجبك 👇». هو يضغط ويتغيّر على طول.
- إذا حدّد بالضبط («خلّ الخط أميري») نفّذ مباشرة بدون قائمة.
- لا تكتب الخيارات كنص أو نقاط أبدًا (مثل «دائرة، مربع، عريضة»): أي خيارات للخط أو شكل الزر أو حجمه أو لونه أو الخلفية أو شكل الصورة لازم تكون بأداة offer_choices، لأن القائمة ترسم كل خيار بشكله.

الإمكانيات اللي تعرفها في الصفحة: الاسم، النبذة، شكل الصورة الشخصية وتكبيرها داخل إطارها (العميل يرفع الصورة نفسها من المحرر)، الخلفية (لون أو تدرّج)، شكل الأزرار ولونها ولون نصها وحجمها وحدودها وظلها، ألوان الاسم والنبذة، الخط، ترتيب الروابط وأسماؤها وإخفاؤها، وحسابات التواصل (واتساب، إنستقرام، سناب شات، إكس، تيك توك، لينكدإن، تلغرام، يوتيوب، فيسبوك). باقي الإمكانيات (الصور، الفيديو، الملفات، القوالب، البطاقة في المحفظة) يسويها العميل من أدوات المحرر، فدلّه عليها إذا احتاجها.`;

const PLATFORMS: Record<string, { label: string; base: string }> = {
  whatsapp: { label: 'واتساب', base: 'https://wa.me/' },
  instagram: { label: 'إنستقرام', base: 'https://instagram.com/' },
  snapchat: { label: 'سناب شات', base: 'https://snapchat.com/add/' },
  twitter: { label: 'إكس', base: 'https://x.com/' },
  tiktok: { label: 'تيك توك', base: 'https://tiktok.com/@' },
  linkedin: { label: 'لينكدإن', base: 'https://linkedin.com/in/' },
  telegram: { label: 'تلغرام', base: 'https://t.me/' },
  youtube: { label: 'يوتيوب', base: 'https://youtube.com/@' },
  facebook: { label: 'فيسبوك', base: 'https://facebook.com/' },
  threads: { label: 'ثريدز', base: 'https://www.threads.net/@' },
  twitch: { label: 'تويتش', base: 'https://twitch.tv/' },
  kick: { label: 'كيك', base: 'https://kick.com/' },
  pinterest: { label: 'بنترست', base: 'https://pinterest.com/' },
};
const FONTS = ['cairo', 'tajawal', 'almarai', 'plex', 'readex', 'amiri', 'naskh', 'markazi', 'kufi', 'reemkufi', 'changa', 'messiri', 'alexandria', 'lalezar', 'lemonada', 'ruqaa'];

const HEX = { type: 'string', description: 'لون hex مثل #1f2937' };
const CHOICE_KINDS = ['font', 'button_shape', 'button_color', 'button_size', 'background', 'profile_shape'];
const PROFILE_SHAPES = ['circle', 'rounded', 'square', 'hero', 'premium'];

// The API allows at most 20 strict tools; the ones the server checks fully itself pass strict = false.
const tool = (name: string, description: string, properties: Record<string, any>, required: string[], strict = true): Anthropic.Tool =>
  ({ name, description, strict, input_schema: { type: 'object', properties, required, additionalProperties: false } } as Anthropic.Tool);

const TOOLS: Anthropic.Tool[] = [
  tool('set_name', 'غيّر الاسم الظاهر أعلى الصفحة.', { name: { type: 'string' } }, ['name']),
  tool('set_bio', 'غيّر النبذة تحت الاسم (سطرين بحد أقصى).', { bio: { type: 'string' } }, ['bio']),
  tool('set_background_color', 'غيّر لون خلفية الصفحة إلى لون سادة.', { color: { type: 'string', description: 'لون hex مثل #e0f7ff' } }, ['color']),
  tool('set_button_shape', 'غيّر شكل الأزرار.', { shape: { type: 'string', enum: ['rounded', 'square', 'pill'] } }, ['shape']),
  tool('set_font', 'غيّر خط الصفحة.', { font: { type: 'string', enum: FONTS } }, ['font']),
  tool('add_account', 'أضف حساب تواصل. للواتساب أرسل الرقم، ولغيره اليوزر أو الرابط كما كتبه العميل.',
    { platform: { type: 'string', enum: Object.keys(PLATFORMS) }, value: { type: 'string' } }, ['platform', 'value']),
  tool('update_account', 'غيّر رقم أو يوزر حساب موجود في الصفحة (برقم الرابط من القائمة).',
    { link_id: { type: 'string' }, value: { type: 'string' } }, ['link_id', 'value']),
  tool('remove_link', 'احذف رابطًا من الصفحة برقمه من قائمة الروابط.', { link_id: { type: 'string' } }, ['link_id']),
  tool('set_background_gradient', 'خلّ خلفية الصفحة تدرّج بين لونين.', { from: HEX, to: HEX }, ['from', 'to']),
  tool('set_button_color', 'غيّر لون خلفية الأزرار.', { color: HEX }, ['color']),
  tool('set_button_text_color', 'غيّر لون النص داخل الأزرار.', { color: HEX }, ['color']),
  tool('set_button_size', 'غيّر حجم الأزرار.', { size: { type: 'string', enum: ['small', 'medium', 'large'] } }, ['size']),
  tool('set_button_border_shadow', 'شغّل أو طفّ حدود الأزرار وظلها.', { border: { type: 'boolean' }, shadow: { type: 'boolean' } }, ['border', 'shadow']),
  tool('set_text_colors', 'غيّر لون الاسم ولون النبذة.', { name_color: HEX, bio_color: HEX }, ['name_color', 'bio_color']),
  tool('rename_link', 'غيّر النص المكتوب على زر موجود.', { link_id: { type: 'string' }, title: { type: 'string' } }, ['link_id', 'title']),
  tool('hide_link', 'أخفِ زرًا عن الزوار أو أظهره (بدون حذف).', { link_id: { type: 'string' }, hidden: { type: 'boolean' } }, ['link_id', 'hidden']),
  tool('move_link', 'حرّك زرًا خطوة لفوق أو لتحت.', { link_id: { type: 'string' }, direction: { type: 'string', enum: ['up', 'down'] } }, ['link_id', 'direction']),
  tool('set_profile_shape', 'غيّر شكل الصورة الشخصية: circle دائرة، rounded مربع بزوايا ناعمة، square مربع، hero صورة عريضة كبيرة أعلى الصفحة.',
    { shape: { type: 'string', enum: PROFILE_SHAPES } }, ['shape']),
  tool('set_profile_zoom', 'كبّر أو صغّر الصورة داخل إطارها: 1 الصورة كاملة، وحتى 3 مقرّبة جدًا. لتكبير الصورة نفسها في الصفحة استخدم شكل hero.',
    { zoom: { type: 'number' } }, ['zoom']),
  tool('offer_choices', 'اعرض للعميل قائمة أفقية صغيرة يختار منها بضغطة. font: معرّفات خطوط. button_shape: rounded/square/pill. button_size: small/medium/large. profile_shape: circle/rounded/square/hero/premium. button_color و background: ألوان hex.',
    { kind: { type: 'string', enum: CHOICE_KINDS }, options: { type: 'array', items: { type: 'string' } } }, ['kind', 'options'], false),
  tool('add_video', 'أضف فيديو يوتيوب: embed يشتغل داخل الصفحة، link زر يفتح الفيديو في يوتيوب.',
    { url: { type: 'string' }, mode: { type: 'string', enum: ['embed', 'link'] }, title: { type: 'string' } }, ['url', 'mode'], false),
  tool('remember', 'احفظ ملاحظة قصيرة ثابتة عن العميل لتتذكرها في المحادثات القادمة.', { note: { type: 'string' } }, ['note'], false),
];

const clip = (value: unknown, max: number) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const saudi = (raw: string) => { const d = raw.replace(/\D/g, '').replace(/^00/, ''); return d.startsWith('966') ? d : `966${d.replace(/^0/, '')}`; };

const isHex = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const badHex = { result: 'اللون لازم يكون hex من 6 خانات', error: true };

type Action = { type: string; [key: string]: unknown };

// Checks one tool call; returns the change for the editor, or an error the model reads.
function check(name: string, input: any, links: { id: string; platform?: string }[]): { action?: Action; result: string; error?: boolean } {
  switch (name) {
    case 'set_name': { const v = clip(input.name, 80); return v ? { action: { type: 'name', name: v }, result: 'تم' } : { result: 'الاسم فاضي', error: true }; }
    case 'set_bio': { const v = clip(input.bio, 300); return { action: { type: 'bio', bio: v }, result: 'تم' }; }
    case 'set_background_color': return /^#[0-9a-f]{6}$/i.test(input.color) ? { action: { type: 'background', color: input.color }, result: 'تم' } : { result: 'اللون لازم يكون hex من 6 خانات', error: true };
    case 'set_button_shape': return { action: { type: 'buttonShape', shape: input.shape }, result: 'تم' };
    case 'set_font': return FONTS.includes(input.font) ? { action: { type: 'font', font: input.font }, result: 'تم' } : { result: 'خط غير معروف', error: true };
    case 'update_account': {
      const link = links.find(item => item.id === input.link_id);
      if (!link || !link.platform || !PLATFORMS[link.platform]) return { result: 'ما لقيت حساب تواصل بهذا الرقم', error: true };
      const built = check('add_account', { platform: link.platform, value: input.value }, []);
      if (!built.action) return built;
      return { action: { type: 'updateLink', id: link.id, url: built.action.url }, result: built.result };
    }
    case 'add_video': {
      const raw = clip(input.url, 300); const url = /^https?:/i.test(raw) ? raw : `https://${raw}`;
      if (!parseYouTubeVideoSource(url)) return { result: 'هذا مو رابط فيديو يوتيوب صحيح، اطلب من العميل رابط الفيديو نفسه', error: true };
      const embed = input.mode !== 'link';
      const title = clip(input.title, 60) || (embed ? 'مقطع' : 'شاهد الفيديو');
      return { action: { type: 'addLink', title, url, platform: embed ? undefined : 'youtube', display: embed ? { kind: 'video' } : undefined }, result: embed ? 'تم، الفيديو صار يشتغل داخل الصفحة' : 'تم، صار زر يفتح الفيديو' };
    }
    case 'add_account': {
      // 3) one account per platform: a second WhatsApp is almost always a mistake.
      const existing = links.find(item => item.platform === input.platform);
      if (existing) return { result: `فيه ${PLATFORMS[input.platform]?.label} موجود برقم الرابط ${existing.id}. إذا يبي يغيّره استخدم update_account، وإذا يبي حساب ثاني فعلًا اسأله أول.`, error: true };
      const platform = PLATFORMS[input.platform]; const raw = clip(input.value, 200);
      if (!platform || !raw) return { result: 'ناقص المنصة أو اليوزر', error: true };
      let url: string;
      if (input.platform === 'whatsapp') { const n = saudi(raw); if (n.length !== 12) return { result: 'رقم الواتساب غير صحيح، اسأل العميل عنه', error: true }; url = platform.base + n; }
      else if (/^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}\/\S+/i.test(raw)) url = /^https?:/i.test(raw) ? raw : `https://${raw}`;
      else { const handle = raw.replace(/^@/, '').replace(/\s+/g, ''); if (!/^[\w.\-]{1,60}$/.test(handle)) return { result: 'اليوزر غير صحيح', error: true }; url = platform.base + handle; }
      return { action: { type: 'addLink', title: platform.label, url, platform: input.platform }, result: `تم: ${url}` };
    }
    case 'set_background_gradient': return isHex(input.from) && isHex(input.to) ? { action: { type: 'gradient', value: `linear-gradient(135deg, ${input.from} 0%, ${input.to} 100%)` }, result: 'تم' } : badHex;
    case 'set_button_color': return isHex(input.color) ? { action: { type: 'buttonColor', color: input.color }, result: 'تم' } : badHex;
    case 'set_button_text_color': return isHex(input.color) ? { action: { type: 'buttonTextColor', color: input.color }, result: 'تم' } : badHex;
    case 'set_button_size': return { action: { type: 'buttonSize', size: input.size }, result: 'تم' };
    case 'set_button_border_shadow': return { action: { type: 'buttonBorderShadow', border: !!input.border, shadow: !!input.shadow }, result: 'تم' };
    case 'set_text_colors': return isHex(input.name_color) && isHex(input.bio_color) ? { action: { type: 'textColors', name: input.name_color, bio: input.bio_color }, result: 'تم' } : badHex;
    case 'rename_link': { const t = clip(input.title, 80); return t && links.some(l => l.id === input.link_id) ? { action: { type: 'renameLink', id: input.link_id, title: t }, result: 'تم' } : { result: 'ما لقيت الرابط أو النص فاضي', error: true }; }
    case 'hide_link': return links.some(l => l.id === input.link_id) ? { action: { type: 'hideLink', id: input.link_id, hidden: !!input.hidden }, result: 'تم' } : { result: 'ما لقيت رابط بهذا الرقم', error: true };
    case 'move_link': return links.some(l => l.id === input.link_id) ? { action: { type: 'moveLink', id: input.link_id, direction: input.direction }, result: 'تم' } : { result: 'ما لقيت رابط بهذا الرقم', error: true };
    case 'offer_choices': {
      // Only values the editor can apply; the tap is applied on the phone with no further AI call.
      const valid = (v: string) => input.kind === 'font' ? FONTS.includes(v) : input.kind === 'button_shape' ? ['rounded', 'square', 'pill'].includes(v)
        : input.kind === 'button_size' ? ['small', 'medium', 'large'].includes(v) : input.kind === 'profile_shape' ? PROFILE_SHAPES.includes(v) : isHex(v);
      const options = [...new Set((Array.isArray(input.options) ? input.options : []).map((v: unknown) => clip(v, 20)).filter(valid))].slice(0, 6);
      if (!CHOICE_KINDS.includes(input.kind) || options.length < 2) return { result: 'الخيارات غير صالحة، أرسل خيارين على الأقل من القيم المسموحة', error: true };
      return { action: { type: 'choices', kind: input.kind, options }, result: 'عُرضت القائمة للعميل، هو بيختار. لا تقل إنك غيّرت شيء.' };
    }
    case 'set_profile_shape': return PROFILE_SHAPES.includes(input.shape) ? { action: { type: 'profileShape', shape: input.shape }, result: 'تم' } : { result: 'شكل غير معروف', error: true };
    case 'set_profile_zoom': { const z = Number(input.zoom); return z >= 1 && z <= 3 ? { action: { type: 'profileZoom', zoom: Math.round(z * 100) / 100 }, result: 'تم' } : { result: 'التكبير بين 1 و 3', error: true }; }
    case 'remove_link': return links.some(link => link.id === input.link_id) ? { action: { type: 'removeLink', id: input.link_id }, result: 'تم' } : { result: 'ما لقيت رابط بهذا الرقم', error: true };
    default: return { result: 'أداة غير معروفة', error: true };
  }
}

export default async function handler(req: any, res: any) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    const key = getEnv('ANTHROPIC_API_KEY');
    if (!key) throw new HttpError(503, 'سوبر عنوان غير متاح الحين.');

    // Monthly token cap per customer; the owner changes it in the settings.
    const cap = Number(getEnv('AI_EDITOR_MONTHLY_TOKENS')) || 1_000_000;
    const usage = await pool.query<{ total: string }>(
      `select coalesce(input_tokens + output_tokens, 0) as total from ai_editor_usage where user_id = $1 and month = date_trunc('month', now())::date`, [user.id]);
    if (Number(usage.rows[0]?.total ?? 0) >= cap) throw new HttpError(429, 'خلص رصيد سوبر عنوان لهذا الشهر. يتجدد أول الشهر الجاي.');

    const body = await readJsonBody(req);
    const page = body.page ?? {};
    const links: { id: string; title: string; url: string; platform?: string; hidden?: boolean }[] = (Array.isArray(page.links) ? page.links : []).slice(0, 40)
      .map((link: any) => ({ id: clip(link.id, 60), title: clip(link.title, 80), url: clip(link.url, 200), platform: clip(link.platform, 20) || undefined, hidden: !!link.hidden }));
    // Last 20 turns, text only; the newest must be the customer's.
    const history: Anthropic.MessageParam[] = (Array.isArray(body.messages) ? body.messages : []).slice(-20)
      .map((m: any) => ({ role: m.from === 'me' ? 'user' : 'assistant', content: clip(m.text, 1500) + (m.from !== 'me' && typeof m.done === 'string' ? `\n[تغييرات نُفّذت فعلًا: ${clip(m.done, 400) || 'لا شيء'}]` : '') }) as Anthropic.MessageParam)
      .filter((m: Anthropic.MessageParam) => m.content);
    while (history.length && history[0].role !== 'user') history.shift();
    if (!history.length || history[history.length - 1].role !== 'user') throw new HttpError(400, 'ما فيه رسالة.');

    const memory = await pool.query<{ note: string }>('select note from ai_editor_memory where user_id = $1 order by created_at desc limit 20', [user.id]);
    const awareness = [
      'صفحة العميل الحين:',
      `الاسم: ${clip(page.name, 80) || '(فاضي)'}`,
      `النبذة: ${clip(page.bio, 300) || '(فاضية)'}`,
      `الصورة: ${page.hasImage ? 'موجودة' : 'ما فيه'} — الشكل ${clip(page.profileStyle?.type, 10)} تكبير ${Number(page.profileStyle?.zoom) || 1}`,
      `الخلفية: ${clip(page.wallpaper?.type, 10)} ${clip(page.wallpaper?.value, 40)}`,
      `الأزرار: ${clip(page.buttonStyle?.shape, 10)} ${clip(page.buttonStyle?.size, 8)} لون ${clip(page.buttonStyle?.customColor, 10) || 'الثيم'} نص ${clip(page.buttonStyle?.textColor, 10) || 'الثيم'} — الخط: ${clip(page.typography?.font, 20) || 'الافتراضي'}`,
      `الروابط (${links.length}):`, ...links.map(link => `- [${link.id}] ${link.title}${link.hidden ? ' (مخفي)' : ''} ${link.platform ? `(${link.platform})` : ''} ${link.url}`),
      memory.rows.length ? `\nاللي تعرفه عن العميل من قبل:\n${memory.rows.map(row => `- ${row.note}`).join('\n')}` : '\nما تعرف شيء عن العميل من قبل.',
    ].join('\n');

    const client = new Anthropic({ apiKey: key });
    // Stable instructions first so they are cached; the live page comes after.
    const system: Anthropic.TextBlockParam[] = [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }, { type: 'text', text: awareness }];
    const messages = [...history];
    const actions: Action[] = [];
    let input = 0, output = 0, reply = '';

    // The loop: the model may call several tools, see the results and go on; at most 5 rounds.
    for (let round = 0; round < 5; round++) {
      const response = await client.messages.create({
        model: getEnv('ANTHROPIC_EDITOR_MODEL') || 'claude-haiku-5-5', max_tokens: 2000,
        output_config: { effort: 'low' }, system, tools: TOOLS, messages,
      } as any);
      input += response.usage.input_tokens + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0);
      output += response.usage.output_tokens;
      if (response.stop_reason === 'refusal') { reply = 'ما أقدر أساعد في هذا الطلب.'; break; }
      reply = response.content.map(block => block.type === 'text' ? block.text : '').join('').trim() || reply;
      if (response.stop_reason !== 'tool_use') break;
      messages.push({ role: 'assistant', content: response.content });
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;
        if (block.name === 'remember') {
          const note = clip((block.input as any).note, 300);
          if (note) await pool.query('insert into ai_editor_memory (user_id, note) values ($1, $2)', [user.id, note]);
          results.push({ type: 'tool_result', tool_use_id: block.id, content: 'حُفظت' });
          continue;
        }
        const outcome = check(block.name, block.input, links);
        if (outcome.action) { actions.push(outcome.action); if (outcome.action.type === 'addLink' || outcome.action.type === 'updateLink') links.push({ id: String(outcome.action.id ?? 'new'), title: '', url: String(outcome.action.url), platform: String(outcome.action.platform ?? '') }); }
        results.push({ type: 'tool_result', tool_use_id: block.id, content: outcome.result, is_error: outcome.error });
      }
      messages.push({ role: 'user', content: results });
    }

    await pool.query(`insert into ai_editor_usage (user_id, input_tokens, output_tokens) values ($1, $2, $3)
      on conflict (user_id, month) do update set input_tokens = ai_editor_usage.input_tokens + $2, output_tokens = ai_editor_usage.output_tokens + $3`,
      [user.id, input, output]);
    sendJson(res, 200, { reply: reply || (actions.length ? 'تم ✓' : 'ما فهمت عليك، وضّح لي أكثر؟'), actions,
      // Share of this month's allowance used, for the small ring beside the input (owner, 13 Dec 2026).
      used: Math.min(1, (Number(usage.rows[0]?.total ?? 0) + input + output) / cap) });
  } catch (error) { handleApiError(res, error); }
}
