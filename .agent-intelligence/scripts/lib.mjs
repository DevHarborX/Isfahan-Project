// AIPC shared library — scoring, PR categorization, attribution validation.
// Pure Node.js (no dependencies) so it runs anywhere Node >= 20 is available.
// This file is the single definition of rubrics and categories; policies/*.md
// document the same rules in human-readable form. If they ever disagree, this
// file wins and the docs must be updated (see policies/evaluation.md).

// --- Prompt evaluation rubric (weights sum to 100) ---------------------------
// Default profile "general". Other profiles adjust weights per mission type.
export const PROMPT_CRITERIA = [
  { key: 'clarity', labelFa: 'وضوح و دقت دستور', weight: 10 },
  { key: 'completeness', labelFa: 'کامل بودن و پوشش نیازها', weight: 10 },
  { key: 'technical', labelFa: 'صحت فنی', weight: 15 },
  { key: 'architecture', labelFa: 'سازگاری با معماری پروژه', weight: 15 },
  { key: 'feasibility', labelFa: 'امکان‌پذیری اجرا', weight: 10 },
  { key: 'value', labelFa: 'ارزش افزوده', weight: 15 },
  { key: 'creativity', labelFa: 'خلاقیت و نوآوری', weight: 10 },
  { key: 'risk', labelFa: 'مدیریت ریسک و امنیت', weight: 10 },
  { key: 'testability', labelFa: 'قابلیت تست و اندازه‌گیری', weight: 5 },
];

// Weight profiles per mission type. Each profile covers all criteria and
// sums to 100. "general" matches PROMPT_CRITERIA defaults.
export const PROMPT_WEIGHT_PROFILES = {
  general: {
    clarity: 10, completeness: 10, technical: 15, architecture: 15,
    feasibility: 10, value: 15, creativity: 10, risk: 10, testability: 5,
  },
  security: {
    clarity: 10, completeness: 10, technical: 20, architecture: 10,
    feasibility: 10, value: 10, creativity: 5, risk: 20, testability: 5,
  },
  design: {
    clarity: 15, completeness: 10, technical: 10, architecture: 10,
    feasibility: 10, value: 15, creativity: 20, risk: 5, testability: 5,
  },
  performance: {
    clarity: 10, completeness: 10, technical: 20, architecture: 15,
    feasibility: 10, value: 15, creativity: 5, risk: 5, testability: 10,
  },
  operational: {
    clarity: 15, completeness: 5, technical: 20, architecture: 10,
    feasibility: 20, value: 10, creativity: 0, risk: 15, testability: 5,
  },
};

// --- Team performance rubric (weights sum to 100) ----------------------------
export const TEAM_CRITERIA = [
  { key: 'technicalQuality', labelFa: 'کیفیت فنی کار', weight: 20 },
  { key: 'problemSolving', labelFa: 'میزان حل مشکلات واقعی', weight: 15 },
  { key: 'projectImpact', labelFa: 'تأثیر بر پیشرفت پروژه', weight: 15 },
  { key: 'codeQuality', labelFa: 'کیفیت و پایداری کد', weight: 10 },
  { key: 'creativity', labelFa: 'خلاقیت و ارائه راهکار جدید', weight: 10 },
  { key: 'testQuality', labelFa: 'کیفیت تست و رفع خطا', weight: 10 },
  { key: 'teamwork', labelFa: 'همکاری و مشارکت تیمی', weight: 10 },
  { key: 'responsibility', labelFa: 'مسئولیت‌پذیری و تکمیل مأموریت', weight: 5 },
  { key: 'documentation', labelFa: 'مستندسازی و انتقال دانش', weight: 5 },
];

// --- PR categories -----------------------------------------------------------
// Approval, merge and real code quality are three different concepts and are
// never conflated (see policies/attribution.md).
export const PR_CATEGORIES = {
  'approved-merged': 'تأییدشده و Merge شده',
  'approved-unmerged': 'تأییدشده اما Merge نشده',
  'merged-no-approval': 'Merge شده بدون Approval ثبت‌شده',
  rejected: 'ردشده (بسته‌شده با درخواست تغییرات)',
  'closed-unmerged': 'بسته‌شده بدون Merge',
  'pending-review': 'در انتظار بررسی',
  'changes-requested': 'دارای درخواست تغییرات',
};

// Categorize a PR from GitHub-shaped data:
// { state: 'OPEN'|'MERGED'|'CLOSED', approvals: number,
//   reviewDecision: 'APPROVED'|'CHANGES_REQUESTED'|...|null }
export function categorizePR(pr) {
  const approvals = Number(pr.approvals ?? 0);
  if (pr.state === 'MERGED') {
    return approvals > 0 ? 'approved-merged' : 'merged-no-approval';
  }
  if (pr.state === 'OPEN') {
    if (pr.reviewDecision === 'CHANGES_REQUESTED') return 'changes-requested';
    if (approvals > 0) return 'approved-unmerged';
    return 'pending-review';
  }
  // CLOSED without merge
  if (pr.reviewDecision === 'CHANGES_REQUESTED') return 'rejected';
  return 'closed-unmerged';
}

