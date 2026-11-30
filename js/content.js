/**
 * js/content.js — loads and manages topic data
 */

import { readFileSync } from 'fs';

const TOPICS_PATH = typeof process !== 'undefined' && process.cwd
  ? require('path').join(process.cwd(), 'data', 'topics.json')
  : './data/topics.json';

let _topics = null;

export function loadTopics() {
  if (_topics) return _topics;
  try {
    const raw = readFileSync(TOPICS_PATH, 'utf-8');
    _topics = JSON.parse(raw);
  } catch (e) {
    // Browser fallback - topics loaded via data attribute or inline
    _topics = window.__topics || [];
  }
  return _topics;
}

export function getTopic(id) {
  return (loadTopics()).find(t => t.id === id) || null;
}

export function getAllTopics() {
  return loadTopics();
}

export default { loadTopics, getTopic, getAllTopics };
