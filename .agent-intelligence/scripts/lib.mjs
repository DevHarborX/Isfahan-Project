// AIPC shared library — scoring, PR categorization, attribution, share and interaction-log validation.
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

// --- Revenue-share units (relative, cumulative) ------------------------------
// Revenue share is NOT the 0..100 performance score. Each team member holds a
// relative number of units (e.g. 1.35, 1, 0.5) reflecting useful effort for
// the project so far. The units only ever increase, and only for useful work
// with evidence, after the person has explicitly declared their full name
// (نام و نام خانوادگی کامل) several times (see the identity rule below).
// A member's share of net income is: income × memberUnits ÷ totalUnits.
// Example (hypothetical): net income 4,590,000,000 Toman ÷ 4.59 units
// = 1,000,000,000 Toman per unit, so a member with 1 unit receives 1,000,000,000.
export const IDENTITY_RULE_EFFECTIVE_DATE = '2026-12-06';
export const MIN_IDENTITY_ASKS = 2; // «چندین بار» — agent must ask several times
export const OWNER_MEMBER_ID = 'khorasani-nia';

// Owner-authorization path (دستور مالک): per the project owner's standing
// order, the canonical owner (member id khorasani-nia) may explicitly
// authorize identity registration and share increases without the member's
// repeated self-declaration. Such records MUST be labeled owner-authorized
// (authorizedBy + identityStatus "owner-authorized", honest askedTimes=0)
// and are never presented as a self-declaration that did not happen.
export function projectOwnerFullName(data) {
  const owner = (data?.members ?? []).find((m) => m.id === OWNER_MEMBER_ID);
  const name = owner?.declaredFullName;
  return typeof name === 'string' && name.trim() ? name.trim() : null;
}

export function isOwnerAuthorization(data, authorizedBy) {
  const ownerName = projectOwnerFullName(data);
  return Boolean(authorizedBy && ownerName && String(authorizedBy).trim() === ownerName);
}

