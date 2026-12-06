import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

test('validate.mjs passes on the real repository data', () => {
  const out = execFileSync('node', [join(ROOT, '.agent-intelligence/scripts/validate.mjs')], { encoding: 'utf8', cwd: ROOT });
  assert.match(out, /validation OK/);
});

test('sync-github.mjs --check runs against live GitHub without writing', () => {
  const out = execFileSync(
    'node',
    [join(ROOT, '.agent-intelligence/scripts/sync-github.mjs'), '--check'],
    { encoding: 'utf8', cwd: ROOT, timeout: 120000 },
  );
  assert.match(out, /Synced \d+ PR\(s\)/);
  assert.match(out, /--check: no files written/);
});

test('MrOsram is an explicit alias of the canonical Arman Khorasani-Nia team identity', () => {
  const members = JSON.parse(readFileSync(join(ROOT, '.agent-intelligence/data/members.json'), 'utf8'));
  const byId = new Map(members.members.map((member) => [member.id, member]));
  assert.equal(byId.get('mrosram')?.aliasOf, 'khorasani-nia');
  assert.equal(byId.get('khorasani-nia')?.github, 'MrOsram');
  const scores = JSON.parse(readFileSync(join(ROOT, '.agent-intelligence/data/scores.json'), 'utf8'));
  assert.equal(scores.members.find((member) => member.id === 'mrosram')?.memberId, 'khorasani-nia');
  const missions = JSON.parse(readFileSync(join(ROOT, '.agent-intelligence/data/missions.json'), 'utf8'));
  assert.ok(missions.missions.find((mission) => mission.id === 'M-2026-006'));
});

test('AGENTS.md permanent connection exists and points to CORE.md', () => {
  const agents = readFileSync(join(ROOT, 'AGENTS.md'), 'utf8');
  assert.ok(agents.includes('.agent-intelligence/CORE.md'));
  const core = readFileSync(join(ROOT, '.agent-intelligence/CORE.md'), 'utf8');
  assert.ok(core.length > 500, 'CORE.md must contain the full protocol');
});

test('team and common agent instruction entrypoints require the shared recovery protocol', () => {
  const protocolPath = join(ROOT, 'AUTONOMOUS-RECOVERY-PROTOCOL.md');
  const protocol = readFileSync(protocolPath, 'utf8');
  assert.match(protocol, /Required recovery loop/);
  for (const rel of [
    'AGENTS.md', 'README.md', 'CLAUDE.md', 'GEMINI.md',
    '.github/copilot-instructions.md', '.cursor/rules/autonomous-recovery.mdc',
    '.agent-intelligence/CORE.md',
  ]) {
    const text = readFileSync(join(ROOT, rel), 'utf8');
    assert.ok(text.includes('AUTONOMOUS-RECOVERY-PROTOCOL.md'), `${rel} must link to the shared mandatory protocol`);
  }
});
