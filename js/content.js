/**
 * js/content.js - loads and manages topic data
 *
 * Browser: fetches data/topics.json (relative path, works on GH Pages).
 * Node: reads from disk (for tests/tooling).
 */

let _topics = null;

export async function loadTopics() {
  if (_topics) return _topics;
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    const res = await fetch('data/topics.json');
    _topics = await res.json();
  } else {
    const { readFileSync } = await import('node:fs');
    const { fileURLToPath } = await import('node:url');
    const { dirname, join } = await import('node:path');
    const dir = dirname(fileURLToPath(import.meta.url));
    _topics = JSON.parse(readFileSync(join(dir, '..', 'data', 'topics.json'), 'utf-8'));
  }
  return _topics;
}

export function getTopic(id) {
  return (_topics || []).find((t) => t.id === id) || null;
}

export function getAllTopics() {
  return _topics || [];
}

export default { loadTopics, getTopic, getAllTopics };
