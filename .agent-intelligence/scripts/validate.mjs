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
  findUncoveredMergedPRs, validateRevenueShares, validateInteractionLog,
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
  for (const criterion of Object.keys(member.scores ?? {})) {
    const evidence = member.evidence?.[criterion];
    if (typeof evidence !== 'string' || evidence.trim().length < 12) {
      problems.push(`Member ${member.id}: strict scoring requires criterion-specific, verifiable evidence for "${criterion}" (claims/appearance alone do not count)`);
    }
  }
}

// 4b. Revenue-share units are consistent (relative units, ledger honesty,
//     and no increase without a several-times-declared full name).
const revenueData = loadJson('data/revenue-shares.json');
if (revenueData) {
  problems.push(...validateRevenueShares(revenueData));
  if (revenueData.members?.length !== 12) {
    problems.push(`revenue-shares: expected the 12-person declared baseline roster, got ${revenueData.members?.length ?? 0}`);
  }
  if (Number(revenueData.baseline?.totalUnits) !== 4.59) {
    problems.push(`revenue-shares: initial baseline total must remain 4.59, got ${revenueData.baseline?.totalUnits}`);
  }
}

// 4c. Identity rule must be stated repeatedly for EVERY agent dependent on
//     this repository: the full name must be asked for and explicitly
//     declared several times before any work is attributed/scored to a person.
function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}
const IDENTITY_PHRASE = 'نام و نام خانوادگی کامل خود را';
const identityDocs = [
  ['AGENTS.md', join(ROOT, 'AGENTS.md'), 2],
  ['.agent-intelligence/CORE.md', join(AIPC, 'CORE.md'), 4],
  ['.agent-intelligence/policies/attribution.md', join(AIPC, 'policies/attribution.md'), 3],
  ['.agent-intelligence/policies/evaluation.md', join(AIPC, 'policies/evaluation.md'), 1],
  ['.agent-intelligence/policies/security.md', join(AIPC, 'policies/security.md'), 1],
];
for (const [label, path, min] of identityDocs) {
  if (!existsSync(path)) {
    problems.push(`Identity rule: missing ${label}`);
  } else {
    const count = countOccurrences(readFileSync(path, 'utf8'), IDENTITY_PHRASE);
    if (count < min) {
      problems.push(`Identity rule: "${IDENTITY_PHRASE}" appears ${count}x in ${label} (minimum ${min}) — the rule must be repeated several times in the rules for every dependent agent`);
    }
  }
}

// 5. Members must be evidenced identities only (no invented people).
const membersData = loadJson('data/members.json');
const memberRecords = membersData?.members ?? [];
const membersById = new Map(memberRecords.map((member) => [member.id, member]));
for (const member of memberRecords) {
  if (!member.evidence) problems.push(`Member ${member.id}: missing evidence of identity`);
  if (member.aliasOf) {
    const canonical = membersById.get(member.aliasOf);
    if (!canonical) problems.push(`Member ${member.id}: aliasOf references missing canonical member ${member.aliasOf}`);
    else if (canonical.aliasOf) problems.push(`Member ${member.id}: aliasOf must point directly to a canonical member, not alias ${member.aliasOf}`);
    else if (canonical.type !== member.type) problems.push(`Member ${member.id}: alias and canonical member types differ`);
  }
}
for (const scoredMember of scoresData?.members ?? []) {
  if (scoredMember.memberId) {
    const canonical = membersById.get(scoredMember.memberId);
    if (!canonical) problems.push(`Score member ${scoredMember.id}: memberId references missing member ${scoredMember.memberId}`);
    else if (canonical.aliasOf) problems.push(`Score member ${scoredMember.id}: memberId must point to canonical identity, not alias ${scoredMember.memberId}`);
    else if (scoredMember.id !== canonical.id && membersById.get(scoredMember.id)?.aliasOf !== canonical.id) {
      problems.push(`Score member ${scoredMember.id}: canonical memberId ${canonical.id} is not linked by an explicit alias`);
    }
  }
}
const interactionData = loadJson('data/interactions.json');
if (interactionData) {
  problems.push(...validateInteractionLog(interactionData, memberRecords, missions));
  for (const change of interactionData.changes ?? []) {
    const mission = missions.find((m) => m.id === change.missionId);
    const scoring = change.scoring ?? {};
    if (scoring.promptQualityScore !== undefined && mission && Number(mission.promptQualityScore) !== Number(scoring.promptQualityScore)) {
      problems.push(`change ${change.id}: promptQualityScore does not match mission ${mission.id}`);
    }
    if (Number(scoring.revenueShareDelta) > 0) {
      const ledgerMatch = (revenueData?.ledger ?? []).some((entry) =>
        entry.memberId === scoring.revenueShareRecipient && entry.missionId === change.missionId &&
        Math.abs(Number(entry.delta) - Number(scoring.revenueShareDelta)) < 0.005,
      );
      if (!ledgerMatch) problems.push(`change ${change.id}: useful prompt share increase has no matching ledger entry for its mission`);
    }
    const agentAdjustment = scoring.agentTeamScoreAdjustment;
    if (agentAdjustment) {
      const scored = scoresData?.members?.find((m) => m.id === agentAdjustment.memberId);
      if (!scored) problems.push(`change ${change.id}: agentTeamScoreAdjustment references missing scored member ${agentAdjustment.memberId}`);
      else {
        try {
          const actual = weightedScore(scored.scores ?? {}, weightsFromCriteria(TEAM_CRITERIA)).total;
          if (Math.abs(actual - Number(agentAdjustment.after)) > 0.005) problems.push(`change ${change.id}: recorded agent score after (${agentAdjustment.after}) does not match scorecard (${actual})`);
        } catch (err) {
          problems.push(`change ${change.id}: cannot validate recorded agent score after: ${err.message}`);
        }
      }
    }
  }
}

