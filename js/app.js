/**
 * js/app.js — Shiksha Voice v2 UI state machine + conversation wiring.
 * Mobile-first, no emoji, Devanagari labels, SVG icons.
 * Preserved test hooks: window.__sv.inject, window.__sv.simulateTranscript,
 * window.__sv.ttsLog, ?mute=1, ?demo=1.
 */
import { createSpeechEngine } from './speech.js';
import { match, matchIntent, checkAnswer, normalise } from './matcher.js';
import { loadTopics, getTopic } from './content.js';
import { icon } from './icons.js';

const State = { IDLE: 'idle', LISTENING: 'listening', THINKING: 'thinking', SPEAKING: 'speaking', FOLLOWUP: 'awaiting-followup' };
let state = State.IDLE;
let activeTopic = null;
let speech = null;
let topics = [];
let teacherLog = [];
let initDone = null;

let pendingBubble = null;   // a pre-typed bubble the next addTurn should adopt
let session = null;          // active TTS session { chunks, hostEl, onDone, rate, startIdx, paused }
let quizActive = false;
let quizRetry = false;
let awaitingAck = false;    // just finished explaining, awaiting "हाँ/नहीं"
let turns = [];             // last N {bubble, resp} turns

const $ = (sel, root) => (root || document).querySelector(sel);
const esc = (s) => { const d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

// DOM refs
let landing, conversation, conv, bigMic, bigMicLabel, subjectTiles, subjectList, exampleDoubts;
let bottomBar, micBtn, barKeyboard, barTopics, textBox, textInput, textSubmit;
let overflowOpen, overflowMenu, overflowTeacher, overflowSettings;
let settingsDrawer, settingsClose, settingsTitle, micAuto, apiKeyInput;
let teacherPage, teacherBars, teacherList, teacherWa, teacherClear, teacherBack;
let starBadge, brandMark, micBanner, chromeHint, demoBtn;

const EXAMPLES = [
  'पौधे खाना कैसे बनाते हैं?',
  'pythagoras ka formula samjhao',
  'चुंबक कैसे काम करता है?',
];

function subjectName(s) { return s === 'maths' ? 'गणित' : 'विज्ञान'; }
function siteLink() { return location.href.split('?')[0].split('#')[0]; }
function micAutoPref() { return localStorage.getItem('sv_mic_auto') !== '0'; }

// ── init ──
function initDOM() {
  landing = $('#landing'); conversation = $('#conversation'); conv = $('#conv');
  bigMic = $('#big-mic'); bigMicLabel = $('.big-mic-label');
  subjectTiles = $('#subject-tiles'); subjectList = $('#subject-list'); exampleDoubts = $('#example-doubts');
  bottomBar = $('#bottom-bar'); micBtn = $('#mic-btn'); barKeyboard = $('#bar-keyboard'); barTopics = $('#bar-topics');
  textBox = $('#text-box'); textInput = $('#text-input'); textSubmit = $('#text-submit');
  overflowOpen = $('#overflow-open'); overflowMenu = $('#overflow-menu');
  overflowTeacher = $('#overflow-teacher'); overflowSettings = $('#overflow-settings');
  settingsDrawer = $('#settings-drawer'); settingsClose = $('#settings-close');
  settingsTitle = $('#settings-title'); micAuto = $('#mic-auto'); apiKeyInput = $('#api-key-input');
  teacherPage = $('#teacher-page'); teacherBars = $('#teacher-bars'); teacherList = $('#teacher-list');
  teacherWa = $('#teacher-wa'); teacherClear = $('#teacher-clear'); teacherBack = $('#teacher-back');
  starBadge = $('#star-badge'); brandMark = $('#brand-mark');
  micBanner = $('#mic-banner'); chromeHint = $('#chrome-hint'); demoBtn = $('#demo-btn');
}

async function init() {
  let pendingResolve;
  initDone = new Promise((res) => { pendingResolve = res; });
  speech = createSpeechEngine();
  topics = await loadTopics();
  teacherLog = loadTeacherLog();
  initDOM();

  injectStaticIcons();
  buildBigMic();
  buildBarMic();
  buildLanding();
  bindEvents();
  renderStars(getStars());

  micAuto.checked = micAutoPref();

  // Chrome hint only when SpeechRecognition is missing
  if (!speech.hasRecognition) chromeHint.classList.remove('hidden');
  else if (!localStorage.getItem('sv_visited')) {
    localStorage.setItem('sv_visited', '1');
  }

  if (location.search.includes('demo=1')) demoBtn.classList.remove('hidden');
  if (location.search.includes('teacher')) showTeacherView();
  pendingResolve();
}

function injectStaticIcons() {
  brandMark.innerHTML = icon('logo');
  overflowOpen.innerHTML = icon('more');
  overflowTeacher.innerHTML = icon('users') + '<span>शिक्षक पृष्ठ</span>';
  overflowSettings.innerHTML = icon('settings') + '<span>सेटिंग्स</span>';
  settingsTitle.innerHTML = icon('settings') + 'सेटिंग्स';
  settingsClose.innerHTML = icon('x');
  barKeyboard.innerHTML = icon('keyboard');
  barTopics.innerHTML = icon('book');
  textSubmit.innerHTML = icon('plus');
  teacherWa.innerHTML = icon('share') + ' WhatsApp भेजो';
  teacherClear.innerHTML = 'साफ़ करो';
  teacherBack.innerHTML = icon('x') + ' वापस ऐप पर जाओ';
}

function buildBigMic() {
  bigMic.innerHTML =
    '<div class="mic-rings"><i></i><i></i><i></i></div>' +
    '<div class="mic-base">' + icon('mic') + '</div>' +
    '<div class="mic-bars"><span></span><span></span><span></span><span></span><span></span></div>' +
    '<div class="think-dots"><b></b><b></b><b></b></div>' +
    '<div class="sound-wave"><span></span><span></span><span></span><span></span><span></span></div>';
}

function buildBarMic() {
  micBtn.innerHTML =
    '<div class="mic-base">' + icon('mic') + '</div>' +
    '<div class="wave"><span></span><span></span><span></span><span></span><span></span></div>' +
    '<div class="dots"><b></b><b></b><b></b></div>';
}

function buildLanding() {
  // example doubts
  exampleDoubts.innerHTML = '';
  EXAMPLES.forEach((txt) => {
    const b = el('button', 'example-doubt');
    b.innerHTML = icon('mic') + '<span>' + esc(txt) + '</span>';
    b.setAttribute('aria-label', txt);
    b.addEventListener('click', () => processInput(txt));
    exampleDoubts.appendChild(b);
  });
  // subject tiles
  subjectTiles.innerHTML = '';
  const sci = topics.filter((t) => t.subject === 'science').length;
  const mat = topics.filter((t) => t.subject === 'maths').length;
  addSubjectTile(subjectTiles, 'science', 'विज्ञान', sci, 'lightbulb');
  addSubjectTile(subjectTiles, 'maths', 'गणित', mat, 'feather');
  subjectList.classList.add('hidden');
}

function addSubjectTile(host, subj, name, count, iconName) {
  const b = el('button', 'subject-tile');
  b.dataset.subject = subj;
  b.innerHTML =
    '<span class="tile-ic">' + icon(iconName) + '</span>' +
    '<span class="tile-name">' + name + '</span>' +
    '<span class="tile-count">' + count + ' टॉपिक</span>';
  b.setAttribute('aria-label', name + ' के टॉपिक, ' + count);
  b.addEventListener('click', () => showSubjectList(subj));
  host.appendChild(b);
}

function showSubjectList(subj) {
  subjectList.classList.remove('hidden');
  subjectList.innerHTML = '';
  const head = el('div', 'list-head', subj === 'maths' ? 'गणित के टॉपिक' : 'विज्ञान के टॉपिक');
  subjectList.appendChild(head);
  topics.filter((t) => t.subject === subj).forEach((t) => {
    const b = el('button', 'topic-tile');
    b.dataset.subject = t.subject;
    b.innerHTML = esc(t.title_hi) + '<span class="tile-en">' + esc(t.title_en) + '</span>';
    b.setAttribute('aria-label', t.title_hi + ' — कक्षा ' + t.class + ' ' + subjectName(t.subject));
    b.addEventListener('click', () => showTopic(t.id, t.title_hi));
    subjectList.appendChild(b);
  });
  scrollBottom();
}

function bindEvents() {
  // mics
  micBtn.addEventListener('click', toggleMic);
  bigMic.addEventListener('click', toggleMic);
  bigMic.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleMic(); } });

  // bottom bar
  barKeyboard.addEventListener('click', toggleTextBox);
  barTopics.addEventListener('click', openTopicPicker);

  // text input
  textInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleTextInput(); });
  textSubmit.addEventListener('click', handleTextInput);

  // speech events
  speech.on('interim', ({ text }) => { if (state === State.LISTENING) bigMicLabel && (bigMicLabel.textContent = 'सुन रहा हूँ… ' + text); });
  speech.on('final', ({ text }) => {
    if (state !== State.LISTENING) return;
    if (quizActive) return; // quiz has its own handler
    processInput(text);
  });
  speech.on('error', ({ code }) => {
    if (code === 'not-supported' || code === 'not-allowed') showMicBanner(code);
    if (state === State.LISTENING) setState(State.IDLE);
  });
  speech.on('end', () => { if (state === State.LISTENING) setState(State.IDLE); });

  // overflow menu
  overflowOpen.addEventListener('click', (e) => { e.stopPropagation(); overflowMenu.classList.toggle('open'); });
  document.addEventListener('click', () => overflowMenu.classList.remove('open'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { overflowMenu.classList.remove('open'); closeSettings(); } });
  overflowTeacher.addEventListener('click', () => { overflowMenu.classList.remove('open'); showTeacherView(); });
  overflowSettings.addEventListener('click', () => { overflowMenu.classList.remove('open'); openSettings(); });

  // settings
  settingsClose.addEventListener('click', closeSettings);
  micAuto.addEventListener('change', () => localStorage.setItem('sv_mic_auto', micAuto.checked ? '1' : '0'));
  apiKeyInput.addEventListener('input', () => localStorage.setItem('sv_api_key', apiKeyInput.value));

  // teacher
  teacherClear.addEventListener('click', clearTeacherLog);
  teacherBack.addEventListener('click', () => { hideTeacherView(); setState(State.IDLE); });
  teacherWa.addEventListener('click', () => window.open('https://wa.me/?text=' + encodeURIComponent(teacherWaText()), '_blank'));

  // demo
  demoBtn.addEventListener('click', runDemo);
}

