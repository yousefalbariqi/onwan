-- Note 95 (11 Dec 2026): an employee's own job title and a welcome shown each
-- time they open the administration. Re-runnable.
alter table staff add column if not exists title text;
alter table staff add column if not exists welcome text;

-- Owner (11 Dec 2026): Abu Mujahid is a manager in the system; his title is the owner's own wording.
update staff
   set role = 'manager',
       title = 'الرئيس التنفيذي',
       welcome = 'حياك الله يا أبو مجاهد، الرئيس التنفيذي والقائد. مرحبًا ألف يا الشيخ 👑'
 where lower(email) = lower('mohammedalkarri1993@gmail.com');
