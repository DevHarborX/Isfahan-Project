#!/usr/bin/env node
// AIPC team scorer — reads data/scores.json (per-criterion scores + evidence),
// computes weighted totals with the rubric in lib.mjs, and writes scorecards
// under team/scorecards/ plus a scoreboard snapshot under
// team/performance-history/.
//
// Usage: node .agent-intelligence/scripts/score-team.mjs [--date YYYY-MM-DD]

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEAM_CRITERIA, weightedScore, weightsFromCriteria } from './lib.mjs';

const AIPC = join(dirname(fileURLToPath(import.meta.url)), '..');
const labels = Object.fromEntries(TEAM_CRITERIA.map((c) => [c.key, c.labelFa]));

function renderScorecard(member, total, breakdown) {
  const lines = [];
  lines.push(`# Scorecard — ${member.name} (${member.id})`);
  lines.push('');
  lines.push(`- نوع: ${member.type === 'agent' ? 'Agent' : 'انسان'}`);
  lines.push(`- شناسهٔ GitHub: ${member.github ?? '—'}`);
  lines.push(`- امتیاز کلی: **${total}/100**`);
  lines.push(`- سطح اطمینان: **${member.confidence}** — ${member.confidenceNote ?? ''}`);
  lines.push('');
  lines.push('## جزئیات امتیازها (شواهد واقعی)');
  lines.push('');
  lines.push('| معیار | وزن | امتیاز | شواهد |');
  lines.push('|---|---|---|---|');
  for (const b of breakdown) {
    const ev = member.evidence?.[b.key] ?? '—';
    lines.push(`| ${labels[b.key]} | ${b.weight} | ${b.score} | ${ev} |`);
  }
  lines.push('');
  lines.push('## نقاط قوت');
  lines.push('');
  for (const s of member.strengths ?? []) lines.push(`- ${s}`);
  lines.push('');
  lines.push('## زمینه‌های بهبود');
  lines.push('');
  for (const s of member.improvements ?? []) lines.push(`- ${s}`);
  lines.push('');
  lines.push('> امتیازها برای شفافیت و بهبود همکاری هستند، نه تنبیه. تعداد PR/کامیت به‌تنهایی معیار نیست؛ شواهد هر امتیاز در جدول بالا آمده است.');
  return lines.join('\n');
}

function main() {
  const data = JSON.parse(readFileSync(join(AIPC, 'data', 'scores.json'), 'utf8'));
  const weights = weightsFromCriteria(TEAM_CRITERIA);
  const dateIdx = process.argv.indexOf('--date');
  const date = (dateIdx !== -1 ? process.argv[dateIdx + 1] : undefined) ?? new Date().toISOString().slice(0, 10);

  const results = data.members.map((member) => {
    const { total, breakdown } = weightedScore(member.scores, weights);
    return { member, total, breakdown };
  });

  mkdirSync(join(AIPC, 'team', 'scorecards'), { recursive: true });
  mkdirSync(join(AIPC, 'team', 'performance-history'), { recursive: true });
  for (const { member, total, breakdown } of results) {
    writeFileSync(join(AIPC, 'team', 'scorecards', `${member.id}.md`), renderScorecard(member, total, breakdown));
  }

  const board = [
    '# Scoreboard — عملکرد تیم',
    '',
    `تاریخ: ${date} — منبع: data/scores.json (محاسبه با scripts/score-team.mjs)`,
    '',
    '| عضو تیم | نوع | PR تأییدشده | PR Merge شده | امتیاز | اطمینان |',
    '|---|---|---|---|---|---|',
  ];
  for (const { member, total } of results) {
    board.push(`| ${member.name} | ${member.type} | ${member.stats?.approvedPRs ?? '—'} | ${member.stats?.mergedPRs ?? '—'} | ${total}/100 | ${member.confidence} |`);
  }
  board.push('');
  board.push('> «PR تأییدشده» یعنی Approval ثبت‌شده در GitHub؛ «PR Merge شده» یعنی Merge. این دو یکی نیستند. اگر Approval ثبت نشده باشد، مقدار واقعی (۰) نمایش داده می‌شود، نه حدس.');
  writeFileSync(join(AIPC, 'team', 'performance-history', `${date}-scoreboard.md`), board.join('\n'));

  for (const { member, total } of results) {
    console.log(`${member.id}: ${total}/100 (confidence: ${member.confidence})`);
  }
}

main();
