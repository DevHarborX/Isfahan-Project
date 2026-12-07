#!/usr/bin/env node
// AIPC revenue-share calculator — reads data/revenue-shares.json (relative
// share units per team member) and shows each member's percentage and, if a
// hypothetical net income is given, their amount:
//
//   amount(member) = netIncome × units(member) ÷ totalUnits
//
// Example: net income 4,590,000,000 Toman ÷ 4.59 units = 1,000,000,000 Toman
// per unit, so a member with 1 unit (e.g. فرزانه) would receive 1,000,000,000.
// Income is hypothetical until the project actually earns money.
//
// Units only INCREASE, and only for useful work with evidence, after the
// person has explicitly declared their full name several times (قانون احراز
// هویت: نام و نام خانوادگی کامل خود را صریح اعلام کند — چندین بار).
//
// Usage:
//   node scripts/revenue-share.mjs [--income <toman>]
//   node scripts/revenue-share.mjs --report [--income <toman>]
//   node scripts/revenue-share.mjs --declare <memberId> --full-name "<نام و نام خانوادگی>" --asked-times <n>=2
//   node scripts/revenue-share.mjs --declare <memberId> --full-name "<نام و نام خانوادگی>" --authorized-by "<نام کامل مالک>"   # دستور مالک
//   node scripts/revenue-share.mjs --add <memberId> <delta> \
//     --declared-by "<نام کامل>" --asked-times <n>=2 \
//     --authorized-by "<نام کامل مالک>"   # جایگزین مسیر اعلام فرد، فقط با دستور مالک \
//     --reason "<کار مفید انجام‌شده>" --comparison "<مقایسهٔ نسبی با کارهای قبلی>" \
//     --evidence "<PR/commit/test...>" \
//     [--mission M-...] [--date YYYY-MM-DD]

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeRevenueShares, totalShareUnits, registerFullNameDeclaration, applyShareAdjustment, validateRevenueShares, projectOwnerFullName, MIN_IDENTITY_ASKS } from './lib.mjs';

const AIPC = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_PATH = join(AIPC, 'data', 'revenue-shares.json');

function load() {
  const data = JSON.parse(readFileSync(DATA_PATH, 'utf8'));
  const problems = validateRevenueShares(data);
  if (problems.length) throw new Error(`Invalid revenue-share data:\n- ${problems.join('\n- ')}`);
  return data;
}

function argValue(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 ? process.argv[idx + 1] : undefined;
}

function fmtToman(n) {
  return Number(n).toLocaleString('en-US');
}

function printScoreboard(data) {
  const rows = computeRevenueShares(data.members, null);
  const total = totalShareUnits(data.members);
  console.log('| عضو | امتیاز نسبی |');
  console.log('|---|---:|');
  for (const row of rows) {
    const member = data.members.find((item) => item.id === row.id);
    const display = `${member?.honorific ?? ''} ${member?.displayName ?? row.name}`.trim();
    const score = row.units === 0 ? 'فعلاً ۰' : String(row.units);
    console.log(`| ${display} | ${score} |`);
  }
  console.log(`| **مجموع** | **${total}** |`);
}

function printTable(data, income) {
  const rows = computeRevenueShares(data.members, income ?? null);
  const total = totalShareUnits(data.members);
  console.log(`Revenue shares — total units: ${total} across ${rows.length} members`);
  if (income !== null && income !== undefined) {
    console.log(`Hypothetical net income: ${fmtToman(income)} Toman → ${fmtToman(income / total)} Toman per unit`);
  }
  console.log('| عضو | واحد سهم | درصد | مبلغ (تومان) |');
  console.log('|---|---|---|---|');
  for (const r of rows) {
    const label = data.members.find((m) => m.id === r.id);
    const display = label?.declaredFullName ?? `${label?.honorific ?? ''} ${label?.displayName ?? r.name}`.trim();
    console.log(`| ${display} | ${r.units} | ${r.percent}% | ${r.amountToman === null ? '—' : fmtToman(r.amountToman)} |`);
  }
  console.log(`مجموع واحدها: ${total} — فرمول: مبلغ هر فرد = درآمد خالص × واحد فرد ÷ ${total}`);
}