// ── Mic state + visuals ──
function toggleMic() {
  if (!navigator.onLine && !location.search.includes('mute=1')) { showMicBanner('offline'); return; }
  if (state === State.LISTENING) { speech.stopListening(); setState(State.IDLE); }
  else if (state === State.SPEAKING) { speech.stopSpeaking(); rearmMic(); }
  else { speech.stopSpeaking(); startListeningState(); }
}

function startListeningState() {
  if (speech.isSpeaking()) speech.stopSpeaking();
  setState(State.LISTENING);
  speech.startListening({ lang: 'hi-IN', interim: true });
}

function setState(s) {
  state = s;
  setMicVisual();
}

function setMicVisual() {
  [bigMic, micBtn].forEach((m) => m.classList.remove('idle', 'listening', 'thinking', 'speaking'));
  bigMic.classList.add(state === State.LISTENING ? 'listening' : state === State.THINKING ? 'thinking' : state === State.SPEAKING ? 'speaking' : 'idle');
  micBtn.classList.add(state === State.LISTENING ? 'listening' : state === State.THINKING ? 'thinking' : state === State.SPEAKING ? 'speaking' : '');
  // big-mic overlays
  const rings = bigMic.querySelector('.mic-rings'); if (rings) rings.classList.toggle('on', state === State.LISTENING);
  const bars = bigMic.querySelector('.mic-bars'); if (bars) bars.classList.toggle('on', state === State.LISTENING);
  const dots = bigMic.querySelector('.think-dots'); if (dots) dots.classList.toggle('on', state === State.THINKING);
  const wave = bigMic.querySelector('.sound-wave'); if (wave) wave.classList.toggle('on', state === State.SPEAKING);
  // labels
  const label = {
    idle: 'दबाओ और बोलो',
    listening: 'सुन रहा हूँ…',
    thinking: 'सोच रहा हूँ…',
    speaking: 'बोल रहा हूँ…',
  }[state];
  if (bigMicLabel && state !== State.LISTENING) bigMicLabel.textContent = label;
}

