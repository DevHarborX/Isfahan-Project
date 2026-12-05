import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROMPT_CRITERIA, TEAM_CRITERIA, PROMPT_WEIGHT_PROFILES,
  weightedScore, weightsFromCriteria, validateWeights,
} from '../scripts/lib.mjs';

test('prompt rubric weights sum to 100', () => {
  assert.equal(validateWeights(weightsFromCriteria(PROMPT_CRITERIA)), true);
});

test('team rubric weights sum to 100', () => {
  assert.equal(validateWeights(weightsFromCriteria(TEAM_CRITERIA)), true);
});

test('every prompt weight profile sums to 100 and covers all criteria', () => {
  const keys = PROMPT_CRITERIA.map((c) => c.key).sort();
  for (const [name, profile] of Object.entries(PROMPT_WEIGHT_PROFILES)) {
    assert.equal(validateWeights(profile), true, `profile ${name} must sum to 100`);
    assert.deepEqual(Object.keys(profile).sort(), keys, `profile ${name} must cover all criteria`);
  }
});

test('weightedScore computes the documented example (general profile)', () => {
  const { total } = weightedScore(
    { clarity: 85, completeness: 95, technical: 80, architecture: 85, feasibility: 75, value: 90, creativity: 85, risk: 85, testability: 80 },
    PROMPT_WEIGHT_PROFILES.general,
  );
  assert.equal(total, 84.75);
});

test('weightedScore rejects weights that do not sum to 100', () => {
  assert.throws(() => weightedScore({ a: 50 }, { a: 50 }), /must sum to 100/);
});

test('weightedScore rejects missing criteria and out-of-range scores', () => {
  assert.throws(() => weightedScore({ clarity: 50 }, PROMPT_WEIGHT_PROFILES.general), /Missing score/);
  const full = Object.fromEntries(PROMPT_CRITERIA.map((c) => [c.key, 50]));
  assert.throws(() => weightedScore({ ...full, clarity: 101 }, PROMPT_WEIGHT_PROFILES.general), /\[0,100\]/);
  assert.throws(() => weightedScore({ ...full, clarity: -1 }, PROMPT_WEIGHT_PROFILES.general), /\[0,100\]/);
});

test('operational profile gives zero weight to creativity (short instructions are not punished)', () => {
  const { total } = weightedScore(
    { clarity: 90, completeness: 40, technical: 80, architecture: 80, feasibility: 95, value: 85, creativity: 30, risk: 70, testability: 30 },
    PROMPT_WEIGHT_PROFILES.operational,
  );
  assert.equal(total, 79);
});
