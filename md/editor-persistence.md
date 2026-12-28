> **قرار المالك 22 ديسمبر 2026 (ملاحظات 124 و126) — يلغي ما يخالفه أدناه:**
> - **آخر حفظ يفوز** للعميل: لا يُرفض حفظ أو نشر لأن جهازًا آخر حفظ قبله، ولا تظهر شاشة تعارض ولا يتجمد زر الحفظ. تعديلات الموظفين ما زالت تتوقف على نسخة قديمة. تاريخ النسخ (page revisions) يبقى شبكة الأمان.
> - مسودة على الخادم أقدم من آخر نشر تُحفظ في الاستعادة المحلية وتفتح الصفحة المنشورة. تعديلات هذا الجهاز غير المرسلة تبقى وتفوز عند النشر.
> - الرجوع لتبويب بلا تعديلات يحدّثه بصمت لآخر نسخة.
> - في المحرر (ملاحظة 126): «حفظ» يثبّت التعديل لصاحب الصفحة فقط، و«انشر» النابض بسهم لفوق هو الطريق الوحيد للزوار. لا تظهر كلمة «مسودة» للعميل.

# حفظ تعديلات المحرر دون فقد النسخ

Apply `database/phase30-page-revisions.sql` to the application database **before** deploying the matching API and frontend. Phase20 must already be installed. The phase30 migration is re-runnable. No application database was migrated by this implementation; all SQL validation used disposable local PostgreSQL databases.

The authenticated page API and staff content editor now require a revision and operation id. Old open tabs receive a conflict instead of overwriting newer work; retain/export their local changes before refreshing. Deploy API and frontend assets together after the migration. `dist/index.html` and `dist/assets` must come from the same build.

## Storage and ordering

- Approved/public content remains in `pages` and `page_links`. `pages.status` still controls visibility; saving a draft does not prove subscription activation or payment.
- The private draft remains in `pages.draft_json`. It includes unfinished content forms, raw link text, and the form's initial state. Inline media is uploaded before sending drafts; large local file forms are also backed up using account/tab-specific IndexedDB entries. localStorage remains a debounced fallback.
- `edit_revision` advances for all page updates, including staff/status changes. `published_revision` advances only for approved-content changes. `draft_base_revision` identifies the approved content underlying a draft. Timestamps are not used to choose a winner. Local backups use a monotonic sequence; IndexedDB rejects a delayed older backup write. A duplicated tab gets a new backup key so it cannot overwrite the original tab’s recovery slot.
- Draft updates and publication lock the page row, check the expected edit revision, and execute inside a transaction. Publication, content reviews, save quota and removal of the accepted draft commit together.
- Staff publication preserves a user's existing draft. If approved content changed, the draft is returned as a conflict. Activation/suspension changes do not delete a draft.
- The latest operation id supports retrying a lost response without another publication. Intervening page updates invalidate that id and cause a conflict rather than silently accepting an outdated retry.
- Cache invalidation follows a successful commit. A cache failure cannot roll back committed content or turn the confirmed data write into a reported publication failure. Existing cache expiry still bounds propagation.

## User behavior

Edits preview locally. Unfinished content forms remain draft-only and must be applied or explicitly discarded before publication. Closing an editing panel is not proof of publication; previewed changes must remain distinguishable from the server-acknowledged version. Changes made during an outstanding publication remain unpublished.

مثال من المحرر الحالي: يغيّر المستخدم نبذة الصفحة ثم يحفظ. إذا كتب نصًا أحدث قبل وصول رد الحفظ، لا يجوز اعتبار النص الأحدث محفوظًا بالرد السابق. في الكود، `PageContext` يميز طلب المسودة عن طلب حفظ المحتوى، ويستخدم رقم الإصدار ومعرّف العملية. واجهة `InlinePageEditor` تعرض أدوات الحفظ والإلغاء والتراجع والإعادة بحسب حالة التعديل؛ لا يصف هذا المرجع رحلة عروض سعر أو وضع تجربة قبل التسجيل. النشر والاشتراك لهما شروطهما المستقلة، والصفحة الموقوفة لا ينبغي اعتبارها منشورة لمجرد حفظ تعديل.

Conflicting local changes are retained; the user can download them and explicitly choose the server version. Before replacing local state, the editor archives it in IndexedDB. A conflicting server draft is archived before an explicit conditional clear. Storage failures are reported; refresh/closure cannot be guaranteed safe when both local persistence and server saves fail.

Autosave still runs after an editing pause. Identical draft payloads do not write again. Failed drafts retry with backoff and on reconnect; conflicts stop automatic writes. The existing 200-save daily policy remains shared between draft saves and explicit publication; this change does not remove it. Local recovery remains available when that limit is reached.

Unchanged page links are untouched. Content edits delete only removed links, archive deletions, and upsert only changed/new rows; link ids and order are retained.

## حدود التحقق وأوامر الفحص

