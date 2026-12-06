# Skill Registry

> فقط Skillها/ابزارهایی که واقعاً در محیط این پروژه در دسترس‌اند. هیچ Skill فرضی/غیرموجودی ثبت نشده است. منبع واقعی: `data/skills.json` + `skills/experience/`.

## موجود و قابل استفاده

| Skill | وضعیت | کاربرد در AIPC |
|---|---|---|
| Node.js 22 stdlib (`node:fs`, `node:test`, `node:child_process`) | ✅ در دسترس | تمام اسکریپت‌های AIPC و تست‌ها بدون وابستگی خارجی |
| `gh` GitHub CLI (احراز هویت شده) | ✅ در دسترس | خواندن زندهٔ PR/Review/Commit — `sync-github.mjs` |
| `git` | ✅ در دسترس | commit/push/merge و احراز وضعیت شاخه |
| ابزارهای Node موجود در devDependencies (esbuild, eslint, playwright-core, sharp) | ✅ در دسترس | بیلد/تست/بازبینی پروژه؛ **هیچ وابستگی جدیدی اضافه نشده** |
| POLARIS local tools (Python stdlib) | ✅ در دسترس | context path ranking، archive-aware output compaction، measured file/byte metrics، task conflict/idempotency tracking، local content cache و benchmark پنج workload؛ جزئیات و محدودیت‌ها در `polaris-agent-optimization/README.md` |
| وب‌جست‌جو (جست‌وی اینترنتی) | ✅ در دسترس | تحقیق R-001 (قرارداد AGENTS.md) و R-003 |
| ریدر فایل/ویرایشگر/نویسندهٔ فایل، اجرای bash | ✅ در دسترس | پیاده‌سازی واقعی AIPC |
| پروسهٔ پس‌زمینه (dev server) | ✅ در دسترس | راستی‌آزمایی در صورت نیاز |

## ثبت‌نشده یا غیرموجود (صریحاً)

| Skill/امکان | دلیل |
|---|---|
| Webhook/زمان‌بند لحظه‌ای برای مانیتورینگ PR | در این محیط موجود نیست؛ مانیتورینگ با CI + `sync-github.mjs --check` جایگزین شد |
| ابزار Review/Approval ثبت‌کننده در GitHub | Review فقط توسط صاحب مخزن قابل ثبت است؛ AIPC فقط شواهد موجود را می‌خواند |
| دسترسی به داده‌های داخلی سازمانی/داده‌های خصوصی | در دسترس نیست؛ امتیازدهی با دادهٔ عمومی موجود انجام شد |

## تجربه‌ها

- موفق: استفادهٔ `gh` برای انتساب دقیق (authoredBy/mergedBy) — بدون حدس.
- موفق: Node stdlib برای اعتبارسنجی خودکار — بدون تغییر `package.json`.
- ناموفق/محدودیت: `gh pr view --json baseRefOid` و `--json visibility` وجود ندارند؛ با فیلدهای موجود (`headRefOid`، `isPrivate`) جایگزین شد. (جزئیات: `skills/experience/gh-json-fields.md`)

> برای تجربهٔ هر استفاده، فایل جداگانه در `skills/experience/` بنویسید و در `data/scores.json`-نماها ذخیره کنید.
