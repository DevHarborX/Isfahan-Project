#!/usr/bin/env node
// AIPC GitHub sync — pulls REAL Pull Request data from GitHub via `gh` CLI and
// regenerates the snapshot in .agent-intelligence/data/pull-requests.json plus
// human-readable analysis under .agent-intelligence/github/.
//
// Why this exists: people sometimes push changes manually without writing a
// mission report. This script is the safety net — it always reads live GitHub
// state, so drift (new/merged PRs without mission records) is detectable.
//
// Usage:
//   node .agent-intelligence/scripts/sync-github.mjs          # sync + write
//   node .agent-intelligence/scripts/sync-github.mjs --check  # report drift only
//
// Exit codes:
//   0 = OK (drift may still be printed as a warning — a stale snapshot is
//       fixed by re-running sync).
//   1 = a PR that is MERGED on GitHub has NO mission record (the "someone
//       merged manually without writing a report" violation), or `gh` failed.
//       This is what makes the CI monitor actually fail, not just log.
//
// Requires: `gh` CLI authenticated (same auth as the rest of the repo tooling).
// Never fabricates data: if `gh` is unavailable it fails loudly and writes nothing.

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { categorizePR, countApprovals, PR_CATEGORIES, findUncoveredMergedPRs } from './lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const AIPC = join(ROOT, '.agent-intelligence');
const DATA_FILE = join(AIPC, 'data', 'pull-requests.json');
const CHECK_ONLY = process.argv.includes('--check');

function gh(args) {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', cwd: ROOT });
  } catch (err) {
    throw new Error(
      `gh CLI failed (${args.join(' ')}): ${err.stderr?.toString() ?? err.message}. ` +
        'Is `gh` installed and authenticated? Refusing to write fabricated data.',
    );
  }
}

function ghJson(args) {
  return JSON.parse(gh(args));
}

function fetchPullRequests() {
  const list = ghJson([
    'pr', 'list', '--state', 'all', '--limit', '200', '--json',
    'number,title,author,state,mergedAt,createdAt,url,headRefName,baseRefName,' +
      'additions,deletions,changedFiles,reviewDecision',
  ]);
  return list.map((pr) => {
    const detail = ghJson(['pr', 'view', String(pr.number), '--json', 'reviews,commits,files,mergedBy']);
    const approvals = countApprovals(detail.reviews);
    const reviewers = [...new Set((detail.reviews ?? []).map((r) => r.author?.login).filter(Boolean))];
    const contributors = [
      ...new Set((detail.commits ?? []).flatMap((c) => (c.authors ?? []).map((a) => a.login).filter(Boolean))),
    ];
    const record = {
      number: pr.number,
      title: pr.title,
      url: pr.url,
      author: pr.author?.login ?? 'unknown',
      contributors,
      reviewers,
      approvals,
      reviewDecision: pr.reviewDecision ?? null,
      state: pr.state,
      mergedBy: detail.mergedBy?.login ?? null,
      createdAt: pr.createdAt,
      mergedAt: pr.mergedAt ?? null,
      headRefName: pr.headRefName,
      baseRefName: pr.baseRefName,
      changedFiles: pr.changedFiles,
      additions: pr.additions,
      deletions: pr.deletions,
      changedFilePaths: (detail.files ?? []).map((f) => f.path),
      linkedIssues: [], // gh pr view does not expose this reliably; stays empty until evidenced
      category: categorizePR({ state: pr.state, approvals, reviewDecision: pr.reviewDecision ?? null }),
      // Quality/impact are human assessments with evidence, never auto-invented.
      quality: null,
      impact: null,
    };
    return record;
  });
}

