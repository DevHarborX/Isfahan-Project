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
│                              #   pull-requests, scores, revenue-shares, interactions, skills, research
├── policies/                  # evaluation · attribution · security · merge (policy)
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
│                              #   validate · report · revenue-share · browser/workbench
└── tests/                     # تست‌های AIPC (node --test)
```

## اصول کلیدی

1. **یک مکان برای همهٔ اطلاعات:** `data/*.json` منبع واحد است؛ Markdownها نمای مشتق‌اند.
2. **مانیتورینگ PR:** چون ممکن است کسی دستی تغییر بدهد و گزارش ننویسد، `sync-github.mjs` دادهٔ زندهٔ GitHub را می‌خواند و `validate.mjs` اگر PR Mergeشده‌ای رکورد مأموریت نداشته باشد شکست می‌خورد. در CI هم با `.github/workflows/aipc-monitor.yml` اجرا می‌شود.
3. **بدون آسیب به runtime:** ابزار Chromium/Playwright فقط devDependency است و وارد بیلد/اجرای وب‌سایت نمی‌شود؛ تغییرات سیاستی با تست/validator کنترل می‌شوند.
4. **صداقت داده و هویت:** هر پیام/پرامپت از هر فرد یا Agent، حتی هویت قبلاً ثبت‌شده، حداقل دو بار نام و نام خانوادگی کامل می‌خواهد؛ متن verbatim و جواب‌ها در `data/interactions.json` هستند. هر فایل/PR/کامیت با actor، مسیر، فایده و شاهد ثبت می‌شود. بدون هویت/شواهد، هیچ فردی امتیاز نمی‌گیرد.
5. **سهم درآمدی:** واحدهای نسبی ۱۲ نفر در `data/revenue-shares.json` هستند؛ با نمرهٔ عملکرد ۰–۱۰۰ فرق دارند و فقط برای کار مفید با شاهد/مقایسهٔ نسبی و پس از احراز هویت همان پیام افزایش می‌یابند. درآمد فعلاً فرضی است. محاسبه/گزارش: `node .agent-intelligence/scripts/revenue-share.mjs [--income <تومان>]` و `--report`.
6. **امتیاز سخت‌گیرانه و Merge:** ادعا، ظاهر، تعداد پیام/PR، مالکیت یا Merge امتیاز نیست؛ برای همه فقط فایدهٔ مفیدِ شواهدمحور ثبت می‌شود. مالک canonical بعد از checks سبز Merge می‌شود؛ دیگر اعضا Merge دستی دارند (جزئیات در `policies/merge.md`).

## دستورات سریع

```bash
node .agent-intelligence/scripts/sync-github.mjs --check   # بررسی drift در PRها
node .agent-intelligence/scripts/sync-github.mjs           # به‌روزرسانی snapshot
node .agent-intelligence/scripts/validate.mjs              # اعتبارسنجی یکپارچگی
node .agent-intelligence/scripts/score-team.mjs            # بازتولید Scorecardها
node .agent-intelligence/scripts/revenue-share.mjs --income 4590000000 --report # محاسبهٔ مثال فرضی
npm run browser:inspect -- http://127.0.0.1:4173/Isfahan-Project/ # Chromium + screenshot
npm run toolbox -- add https://github.com/OWNER/REPOSITORY.git --install # workbench مجزا
node .agent-intelligence/scripts/report.mjs --mission M-2026-002
node --test .agent-intelligence/tests/*.test.mjs           # تست‌های AIPC
npm run polaris:test && npm run polaris:benchmark          # تست و اندازه‌گیری فایل/بایت POLARIS (نه token)
```

## سهم درآمد نسبی

- ۱۲ عضو انسانی طبق فهرست اعلامی صاحب پروژه در `data/revenue-shares.json` ثبت شده‌اند؛ مبالغ اولیه مجموعاً **۴٫۵۹ واحد** است.
- هر واحد درصد ثابتی از درآمد نیست؛ سهم فرد = واحدهای او ÷ مجموع واحدها. در مثال فرضی ۴٬۵۹۰٬۰۰۰٬۰۰۰ تومان درآمد خالص، ارزش هر واحد ۱٬۰۰۰٬۰۰۰٬۰۰۰ تومان می‌شود. پروژه تاکنون درآمدی کسب نکرده و این فقط محاسبهٔ فرضی است.
- نام/هویت آرمان خراسانی‌نیا و پیوند GitHub ‏MrOsram را خود فرد صریحاً اعلام کرده و ثبت شده است؛ این اتصال خودش باعث افزایش امتیاز یا سهم نشد. ۱۱ عضو دیگر هنوز نام کامل را شخصاً اعلام نکرده‌اند و تا احراز هویت چندباره، افزایش سهم برایشان ممنوع است.
- نمرهٔ عملکرد ۰–۱۰۰ در `data/scores.json` مستقل از واحد سهم است.

## وضعیت فعلی

- نسخه: `VERSION` (۱٫۰٫۶)
- دادهٔ PRها: ۴ PR (۱ تا ۴) — هر ۴ مورد Merge شده‌اند و هیچ‌کدام Approval ثبت‌شده ندارند (دسته: «Merge بدون Approval ثبت‌شده»).
- اعضای دارای سابقهٔ فنی: GitHub ‏MrOsram alias عضو canonical آرمان خراسانی‌نیا است؛ arena-agent هویت Agent است. ۱۲ عضو با واحد سهم در `data/revenue-shares.json`؛ ۱۱ نفر دیگر در انتظار اعلام نام کامل هستند.
- خودارزیابی: `reports/project/self-evaluation.md`