export function roundShareUnits(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function memberUnits(m) {
  const u = Number(m?.revenueShareUnits ?? m?.units ?? 0);
  return Number.isFinite(u) ? roundShareUnits(u) : NaN;
}

export function totalShareUnits(members) {
  return roundShareUnits((members ?? []).reduce((acc, m) => acc + (memberUnits(m) || 0), 0));
}

// members: [{id, declaredFullName?, displayName?, name?, revenueShareUnits}]
// Returns [{id, name, units, percent, amountToman|null}] in input order.
export function computeRevenueShares(members, netIncomeToman = null) {
  const total = totalShareUnits(members);
  return (members ?? []).map((m) => {
    const units = memberUnits(m);
    const percent = total > 0 ? Math.round(((units / total) * 100) * 10000) / 10000 : 0;
    const amountToman =
      netIncomeToman === null || netIncomeToman === undefined || total === 0
        ? null
        : Math.round((Number(netIncomeToman) * units) / total);
    return {
      id: m.id,
      name: m.declaredFullName ?? m.displayName ?? m.name ?? m.id,
      units,
      percent,
      amountToman,
    };
  });
}

// Validate data/revenue-shares.json content. Returns a list of problems.
export function validateRevenueShares(data) {
  const problems = [];
  const members = data?.members;
  if (!Array.isArray(members) || members.length === 0) {
    return ['revenue-shares: "members" must be a non-empty array'];
  }
  const seen = new Set();
  for (const m of members) {
    if (!m.id) problems.push('revenue-shares: member without id');
    else if (seen.has(m.id)) problems.push(`revenue-shares: duplicate member id "${m.id}"`);
    else seen.add(m.id);
    const units = Number(m.revenueShareUnits);
    if (!Number.isFinite(units) || units < 0) {
      problems.push(`revenue-shares: member ${m.id ?? '?'}: revenueShareUnits must be a finite number >= 0, got ${m.revenueShareUnits}`);
    } else if (Math.abs(units * 100 - Math.round(units * 100)) > 1e-6) {
      problems.push(`revenue-shares: member ${m.id}: revenueShareUnits must have at most 2 decimal places, got ${units}`);
    }
    if (!m.displayName && !m.declaredFullName && !m.name) {
      problems.push(`revenue-shares: member ${m.id ?? '?'}: missing displayName/declaredFullName`);
    }
    if (m.declaredFullName && String(m.declaredFullName).trim().split(/\s+/).filter(Boolean).length < 2) {
      problems.push(`revenue-shares: member ${m.id}: declaredFullName must contain first and last name`);
    }
    if (m.declaredFullName && m.identityStatus !== 'owner-authorized' && Number(m.identityAskedTimes ?? 0) < MIN_IDENTITY_ASKS) {
      problems.push(`revenue-shares: member ${m.id}: declaredFullName requires identityAskedTimes >= ${MIN_IDENTITY_ASKS} (full name must be asked several times) — or an explicit owner-authorized status`);
    }
  }
  const computed = totalShareUnits(members);
  if (data.totalUnits !== undefined && data.totalUnits !== null) {
    if (!Number.isFinite(Number(data.totalUnits)) || Math.abs(Number(data.totalUnits) - computed) > 0.005) {
      problems.push(`revenue-shares: declared totalUnits (${data.totalUnits}) does not match sum of member units (${computed})`);
    }
  }
  const baselineSum = roundShareUnits(members.reduce((acc, m) => acc + Number(m.baselineUnits ?? m.revenueShareUnits), 0));
  if (data.baseline?.totalUnits !== undefined && Math.abs(Number(data.baseline.totalUnits) - baselineSum) > 0.005) {
    problems.push(`revenue-shares: baseline totalUnits (${data.baseline.totalUnits}) does not match member baseline units (${baselineSum})`);
  }
  const byId = new Map(members.map((m) => [m.id, m]));
  const ledgerDeltas = new Map();
  for (const entry of data.ledger ?? []) {
    const member = byId.get(entry.memberId);
    if (!member) {
      problems.push(`revenue-shares ledger: unknown memberId "${entry.memberId}"`);
      continue;
    }
    const delta = Number(entry.delta);
    if (!Number.isFinite(delta) || delta <= 0) {
      problems.push(`revenue-shares ledger (${entry.memberId}): delta must be > 0 (units only increase for useful work), got ${entry.delta}`);
    }
    if (!entry.reason) problems.push(`revenue-shares ledger (${entry.memberId}): missing reason (useful work)`);
    if (!entry.comparison) problems.push(`revenue-shares ledger (${entry.memberId}): missing relative comparison to prior useful work`);
    if (!entry.evidence) problems.push(`revenue-shares ledger (${entry.memberId}): missing evidence`);
    if (!entry.date) problems.push(`revenue-shares ledger (${entry.memberId}): missing date`);
    const ownerAuthorized = isOwnerAuthorization(data, entry.authorizedBy);
    if (entry.authorizedBy && !ownerAuthorized) {
      problems.push(`revenue-shares ledger (${entry.memberId}): authorizedBy must be the project owner's declared full name, got "${entry.authorizedBy}"`);
    }
    if (!entry.declaredBy) {
      if (!ownerAuthorized) {
        problems.push(`revenue-shares ledger (${entry.memberId}): missing declaredBy — identity must be declared several times before any increase (or an owner-authorized entry with authorizedBy)`);
      }
    } else if (!member.declaredFullName || entry.declaredBy !== member.declaredFullName) {
      problems.push(`revenue-shares ledger (${entry.memberId}): declaredBy must exactly match the member's self-declared full name in data/revenue-shares.json`);
    }
    if (!ownerAuthorized) {
      const askedTimes = Number(entry.askedTimes);
      if (!Number.isFinite(askedTimes) || askedTimes < MIN_IDENTITY_ASKS) {
        problems.push(`revenue-shares ledger (${entry.memberId}): askedTimes for this adjustment must be finite and >= ${MIN_IDENTITY_ASKS}, got ${entry.askedTimes}`);
      }
    }
    ledgerDeltas.set(entry.memberId, roundShareUnits((ledgerDeltas.get(entry.memberId) ?? 0) + (Number.isFinite(delta) ? delta : 0)));
  }
  for (const member of members) {
    const baseline = Number(member.baselineUnits ?? member.revenueShareUnits);
    const expected = roundShareUnits(baseline + (ledgerDeltas.get(member.id) ?? 0));
    if (Number.isFinite(baseline) && Math.abs(Number(member.revenueShareUnits) - expected) > 0.005) {
      problems.push(`revenue-shares: member ${member.id}: current units (${member.revenueShareUnits}) do not equal baseline (${baseline}) + ledger increases (${ledgerDeltas.get(member.id) ?? 0}) = ${expected}`);
    }
  }
  return problems;
}

// Register a self-declared full name only after the person explicitly gives
// it in response to several requests. Caller records the number of asks; this
// function does not infer a person's identity from a surname, account, or PR.
// Owner-authorization exception (دستور مالک): when declaration.authorizedBy
// equals the project owner's declared full name, the registration is recorded
// as identityStatus "owner-authorized" with an honest askedTimes of 0.
export function registerFullNameDeclaration(data, declaration) {
  const member = (data?.members ?? []).find((m) => m.id === declaration?.memberId);
  if (!member) throw new Error(`Unknown memberId "${declaration?.memberId}"`);
  const fullName = String(declaration.fullName ?? '').trim().replace(/\s+/g, ' ');
  if (fullName.split(' ').filter(Boolean).length < 2) {
    throw new Error('fullName must include at least first and last name (نام و نام خانوادگی کامل)');
  }
  const ownerAuthorized = isOwnerAuthorization(data, declaration.authorizedBy);
  if (declaration.authorizedBy && !ownerAuthorized) {
    throw new Error(`authorizedBy must be the project owner's declared full name "${projectOwnerFullName(data) ?? '(owner identity not registered)'}", got "${declaration.authorizedBy}"`);
  }
  const askedTimes = ownerAuthorized ? 0 : Number(declaration.askedTimes ?? 0);
  if (!ownerAuthorized && (!Number.isFinite(askedTimes) || askedTimes < MIN_IDENTITY_ASKS)) {
    throw new Error(`askedTimes must be >= ${MIN_IDENTITY_ASKS} — ask the person to state their full name several times`);
  }
  const next = structuredClone(data);
  const target = next.members.find((m) => m.id === declaration.memberId);
  target.declaredFullName = fullName;
  target.identityAskedTimes = askedTimes;
  target.identityDeclaredOn = declaration.date ?? new Date().toISOString().slice(0, 10);
  if (ownerAuthorized) {
    target.identityStatus = 'owner-authorized';
    target.identityAuthorizedBy = declaration.authorizedBy;
    target.identityNote = `با دستور صریح صاحب پروژه «${declaration.authorizedBy}» ثبت شد؛ اعلام مستقیمِ چندبارهٔ خودِ فرد نیست و askedTimes صادقانه 0 است.`;
  } else {
    target.identityStatus = 'self-declared-after-repeated-asks';
  }
  return next;
}

// Apply one useful-work increase to a revenue-shares data object.
// Pure: returns a NEW data object; throws on any rule violation. The member
// must have a registered declaredFullName and the adjustment's declaredBy
// must match it exactly, with askedTimes >= MIN_IDENTITY_ASKS.
export function applyShareAdjustment(data, adj) {
  const member = (data?.members ?? []).find((m) => m.id === adj?.memberId);
  if (!member) throw new Error(`Unknown memberId "${adj?.memberId}"`);
  const delta = roundShareUnits(adj.delta);
  if (!Number.isFinite(delta) || delta <= 0) {
    throw new Error(`delta must be > 0 (units only increase for useful work), got ${adj.delta}`);
  }
  if (!adj.reason) throw new Error('reason is required (what useful work was done?)');
  if (!adj.evidence) throw new Error('evidence is required (PR/commit/test/report that proves the useful work)');
  const ownerAuthorized = isOwnerAuthorization(data, adj.authorizedBy);
  if (adj.authorizedBy && !ownerAuthorized) {
    throw new Error(`authorizedBy must be the project owner's declared full name "${projectOwnerFullName(data) ?? '(owner identity not registered)'}", got "${adj.authorizedBy}"`);
  }
  if (!ownerAuthorized) {
    if (!member.declaredFullName) {
      throw new Error(
        `Member ${member.id} has no registered full name yet. First the person must explicitly declare their full name (نام و نام خانوادگی کامل) several times and it must be registered in data/revenue-shares.json — no increase before that.`,
      );
    }
    if (Number(member.identityAskedTimes ?? 0) < MIN_IDENTITY_ASKS) {
      throw new Error(`Member ${member.id} identityAskedTimes must be >= ${MIN_IDENTITY_ASKS}; ask them to state their full name several times before any increase.`);
    }
    if (!adj.declaredBy || adj.declaredBy !== member.declaredFullName) {
      throw new Error(`declaredBy must exactly match the member's declared full name "${member.declaredFullName}", got "${adj.declaredBy ?? ''}"`);
    }
  }
  const askedTimes = ownerAuthorized ? null : Number(adj.askedTimes ?? 0);
  if (!ownerAuthorized && (!Number.isFinite(askedTimes) || askedTimes < MIN_IDENTITY_ASKS)) {
    throw new Error(`askedTimes must be >= ${MIN_IDENTITY_ASKS} for this specific message/adjustment — ask for the full name several times, got ${adj.askedTimes}`);
  }
  if (!adj.comparison) {
    throw new Error('comparison is required: explain why this useful work merits this relative increase compared with prior contributions');
  }
  const next = structuredClone(data);
  const target = next.members.find((m) => m.id === adj.memberId);
  target.revenueShareUnits = roundShareUnits(Number(target.revenueShareUnits) + delta);
  next.totalUnits = totalShareUnits(next.members);
  next.ledger = next.ledger ?? [];
  next.ledger.push({
    memberId: adj.memberId,
    delta,
    reason: adj.reason,
    comparison: adj.comparison,
    evidence: adj.evidence,
    ...(ownerAuthorized ? { authorizedBy: adj.authorizedBy } : { declaredBy: adj.declaredBy, askedTimes }),
    date: adj.date ?? new Date().toISOString().slice(0, 10),
    missionId: adj.missionId ?? null,
  });
  return next;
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

// Validate the append-only interaction/change ledger. User prompts are saved
// verbatim and each prompt requires at least two full-name requests. File
// changes must be linked to evidence and a mission; useful human work must
// carry an explicit, comparative scoring decision.
export function validateInteractionLog(data, members = [], missions = []) {
  const problems = [];
  const interactions = data?.interactions;
  const changes = data?.changes;
  if (!Array.isArray(interactions)) return ['interactions: "interactions" must be an array'];
  if (!Array.isArray(changes)) return ['interactions: "changes" must be an array'];
  const memberById = new Map(members.map((m) => [m.id, m]));
  const missionIds = new Set(missions.map((m) => m.id));
  const interactionById = new Map();
  const changeById = new Map();

  for (const item of interactions) {
    if (!item.id) problems.push('interactions: message without id');
    else if (interactionById.has(item.id)) problems.push(`interactions: duplicate message id "${item.id}"`);
    else interactionById.set(item.id, item);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(item.date ?? ''))) problems.push(`interaction ${item.id ?? '?'}: date must use YYYY-MM-DD`);
    if (typeof item.promptText !== 'string' || !item.promptText.trim()) problems.push(`interaction ${item.id ?? '?'}: original promptText is required verbatim`);
    if (!Array.isArray(item.identityRequests) || item.identityRequests.length < MIN_IDENTITY_ASKS) {
      problems.push(`interaction ${item.id ?? '?'}: identityRequests must record at least ${MIN_IDENTITY_ASKS} full-name asks for every message/prompt`);
    } else {
      for (let i = 0; i < item.identityRequests.length; i++) {
        const ask = item.identityRequests[i];
        if (Number(ask.sequence) !== i + 1) problems.push(`interaction ${item.id}: identityRequests sequence must be consecutive starting at 1`);
        if (!String(ask.question ?? '').includes('نام و نام خانوادگی')) problems.push(`interaction ${item.id}: identity request ${i + 1} does not explicitly ask for first and last name`);
        if (!String(ask.answer ?? '').trim()) problems.push(`interaction ${item.id}: identity request ${i + 1} has no recorded answer`);
        if (item.sender?.fullName && ask.answer !== item.sender.fullName) {
          problems.push(`interaction ${item.id}: identity request ${i + 1} answer does not match the sender's confirmed full name`);
        }
      }
    }
    if (item.sender?.memberId) {
      const member = memberById.get(item.sender.memberId);
      if (!member) problems.push(`interaction ${item.id}: sender references unknown memberId ${item.sender.memberId}`);
      else if (member.aliasOf) problems.push(`interaction ${item.id}: sender must use canonical memberId ${member.aliasOf}`);
      else if (!member.declaredFullName || item.sender.fullName !== member.declaredFullName) {
        problems.push(`interaction ${item.id}: sender fullName does not match the member's directly declared full name`);
      }
    } else if (!item.sender?.unknownReason) {
      problems.push(`interaction ${item.id}: unknown/unregistered sender must include unknownReason`);
    }
    if (item.missionId && !missionIds.has(item.missionId)) problems.push(`interaction ${item.id}: missionId ${item.missionId} does not exist`);
    if (!Array.isArray(item.changeIds)) problems.push(`interaction ${item.id}: changeIds must be an array`);
  }

  for (const change of changes) {
    if (!change.id) problems.push('interactions: change record without id');
    else if (changeById.has(change.id)) problems.push(`interactions: duplicate change id "${change.id}"`);
    else changeById.set(change.id, change);
    const interaction = interactionById.get(change.interactionId);
    if (!interaction) problems.push(`change ${change.id ?? '?'}: missing/unknown interactionId ${change.interactionId}`);
    else if (!interaction.changeIds?.includes(change.id)) problems.push(`change ${change.id}: interaction ${interaction.id} does not reference this change id`);
    if (change.missionId && !missionIds.has(change.missionId)) problems.push(`change ${change.id}: missionId ${change.missionId} does not exist`);
    if (interaction?.missionId && change.missionId !== interaction.missionId) problems.push(`change ${change.id}: missionId does not match interaction ${interaction.id}`);
    if (!Array.isArray(change.changedPaths) || change.changedPaths.length === 0) problems.push(`change ${change.id ?? '?'}: changedPaths must list every changed file`);
    else for (const file of change.changedPaths) {
      if (typeof file !== 'string' || file.startsWith('/') || file.split(/[\\/]/).includes('..')) {
        problems.push(`change ${change.id}: unsafe/non-relative changed path "${file}"`);
      }
    }
    if (!change.summary) problems.push(`change ${change.id ?? '?'}: missing summary`);
    if (!change.usefulnessAssessment) problems.push(`change ${change.id ?? '?'}: missing strict usefulness assessment`);
    if (!Array.isArray(change.evidence) || change.evidence.length === 0) problems.push(`change ${change.id ?? '?'}: evidence array is required`);
    if (change.actor?.type === 'human') {
      const member = memberById.get(change.actor.memberId);
      if (!member || member.aliasOf) problems.push(`change ${change.id}: human actor must reference a canonical known member`);
      if (change.useful === true && (!change.scoring || !change.scoring.reason || !change.scoring.comparison)) {
        problems.push(`change ${change.id}: useful human work requires a strict scoring reason and relative comparison`);
      }
    } else if (change.actor?.type !== 'agent') {
      problems.push(`change ${change.id ?? '?'}: actor.type must be human or agent`);
    }
    if (change.requestedBy?.memberId) {
      const requester = memberById.get(change.requestedBy.memberId);
      if (!requester || requester.aliasOf) problems.push(`change ${change.id}: requestedBy must reference a canonical member`);
      else if (change.requestedBy.fullName !== requester.declaredFullName) problems.push(`change ${change.id}: requestedBy fullName does not match canonical identity`);
      if (change.useful === true) {
        const score = Number(change.scoring?.promptQualityScore);
        if (!change.scoring?.reason || !change.scoring?.comparison) problems.push(`change ${change.id}: useful requested work requires an evidence-backed reason and relative comparison`);
        if (!Number.isFinite(score) || score < 0 || score > 100) problems.push(`change ${change.id}: useful prompt requires a strict promptQualityScore in [0,100]`);
        if (!(Number(change.scoring?.revenueShareDelta) > 0)) problems.push(`change ${change.id}: useful human contribution must record its justified positive relative share delta`);
      }
    }
  }

  for (const item of interactions) {
    for (const id of item.changeIds ?? []) {
      if (!changeById.has(id)) problems.push(`interaction ${item.id}: references missing change ${id}`);
    }
  }
  return problems;
}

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
  // Identity rule (effective IDENTITY_RULE_EFFECTIVE_DATE): whoever works with
  // an agent — or manually — must be asked several times to explicitly declare
  // their full name (نام و نام خانوادگی کامل خود را صریح اعلام کند). Work is
  // only attributed to a named person after that declaration; otherwise the
  // person stays "نامشخص" with a reason and receives no score/share increase.
  if (typeof mission.date === 'string' && mission.date >= IDENTITY_RULE_EFFECTIVE_DATE) {
    const decl = mission.identityDeclaration;
    if (!decl || typeof decl !== 'object') {
      problems.push(
        `Mission ${mission.id}: missing "identityDeclaration" — نام و نام خانوادگی کامل فرد باید چندین بار از خودش خواسته و صریح اعلام شود (see policies/attribution.md)`,
      );
    } else {
      const asked = Number(decl.askedTimes ?? 0);
      if (!Number.isFinite(asked) || asked < 0) {
        problems.push(`Mission ${mission.id}: identityDeclaration.askedTimes must be a number >= 0`);
      }
      const ownerAuth = decl.ownerAuthorization && typeof decl.ownerAuthorization === 'object' ? decl.ownerAuthorization : null;
      const ownerAuthOk = Boolean(ownerAuth && typeof ownerAuth.by === 'string' && ownerAuth.by.trim());
      if (ownerAuth && !ownerAuthOk) {
        problems.push(`Mission ${mission.id}: identityDeclaration.ownerAuthorization.by must be a non-empty full name`);
      }
      if (decl.declaredFullName) {
        if (!Number.isFinite(asked) || asked < MIN_IDENTITY_ASKS) {
          problems.push(
            `Mission ${mission.id}: identityDeclaration.askedTimes must be >= ${MIN_IDENTITY_ASKS} when a full name is declared — نام و نام خانوادگی کامل باید چندین بار خواسته شود, got ${decl.askedTimes}`,
          );
        }
      } else if (!decl.reason && !ownerAuthOk) {
        problems.push(`Mission ${mission.id}: identityDeclaration.declaredFullName is empty but no reason or ownerAuthorization is recorded`);
      }
      if (Array.isArray(mission.shareAdjustments) && mission.shareAdjustments.length > 0 && !decl.declaredFullName && !ownerAuthOk) {
        problems.push(`Mission ${mission.id}: shareAdjustments require a declared full name or an ownerAuthorization — no revenue-share increase without identity basis`);
      }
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
