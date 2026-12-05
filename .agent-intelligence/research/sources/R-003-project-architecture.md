# تحقیق R-003 — معماری و ابزارهای موجود پروژه

- **تاریخ بررسی:** ۲۰۲۶-۱۲-۰۵
- **هدف:** مرحلهٔ اول پیاده‌سازی AIPC — بررسی کامل وضعیت فعلی Repository قبل از طراحی معماری.
- **منابع:** مطالعهٔ داخلی `package.json`، `scripts/`، `src/`، `tests/`، `.github/workflows/static.yml`، `docs/PERFORMANCE.md` و بررسی فایل‌های دستورالعمل موجود.
- **یافته‌ها:**
  - ابزار توسعه: esbuild + Node test runner + Playwright + ESLint؛ چک `npm run check`.
  - هیچ `AGENTS.md`/دستورالعمل Agent و هیچ ساختار حافظهٔ Agent از قبل وجود نداشت.
  - بودجهٔ CI (HTML <20KB، بدون srcdoc) و کلید ذخیره `isfahan.cityplay.v10` قراردادهای حساسی‌اند که AIPC نباید بشکند.
  - سطح دسترسی GitHub: `gh` احراز هویت شده؛ مخزن Public؛ merge فقط از `main`.
- **تصمیم:** AIPC کاملاً افزایشی فقط در `.agent-intelligence/` + `AGENTS.md` + workflow اختصاصی؛ بدون تغییر `package.json`، `src/` یا تست‌های موجود. (ADRs: D-003، D-005)
- **نتیجه:** معماری طراحی و پیاده‌سازی شد (M-2026-002).