// --- Scoring -----------------------------------------------------------------
// scores: { criterionKey: 0..100 }, weights: { criterionKey: number }
// Returns { total, breakdown: [{key, score, weight, points}] }.
// Throws on missing criterion, out-of-range score, or weights not summing to 100.
export function weightedScore(scores, weights) {
  const keys = Object.keys(weights);
  const sum = keys.reduce((acc, k) => acc + Number(weights[k]), 0);
  if (Math.abs(sum - 100) > 1e-9) {
    throw new Error(`Weights must sum to 100, got ${sum}`);
  }
  const breakdown = keys.map((key) => {
    const score = scores[key];
    if (score === undefined || score === null) {
      throw new Error(`Missing score for criterion "${key}"`);
    }
    if (typeof score !== 'number' || Number.isNaN(score) || score < 0 || score > 100) {
      throw new Error(`Score for "${key}" must be a number in [0,100], got ${score}`);
    }
    const weight = Number(weights[key]);
    return { key, score, weight, points: (score * weight) / 100 };
  });
  const total = breakdown.reduce((acc, b) => acc + b.points, 0);
  return { total: Math.round(total * 100) / 100, breakdown };
}

export function weightsFromCriteria(criteria) {
  const weights = {};
  for (const c of criteria) weights[c.key] = c.weight;
  return weights;
}

export function validateWeights(weights) {
  const sum = Object.values(weights).reduce((a, b) => a + Number(b), 0);
  return Math.abs(sum - 100) < 1e-9;
}

// --- Attribution validation --------------------------------------------------
// A mission record must carry explicit attribution. Unknown is allowed ONLY
// when stated explicitly ("نامشخص") with a reason — never silently empty.
export const REQUIRED_MISSION_FIELDS = [
  'id', 'title', 'promptAuthor', 'executor', 'contributors', 'reviewers',
  'approvers', 'merger', 'date', 'relatedPRs', 'result', 'status',
];

export const PROBLEM_STATUSES = ['identified', 'verified', 'fixed', 'tested'];
export const MISSION_STATUSES = ['complete', 'incomplete', 'failed', 'retrospective'];

function isExplicitUnknown(person) {
  if (!person || typeof person !== 'object') return false;
  const name = String(person.name ?? '');
  return name.includes('نامشخص') || name.toLowerCase().includes('unknown');
}

export function validateAttribution(mission) {
  const problems = [];
  for (const field of REQUIRED_MISSION_FIELDS) {
    if (mission[field] === undefined || mission[field] === null || mission[field] === '') {
      problems.push(`Mission ${mission.id ?? '?'}: missing required field "${field}"`);
    }
  }
  // Prompt author and executor must be explicit (named or explicitly unknown).
  for (const role of ['promptAuthor', 'executor']) {
    const person = mission[role];
    if (person === undefined || person === null) continue; // already reported
    if (typeof person !== 'object' || !person.name) {
      problems.push(`Mission ${mission.id}: "${role}" must be an object with a name`);
    } else if (isExplicitUnknown(person) && !person.reason) {
      problems.push(`Mission ${mission.id}: "${role}" is unknown but has no reason`);
    }
  }
  // Merger may be pending (PR not merged yet) but must say so explicitly.
  if (mission.merger && typeof mission.merger === 'object' && !mission.merger.name) {
    problems.push(`Mission ${mission.id}: "merger" must have a name or an explicit pending/unknown note`);
  }
  // Roles are separate fields by design; guard against collapsing them into
  // a single "author" field (a common attribution error).
  if (mission.author !== undefined && mission.reviewers === undefined) {
    problems.push(`Mission ${mission.id}: ambiguous "author" field without separate roles`);
  }
  if (!Array.isArray(mission.contributors)) {
    problems.push(`Mission ${mission.id}: "contributors" must be an array`);
  }
  if (!Array.isArray(mission.reviewers)) {
    problems.push(`Mission ${mission.id}: "reviewers" must be an array`);
  }
  if (!Array.isArray(mission.approvers)) {
    problems.push(`Mission ${mission.id}: "approvers" must be an array`);
  }
  if (!Array.isArray(mission.relatedPRs)) {
    problems.push(`Mission ${mission.id}: "relatedPRs" must be an array`);
  }
  if (mission.problemStatus !== undefined && !PROBLEM_STATUSES.includes(mission.problemStatus)) {
    problems.push(`Mission ${mission.id}: invalid problemStatus "${mission.problemStatus}"`);
  }
  if (mission.status !== undefined && !MISSION_STATUSES.includes(mission.status)) {
    problems.push(`Mission ${mission.id}: invalid status "${mission.status}"`);
  }
  for (const scoreField of ['promptQualityScore', 'executionImpactScore']) {
    const v = mission[scoreField];
    if (v !== undefined && v !== null && (typeof v !== 'number' || v < 0 || v > 100)) {
      problems.push(`Mission ${mission.id}: "${scoreField}" must be null or in [0,100]`);
    }
  }
  return problems;
}

// Count approvals from a GitHub reviews array ([{state: 'APPROVED', ...}]).
export function countApprovals(reviews) {
  if (!Array.isArray(reviews)) return 0;
  return reviews.filter((r) => r.state === 'APPROVED').length;
}

// --- Mission coverage (the "merged without a report" detector) ---------------
// Every PR that is MERGED on GitHub must appear in some mission's relatedPRs.
// This works on LIVE data (not the snapshot), so a stale snapshot can never
// hide an unreported merge. Returns the uncovered merged PRs.
export function findUncoveredMergedPRs(pullRequests, missions) {
  const covered = new Set((missions ?? []).flatMap((m) => m?.relatedPRs ?? []));
  return (pullRequests ?? []).filter((p) => p?.state === 'MERGED' && !covered.has(p.number));
}
