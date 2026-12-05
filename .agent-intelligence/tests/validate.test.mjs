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

test('AGENTS.md permanent connection exists and points to CORE.md', () => {
  const agents = readFileSync(join(ROOT, 'AGENTS.md'), 'utf8');
  assert.ok(agents.includes('.agent-intelligence/CORE.md'));
  const core = readFileSync(join(ROOT, '.agent-intelligence/CORE.md'), 'utf8');
  assert.ok(core.length > 500, 'CORE.md must contain the full protocol');
});
