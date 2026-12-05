#!/usr/bin/env node
// AIPC integrity validator — checks that memory data is complete, consistent
// and honest. This is the enforcement behind "monitor PRs even when someone
// forgets to write a report": every merged PR must be covered by a mission
// record, otherwise validation fails.
//
// Usage: node .agent-intelligence/scripts/validate.mjs
// Exit 0 = OK, exit 1 = problems found (listed on stdout).

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PROMPT_CRITERIA, TEAM_CRITERIA, PROMPT_WEIGHT_PROFILES,
  validateWeights, validateAttribution, weightedScore, weightsFromCriteria,
  findUncoveredMergedPRs,
} from './lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const AIPC = join(ROOT, '.agent-intelligence');
const problems = [];

function loadJson(rel) {
  const path = join(AIPC, rel);
  if (!existsSync(path)) {
    problems.push(`Missing data file: ${rel}`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    problems.push(`Invalid JSON in ${rel}: ${err.message}`);
    return null;
  }
}

// 1. Rubrics sum to 100 (default + every profile).
if (!validateWeights(weightsFromCriteria(PROMPT_CRITERIA))) problems.push('PROMPT_CRITERIA weights do not sum to 100');
if (!validateWeights(weightsFromCriteria(TEAM_CRITERIA))) problems.push('TEAM_CRITERIA weights do not sum to 100');
for (const [name, profile] of Object.entries(PROMPT_WEIGHT_PROFILES)) {
  if (!validateWeights(profile)) problems.push(`Prompt weight profile "${name}" does not sum to 100`);
}

// 2. Mission attribution completeness.
const missionsData = loadJson('data/missions.json');
const missions = missionsData?.missions ?? [];
for (const m of missions) problems.push(...validateAttribution(m));

// 3. Every merged PR must be covered by a mission record (the "manual change
//    without report" detector). Retrospective records count as coverage.
//    Uses the same shared helper as sync-github.mjs --check so the two
//    enforcement points can never disagree.
const prsData = loadJson('data/pull-requests.json');
for (const pr of findUncoveredMergedPRs(prsData?.pullRequests ?? [], missions)) {
  problems.push(`Merged PR #${pr.number} ("${pr.title}") has no mission record — run sync + write a report.`);
}

// 4. Team scores are computable and in range; every member has evidence.
const scoresData = loadJson('data/scores.json');
for (const member of scoresData?.members ?? []) {
  try {
    weightedScore(member.scores ?? {}, weightsFromCriteria(TEAM_CRITERIA));
  } catch (err) {
    problems.push(`Member ${member.id}: ${err.message}`);
  }
  if (!member.evidence || Object.keys(member.evidence).length === 0) {
    problems.push(`Member ${member.id}: no evidence recorded for scores`);
  }
  if (!member.confidence) problems.push(`Member ${member.id}: missing confidence level`);
}

// 5. Members must be evidenced identities only (no invented people).
const membersData = loadJson('data/members.json');
for (const member of membersData?.members ?? []) {
  if (!member.evidence) problems.push(`Member ${member.id}: missing evidence of identity`);
}

// 6. VERSION matches the latest changelog entry.
const versionPath = join(AIPC, 'VERSION');
const changelogPath = join(AIPC, 'improvement', 'changelog.md');
if (!existsSync(versionPath)) problems.push('Missing .agent-intelligence/VERSION');
if (!existsSync(changelogPath)) problems.push('Missing improvement/changelog.md');
if (existsSync(versionPath) && existsSync(changelogPath)) {
  const version = readFileSync(versionPath, 'utf8').trim();
  const changelog = readFileSync(changelogPath, 'utf8');
  if (!changelog.includes(version)) {
    problems.push(`VERSION (${version}) not found in changelog.md`);
  }
}

// 7. Permanent agent connection: root AGENTS.md must point to CORE.md.
const agentsPath = join(ROOT, 'AGENTS.md');
if (!existsSync(agentsPath)) {
  problems.push('Missing root AGENTS.md (permanent agent connection)');
} else if (!readFileSync(agentsPath, 'utf8').includes('.agent-intelligence/CORE.md')) {
  problems.push('AGENTS.md does not reference .agent-intelligence/CORE.md');
}
if (!existsSync(join(AIPC, 'CORE.md'))) problems.push('Missing .agent-intelligence/CORE.md');

if (problems.length) {
  console.log(`AIPC validation FAILED with ${problems.length} problem(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('AIPC validation OK: rubrics, attribution, PR coverage, scores, version and AGENTS.md connection all consistent.');
