# پروفایل هویت فنی: MrOsram (alias آرمان خراسانی‌نیا)

> این شناسهٔ GitHub و شناسهٔ قدیمی `mrosram` متعلق به عضو canonical `khorasani-nia` است؛ خود فرد هم‌ارزی را در M-2026-006 صریحاً اعلام کرد. شخص/سهم جداگانه نیست. پروفایل canonical: [`khorasani-nia.md`](khorasani-nia.md).

| فیلد | مقدار |
|---|---|
| شناسه | `mrosram` |
| نام/شناسهٔ GitHub | `MrOsram` (پروفایل: نام نمایشی Arman در `gh api user`) |
| نوع | انسان |
| مالک مخزن | بله (`MrOsram/Isfahan-Project`) |
| سطح اطمینان امتیاز | medium (نمونهٔ ۴ PR، بدون Review ثبت‌شده) |

## آمار شاهدی (از دادهٔ واقعی GitHub)

- PR تأییدشده (Approval ثبت‌شده): **۰** — هیچ Review در هیچ‌کدام از PRهای ۱ تا ۴ ثبت نشده است.
- PR Merge شده: **۴** (همهٔ PRها — نویسنده و Merge کننده: خود او).
- نقش‌ها در PRها: نویسندهٔ PR + Merge کننده (هر ۴ مورد)؛ Reviewer/Approver: ثبت‌نشده.
- شاهد: `gh pr view 1..4 --json author,mergedBy,reviews` → `author: MrOsram`، `mergedBy: MrOsram`، `reviews: []`.

## دستاوردها (با شاهد)

- **بهترین کار:** PR #1 — استخراج ماژولار ۱۶۱ فایلی با کاهش ۸۶٪ حجم انتقال اولیه و Lighthouse ۴۱→۹۶ (`docs/PERFORMANCE.md`).
- **مهم‌ترین مشکل حل‌شده:** مونولیت ۳.۴۷ مگابایتی با Base64 (TBT بالا، LCP ~۱۱s) → اپ ماژولار با بودجهٔ CI.
- **بیشترین تأثیر مثبت:** ترکیب PR #1 (حجم) و PR #4 (بایت تصاویر −۶۱٪، oversized صفر، آپدیت اتمیک PWA) — هر دو با اندازه‌گیری مستند.
- **باکیفیت‌ترین PR (در دادهٔ موجود):** PR #4 — ۷۶ فایل با مانیفست تصویر، تست واحد + e2e + بنچمارک، توضیح کامل در PR body.

## نقاط قابل بهبود

- ثبت Review/Approval در GitHub (در حال حاضر «تأیید» و «Merge» قابل تفکیک نیستند چون Approval اصلاً ثبت نشده است).
- ثبت رکورد پرامپت برای مأموریت‌ها (برای PRهای ۱ تا ۳ پرامپتی در Repository نیست).

> امتیاز کلی و شواهد هر معیار: `data/scores.json` و `team/scorecards/mrosram.md` (تولیدشده با `score-team.mjs`).