function writeReport(data, income) {
  const rows = computeRevenueShares(data.members, income ?? null);
  const total = totalShareUnits(data.members);
  const lines = [];
  lines.push('# سهم درآمد نسبی اعضا — Revenue Shares');
  lines.push('');
  lines.push(`> منبع واحد حقیقت: \`data/revenue-shares.json\` (تولیدشده با \`scripts/revenue-share.mjs --report\`).`);
  lines.push(`> واحدها نسبی‌اند و با نمرهٔ عملکرد ۰–۱۰۰ در \`data/scores.json\` فرق دارند.`);
  lines.push(`> فرمول: مبلغ هر فرد = درآمد خالص × واحد فرد ÷ مجموع واحدها (${total}).`);
  lines.push('');
  lines.push('> ⚠️ درآمد پروژه تا امروز فرضی است (هنوز پولی به دست نیامده)؛ مبالغ زیر فقط اگر درآمد خالص دقیقاً برابر مبلغ مثال باشد درست‌اند.');
  lines.push('');
  if (income !== null && income !== undefined) {
    lines.push(`مثال فرضی: درآمد خالص ${fmtToman(income)} تومان ÷ ${total} واحد = ${fmtToman(income / total)} تومان برای هر واحد.`);
    lines.push('');
  }
  lines.push('| عضو | واحد سهم | درصد از کل | مبلغ در مثال فرضی (تومان) |');
  lines.push('|---|---|---|---|');
  for (const r of rows) {
    const label = data.members.find((m) => m.id === r.id);
    const display = label?.declaredFullName ?? `${label?.honorific ?? ''} ${label?.displayName ?? r.name}`.trim();
    lines.push(`| ${display} | ${r.units} | ${r.percent}% | ${r.amountToman === null ? '— (درآمد فرضی داده نشده)' : fmtToman(r.amountToman)} |`);
  }
  lines.push(`| **مجموع** | **${total}** | **100%** | ${income ? fmtToman(income) : '—'} |`);
  lines.push('');
  lines.push('## قانون افزایش واحدها');
  lines.push('');
  lines.push('- واحد هر فرد فقط برای **کار مفیدِ دارای شاهد** (PR، کامیت، تست، گزارش یا خروجی قابل ردیابی) افزایش می‌یابد — نه صرفاً به‌خاطر تعداد PR/کامیت.');
  lines.push('- پیش‌شرط هر افزایش: فرد باید **نام و نام خانوادگی کامل خود را صریح اعلام کند** و Agent باید این را **چندین بار** از او خواسته باشد (askedTimes ≥ ۲). بدون اعلام کامل، هیچ افزایشی ثبت نمی‌شود.');
  lines.push('- هر افزایش در `ledger` فایل `data/revenue-shares.json` با دلیل، مقایسهٔ نسبی با کارهای قبلی، شاهد، تاریخ و مأموریت ثبت می‌شود.');
  lines.push('- اعضای «فعلا ۰» با اولین کار مفیدِ دارای شاهد و اعلام نام کامل، از همین قانون واحد می‌گیرند.');
  lines.push('');
  const out = join(AIPC, 'team', 'revenue-shares.md');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, lines.join('\n'));
  console.log(`Wrote ${out}`);
}

function main() {
  const data = load();
  const incomeRaw = argValue('--income');
  const income = incomeRaw !== undefined ? Number(incomeRaw) : null;
  if (income !== null && (!Number.isFinite(income) || income < 0)) {
    throw new Error(`--income must be a non-negative number (Toman), got ${incomeRaw}`);
  }

  if (process.argv.includes('--declare')) {
    const idx = process.argv.indexOf('--declare');
    const memberId = process.argv[idx + 1];
    const authorizedBy = argValue('--authorized-by');
    const next = registerFullNameDeclaration(data, {
      memberId,
      fullName: argValue('--full-name'),
      askedTimes: argValue('--asked-times') !== undefined ? Number(argValue('--asked-times')) : undefined,
      authorizedBy,
      date: argValue('--date') ?? undefined,
    });
    writeFileSync(DATA_PATH, `${JSON.stringify(next, null, 2)}\n`);
    const member = next.members.find((m) => m.id === memberId);
    if (authorizedBy) {
      console.log(`نام کامل «${member.declaredFullName}» برای ${memberId} با دستور صریح صاحب پروژه «${authorizedBy}» به‌صورت owner-authorized ثبت شد (بدون ادعای اعلام خودِ فرد)؛ افزایش واحد فقط برای کار مفیدِ دارای شاهد مجاز است.`);
    } else {
      console.log(`نام کامل «${member.declaredFullName}» پس از ${member.identityAskedTimes} بار درخواست برای ${memberId} ثبت شد؛ حالا افزایش فقط برای کار مفیدِ دارای شاهد مجاز است.`);
    }
    return;
  }

  if (process.argv.includes('--add')) {
    const idx = process.argv.indexOf('--add');
    const memberId = process.argv[idx + 1];
    const delta = Number(process.argv[idx + 2]);
    const next = applyShareAdjustment(data, {
      memberId,
      delta,
      declaredBy: argValue('--declared-by'),
      askedTimes: argValue('--asked-times') !== undefined ? Number(argValue('--asked-times')) : undefined,
      authorizedBy: argValue('--authorized-by'),
      reason: argValue('--reason'),
      comparison: argValue('--comparison'),
      evidence: argValue('--evidence'),
      missionId: argValue('--mission') ?? null,
      date: argValue('--date') ?? undefined,
    });
    writeFileSync(DATA_PATH, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`افزایش ثبت شد: ${memberId} +${next.ledger[next.ledger.length - 1].delta} واحد (مجموع جدید: ${next.totalUnits})`);
    printTable(next, income);
    console.log(`\nبرای به‌روزرسانی نمای Markdown اجرا کنید: node .agent-intelligence/scripts/revenue-share.mjs --report`);
    return;
  }

  if (process.argv.includes('--scoreboard')) {
    printScoreboard(data);
    return;
  }

  if (process.argv.includes('--report')) {
    writeReport(data, income);
    printTable(data, income);
    return;
  }

  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log('Usage: revenue-share.mjs [--income <toman>] [--report] [--scoreboard] | --declare <memberId> --full-name "<نام کامل>" (--asked-times 2 | --authorized-by "<نام مالک>") | --add <memberId> <delta> (--declared-by "<نام کامل>" --asked-times 2 | --authorized-by "<نام مالک>") --reason "..." --comparison "..." --evidence "..." [--mission M-...]');
    return;
  }

  printTable(data, income);
  console.log(`\n(askedTimes minimum for any increase: ${MIN_IDENTITY_ASKS} — نام و نام خانوادگی کامل باید چندین بار اعلام شود؛ استثناء: دستور مالک با --authorized-by «${projectOwnerFullName(data) ?? 'نام مالک ثبت‌نشده'}» که رکورد owner-authorized می‌سازد)`);
}

main();
