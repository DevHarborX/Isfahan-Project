#!/usr/bin/env node
// AIPC prompt evaluator — computes the weighted Prompt Quality Score (0-100)
// from per-criterion scores, using the rubric in lib.mjs.
//
// Usage:
//   node .agent-intelligence/scripts/evaluate-prompt.mjs --input scores.json [--profile general]
//   cat scores.json | node .agent-intelligence/scripts/evaluate-prompt.mjs
//
// Input JSON: { "scores": { "clarity": 85, ... }, "profile": "general" }
// Output: weighted total + breakdown (JSON to stdout).

import { readFileSync } from 'node:fs';
import { PROMPT_CRITERIA, PROMPT_WEIGHT_PROFILES, weightedScore, weightsFromCriteria } from './lib.mjs';

function readInput() {
  const argIdx = process.argv.indexOf('--input');
  if (argIdx !== -1 && process.argv[argIdx + 1]) {
    return JSON.parse(readFileSync(process.argv[argIdx + 1], 'utf8'));
  }
  return JSON.parse(readFileSync(0, 'utf8'));
}

function main() {
  const input = readInput();
  const profileIdx = process.argv.indexOf('--profile');
  const profile = profileIdx !== -1 ? process.argv[profileIdx + 1] : (input.profile ?? 'general');
  const weights = PROMPT_WEIGHT_PROFILES[profile] ?? weightsFromCriteria(PROMPT_CRITERIA);
  if (!PROMPT_WEIGHT_PROFILES[profile] && profile !== 'general') {
    throw new Error(`Unknown profile "${profile}". Known: ${Object.keys(PROMPT_WEIGHT_PROFILES).join(', ')}`);
  }
  const labels = Object.fromEntries(PROMPT_CRITERIA.map((c) => [c.key, c.labelFa]));
  const { total, breakdown } = weightedScore(input.scores ?? {}, weights);
  const result = {
    profile,
    total,
    breakdown: breakdown.map((b) => ({ criterion: b.key, labelFa: labels[b.key], score: b.score, weight: b.weight, points: Math.round(b.points * 100) / 100 })),
  };
  console.log(JSON.stringify(result, null, 2));
}

main();