for (const mission of missions) {
  for (const role of ['promptAuthor', 'executor', 'merger', 'contributors', 'reviewers', 'approvers']) {
    const entries = Array.isArray(mission[role]) ? mission[role] : [mission[role]];
    for (const person of entries) {
      if (!person?.memberId) continue;
      const member = membersById.get(person.memberId);
      if (!member) problems.push(`Mission ${mission.id}: ${role} references missing memberId ${person.memberId}`);
      else if (member.aliasOf) problems.push(`Mission ${mission.id}: ${role} memberId ${person.memberId} must use canonical id ${member.aliasOf}`);
    }
  }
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

// 7. Permanent agent connections: all repository entrypoints must enforce CORE and recovery policy.
const agentsPath = join(ROOT, 'AGENTS.md');
const recoveryPath = join(ROOT, 'AUTONOMOUS-RECOVERY-PROTOCOL.md');
if (!existsSync(agentsPath)) {
  problems.push('Missing root AGENTS.md (permanent agent connection)');
} else {
  const agentsText = readFileSync(agentsPath, 'utf8');
  if (!agentsText.includes('.agent-intelligence/CORE.md')) problems.push('AGENTS.md does not reference .agent-intelligence/CORE.md');
  if (!agentsText.includes('AUTONOMOUS-RECOVERY-PROTOCOL.md')) problems.push('AGENTS.md does not require the autonomous recovery protocol');
}
if (!existsSync(join(AIPC, 'CORE.md'))) problems.push('Missing .agent-intelligence/CORE.md');
if (!existsSync(recoveryPath)) {
  problems.push('Missing root AUTONOMOUS-RECOVERY-PROTOCOL.md');
} else if (!readFileSync(recoveryPath, 'utf8').includes('Required recovery loop')) {
  problems.push('Autonomous recovery protocol is missing its required recovery loop');
}
for (const [rel, target] of [
  ['README.md', 'AUTONOMOUS-RECOVERY-PROTOCOL.md'],
  ['CLAUDE.md', 'AUTONOMOUS-RECOVERY-PROTOCOL.md'],
  ['GEMINI.md', 'AUTONOMOUS-RECOVERY-PROTOCOL.md'],
  ['.github/copilot-instructions.md', 'AUTONOMOUS-RECOVERY-PROTOCOL.md'],
  ['.cursor/rules/autonomous-recovery.mdc', 'AUTONOMOUS-RECOVERY-PROTOCOL.md'],
]) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) problems.push(`Missing mandatory agent/user recovery entrypoint: ${rel}`);
  else if (!readFileSync(path, 'utf8').includes(target)) problems.push(`${rel} does not link to ${target}`);
}

if (problems.length) {
  console.log(`AIPC validation FAILED with ${problems.length} problem(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('AIPC validation OK: rubrics, strict score evidence, identity aliases, interactions/change ledger, revenue shares, attribution, PR coverage, version and AGENTS.md connection all consistent.');
