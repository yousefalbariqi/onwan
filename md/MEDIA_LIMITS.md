# Media limits — owner decisions, 25 Oct 2026

Run `database/phase22-media-controls.sql` in the existing PostgreSQL database **before deploying the matching Worker**. It depends on phases 19 (cleanup) and 20 (drafts), and does not migrate files or publish anything. The SQL is rerunnable. Keep existing application database permissions; new tables have RLS enabled and must not be accessible to browser clients.

- REQ-005: withdrawn by owner. No six-PDF limit; the 30-element page limit still applies.
- REQ-007: 200 MiB total physical storage per account, including hidden, old and unused files until physically deleted. Both R2 prefixes are counted. Uploads are serialized per account in PostgreSQL so concurrent requests cannot exceed this ceiling. Missing storage-list support fails closed.
- REQ-008: at most 30 MiB temporary files **within**, not above, the 200 MiB total (latest owner instruction). Files referenced in published pages, drafts, archived links or open partner orders, or included in a published review snapshot, are excluded from the temporary subtotal. Large new batches may need saving in smaller groups.
- REQ-009: never-saved abandoned files become eligible 24 hours after R2 upload time, and are removed on the next hourly sweep. If an old object's timestamp is unavailable, use first detection. Previously published files retain the existing 30-day recovery window, counted from first detection as unused. Anything still referenced remains protected.
- REQ-010: reference-writing database triggers and uploads share a lock; cleanup holds the exclusive lock through deletion. Before deleting from R2, it durably records a deletion fence on a separate database connection. This protects against concurrent saves, overlapping cleanup and partial deletion failures. Interrupted deletion is retried; deleted URLs must be uploaded again before use.
- REQ-011: database triggers also reject inline Base64 in page/draft/order/archive writes. Existing inline records are not automatically migrated.
- REQ-012: 50 admitted upload attempts and 500 MiB per account per Riyadh calendar day. Reservations are made before reading the body. Failed attempts retain their reservation to prevent abuse; successful attempts are adjusted to actual bytes. Repeated content consumes an attempt/transfer allowance, but adds no storage. Successful browser uploads are cached briefly across save retries.
- REQ-013: five admitted upload starts in a rolling minute, including across midnight.
- REQ-014: 20 changes to existing media slots per account per Riyadh day, enforced transactionally on saved pages, drafts and partner orders. Profile, background, poster, attachment, custom image icon and card image are independent slots. Publishing an identical draft does not count twice. Emptying a slot does not reset its history; removal alone does not count. A new link ID is a new slot. The upload attempt/byte limits still apply to all actual uploads.

The existing 10 MiB PDF, 1,000,000-byte stored image, 20 MiB background-video and 30-element limits remain. Partner uploads are charged to the partner account that owns their R2 folder, including designs for multiple customers; transferring ownership is not part of this change.

The SQL takes global shared/exclusive locks for deletion safety; cleanup can briefly delay writes. R2 listing and reference queries are currently used for accounting rather than an eventually consistent cached total. Monitor query cost before increasing upload traffic.

## مراجعة الحدود حسب الكود المحلي — 21 ديسمبر 2026

هذه مطابقة قرائية للكود، دون رفع ملفات حي أو تطبيق ترحيل أو تغيير الحدود. وجود ثابت لا يثبت تطبيق قاعدة البيانات الحالية لكل السياسات.

| الطبقة | الحد في الكود | المصدر |
|---|---|---|
| صورة أصلية قبل التجهيز محليًا | حتى 10 MiB للصيغ PNG/JPEG/WebP؛ قبول الملف لا يعني رفعه بهذا الحجم | `src/app/lib/compressImage.ts` |
| SVG عند السماح به في أداة الصورة | حتى 2 MiB محليًا ثم تحويله لصورة نقطية؛ ليس رفع SVG خامًا عبر API | `compressImage.ts`، `rasterizeSvg` |
| هدف تجهيز الصورة في المتصفح | 950 × 1024 بايت؛ أقل من سقف الصورة النهائية | `TARGET_BYTES` في `compressImage.ts` |
| الصورة النهائية عند الرفع | 1,000,000 بايت بالضبط، وليس 1 MiB | `api/media-upload.ts` |
| PDF النهائي | 10 MiB | `MAX_PDF_FILE_BYTES` في `api/media-upload.ts` |
| الخط المخصص النهائي | 2 MiB | `MAX_FONT_FILE_BYTES` في `api/media-upload.ts` |
| فيديو الخلفية | 20 MiB | `shared/videoSources.ts` و`api/video-upload.ts` |
| حصة التخزين الفيزيائي | 200 MiB إجمالًا، والملفات المؤقتة بحد 30 MiB داخلها | `api/_lib/storageQuota.ts` |
| قبول محاولات الرفع | 50 يوميًا و500 MiB يوميًا؛ 5 بدايات في الدقيقة | `api/_lib/mediaUploadLimits.ts` |

