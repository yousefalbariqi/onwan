export type Review = { text: string; name: string; role: string };

// Only what a real customer wrote and agreed to publish goes here. While it is empty the shop shows no reviews section.
export const REVIEWS: Review[] = [];

// Fills the section on a developer's machine so its design can be judged; a production build drops it.
const topics = [
  'هنا رأي عميل عن سهولة التفعيل: كم أخذ منه الوقت من الشراء إلى صفحة جاهزة؟',
  'هنا رأي عميل عن أول مرة استخدم فيها البطاقة قدام عميله.',
  'هنا رأي صاحب محل حط الرمز على الكاونتر، ووش تغيّر عنده.',
  'هنا رأي مصور يرسل صفحته بدل ما يرسل أعماله صورة صورة.',
  'هنا رأي عميل غيّر رقمه أو أسعاره بعد الطباعة، وبقي رمزه نفسه.',
  'هنا رأي عميل عن شكل الصفحة، وهل تشبه هويته.',
  'هنا رأي عميل استخدمها في معرض أو فعالية.',
  'هنا رأي عميل تواصل مع الدعم، وكيف كان الرد.',
  'هنا رأي عميل طلب أكثر من بطاقة لفريقه.',
  'هنا رأي عميل جدّد بعد سنة، وليش جدّد.',
];
export const SAMPLES: Review[] = import.meta.env.DEV ? topics.map(text => ({ text, name: 'اسم العميل', role: 'نشاطه' })) : [];
