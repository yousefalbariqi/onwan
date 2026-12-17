-- Retire the association template library («صانع القوالب»), 13 Dec 2026.
-- Every editor now offers the same ready themes as sign-up (kept in the app
-- code), so nothing reads this table any more. Pages that once applied a
-- template keep their look: the design was copied onto each page.
-- Apply after deploying the code that no longer uses it.
drop table if exists page_templates;
