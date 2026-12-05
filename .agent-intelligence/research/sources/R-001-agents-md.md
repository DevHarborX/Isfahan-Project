# تحقیق R-001 — قرارداد فایل دستورالعمل Agent (AGENTS.md)

- **تاریخ بررسی:** ۲۰۲۶-۱۲-۰۵
- **هدف:** انتخاب مکانیسم اتصال دائمی AIPC به چرخهٔ توسعه، طوری که به چت/مدل خاصی وابسته نباشد.
- **منابع (جست‌وی وب):**
  - `kingy.ai/news/the-definitive-guide-to-agents-md-...` — AGENTS.md فایل دستورالعمل متن‌فرمولاسیون (Vendor-neutral) در ریشهٔ مخزن است؛ نام رایج/استاندارد `AGENTS.md` با حروف بزرگ.
  - `agenticdevelopercookbook.com/guidelines/planning/code-quality/agent-instruction-files` — باید شامل فرمان‌های build/test/run، ساختار مخزن، قراردادها و محدودیت‌ها باشد؛ یک فایل canonical نگه دارید نه کپی‌های پراکنده.
  - `aaif.io/blog/writing-an-effective-agents-md` — هیچ Schema اجباری ندارد؛ شامل layout، دستورات، قوانین خاص مخزن و فایل‌های تولیدشده شود.
- **تصمیم:** `AGENTS.md` کوتاه در ریشهٔ Repository + ارجاع به `.agent-intelligence/CORE.md` برای جزئیات. (ADRs: D-004)
- **نتیجه:** پیاده‌سازی شد؛ با تست `validate.test.mjs` کنترل می‌شود که اتصال وجود دارد.
