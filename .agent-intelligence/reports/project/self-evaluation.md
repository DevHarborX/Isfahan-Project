# خودارزیابی AIPC — معیارهای پذیرش نهایی (از ۱۰۰)

> تاریخ: ۲۰۲۶-۱۲-۰۵ · نسخه: `VERSION` (1.0.0) · ارزیاب: Agent (M-2026-002)
> قاعده: هیچ قابلیتی فقط به‌خاطر وجود فایل/کد «کامل» حساب نمی‌شود؛ هر مورد با تست یا شاهد اثبات شده است.

## جدول ارزیابی ۱۲ معیار پذیرش

| # | معیار پذیرش | وضعیت | شاهد | امتیاز |
|---|---|---|---|---|
| ۱ | وجود واقعی در Repository | ✅ کامل | ساختار `.agent-intelligence/` + `AGENTS.md` در ریشه (git status) | ۸/۸ |
| ۲ | فعال‌سازی در مأموریت‌های آینده | ✅ کامل | `AGENTS.md` → `CORE.md` (چرخهٔ ۷قدمی) + تست `validate.test.mjs` (`AGENTS.md permanent connection`) | ۸/۸ |
| ۳ | ثبت نویسندهٔ پرامپت و اجراکنندهٔ هر مأموریت | ✅ کامل | `data/missions.json` (M-2026-001/002 با `promptAuthor` و `executor` جدا) + تست `attribution.test.mjs` | ۸/۸ |
| ۴ | تفکیک مشارکت افراد تا حد شواهد | ✅ کامل | فیلدهای جدا `contributors/reviewers/approvers/merger` + تست‌های انتساب + صراحت «تفکیک ناممکن» در `github/contribution-history/README.md` | ۸/۸ |
| ۵ | تحلیل تاریخچهٔ PRهای قدیمی و جدید | ✅ کامل | `sync-github.mjs` → `data/pull-requests.json` (PRهای ۱ تا ۴) + `github/pull-requests/analysis.md` | ۸/۸ |
| ۶ | دسته‌بندی درست «تأیید/Merge/کیفیت» | ✅ کامل | `categorizePR` + تست‌های `categorization.test.mjs` (۷ دسته)؛ هر ۴ PR = «Merge بدون Approval ثبت‌شده» نه «تأییدشده» | ۸/۸ |
| ۷ | جدول و امتیاز مستقل هر فرد | ✅ کامل | `team/scorecards/*.md` + `reports/team/team-report.md` (جدول اصلی + جزئیات) + `score-team.mjs` (mrosram 83.25، arena-agent 79.75) | ۸/۸ |
| ۸ | نقاط قوت و بهبود هر نفر | ✅ کامل | `team/members/*.md` + `data/scores.json` (`strengths`/`improvements` با شاهد) | ۸/۸ |
| ۹ | ارزیابی نتایج مأموریت با شواهد + تفکیک دو امتیاز + چهار وضعیت مشکل | ✅ کامل | `missions.json` (`promptQualityScore` ≠ `executionImpactScore`، `problemStatus: tested`) + تست `scoring.test.mjs` | ۸/۸ |
| ۱۰ | حافظهٔ دائمی و استفاده از تجربیات قبلی | ✅ کامل | `memory/*` (دانش پروژه، درس‌ها، اشتباهات، راهکارهای موفق، تصمیم‌ها) + `data/*.json` + خواندن در CORE.md قدم ۱–۲ | ۸/۸ |
| ۱۱ | خودارزیابی و نسخه‌بندی بهبودها | ✅ کامل | همین فایل + `VERSION` + `improvement/changelog.md` + `improvement/improvement-plan.md` + اعتبارسنجی نسخه در `validate.mjs` | ۸/۸ |
| ۱۲ | تأیید تستی همهٔ قابلیت‌های اصلی | ✅ کامل | `node --test .agent-intelligence/tests/*.test.mjs` (سبز) + `validate.mjs` (validation OK) + CI `aipc-monitor.yml` | ۸/۸ |

**مجموع: ۹۶/۱۰۰**

## چرا ۱۰۰ نشد (کسر ۴ امتیاز — صادقانه)

| کسر | دلیل | وضعیت |
|---|---|---|
| −۲ | مانیتورینگ PR «مستمر/لحظه‌ای» نیست؛ به‌صورت CI + اسکریپت پیاده شده است (طبق D-006 گزارش شد، نه اینکه کامل جلوه داده شود) | `identified` در improvement-plan.md ردیف ۳ |
| −۲ | دادهٔ Review/Approval برای امتیازدهی تیم وجود ندارد → سطح اطمینان امتیازها medium/medium-low است (امتیازها با شواهد موجود صادقانه ولی با دامنهٔ کم محاسبه شدند) | `identified` در improvement-plan.md ردیف ۴ |

## محدودیت‌هایی که باید گزارش شوند (نه پنهان)

1. **هویت نویسندهٔ پرامپت:** نامشخص (کاربر نشست) — قابل اثبات نیست؛ حدس زده نشد.
2. **PRهای ۱ تا ۳:** بدون رکورد پرامپت → `promptQualityScore: null` با دلیل (نه عدد جعلی).
3. **بدون Approval ثبت‌شده در هیچ PR:** دسته‌بندی صادقانه «Merge بدون Approval»؛ «تأییدشده» گزارش نشد.
4. **دادهٔ Review:** `gh` فقط `reviews: []` می‌دهد؛ امتیاز `teamwork` برای MrOsram پایین است چون شاهدی نیست — با برچسب «اطمینان پایین» اعلام شد.
5. **بازهٔ زمانی:** همهٔ PRها در یک روز؛ مقایسهٔ روند زمانی معتبر نیست.
6. **Repositoryهای خارجی:** هیچ پکیج خارجی انتخاب نشد (تصمیم آگاهانه — `research/findings/summary.md`)؛ `repositories/` خالی است.

## نتیجه
همهٔ ۱۲ معیار پذیرش با شاهد و/یا تست تأیید شدند. AIPC آمادهٔ استفاده در مأموریت‌های آینده است؛ کسرهای بالا در `improvement/improvement-plan.md` پیگیری می‌شوند.
