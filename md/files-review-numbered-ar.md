> هذه قائمة القرار الأصلية بأرقام ثابتة؛ بعض المسارات دُمجت أو نُقلت. راجع سجل التنظيم أدناه لمعرفة الوجهة الحالية.

# قائمة الملفات المرقمة لاتخاذ قرار الحذف أو الدمج

هذه قائمة عمل: **لا تعني أن كل مقترح حذف آمن تلقائيًا**. لم يحدث حذف أو دمج في هذه الخطوة. الأرقام ثابتة لهذه النسخة؛ يمكن أن تقول «احذف F0001، ادمج F0002 مع F0003».

الوصف في الوثائق مأخوذ من العناوين المقروءة، وفي معظم ملفات الكود من المسار والامتداد فقط؛ لم تُراجع وظيفة كل ملف أو ارتباطاته مراجعة كاملة. ملفات الأسرار والاعتماديات ومخرجات البناء مستثناة.

**الترتيب الأسرع:** ابدأ بالوثائق، ثم المخرجات، ثم نراجع الكود. احتفاظ = له غرض واضح. دمج = تجميع مقترح يحتاج مقارنة المحتوى. أرشفة = دليل قديم نخرجه من مرجع العمل الحالي دون فقده. مراجعة = لا قرار حذف قبل تتبع الاستخدام.

## مجموعات الدمج المقترحة

- رحلة إنشاء الصفحة: وثائق creation-journey وcreation-email-save وcreation-account-completion؛ افصل القرار الحالي للشات عن التاريخ السابق.
- مراجعات التصميم القديم: creation-start-design-qa وcreation-templates-design-qa وinline-editor-design-qa وdesign-qa؛ تصلح للأرشفة أو التجميع مع إبقاء الصور المرتبطة.
- الدفع: PAYMENT_GO_LIVE وsubscription-checkout وmanual-publication-launch وpaddle-fulfillment؛ تجمع تحت مرجع دفع واحد بأقسام منفصلة للمزود والرحلة والحالة. لا تدمجها باعتبارها تكرارًا مطابقًا.
- متابعة التقييم: ملفات assessment-evidence النصية في سجل قرارات واحد، مع إبقاء سجلات الاختبارات الخام.


## 01 — الوثائق والتقارير