function rearmMic() {
  quizActive = false;
  setState(State.FOLLOWUP);
  if (micAutoPref()) startListeningState();
}

// ── Conversation turns ──
function enterConversation() {
  landing.classList.add('hidden');
  conversation.classList.remove('hidden');
  bottomBar.classList.add('show');
}

function addTurn(queryText) {
  enterConversation();
  let bubble, alreadyInDom = false;
  if (pendingBubble) {
    bubble = pendingBubble; pendingBubble = null; alreadyInDom = bubble.isConnected;
  } else {
    bubble = el('div', 'bubble-student');
    if (queryText) bubble.textContent = queryText;
  }
  if (!alreadyInDom) conv.appendChild(bubble);
  const resp = el('div', 'turn-response');
  conv.appendChild(resp);
  turns.push({ bubble, resp });
  while (turns.length > 5) { const old = turns.shift(); old.bubble.remove(); old.resp.remove(); }
  scrollBottom();
  return resp;
}

function scrollBottom() {
  const main = $('#main');
  if (main) main.scrollTop = main.scrollHeight;
  window.scrollTo(0, document.body.scrollHeight);
}

// ── Input handling ──
function processInput(text, existingBubble) {
  if (existingBubble) pendingBubble = existingBubble;
  if (activeTopic) {
    // "समझ आया?" acknowledgement loop right after an explanation.
    // Only short yes/no responses are treated as ack, so a new doubt that
    // happens to contain "नहीं"/"हाँ" still matches its real topic.
    if (awaitingAck && text.length < 15) {
      awaitingAck = false;
      const t = getTopic(activeTopic);
      const resp = conv.querySelector('.turn-response:last-child');
      if (t) {
        if (matchNotUnderstood(text)) { appendNote(resp, 'और आसान में', t.simpler, 0.9); return; }
        if (matchUnderstood(text)) { runQuiz(resp, t); return; }
      }
    }
    const intent = matchIntent(text, { activeTopic });
    if (intent) { handleIntent(intent); return; }
  }
  const result = match(text, topics, { activeTopic });
  if (result.type === 'topic') showTopic(result.topicId, text);
  else if (result.type === 'ambiguous') showAmbiguous(result.candidates, text);
  else handleNone(text);
}