function renderAnalysis(records, syncedAt) {
  const byCategory = {};
  for (const r of records) {
    (byCategory[r.category] ??= []).push(r);
  }
  const lines = [];
  lines.push('# تحلیل Pull Requestها (تولیدشده خودکار — دست‌نخورده ویرایش نکنید)');
  lines.push('');
  lines.push(`- آخرین همگام‌سازی: \`${syncedAt}\``);
  lines.push('- منبع: GitHub API از طریق \`gh\` CLI (دادهٔ زنده، نه حدس).');
  lines.push('- توجه: «تأیید» (Approval)، «Merge» و «کیفیت واقعی کد» سه مفهوم جدا هستند و در دسته‌بندی با هم قاطی نشده‌اند.');
  lines.push('');
  lines.push('## همهٔ Pull Requestها');
  lines.push('');
  lines.push('| # | عنوان | نویسنده | وضعیت | دسته | تأییدها | Merge توسط | ایجاد | Merge | فایل‌ها | +/− |');
  lines.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of records) {
    lines.push(
      `| [#${r.number}](${r.url}) | ${r.title} | ${r.author} | ${r.state} | ${PR_CATEGORIES[r.category]} | ${r.approvals} | ${r.mergedBy ?? '—'} | ${r.createdAt} | ${r.mergedAt ?? '—'} | ${r.changedFiles} | +${r.additions}/−${r.deletions} |`,
    );
  }
  lines.push('');
  lines.push('## دسته‌بندی');
  lines.push('');
  for (const [key, label] of Object.entries(PR_CATEGORIES)) {
    const items = byCategory[key] ?? [];
    lines.push(`### ${label} (${items.length})`);
    lines.push('');
    if (items.length === 0) {
      lines.push('موردی نیست.');
    } else {
      for (const r of items) lines.push(`- [#${r.number}](${r.url}) — ${r.title} (${r.author})`);
    }
    lines.push('');
  }
  lines.push('## مشارکت‌کنندگان واقعی (از نویسندگان کامیت‌ها)');
  lines.push('');
  const contrib = {};
  for (const r of records) {
    for (const c of r.contributors) (contrib[c] ??= []).push(r.number);
  }
  for (const [login, nums] of Object.entries(contrib)) {
    lines.push(`- **${login}**: مشارکت در PRهای ${nums.map((n) => `#${n}`).join('، ')}`);
  }
  if (Object.keys(contrib).length === 0) lines.push('داده‌ای ثبت نشده است.');
  lines.push('');
  lines.push('> این فایل با هر اجرای `sync-github.mjs` بازنویسی می‌شود. ارزیابی کیفی (Quality/Impact) در `data/pull-requests.json` به‌صورت دستی و با ذکر شاهد تکمیل می‌شود، نه در این فایل.');
  return lines.join('\n');
}

function renderReviews(records) {
  const lines = ['# شواهد بررسی و تأیید (Reviews / Approvals)', '', 'استخراج زنده از GitHub. خالی بودن یعنی «هیچ Review ثبت‌شده‌ای در GitHub نیست»، نه اینکه بررسی انجام نشده باشد.'];
  lines.push('');
  for (const r of records) {
    lines.push(`## PR #${r.number} — ${r.title}`);
    lines.push('');
    lines.push(`- نویسنده: ${r.author} | وضعیت: ${r.state} | دسته: ${PR_CATEGORIES[r.category]}`);
    lines.push(`- بررسی‌کنندگان ثبت‌شده: ${r.reviewers.length ? r.reviewers.join('، ') : 'هیچ‌کدام (ثبت نشده)'}`);
    lines.push(`- تأییدهای ثبت‌شده (APPROVED): ${r.approvals}`);
    lines.push(`- reviewDecision: ${r.reviewDecision ?? '—'}`);
    lines.push(`- Merge توسط: ${r.mergedBy ?? '—'}`);
    lines.push('');
  }
  return lines.join('\n');
}

