import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categorizePR, countApprovals, PR_CATEGORIES } from '../scripts/lib.mjs';

test('merged with approval -> approved-merged', () => {
  assert.equal(categorizePR({ state: 'MERGED', approvals: 1, reviewDecision: 'APPROVED' }), 'approved-merged');
});

test('merged without approval -> merged-no-approval (never called approved)', () => {
  assert.equal(categorizePR({ state: 'MERGED', approvals: 0, reviewDecision: null }), 'merged-no-approval');
  assert.equal(categorizePR({ state: 'MERGED', approvals: 0, reviewDecision: '' }), 'merged-no-approval');
});

test('open with approval -> approved-unmerged', () => {
  assert.equal(categorizePR({ state: 'OPEN', approvals: 2, reviewDecision: 'APPROVED' }), 'approved-unmerged');
});

test('open with changes requested -> changes-requested', () => {
  assert.equal(categorizePR({ state: 'OPEN', approvals: 0, reviewDecision: 'CHANGES_REQUESTED' }), 'changes-requested');
});

test('open without review -> pending-review', () => {
  assert.equal(categorizePR({ state: 'OPEN', approvals: 0, reviewDecision: null }), 'pending-review');
});

test('closed without merge -> closed-unmerged; with changes requested -> rejected', () => {
  assert.equal(categorizePR({ state: 'CLOSED', approvals: 0, reviewDecision: null }), 'closed-unmerged');
  assert.equal(categorizePR({ state: 'CLOSED', approvals: 0, reviewDecision: 'CHANGES_REQUESTED' }), 'rejected');
});

test('all seven categories are defined', () => {
  assert.deepEqual(Object.keys(PR_CATEGORIES).sort(), [
    'approved-merged', 'approved-unmerged', 'changes-requested', 'closed-unmerged',
    'merged-no-approval', 'pending-review', 'rejected',
  ]);
});

test('countApprovals only counts APPROVED reviews', () => {
  assert.equal(countApprovals([{ state: 'APPROVED' }, { state: 'COMMENTED' }, { state: 'APPROVED' }]), 2);
  assert.equal(countApprovals([]), 0);
  assert.equal(countApprovals(undefined), 0);
});