اسم الملف أو MIME المرسل لا يكفيان: `shared/fileSignatures.ts` يفحص بداية محتوى الملف للصيغ التي يدعمها؛ هذا فحص نوع وليس فحصًا شاملًا لسلامة كل محتوى أو مضادًا للبرمجيات الخبيثة. مسارات Stream مستقلة في تنفيذ النقل، فلا تُعمّم طريقة حساب ملفات R2 على كل التخزين الخارجي دون مراجعة خدمتها.

**نتيجة المراجعة:** الحدود الرقمية القديمة المذكورة للصورة وPDF وفيديو الخلفية والحصة تتفق مع الثوابت المقروءة. أُكمل الشرح بحد الصورة الأصلية المحلي وSVG والخطوط، وبالفرق بين هدف الضغط وسقف API. لم يُكتشف اختلاف يستدعي تغيير سياسة الكود. أوامر التحقق أدناه إرشادات، وليست نتائج تنفيذ جديدة لهذه المراجعة.

## Verification

`npm run check:worker`

`node --test tests/page-content.test.cjs tests/pdf-upload.test.cjs`

`npm run test:worker`

`npm run build`

`tests/media-controls.integration.cjs` uses real PostgreSQL and is explicitly opt-in with `MEDIA_TEST_DATABASE_URL`. **Only use an isolated disposable test database** with the minimal tables required by the test: the test truncates its tables. It exercises concurrent admission, daily limits, temporary/total quotas, deduplication, replacement enforcement, Base64 rejection, cleanup/save concurrency and partial R2 failure recovery. Never point it at development or production data.


<a id="video-storage-setup"></a>

## إعداد تخزين الفيديو

هذا قسم إعداد مستقل عن حدود الأحجام أعلاه. جُمعت فيه المعلومات المفيدة من `VIDEO_STORAGE_SETUP.md` وطُوبقت قرائيًا مع الكود المحلي؛ لم تُنشأ حاوية أو تُغير إعدادات أو يُرفع فيديو أو يُنفذ نشر ضمن التنظيم.

### مسار R2

- يستخدم [api/video-upload.ts](../api/video-upload.ts) ربط Worker المسمى `MEDIA`، المعرف في `wrangler.jsonc`. الربط يمنح Worker الوصول إلى الحاوية دون إرسال مفتاح تخزين إلى المتصفح. وجود الربط محليًا لا يثبت جاهزيته في الإنتاج.
- يقبل المسار طلب POST يحمل جسم الفيديو، ويتحقق من الجلسة والنوع والحجم وبداية المحتوى. الكود الحالي يدعم جلسة العميل، أو الشريك النشط، أو إذن مسودة الإنشاء؛ ليس رفعًا مجهولًا.
- الحد الفعلي للفيديو 20 MiB لصيغ MP4/WebM وفق `shared/videoSources.ts`، وليس تفسيرًا عشريًا لعبارة MB القديمة. تُطبق أيضًا آلية قبول الرفع والحصة في مسار R2.
- يُخزن باسم فريد تحت `wallpapers/<owner-id>/<uuid>.<ext>`، ويعيد رابطًا من نوع `/media/wallpapers/...`. يقدم Worker الملفات مع دعم طلب جزء من الملف (Range)، وهو مهم لتشغيل الفيديو، ومع التخزين المؤقت.
- إنشاء الحاوية، إن لم تكن موجودة، إجراء تشغيلي مستقل: `npx wrangler r2 bucket create onwan-media`. لا تعاد هذه الخطوة عشوائيًا؛ راجع الحاوية وربطها أولًا. `npm run deploy:worker` ينشر النسخة بعد استكمال إعداداتها وليس جزءًا من مهمة التوثيق.
- `npm run dev:worker` يوفر بيئة Workers المحلية. إذا كان `MEDIA` غير متاح، يعيد مسار الرفع خطأ 503؛ تشغيل واجهة Vite وحدها لا يثبت توفر R2.

### Stream والتنظيف

يوجد مسار مستقل [api/stream-video.ts](../api/stream-video.ts) لإنشاء عنوان رفع عبر Cloudflare Stream ومتابعة حالة الفيديو. لا تفترض أن شرح R2 يصف تهيئة Stream أو محاسبته؛ راجع إعدادات خدمته وكوده بصورة مستقلة.

الجملة القديمة بأن تنظيف الملفات «سياسة مؤجلة» لم تعد وصفًا دقيقًا للكود المحلي: توجد وظائف تنظيف واستبقاء في Worker، مع حماية المراجع والفترات المبينة في هذا المرجع. لا يعني ذلك حذف كل فيديو فور استبداله، ولا يثبت تنفيذ التنظيف فعليًا على الإنتاج. الروابط القديمة المخزنة تحتاج تحقق توافق منفصل؛ لم يُعد اختبار فيديوهات Vercel Blob ضمن هذه المراجعة.
