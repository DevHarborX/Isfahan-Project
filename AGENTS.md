# دستورالعمل Agent — این فایل را هر Agent در ابتدای هر مأموریت بخواند

این مخزن یک زیرسیستم دائمی به نام **AIPC** دارد که تمام دانش، تاریخچه، ارزیابی‌ها و گزارش‌های توسعه را نگه می‌دارد. قبل از شروع هر کار، مراحل زیر را به ترتیب انجام بده:

1. **پروتکل اصلی را بخوان:** [`.agent-intelligence/CORE.md`](.agent-intelligence/CORE.md) — چرخهٔ کامل ارزیابی، اجرا و ثبت.
2. **حافظهٔ مرتبط را بازیابی کن:** [`memory/project-knowledge.md`](.agent-intelligence/memory/project-knowledge.md) + [`memory/lessons-learned.md`](.agent-intelligence/memory/lessons-learned.md) + [`memory/decisions.md`](.agent-intelligence/memory/decisions.md).
3. **PRها را مانیتور کن:** `node .agent-intelligence/scripts/sync-github.mjs --check` — ممکن است کسی دستی تغییر داده باشد و گزارش ننویسد؛ هر PR جدید/تغییریافته بدون رکورد باید ثبت شود.
4. **پرامپت را قبل از اجرا ارزیابی کن:** روبریک در [`policies/evaluation.md`](.agent-intelligence/policies/evaluation.md)؛ ابزار: `node .agent-intelligence/scripts/evaluate-prompt.mjs`.
5. **انتساب را رعایت کن:** [`policies/attribution.md`](.agent-intelligence/policies/attribution.md) — نویسندهٔ پرامپت، اجراکننده، مشارکت‌کنندگان، Reviewer، Approver و Merger جدا ثبت می‌شوند؛ هرگز نام حدس نزنید.
6. **صداقت داده:** [`policies/security.md`](.agent-intelligence/policies/security.md) — بدون جعل نام/امتیاز/مشارکت؛ اطلاعات تأییدنشده برچسب می‌خورد.
7. **پس از اتمام کار:** رکورد مأموریت را در [`data/missions.json`](.agent-intelligence/data/missions.json) ثبت کن، درس‌ها و تصمیم‌ها را در `memory/` بنویس، گزارش را با `node .agent-intelligence/scripts/report.mjs --mission <ID>` بساز و `node .agent-intelligence/scripts/validate.mjs` باید سبز باشد.

**اصل بنیادی:** همهٔ اطلاعات فقط در `.agent-intelligence/` ذخیره و از همان‌جا بازخوانی می‌شوند. منبع واحد حقیقت `data/*.json` است.

**قرض به پروژه ممنوع:** هیچ آسیبی به پروژه نزن — تغییرات افزایشی، بدون حذف/بازنویسی تاریخچه، بدون شکستن بیلد/تست/قراردادهای ذخیره و CI.
