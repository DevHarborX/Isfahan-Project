# تجربهٔ استفاده از Skill: gh CLI

- **تاریخ:** ۲۰۲۶-۱۲-۰۵
- **نتیجه:** موفق (با اصلاح کوچک)

## چه کاری انجام شد
خواندن وضعیت واقعی PRهای ۱ تا ۴ (state، نویسنده، Merge کننده، reviews، تعداد تغییرات) برای AIPC.

## مشکل مشاهده‌شده
سه فیلد/فلگ پشتیبانی نمی‌شدند:
- `gh pr view 4 --json baseRefOid` → `Unknown JSON field`
- `gh pr diff 4 --stat` → `unknown flag: --stat`
- `gh repo view --json visibility` → `Unknown JSON field`

## راهکار
فقط از فیلدهای موجود استفاده شد: `headRefOid`، `mergeable`، `mergeStateStatus`، `reviews`، `authors`، `mergedBy`، `state`، `isPrivate`. همهٔ داده‌های نهایی از همین فیلدها استخراج شد.

## درس
قبل از اتکا به فیلد API، اول با `gh pr view --help` یا یک فراخوانی آزمایشی فیلدهای موجود را کشف کن؛ خطای `Unknown JSON field` یعنی داده از آن مسیر قابل اثبات نیست و باید مسیر دیگری پیدا شود (نه اینکه حدس زد).
