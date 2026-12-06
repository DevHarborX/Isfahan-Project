import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import {
  applyShareAdjustment,
  computeRevenueShares,
  registerFullNameDeclaration,
  totalShareUnits,
  validateRevenueShares,
} from '../scripts/lib.mjs';

const baseline = {
  totalUnits: 1.5,
  baseline: { totalUnits: 1.5 },
  members: [
    { id: 'a', displayName: 'A', declaredFullName: 'Alice Example', identityAskedTimes: 2, baselineUnits: 1, revenueShareUnits: 1 },
    { id: 'b', displayName: 'B', declaredFullName: null, baselineUnits: 0.5, revenueShareUnits: 0.5 },
  ],
  ledger: [],
};

test('live scoreboard prints current relative units from the validated ledger, not a stale baseline', () => {
  const output = execFileSync(process.execPath, [
    '.agent-intelligence/scripts/revenue-share.mjs', '--scoreboard',
  ], { encoding: 'utf8' });
  const data = JSON.parse(readFileSync('.agent-intelligence/data/revenue-shares.json', 'utf8'));
  for (const member of data.members) {
    const display = `${member.honorific ?? ''} ${member.displayName}`.trim();
    const score = member.revenueShareUnits === 0 ? 'فعلاً ۰' : String(member.revenueShareUnits);
    assert.ok(output.includes(`| ${display} | ${score} |`), `scoreboard should show current score for ${display}`);
  }
  const total = Math.round(data.members.reduce((sum, member) => sum + member.revenueShareUnits, 0) * 100) / 100;
  assert.ok(output.includes(`| **مجموع** | **${total}** |`));
});

test('relative revenue shares use units / total and calculate hypothetical amounts', () => {
  assert.equal(totalShareUnits(baseline.members), 1.5);
  assert.deepEqual(computeRevenueShares(baseline.members, 4_500_000), [
    { id: 'a', name: 'Alice Example', units: 1, percent: 66.6667, amountToman: 3_000_000 },
    { id: 'b', name: 'B', units: 0.5, percent: 33.3333, amountToman: 1_500_000 },
  ]);
});

test('full-name declaration is registered only after multiple asks and includes first plus last name', () => {
  assert.throws(() => registerFullNameDeclaration(baseline, {
    memberId: 'b', fullName: 'Bob Example', askedTimes: 1,
  }), /askedTimes must be >= 2/i);
  assert.throws(() => registerFullNameDeclaration(baseline, {
    memberId: 'b', fullName: 'Bob', askedTimes: 2,
  }), /first and last name/i);
  const next = registerFullNameDeclaration(baseline, {
    memberId: 'b', fullName: 'Bob   Example', askedTimes: 3, date: '2026-12-06',
  });
  assert.equal(next.members[1].declaredFullName, 'Bob Example');
  assert.equal(next.members[1].identityAskedTimes, 3);
  assert.equal(validateRevenueShares(next).length, 0);
});

test('share adjustment requires a registered full name, multiple asks, useful-work reason, and evidence', () => {
  const adj = {
    memberId: 'a', delta: 0.25, declaredBy: 'Alice Example', askedTimes: 2,
    reason: 'Implemented a useful project feature', comparison: 'A working feature with tests; more useful than cosmetic-only changes.', evidence: 'PR #42', date: '2026-12-06',
  };
  const next = applyShareAdjustment(baseline, adj);
  assert.equal(next.members[0].revenueShareUnits, 1.25);
  assert.equal(next.totalUnits, 1.75);
  assert.equal(next.ledger.length, 1);
  assert.equal(baseline.members[0].revenueShareUnits, 1); // input remains immutable
  assert.deepEqual(validateRevenueShares(next), []);
});

test('share adjustment refuses unknown identity, missing evidence, and fewer than two asks', () => {
  assert.throws(() => applyShareAdjustment(baseline, {
    memberId: 'b', delta: 0.1, declaredBy: 'Bob Example', askedTimes: 2,
    reason: 'Useful change', evidence: 'commit abc',
  }), /no registered full name/i);
  assert.throws(() => applyShareAdjustment(baseline, {
    memberId: 'a', delta: 0.1, declaredBy: 'Alice Example', askedTimes: 1,
    reason: 'Useful change', evidence: 'commit abc',
  }), /askedTimes must be >= 2/i);
  assert.throws(() => applyShareAdjustment(baseline, {
    memberId: 'a', delta: 0.1, declaredBy: 'Alice Example', askedTimes: 2,
    reason: 'Useful change',
  }), /evidence is required/i);
  assert.throws(() => applyShareAdjustment(baseline, {
    memberId: 'a', delta: 0.1, declaredBy: 'Alice Example', askedTimes: 2,
    reason: 'Useful change', evidence: 'PR #10',
  }), /comparison is required/i);
});

test('validator catches ledger/current-unit mismatch and negative adjustments', () => {
  const invalid = structuredClone(baseline);
  invalid.members[0].revenueShareUnits = 1.2;
  invalid.ledger.push({ memberId: 'a', delta: -0.1, reason: 'x', evidence: 'y', declaredBy: 'Alice Example', askedTimes: 2, date: '2026-12-06' });
  const errors = validateRevenueShares(invalid);
  assert.ok(errors.some((e) => e.includes('delta must be > 0')));
  assert.ok(errors.some((e) => e.includes('do not equal baseline')));
});
