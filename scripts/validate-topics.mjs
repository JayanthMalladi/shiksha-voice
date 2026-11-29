#!/usr/bin/env node
/**
 * scripts/validate-topics.mjs
 *
 * Validates data/topics.json against the spec schema.
 * Run: node scripts/validate-topics.mjs [path-to-topics.json]
 * Default: data/topics.json
 */

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT = resolve(__dirname, '..');
const TOPICS_PATH = resolve(PROJECT, process.argv[2] || 'data/topics.json');

let errors = 0;
let warnings = 0;

function check(cond, msg) {
  if (!cond) {
    console.error(`  FAIL: ${msg}`);
    errors++;
  }
}

// ── Devanagari / Latin regex helpers ──
const DEVANAGARI_RE = /[\u0900-\u097F]/;
function countDevaKeywords(obj) {
  const items = Array.isArray(obj) ? obj : Object.values(obj).flat();
  return items.filter(s => DEVANAGARI_RE.test(s)).length;
}
function countLatinKeywords(obj) {
  const items = Array.isArray(obj) ? obj : Object.values(obj).flat();
  return items.filter(s => /[a-zA-Z]/.test(s)).length;
}

console.log(`Validating ${TOPICS_PATH}`);

if (!existsSync(TOPICS_PATH)) {
  console.error('FAIL: topics.json not found');
  process.exit(1);
}

let raw;
try {
  raw = readFileSync(TOPICS_PATH, 'utf-8');
} catch (e) {
  console.error(`FAIL: cannot read file: ${e.message}`);
  process.exit(1);
}

let topics;
try {
  topics = JSON.parse(raw);
} catch (e) {
  console.error(`FAIL: JSON parse error: ${e.message}`);
  process.exit(1);
}

check(Array.isArray(topics), `topics.json must be a JSON array, got ${typeof topics}`);
check(topics.length >= 20, `Need ≥ 20 topics, got ${topics.length}`);
check(topics.length <= 20, `Should be exactly 20 topics, got ${topics.length} (extra may be allowed)`);

const seenIds = new Set();
const requiredFields = ['id','subject','class','title_hi','title_en','keywords','explain','simpler','example','quiz','ncert_ref'];
const validSubjects = new Set(['science','maths']);

for (const t of topics) {
  const id = t.id;
  check(!seenIds.has(id), `Duplicate topic id: ${id}`);
  seenIds.add(id);

  // Required fields
  for (const f of requiredFields) {
    check(t[f] !== undefined && t[f] !== null, `Topic "${id}" missing field "${f}"`);
  }

  // Subject
  check(validSubjects.has(t.subject), `Topic "${id}" subject must be "science" or "maths", got "${t.subject}"`);

  // Class
  check(Number.isInteger(t.class) && t.class >= 6 && t.class <= 10, `Topic "${id}" class must be 6-10, got ${t.class}`);

  // Title non-empty
  check(t.title_hi && t.title_hi.length > 0, `Topic "${id}" title_hi empty`);
  check(t.title_en && t.title_en.length > 0, `Topic "${id}" title_en empty`);

  // Keywords structure
  if (t.keywords) {
    check(t.keywords.deva && Array.isArray(t.keywords.deva), `Topic "${id}" keywords.deva must be array`);
    check(t.keywords.latin && Array.isArray(t.keywords.latin), `Topic "${id}" keywords.latin must be array`);
    check(t.keywords.phrases && Array.isArray(t.keywords.phrases), `Topic "${id}" keywords.phrases must be array`);

    const devaCount = countDevaKeywords(t.keywords);
    const latinCount = countLatinKeywords(t.keywords);
    check(devaCount >= 4, `Topic "${id}" needs ≥ 4 Devanagari keywords, got ${devaCount}`);
    check(latinCount >= 4, `Topic "${id}" needs ≥ 4 Latin keywords, got ${latinCount}`);
  }

  // explain: 5-8 sentences, ≤ 18 words each
  if (Array.isArray(t.explain)) {
    check(t.explain.length >= 5, `Topic "${id}" explain needs ≥ 5 sentences, got ${t.explain.length}`);
    check(t.explain.length <= 8, `Topic "${id}" explain needs ≤ 8 sentences, got ${t.explain.length}`);
    for (let i = 0; i < t.explain.length; i++) {
      const words = t.explain[i].split(/\s+/).filter(Boolean);
      check(words.length <= 18, `Topic "${id}" explain[${i}] has ${words.length} words (max 18): "${t.explain[i]}"`);
    }
  }

  // simpler: 3-4 sentences
  if (Array.isArray(t.simpler)) {
    check(t.simpler.length >= 3, `Topic "${id}" simpler needs ≥ 3 sentences, got ${t.simpler.length}`);
  }

  // example: 2-4 sentences
  if (Array.isArray(t.example)) {
    check(t.example.length >= 2, `Topic "${id}" example needs ≥ 2 sentences, got ${t.example.length}`);
  }

  // quiz structure
  if (t.quiz) {
    check(t.quiz.q && t.quiz.q.length > 0, `Topic "${id}" quiz.q empty`);
    check(t.quiz.answer && t.quiz.answer.length > 0, `Topic "${id}" quiz.answer empty`);
    check(t.quiz.accept && typeof t.quiz.accept === 'object', `Topic "${id}" quiz.accept must be object`);
    const acceptDeva = (t.quiz.accept.deva || []).length;
    const acceptLatin = (t.quiz.accept.latin || []).length;
    check(acceptDeva > 0 || acceptLatin > 0, `Topic "${id}" quiz.accept needs non-empty deva or latin arrays`);
  }

  // ncert_ref
  check(t.ncert_ref && t.ncert_ref.length > 0, `Topic "${id}" ncert_ref empty`);

  // diksha_url can be null
  // diksha_url can be null (P2, filled at build time)
  check(t.diksha_url === null || typeof t.diksha_url === 'string', `Topic "${id}" diksha_url must be string or null`);
}

// Print summary
console.log(`\n── Summary ──`);
console.log(`  Topics: ${topics.length}`);
console.log(`  IDs: ${[...seenIds].join(', ')}`);

if (errors > 0) {
  console.error(`\n${errors} validation error(s), ${warnings} warning(s)`);
  process.exit(1);
} else {
  console.log(`\nAll checks passed! ${warnings} warning(s).`);
  process.exit(0);
}