function matchNotUnderstood(text) {
  const n = normalise(text).toLowerCase();
  const r = text.toLowerCase();
  return ['नहीं', 'nahi', 'phir se', 'फिर से', 'samajh nahi', 'समझ नहीं', 'no'].some((w) => n.includes(w) || r.includes(w));
}
function matchUnderstood(text) {
  const n = normalise(text).toLowerCase();
  const r = text.toLowerCase();
  return ['हाँ', 'हां', 'haan', 'samajh gaya', 'समझ गया', 'समझ आया', 'समझ आ', 'yes', 'अच्छा'].some((w) => n.includes(w) || r.includes(w));
}

function handleIntent(intent) {
  const t = getTopic(activeTopic);
  const resp = conv.querySelector('.turn-response:last-child');
  const mainCard = resp ? resp.querySelector('.answer-card:not(.note-card)') : null;
  if (intent === 'example') appendNote(resp, 'उदाहरण', t.example, 0.95);
  else if (intent === 'repeat') startSession(t.explain, mainCard, () => rearmMic(), 0.95);
  else if (intent === 'simpler') appendNote(resp, 'और आसान में', t.simpler, 0.9);
  else if (intent === 'slow') startSession(t.explain, mainCard, () => rearmMic(), 0.8);
  else if (intent === 'quiz') runQuiz(resp, t);
  else if (intent === 'new' || intent === 'stop') resetToLanding();
}

function showTopic(id, queryText, existingBubble) {
  const t = getTopic(id);
  if (!t) return;
  activeTopic = id;
  awaitingAck = false;
  saveToTeacherLog(queryText || t.title_hi, id);
  const resp = addTurn(queryText, existingBubble);
  const card = buildAnswerCard(t);
  resp.appendChild(card);
  scrollBottom();
  startSession(t.explain, card, () => afterExplain(resp, t), 0.95);
}

function buildAnswerCard(t) {
  const subj = t.subject === 'maths' ? 'maths' : 'science';
  const card = el('div', 'answer-card');
  card.dataset.subject = subj;
  const formula = t.formula ? '<div class="formula" style="margin-top:10px;font-size:1.1rem;font-weight:700;color:var(--maths)">' + esc(t.formula) + '</div>' : '';
  card.innerHTML =
    '<div class="card-head">' +
      '<div class="t-hi">' + esc(t.title_hi) + '</div>' +
      '<div class="t-en">' + esc(t.title_en) + '</div>' +
      '<div class="card-meta"><span class="pill">कक्षा ' + t.class + ' · ' + subjectName(t.subject) + '</span></div>' +
    '</div>' +
    '<div class="answer-body">' +
      '<div class="live-sentence"></div>' +
      '<div class="progress-dots">' + t.explain.map(() => '<i></i>').join('') + '</div>' +
      '<div class="answer-controls">' +
        '<button class="ac-btn" data-act="prev" aria-label="पिछला वाक्य">' + icon('skipBack') + '</button>' +
        '<button class="ac-btn" data-act="toggle" aria-label="रोको या बोलो">' + icon('pause') + '</button>' +
        '<button class="ac-btn expand" data-act="expand" aria-label="पूरा पढ़ो">' + icon('book') + 'पूरा पढ़ो</button>' +
      '</div>' +
      '<ul class="sentences-full">' + t.explain.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>' +
      formula +
    '</div>' +
    '<div class="card-foot">' +
      '<span class="ncert-ref">' + esc(t.ncert_ref || '') + '</span>' +
      '<button class="share-btn" data-act="share" aria-label="जवाब साझा करो">' + icon('share') + 'साझा करो</button>' +
    '</div>';

  card.querySelector('[data-act="prev"]').addEventListener('click', onPrev);
  const toggleBtn = card.querySelector('[data-act="toggle"]');
  toggleBtn.addEventListener('click', () => onPlayPause(toggleBtn));
  card.querySelector('[data-act="expand"]').addEventListener('click', () => onExpand(card));
  card.querySelector('[data-act="share"]').addEventListener('click', () => shareAnswer(t));
  return card;
}

