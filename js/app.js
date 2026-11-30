/**
 * js/app.js - UI state machine + wiring
 */

import { createSpeechEngine } from './speech.js';
import { match, matchIntent, checkAnswer } from './matcher.js';
import { loadTopics, getTopic } from './content.js';

const State = { IDLE: 'idle', LISTENING: 'listening', THINKING: 'thinking', SPEAKING: 'speaking', FOLLOWUP: 'awaiting-followup' };
let state = State.IDLE;
let activeTopic = null;
let speech = null;
let topics = [];
let teacherLog = [];
let initDone = null;

const $ = (sel) => document.querySelector(sel);
const esc = (s) => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

let micBtn, micRing, micLabel, transcriptEl, cardEl, feedbackEl, chipsRow, textInput, topicGridSection, topicGrid, settingsDrawer, demoBtn;

function initDOM() {
  micBtn = $('#mic-btn'); micRing = $('#mic-ring'); micLabel = $('#mic-label');
  transcriptEl = $('#transcript'); cardEl = $('#topic-card'); feedbackEl = $('#feedback');
  chipsRow = $('#chips-row'); textInput = $('#text-input');
  topicGridSection = $('#topic-grid-section'); topicGrid = $('#topic-grid');
  settingsDrawer = $('#settings-drawer'); demoBtn = $('#demo-btn');
}

async function init() {
  let pendingResolve;
  initDone = new Promise((res) => { pendingResolve = res; });
  speech = createSpeechEngine();
  topics = await loadTopics();
  teacherLog = loadTeacherLog();
  initDOM();
  renderTopicGrid();
  bindEvents();
  if (!localStorage.getItem('sv_visited')) {
    const hint = $('#hint-banner');
    if (hint) { hint.classList.remove('hidden'); setTimeout(() => hint.classList.add('hidden'), 8000); }
    localStorage.setItem('sv_visited', '1');
  }
  if (location.search.includes('demo=1')) { if (demoBtn) demoBtn.classList.remove('hidden'); }
  if (location.search.includes('teacher')) showTeacherView();
  pendingResolve();
}

function bindEvents() {
  micBtn.addEventListener('click', toggleMic);
  textInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleTextInput(); });
  $('#text-submit').addEventListener('click', handleTextInput);

  speech.on('interim', ({ text }) => {
    if (state !== State.LISTENING) return;
    transcriptEl.innerHTML = '<span class="interim">' + esc(text) + '</span>';
  });

  speech.on('final', ({ text }) => {
    if (state !== State.LISTENING) return;
    transcriptEl.innerHTML = '<span class="final">' + esc(text) + '</span>';
    setState(State.THINKING);
    processInput(text);
  });

  speech.on('error', ({ code }) => {
    if (code === 'not-supported' || code === 'not-allowed') showMicBanner(code);
    if (state === State.LISTENING) setState(State.IDLE);
  });

  speech.on('end', () => { if (state === State.LISTENING) setState(State.IDLE); });

  $('#settings-open')?.addEventListener('click', openSettings);
  $('#settings-close')?.addEventListener('click', closeSettings);
  $('#teacher-link')?.addEventListener('click', (e) => { e.preventDefault(); location.search = '?teacher'; });
  $('#back-link')?.addEventListener('click', (e) => { e.preventDefault(); history.back(); });
  demoBtn?.addEventListener('click', runDemo);
  $('#teacher-clear')?.addEventListener('click', clearTeacherLog);
}

function toggleMic() {
  if (!navigator.onLine) { showFeedback('aavaaz pahachaanane ke liye internet chahiye', ''); return; }
  if (state === State.LISTENING) { speech.stopListening(); setState(State.IDLE); }
  else if (state === State.SPEAKING) { speech.stopSpeaking(); setState(State.IDLE); }
  else { speech.stopSpeaking(); clearCard(); setState(State.LISTENING); speech.startListening({ lang: 'hi-IN', interim: true }); }
}

function showMicBanner(code) {
  const banner = $('#mic-banner');
  banner.textContent = code === 'not-supported'
    ? 'aavaaz yahan kaam nahi kar rahi, neeche likho ya topic chuno'
    : 'mic permission nahi mila, neeche likho ya topic chuno';
  banner.classList.remove('hidden');
  $('#text-fallback').classList.remove('hidden');
}