function main() {
  const records = fetchPullRequests();
  const syncedAt = new Date().toISOString();
  const snapshot = {
    syncedAt,
    source: 'gh pr list/view (live GitHub data)',
    note: 'Generated by scripts/sync-github.mjs. Do not edit by hand; re-run the script.',
    pullRequests: records,
  };

  // Drift detection vs previous snapshot (manual changes without reports).
  let previous = null;
  if (existsSync(DATA_FILE)) {
    try {
      previous = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
    } catch {
      previous = null;
    }
  }
  const prevByNumber = new Map((previous?.pullRequests ?? []).map((r) => [r.number, r]));
  const drift = [];
  for (const r of records) {
    const prev = prevByNumber.get(r.number);
    if (!prev) drift.push(`PR #${r.number} جدید است (در snapshot قبلی نبود): ${r.title}`);
    else if (prev.state !== r.state || prev.category !== r.category) {
      drift.push(`PR #${r.number} تغییر کرده: ${prev.state}/${prev.category} → ${r.state}/${r.category}`);
    }
  }
  for (const [num] of prevByNumber) {
    if (!records.some((r) => r.number === num)) drift.push(`PR #${num} در GitHub نیست ولی در snapshot هست.`);
  }

  console.log(`Synced ${records.length} PR(s) at ${syncedAt}`);
  if (drift.length) {
    console.log('Drift detected (snapshot stale — re-run sync to refresh):');
    for (const d of drift) console.log(`  - ${d}`);
  } else {
    console.log('No drift vs previous snapshot.');
  }

  // The violation that must FAIL (exit 1), checked against LIVE GitHub data so
  // a stale snapshot can never hide an unreported manual merge.
  let missions = [];
  try {
    missions = JSON.parse(readFileSync(join(AIPC, 'data', 'missions.json'), 'utf8')).missions ?? [];
  } catch {
    missions = [];
  }
  const uncovered = findUncoveredMergedPRs(records, missions);
  if (uncovered.length) {
    console.log('VIOLATION — merged on GitHub without a mission report:');
    for (const p of uncovered) {
      console.log(`  - PR #${p.number} "${p.title}" (merged ${p.mergedAt ?? 'at unknown time'})`);
    }
    console.log('  Fix: run sync (write mode), add a record to data/missions.json, regenerate reports.');
  }

  if (CHECK_ONLY) {
    console.log('--check: no files written.');
    if (uncovered.length) {
      console.error(`FAIL: ${uncovered.length} merged PR(s) have no mission record.`);
      process.exit(1);
    }
    return;
  }

  mkdirSync(dirname(DATA_FILE), { recursive: true });
  writeFileSync(DATA_FILE, JSON.stringify(snapshot, null, 2) + '\n');
  mkdirSync(join(AIPC, 'github', 'pull-requests'), { recursive: true });
  mkdirSync(join(AIPC, 'github', 'reviews'), { recursive: true });
  mkdirSync(join(AIPC, 'github', 'contribution-history'), { recursive: true });
  writeFileSync(join(AIPC, 'github', 'pull-requests', 'analysis.md'), renderAnalysis(records, syncedAt));
  writeFileSync(join(AIPC, 'github', 'reviews', 'summary.md'), renderReviews(records));
  const contribLines = [
    '# تاریخچهٔ مشارکت (Contribution History)',
    '',
    `آخرین همگام‌سازی: \`${syncedAt}\` — منبع: نویسندگان کامیت‌های هر PR از GitHub.`,
    '',
  ];
  const contrib = {};
  for (const r of records) for (const c of r.contributors) (contrib[c] ??= []).push(r);
  for (const [login, prs] of Object.entries(contrib)) {
    contribLines.push(`## ${login}`);
    contribLines.push('');
    for (const r of prs) contribLines.push(`- PR #${r.number} (${r.state}): ${r.title}`);
    contribLines.push('');
  }
  writeFileSync(join(AIPC, 'github', 'contribution-history', 'summary.md'), contribLines.join('\n'));
  console.log(`Wrote ${DATA_FILE} and github/ analysis.`);
}

main();