function afterExplain(resp, t) {
  showChips(resp, t);
  scrollBottom();
  // speak the short "समझ आया?" prompt, then re-arm the mic
  speakPlain(['समझ आया? उदाहरण दो या सवाल पूछो बोलो।'], 0.95, () => {
    awaitingAck = true;
    rearmMic();
  });
}

function showChips(resp, t) {
  let row = resp.querySelector('.chips-row');
  if (!row) { row = el('div', 'chips-row'); resp.appendChild(row); }
  row.innerHTML = '';
  [
    ['उदाहरण दो', 'example', 'lightbulb'],
    ['फिर से बोलो', 'repeat', 'repeat'],
    ['और आसान करो', 'simpler', 'feather'],
    ['धीरे बोलो', 'slow', 'turtle'],
    ['सवाल पूछो', 'quiz', 'help'],
    ['नया सवाल', 'new', 'plus'],
  ].forEach(([label, intent, ic]) => {
    const b = el('button', 'chip');
    b.innerHTML = icon(ic) + esc(label);
    b.setAttribute('aria-label', label);
    b.addEventListener('click', () => { speech.stopListening(); handleIntent(intent); });
    row.appendChild(b);
  });
}

function appendNote(resp, label, sentences, rate) {
  if (!resp || !sentences || !sentences.length) return;
  const card = el('div', 'answer-card note-card');
  card.innerHTML =
    '<div class="card-head" style="background:var(--saffron)"><div class="t-hi" style="font-size:1.1rem">' + esc(label) + '</div></div>' +
    '<div class="answer-body">' +
    '<div class="live-sentence"></div>' +
    '<div class="progress-dots">' + sentences.map(() => '<i></i>').join('') + '</div>' +
    '</div>';
  resp.appendChild(card);
  scrollBottom();
  startSession(sentences, card, () => rearmMic(), rate);
}

// ── TTS session (sentence-by-sentence, synced to the card) ──
function startSession(chunks, hostEl, onDone, rate) {
  session = { chunks: chunks || [], hostEl, onDone, rate: rate || 0.95, startIdx: 0, paused: false };
  runSession();
}

function runSession() {
  if (!session) return;
  if (session.startIdx >= session.chunks.length) {
    const done = session.onDone; session = null; if (done) done(); return;
  }
  const { chunks, hostEl, onDone } = session;
  const i = session.startIdx;
  const liveEl = hostEl.querySelector('.live-sentence');
  const dotsEl = hostEl.querySelector('.progress-dots');
  const fullEl = hostEl.querySelector('.sentences-full');
  const render = (idx) => {
    session.startIdx = idx + 1; // next chunk to speak
    if (liveEl) { liveEl.textContent = chunks[idx] || ''; liveEl.classList.remove('spoken'); }
    if (dotsEl) [...dotsEl.children].forEach((d, j) => { d.classList.toggle('on', j === idx); d.classList.toggle('done', j < idx); });
    if (fullEl) [...fullEl.children].forEach((li, j) => { li.classList.toggle('current', j === idx); li.classList.toggle('spoken', j < idx); });
  };
  render(i);
  setState(State.SPEAKING);
  speech.speak(chunks.slice(i), {
    rate: session.rate,
    onChunkStart: (j) => render(i + j),
    onDone: () => {
      if (liveEl) liveEl.classList.add('spoken');
      const done = session.onDone; session = null; if (done) done();
    },
    onError: () => { const done = session.onDone; session = null; if (done) done(); }
  });
}

function speakPlain(chunks, rate, onDone) {
  setState(State.SPEAKING);
  speech.speak(chunks, {
    rate,
    onDone: () => { if (onDone) onDone(); },
    onError: () => { if (onDone) onDone(); }
  });
}

// answer-card control handlers
function onPrev() {
  if (!session) return;
  session.startIdx = Math.max(0, session.startIdx - 1);
  if (session.paused) runSession();
}
function onPlayPause(btn) {
  if (!session) return;
  if (session.paused) { session.paused = false; runSession(); btn.innerHTML = icon('pause'); }
  else { session.paused = true; speech.stopSpeaking(); setState(State.FOLLOWUP); btn.innerHTML = icon('play'); }
}
function onExpand(card) {
  const full = card.querySelector('.sentences-full');
  if (full) { full.classList.toggle('show'); if (full.classList.contains('show')) scrollBottom(); }
}

