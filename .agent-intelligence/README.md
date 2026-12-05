# Agent Intelligence & Performance Core (AIPC)

زیرسیستم دائمی، داخل-Repository برای: ثبت دقیق هویت و انتساب فعالیت‌ها، ارزیابی پرامپت‌ها و عملکرد تیم، تحلیل واقعی Pull Requestها، حافظهٔ ماندگار پروژه و خودبهبوددهی Agent.

> **شروع از اینجا:** هر Agent اول `CORE.md` را می‌خواند (اتصال دائمی از طریق `AGENTS.md` در ریشهٔ Repository). این README فقط نقشهٔ راه است.

## ساختار

```text
.agent-intelligence/
├── README.md                  # همین فایل (نقشهٔ راه)
├── CORE.md                    # پروتکل دائمی Agent — اول این را بخوانید
├── VERSION                    # نسخهٔ فعلی AIPC
├── data/                      # منبع واحد حقیقت (JSON): missions, members,
│                              #   pull-requests, scores, skills, research
├── policies/                  # evaluation.md (روبرک‌ها) · attribution.md · security.md
├── memory/                    # project-knowledge · lessons-learned · mistakes
│                              #   successful-strategies · decisions
├── prompts/history/           # متن پرامپت‌های بایگانی‌شده
├── prompts/evaluations/       # ارزیابی‌های پرامپت (امتیاز، قوت/ضعف، نسخهٔ بهینه)
├── team/members/              # پروفایل هر عضو (فقط هویت‌های دارای شاهد)
├── team/scorecards/           # Scorecard تولیدشده با score-team.mjs
├── team/performance-history/  # Scoreboardهای دوره‌ای
├── github/pull-requests/      # تحلیل خودکار PRها (sync-github.mjs)
├── github/reviews/            # شواهد Review/Approval
├── github/contribution-history/ # مشارکت واقعی (نویسندگان کامیت)
├── research/                  # منابع، Repositoryهای خارجی، یافته‌ها
├── skills/                    # registry.md + تجربهٔ استفاده از Skillها
├── reports/missions/          # گزارش استاندارد هر مأموریت (report.mjs)
├── reports/team/ · reports/project/  # گزارش‌های دوره‌ای
├── improvement/               # changelog.md + improvement-plan.md (خودبهبوددهی)
├── scripts/                   # lib · sync-github · evaluate-prompt · score-team
│                              #   validate · report (فقط Node stdlib)
└── tests/                     # تست‌های AIPC (node --test)
```

## اصول کلیدی

1. **یک مکان برای همهٔ اطلاعات:** `data/*.json` منبع واحد است؛ Markdownها نمای مشتق‌اند.
2. **مانیتورینگ PR:** چون ممکن است کسی دستی تغییر بدهد و گزارش ننویسد، `sync-github.mjs` دادهٔ زندهٔ GitHub را می‌خواند و `validate.mjs` اگر PR Mergeشده‌ای رکورد مأموریت نداشته باشد شکست می‌خورد. در CI هم با `.github/workflows/aipc-monitor.yml` اجرا می‌شود.
3. **بدون آسیب به پروژه:** AIPC فقط فایل اضافه می‌کند؛ کد، بیلد و تست‌های موجود دست نمی‌خورند و اسکریپت‌ها وابستگی جدیدی ندارند.
4. **صداقت داده:** هیچ نام/امتیاز/مشارکتی جعل نمی‌شود؛ «نامشخص» با دلیل، سطح اطمینان امتیازها و تفکیک «تأیید/ Merge/کیفیت» همیشه رعایت می‌شود.

## دستورات سریع

```bash
node .agent-intelligence/scripts/sync-github.mjs --check   # بررسی drift در PRها
node .agent-intelligence/scripts/sync-github.mjs           # به‌روزرسانی snapshot
node .agent-intelligence/scripts/validate.mjs              # اعتبارسنجی یکپارچگی
node .agent-intelligence/scripts/score-team.mjs            # بازتولید Scorecardها
node .agent-intelligence/scripts/report.mjs --mission M-2026-002
node --test .agent-intelligence/tests/*.test.mjs           # تست‌های AIPC
```

## وضعیت فعلی

- نسخه: `VERSION` (۱٫۰٫۰)
- دادهٔ PRها: ۴ PR (۱ تا ۴) — هر ۴ مورد Merge شده‌اند و هیچ‌کدام Approval ثبت‌شده ندارند (دسته: «Merge بدون Approval ثبت‌شده»).
- اعضا: ۲ هویت دارای شاهد (MrOsram و arena-agent)؛ بقیه «نامشخص».
- خودارزیابی: `reports/project/self-evaluation.md`