هذا تحديث توثيق بعد قراءة `PageContext.tsx` وأجزاء الحفظ في `InlinePageEditor.tsx`؛ لم تُشغّل الاختبارات ضمنه. لا تعتبر التعليمات والضمانات المقصودة أدناه نتائج اختبار جديدة. رقم 14 في قائمة الإخفاقات الأصلية المتعلق بتأكيد الحفظ أثناء تعديل أحدث ما زال يحتاج حسمًا. متطلبات الترحيل المذكورة تعليمات تقنية، وليست تأكيدًا لحالة قاعدة الإنتاج.

- `npm run test:editor-persistence`: deterministic tests against the actual PageProvider for delayed acknowledgements, typing during publication, unfinished forms, lost responses, conflicts, recovery, and reverting to approved content; preview overlays are also tested.
- `PAGE_REVISION_TEST_DATABASE_URL=... npm run test:page-revisions`: requires a disposable **local** database named `onwan_test_*`; destroys its public schema. Tests real SQL locks, triggers, migrations, concurrent writes, rollback, idempotency, differential link writes, draft conflicts and activation preservation. It skips if the variable is absent.
- Run content, Worker, payment/activation and workflow checks appropriate to the changed code; an old suite name is not evidence that its former journey is still approved.
- Worker typecheck and Vite build are separate checks. In-app browser access is unavailable in this session; desktop/mobile visual and IndexedDB browser QA are still required before production rollout.


## بيانات المحرر والمعاينة — أجزاء محفوظة من مرجع البنية السابق

أُضيف هذا القسم عند تنظيم الوثائق، دون تعديل المنتج أو إعادة تشغيل اختباراته. المعلومات التالية تلخّص الأجزاء المفيدة من `docs/inline-editor-architecture.md`؛ لا تعيد اعتماد وضع التجربة القديم أو المحرر المتقدم. نتائج الاختبارات القديمة ليست تحققًا جديدًا من النسخة الحالية.

- `PageData` و`Link` في `PageContext` يصفان بيانات الصفحة ومحتواها. `PageView` هو عارض الصفحة، و`InlinePageEditor` يضيف أدوات التحرير فوقه.
- المحتوى يشمل الروابط والملفات والنصوص والمجموعات. يستخدم `LinkEditor` النموذج القائم؛ تسمية ملف PDF «شهادة» أو «رخصة» لا تنشئ نوع تخزين مستقلًا.
- `editorForm` يحتفظ بحقول النموذج غير المكتملة. يجب التمييز بين معاينة عنصر ناقص وبين إدخاله ضمن المحتوى المنشور.
- ترتيب المحتوى والمجموعات يعالج في القواعد المشتركة، ومنها `insertSectionItemAfter`؛ يلزم الحفاظ على المجموعة كوحدة عند الإدراج والنقل.
- النسخ المحلية والاستعادة تعتمد على `draftRecovery` وIndexedDB؛ لا يُفترض نجاح النسخ قبل اكتمال معاملة التخزين، ولا يُفترض أن رد حفظ قديم يؤكد حفظ تعديل أحدث.
- معاينة الزائر تستخدم العارض دون مداخل التحرير والإضافة. اختبارها يجب أن يميز بين عرض المحتوى للزائر وإظهار أدوات صاحبه.
- أعمال تجهيز الملفات وحالات الانشغال وأخطاء التخزين تحتاج رسائل صريحة؛ لا يكفي عرض نتيجة مرئية لاعتبار الرفع أو الحفظ مكتملًا.

راجع التنفيذ والاختبارات الحالية عند تغيير هذه الأجزاء؛ لم تُنقل حدود أحجام الملفات أو أرقام نجاح الاختبارات من المرجع القديم باعتبارها متطلبات حديثة. مرجع إنشاء الصفحة الحالي هو [رحلة الشات](creation-guide.md).

## المحرر على اللابتوب والآيباد (28 ديسمبر 2026)

- الشاشات الواسعة (نفس تعريف الشات في `wideChat.ts`) تعرض ثلاثة أعمدة: الأقسام، أدوات القسم، والصفحة حية داخل إطار جوال. التنسيق في `inlinePageEditorWide.css` تحت `.is-wide`، ومقاس الإطار ولوحة مفاتيح الآيباد في `wideEditor.ts`. تنسيق الجوال في `inlinePageEditor.css` منفصل.
- الأدوات لا تُغلق على الشاشة الواسعة: «تم» يرجع من نموذج العنصر إلى القائمة، ويسأل قبل ترك كتابة غير مكتملة.
- الضغط على عنصر في الصفحة يفتح نموذجه مباشرة؛ الزر الأيمن أو الضغط المطوّل يفتح قائمة الأوامر.
- اختصارات: ⌘/Ctrl+S حفظ لصاحب الصفحة فقط (لا ينشر)، ⌘/Ctrl+Z تراجع، ومع Shift إعادة، وEsc رجوع خطوة.
- الحفظ والنشر والمسودة كما هي؛ لم يتغير مسار البيانات.