// ── Quiz ──
function runQuiz(resp, t) {
  if (!t || !t.quiz) return;
  speech.stopSpeaking();
  quizActive = true; quizRetry = false;
  const card = el('div', 'quiz-card');
  card.innerHTML =
    '<div class="quiz-ic">' + icon('help') + '</div>' +
    '<div class="quiz-q">' + esc(t.quiz.q) + '</div>' +
    '<div class="quiz-status"></div>';
  resp.appendChild(card);
  const status = card.querySelector('.quiz-status');
  status.innerHTML = micPulseHtml();
  scrollBottom();
  speakPlain([t.quiz.q], 0.95, () => quizListen(t, card, status));
}

function micPulseHtml() {
  return '<div class="quiz-mic-pulse">' + icon('mic') + '</div>';
}

function quizListen(t, card, status) {
  quizActive = true;
  status.innerHTML = micPulseHtml();
  scrollBottom();
  setState(State.LISTENING);
  const handler = (data) => {
    if (!quizActive) return;
    quizActive = false;
    speech.off('final', handler);
    const answer = data.text;
    if (checkAnswer(answer, t.quiz)) quizCorrect(t, card, status);
    else if (!quizRetry) { quizRetry = true; quizWrongRetry(t, card, status); }
    else quizReveal(t, card, status);
  };
  speech.on('final', handler);
  speech.startListening({ lang: 'hi-IN', interim: false });
}

function quizCorrect(t, card, status) {
  addStar();
  status.innerHTML =
    '<div class="quiz-result correct">' +
    '<div class="res-ic">' + icon('check') + '</div>' +
    '<div class="res-title">शाबाश!</div>' +
    '<div class="star-gain">' + icon('star') + '+1 सितारा</div>' +
    '</div>';
  scrollBottom();
  speakPlain(['शाबाश! सही जवाब है: ' + t.quiz.answer], 0.95, () => rearmMic());
}

function quizWrongRetry(t, card, status) {
  status.innerHTML =
    '<div class="quiz-result wrong">' +
    '<div class="res-ic">' + icon('help') + '</div>' +
    '<div class="res-title">कोई बात नहीं</div>' +
    '<div class="res-hint">हिंट: ' + esc(t.quiz.hint) + '</div>' +
    '</div>' +
    '<button class="quiz-retry" id="quiz-retry">' + icon('repeat') + ' फिर कोशिश करो</button>';
  const retryBtn = status.querySelector('#quiz-retry');
  if (retryBtn) retryBtn.addEventListener('click', () => { quizRetry = false; quizListen(t, card, status); });
  scrollBottom();
}

function quizReveal(t, card, status) {
  status.innerHTML =
    '<div class="quiz-result correct">' +
    '<div class="res-ic">' + icon('check') + '</div>' +
    '<div class="res-title">सही जवाब</div>' +
    '<div class="res-hint">' + esc(t.quiz.answer) + ' — ' + esc(t.quiz.hint) + '</div>' +
    '</div>';
  scrollBottom();
  speakPlain(['सही जवाब है: ' + t.quiz.answer], 0.95, () => rearmMic());
}

// ── Did-you-mean (ambiguous) ──
function showAmbiguous(candidates, queryText) {
  activeTopic = null;
  const resp = addTurn(queryText);
  const card = el('div', 'dy-card');
  card.innerHTML = '<div class="dy-title">क्या तुम इनमें से किसी के बारे में पूछ रहे हो?</div>';
  const wrap = el('div', 'dy-list');
  (candidates || []).slice(0, 3).forEach((id) => {
    const t = getTopic(id);
    if (!t) return;
    const b = el('button', 'dy-btn');
    b.innerHTML = icon('book') + '<div><div>' + esc(t.title_hi) + '</div><div class="dy-sub">कक्षा ' + t.class + ' · ' + subjectName(t.subject) + '</div></div>';
    b.setAttribute('aria-label', t.title_hi);
    b.addEventListener('click', () => { speech.stopListening(); showTopic(id, t.title_hi); });
    wrap.appendChild(b);
  });
  card.appendChild(wrap);
  resp.appendChild(card);
  scrollBottom();
  rearmMic();
}

// ── Not-found ──
function handleNone(text) {
  saveToTeacherLog(text, null);
  activeTopic = null;
  const resp = addTurn(text);
  const card = el('div', 'nf-card');
  card.innerHTML =
    '<div class="nf-line">हम्म, यह टॉपिक अभी मेरी सूची में नहीं है।</div>' +
    '<div class="nf-sub">तुम्हारा सवाल शिक्षक की सूची में जोड़ दिया गया। कोई विषय चुनो:</div>' +
    '<div class="nf-tiles"></div>';
  const tiles = card.querySelector('.nf-tiles');
  ['science', 'maths'].forEach((subj) => {
    const b = el('button', 'nf-tile');
    b.dataset.subject = subj;
    b.innerHTML = '<span class="tile-ic">' + icon(subj === 'science' ? 'lightbulb' : 'feather') + '</span><span>' + subjectName(subj) + '</span>';
    b.setAttribute('aria-label', subjectName(subj) + ' के टॉपिक');
    b.addEventListener('click', () => { speech.stopListening(); showSubjectList(subj); });
    tiles.appendChild(b);
  });
  resp.appendChild(card);
  scrollBottom();
  rearmMic();
}

