export type JourneyKind = 'standard';

export const journeyPath = (_kind: JourneyKind = 'standard', page = '') => `/${page}`;

export const journeyCopy = {
  standard: {
    nameLabel: 'اسم الصفحة', identityTitle: 'عرّف بنفسك أو بجهتك',
    identityDescription: 'تظهر هذه البيانات في صفحتك.', bioLabel: 'نبذة تعريفية',
    bioPlaceholder: 'سطر أو سطران عنك أو عن خدماتك',
    selectionDescription: 'اختر ما تود البدء به ليظهر في صفحتك.',
    startLabel: 'ابدأ إنشاء صفحتك', homeLabel: 'عنوان — الرئيسية',
  },
} as const;
