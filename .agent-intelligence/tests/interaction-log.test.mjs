import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateInteractionLog } from '../scripts/lib.mjs';

const AIPC = join(dirname(fileURLToPath(import.meta.url)), '..');
const interactions = JSON.parse(readFileSync(join(AIPC, 'data/interactions.json'), 'utf8'));
const members = JSON.parse(readFileSync(join(AIPC, 'data/members.json'), 'utf8')).members;
const missions = JSON.parse(readFileSync(join(AIPC, 'data/missions.json'), 'utf8')).missions;

test('each recorded user prompt has two name checks, verbatim content, canonical identity, and linked change evidence', () => {
  assert.deepEqual(validateInteractionLog(interactions, members, missions), []);
});

test('interaction validation blocks missing repeated identity asks and unsafe/unlogged changes', () => {
  const invalid = structuredClone(interactions);
  invalid.interactions[0].identityRequests.pop();
  invalid.changes[0].changedPaths.push('../outside.txt');
  const errors = validateInteractionLog(invalid, members, missions);
  assert.ok(errors.some((error) => error.includes('at least 2 full-name asks')));
  assert.ok(errors.some((error) => error.includes('unsafe/non-relative changed path')));
});

test('interaction validation blocks unlinked messages and changes', () => {
  const invalid = structuredClone(interactions);
  invalid.interactions[0].sender.memberId = 'missing-member';
  invalid.changes[0].interactionId = 'missing-message';
  const errors = validateInteractionLog(invalid, members, missions);
  assert.ok(errors.some((error) => error.includes('unknown memberId')));
  assert.ok(errors.some((error) => error.includes('missing/unknown interactionId')));
});
