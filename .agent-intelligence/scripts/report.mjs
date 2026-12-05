#!/usr/bin/env node
// AIPC mission report generator — builds a standard Mission Report from
// data/missions.json (+ PR snapshot + scoreboard) so reports are derived from
// the single source of truth instead of being hand-written copies.
//
// Usage: node .agent-intelligence/scripts/report.mjs --mission M-2026-002

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AIPC = join(dirname(fileURLToPath(import.meta.url)), '..');

function personLine(p) {
  if (!p) return '—';
  if (typeof p === 'string') return p;
  return p.name ?? '—';
}

function main() {
  if (process.argv.includes('--team')) return writeTeam();
  if (process.argv.includes('--project')) return writeProject();
  const idx = process.argv.indexOf('--mission');
  const id = idx !== -1 ? process.argv[idx + 1] : undefined;
  if (!id) throw new Error('Usage: report.mjs --mission <MISSION_ID> | --team | --project');
  const missions = JSON.parse(readFileSync(join(AIPC, 'data', 'missions.json'), 'utf8')).missions;
  const mission = missions.find((m) => m.id === id);
  if (!mission) throw new Error(`Mission ${id} not found in data/missions.json`);

  let prs = [];
  try {
    prs = JSON.parse(readFileSync(join(AIPC, 'data', 'pull-requests.json'), 'utf8')).pullRequests;
  } catch { /* snapshot may not exist yet */ }
  const prByNumber = new Map(prs.map((p) => [p.number, p]));

  const lines = [];
  lines.push(`# Mission Report — ${mission.id}`);
  lines.push('');
  lines.push('## مشخصات');
  lines.push('');
  lines.push('| مشخصه | مقدار |');
  lines.push('|---|---|');
  lines.push(`| شناسه مأموریت | ${mission.id} |`);
  lines.push(`| عنوان | ${mission.title} |`);
  lines.push(`| نویسنده پرامپت | ${personLine(mission.promptAuthor)} |`);
  lines.push(`| اجراکننده | ${personLine(mission.executor)} |`);
  lines.push(`| مشارکت‌کنندگان | ${(mission.contributors ?? []).map((c) => (typeof c === 'string' ? c : `${c.name} (${c.role ?? ''})`)).join('؛ ') || '—'} |`);
  lines.push(`| بررسی‌کنندگان | ${(mission.reviewers ?? []).map(personLine).join('؛ ') || 'ثبت نشده'} |`);
  lines.push(`| تأییدکنندگان | ${(mission.approvers ?? []).map(personLine).join('؛ ') || 'ثبت نشده'} |`);
  lines.push(`| Merge کننده | ${personLine(mission.merger)} |`);
  lines.push(`| تاریخ | ${mission.date} |`);
  lines.push(`| PRهای مرتبط | ${(mission.relatedPRs ?? []).map((n) => { const p = prByNumber.get(n); return p ? `[#${n}](${p.url})` : `#${n}`; }).join('، ') || '—'} |`);
  lines.push(`| امتیاز پرامپت | ${mission.promptQualityScore ?? 'قابل ارزیابی نیست (رکورد پرامپت موجود نیست)'} |`);
  lines.push(`| امتیاز اجرا | ${mission.executionImpactScore ?? 'قابل ارزیابی نیست'} |`);
  lines.push(`| وضعیت نهایی | ${mission.status} |`);
  lines.push(`| وضعیت مشکل | ${mission.problemStatus ?? '—'} |`);
  lines.push('');
  lines.push('## نتیجهٔ مأموریت');
  lines.push('');
  lines.push(mission.result ?? '—');
  lines.push('');
  if (mission.evidence?.length) {
    lines.push('## شواهد');
    lines.push('');
    for (const e of mission.evidence) lines.push(`- ${e}`);
    lines.push('');
  }
  if (mission.notes) {
    lines.push('## یادداشت‌ها');
    lines.push('');
    lines.push(mission.notes);
    lines.push('');
  }
  lines.push('> این گزارش به‌صورت خودکار از `data/missions.json` تولید شده است (scripts/report.mjs). برای تغییر، دادهٔ JSON را اصلاح و گزارش را بازتولید کنید.');

  mkdirSync(join(AIPC, 'reports', 'missions'), { recursive: true });
  const out = join(AIPC, 'reports', 'missions', `${mission.id}.md`);
  writeFileSync(out, lines.join('\n'));
  console.log(`Wrote ${out}`);
}

function loadJson(rel) {
  return JSON.parse(readFileSync(join(AIPC, rel), 'utf8'));
}

function writeTeam() {
  const scores = loadJson('data/scores.json');
  const prs = loadJson('data/pull-requests.json').pullRequests;
  const missions = loadJson('data/missions.json').missions;
  const lines = [];
  lines.push('# Team Report — گزارش عملکرد تیم');
  lines.push('');
  lines.push(`> تولیدشده با \`report.mjs --team\` از \`data/scores.json\` و snapshot PRها (${new Date().toISOString()}).`);
  lines.push('');
  lines.push('## جدول اصلی عملکرد اعضا');
  lines.push('');
  lines.push('| عضو تیم | تعداد مأموریت | PR تأییدشده | PR Merge شده | فعالیت‌های مهم | نقاط قوت | نقاط قابل بهبود | امتیاز |');
  lines.push('|---|---|---|---|---|---|---|---|');
  for (const m of scores.members) {
    const missionCount = missions.filter((x) =>
      x.promptAuthor?.name?.includes(m.name.split(' ')[0]) ||
      x.executor?.name?.includes(m.name.split(' ')[0]) ||
      (x.contributors ?? []).some((c) => (typeof c === 'string' ? c : c.name) === m.github)
    ).length;
    const important = (m.strengths?.[0] ?? '—').replace(/\|/g, '/');
    const strengths = (m.strengths ?? []).slice(1).join('؛ ').replace(/\|/g, '/') || m.strengths?.[0] || '—';
    const improvements = (m.improvements ?? []).join('؛ ').replace(/\|/g, '/');
    const total = Object.values(m.scores).reduce((a, b) => a + b, 0) / Object.keys(m.scores).length;
    lines.push(`| ${m.name} (${m.type}) | ${missionCount} | ${m.stats.approvedPRs} | ${m.stats.mergedPRs} | ${important} | ${strengths} | ${improvements} | ${total.toFixed(2)}/100 (اطمینان: ${m.confidence}) |`);
  }
  lines.push('');
  lines.push('## جدول جزئیات فعالیت افراد');
  lines.push('');
  lines.push('| نام فرد | مأموریت یا PR | نقش | کار انجام‌شده | نتیجه | امتیاز |');
  lines.push('|---|---|---|---|---|---|');
  for (const ms of missions) {
    for (const c of ms.contributors ?? []) {
      const name = typeof c === 'string' ? c : c.name;
      const role = typeof c === 'string' ? 'مشارکت‌کننده' : (c.role ?? 'مشارکت‌کننده');
      lines.push(`| ${name} | ${ms.id} | ${role} | ${ms.title.slice(0, 60)} | ${ms.status} | ${ms.executionImpactScore ?? '—'}/100 |`);
    }
  }
  lines.push('');
  lines.push('## پروفایل‌ها و شواهد کامل');
  lines.push('');
  lines.push('- Scorecardها: `team/scorecards/`');
  lines.push('- پروفایل خام: `team/members/`');
  lines.push('- منبع امتیازها: `data/scores.json`');
  lines.push('');
  lines.push('> عدالت: تعداد PR/کامیت به‌تنهایی معیار نیست؛ سطح اطمینان امتیاز همیشه اعلام شده است (policies/evaluation.md).');
  const out = join(AIPC, 'reports', 'team', 'team-report.md');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, lines.join('\n'));
  console.log(`Wrote ${out}`);
}

function writeProject() {
  const prs = loadJson('data/pull-requests.json').pullRequests;
  const missions = loadJson('data/missions.json').missions;
  const scores = loadJson('data/scores.json');
  const version = readFileSync(join(AIPC, 'VERSION'), 'utf8').trim();
  const byCategory = {};
  for (const p of prs) byCategory[p.category] = (byCategory[p.category] ?? 0) + 1;
  const lines = [];
  lines.push('# Project Report — وضعیت پروژه و AIPC');
  lines.push('');
  lines.push(`> تولیدشده با \`report.mjs --project\` · AIPC v${version} · ${new Date().toISOString()}`);
  lines.push('');
  lines.push('## وضعیت PRها (از دادهٔ واقعی GitHub)');
  lines.push('');
  lines.push('| دسته | تعداد |');
  lines.push('|---|---|');
  for (const [k, v] of Object.entries(byCategory)) lines.push(`| ${k} | ${v} |`);
  lines.push('');
  lines.push(`مجموع PRها: ${prs.length} — آخرین به‌روزرسانی snapshot: ${prs[0]?.syncedAt ?? '—'}`);
  lines.push('');
  lines.push('## مأموریت‌ها');
  lines.push('');
  lines.push('| ID | عنوان | وضعیت | پرامپت | اجرا |');
  lines.push('|---|---|---|---|---|');
  for (const m of missions) {
    lines.push(`| ${m.id} | ${m.title.slice(0, 50)} | ${m.status} | ${m.promptQualityScore ?? '—'} | ${m.executionImpactScore ?? '—'} |`);
  }
  lines.push('');
  lines.push('## عملکرد تیم (خلاصه)');
  lines.push('');
  for (const m of scores.members) {
    const total = Object.values(m.scores).reduce((a, b) => a + b, 0) / Object.keys(m.scores).length;
    lines.push(`- **${m.name}**: ${total.toFixed(2)}/100 (اطمینان: ${m.confidence}) — PR Merge: ${m.stats.mergedPRs}، PR تأییدشده: ${m.stats.approvedPRs}`);
  }
  lines.push('');
  lines.push('## خودارزیابی');
  lines.push('');
  lines.push('فایل مستقل: `reports/project/self-evaluation.md` (دستی، با معیارهای پذیرش ۱۲گانه).');
  const out = join(AIPC, 'reports', 'project', 'project-report.md');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, lines.join('\n'));
  console.log(`Wrote ${out}`);
}

main();