// ── Topic picker (bottom-bar "topics" button) ──
function openTopicPicker() {
  enterConversation();
  const resp = el('div', 'turn-response');
  const card = el('div', 'dy-card');
  card.innerHTML = '<div class="dy-title">किस टॉपिक के बारे में जानना है?</div>';
  const wrap = el('div', 'subject-tiles-inline');
  ['science', 'maths'].forEach((subj) => {
    const b = el('button', 'subject-tile');
    b.dataset.subject = subj;
    const count = topics.filter((t) => t.subject === subj).length;
    b.innerHTML = '<span class="tile-ic">' + icon(subj === 'science' ? 'lightbulb' : 'feather') + '</span><span class="tile-name">' + subjectName(subj) + '</span><span class="tile-count">' + count + ' टॉपिक</span>';
    b.setAttribute('aria-label', subjectName(subj) + ' के टॉपिक');
    b.addEventListener('click', () => showTopicsInline(subj, wrap));
    wrap.appendChild(b);
  });
  card.appendChild(wrap);
  resp.appendChild(card);
  conv.appendChild(resp);
  scrollBottom();
}

function showTopicsInline(subj, wrap) {
  wrap.innerHTML = '';
  topics.filter((t) => t.subject === subj).forEach((t) => {
    const b = el('button', 'topic-tile');
    b.dataset.subject = t.subject;
    b.innerHTML = esc(t.title_hi) + '<span class="tile-en">' + esc(t.title_en) + '</span>';
    b.setAttribute('aria-label', t.title_hi + ' — कक्षा ' + t.class + ' ' + subjectName(t.subject));
    b.addEventListener('click', () => { speech.stopListening(); showTopic(t.id, t.title_hi); });
    wrap.appendChild(b);
  });
  scrollBottom();
}

// ── Share (P1) ──
function shareAnswer(t) {
  let text = t.title_hi + ' — ' + t.title_en + '\n';
  text += t.explain.join('\n');
  text += '\n\nशिक्षा वॉइस से:\n' + siteLink();
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
}

// ── Text input ──
function toggleTextBox() {
  textBox.classList.toggle('hidden');
  if (!textBox.classList.contains('hidden')) textInput.focus();
}
function handleTextInput() {
  const text = textInput.value.trim();
  if (!text) return;
  textInput.value = '';
  textBox.classList.add('hidden');
  processInput(text);
}

// ── Reset to landing ──
function resetToLanding() {
  speech.stopSpeaking(); speech.stopListening();
  session = null; activeTopic = null; awaitingAck = false; quizActive = false;
  conv.innerHTML = ''; turns = [];
  conversation.classList.add('hidden');
  landing.classList.remove('hidden');
  bottomBar.classList.remove('show');
  setState(State.IDLE);
  scrollBottom();
}

// ── Banners ──
function showMicBanner(code) {
  const msg = code === 'not-supported'
    ? 'बोली यहाँ काम नहीं कर रही — नीचे लिखो या टॉपिक चुनो।'
    : code === 'offline'
      ? 'इंटरनेट नहीं है — बोलने के लिए इंटरनेट चाहिए। लिखकर पूछो।'
      : 'माइक की अनुमति नहीं मिली — लिखकर पूछो या टॉपिक चुनो।';
  micBanner.textContent = msg;
  micBanner.classList.remove('hidden');
}

// ── Settings drawer ──
function openSettings() {
  apiKeyInput.value = localStorage.getItem('sv_api_key') || '';
  micAuto.checked = micAutoPref();
  settingsDrawer.classList.add('open');
}
function closeSettings() { settingsDrawer.classList.remove('open'); }

// ── Teacher page ──
function showTeacherView() { teacherPage.classList.remove('hidden'); renderTeacherView(); }
function hideTeacherView() { teacherPage.classList.add('hidden'); }