function processInput(text) {
  if (activeTopic) {
    const intent = matchIntent(text, { activeTopic });
    if (intent) { handleIntent(intent); return; }
  }
  const result = match(text, topics, { activeTopic });
  if (result.type === 'topic') showTopic(result.topicId);
  else if (result.type === 'ambiguous') showAmbiguous(result.candidates);
  else handleNone(text);
}

function handleIntent(intent) {
  const topic = getTopic(activeTopic);
  if (intent === 'example') { speakChunks(topic.example, () => setState(State.FOLLOWUP)); }
  else if (intent === 'repeat') { speakChunks(topic.explain, () => setState(State.FOLLOWUP)); }
  else if (intent === 'simpler') { speakChunks(topic.simpler, { rate: 0.9 }, () => setState(State.FOLLOWUP)); }
  else if (intent === 'slow') { speakChunks(topic.explain, { rate: 0.8 }, () => setState(State.FOLLOWUP)); }
  else if (intent === 'quiz') { runQuiz(); }
  else if (intent === 'new' || intent === 'stop') { activeTopic = null; clearCard(); setState(State.IDLE); }
}

function showTopic(id) {
  const t = getTopic(id);
  if (!t) return;
  activeTopic = id;
  const cls = t.subject === 'maths' ? 'subject-maths' : '';
  const dikshaHtml = t.diksha_url
    ? '<a class="diksha-link" href="' + esc(t.diksha_url) + '" target="_blank" rel="noopener">DIKSHA par aur padho</a>'
    : '';
  cardEl.innerHTML =
    '<div class="topic-header">' +
      '<div class="topic-title-hi">' + esc(t.title_hi) + '</div>' +
      '<div class="topic-title-en">' + esc(t.title_en) + '</div>' +
      '<div class="topic-meta">' +
        '<span class="pill ' + cls + '">kaksha ' + t.class + '</span>' +
        '<span class="pill ' + cls + '">' + (t.subject === 'science' ? 'vigyaan' : 'ganit') + '</span>' +
      '</div>' +
    '</div>' +
    '<ul class="sentences" id="sentences"></ul>' +
    '<div class="ncert-ref">' + esc(t.ncert_ref || '') + '</div>' +
    dikshaHtml;
  cardEl.classList.remove('hidden');
  const sList = $('#sentences');
  t.explain.forEach((s, i) => { const li = document.createElement('li'); li.textContent = s; li.dataset.idx = i; sList.appendChild(li); });
  speakChunks(t.explain, { onChunkStart: (i) => {
    document.querySelectorAll('#sentences li').forEach((li, j) => {
      li.classList.toggle('current', j === i);
      if (j < i) li.classList.add('spoken');
    });
  }}, () => { setState(State.FOLLOWUP); showChips(); });
}

function showChips() {
  chipsRow.innerHTML = '';
  [
    ['udaharan do', 'example'], ['phir se bolo', 'repeat'],
    ['aur aasan karo', 'simpler'], ['dhire bolo', 'slow'],
    ['sawal puchho', 'quiz'], ['dusra sawal', 'new'],
  ].forEach(([label, intent]) => {
    const btn = document.createElement('button');
    btn.className = 'chip'; btn.textContent = label; btn.setAttribute('aria-label', label);
    btn.addEventListener('click', () => { speech.stopListening(); handleIntent(intent); });
    chipsRow.appendChild(btn);
  });
  chipsRow.classList.remove('hidden');
}

function showAmbiguous(candidates) {
  cardEl.innerHTML =
    '<div class="topic-header"><div class="topic-title-hi" style="font-size:1.1rem;">kya tum inme se kisi ke baare mein pooch rahe ho?</div></div>' +
    '<div class="ambiguous-btns" id="ambig-btns"></div>';
  cardEl.classList.remove('hidden');
  const btns = $('#ambig-btns');
  candidates.forEach(id => {
    const t = getTopic(id);
    if (!t) return;
    const btn = document.createElement('button');
    btn.textContent = t.title_hi + ' · kaksha ' + t.class;
    btn.addEventListener('click', () => showTopic(id));
    btns.appendChild(btn);
  });
  setState(State.FOLLOWUP);
}

