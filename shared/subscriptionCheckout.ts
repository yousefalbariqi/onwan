// Checkout presentation policy. Pricing and entitlement logic remain in the
// existing plans/account/cart services. No provider is configured yet.
export type SubscriptionPlanPrice = { plan: string; priceSar: number | null; discountPercent: number | null };

export function subscriptionPlanTotal(plans: SubscriptionPlanPrice[], plan: 'annual' | 'monthly') {
  const info = plans.find(item => item.plan === plan);
  const price = info?.priceSar;
  return price != null && Number.isFinite(price) && price >= 0
    ? Math.round(Math.max(0, price - Math.round(price * (info?.discountPercent ?? 0)) / 100) * 100) / 100 : null;
}

export function subscriptionCheckoutPolicy(plans: SubscriptionPlanPrice[]) {
  const listPrice = plans.find(item => item.plan === 'annual')?.priceSar ?? null;
  const total = subscriptionPlanTotal(plans, 'annual');
  return {
    plan: 'annual' as const, currency: 'SAR' as const, months: 12,
    listPrice, total, monthlyEquivalent: total === null ? null : Math.round(total / 12 * 100) / 100,
    taxIncluded: true, renewal: 'automatic' as const, renewalEnabled: false,
    manualPublication: false, paymentConfigured: false, methods: [] as { id: string; label: string }[],
    features: [
      'إنشاء صفحة عنوان وتخصيصها بالكامل', 'تعديل محتوى الصفحة في أي وقت',
      'إضافة الروابط والصور والملفات ومقاطع الفيديو', 'استخدام القوالب والتصاميم المتاحة',
      'تخصيص الألوان والخطوط والخلفيات والأزرار', 'مشاركة الصفحة باستخدام رابطها الخاص',
      'معاينة الصفحة قبل النشر', 'اشتراك لمدة سنة كاملة',
    ],
  };
}
