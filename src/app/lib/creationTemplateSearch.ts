import type { CreationTemplate, TemplateGroup } from './creationTemplates';

export type TemplateSearchMetadata = {
  primaryField: string;
  specialties: string[];
  keywords: string[];
};

// Open-ended strings: add a field or synonym here without duplicating a design.
export const TEMPLATE_SEARCH_METADATA: Record<TemplateGroup, Record<string, TemplateSearchMetadata>> = {
  business: {
    calm: { primaryField: 'طبي', specialties: ['عيادة', 'طب الأسنان', 'مركز صحي', 'خدمات صحية'], keywords: ['طبيب', 'طبيبة', 'صحة', 'اسنان', 'clinic', 'doctor', 'medical', 'dentist'] },
    editorial: { primaryField: 'قانوني', specialties: ['محاماة', 'استشارات قانونية', 'مكاتب مهنية', 'استشارات إدارية'], keywords: ['محامي', 'محامية', 'مكتب محاماة', 'مستشار', 'خدمات قانونية', 'lawyer', 'legal', 'law firm', 'consultant'] },
    night: { primaryField: 'عقاري', specialties: ['عقارات', 'وساطة عقارية', 'تطوير عقاري', 'هندسة معمارية'], keywords: ['عقار', 'وسيط', 'مكتب عقاري', 'عقارية', 'real estate', 'property', 'architecture'] },
    bold: { primaryField: 'تجاري', specialties: ['متجر', 'شركة', 'مؤسسة تجارية', 'تسويق'], keywords: ['تجارة', 'متاجر', 'براند', 'منتجات', 'تسويقي', 'store', 'shop', 'brand', 'business', 'marketing'] },
    garden: { primaryField: 'هندسي', specialties: ['مكتب هندسي', 'معماري', 'تصميم داخلي', 'مقاولات', 'تشييد', 'بناء'], keywords: ['هندسة', 'مهندس', 'مقاول', 'مقاولون', 'ديكور', 'engineer', 'engineering', 'interior', 'contractor', 'construction'] },
    paper: { primaryField: 'خدمات مهنية', specialties: ['استشارات', 'محاسبة', 'تدريب', 'مكاتب مهنية', 'استشارات إدارية'], keywords: ['محاسب', 'مدرب', 'مستشار', 'مالي', 'accountant', 'accounting', 'training', 'consulting'] },
    sunset: { primaryField: 'مطاعم ومقاهي', specialties: ['مطعم', 'مقهى', 'حلويات', 'ضيافة'], keywords: ['قهوة', 'كافيه', 'اكل', 'restaurant', 'cafe', 'food'] },
    ocean: { primaryField: 'سياحة وسفر', specialties: ['سفر', 'فنادق', 'رحلات', 'نقل'], keywords: ['سياحة', 'فندق', 'شحن', 'travel', 'hotel', 'logistics'] },
    clay: { primaryField: 'حرف ومنتجات', specialties: ['أسر منتجة', 'حرف يدوية', 'عطور', 'تراث'], keywords: ['منتج', 'يدوي', 'عود', 'craft', 'perfume', 'heritage'] },
    mono: { primaryField: 'مال وأعمال', specialties: ['تمويل', 'شركات', 'تقنية'], keywords: ['مالية', 'شركة', 'startup', 'finance', 'tech', 'corporate'] },
    blush: { primaryField: 'تجميل', specialties: ['صالون', 'أزياء', 'عناية'], keywords: ['مشغل', 'مكياج', 'موضة', 'beauty', 'salon', 'fashion'] },
    lime: { primaryField: 'رياضة', specialties: ['نادي رياضي', 'فعاليات', 'ترفيه'], keywords: ['نادي', 'لياقة', 'فعالية', 'gym', 'sport', 'events'] },
    dunes: { primaryField: 'سياحة صحراوية', specialties: ['مخيمات', 'رحلات', 'تأجير معدات'], keywords: ['مخيم', 'صحراء', 'بر', 'camp', 'desert', 'tour'] },
    sea: { primaryField: 'سياحة بحرية', specialties: ['منتجعات', 'قوارب', 'غوص'], keywords: ['بحر', 'شاطئ', 'يخت', 'resort', 'boat', 'marine'] },
    citynight: { primaryField: 'مطاعم ومقاهي', specialties: ['مقهى', 'مطعم', 'فعاليات'], keywords: ['كافيه', 'سهرة', 'ليل', 'cafe', 'lounge', 'events'] },
    palms: { primaryField: 'زراعة وتمور', specialties: ['تمور', 'مزارع', 'منتجات محلية'], keywords: ['تمر', 'نخل', 'مزرعة', 'dates', 'farm', 'organic'] },
    sadu: { primaryField: 'تراث وضيافة', specialties: ['عطور وعود', 'قهوة سعودية', 'حرف'], keywords: ['عود', 'بخور', 'تراث', 'oud', 'heritage', 'coffee'] },
    stone: { primaryField: 'مقاولات وعمارة', specialties: ['بناء', 'تشطيبات', 'تصميم داخلي'], keywords: ['مقاول', 'حجر', 'ترميم', 'construction', 'stone', 'interior'] },
    alula: { primaryField: 'سياحة وضيافة', specialties: ['فنادق', 'منتجعات', 'جولات سياحية'], keywords: ['العلا', 'منتجع', 'نزل', 'alula', 'resort', 'tourism'] },
    asirfog: { primaryField: 'سياحة جبلية', specialties: ['نزل ريفية', 'مقاهي جبلية', 'منتجعات'], keywords: ['عسير', 'ابها', 'ضباب', 'نزل', 'asir', 'abha', 'lodge'] },
    rawasheen: { primaryField: 'ضيافة وتراث', specialties: ['مقاهي تراثية', 'فنادق بوتيك', 'عطور وعود'], keywords: ['جدة', 'البلد', 'رواشين', 'تاريخي', 'jeddah', 'boutique'] },
    qatt: { primaryField: 'حرف ومنتجات تراثية', specialties: ['أسر منتجة', 'هدايا', 'مقاهي تراثية'], keywords: ['القط', 'عسير', 'تراث', 'يدوي', 'asir', 'craft', 'gift'] },
    ahsa: { primaryField: 'تمور وضيافة', specialties: ['تمور', 'مقاهي', 'منتجات محلية'], keywords: ['الاحساء', 'تمر', 'نخل', 'خلاص', 'ahsa', 'dates', 'cafe'] },
    marble: { primaryField: 'استشارات وأعمال', specialties: ['استشارات قانونية', 'استشارات مالية', 'توثيق'], keywords: ['رخام', 'فخم', 'محامي', 'قانون', 'consultant', 'legal', 'luxury'] },
    mizan: { primaryField: 'مكاتب محاماة', specialties: ['محاماة', 'مكتب محاماة', 'تحكيم', 'توثيق'], keywords: ['ميزان', 'عدل', 'قانون', 'محامي', 'مكتب محاماة', 'law firm', 'lawyer', 'legal'] },
  },
  personal: {
    calm: { primaryField: 'شخصي', specialties: ['تعريف شخصي', 'سيرة ذاتية'], keywords: ['شخصية', 'بسيط', 'هادئ', 'personal', 'minimal', 'profile'] },
    editorial: { primaryField: 'كتابة', specialties: ['أدب', 'تدوين', 'استشارات', 'محاماة'], keywords: ['كاتب', 'كاتبة', 'مؤلف', 'مستشار', 'محامي', 'writer', 'author', 'lawyer'] },
    night: { primaryField: 'تقنية', specialties: ['برمجة', 'أعمال حرة'], keywords: ['مطور', 'مبرمج', 'تقني', 'developer', 'software', 'freelancer'] },
    bold: { primaryField: 'صناعة محتوى', specialties: ['تصوير', 'فنون', 'تصميم'], keywords: ['صانع محتوى', 'مصور', 'مصمم', 'ابداع', 'creator', 'photographer', 'artist', 'design'] },
    garden: { primaryField: 'صحة وحياة', specialties: ['تدريب', 'رياضة', 'تغذية'], keywords: ['مدرب', 'رياضي', 'تغذية', 'coach', 'fitness', 'wellness'] },
    paper: { primaryField: 'تعليم', specialties: ['بحث علمي', 'ملف أعمال'], keywords: ['معلم', 'باحث', 'اكاديمي', 'طالب', 'teacher', 'researcher', 'portfolio', 'cv'] },
    sunset: { primaryField: 'سفر وحياة', specialties: ['مدونة سفر', 'أسلوب حياة'], keywords: ['سفر', 'مدون', 'يوميات', 'travel', 'lifestyle', 'blogger'] },
    ocean: { primaryField: 'صوت وبودكاست', specialties: ['بودكاست', 'إلقاء', 'تعليق صوتي'], keywords: ['صوت', 'مذيع', 'podcast', 'voice', 'host'] },
    clay: { primaryField: 'فن وحرفة', specialties: ['خط عربي', 'رسم', 'حرف يدوية'], keywords: ['خطاط', 'رسام', 'فنان', 'calligraphy', 'artist', 'craft'] },
    mono: { primaryField: 'مهني', specialties: ['إدارة', 'ريادة أعمال'], keywords: ['مدير', 'رائد اعمال', 'مؤسس', 'founder', 'executive', 'business'] },
    blush: { primaryField: 'جمال وأزياء', specialties: ['مكياج', 'موضة', 'عناية'], keywords: ['خبيرة تجميل', 'ازياء', 'beauty', 'fashion', 'makeup'] },
    lime: { primaryField: 'ألعاب وترفيه', specialties: ['ألعاب', 'بث مباشر', 'موسيقى'], keywords: ['قيمر', 'لاعب', 'ستريمر', 'gaming', 'streamer', 'music'] },
    dunes: { primaryField: 'سفر ومغامرة', specialties: ['رحلات', 'تخييم', 'تصوير طبيعة'], keywords: ['صحراء', 'بر', 'رمل', 'desert', 'travel', 'adventure'] },
    sea: { primaryField: 'بحر ورياضات مائية', specialties: ['غوص', 'صيد', 'سباحة'], keywords: ['بحر', 'شاطئ', 'جدة', 'sea', 'beach', 'diving'] },
    citynight: { primaryField: 'ترفيه وفعاليات', specialties: ['موسيقى', 'ألعاب', 'بث مباشر'], keywords: ['ليل', 'مدينة', 'سهرة', 'night', 'city', 'dj', 'gaming'] },
    palms: { primaryField: 'زراعة وتمور', specialties: ['مزارع', 'تمور', 'حدائق'], keywords: ['نخل', 'تمر', 'مزرعة', 'palm', 'dates', 'farm'] },
    sadu: { primaryField: 'تراث وحرف', specialties: ['خط عربي', 'حرف يدوية', 'شعر'], keywords: ['تراث', 'سدو', 'شاعر', 'heritage', 'craft', 'poet'] },
    stone: { primaryField: 'عمارة وتصميم', specialties: ['تصميم داخلي', 'تصوير', 'فنون'], keywords: ['حجر', 'معماري', 'مصمم', 'architecture', 'interior', 'design'] },
    alula: { primaryField: 'سفر وتصوير', specialties: ['تصوير طبيعة', 'مدونة سفر', 'إرشاد سياحي'], keywords: ['العلا', 'صخور', 'جبال', 'alula', 'travel', 'photography'] },
    asirfog: { primaryField: 'طبيعة ورحلات', specialties: ['تصوير طبيعة', 'هايكنج', 'مدونة سفر'], keywords: ['عسير', 'ابها', 'ضباب', 'جبال', 'asir', 'abha', 'hiking'] },
    rawasheen: { primaryField: 'تراث وفنون', specialties: ['خط عربي', 'تصوير معماري', 'كتابة'], keywords: ['جدة', 'البلد', 'رواشين', 'تراث', 'jeddah', 'heritage'] },
    qatt: { primaryField: 'فنون وتراث', specialties: ['رسم', 'حرف يدوية', 'تصميم'], keywords: ['القط', 'عسير', 'فن', 'نقوش', 'asir', 'art', 'pattern'] },
    ahsa: { primaryField: 'أسلوب حياة', specialties: ['تدوين', 'طبخ', 'ديكور منزلي'], keywords: ['الاحساء', 'نخيل', 'هادئ', 'ahsa', 'lifestyle', 'home'] },
    marble: { primaryField: 'محاماة واستشارات', specialties: ['محاماة', 'استشارات قانونية', 'توثيق'], keywords: ['محامي', 'قانون', 'رخام', 'law', 'lawyer', 'legal'] },
    mizan: { primaryField: 'محاماة وقضاء', specialties: ['محاماة', 'تحكيم', 'استشارات قانونية'], keywords: ['ميزان', 'عدل', 'محامي', 'قانون', 'law', 'lawyer', 'justice'] },
  },
  nonprofit: {
    calm: { primaryField: 'مجتمعي', specialties: ['جمعيات', 'خدمة المجتمع'], keywords: ['جمعية', 'خيري', 'اهلي', 'أثر', 'community', 'charity', 'nonprofit'] },
    editorial: { primaryField: 'توعية', specialties: ['تعليم', 'حقوق', 'خدمات قانونية'], keywords: ['توعوي', 'تعليمي', 'قانوني', 'حقوقي', 'education', 'rights', 'legal'] },
    night: { primaryField: 'تنمية', specialties: ['شراكات', 'تمكين'], keywords: ['تنموي', 'دعم', 'تطوير', 'development', 'partnership'] },
    bold: { primaryField: 'تطوع', specialties: ['مبادرات', 'حملات مجتمعية'], keywords: ['متطوع', 'فريق', 'حملة', 'volunteer', 'campaign'] },
    garden: { primaryField: 'استدامة', specialties: ['بيئة', 'أوقاف', 'زراعة'], keywords: ['وقف', 'بيئي', 'اخضر', 'sustainability', 'environment', 'waqf'] },
    paper: { primaryField: 'إغاثة', specialties: ['تبرعات', 'رعاية', 'مساعدات'], keywords: ['تبرع', 'اغاثي', 'داعم', 'donation', 'relief', 'care'] },
    sunset: { primaryField: 'أسرة وطفولة', specialties: ['رعاية الأيتام', 'الأسرة', 'الطفولة'], keywords: ['ايتام', 'اطفال', 'اسر', 'family', 'children', 'orphans'] },
    ocean: { primaryField: 'مياه وسقيا', specialties: ['سقيا', 'آبار', 'خدمات أساسية'], keywords: ['ماء', 'بئر', 'water', 'well'] },
    clay: { primaryField: 'تراث وثقافة', specialties: ['تراث', 'ثقافة', 'مكتبات'], keywords: ['ثقافي', 'تراثي', 'culture', 'heritage', 'library'] },
    mono: { primaryField: 'حوكمة', specialties: ['مؤسسات مانحة', 'أوقاف', 'مجالس'], keywords: ['حوكمة', 'مانح', 'governance', 'foundation', 'grant'] },
    blush: { primaryField: 'صحة ورعاية', specialties: ['صحة المرأة', 'مرضى', 'رعاية صحية'], keywords: ['صحي', 'مريض', 'health', 'patients', 'women'] },
    lime: { primaryField: 'شباب ورياضة', specialties: ['شباب', 'أندية', 'تمكين الشباب'], keywords: ['شبابي', 'رياضي', 'youth', 'sports', 'club'] },
    dunes: { primaryField: 'تنمية ريفية', specialties: ['قرى', 'خدمات ميدانية'], keywords: ['صحراء', 'بادية', 'ميداني', 'rural', 'field'] },
    sea: { primaryField: 'بيئة بحرية', specialties: ['شواطئ', 'حماية البيئة'], keywords: ['بحر', 'نظافة', 'marine', 'environment'] },
    citynight: { primaryField: 'شباب ومجتمع', specialties: ['فعاليات', 'تطوع'], keywords: ['مدينة', 'حي', 'youth', 'community'] },
    palms: { primaryField: 'أوقاف وزراعة', specialties: ['أوقاف', 'استدامة'], keywords: ['نخل', 'وقف', 'غرس', 'endowment', 'farm'] },
    sadu: { primaryField: 'تراث وثقافة', specialties: ['حرف', 'أسر منتجة'], keywords: ['سدو', 'تراث', 'heritage', 'craft'] },
    stone: { primaryField: 'ترميم وإسكان', specialties: ['إسكان', 'ترميم منازل'], keywords: ['بناء', 'سكن', 'housing', 'restoration'] },
    alula: { primaryField: 'تراث وثقافة', specialties: ['آثار', 'سياحة ثقافية'], keywords: ['العلا', 'تراث', 'آثار', 'alula', 'heritage'] },
    asirfog: { primaryField: 'بيئة وتنمية', specialties: ['حماية البيئة', 'تنمية ريفية'], keywords: ['عسير', 'غابات', 'تشجير', 'asir', 'forest'] },
    rawasheen: { primaryField: 'تراث وثقافة', specialties: ['ترميم', 'حفظ التراث'], keywords: ['جدة', 'البلد', 'رواشين', 'jeddah', 'heritage'] },
    qatt: { primaryField: 'تراث وثقافة', specialties: ['حرف', 'تمكين المرأة', 'أسر منتجة'], keywords: ['القط', 'عسير', 'تراث', 'asir', 'heritage'] },
    ahsa: { primaryField: 'زراعة وأوقاف', specialties: ['أوقاف زراعية', 'تنمية محلية'], keywords: ['الاحساء', 'نخيل', 'وقف', 'ahsa', 'farm'] },
    marble: { primaryField: 'حوكمة وأوقاف', specialties: ['أوقاف', 'استشارات قانونية'], keywords: ['رخام', 'وقف', 'قانون', 'legal'] },
    mizan: { primaryField: 'حقوق ومساعدة قانونية', specialties: ['مساعدة قانونية', 'حقوق'], keywords: ['ميزان', 'عدل', 'حقوق', 'legal aid'] },
  },
};

