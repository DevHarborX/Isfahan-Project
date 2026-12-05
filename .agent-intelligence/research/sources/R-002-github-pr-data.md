# تحقیق R-002 — استخراج دادهٔ واقعی PRها از GitHub

- **تاریخ بررسی:** ۲۰۲۶-۱۲-۰۵
- **هدف:** مشخص کردن اینکه برای تحلیل PRها چه داده‌هایی از GitHub قابل استخراج است و چه فیلدهایی وجود ندارد.
- **منبع:** فراخوانی‌های واقعی `gh pr view 1..4 --json ...` و `gh pr checks` (دادهٔ زندهٔ همین مخزن).
- **یافته‌ها:**
  - موجود و قابل اتکا: `state`، `author.login`، `mergedBy.login`، `mergedAt`، `reviews[].state`، `authors` (نویسندگان کامیت با Co-authored-by)، `additions/deletions/changedFiles`، `commits`، `mergeable`، `mergeStateStatus`.
  - موجود نیست: `baseRefOid` (با `Unknown JSON field` رد شد)، فلگ `--stat` برای `gh pr diff`، فیلد `visibility` در `gh repo view` (با `isPrivate` جایگزین شد).
  - برای این مخزن: `reviews: []` در هر ۴ PR و `reviewDecision: ""` → هیچ Approval ثبت‌شده‌ای وجود ندارد.
- **تصمیم:** `sync-github.mjs` فقط روی فیلدهای موجود اتکا می‌کند؛ در صورت خطا بدون نوشتن دادهٔ ساختگی شکست می‌خورد. (جزئیات تجربه: `skills/experience/gh-json-fields.md`)
- **نتیجه:** `data/pull-requests.json` (snapshot ۲۰۲۶-۱۲-۰۵T08:03:14Z) و تحلیل‌های `github/pull-requests/` تولید شد.
