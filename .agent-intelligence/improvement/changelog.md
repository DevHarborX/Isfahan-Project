# Changelog — AIPC

> تغییرات نسخه‌بندی‌شدهٔ خود AIPC. هر تغییر با دلیل ثبت می‌شود و بازگشت به نسخهٔ قبلی از تاریخچهٔ Git ممکن است.

## 1.0.1 — 2026-12-05

### اصلاح‌شده
- **شکاف مانیتورینگ:** `sync-github.mjs --check` قبلاً PRهای Merge‌شدهٔ بدون رکورد مأموریت را فقط چاپ می‌کرد و با exit 0 تمام می‌شد — یعنی CI هرگز قرمز نمی‌شد. حالا خروجی exit 1 دارد و job «AIPC Monitor» روی main و PR شکست می‌خورد.
- منطق پوشش به تابع مشترک `findUncoveredMergedPRs()` در `lib.mjs` منتقل شد تا `validate.mjs` و `sync-github.mjs` هرگز از هم فاصله نگیرند (تشخیص دوگانه = تضمین یکسان).
- رکورد M-2026-002 با Merger واقعی (MrOsram، 2026-12-05T10:13:07Z، 5f5c06b) به‌روزرسانی شد؛ snapshot PR #5 هم به MERGED همگام شد.

### تصمیم
- فقط «Merge بدون رکورد مأموریت» مانع CI می‌شود؛ drift سادهٔ snapshot (دادهٔ stale) فقط هشدار است چون با اجرای دوبارهٔ sync رفع می‌شود و تخلف محسوب نمی‌شود.

### تست‌ها
- تست مصنوعی: حذف پوشش PR #5 از missions.json → `--check` با exit 1 شکست خورد؛ بازگردانی → exit 0. (۲۴/۲۴ تست AIPC + validate سبز.)

## 1.0.0 — 2026-12-05

### افزوده‌شده
- ساختار کامل `.agent-intelligence/` (منبع واحد داده در `data/*.json` + نمای Markdown مشتق).
- روبرک‌ها و پروفایل‌های ارزیابی (`scripts/lib.mjs` + `policies/evaluation.md`): ۹ معیار پرامپت (مجموع ۱۰۰) با ۵ پروفایل، ۹ معیار تیم (مجموع ۱۰۰)، دسته‌بندی ۷گانهٔ PR.
- اسکریپت‌ها فقط با Node stdlib: `sync-github.mjs` (خواندن زندهٔ GitHub + تشخیص drift)، `evaluate-prompt.mjs`، `score-team.mjs`، `report.mjs`، `validate.mjs`.
- حافظهٔ دائمی: `memory/` (project-knowledge، lessons-learned، mistakes، successful-strategies، decisions).
- انتساب چندنقشی مأموریت‌ها در `data/missions.json` با اعتبارسنجی «نامشخص-با-دلیل».
- گزارش‌سازی خودکار: `report.mjs` (مأموریت/تیم/پروژه).
- تست‌های AIPC (`tests/`: rubric، دسته‌بندی، انتساب، اعتبارسنجی زنده).
- اتصال دائمی: `AGENTS.md` → `.agent-intelligence/CORE.md` + CI اختصاصی `.github/workflows/aipc-monitor.yml`.

### اصلاح‌شده
- باگ پیش‌فرض `--profile` در `evaluate-prompt.mjs` (پروفایل نامعتبر به‌جای پیش‌فرض خوانده می‌شد) — در همین نسخه رفع شد.

### محدودیت‌های شناخته‌شده (بهبود در نسخه‌های آینده)
- مانیتورینگ PR لحظه‌ای نیست (CI + اسکریپت).
- دادهٔ Review برای امتیازدهی تیم وجود ندارد (اطمینان امتیازها medium / medium-low).
- رکورد پرامپت برای PRهای ۱ تا ۳ موجود نیست (امتیاز `null` با دلیل).