export function normalizeTemplateSearch(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('en').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

// Require every query word to match; prioritize names, then specialties, then synonyms.
// This is local indexed matching, not a generative AI request or a profession questionnaire.
export function searchCreationTemplates(templates: CreationTemplate[], query: string): CreationTemplate[] {
  const normalized = normalizeTemplateSearch(query);
  if (!normalized) return templates;
  const tokens = normalized.split(' ');
  const rank = (template: CreationTemplate) => {
    const metadata = template.search;
    const fields = [
      { value: normalizeTemplateSearch(template.name), weight: 100 },
      { value: normalizeTemplateSearch(metadata.primaryField), weight: 50 },
      ...metadata.specialties.map(value => ({ value: normalizeTemplateSearch(value), weight: 40 })),
      ...metadata.keywords.map(value => ({ value: normalizeTemplateSearch(value), weight: 25 })),
    ];
    if (!tokens.every(token => fields.some(field => field.value.includes(token)))) return 0;
    return tokens.reduce((total, token) => total + Math.max(...fields.map(field => field.value === token ? field.weight * 2 : field.value.includes(token) ? field.weight : 0)), 0)
      + (fields[0].value === normalized ? 200 : 0);
  };
  return templates.map((template, index) => ({ template, index, score: rank(template) }))
    .filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.index - b.index).map(item => item.template);
}
