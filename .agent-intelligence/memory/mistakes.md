# اشتباهات گذشته و راهکارهای اصلاحی

> فقط اشتباهاتی که در Repository شواهد دارند؛ هیچ موردی حدس زده نشده است.

| # | اشتباه/مشکل | شاهد | راهکار اصلاحی | وضعیت |
|---|---|---|---|---|
| ۱ | مونولیت تک‌فایلی ۳.۴۷ مگابایتی (Base64 تصاویر/فونت/بازی/پنل داخل HTML/JS) — LCP حدود ۱۱ ثانیه | `docs/PERFORMANCE.md`، PR #1 | استخراج ماژولار با esbuild، فایل‌های مستقل، code-splitting | `tested` (Lighthouse ۹۶، تست‌ها سبز) |
| ۲ | دانلود بیش‌ازنیاز تصاویر (تا ۱۸ برابر پیکسل) به‌خاطر نردبان ثابت بدون سقف عرض ذاتی | PR #4، `docs/benchmarks/` | نردبان محدود به عرض ذاتی + AVIF/WebP + `srcset`/`sizes` | `tested` (۹۹→۰ oversized، بایت −۶۱٪) |
| ۳ | Merge بدون Review/Approval ثبت‌شده در هر ۴ PR | `gh pr view` برای PRهای ۱ تا ۴ | ثبت Review در GitHub + دسته‌بندی صادقانه در AIPC | `identified` (هنوز اصلاح نشده؛ در improvement-plan.md) |
| ۴ | نبود رکورد پرامپت برای PRهای ۱ تا ۳ (امتیاز کیفیت پرامپت قابل محاسبه نیست) | نبود فایل رکورد در Repository | ثبت پرامپت در `prompts/history/` از این به بعد (CORE.md قدم ۴ و ۶) | `fixed` (برای مأموریت‌های جدید) |
| ۵ | نبود سیستم دستورالعمل دائمی برای Agentها (هر نشست از صفر شروع می‌شد) | نبود AGENTS.md/CLAUDE.md در بررسی اولیه | ساخت `AGENTS.md` + `.agent-intelligence/CORE.md` | `tested` (تست validate.test.mjs) |
| ۶ | hang شدن e2e وقتی مرورگر نیست: `resolveChromium()` بعد از `server.listen` پرتاب می‌شد و سرور باز می‌ماند (`npm run check` تا timeout بالا می‌ماند) | مشاهدهٔ مستقیم در این نشست؛ `tests/e2e/smoke.mjs` و `auto-update.mjs` | انتقال `resolveChromium()` به ابتدای `run()` قبل از build/listen — خروج سریع با خطای واضح | `tested` (۰٫۶s خروج به‌جای hang، lint و unit سبز) |
