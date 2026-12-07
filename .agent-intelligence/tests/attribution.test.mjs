import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAttribution } from '../scripts/lib.mjs';

function validMission() {
  return {
    id: 'M-TEST',
    title: 'Test mission',
    promptAuthor: { name: 'Arman (MrOsram)' },
    executor: { name: 'Agent (Arena session)', type: 'agent' },
    contributors: [{ name: 'MrOsram', role: 'reviewer' }],
    reviewers: [{ name: 'MrOsram' }],
    approvers: [{ name: 'MrOsram' }],
    merger: { name: 'MrOsram' },
    date: '2026-12-05',
    relatedPRs: [1],
    result: 'done',
    status: 'complete',
    problemStatus: 'tested',
    promptQualityScore: 80,
    executionImpactScore: 90,
  };
}

test('a complete mission record passes validation', () => {
  assert.deepEqual(validateAttribution(validMission()), []);
});

test('missing required fields are reported', () => {
  const m = validMission();
  delete m.promptAuthor;
  delete m.executor;
  const problems = validateAttribution(m);
  assert.ok(problems.some((p) => p.includes('"promptAuthor"')));
  assert.ok(problems.some((p) => p.includes('"executor"')));
});

test('explicit unknown with reason is allowed; silent unknown is not', () => {
  const ok = validMission();
  ok.promptAuthor = { name: 'نامشخص (کاربر نشست)', reason: 'identity not provable in this environment' };
  assert.deepEqual(validateAttribution(ok), []);
  const bad = validMission();
  bad.promptAuthor = { name: 'نامشخص' };
  assert.ok(validateAttribution(bad).some((p) => p.includes('no reason')));
});

test('roles stay separate: author is not silently treated as approver/merger', () => {
  const m = validMission();
  m.author = 'someone'; // ambiguous legacy field
  delete m.reviewers;
  const problems = validateAttribution(m);
  assert.ok(problems.length > 0);
});

test('invalid status and score values are rejected', () => {
  const m = validMission();
  m.status = 'done-ish';
  m.promptQualityScore = 150;
  const problems = validateAttribution(m);
  assert.ok(problems.some((p) => p.includes('invalid status')));
  assert.ok(problems.some((p) => p.includes('promptQualityScore')));
});

test('pending merger must be explicit, not empty', () => {
  const m = validMission();
  m.merger = { name: 'نامشخص (در انتظار Merge)', reason: 'PR not merged yet' };
  assert.deepEqual(validateAttribution(m), []);
});

test('owner order (ownerAuthorization) satisfies the identity basis for mission share adjustments', () => {
  const m = validMission();
  m.date = '2026-12-07';
  m.identityDeclaration = {
    askedTimes: 0,
    ownerAuthorization: { by: 'آرمان خراسانی‌نیا', date: '2026-12-07', basis: 'دستور مالک در نشست' },
  };
  m.shareAdjustments = [{ memberId: 'jafari', delta: 0.03, authorizedBy: 'آرمان خراسانی‌نیا' }];
  assert.deepEqual(validateAttribution(m), []);

  const bad = validMission();
  bad.date = '2026-12-07';
  bad.identityDeclaration = { askedTimes: 0, ownerAuthorization: { by: '  ' } };
  bad.shareAdjustments = [{ memberId: 'jafari', delta: 0.03 }];
  const problems = validateAttribution(bad);
  assert.ok(problems.some((p) => p.includes('ownerAuthorization.by')));
  assert.ok(problems.some((p) => p.includes('shareAdjustments require')));
});
