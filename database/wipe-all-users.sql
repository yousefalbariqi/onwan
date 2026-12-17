-- يحذف كل حسابات العملاء وكل ما يتبعها (صفحات، روابط، اشتراكات، سلات، طلبات دفع،
-- مدفوعات، أسماء محجوزة…). لا رجعة فيه. الموظفون (staff) وإعدادات الأسعار تبقى.
-- طلب المالك 11 ديسمبر 2026: كل الحسابات الحالية تجريبية.
-- (الملفات المرفوعة في R2 تحذفها مهمة التنظيف التلقائية بعد مهلتها.)

-- 1) معاينة: الجداول اللي بتنمسح مع users
with recursive deps(tbl) as (
  select 'users'::regclass
  union
  select c.conrelid::regclass from pg_constraint c join deps d on c.confrelid = d.tbl where c.contype = 'f'
)
select tbl as "الجداول اللي بتنمسح" from deps;

-- 2) الحذف، في معاملة وحدة
begin;
truncate table users cascade;
-- بيانات مرتبطة بالبريد أو الاسم بدون ربط مباشر
do $$ declare t text; begin
  foreach t in array array['verification_codes','login_failures','username_reservations'] loop
    if to_regclass(t) is not null then execute format('delete from %I', t); end if;
  end loop;
end $$;
commit;

select count(*) as "الحسابات الباقية" from users;