function handleNone(text) {
  saveToTeacherLog(text, null);
  topicGridSection.classList.remove('hidden');
  cardEl.innerHTML = '<div class="topic-header"><div class="topic-title-hi" style="font-size:1.05rem;">ye topic abhi mere paas nahi hai, jald aayega!</div></div>';
  cardEl.classList.remove('hidden');
  setState(State.IDLE);
}

function runQuiz() {
  const quiz = getTopic(activeTopic).quiz;
  if (!quiz) return;
  speech.stopSpeaking();
  setState(State.SPEAKING);
  speakChunks([quiz.q], { onDone: () => {
    setState(State.FOLLOWUP);
    showFeedback('jawab bolo...', '');
    const handler = (data) => {
      // event bus passes { text, confidence, alternatives } directly
      const answer = data.text;
      speech.off('final', handler);
      if (checkAnswer(answer, quiz)) {
        showFeedback('शाबाश!', 'correct');
        speakChunks(['शाबाश! सही जवाब है: ' + quiz.answer], () => setState(State.FOLLOWUP));
      } else {
        showFeedback('गलत — ' + quiz.answer, 'wrong');
        speakChunks(['सही उत्तर: ' + quiz.answer + '। हिंट: ' + quiz.hint], () => setState(State.FOLLOWUP));
      }
    };
    speech.on('final', handler);
    speech.startListening({ lang: 'hi-IN', interim: false });
  }});
}

function handleTextInput() {
  const text = textInput.value.trim();
  if (!text) return;
  textInput.value = '';
  transcriptEl.innerHTML = '<span class="final">' + esc(text) + '</span>';
  setState(State.THINKING);
  processInput(text);
}

// ── Test hook: state-independent transcript injection ──
// Drives the full flow without a mic (headless E2E). Behaves like a final
// recognition result regardless of current state. simulateTranscript in
// speech.js is the raw equivalent; this one is what tests use to advance.
if (typeof window !== 'undefined') {
  window.__sv = window.__sv || {};
  window.__sv.inject = function (text) {
    const run = () => {
      transcriptEl.innerHTML = '<span class="final">' + esc(text) + '</span>';
      setState(State.THINKING);
      processInput(text);
    };
    if (initDone) initDone.then(run); else run();
  };
}

function speakChunks(chunks, opts, onDone) {
  if (typeof opts === 'function') { onDone = opts; opts = {}; }
  if (!chunks || !chunks.length) { if (onDone) onDone(); if (opts && opts.onDone) opts.onDone(); return; }
  setState(State.SPEAKING);
  const finish = () => { setState(State.FOLLOWUP); if (opts && opts.onDone) opts.onDone(); if (onDone) onDone(); };
  speech.speak(chunks, {
    rate: (opts && opts.rate) || 0.95,
    onChunkStart: opts && opts.onChunkStart,
    onDone: finish,
    onError: finish
  });
}

function setState(s) {
  state = s;
  micRing.classList.remove('listening', 'thinking', 'speaking');
  if (s === State.IDLE) { micBtn.disabled = false; micBtn.innerHTML = '🎤'; micLabel.innerHTML = '<span class="status">apna sawal bolo</span>'; }
  else if (s === State.LISTENING) { micBtn.disabled = false; micBtn.innerHTML = '⏹'; micRing.classList.add('listening'); micLabel.innerHTML = '<span class="status">sun raha hoon...</span>'; }
  else if (s === State.THINKING) { micBtn.disabled = true; micRing.classList.add('thinking'); micLabel.innerHTML = '<span class="status">soch raha hoon...</span>'; }
  else if (s === State.SPEAKING) { micBtn.disabled = true; micRing.classList.add('speaking'); micLabel.innerHTML = '<span class="status">bol raha hoon...</span>'; }
  else if (s === State.FOLLOWUP) { micBtn.disabled = false; micBtn.innerHTML = '🎤'; micLabel.innerHTML = '<span class="status">aur puchho</span>'; }
}

function clearCard() { cardEl.classList.add('hidden'); cardEl.innerHTML = ''; chipsRow.classList.add('hidden'); feedbackEl.classList.add('hidden'); }