// Fully-Devanagari timestamp for the teacher view: "30 नव॰ 2026, 7:48 pm"
// -> "३० नव॰ २०२६, ७:४८ शाम" (no Latin numerals, no am/pm).
function devaTimestamp(iso) {
  const d = new Date(iso);
  const toDeva = (s) => String(s).replace(/\d/g, (n) => '०१२३४५६७८९'[n]);
  const date = toDeva(d.toLocaleDateString('hi-IN-u-ca-gregory-nu-deva', { day: 'numeric', month: 'short', year: 'numeric' }));
  const period = d.getHours() >= 12 ? 'शाम' : 'प्रातः';
  // 12-hour Devanagari time ("७:५०") + Devanagari period word, dropping any Latin am/pm.
  const hm = d.toLocaleTimeString('hi-IN-u-ca-gregory-nu-deva', { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(/[ap]\.?m\.?/gi, '').trim();
  return date + ', ' + hm + ' ' + period;
}

function renderTeacherView() {
  const counts = {};
  teacherLog.forEach((e) => { if (e.topicId) counts[e.topicId] = (counts[e.topicId] || 0) + 1; });
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, (entries[0] || [0, 1])[1]);
  teacherBars.innerHTML = entries.slice(0, 5).map(([id, c]) => {
    const t = getTopic(id);
    return '<div class="tbar"><div class="tbar-label"><span>' + esc(t ? t.title_hi : id) + '</span><span>' + c + '</span></div>' +
      '<div class="tbar-track"><div class="tbar-fill" style="width:' + Math.round((c / max) * 100) + '%"></div></div></div>';
  }).join('');

  const un = teacherLog.filter((e) => !e.topicId);
  teacherList.innerHTML = un.map((e) => {
    return '<li><div class="ts-main"><div class="ts-text">' + esc(e.text) + '</div><div class="ts-topic">सूची में नहीं मिला</div></div>' +
      '<span class="ts-time">' + devaTimestamp(e.timestamp) + '</span></li>';
  }).join('');
}

function teacherWaText() {
  let lines = 'शिक्षा वॉइस — कक्षा के सवाल:\n';
  const counts = {};
  teacherLog.forEach((e) => { if (e.topicId) counts[e.topicId] = (counts[e.topicId] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length) { lines += '\nसबसे ज़्यादा पूछे गए टॉपिक:\n'; top.forEach(([id, c]) => { const t = getTopic(id); lines += '- ' + (t ? t.title_hi : id) + ' (' + c + ' बार)\n'; }); }
  const un = teacherLog.filter((e) => !e.topicId).slice(0, 5);
  if (un.length) { lines += '\nसूची में नहीं मिले सवाल:\n'; un.forEach((e) => { lines += '- ' + e.text + '\n'; }); }
  lines += '\n' + siteLink();
  return lines;
}

function clearTeacherLog() {
  teacherLog = [];
  localStorage.removeItem('sv_teacher_log');
  renderTeacherView();
}

function loadTeacherLog() { try { return JSON.parse(localStorage.getItem('sv_teacher_log') || '[]'); } catch { return []; } }
function saveToTeacherLog(text, topicId) {
  if (!text) return;
  teacherLog.unshift({ text, topicId, timestamp: new Date().toISOString() });
  if (teacherLog.length > 100) teacherLog.length = 100;
  localStorage.setItem('sv_teacher_log', JSON.stringify(teacherLog));
}

// ── Stars ──
function getStars() { try { return parseInt(localStorage.getItem('sv_stars') || '0', 10) || 0; } catch { return 0; } }
function addStar() { const n = getStars() + 1; localStorage.setItem('sv_stars', String(n)); renderStars(n, true); }
function renderStars(n, pop) {
  starBadge.innerHTML = icon('star') + '<span>' + n + '</span>';
  starBadge.classList.toggle('zero', n === 0);
  if (pop) {
    starBadge.classList.remove('pop');
    void starBadge.offsetWidth;
    starBadge.classList.add('pop');
  }
}

// ── Demo (types the student bubble char by char) ──
async function runDemo() {
  demoBtn.classList.add('hidden');
  setState(State.IDLE);
  resetToLanding();
  const steps = [
    { text: 'मुझे प्रकाश संश्लेषण समझ नहीं आया', wait: 800, after: 9000 },
    { text: 'उदाहरण दो', wait: 400, after: 8000 },
    { text: 'सवाल पूछो', wait: 400, after: 12000 },
  ];
  for (const step of steps) {
    await sleep(step.wait);
    await typeAndProcess(step.text);
    await sleep(step.after);
  }
}

async function typeAndProcess(text) {
  enterConversation();
  const bubble = el('div', 'bubble-student');
  conv.appendChild(bubble);
  pendingBubble = bubble;
  for (let i = 0; i < text.length; i++) {
    bubble.textContent = text.slice(0, i + 1);
    scrollBottom();
    await sleep(45 + Math.random() * 30);
  }
  await sleep(300);
  setState(State.THINKING);
  await sleep(600);
  processInput(text, bubble);
}

// ── Test hook: state-independent transcript injection ──
if (typeof window !== 'undefined') {
  window.__sv = window.__sv || {};
  window.__sv.inject = function (text) {
    const run = () => {
      // behave like a fresh spoken question from wherever we are
      processInput(text);
    };
    if (initDone) initDone.then(run); else run();
  };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
else init();

export { init, State };