| الرقم | الملف | الوصف | اقتراحي | السبب أو ما يلزم قبل القرار | قرارك |
|---|---|---|---|---|---|
| F0001 | [ATTRIBUTIONS.md](ATTRIBUTIONS.md) | نسب الأعمال والمكتبات إلى أصحابها | احتفاظ | قد يتضمن نسبًا مطلوبًا؛ ليس تقريرًا تجريبيًا. | رُوجعت إمكانية الحذف؛ أُبقي حتى توثيق بديل لإشعار الترخيص |
| F0002 | [CLAUDE.md](../CLAUDE.md) | تعليمات المشروع والبنية ومراجع العمل | احتفاظ ومراجعة | تعليمات تشغيل؛ لا يدمج عشوائيًا مع تقرير المنتج. | اختُصر لتعليمات المساعد وروابط المراجع مع حفظ قيود العمل والبيانات |
| F0003 | `CLOUDFLARE_DEPLOY.md` | إعداد نشر Cloudflare وربط الخدمات | احتفاظ | مرجع التشغيل والنشر. | حُذف الدليل بقرار المستخدم؛ إعدادات النشر والكود باقية |
| F0004 | [MEDIA_LIMITS.md](MEDIA_LIMITS.md) | Media limits — owner decisions, 25 Oct 2026 | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | أُبقي وطُوبق مع ثوابت الكود؛ فُصل الإدخال المحلي والرفع النهائي والحصة |
| F0005 | [MOBILE_IMPROVEMENTS.md](assessment-follow-up.md#mobile-history) | سجل تحسينات تجربة الجوال | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | فُرز: السجل التاريخي إلى المتابعة والبنود غير المغلقة إلى التحسينات |
| F0006 | [PARTNER_SALES.md](PARTNER_SALES.md) | مسارا بيع الشريك | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | أُبقي وحُدّث: فُصل الطلب المباشر والإحالة والعمولة؛ لا تحقق حي |
| F0007 | [PAYMENT_GO_LIVE.md](payments-guide.md) | الانتقال من الدفع التجريبي إلى الدفع الحقيقي | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | — |
| F0008 | [README.md](../README.md) | تعريف المشروع وخطوات تشغيله | احتفاظ | اجعله مدخلًا مختصرًا يشير إلى الوثائق الأخرى. | — |
| F0009 | [SECURITY_NOTES.md](SECURITY_NOTES.md) | ملاحظات المصادقة ومسائل أمنية مفتوحة | احتفاظ | انقل القرار عند حسمه ولا تحذف المسألة لمجرد قدمها. | أُبقي وصف الدخول؛ فُصلت التحسينات والملاحظات التاريخية |
| F0010 | [VIDEO_STORAGE_SETUP.md](MEDIA_LIMITS.md#video-storage-setup) | Background video uploads | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | دُمج إعداد الفيديو في مرجع الوسائط وحُذف المصدر بعد نسخة استرجاع |
| F0011 | `artifacts/creation-start/verification.md` | مراجعة شاشة اختيار النوع | أرشفة مع الأدلة | مراجعة مؤرخة؛ لا دليل هنا على اكتمال معالجة كل نتائجها. | حُذف سجل الشاشة القديم بقرار المستخدم؛ لم يُدمج محتواه |
| F0012 | `artifacts/creation-templates/verification.md` | مراجعة تحسين اختيار القوالب | أرشفة مع الأدلة | مراجعة مؤرخة؛ لا دليل هنا على اكتمال معالجة كل نتائجها. | حُذف سجل الشاشة القديم بقرار المستخدم؛ لم يُدمج محتواه |
| F0013 | `artifacts/inline-editor/verification.md` | ترتيب محرر الصفحة | أرشفة مع الأدلة | مراجعة مؤرخة؛ لا دليل هنا على اكتمال معالجة كل نتائجها. | حُذف سجل الشاشة القديم بقرار المستخدم؛ لم يُدمج محتواه |
| F0014 | `artifacts/paddle-sandbox/verification.md` | اختبار Paddle Sandbox — 2026-11-23 | أرشفة مع الأدلة | مراجعة مؤرخة؛ لا دليل هنا على اكتمال معالجة كل نتائجها. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0015 | `artifacts/verification-code/verification.md` | فحص إدخال رمز التحقق | أرشفة مع الأدلة | مراجعة مؤرخة؛ لا دليل هنا على اكتمال معالجة كل نتائجها. | حُذف سجل الشاشة القديم بقرار المستخدم؛ لم يُدمج محتواه |
| F0016 | `build/README.md` | This folder contains the built output assets for the worker "onwan-local-db-probe" generated at 2026 | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | حُذف الوصف القديم غير المستخدم؛ لم تمس مخرجات البناء الأخرى |
| F0017 | `design-qa.md` | Email save screen — design QA | دمج أو أرشفة | مراجعة تصميم؛ قارنها بالرحلة الحالية قبل اعتمادها. | حُذف بقرار المستخدم؛ لم تُحذف أدلة audit أو صورها |
| F0018 | [docs/assessment-evidence/current-journey-review.md](assessment-follow-up.md#source-2) | الفرق بين الرحلة الحالية وبقايا القديمة | دمج | مع بقية قرارات متابعة التقييم؛ حافظ على تاريخ الملاحظة. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0019 | [docs/assessment-evidence/follow-up.md](assessment-follow-up.md#source-1) | قرار إخفاء الجمعيات ونتيجة اختبار 8 | دمج | ضمن سجل قرارات واختبارات واحد. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0020 | [docs/assessment-evidence/signup-test-scope-ar.md](assessment-follow-up.md#source-3) | تصنيف الاختبارات القديمة والمشتركة | دمج | ضمن سجل متابعة التقييم مع تحديث النتائج. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0021 | `docs/audit-2026-11-23/README.md` | مراجعة محرر عنوان مقابل Linktree — 23 نوفمبر 2026 | أرشفة مع الأدلة | مراجعة مؤرخة؛ لا دليل هنا على اكتمال معالجة كل نتائجها. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0022 | `docs/audit-2026-11-26-mobile/FINAL.md` | مراجعة واجهات المستفيد من الجوال | أرشفة مع الأدلة | مراجعة مؤرخة؛ لا دليل هنا على اكتمال معالجة كل نتائجها. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0023 | `docs/audit-2026-11-26-mobile/OPERATIONAL.md` | اختبار تشغيلي فعلي — 26 نوفمبر 2026 | أرشفة مع الأدلة | مراجعة مؤرخة؛ لا دليل هنا على اكتمال معالجة كل نتائجها. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0024 | `docs/audit-2026-11-26-mobile/README.md` | مراجعة عنوان من الجوال — 26 نوفمبر 2026 | أرشفة مع الأدلة | مراجعة مؤرخة؛ لا دليل هنا على اكتمال معالجة كل نتائجها. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0025 | [docs/creation-account-completion.md](creation-guide.md#source-4) | إكمال الحساب بعد التصميم | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | أُبقي ووُحّد ووُصف حسب الشات الحالي |
| F0026 | [docs/creation-email-save.md](creation-guide.md#source-3) | حفظ بداية الصفحة بالبريد | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | أُبقي ووُحّد ووُصف حسب الشات الحالي |
| F0027 | [docs/creation-journey-phase-one.md](creation-guide.md) | رحلة الإنشاء قبل التسجيل — المرحلة الأولى | دمج | ضمن مرجع إنشاء واحد مع فصل القديم عن الحالي. | حُذف الشرح القديم بقرار المستخدم؛ كود التطبيق لم يُحذف |
| F0028 | [docs/creation-journey-phase-two.md](creation-guide.md) | اختيار التصاميم وتجربة التعديل — المرحلة الثانية | دمج | ضمن مرجع إنشاء واحد مع فصل القديم عن الحالي. | حُذف الشرح القديم بقرار المستخدم؛ كود التطبيق لم يُحذف |
| F0029 | `docs/creation-start-design-qa.md` | Phase one — creation category screen | دمج أو أرشفة | مراجعة تصميم؛ قارنها بالرحلة الحالية قبل اعتمادها. | حُذف بقرار المستخدم؛ لم تُحذف أدلة audit أو صورها |
| F0030 | `docs/creation-templates-design-qa.md` | Phase two — live template selection | دمج أو أرشفة | مراجعة تصميم؛ قارنها بالرحلة الحالية قبل اعتمادها. | حُذف بقرار المستخدم؛ لم تُحذف أدلة audit أو صورها |
| F0031 | [docs/customer-journeys.md](creation-guide.md) | توحيد مسار عنوان الرسمي والجمعيات | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | حُذف الشرح القديم بقرار المستخدم؛ المرجع الحالي رحلة الشات |
| F0032 | [docs/editor-persistence.md](editor-persistence.md) | Revision-safe editor saves | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | أُبقي وحُدّث وفق المحرر الحالي؛ أُزيلت أمثلة الجمعيات وعروض السعر القديمة |
| F0033 | `docs/file-cleanup-inventory-ar.md` | الجرد الأول غير المرقم | مرشح للحذف | هذه القائمة المرقمة تحل مكانه بعد اعتمادها. | حُذف الجرد الأول بقرار المستخدم؛ القائمة المرقمة هي المرجع |
| F0034 | [docs/google-wallet.md](google-wallet.md) | Google Wallet | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | أُبقي وحُدّث؛ 3 اختبارات محلية ناجحة، ولا تحقق جهاز أو إصدار حي |
| F0035 | [docs/inline-editor-architecture.md](editor-persistence.md) | مراجعة البنية قبل المرحلة الثالثة | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | دُمجت الأجزاء المفيدة في مرجع الحفظ وحُذف وصف التجربة والمتقدم القديم |
| F0036 | `docs/inline-editor-design-qa.md` | Phase three — inline page editing | دمج أو أرشفة | مراجعة تصميم؛ قارنها بالرحلة الحالية قبل اعتمادها. | حُذف بقرار المستخدم؛ لم تُحذف أدلة audit أو صورها |
| F0037 | [docs/manual-publication-launch.md](payments-guide.md) | إطلاق عنوان بالنشر قبل السداد | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | حُذف شرحه: مسار غير مستخدم بقرار المستخدم؛ الكود لم يُعدّل |
| F0038 | `docs/onwan-marketing-product-reference-ar.md` | - [ ] تحديد مسار التطوير لهذا الأسبوع. | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | حُذف المرجع بقرار المستخدم المعدل؛ سجل tests.txt باقٍ |
| F0039 | [docs/paddle-fulfillment.md](payments-guide.md) | تأكيد الدفع وتفعيل الصفحة — Sandbox | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | حُذف الشرح بقرار المستخدم؛ كود Paddle لم يُعدّل |
| F0040 | [docs/subscription-checkout.md](payments-guide.md) | الاشتراك السنوي والدفع والنشر | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | حُذف شرح الشاشة السنوية القديمة بقرار المستخدم؛ كود الدفع لم يتغير |
| F0041 | [docs/theme-library-plan.md](theme-library-plan.md) | Theme library — first review round | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | حُدّث واختُصر للمصدر الحالي؛ أزيلت خطة 8 ثم 96 القديمة |
| F0042 | [docs/username-review.md](improvements.md#improve-name) | مراجعة إدارة أسماء الصفحات | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | نُقل المقترح إلى التحسينات؛ مؤجل والتنفيذ الكامل غير متحقق |
| F0043 | docs/visual-report/onwan-engineering-full-ar.mdx (حُذف بقرار المستخدم) | التقرير النصي الهندسي الموسع | احتفاظ وتحديث | النتائج فيه تاريخية؛ أضف الإصلاحات اللاحقة. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0044 | `guidelines/Guidelines.md` | General guidelines | احتفاظ ومراجعة | عنوانه يوضح غرضًا؛ لم تثبت مطابقة محتواه للكود الحالي. | حُذف القالب غير المستخدم بعد فحص الكود وإعدادات الأدوات |

## 02 — واجهة التطبيق

| الرقم | الملف | الوصف | اقتراحي | السبب أو ما يلزم قبل القرار | قرارك |
|---|---|---|---|---|---|
| F0045 | [src/app/App.tsx](../src/app/App.tsx) | كود واجهة — App | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0046 | [src/app/admin/AdminApp.tsx](../src/app/admin/AdminApp.tsx) | كود واجهة — AdminApp | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0047 | [src/app/admin/CustomerDetail.tsx](../src/app/admin/CustomerDetail.tsx) | كود واجهة — CustomerDetail | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0048 | [src/app/admin/Customers.tsx](../src/app/admin/Customers.tsx) | كود واجهة — Customers | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0049 | [src/app/admin/DataView.tsx](../src/app/admin/DataView.tsx) | كود واجهة — DataView | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0050 | [src/app/admin/GiftPages.tsx](../src/app/admin/GiftPages.tsx) | كود واجهة — GiftPages | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0051 | [src/app/admin/Home.tsx](../src/app/admin/Home.tsx) | كود واجهة — Home | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0052 | [src/app/admin/Partners.tsx](../src/app/admin/Partners.tsx) | كود واجهة — Partners | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0053 | [src/app/admin/Queues.tsx](../src/app/admin/Queues.tsx) | كود واجهة — Queues | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0054 | [src/app/admin/Services.tsx](../src/app/admin/Services.tsx) | كود واجهة — Services | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0055 | [src/app/admin/Settings.tsx](../src/app/admin/Settings.tsx) | كود واجهة — Settings | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0056 | [src/app/admin/StaffPageEditor.tsx](../src/app/admin/StaffPageEditor.tsx) | كود واجهة — StaffPageEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0057 | [src/app/admin/Subscriptions.tsx](../src/app/admin/Subscriptions.tsx) | كود واجهة — Subscriptions | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0058 | [src/app/admin/adminApi.ts](../src/app/admin/adminApi.ts) | كود واجهة — adminApi | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0059 | [src/app/admin/ui.tsx](../src/app/admin/ui.tsx) | كود واجهة — ui | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0060 | [src/app/components/AccountEntry.tsx](../src/app/components/AccountEntry.tsx) | كود واجهة — AccountEntry | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0061 | [src/app/components/AccountPanel.tsx](../src/app/components/AccountPanel.tsx) | كود واجهة — AccountPanel | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0062 | [src/app/components/AccountServices.tsx](../src/app/components/AccountServices.tsx) | كود واجهة — AccountServices | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0063 | [src/app/components/AuthLayout.tsx](../src/app/components/AuthLayout.tsx) | كود واجهة — AuthLayout | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0064 | [src/app/components/AuthModal.tsx](../src/app/components/AuthModal.tsx) | كود واجهة — AuthModal | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0065 | [src/app/components/AutoSaveStatus.tsx](../src/app/components/AutoSaveStatus.tsx) | كود واجهة — AutoSaveStatus | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0066 | [src/app/components/BackgroundSettings.tsx](../src/app/components/BackgroundSettings.tsx) | كود واجهة — BackgroundSettings | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0067 | [src/app/components/BannerCropSheet.tsx](../src/app/components/BannerCropSheet.tsx) | كود واجهة — BannerCropSheet | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0068 | [src/app/components/BrandFooter.tsx](../src/app/components/BrandFooter.tsx) | كود واجهة — BrandFooter | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0069 | [src/app/components/ChatLinkSheet.tsx](../src/app/components/ChatLinkSheet.tsx) | كود واجهة — ChatLinkSheet | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0070 | [src/app/components/CreationCategoryArt.tsx](../src/app/components/CreationCategoryArt.tsx) | كود واجهة — CreationCategoryArt | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0071 | [src/app/components/CreationInlineTemplates.tsx](../src/app/components/CreationInlineTemplates.tsx) | كود واجهة — CreationInlineTemplates | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0072 | [src/app/components/DesignServiceSheet.tsx](../src/app/components/DesignServiceSheet.tsx) | كود واجهة — DesignServiceSheet | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0073 | [src/app/components/EditorAssistant.tsx](../src/app/components/EditorAssistant.tsx) | كود واجهة — EditorAssistant | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0074 | [src/app/components/EditorWelcome.tsx](../src/app/components/EditorWelcome.tsx) | كود واجهة — EditorWelcome | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0075 | [src/app/components/EmailVerifyChip.tsx](../src/app/components/EmailVerifyChip.tsx) | كود واجهة — EmailVerifyChip | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0076 | [src/app/components/FormattedText.tsx](../src/app/components/FormattedText.tsx) | كود واجهة — FormattedText | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0077 | [src/app/components/FormattingTextarea.tsx](../src/app/components/FormattingTextarea.tsx) | كود واجهة — FormattingTextarea | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0078 | [src/app/components/HeaderEditor.tsx](../src/app/components/HeaderEditor.tsx) | كود واجهة — HeaderEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0079 | [src/app/components/ImageCropper.tsx](../src/app/components/ImageCropper.tsx) | كود واجهة — ImageCropper | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0080 | [src/app/components/InlinePageEditor.tsx](../src/app/components/InlinePageEditor.tsx) | كود واجهة — InlinePageEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0081 | [src/app/components/JourneyGate.tsx](../src/app/components/JourneyGate.tsx) | كود واجهة — JourneyGate | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0082 | [src/app/components/LegalLayout.tsx](../src/app/components/LegalLayout.tsx) | كود واجهة — LegalLayout | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0083 | [src/app/components/LinkAppearanceEditor.tsx](../src/app/components/LinkAppearanceEditor.tsx) | كود واجهة — LinkAppearanceEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0084 | [src/app/components/LinkEditor.tsx](../src/app/components/LinkEditor.tsx) | كود واجهة — LinkEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0085 | [src/app/components/ManualPaymentNotice.tsx](../src/app/components/ManualPaymentNotice.tsx) | كود واجهة — ManualPaymentNotice | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0086 | [src/app/components/MobileHeaderEditor.tsx](../src/app/components/MobileHeaderEditor.tsx) | كود واجهة — MobileHeaderEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0087 | [src/app/components/OnwanLogo.tsx](../src/app/components/OnwanLogo.tsx) | كود واجهة — OnwanLogo | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0088 | `src/app/components/PaddlePaymentResult.tsx` | كود واجهة — PaddlePaymentResult | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف تكامل Paddle التجريبي بقرار المستخدم B2 |
| F0089 | `src/app/components/PaddleSandboxCheckout.tsx` | كود واجهة — PaddleSandboxCheckout | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف تكامل Paddle التجريبي بقرار المستخدم B2 |
| F0090 | [src/app/components/PagePreview.tsx](../src/app/components/PagePreview.tsx) | كود واجهة — PagePreview | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0091 | [src/app/components/PageView.tsx](../src/app/components/PageView.tsx) | كود واجهة — PageView | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0092 | [src/app/components/PasswordInput.tsx](../src/app/components/PasswordInput.tsx) | كود واجهة — PasswordInput | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0093 | [src/app/components/PaySheet.tsx](../src/app/components/PaySheet.tsx) | كود واجهة — PaySheet | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0094 | [src/app/components/PhonePreview.tsx](../src/app/components/PhonePreview.tsx) | كود واجهة — PhonePreview | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0095 | [src/app/components/PrelaunchTools.tsx](../src/app/components/PrelaunchTools.tsx) | كود واجهة — PrelaunchTools | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0096 | [src/app/components/PreviewContinue.tsx](../src/app/components/PreviewContinue.tsx) | كود واجهة — PreviewContinue | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0097 | [src/app/components/ProfileImageControls.tsx](../src/app/components/ProfileImageControls.tsx) | كود واجهة — ProfileImageControls | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0098 | [src/app/components/ProfileImageDisplay.tsx](../src/app/components/ProfileImageDisplay.tsx) | كود واجهة — ProfileImageDisplay | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0099 | [src/app/components/ProfileImageSheet.tsx](../src/app/components/ProfileImageSheet.tsx) | كود واجهة — ProfileImageSheet | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0100 | [src/app/components/QRCodeDisplay.tsx](../src/app/components/QRCodeDisplay.tsx) | كود واجهة — QRCodeDisplay | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0101 | [src/app/components/QuoteReceivedNotice.tsx](../src/app/components/QuoteReceivedNotice.tsx) | كود واجهة — QuoteReceivedNotice | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0102 | [src/app/components/SectionLayout.tsx](../src/app/components/SectionLayout.tsx) | كود واجهة — SectionLayout | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0103 | [src/app/components/SiteFooter.tsx](../src/app/components/SiteFooter.tsx) | كود واجهة — SiteFooter | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0104 | [src/app/components/SocialIcons.tsx](../src/app/components/SocialIcons.tsx) | كود واجهة — SocialIcons | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0105 | [src/app/components/StyleEditor.tsx](../src/app/components/StyleEditor.tsx) | كود واجهة — StyleEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0106 | [src/app/components/SubscriptionBadge.tsx](../src/app/components/SubscriptionBadge.tsx) | كود واجهة — SubscriptionBadge | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0107 | [src/app/components/SuperOnwanIcon.tsx](../src/app/components/SuperOnwanIcon.tsx) | كود واجهة — SuperOnwanIcon | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0108 | [src/app/components/TemporaryPasswordGate.tsx](../src/app/components/TemporaryPasswordGate.tsx) | كود واجهة — TemporaryPasswordGate | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0109 | [src/app/components/ThemeSelector.tsx](../src/app/components/ThemeSelector.tsx) | كود واجهة — ThemeSelector | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0110 | [src/app/components/VerificationCodeInput.tsx](../src/app/components/VerificationCodeInput.tsx) | كود واجهة — VerificationCodeInput | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0111 | [src/app/components/VideoBackground.tsx](../src/app/components/VideoBackground.tsx) | كود واجهة — VideoBackground | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0112 | [src/app/components/VideoBlock.tsx](../src/app/components/VideoBlock.tsx) | كود واجهة — VideoBlock | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0113 | [src/app/components/VideoWallpaperEditor.tsx](../src/app/components/VideoWallpaperEditor.tsx) | كود واجهة — VideoWallpaperEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0114 | [src/app/components/WallpaperEditor.tsx](../src/app/components/WallpaperEditor.tsx) | كود واجهة — WallpaperEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0115 | [src/app/components/WallpaperImage.tsx](../src/app/components/WallpaperImage.tsx) | كود واجهة — WallpaperImage | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0116 | [src/app/components/backgroundSettings.css](../src/app/components/backgroundSettings.css) | تنسيق واجهة — backgroundSettings | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0117 | [src/app/components/figma/ImageWithFallback.tsx](../src/app/components/figma/ImageWithFallback.tsx) | كود واجهة — ImageWithFallback | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0118 | [src/app/components/inlinePageEditor.css](../src/app/components/inlinePageEditor.css) | تنسيق واجهة — inlinePageEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0119 | [src/app/components/ios.tsx](../src/app/components/ios.tsx) | كود واجهة — ios | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0120 | [src/app/components/mobileContent.css](../src/app/components/mobileContent.css) | تنسيق واجهة — mobileContent | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0121 | [src/app/components/mobileHeaderEditor.css](../src/app/components/mobileHeaderEditor.css) | تنسيق واجهة — mobileHeaderEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0122 | [src/app/components/pageComposition.css](../src/app/components/pageComposition.css) | تنسيق واجهة — pageComposition | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0123 | [src/app/components/ui/accordion.tsx](../src/app/components/ui/accordion.tsx) | كود واجهة — accordion | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0124 | [src/app/components/ui/alert-dialog.tsx](../src/app/components/ui/alert-dialog.tsx) | كود واجهة — alert-dialog | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0125 | [src/app/components/ui/alert.tsx](../src/app/components/ui/alert.tsx) | كود واجهة — alert | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0126 | [src/app/components/ui/aspect-ratio.tsx](../src/app/components/ui/aspect-ratio.tsx) | كود واجهة — aspect-ratio | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0127 | [src/app/components/ui/avatar.tsx](../src/app/components/ui/avatar.tsx) | كود واجهة — avatar | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0128 | [src/app/components/ui/badge.tsx](../src/app/components/ui/badge.tsx) | كود واجهة — badge | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0129 | [src/app/components/ui/breadcrumb.tsx](../src/app/components/ui/breadcrumb.tsx) | كود واجهة — breadcrumb | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0130 | [src/app/components/ui/button.tsx](../src/app/components/ui/button.tsx) | كود واجهة — button | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0131 | [src/app/components/ui/calendar.tsx](../src/app/components/ui/calendar.tsx) | كود واجهة — calendar | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0132 | [src/app/components/ui/card.tsx](../src/app/components/ui/card.tsx) | كود واجهة — card | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0133 | [src/app/components/ui/carousel.tsx](../src/app/components/ui/carousel.tsx) | كود واجهة — carousel | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0134 | [src/app/components/ui/chart.tsx](../src/app/components/ui/chart.tsx) | كود واجهة — chart | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0135 | [src/app/components/ui/checkbox.tsx](../src/app/components/ui/checkbox.tsx) | كود واجهة — checkbox | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0136 | [src/app/components/ui/collapsible.tsx](../src/app/components/ui/collapsible.tsx) | كود واجهة — collapsible | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0137 | [src/app/components/ui/command.tsx](../src/app/components/ui/command.tsx) | كود واجهة — command | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0138 | [src/app/components/ui/context-menu.tsx](../src/app/components/ui/context-menu.tsx) | كود واجهة — context-menu | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0139 | [src/app/components/ui/dialog.tsx](../src/app/components/ui/dialog.tsx) | كود واجهة — dialog | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0140 | [src/app/components/ui/drawer.tsx](../src/app/components/ui/drawer.tsx) | كود واجهة — drawer | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0141 | [src/app/components/ui/dropdown-menu.tsx](../src/app/components/ui/dropdown-menu.tsx) | كود واجهة — dropdown-menu | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0142 | [src/app/components/ui/form.tsx](../src/app/components/ui/form.tsx) | كود واجهة — form | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0143 | [src/app/components/ui/hover-card.tsx](../src/app/components/ui/hover-card.tsx) | كود واجهة — hover-card | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0144 | [src/app/components/ui/input-otp.tsx](../src/app/components/ui/input-otp.tsx) | كود واجهة — input-otp | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0145 | [src/app/components/ui/input.tsx](../src/app/components/ui/input.tsx) | كود واجهة — input | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0146 | [src/app/components/ui/label.tsx](../src/app/components/ui/label.tsx) | كود واجهة — label | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0147 | [src/app/components/ui/menubar.tsx](../src/app/components/ui/menubar.tsx) | كود واجهة — menubar | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0148 | [src/app/components/ui/navigation-menu.tsx](../src/app/components/ui/navigation-menu.tsx) | كود واجهة — navigation-menu | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0149 | [src/app/components/ui/pagination.tsx](../src/app/components/ui/pagination.tsx) | كود واجهة — pagination | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0150 | [src/app/components/ui/popover.tsx](../src/app/components/ui/popover.tsx) | كود واجهة — popover | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0151 | [src/app/components/ui/progress.tsx](../src/app/components/ui/progress.tsx) | كود واجهة — progress | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0152 | [src/app/components/ui/radio-group.tsx](../src/app/components/ui/radio-group.tsx) | كود واجهة — radio-group | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0153 | [src/app/components/ui/resizable.tsx](../src/app/components/ui/resizable.tsx) | كود واجهة — resizable | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0154 | [src/app/components/ui/scroll-area.tsx](../src/app/components/ui/scroll-area.tsx) | كود واجهة — scroll-area | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0155 | [src/app/components/ui/select.tsx](../src/app/components/ui/select.tsx) | كود واجهة — select | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0156 | [src/app/components/ui/separator.tsx](../src/app/components/ui/separator.tsx) | كود واجهة — separator | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0157 | [src/app/components/ui/sheet.tsx](../src/app/components/ui/sheet.tsx) | كود واجهة — sheet | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0158 | [src/app/components/ui/sidebar.tsx](../src/app/components/ui/sidebar.tsx) | كود واجهة — sidebar | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0159 | [src/app/components/ui/skeleton.tsx](../src/app/components/ui/skeleton.tsx) | كود واجهة — skeleton | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0160 | [src/app/components/ui/slider.tsx](../src/app/components/ui/slider.tsx) | كود واجهة — slider | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0161 | [src/app/components/ui/sonner.tsx](../src/app/components/ui/sonner.tsx) | كود واجهة — sonner | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0162 | [src/app/components/ui/switch.tsx](../src/app/components/ui/switch.tsx) | كود واجهة — switch | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0163 | [src/app/components/ui/table.tsx](../src/app/components/ui/table.tsx) | كود واجهة — table | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0164 | [src/app/components/ui/tabs.tsx](../src/app/components/ui/tabs.tsx) | كود واجهة — tabs | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0165 | [src/app/components/ui/textarea.tsx](../src/app/components/ui/textarea.tsx) | كود واجهة — textarea | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0166 | [src/app/components/ui/toggle-group.tsx](../src/app/components/ui/toggle-group.tsx) | كود واجهة — toggle-group | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0167 | [src/app/components/ui/toggle.tsx](../src/app/components/ui/toggle.tsx) | كود واجهة — toggle | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0168 | [src/app/components/ui/tooltip.tsx](../src/app/components/ui/tooltip.tsx) | كود واجهة — tooltip | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0169 | [src/app/components/ui/use-mobile.ts](../src/app/components/ui/use-mobile.ts) | كود واجهة — use-mobile | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0170 | [src/app/components/ui/utils.ts](../src/app/components/ui/utils.ts) | كود واجهة — utils | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0171 | [src/app/context/PageContext.tsx](../src/app/context/PageContext.tsx) | كود واجهة — PageContext | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0172 | [src/app/lib/api.ts](../src/app/lib/api.ts) | كود واجهة — api | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0173 | [src/app/lib/arabicSlug.ts](../src/app/lib/arabicSlug.ts) | كود واجهة — arabicSlug | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0174 | [src/app/lib/brandIcons.ts](../src/app/lib/brandIcons.ts) | كود واجهة — brandIcons | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0175 | [src/app/lib/buttonSizes.ts](../src/app/lib/buttonSizes.ts) | كود واجهة — buttonSizes | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0176 | [src/app/lib/chatAccounts.ts](../src/app/lib/chatAccounts.ts) | كود واجهة — chatAccounts | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0177 | [src/app/lib/compressImage.ts](../src/app/lib/compressImage.ts) | كود واجهة — compressImage | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0178 | [src/app/lib/creationCloud.ts](../src/app/lib/creationCloud.ts) | كود واجهة — creationCloud | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0179 | [src/app/lib/creationDraftSource.ts](../src/app/lib/creationDraftSource.ts) | كود واجهة — creationDraftSource | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0180 | [src/app/lib/creationStart.ts](../src/app/lib/creationStart.ts) | كود واجهة — creationStart | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0181 | [src/app/lib/creationTemplateSearch.ts](../src/app/lib/creationTemplateSearch.ts) | كود واجهة — creationTemplateSearch | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0182 | [src/app/lib/creationTemplates.ts](../src/app/lib/creationTemplates.ts) | كود واجهة — creationTemplates | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0183 | [src/app/lib/digits.ts](../src/app/lib/digits.ts) | كود واجهة — digits | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0184 | [src/app/lib/draftRecovery.ts](../src/app/lib/draftRecovery.ts) | كود واجهة — draftRecovery | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0185 | [src/app/lib/edgeColors.tsx](../src/app/lib/edgeColors.tsx) | كود واجهة — edgeColors | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0186 | [src/app/lib/editorPreview.ts](../src/app/lib/editorPreview.ts) | كود واجهة — editorPreview | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0187 | [src/app/lib/fontUpload.ts](../src/app/lib/fontUpload.ts) | كود واجهة — fontUpload | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0188 | [src/app/lib/fonts.ts](../src/app/lib/fonts.ts) | كود واجهة — fonts | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0189 | [src/app/lib/imageTransparency.ts](../src/app/lib/imageTransparency.ts) | كود واجهة — imageTransparency | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0190 | [src/app/lib/inlinePanelMotion.ts](../src/app/lib/inlinePanelMotion.ts) | كود واجهة — inlinePanelMotion | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0191 | [src/app/lib/journey.ts](../src/app/lib/journey.ts) | كود واجهة — journey | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0192 | [src/app/lib/journeyOnboarding.ts](../src/app/lib/journeyOnboarding.ts) | كود واجهة — journeyOnboarding | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0193 | [src/app/lib/launchFlags.ts](../src/app/lib/launchFlags.ts) | كود واجهة — launchFlags | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0194 | [src/app/lib/linkGuess.ts](../src/app/lib/linkGuess.ts) | كود واجهة — linkGuess | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0195 | [src/app/lib/linkIcons.tsx](../src/app/lib/linkIcons.tsx) | كود واجهة — linkIcons | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0196 | [src/app/lib/linkSuggestions.ts](../src/app/lib/linkSuggestions.ts) | كود واجهة — linkSuggestions | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0197 | [src/app/lib/mediaUpload.ts](../src/app/lib/mediaUpload.ts) | كود واجهة — mediaUpload | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0198 | [src/app/lib/officialDocuments.ts](../src/app/lib/officialDocuments.ts) | كود واجهة — officialDocuments | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0199 | [src/app/lib/onboardingSelection.ts](../src/app/lib/onboardingSelection.ts) | كود واجهة — onboardingSelection | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0200 | `src/app/lib/paddleSandbox.ts` | كود واجهة — paddleSandbox | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف تكامل Paddle التجريبي بقرار المستخدم B2 |
| F0201 | [src/app/lib/pageDesign.ts](../src/app/lib/pageDesign.ts) | كود واجهة — pageDesign | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0202 | [src/app/lib/readableColors.ts](../src/app/lib/readableColors.ts) | كود واجهة — readableColors | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0203 | [src/app/lib/saveImage.ts](../src/app/lib/saveImage.ts) | كود واجهة — saveImage | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0204 | [src/app/lib/session.ts](../src/app/lib/session.ts) | كود واجهة — session | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0205 | [src/app/lib/site.ts](../src/app/lib/site.ts) | كود واجهة — site | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0206 | [src/app/lib/subscriptionPrices.ts](../src/app/lib/subscriptionPrices.ts) | كود واجهة — subscriptionPrices | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0207 | [src/app/lib/turnstile.tsx](../src/app/lib/turnstile.tsx) | كود واجهة — turnstile | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0208 | [src/app/lib/useAuthSuccess.ts](../src/app/lib/useAuthSuccess.ts) | كود واجهة — useAuthSuccess | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0209 | [src/app/lib/vcard.ts](../src/app/lib/vcard.ts) | كود واجهة — vcard | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0210 | [src/app/lib/videoUpload.ts](../src/app/lib/videoUpload.ts) | كود واجهة — videoUpload | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0211 | [src/app/lib/walletArtwork.ts](../src/app/lib/walletArtwork.ts) | كود واجهة — walletArtwork | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0212 | [src/app/lib/wallpaperTint.ts](../src/app/lib/wallpaperTint.ts) | كود واجهة — wallpaperTint | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0213 | [src/app/lib/wallpaperVariants.ts](../src/app/lib/wallpaperVariants.ts) | كود واجهة — wallpaperVariants | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0214 | [src/app/pages/Builder.tsx](../src/app/pages/Builder.tsx) | كود واجهة — Builder | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0215 | [src/app/pages/CreationAccount.tsx](../src/app/pages/CreationAccount.tsx) | كود واجهة — CreationAccount | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0216 | [src/app/pages/CreationChat.tsx](../src/app/pages/CreationChat.tsx) | كود واجهة — CreationChat | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0217 | [src/app/pages/CreationEmailSave.tsx](../src/app/pages/CreationEmailSave.tsx) | كود واجهة — CreationEmailSave | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0218 | [src/app/pages/CreationFullView.tsx](../src/app/pages/CreationFullView.tsx) | كود واجهة — CreationFullView | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0219 | [src/app/pages/CreationProfile.tsx](../src/app/pages/CreationProfile.tsx) | كود واجهة — CreationProfile | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0220 | [src/app/pages/CreationStart.tsx](../src/app/pages/CreationStart.tsx) | كود واجهة — CreationStart | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0221 | [src/app/pages/CreationTemplates.tsx](../src/app/pages/CreationTemplates.tsx) | كود واجهة — CreationTemplates | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0222 | [src/app/pages/CreationTrialEditor.tsx](../src/app/pages/CreationTrialEditor.tsx) | كود واجهة — CreationTrialEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0223 | [src/app/pages/GiftClaim.tsx](../src/app/pages/GiftClaim.tsx) | كود واجهة — GiftClaim | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0224 | [src/app/pages/HeaderLab.tsx](../src/app/pages/HeaderLab.tsx) | كود واجهة — HeaderLab | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0225 | [src/app/pages/JourneyBuilder.tsx](../src/app/pages/JourneyBuilder.tsx) | كود واجهة — JourneyBuilder | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0226 | [src/app/pages/JourneyLanding.tsx](../src/app/pages/JourneyLanding.tsx) | كود واجهة — JourneyLanding | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0227 | [src/app/pages/JourneyOnboarding.tsx](../src/app/pages/JourneyOnboarding.tsx) | كود واجهة — JourneyOnboarding | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0228 | [src/app/pages/Landing.tsx](../src/app/pages/Landing.tsx) | كود واجهة — Landing | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0229 | [src/app/pages/Login.tsx](../src/app/pages/Login.tsx) | كود واجهة — Login | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0230 | [src/app/pages/PaymentResult.tsx](../src/app/pages/PaymentResult.tsx) | كود واجهة — PaymentResult | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0231 | [src/app/pages/PlanSelection.tsx](../src/app/pages/PlanSelection.tsx) | كود واجهة — PlanSelection | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0232 | [src/app/pages/PublicPage.tsx](../src/app/pages/PublicPage.tsx) | كود واجهة — PublicPage | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0233 | [src/app/pages/Renewal.tsx](../src/app/pages/Renewal.tsx) | كود واجهة — Renewal | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0234 | [src/app/pages/ResetPassword.tsx](../src/app/pages/ResetPassword.tsx) | كود واجهة — ResetPassword | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0235 | [src/app/pages/SceneLab.tsx](../src/app/pages/SceneLab.tsx) | كود واجهة — SceneLab | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0236 | [src/app/pages/Signup.tsx](../src/app/pages/Signup.tsx) | كود واجهة — Signup | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0237 | [src/app/pages/SiteLegal.tsx](../src/app/pages/SiteLegal.tsx) | كود واجهة — SiteLegal | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0238 | [src/app/pages/StandardJourney.tsx](../src/app/pages/StandardJourney.tsx) | كود واجهة — StandardJourney | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0239 | [src/app/pages/SubscriptionCheckout.tsx](../src/app/pages/SubscriptionCheckout.tsx) | كود واجهة — SubscriptionCheckout | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0240 | [src/app/pages/ThemePreview.tsx](../src/app/pages/ThemePreview.tsx) | كود واجهة — ThemePreview | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0241 | [src/app/partner/PartnerOrderEditor.tsx](../src/app/partner/PartnerOrderEditor.tsx) | كود واجهة — PartnerOrderEditor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0242 | [src/app/partner/PartnerPortal.tsx](../src/app/partner/PartnerPortal.tsx) | كود واجهة — PartnerPortal | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0243 | [src/app/partner/PartnerPublic.tsx](../src/app/partner/PartnerPublic.tsx) | كود واجهة — PartnerPublic | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0244 | [src/app/partner/PartnerSale.tsx](../src/app/partner/PartnerSale.tsx) | كود واجهة — PartnerSale | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0245 | [src/app/partner/PartnerStorefront.tsx](../src/app/partner/PartnerStorefront.tsx) | كود واجهة — PartnerStorefront | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0246 | [src/app/partner/partnerApi.ts](../src/app/partner/partnerApi.ts) | كود واجهة — partnerApi | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0247 | [src/app/routes.tsx](../src/app/routes.tsx) | كود واجهة — routes | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0248 | [src/app/utils/colorExtractor.ts](../src/app/utils/colorExtractor.ts) | كود واجهة — colorExtractor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0249 | [src/main.tsx](../src/main.tsx) | كود واجهة — main | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0250 | [src/styles/creation-chat.css](../src/styles/creation-chat.css) | تنسيق واجهة — creation-chat | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0251 | [src/styles/creation-email-save.css](../src/styles/creation-email-save.css) | تنسيق واجهة — creation-email-save | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0252 | [src/styles/creation-full-view.css](../src/styles/creation-full-view.css) | تنسيق واجهة — creation-full-view | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0253 | [src/styles/creation-start.css](../src/styles/creation-start.css) | تنسيق واجهة — creation-start | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0254 | [src/styles/creation-templates.css](../src/styles/creation-templates.css) | تنسيق واجهة — creation-templates | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0255 | [src/styles/creation-trial.css](../src/styles/creation-trial.css) | تنسيق واجهة — creation-trial | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | حُذف B3: يتيم بلا مستورد؛ نسخة في _backup-cleanup-B3 |
| F0256 | [src/styles/fonts.css](../src/styles/fonts.css) | تنسيق واجهة — fonts | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0257 | [src/styles/index.css](../src/styles/index.css) | تنسيق واجهة — index | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0258 | [src/styles/landing-gallery.css](../src/styles/landing-gallery.css) | تنسيق واجهة — landing-gallery | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0259 | [src/styles/pay-sheet.css](../src/styles/pay-sheet.css) | تنسيق واجهة — pay-sheet | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0260 | [src/styles/subscription-checkout.css](../src/styles/subscription-checkout.css) | تنسيق واجهة — subscription-checkout | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0261 | [src/styles/tailwind.css](../src/styles/tailwind.css) | تنسيق واجهة — tailwind | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0262 | [src/styles/theme.css](../src/styles/theme.css) | تنسيق واجهة — theme | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0263 | [src/styles/verification-code.css](../src/styles/verification-code.css) | تنسيق واجهة — verification-code | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |

## 03 — الخادم والقواعد المشتركة

| الرقم | الملف | الوصف | اقتراحي | السبب أو ما يلزم قبل القرار | قرارك |
|---|---|---|---|---|---|
| F0264 | [api/_lib/account.ts](../api/_lib/account.ts) | كود خادم أو قاعدة مشتركة — account | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0265 | [api/_lib/accountActions.ts](../api/_lib/accountActions.ts) | كود خادم أو قاعدة مشتركة — accountActions | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0266 | [api/_lib/admin.ts](../api/_lib/admin.ts) | كود خادم أو قاعدة مشتركة — admin | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0267 | [api/_lib/adminPartners.ts](../api/_lib/adminPartners.ts) | كود خادم أو قاعدة مشتركة — adminPartners | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0268 | [api/_lib/adminServices.ts](../api/_lib/adminServices.ts) | كود خادم أو قاعدة مشتركة — adminServices | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0269 | [api/_lib/alerts.ts](../api/_lib/alerts.ts) | كود خادم أو قاعدة مشتركة — alerts | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0270 | [api/_lib/auth.ts](../api/_lib/auth.ts) | كود خادم أو قاعدة مشتركة — auth | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0271 | [api/_lib/cartPayment.ts](../api/_lib/cartPayment.ts) | كود خادم أو قاعدة مشتركة — cartPayment | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0272 | [api/_lib/creationDraft.ts](../api/_lib/creationDraft.ts) | كود خادم أو قاعدة مشتركة — creationDraft | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0273 | [api/_lib/db.ts](../api/_lib/db.ts) | كود خادم أو قاعدة مشتركة — db | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0274 | [api/_lib/demoPrices.ts](../api/_lib/demoPrices.ts) | كود خادم أو قاعدة مشتركة — demoPrices | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0275 | [api/_lib/domains.ts](../api/_lib/domains.ts) | كود خادم أو قاعدة مشتركة — domains | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0276 | [api/_lib/email.ts](../api/_lib/email.ts) | كود خادم أو قاعدة مشتركة — email | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0277 | [api/_lib/freeCode.ts](../api/_lib/freeCode.ts) | كود خادم أو قاعدة مشتركة — freeCode | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0278 | [api/_lib/geidea.ts](../api/_lib/geidea.ts) | كود خادم أو قاعدة مشتركة — geidea | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0279 | [api/_lib/gifts.ts](../api/_lib/gifts.ts) | كود خادم أو قاعدة مشتركة — gifts | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0280 | [api/_lib/googleWallet.ts](../api/_lib/googleWallet.ts) | كود خادم أو قاعدة مشتركة — googleWallet | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0281 | [api/_lib/http.ts](../api/_lib/http.ts) | كود خادم أو قاعدة مشتركة — http | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0282 | [api/_lib/loginGuard.ts](../api/_lib/loginGuard.ts) | كود خادم أو قاعدة مشتركة — loginGuard | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0283 | [api/_lib/manualPublication.ts](../api/_lib/manualPublication.ts) | كود خادم أو قاعدة مشتركة — manualPublication | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0284 | [api/_lib/mediaCleanup.ts](../api/_lib/mediaCleanup.ts) | كود خادم أو قاعدة مشتركة — mediaCleanup | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0285 | [api/_lib/mediaReferences.ts](../api/_lib/mediaReferences.ts) | كود خادم أو قاعدة مشتركة — mediaReferences | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0286 | [api/_lib/mediaUploadLimits.ts](../api/_lib/mediaUploadLimits.ts) | كود خادم أو قاعدة مشتركة — mediaUploadLimits | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0287 | [api/_lib/otp.ts](../api/_lib/otp.ts) | كود خادم أو قاعدة مشتركة — otp | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0288 | [api/_lib/paddle.ts](../api/_lib/paddle.ts) | كود خادم أو قاعدة مشتركة — paddle | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | محذوف مسبقًا ضمن B2 (Paddle) |
| F0289 | [api/_lib/paddleCheckout.ts](../api/_lib/paddleCheckout.ts) | كود خادم أو قاعدة مشتركة — paddleCheckout | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | محذوف مسبقًا ضمن B2 (Paddle) |
| F0290 | [api/_lib/paddleFulfillment.ts](../api/_lib/paddleFulfillment.ts) | كود خادم أو قاعدة مشتركة — paddleFulfillment | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | محذوف مسبقًا ضمن B2 (Paddle) |
| F0291 | [api/_lib/page.ts](../api/_lib/page.ts) | كود خادم أو قاعدة مشتركة — page | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0292 | [api/_lib/pageDraft.ts](../api/_lib/pageDraft.ts) | كود خادم أو قاعدة مشتركة — pageDraft | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0293 | [api/_lib/pageMutation.ts](../api/_lib/pageMutation.ts) | كود خادم أو قاعدة مشتركة — pageMutation | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0294 | [api/_lib/partner.ts](../api/_lib/partner.ts) | كود خادم أو قاعدة مشتركة — partner | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0295 | [api/_lib/partnerReferral.ts](../api/_lib/partnerReferral.ts) | كود خادم أو قاعدة مشتركة — partnerReferral | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0296 | [api/_lib/password.ts](../api/_lib/password.ts) | كود خادم أو قاعدة مشتركة — password | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0297 | [api/_lib/publicCache.ts](../api/_lib/publicCache.ts) | كود خادم أو قاعدة مشتركة — publicCache | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0298 | [api/_lib/retention.ts](../api/_lib/retention.ts) | كود خادم أو قاعدة مشتركة — retention | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0299 | [api/_lib/runtime.ts](../api/_lib/runtime.ts) | كود خادم أو قاعدة مشتركة — runtime | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0300 | [api/_lib/serverTiming.ts](../api/_lib/serverTiming.ts) | كود خادم أو قاعدة مشتركة — serverTiming | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0301 | [api/_lib/services.ts](../api/_lib/services.ts) | كود خادم أو قاعدة مشتركة — services | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0302 | [api/_lib/session.ts](../api/_lib/session.ts) | كود خادم أو قاعدة مشتركة — session | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0303 | [api/_lib/storageQuota.ts](../api/_lib/storageQuota.ts) | كود خادم أو قاعدة مشتركة — storageQuota | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0304 | [api/_lib/stream.ts](../api/_lib/stream.ts) | كود خادم أو قاعدة مشتركة — stream | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0305 | [api/_lib/streamCleanup.ts](../api/_lib/streamCleanup.ts) | كود خادم أو قاعدة مشتركة — streamCleanup | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0306 | [api/_lib/turnstile.ts](../api/_lib/turnstile.ts) | كود خادم أو قاعدة مشتركة — turnstile | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0307 | [api/_lib/username.ts](../api/_lib/username.ts) | كود خادم أو قاعدة مشتركة — username | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0308 | [api/_lib/videoOwnership.ts](../api/_lib/videoOwnership.ts) | كود خادم أو قاعدة مشتركة — videoOwnership | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0309 | [api/_lib/visitRollup.ts](../api/_lib/visitRollup.ts) | كود خادم أو قاعدة مشتركة — visitRollup | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0310 | [api/_lib/wallet/artwork.ts](../api/_lib/wallet/artwork.ts) | كود خادم أو قاعدة مشتركة — artwork | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0311 | [api/_lib/wallet/images.ts](../api/_lib/wallet/images.ts) | كود خادم أو قاعدة مشتركة — images | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0312 | [api/_lib/wallet/mark.ts](../api/_lib/wallet/mark.ts) | كود خادم أو قاعدة مشتركة — mark | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0313 | [api/_lib/wallet/pass.ts](../api/_lib/wallet/pass.ts) | كود خادم أو قاعدة مشتركة — pass | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0314 | [api/_lib/wallet/qrStrip.ts](../api/_lib/wallet/qrStrip.ts) | كود خادم أو قاعدة مشتركة — qrStrip | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0315 | [api/account.ts](../api/account.ts) | كود خادم أو قاعدة مشتركة — account | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0316 | [api/admin.ts](../api/admin.ts) | كود خادم أو قاعدة مشتركة — admin | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0317 | [api/ai/bio.ts](../api/ai/bio.ts) | كود خادم أو قاعدة مشتركة — bio | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0318 | [api/ai/editor.ts](../api/ai/editor.ts) | كود خادم أو قاعدة مشتركة — editor | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0319 | [api/auth/creation-email.ts](../api/auth/creation-email.ts) | كود خادم أو قاعدة مشتركة — creation-email | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0320 | [api/auth/email-code.ts](../api/auth/email-code.ts) | كود خادم أو قاعدة مشتركة — email-code | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0321 | [api/auth/login.ts](../api/auth/login.ts) | كود خادم أو قاعدة مشتركة — login | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0322 | [api/auth/reset-password.ts](../api/auth/reset-password.ts) | كود خادم أو قاعدة مشتركة — reset-password | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0323 | [api/auth/signup.ts](../api/auth/signup.ts) | كود خادم أو قاعدة مشتركة — signup | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0324 | [api/creation-draft.ts](../api/creation-draft.ts) | كود خادم أو قاعدة مشتركة — creation-draft | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0325 | [api/geidea/callback.ts](../api/geidea/callback.ts) | كود خادم أو قاعدة مشتركة — callback | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0326 | [api/gift.ts](../api/gift.ts) | كود خادم أو قاعدة مشتركة — gift | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0327 | [api/google-wallet.ts](../api/google-wallet.ts) | كود خادم أو قاعدة مشتركة — google-wallet | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0328 | [api/media-upload.ts](../api/media-upload.ts) | كود خادم أو قاعدة مشتركة — media-upload | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0329 | [api/paddle/webhook.ts](../api/paddle/webhook.ts) | كود خادم أو قاعدة مشتركة — webhook | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | محذوف مسبقًا ضمن B2 (Paddle) |
| F0330 | [api/page/me.ts](../api/page/me.ts) | كود خادم أو قاعدة مشتركة — me | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0331 | [api/partner.ts](../api/partner.ts) | كود خادم أو قاعدة مشتركة — partner | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0332 | [api/public-page.ts](../api/public-page.ts) | كود خادم أو قاعدة مشتركة — public-page | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0333 | [api/report.ts](../api/report.ts) | كود خادم أو قاعدة مشتركة — report | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0334 | [api/stream-video.ts](../api/stream-video.ts) | كود خادم أو قاعدة مشتركة — stream-video | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0335 | [api/tsconfig.json](../api/tsconfig.json) | كود خادم أو قاعدة مشتركة — tsconfig | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | أُبقي: إعداد يعتمد عليه check:worker |
| F0336 | [api/username/check.ts](../api/username/check.ts) | كود خادم أو قاعدة مشتركة — check | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0337 | [api/video-upload.ts](../api/video-upload.ts) | كود خادم أو قاعدة مشتركة — video-upload | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0338 | [api/wallet-pass.ts](../api/wallet-pass.ts) | كود خادم أو قاعدة مشتركة — wallet-pass | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0339 | [shared/accountRules.ts](../shared/accountRules.ts) | كود خادم أو قاعدة مشتركة — accountRules | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0340 | [shared/contentNavigation.ts](../shared/contentNavigation.ts) | كود خادم أو قاعدة مشتركة — contentNavigation | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0341 | [shared/fileSignatures.ts](../shared/fileSignatures.ts) | كود خادم أو قاعدة مشتركة — fileSignatures | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0342 | [shared/linkSections.ts](../shared/linkSections.ts) | كود خادم أو قاعدة مشتركة — linkSections | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0343 | [shared/pageTransfer.ts](../shared/pageTransfer.ts) | كود خادم أو قاعدة مشتركة — pageTransfer | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0344 | [shared/planPrices.ts](../shared/planPrices.ts) | كود خادم أو قاعدة مشتركة — planPrices | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0345 | [shared/subscriptionCheckout.ts](../shared/subscriptionCheckout.ts) | كود خادم أو قاعدة مشتركة — subscriptionCheckout | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0346 | [shared/textFormatting.ts](../shared/textFormatting.ts) | كود خادم أو قاعدة مشتركة — textFormatting | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0347 | [shared/videoSources.ts](../shared/videoSources.ts) | كود خادم أو قاعدة مشتركة — videoSources | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0348 | [shared/walletGeometry.ts](../shared/walletGeometry.ts) | كود خادم أو قاعدة مشتركة — walletGeometry | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0349 | [shared/walletPalette.ts](../shared/walletPalette.ts) | كود خادم أو قاعدة مشتركة — walletPalette | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0350 | [worker/index.ts](../worker/index.ts) | كود خادم أو قاعدة مشتركة — index | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | — |
| F0351 | [worker/tsconfig.json](../worker/tsconfig.json) | كود خادم أو قاعدة مشتركة — tsconfig | مراجعة قبل الحذف | الوصف من المسار؛ يلزم تتبع الاستيرادات والمسارات والاختبارات. | أُبقي: إعداد يعتمد عليه check:worker |

## 04 — الاختبارات

| الرقم | الملف | الوصف | اقتراحي | السبب أو ما يلزم قبل القرار | قرارك |
|---|---|---|---|---|---|
| F0352 | [tests/background-settings.test.cjs](../tests/background-settings.test.cjs) | اختبار آلي: background-settings | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0353 | [tests/content-autosave.test.cjs](../tests/content-autosave.test.cjs) | اختبار آلي: content-autosave | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0354 | [tests/content-navigation.test.cjs](../tests/content-navigation.test.cjs) | اختبار آلي: content-navigation | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0355 | [tests/creation-account.test.cjs](../tests/creation-account.test.cjs) | اختبار آلي: creation-account | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0356 | [tests/creation-email.test.cjs](../tests/creation-email.test.cjs) | اختبار آلي: creation-email | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0357 | [tests/creation-start.test.cjs](../tests/creation-start.test.cjs) | اختبار آلي: creation-start | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي وحُدّث ليطابق المنتج الحالي |
| F0358 | [tests/creation-templates.test.cjs](../tests/creation-templates.test.cjs) | اختبار آلي: creation-templates | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي وحُدّث ليطابق المنتج الحالي |
| F0359 | [tests/editor-media.test.cjs](../tests/editor-media.test.cjs) | اختبار آلي: editor-media | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0360 | [tests/editor-persistence.test.cjs](../tests/editor-persistence.test.cjs) | اختبار آلي: editor-persistence | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي وحُدّث ليطابق المنتج الحالي |
| F0361 | [tests/editor-preview.test.cjs](../tests/editor-preview.test.cjs) | اختبار آلي: editor-preview | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0362 | [tests/google-wallet.test.cjs](../tests/google-wallet.test.cjs) | اختبار آلي: google-wallet | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0363 | [tests/header-editor.test.cjs](../tests/header-editor.test.cjs) | اختبار آلي: header-editor | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0364 | [tests/inline-editor.test.cjs](../tests/inline-editor.test.cjs) | اختبار آلي: inline-editor | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي وحُدّث ليطابق المنتج الحالي |
| F0365 | [tests/journey-flow.test.cjs](../tests/journey-flow.test.cjs) | اختبار آلي: journey-flow | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0366 | [tests/link-suggestions.test.cjs](../tests/link-suggestions.test.cjs) | اختبار آلي: link-suggestions | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0367 | [tests/manual-publication.integration.cjs](../tests/manual-publication.integration.cjs) | اختبار آلي: manual-publication | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | محذوف مسبقًا (B1/B2) |
| F0368 | [tests/manual-publication.test.cjs](../tests/manual-publication.test.cjs) | اختبار آلي: manual-publication | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0369 | [tests/media-controls.integration.cjs](../tests/media-controls.integration.cjs) | اختبار آلي: media-controls | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار تكامل يحتاج قاعدة محلية |
| F0370 | [tests/otp-concurrency.test.cjs](../tests/otp-concurrency.test.cjs) | اختبار آلي: otp-concurrency | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0371 | [tests/paddle-fulfillment.test.cjs](../tests/paddle-fulfillment.test.cjs) | اختبار آلي: paddle-fulfillment | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | محذوف مسبقًا (B1/B2) |
| F0372 | [tests/paddle-sandbox.test.cjs](../tests/paddle-sandbox.test.cjs) | اختبار آلي: paddle-sandbox | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | محذوف مسبقًا (B1/B2) |
| F0373 | [tests/page-content.test.cjs](../tests/page-content.test.cjs) | اختبار آلي: page-content | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0374 | [tests/page-revisions.integration.cjs](../tests/page-revisions.integration.cjs) | اختبار آلي: page-revisions | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار تكامل يحتاج قاعدة محلية |
| F0375 | [tests/pdf-upload.test.cjs](../tests/pdf-upload.test.cjs) | اختبار آلي: pdf-upload | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0376 | [tests/phone-preview.test.cjs](../tests/phone-preview.test.cjs) | اختبار آلي: phone-preview | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0377 | [tests/profile-logo-layout.test.cjs](../tests/profile-logo-layout.test.cjs) | اختبار آلي: profile-logo-layout | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0378 | [tests/session-revocation.test.cjs](../tests/session-revocation.test.cjs) | اختبار آلي: session-revocation | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0379 | [tests/sharing-panel.test.cjs](../tests/sharing-panel.test.cjs) | اختبار آلي: sharing-panel | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0380 | [tests/subscription-checkout.test.cjs](../tests/subscription-checkout.test.cjs) | اختبار آلي: subscription-checkout | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0381 | [tests/text-formatting.test.cjs](../tests/text-formatting.test.cjs) | اختبار آلي: text-formatting | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0382 | [tests/vcard.test.cjs](../tests/vcard.test.cjs) | اختبار آلي: vcard | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي وحُدّث ليطابق المنتج الحالي |
| F0383 | [tests/verification-code-input.test.cjs](../tests/verification-code-input.test.cjs) | اختبار آلي: verification-code-input | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0384 | [tests/wallet-design.test.cjs](../tests/wallet-design.test.cjs) | اختبار آلي: wallet-design | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0385 | [tests/wallpaper-variants.test.cjs](../tests/wallpaper-variants.test.cjs) | اختبار آلي: wallpaper-variants | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0386 | [tests/worker-runtime.test.cjs](../tests/worker-runtime.test.cjs) | اختبار آلي: worker-runtime | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |
| F0387 | [tests/worker.test.cjs](../tests/worker.test.cjs) | اختبار آلي: worker | مراجعة نطاقه | حدد هل يفحص الحالي أو السابق أو خدمة مشتركة؛ القدم لا يلغي أهميته. | أُبقي: اختبار يعمل |

## 05 — قاعدة البيانات

| الرقم | الملف | الوصف | اقتراحي | السبب أو ما يلزم قبل القرار | قرارك |
|---|---|---|---|---|---|
| F0388 | [database/allow-single-character-usernames.sql](../database/allow-single-character-usernames.sql) | ملف قاعدة بيانات: allow-single-character-usernames | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0389 | [database/onwan-schema.sql](../database/onwan-schema.sql) | ملف قاعدة بيانات: onwan-schema | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0390 | [database/phase1-migration.sql](../database/phase1-migration.sql) | ملف قاعدة بيانات: phase1-migration | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0391 | [database/phase10-discounts.sql](../database/phase10-discounts.sql) | ملف قاعدة بيانات: phase10-discounts | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0392 | [database/phase11-custom-domains.sql](../database/phase11-custom-domains.sql) | ملف قاعدة بيانات: phase11-custom-domains | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0393 | [database/phase12-renewals.sql](../database/phase12-renewals.sql) | ملف قاعدة بيانات: phase12-renewals | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0394 | [database/phase13-link-icons.sql](../database/phase13-link-icons.sql) | ملف قاعدة بيانات: phase13-link-icons | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0395 | [database/phase14-link-display.sql](../database/phase14-link-display.sql) | ملف قاعدة بيانات: phase14-link-display | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0396 | [database/phase15-rls-lockdown.sql](../database/phase15-rls-lockdown.sql) | ملف قاعدة بيانات: phase15-rls-lockdown | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0397 | [database/phase16-partner-order-drafts.sql](../database/phase16-partner-order-drafts.sql) | ملف قاعدة بيانات: phase16-partner-order-drafts | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0398 | [database/phase16-partner-referrals.sql](../database/phase16-partner-referrals.sql) | ملف قاعدة بيانات: phase16-partner-referrals | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0399 | [database/phase17-partner-subdomains.sql](../database/phase17-partner-subdomains.sql) | ملف قاعدة بيانات: phase17-partner-subdomains | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0400 | [database/phase18-temporary-passwords.sql](../database/phase18-temporary-passwords.sql) | ملف قاعدة بيانات: phase18-temporary-passwords | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0401 | [database/phase19-media-cleanup.sql](../database/phase19-media-cleanup.sql) | ملف قاعدة بيانات: phase19-media-cleanup | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0402 | [database/phase2-link-files.sql](../database/phase2-link-files.sql) | ملف قاعدة بيانات: phase2-link-files | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0403 | [database/phase20-drafts-and-save-limit.sql](../database/phase20-drafts-and-save-limit.sql) | ملف قاعدة بيانات: phase20-drafts-and-save-limit | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0404 | [database/phase21-limits-and-visits.sql](../database/phase21-limits-and-visits.sql) | ملف قاعدة بيانات: phase21-limits-and-visits | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0405 | [database/phase22-media-controls.sql](../database/phase22-media-controls.sql) | ملف قاعدة بيانات: phase22-media-controls | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0406 | [database/phase23-plan-prices.sql](../database/phase23-plan-prices.sql) | ملف قاعدة بيانات: phase23-plan-prices | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0407 | [database/phase24-nonprofit-host.sql](../database/phase24-nonprofit-host.sql) | ملف قاعدة بيانات: phase24-nonprofit-host | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0408 | [database/phase25-nonprofit-requests.sql](../database/phase25-nonprofit-requests.sql) | ملف قاعدة بيانات: phase25-nonprofit-requests | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0409 | [database/phase26-session-revocation.sql](../database/phase26-session-revocation.sql) | ملف قاعدة بيانات: phase26-session-revocation | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0410 | [database/phase27-nonprofit-suggested-username.sql](../database/phase27-nonprofit-suggested-username.sql) | ملف قاعدة بيانات: phase27-nonprofit-suggested-username | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0411 | [database/phase28-page-templates.sql](../database/phase28-page-templates.sql) | ملف قاعدة بيانات: phase28-page-templates | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0412 | [database/phase29-nonprofit-admin.sql](../database/phase29-nonprofit-admin.sql) | ملف قاعدة بيانات: phase29-nonprofit-admin | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0413 | [database/phase3-file-category.sql](../database/phase3-file-category.sql) | ملف قاعدة بيانات: phase3-file-category | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0414 | [database/phase30-page-revisions.sql](../database/phase30-page-revisions.sql) | ملف قاعدة بيانات: phase30-page-revisions | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0415 | [database/phase31-nonprofit-creation-starts.sql](../database/phase31-nonprofit-creation-starts.sql) | ملف قاعدة بيانات: phase31-nonprofit-creation-starts | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0416 | [database/phase32-creation-email-drafts.sql](../database/phase32-creation-email-drafts.sql) | ملف قاعدة بيانات: phase32-creation-email-drafts | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0417 | [database/phase33-creation-account-completion.sql](../database/phase33-creation-account-completion.sql) | ملف قاعدة بيانات: phase33-creation-account-completion | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0418 | [database/phase34-annual-checkout-price.sql](../database/phase34-annual-checkout-price.sql) | ملف قاعدة بيانات: phase34-annual-checkout-price | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0419 | [database/phase35-manual-publication.sql](../database/phase35-manual-publication.sql) | ملف قاعدة بيانات: phase35-manual-publication | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0420 | [database/phase36-paddle-fulfillment.sql](../database/phase36-paddle-fulfillment.sql) | ملف قاعدة بيانات: phase36-paddle-fulfillment | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0421 | [database/phase37-geidea-checkout.sql](../database/phase37-geidea-checkout.sql) | ملف قاعدة بيانات: phase37-geidea-checkout | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0422 | [database/phase4-email-otp.sql](../database/phase4-email-otp.sql) | ملف قاعدة بيانات: phase4-email-otp | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0423 | [database/phase41-functionality.sql](../database/phase41-functionality.sql) | ملف قاعدة بيانات: phase41-functionality | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0424 | [database/phase42-passwordless-signup.sql](../database/phase42-passwordless-signup.sql) | ملف قاعدة بيانات: phase42-passwordless-signup | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0425 | [database/phase43-free-trial.sql](../database/phase43-free-trial.sql) | ملف قاعدة بيانات: phase43-free-trial | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0426 | [database/phase44-monthly-payment.sql](../database/phase44-monthly-payment.sql) | ملف قاعدة بيانات: phase44-monthly-payment | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0427 | [database/phase45-staff-title.sql](../database/phase45-staff-title.sql) | ملف قاعدة بيانات: phase45-staff-title | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0428 | [database/phase46-gift-pages.sql](../database/phase46-gift-pages.sql) | ملف قاعدة بيانات: phase46-gift-pages | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0429 | [database/phase47-ai-bio-limit.sql](../database/phase47-ai-bio-limit.sql) | ملف قاعدة بيانات: phase47-ai-bio-limit | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0430 | [database/phase48-ops-alerts.sql](../database/phase48-ops-alerts.sql) | ملف قاعدة بيانات: phase48-ops-alerts | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0431 | [database/phase49-ai-editor.sql](../database/phase49-ai-editor.sql) | ملف قاعدة بيانات: phase49-ai-editor | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0432 | [database/phase5-onwan-requirements.sql](../database/phase5-onwan-requirements.sql) | ملف قاعدة بيانات: phase5-onwan-requirements | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0433 | [database/phase50-drop-page-templates.sql](../database/phase50-drop-page-templates.sql) | ملف قاعدة بيانات: phase50-drop-page-templates | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0434 | [database/phase6-admin.sql](../database/phase6-admin.sql) | ملف قاعدة بيانات: phase6-admin | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0435 | [database/phase7-partners.sql](../database/phase7-partners.sql) | ملف قاعدة بيانات: phase7-partners | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0436 | [database/phase8-services.sql](../database/phase8-services.sql) | ملف قاعدة بيانات: phase8-services | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0437 | [database/phase9-cart-and-name-hold.sql](../database/phase9-cart-and-name-hold.sql) | ملف قاعدة بيانات: phase9-cart-and-name-hold | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |
| F0438 | [database/wipe-all-users.sql](../database/wipe-all-users.sql) | ملف قاعدة بيانات: wipe-all-users | احتفاظ | قد يلزم لإعداد قاعدة جديدة أو لترحيل قديم؛ بعض الملفات صيانة أو مسح، فلا تشغلها للتنظيف. | — |

## 06 — الصور والأصول المستخدمة في الموقع

| الرقم | الملف | الوصف | اقتراحي | السبب أو ما يلزم قبل القرار | قرارك |
|---|---|---|---|---|---|
| F0439 | [public/.well-known/apple-developer-merchantid-domain-association](../public/.well-known/apple-developer-merchantid-domain-association) | أصل عام للموقع: apple-developer-merchantid-domain-association | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: ملف تحقق Apple Pay تطلبه Apple مباشرة |
| F0440 | [public/apple-wallet-add-en.png](../public/apple-wallet-add-en.png) | أصل عام للموقع: apple-wallet-add-en.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0441 | [public/favicon.png](../public/favicon.png) | أصل عام للموقع: favicon.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0442 | [public/fonts/DGShamael-Regular.ttf](../public/fonts/DGShamael-Regular.ttf) | أصل عام للموقع: DGShamael-Regular.ttf | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0443 | [public/google-wallet-add-ar.svg](../public/google-wallet-add-ar.svg) | أصل عام للموقع: google-wallet-add-ar.svg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0444 | [public/header-lab/icon-tiny.png](../public/header-lab/icon-tiny.png) | أصل عام للموقع: icon-tiny.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0445 | [public/header-lab/logo-color-bg.png](../public/header-lab/logo-color-bg.png) | أصل عام للموقع: logo-color-bg.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0446 | [public/header-lab/logo-padded.png](../public/header-lab/logo-padded.png) | أصل عام للموقع: logo-padded.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0447 | [public/header-lab/logo-square.png](../public/header-lab/logo-square.png) | أصل عام للموقع: logo-square.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0448 | [public/header-lab/logo-tall.png](../public/header-lab/logo-tall.png) | أصل عام للموقع: logo-tall.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0449 | [public/header-lab/logo-white-bg.png](../public/header-lab/logo-white-bg.png) | أصل عام للموقع: logo-white-bg.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0450 | [public/header-lab/logo-wide.png](../public/header-lab/logo-wide.png) | أصل عام للموقع: logo-wide.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0451 | [public/header-lab/photo-landscape.jpg](../public/header-lab/photo-landscape.jpg) | أصل عام للموقع: photo-landscape.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0452 | [public/header-lab/photo-portrait.jpg](../public/header-lab/photo-portrait.jpg) | أصل عام للموقع: photo-portrait.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0453 | [public/header-lab/photo-small.jpg](../public/header-lab/photo-small.jpg) | أصل عام للموقع: photo-small.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0454 | [public/header-lab/photo-square.jpg](../public/header-lab/photo-square.jpg) | أصل عام للموقع: photo-square.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0455 | [public/header-lab/real-logo-full.png](../public/header-lab/real-logo-full.png) | أصل عام للموقع: real-logo-full.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0456 | [public/header-lab/real-logo-mark.png](../public/header-lab/real-logo-mark.png) | أصل عام للموقع: real-logo-mark.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0457 | [public/header-lab/real-logo-white.png](../public/header-lab/real-logo-white.png) | أصل عام للموقع: real-logo-white.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0458 | [public/home/DGShamael-Regular.ttf](../public/home/DGShamael-Regular.ttf) | أصل عام للموقع: DGShamael-Regular.ttf | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0459 | [public/home/b1.jpg](../public/home/b1.jpg) | أصل عام للموقع: b1.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0460 | [public/home/b2.jpg](../public/home/b2.jpg) | أصل عام للموقع: b2.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0461 | [public/home/b3.jpg](../public/home/b3.jpg) | أصل عام للموقع: b3.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0462 | [public/home/b4.jpg](../public/home/b4.jpg) | أصل عام للموقع: b4.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0463 | [public/home/c1.jpg](../public/home/c1.jpg) | أصل عام للموقع: c1.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0464 | [public/home/c2.jpg](../public/home/c2.jpg) | أصل عام للموقع: c2.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0465 | [public/home/c3.jpg](../public/home/c3.jpg) | أصل عام للموقع: c3.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0466 | [public/home/c4.jpg](../public/home/c4.jpg) | أصل عام للموقع: c4.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0467 | [public/home/c5.jpg](../public/home/c5.jpg) | أصل عام للموقع: c5.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0468 | [public/home/c6.jpg](../public/home/c6.jpg) | أصل عام للموقع: c6.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0469 | [public/home/hand.png](../public/home/hand.png) | أصل عام للموقع: hand.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0470 | [public/home/hero-photo.jpg](../public/home/hero-photo.jpg) | أصل عام للموقع: hero-photo.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0471 | [public/home/index.html](../public/home/index.html) | أصل عام للموقع: index.html | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0472 | [public/home/onwan-story.html](../public/home/onwan-story.html) | أصل عام للموقع: onwan-story.html | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0473 | [public/home/page.jpg](../public/home/page.jpg) | أصل عام للموقع: page.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0474 | [public/home/phone-contact-general.webp](../public/home/phone-contact-general.webp) | أصل عام للموقع: phone-contact-general.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0475 | [public/home/phone-media-general.webp](../public/home/phone-media-general.webp) | أصل عام للموقع: phone-media-general.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0476 | [public/home/phone-page-general.webp](../public/home/phone-page-general.webp) | أصل عام للموقع: phone-page-general.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0477 | [public/home/phone-share-general.webp](../public/home/phone-share-general.webp) | أصل عام للموقع: phone-share-general.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0478 | [public/home/q-box.jpg](../public/home/q-box.jpg) | أصل عام للموقع: q-box.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0479 | [public/home/q-card.jpg](../public/home/q-card.jpg) | أصل عام للموقع: q-card.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0480 | [public/home/q-counter.jpg](../public/home/q-counter.jpg) | أصل عام للموقع: q-counter.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0481 | [public/home/q-rollup.jpg](../public/home/q-rollup.jpg) | أصل عام للموقع: q-rollup.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0482 | [public/home/q-talk.jpg](../public/home/q-talk.jpg) | أصل عام للموقع: q-talk.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0483 | [public/home/q-van.jpg](../public/home/q-van.jpg) | أصل عام للموقع: q-van.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0484 | [public/home/qr.png](../public/home/qr.png) | أصل عام للموقع: qr.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0485 | [public/home/s2.mp4](../public/home/s2.mp4) | أصل عام للموقع: s2.mp4 | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0486 | [public/home/save.jpg](../public/home/save.jpg) | أصل عام للموقع: save.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0487 | [public/home/why-cards.png](../public/home/why-cards.png) | أصل عام للموقع: why-cards.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0488 | [public/home/why-links.svg](../public/home/why-links.svg) | أصل عام للموقع: why-links.svg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0489 | [public/home/why-onwan.svg](../public/home/why-onwan.svg) | أصل عام للموقع: why-onwan.svg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0490 | [public/nonprofit/official-docs.png](../public/nonprofit/official-docs.png) | أصل عام للموقع: official-docs.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0491 | [public/nonprofit/phone-contact.webp](../public/nonprofit/phone-contact.webp) | أصل عام للموقع: phone-contact.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | حُذف B4: صورة بلا أي مرجع؛ نسخة في _backup-cleanup-B4-images |
| F0492 | [public/nonprofit/phone-media-transparent.png](../public/nonprofit/phone-media-transparent.png) | أصل عام للموقع: phone-media-transparent.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | حُذف B4: صورة بلا أي مرجع؛ نسخة في _backup-cleanup-B4-images |
| F0493 | [public/nonprofit/phone-media.png](../public/nonprofit/phone-media.png) | أصل عام للموقع: phone-media.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | حُذف B4: صورة بلا أي مرجع؛ نسخة في _backup-cleanup-B4-images |
| F0494 | [public/nonprofit/phone-page.webp](../public/nonprofit/phone-page.webp) | أصل عام للموقع: phone-page.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0495 | [public/nonprofit/phone-wallet.webp](../public/nonprofit/phone-wallet.webp) | أصل عام للموقع: phone-wallet.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | حُذف B4: صورة بلا أي مرجع؛ نسخة في _backup-cleanup-B4-images |
| F0496 | [public/showcase/formal.jpg](../public/showcase/formal.jpg) | أصل عام للموقع: formal.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0497 | [public/showcase/logo.png](../public/showcase/logo.png) | أصل عام للموقع: logo.png | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0498 | [public/showcase/person.jpg](../public/showcase/person.jpg) | أصل عام للموقع: person.jpg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0499 | [public/template-samples/initiative.svg](../public/template-samples/initiative.svg) | أصل عام للموقع: initiative.svg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | حُذف B4: صورة بلا أي مرجع؛ نسخة في _backup-cleanup-B4-images |
| F0500 | [public/template-samples/mark.svg](../public/template-samples/mark.svg) | أصل عام للموقع: mark.svg | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0501 | [public/theme-photos/ahsa.webp](../public/theme-photos/ahsa.webp) | أصل عام للموقع: ahsa.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0502 | [public/theme-photos/alula.webp](../public/theme-photos/alula.webp) | أصل عام للموقع: alula.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0503 | [public/theme-photos/asir-fog.webp](../public/theme-photos/asir-fog.webp) | أصل عام للموقع: asir-fog.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0504 | [public/theme-photos/asir-qatt.webp](../public/theme-photos/asir-qatt.webp) | أصل عام للموقع: asir-qatt.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0505 | [public/theme-photos/city-night.webp](../public/theme-photos/city-night.webp) | أصل عام للموقع: city-night.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0506 | [public/theme-photos/dunes.webp](../public/theme-photos/dunes.webp) | أصل عام للموقع: dunes.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0507 | [public/theme-photos/jeddah-rawasheen.webp](../public/theme-photos/jeddah-rawasheen.webp) | أصل عام للموقع: jeddah-rawasheen.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0508 | [public/theme-photos/marble.webp](../public/theme-photos/marble.webp) | أصل عام للموقع: marble.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0509 | [public/theme-photos/mizan.webp](../public/theme-photos/mizan.webp) | أصل عام للموقع: mizan.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0510 | [public/theme-photos/palms.webp](../public/theme-photos/palms.webp) | أصل عام للموقع: palms.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0511 | [public/theme-photos/sea.webp](../public/theme-photos/sea.webp) | أصل عام للموقع: sea.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |
| F0512 | [public/theme-photos/stone.webp](../public/theme-photos/stone.webp) | أصل عام للموقع: stone.webp | مراجعة الاستخدام | قد يطلب برابط نصي؛ لا تكفي مراجعة imports. | أُبقي: مستخدم في الكود أو صفحة home |

## 07 — الأدلة والمخرجات والرسوم

| الرقم | الملف | الوصف | اقتراحي | السبب أو ما يلزم قبل القرار | قرارك |
|---|---|---|---|---|---|
| F0513 | `artifacts/creation-start/after.html` | دليل أو مخرج after.html | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0514 | `artifacts/creation-start/before.html` | دليل أو مخرج before.html | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0515 | `artifacts/creation-start/compare.html` | دليل أو مخرج compare.html | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0516 | [artifacts/gift-repair/almuslim-before.json](../artifacts/gift-repair/almuslim-before.json) | دليل أو مخرج almuslim-before.json | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ لقطة قديمة فيها بيانات عميل |
| F0517 | [artifacts/gift-repair/before.json](../artifacts/gift-repair/before.json) | دليل أو مخرج before.json | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ لقطة قديمة فيها بيانات عميل |
| F0518 | [artifacts/gift-repair/hazem-new-gift.json](../artifacts/gift-repair/hazem-new-gift.json) | دليل أو مخرج hazem-new-gift.json | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ لقطة قديمة فيها بيانات عميل |
| F0519 | `artifacts/inline-editor/manual-save.html` | دليل أو مخرج manual-save.html | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0520 | `artifacts/inline-editor/manual-save.tsx` | دليل أو مخرج manual-save.tsx | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0521 | `artifacts/paddle-sandbox/activation-preview.html` | دليل أو مخرج activation-preview.html | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0522 | `artifacts/paddle-sandbox/activation-states.jpg` | دليل أو مخرج activation-states.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0523 | `artifacts/paddle-sandbox/activation-waiting-mobile.jpg` | دليل أو مخرج activation-waiting-mobile.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0524 | `artifacts/paddle-sandbox/checkout-completed.jpg` | دليل أو مخرج checkout-completed.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0525 | `artifacts/paddle-sandbox/checkout-declined.jpg` | دليل أو مخرج checkout-declined.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0526 | `artifacts/paddle-sandbox/checkout-inline-card.jpg` | دليل أو مخرج checkout-inline-card.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0527 | `artifacts/paddle-sandbox/checkout-open.jpg` | دليل أو مخرج checkout-open.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0528 | `artifacts/paddle-sandbox/checkout-settings-blocked.jpg` | دليل أو مخرج checkout-settings-blocked.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0529 | `artifacts/paddle-sandbox/notification-destination.json` | دليل أو مخرج notification-destination.json | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0530 | `artifacts/paddle-sandbox/onwan-state-after-test.json` | دليل أو مخرج onwan-state-after-test.json | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0531 | `artifacts/paddle-sandbox/payment-verification.json` | دليل أو مخرج payment-verification.json | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0532 | `artifacts/paddle-sandbox/preview.html` | دليل أو مخرج preview.html | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0533 | `artifacts/paddle-sandbox/preview.tsx` | دليل أو مخرج preview.tsx | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف الأثر المحلي القديم بقرار المستخدم؛ كود الدفع لم يُغيّر |
| F0534 | `artifacts/verification-code/preview.html` | دليل أو مخرج preview.html | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0535 | [docs/.DS_Store](.DS_Store) | دليل أو مخرج .DS_Store | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ ملف نظام ماك |
| F0536 | docs/assessment-evidence/cleanup-log.json (حُذف بقرار المستخدم) | دليل أو مخرج cleanup-log.json | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0537 | docs/assessment-evidence/integration.txt (حُذف بقرار المستخدم) | دليل أو مخرج integration.txt | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0538 | docs/assessment-evidence/tests.txt (حُذف بقرار المستخدم) | دليل أو مخرج tests.txt | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0539 | docs/assessment-evidence/typecheck.txt (حُذف بقرار المستخدم) | دليل أو مخرج typecheck.txt | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0540 | `docs/audit-2026-11-23/evidence-manifest.json` | دليل أو مخرج evidence-manifest.json | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0541 | `docs/audit-2026-11-23/fixtures/athar-test.pdf` | دليل أو مخرج athar-test.pdf | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0542 | `docs/audit-2026-11-23/gradient-direction-evidence.json` | دليل أو مخرج gradient-direction-evidence.json | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0543 | `docs/audit-2026-11-23/report.html` | دليل أو مخرج report.html | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0544 | `docs/audit-2026-11-23/screenshots/01-category.jpg` | دليل أو مخرج 01-category.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0545 | `docs/audit-2026-11-23/screenshots/02-profile.jpg` | دليل أو مخرج 02-profile.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0546 | `docs/audit-2026-11-23/screenshots/03-templates.jpg` | دليل أو مخرج 03-templates.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0547 | `docs/audit-2026-11-23/screenshots/04-image-card-requires-image.jpg` | دليل أو مخرج 04-image-card-requires-image.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0548 | `docs/audit-2026-11-23/screenshots/05-preview-gradient.jpg` | دليل أو مخرج 05-preview-gradient.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0549 | `docs/audit-2026-11-23/screenshots/06-header-banner.jpg` | دليل أو مخرج 06-header-banner.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0550 | `docs/audit-2026-11-23/screenshots/07-low-contrast-gradient.jpg` | دليل أو مخرج 07-low-contrast-gradient.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0551 | `docs/audit-2026-11-23/screenshots/10-linktree-wallpaper.jpg` | دليل أو مخرج 10-linktree-wallpaper.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0552 | `docs/audit-2026-11-23/screenshots/11-linktree-header.jpg` | دليل أو مخرج 11-linktree-header.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0553 | `docs/audit-2026-11-23/screenshots/12-linktree-share.jpg` | دليل أو مخرج 12-linktree-share.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0554 | `docs/audit-2026-11-23/screenshots/13-linktree-add.jpg` | دليل أو مخرج 13-linktree-add.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0555 | `docs/audit-2026-11-23/screenshots/14-profile-crop.jpg` | دليل أو مخرج 14-profile-crop.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0556 | `docs/audit-2026-11-23/screenshots/15-template-search.jpg` | دليل أو مخرج 15-template-search.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0557 | `docs/audit-2026-11-23/screenshots/16-linktree-editor.jpg` | دليل أو مخرج 16-linktree-editor.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0558 | `docs/audit-2026-11-23/screenshots/17-linktree-preview.jpg` | دليل أو مخرج 17-linktree-preview.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0559 | `docs/audit-2026-11-23/screenshots/18-pdf-open.jpg` | دليل أو مخرج 18-pdf-open.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0560 | `docs/audit-2026-11-23/screenshots/19-linktree-buttons.jpg` | دليل أو مخرج 19-linktree-buttons.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0561 | `docs/audit-2026-11-23/screenshots/20-image-open.jpg` | دليل أو مخرج 20-image-open.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0562 | `docs/audit-2026-11-23/screenshots/21-buttons-outline.jpg` | دليل أو مخرج 21-buttons-outline.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0563 | `docs/audit-2026-11-23/screenshots/22-low-contrast-outline.jpg` | دليل أو مخرج 22-low-contrast-outline.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0564 | `docs/audit-2026-11-23/screenshots/23-linktree-text-blocked.jpg` | دليل أو مخرج 23-linktree-text-blocked.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0565 | `docs/audit-2026-11-23/screenshots/24-invalid-link.jpg` | دليل أو مخرج 24-invalid-link.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0566 | `docs/audit-2026-11-23/screenshots/25-content-reorder.jpg` | دليل أو مخرج 25-content-reorder.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0567 | `docs/audit-2026-11-23/screenshots/26-group-grid-editor.jpg` | دليل أو مخرج 26-group-grid-editor.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0568 | `docs/audit-2026-11-23/screenshots/27-group-grid-preview.jpg` | دليل أو مخرج 27-group-grid-preview.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0569 | `docs/audit-2026-11-23/screenshots/28-editor-dock.jpg` | دليل أو مخرج 28-editor-dock.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0570 | `docs/audit-2026-11-23/screenshots/29-cancel-scope.jpg` | دليل أو مخرج 29-cancel-scope.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0571 | `docs/audit-2026-11-23/screenshots/30-saved-before-reload.jpg` | دليل أو مخرج 30-saved-before-reload.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0572 | `docs/audit-2026-11-23/screenshots/31-alternate-theme-font.jpg` | دليل أو مخرج 31-alternate-theme-font.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0573 | `docs/audit-2026-11-23/screenshots/32-reload-clean.jpg` | دليل أو مخرج 32-reload-clean.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0574 | `docs/audit-2026-11-23/screenshots/33-pdf-size-error.jpg` | دليل أو مخرج 33-pdf-size-error.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0575 | `docs/audit-2026-11-23/screenshots/34-photo-background-settings.jpg` | دليل أو مخرج 34-photo-background-settings.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0576 | `docs/audit-2026-11-23/screenshots/35-gradient-before-direction.jpg` | دليل أو مخرج 35-gradient-before-direction.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0577 | `docs/audit-2026-11-23/screenshots/36-gradient-after-direction.jpg` | دليل أو مخرج 36-gradient-after-direction.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0578 | `docs/audit-2026-11-23/screenshots/37-header-options.jpg` | دليل أو مخرج 37-header-options.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0579 | `docs/audit-2026-11-23/screenshots/38-cover-layout.jpg` | دليل أو مخرج 38-cover-layout.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0580 | `docs/audit-2026-11-23/screenshots/39-margin-layout.jpg` | دليل أو مخرج 39-margin-layout.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0581 | `docs/audit-2026-11-23/screenshots/40-independent-banner.jpg` | دليل أو مخرج 40-independent-banner.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0582 | `docs/audit-2026-11-23/screenshots/41-banner-preview.jpg` | دليل أو مخرج 41-banner-preview.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0583 | `docs/audit-2026-11-23/screenshots/42-prelaunch-sharing.jpg` | دليل أو مخرج 42-prelaunch-sharing.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0584 | `docs/audit-2026-11-26-mobile/01-home.jpg` | دليل أو مخرج 01-home.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0585 | `docs/audit-2026-11-26-mobile/02-login.jpg` | دليل أو مخرج 02-login.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0586 | `docs/audit-2026-11-26-mobile/03-builder.jpg` | دليل أو مخرج 03-builder.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0587 | `docs/audit-2026-11-26-mobile/04-bio.jpg` | دليل أو مخرج 04-bio.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0588 | `docs/audit-2026-11-26-mobile/05-content-390.jpg` | دليل أو مخرج 05-content-390.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0589 | `docs/audit-2026-11-26-mobile/06-file-390.jpg` | دليل أو مخرج 06-file-390.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0590 | `docs/audit-2026-11-26-mobile/07-preview-390.jpg` | دليل أو مخرج 07-preview-390.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0591 | `docs/audit-2026-11-26-mobile/08-preview-page-390.jpg` | دليل أو مخرج 08-preview-page-390.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0592 | `docs/audit-2026-11-26-mobile/09-settings-authenticated.jpg` | دليل أو مخرج 09-settings-authenticated.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0593 | `docs/audit-2026-11-26-mobile/10-email-verification.jpg` | دليل أو مخرج 10-email-verification.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0594 | `docs/audit-2026-11-26-mobile/11-correct-account-settings.jpg` | دليل أو مخرج 11-correct-account-settings.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0595 | `docs/audit-2026-11-26-mobile/12-stats.jpg` | دليل أو مخرج 12-stats.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0596 | `docs/audit-2026-11-26-mobile/13-share.jpg` | دليل أو مخرج 13-share.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0597 | `docs/audit-2026-11-26-mobile/14-published-top.jpg` | دليل أو مخرج 14-published-top.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0598 | `docs/audit-2026-11-26-mobile/15-published-bottom.jpg` | دليل أو مخرج 15-published-bottom.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0599 | `docs/audit-2026-11-26-mobile/16-visitor-share.jpg` | دليل أو مخرج 16-visitor-share.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0600 | `docs/audit-2026-11-26-mobile/17-qr-options.jpg` | دليل أو مخرج 17-qr-options.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0601 | `docs/audit-2026-11-26-mobile/18-wallet-options.jpg` | دليل أو مخرج 18-wallet-options.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0602 | `docs/audit-2026-11-26-mobile/19-name.jpg` | دليل أو مخرج 19-name.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0603 | `docs/audit-2026-11-26-mobile/20-bio-format.jpg` | دليل أو مخرج 20-bio-format.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0604 | `docs/audit-2026-11-26-mobile/21-image-options.jpg` | دليل أو مخرج 21-image-options.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0605 | `docs/audit-2026-11-26-mobile/22-theme.jpg` | دليل أو مخرج 22-theme.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0606 | `docs/audit-2026-11-26-mobile/23-background.jpg` | دليل أو مخرج 23-background.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0607 | `docs/audit-2026-11-26-mobile/24-text.jpg` | دليل أو مخرج 24-text.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0608 | `docs/audit-2026-11-26-mobile/25-buttons.jpg` | دليل أو مخرج 25-buttons.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0609 | `docs/audit-2026-11-26-mobile/26-colors.jpg` | دليل أو مخرج 26-colors.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0610 | `docs/audit-2026-11-26-mobile/27-link.jpg` | دليل أو مخرج 27-link.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0611 | `docs/audit-2026-11-26-mobile/28-content-list.jpg` | دليل أو مخرج 28-content-list.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0612 | `docs/audit-2026-11-26-mobile/29-group.jpg` | دليل أو مخرج 29-group.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0613 | `docs/audit-2026-11-26-mobile/30-help.jpg` | دليل أو مخرج 30-help.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0614 | `docs/audit-2026-11-26-mobile/31-advanced-home.jpg` | دليل أو مخرج 31-advanced-home.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0615 | `docs/audit-2026-11-26-mobile/32-advanced-style.jpg` | دليل أو مخرج 32-advanced-style.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0616 | `docs/audit-2026-11-26-mobile/33-history.jpg` | دليل أو مخرج 33-history.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0617 | `docs/audit-2026-11-26-mobile/34-existing-file.jpg` | دليل أو مخرج 34-existing-file.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0618 | `docs/audit-2026-11-26-mobile/35-file-options.jpg` | دليل أو مخرج 35-file-options.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0619 | `docs/audit-2026-11-26-mobile/36-final-preview.jpg` | دليل أو مخرج 36-final-preview.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0620 | `docs/audit-2026-11-26-mobile/37-upload-saved.jpg` | دليل أو مخرج 37-upload-saved.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0621 | `docs/audit-2026-11-26-mobile/38-publish-conflict.jpg` | دليل أو مخرج 38-publish-conflict.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0622 | `docs/audit-2026-11-26-mobile/39-public-upload.jpg` | دليل أو مخرج 39-public-upload.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0623 | `docs/audit-2026-11-26-mobile/40-crop-cancelled.jpg` | دليل أو مخرج 40-crop-cancelled.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0624 | `docs/audit-2026-11-26-mobile/41-public-still-has-deleted-test.jpg` | دليل أو مخرج 41-public-still-has-deleted-test.jpg | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ نسخة استرجاع محلية قبل الحذف |
| F0625 | [docs/onwan-marketing-product-reference-tests.txt](onwan-marketing-product-reference-tests.txt) | دليل أو مخرج onwan-marketing-product-reference-tests.txt | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ سجل نتائج قديم بلا مرجع |
| F0626 | docs/visual-report/function-labels.json (حُذف بقرار المستخدم) | ربط معرفات الوظائف بأسماء عربية | احتفاظ مع الرسم | يفيد في إعادة توليد التسميات وتوحيد النسختين. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0627 | docs/visual-report/onwan-engineering-full.drawio (حُذف بقرار المستخدم) | الرسم الهندسي الموسع القابل للتعديل | احتفاظ وتحديث | يبقى الرسم الرئيسي؛ لا يستبدل كود المنتج. | حُذف بقرار المستخدم؛ لا رابط فعّال إلى الملف السابق |
| F0628 | [output/.DS_Store](../output/.DS_Store) | دليل أو مخرج .DS_Store | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ ملف نظام ماك |
| F0629 | [output/mobile-review/MOB-001.patch](../output/mobile-review/MOB-001.patch) | دليل أو مخرج MOB-001.patch | مراجعة أو أرشفة | افحص مرجع الملف؛ قد يكون صورة دليل أو سجلًا أو نسخة استرجاع. | حُذف بقرار المستخدم؛ الملف الهدف لم يعد موجودًا، والبند باقٍ في improvements.md |

## 08 — الإعدادات والأدوات وبقية الملفات

| الرقم | الملف | الوصف | اقتراحي | السبب أو ما يلزم قبل القرار | قرارك |
|---|---|---|---|---|---|
| F0630 | [.DS_Store](../.DS_Store) | ملف إعداد أو أداة أو مورد: .DS_Store | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | حُذف بقرار المستخدم؛ ملف نظام ماك |
| F0631 | [.claude/launch.json](../.claude/launch.json) | ملف إعداد أو أداة أو مورد: launch.json | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0632 | [.codex](../.codex) | ملف إعداد أو أداة أو مورد: .codex | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0633 | [.gitignore](../.gitignore) | ملف إعداد أو أداة أو مورد: .gitignore | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0634 | [index.html](../index.html) | ملف إعداد أو أداة أو مورد: index.html | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0635 | [package-lock.json](../package-lock.json) | ملف إعداد أو أداة أو مورد: package-lock.json | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0636 | [package.json](../package.json) | ملف إعداد أو أداة أو مورد: package.json | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0637 | [postcss.config.mjs](../postcss.config.mjs) | ملف إعداد أو أداة أو مورد: postcss.config.mjs | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0638 | [scripts/check-google-wallet.mjs](../scripts/check-google-wallet.mjs) | ملف إعداد أو أداة أو مورد: check-google-wallet.mjs | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0639 | [scripts/create-google-wallet-test.mjs](../scripts/create-google-wallet-test.mjs) | ملف إعداد أو أداة أو مورد: create-google-wallet-test.mjs | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0640 | [scripts/dev-local.sh](../scripts/dev-local.sh) | ملف إعداد أو أداة أو مورد: dev-local.sh | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0641 | [scripts/generate-wallet-mark.mjs](../scripts/generate-wallet-mark.mjs) | ملف إعداد أو أداة أو مورد: generate-wallet-mark.mjs | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0642 | [scripts/set-partner-password.cjs](../scripts/set-partner-password.cjs) | ملف إعداد أو أداة أو مورد: set-partner-password.cjs | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0643 | [vercel.json](../vercel.json) | ملف إعداد أو أداة أو مورد: vercel.json | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0644 | [vite.config.ts](../vite.config.ts) | ملف إعداد أو أداة أو مورد: vite.config.ts | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |
| F0645 | [wrangler.jsonc](../wrangler.jsonc) | ملف إعداد أو أداة أو مورد: wrangler.jsonc | مراجعة | تحقق من الغرض والاستخدام قبل اتخاذ قرار. | — |

## طريقة إعطاء القرار

اكتب مثلًا: «احذف F0001»، أو «ادمج F0002 وF0003 مع الاحتفاظ بالتواريخ»، أو «اشرح F0004». ننفذ فقط الأرقام التي تحددها، ونفحص الارتباطات قبل حذف كود أو أصل مستخدم.
