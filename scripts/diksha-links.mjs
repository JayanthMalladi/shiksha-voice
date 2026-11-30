#!/usr/bin/env node
/**
 * scripts/diksha-links.mjs
 * Build-time only: resolves a DIKSHA content link per topic and writes it
 * into data/topics.json (diksha_url). Never called from the browser.
 * If the API is unreachable, leaves diksha_url = null and the UI hides the link.
 *
 * Run: node scripts/diksha-links.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TOPICS = join(__dirname, '..', 'data', 'topics.json');

const API = 'https://diksha.gov.in/api/content/v1/search';

async function lookup(titleEn) {
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request: {
          query: titleEn,
          filters: { medium: ['Hindi'] },
          limit: 3,
          fields: ['name', 'identifier', 'mimeType', 'previewUrl'],
        },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const results = data?.results || data?.data || [];
    const first = Array.isArray(results) ? results[0] : null;
    if (first && first.identifier) {
      return 'https://diksha.gov.in/play/content/' + first.identifier;
    }
    return null;
  } catch {
    return null;
  }
}

const topics = JSON.parse(readFileSync(TOPICS, 'utf-8'));
let found = 0;
for (const t of topics) {
  const url = await lookup(t.title_en);
  if (url) { t.diksha_url = url; found++; }
  else { t.diksha_url = null; }
}
writeFileSync(TOPICS, JSON.stringify(topics, null, 2), 'utf-8');
console.log(`DIKSHA links resolved for ${found}/${topics.length} topics.`);
console.log('(Unreachable API or no results leave the link null — UI hides it.)');
