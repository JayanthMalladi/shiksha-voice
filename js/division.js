import { classifyDivision } from './division-logic.js';
import { createSpeechEngine } from './speech.js?v=division';

const QUESTIONS = {
  first: {
    display: '24 टॉफियाँ 6 बच्चों में बराबर बाँटें, तो हर बच्चे को कितनी मिलेंगी?',
    spoken: 'चौबीस टॉफियाँ छह बच्चों में बराबर बाँटें, तो हर बच्चे को कितनी मिलेंगी?',
  },
  transfer: {
    display: '35 टॉफियाँ 7 बच्चों में बराबर बाँटें, तो हर बच्चे को कितनी मिलेंगी?',
    spoken: 'पैंतीस टॉफियाँ सात बच्चों में बराबर बाँटें, तो हर बच्चे को कितनी मिलेंगी?',
  },
};
const EXPLAIN = 'जवाब और उसे निकालने का तरीका बताओ।';
const CLARIFY = 'हर बच्चे को कितनी टॉफियाँ मिलेंगी? कितने बच्चों में बाँटीं, या अपने जवाब से कुल टॉफियाँ कैसे गिनीं?';
const HINTS = {
  swapped: 'तुमने छह टॉफियों के चार ढेर बनाए। बच्चे छह हैं, इसलिए छह कटोरियाँ बनाओ। हर कटोरी में बारी-बारी से एक टॉफी रखो।',
  incorrect: 'छह बच्चों के लिए छह कटोरियाँ सोचो। हर कटोरी में बारी-बारी से एक टॉफी रखो, जब तक सारी टॉफियाँ बँट न जाएँ।',
  correct: 'सही। अब यही तरीका एक नए सवाल पर लगाओ।',
};
const RESULT = {
  correct: 'दूसरा सवाल सही हल किया।',
  incorrect: 'दूसरे सवाल पर और अभ्यास चाहिए।',
};
const ERRORS = {
  'not-supported': 'यह ब्राउज़र आवाज़ नहीं पहचानता। Android पर Chrome में खोलें।',
  'not-allowed': 'माइक की अनुमति दें, फिर दबाकर बोलें।',
  'service-not-allowed': 'आवाज़ पहचानने की अनुमति दें, फिर कोशिश करें।',
  'audio-capture': 'माइक नहीं मिला। माइक जाँचकर फिर बोलें।',
  'no-speech': 'आवाज़ सुनाई नहीं दी। माइक दबाकर फिर बोलें।',
  network: 'आवाज़ पहचानने के लिए इंटरनेट जाँचें, फिर कोशिश करें।',
};

const byId = (id) => document.getElementById(id);
const speech = createSpeechEngine();
const lesson = document.querySelector('.lesson');
const record = byId('record');
const replay = byId('replay');
const status = byId('status');
const summary = byId('summary');
const heard = byId('heard');
const clarification = byId('clarification');
const hint = byId('hint');
const groups = byId('groups');

let phase = 'first';
let mode = 'intro';
let firstAttempt;
let promptVersion = 0;

for (let number = 1; number <= 6; number++) {
  const bowl = document.createElement('span');
  bowl.textContent = number.toLocaleString('hi-IN-u-nu-deva');
  groups.append(bowl);
}

function setMode(next, message) {
  mode = next;
  record.hidden = next === 'finished';
  record.disabled = next === 'speaking';
  record.toggleAttribute('data-listening', next === 'listening');
  replay.disabled = next === 'speaking' || next === 'finished';
  byId('record-label').textContent = {
    intro: 'अभ्यास शुरू करें',
    speaking: 'सवाल सुनें',
    ready: 'दबाकर बोलें',
    listening: 'सुन रहे हैं · रोकें',
  }[next] ?? '';
  status.textContent = message;
}

function showQuestion() {
  lesson.hidden = false;
  byId('step').textContent = phase === 'first' ? 'पहला सवाल' : 'नया सवाल';
  byId('question').textContent = QUESTIONS[phase].display;
}

function startListening() {
  if (!navigator.onLine) {
    setMode('ready', ERRORS.network);
    return;
  }
  setMode('listening', 'अपना जवाब और तरीका बोलो।');
  speech.startListening({ lang: 'hi-IN', interim: true });
}

function speak(chunks, { listen = true } = {}) {
  const version = ++promptVersion;
  speech.stopListening();
  setMode('speaking', 'शिक्षा वॉइस बोल रही है।');
  let audioFailed = !speech.hasSynth;
  const finish = () => {
    if (version !== promptVersion || mode !== 'speaking') return;
    if (audioFailed && listen) {
      setMode('ready', 'आवाज़ नहीं चली। ऊपर सवाल पढ़ें, फिर माइक दबाएँ।');
    } else if (listen) {
      startListening();
    } else {
      setMode('finished', '');
      summary.focus();
    }
  };
  if (audioFailed) {
    finish();
    return;
  }
  speech.speak(chunks, { onDone: finish, onError: () => { audioFailed = true; } });
}

function askQuestion() {
  clarification.hidden = true;
  showQuestion();
  speak([QUESTIONS[phase].spoken, EXPLAIN]);
}

function showHeard(text) {
  heard.hidden = false;
  heard.textContent = text;
}

function showHint(kind) {
  byId('hint-text').textContent = HINTS[kind];
  hint.hidden = false;
  groups.hidden = kind === 'correct';
}

function finishPractice(text, kind) {
  byId('first-answer').textContent = firstAttempt.text;
  byId('given-hint').textContent = firstAttempt.kind === 'correct' ? 'पहला जवाब सही था।' : HINTS[firstAttempt.kind];
  byId('outcome').textContent = RESULT[kind];
  byId('last-answer').textContent = text;
  summary.hidden = false;
  speak([RESULT[kind]], { listen: false });
}

record.addEventListener('click', () => {
  if (mode === 'intro') askQuestion();
  else if (mode === 'ready') startListening();
  else if (mode === 'listening') {
    speech.stopListening();
    setMode('ready', 'फिर बोलने के लिए माइक दबाएँ।');
  }
});

replay.addEventListener('click', () => {
  if (mode !== 'finished') askQuestion();
});

byId('restart').addEventListener('click', () => {
  ++promptVersion;
  speech.stopSpeaking();
  speech.stopListening();
  phase = 'first';
  firstAttempt = undefined;
  summary.hidden = true;
  hint.hidden = true;
  heard.hidden = true;
  askQuestion();
  record.focus();
});

speech.on('interim', ({ text }) => {
  if (mode === 'listening') showHeard(text);
});

speech.on('final', ({ text }) => {
  if (mode !== 'listening') return;
  showHeard(text);
  clarification.hidden = true;
  const { kind } = classifyDivision(text, phase);
  if (kind === 'clarify') {
    clarification.textContent = CLARIFY;
    clarification.hidden = false;
    speak([CLARIFY]);
    return;
  }
  if (phase === 'transfer') {
    finishPractice(text, kind === 'correct' ? 'correct' : 'incorrect');
    return;
  }
  firstAttempt = { text, kind };
  phase = 'transfer';
  showHint(kind);
  showQuestion();
  speak([HINTS[kind], QUESTIONS[phase].spoken, EXPLAIN]);
});

speech.on('error', ({ code }) => {
  if (mode === 'listening') setMode('ready', ERRORS[code] ?? 'माइक दबाकर फिर बोलें।');
});

speech.on('end', () => {
  if (mode === 'listening') setMode('ready', ERRORS['no-speech']);
});