function showFeedback(msg, cls) {
  feedbackEl.textContent = msg;
  feedbackEl.className = 'feedback ' + cls;
  feedbackEl.classList.remove('hidden');
  if (cls) setTimeout(() => feedbackEl.classList.add('hidden'), 4000);
}

function renderTopicGrid() {
  topicGrid.innerHTML = '';
  topics.forEach(t => {
    const btn = document.createElement('button');
    btn.className = 'topic-tile';
    btn.innerHTML = '<span class="tile-hi">' + esc(t.title_hi) + '</span><span class="tile-en">' + esc(t.title_en) + '</span>';
    btn.setAttribute('aria-label', t.title_hi + ' - kaksha ' + t.class + ' ' + t.subject);
    btn.addEventListener('click', () => showTopic(t.id));
    topicGrid.appendChild(btn);
  });
}

function loadTeacherLog() { try { return JSON.parse(localStorage.getItem('sv_teacher_log') || '[]'); } catch { return []; } }

function saveToTeacherLog(text, topicId) {
  teacherLog.unshift({ text, topicId, timestamp: new Date().toISOString() });
  if (teacherLog.length > 100) teacherLog.length = 100;
  localStorage.setItem('sv_teacher_log', JSON.stringify(teacherLog));
}

function clearTeacherLog() { teacherLog = []; localStorage.removeItem('sv_teacher_log'); renderTeacherView(); }

function renderTeacherView() {
  const list = $('#teacher-list');
  if (!teacherLog.length) { list.innerHTML = '<li style="color:var(--muted)">koi data nahi hai</li>'; return; }
  teacherLog.forEach(entry => {
    const topic = entry.topicId ? getTopic(entry.topicId) : null;
    const li = document.createElement('li');
    li.innerHTML = '<div><div class="ts-text">' + esc(entry.text) + '</div>' +
      '<div class="ts-topic">' + (topic ? esc(topic.title_hi) : 'unmatched') + '</div></div>' +
      '<span class="ts-time">' + new Date(entry.timestamp).toLocaleString('hi-IN') + '</span>';
    list.appendChild(li);
  });
  const countEl = $('#teacher-count');
  if (countEl) countEl.textContent = teacherLog.length + ' entries';
}

function showTeacherView() {
  const main = document.querySelector('main');
  main.innerHTML =
    '<div class="teacher-view">' +
      '<h2>shikshak view - is device par pooche gaye sawal</h2>' +
      '<p id="teacher-count" style="color:var(--muted);font-size:0.85rem;margin-bottom:0.75rem;">' + teacherLog.length + ' entries</p>' +
      '<ul class="teacher-list" id="teacher-list"></ul>' +
      '<button class="teacher-clear" id="teacher-clear">sabhi data hatao</button>' +
      '<br><br><a href="./" style="color:var(--saffron)">wapas app</a>' +
    '</div>';
  $('#teacher-clear').addEventListener('click', clearTeacherLog);
  renderTeacherView();
}

function openSettings() {
  settingsDrawer.classList.add('open');
  const input = $('#api-key-input');
  if (input) input.value = localStorage.getItem('sv_api_key') || '';
  input.addEventListener('input', () => localStorage.setItem('sv_api_key', input.value));
}

function closeSettings() { settingsDrawer.classList.remove('open'); }

async function runDemo() {
  demoBtn.classList.add('hidden');
  setState(State.IDLE); clearCard();
  const steps = [
    { text: 'mujhe photosynthesis samajh nahi aaya', wait: 600 },
    { text: 'example do', wait: 7000 },
    { text: 'quiz', wait: 14000 },
  ];
  for (const step of steps) {
    await sleep(step.wait);
    transcriptEl.innerHTML = '';
    for (let i = 0; i < step.text.length; i++) {
      transcriptEl.innerHTML = '<span class="final">' + esc(step.text.slice(0, i + 1)) + '</span>';
      await sleep(45 + Math.random() * 35);
    }
    await sleep(400);
    setState(State.THINKING);
    await sleep(700);
    processInput(step.text);
    await sleep(5500);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
else init();

export { init, State };
