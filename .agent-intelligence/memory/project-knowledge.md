# دانش پروژه (Project Knowledge)

> فقط واقعیت‌هایی که از Repository قابل ردیابی‌اند. تاریخ بررسی: ۲۰۲۶-۱۲-۰۵.

## هویت و پشته

- نام: اصفهان — شهر قابل بازی (Isfahan CityPlay)، نسخهٔ `10.1.0` (`package.json`).
- پشته: Node.js `>=20.19.0` (توصیه: Node 22 LTS)، بیلد با esbuild (code-splitting، هش محتوا)، تست با Node test runner + Playwright (e2e).
- انتشار: GitHub Pages از پوشهٔ `dist/` با `.github/workflows/static.yml` (lint + unit + build + کنترل بودجهٔ HTML + deploy فقط برای push روی `main`).
- مخزن: Public (در زمان بررسی). آرشیو مرجع `ClassifiedP-live-main.zip` دست‌نخورده نگه داشته می‌شود.

## ساختار

```text
src/       # کد فعال: index.html/chop.html/admin-panel.html + app/data/shared/state/features/styles
assets/    # تصاویر WebP/SVG و فونت‌های WOFF2 بیرون از باندل JS
scripts/   # build.mjs (esbuild + SW) · build-sw.mjs · optimize-images.mjs · dev/preview/static-server
tests/     # unit/ (۵ فایل، ۱۲ تست) · e2e/ (smoke + auto-update) · perf/ (image-benchmark)
docs/      # PERFORMANCE.md + benchmarks/ (JSONهای CDP)
.agent-intelligence/  # حافظه و سیستم AIPC (همین زیرسیستم)
```

## قراردادهای حساس (نباید بشکنند)

- کلید اصلی ذخیره: `isfahan.cityplay.v10` با مهاجرت از `v9`/`v2`/`isf_ts` (`src/state/store.js`).
- پیام‌های `postMessage` بین والد و iframeها (`ISFAHAN_ADMIN_*` و `{chop:'over', score}`) و مسیرهای `#menu/<sid>` و `#club?sid=<sid>`.
- بودجهٔ CI: `dist/index.html` کمتر از ۲۰KB، بدون `srcdoc` و بدون payload تک‌فایلی.
- ترتیب cascade در `src/styles/index.css` حساس است و با تست `css-cascade.test.mjs` (هش SHA-256) کنترل می‌شود.
- پایپ‌لاین تصاویر (PR #4): نردبان Sharp با عرض‌های `[96,192,384,768]` محدود به عرض ذاتی، AVIF + WebP، مانیفست در `src/data/image-manifest.js` و منطق انتخاب در `src/shared/image.js`. آپدیت PWA بی‌صدا و اتمیک در `src/shared/updater.js` + `scripts/build-sw.mjs`.

## دستورات

```bash
npm ci
npm run dev        # توسعه روی 0.0.0.0:4173
npm run build      # بیلد production در dist/
npm run lint       # ESLint روی src/scripts/tests
npm test           # تست‌های واحد
npm run test:e2e   # تست‌های مرورگری (نیازمند Chromium)
npm run check      # lint + unit + build + e2e
```

## وضعیت GitHub (در زمان بررسی)

- ۴ PR (۱ تا ۴)، هر ۴ مورد Merge شده توسط MrOsram، هیچ Review/Approval ثبت‌شده‌ای وجود ندارد.
- نویسندهٔ همهٔ PRها: MrOsram؛ Co-author کامیت‌ها: MrOsram + arena-agent.
- هیچ سیستم Agent/دستورالعمل دائمی از قبل وجود نداشت؛ AIPC از صفر ساخته شد.
