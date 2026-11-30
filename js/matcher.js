/**
 * matcher.js — Topic matching, intent detection, quiz checking
 * Pure functions, no DOM. Tested in tests/matcher.test.mjs
 */

// ── Stopwords ──
const STOP_DEVA = new Set([
  'मुझे','समझ','नहीं','आ','रहा','क्या','है','बताओ','सुनाओ','कहो',
  'कब','कहां','क्यों','कितना','कितने','कितनी',
  'मैं','तुम','आप','हम','वह','यह','वो','उन्हें','उनका','हमें','मेरा',
  'भाई','दीदी','सर','मैडम','पढ़ाओ','सिखाओ','समझाओ','दो','बोलो',
  'कृपया','प्लीज','ना','मत','बस','और','या','लेकिन',
  'में','से','पर','को','के','की','का','ही','तो','भी','ये','वो',
  'अच्छा','फिर','आसान','सरल','धीरे',
  'उदाहरण','सवाल','नया','रुको','स्टॉप','बंद','बंद करो'
]);

const STOP_LATIN = new Set([
  'mujhe','samajh','nahi','aa','raha','kya','hai','batao','suno','kaho',
  'bhaiya','didi','sir','madam','padhao','sikhao','samjhao','do','bolo',
  'please','bhai','bhi','aur','ya','lekin','mein','se','par','ko','ke',
  'ki','ka','hi','to','ye','wo','na','mat','bas','achha','aasaan','saral','dhire',
  'udaharan','sawal','naya','ruko','stop','band','explain','tell','say',
  'what','how','why','who','when','where',
  'teen','tarah','chahiye','banate','kaise','kya','konse','kitna',
  'space','karta','hota','hai','isme','iske','khana','bana','banau','banaun','khaana','food'
]);

// ── Normalise Devanagari ──
function normDeva(s) {
  return s.replace(/़/g, '').trim();
}

// ── Latin phonetic key (only for user input, not for keywords) ──
function phonKey(s) {
  let r = s.toLowerCase();
  r = r.replace(/(.)\1{2,}/g, '$1');   // collapse: "samjhhh"->"samjh"
  r = r.replace(/aa/g, 'a');
  r = r.replace(/ee/g, 'i');
  r = r.replace(/oo/g, 'u');
  r = r.replace(/w/g, 'v');
  r = r.replace(/z/g, 'j');
  return r;
}

// ── Normalise text ──
export function normalise(s) {
  const hasDeva = /[\u0900-\u097F]/.test(s);
  if (hasDeva) {
    const lower = s.toLowerCase();
    // For mixed Hinglish, split into deva and latin parts
    const parts = lower.split(/([\u0900-\u097F]+)/g).filter(Boolean);
    return parts.map(p => /[\u0900-\u097F]/.test(p) ? normDeva(p) : phonKey(p)).join(' ').replace(/\s+/g, ' ').trim();
  }
  return phonKey(s);
}

// ── Tokenise ──
function tokens(s) {
  return s.split(/[\s,।!?.\-]+/).filter(w => w.length > 0);
}

// ── Fuzzy match (edit distance) ──
function fuzzy(a, b, maxDist) {
  if (a === b) return true;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > maxDist) return false;
  const [sh, lo] = la <= lb ? [a, b] : [b, a];
  const m = sh.length, n = lo.length;
  const dp = Array.from({length: m+1}, () => new Array(n+1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = Math.min(dp[i-1][j]+1, dp[i][j-1]+1, dp[i-1][j-1]+(sh[i-1]!==lo[j-1]?1:0));
  return dp[m][n] <= maxDist;
}

// ── Score a topic ──
export function scoreTopic(text, topic) {
  const norm = normalise(text);
  const toks = tokens(norm);
  let score = 0;

  // Phrase hits (weight 3)
  for (const ph of topic.keywords.phrases) {
    const np = normDeva(ph.toLowerCase()).replace(/\s+/g, ' ');
    if (norm.includes(np)) score += 3;
  }

  // Keyword hits (weight 2 exact, conservative fuzzy)
  const checkKw = (kw, isDeva) => {
    const nk = isDeva ? normDeva(kw.toLowerCase()) : phonKey(kw);
    const isStop = isDeva ? STOP_DEVA.has(nk) : STOP_LATIN.has(nk);
    if (isStop) return false;

    // Multi-word keyword: substring match on normalised text
    if (nk.includes(' ')) {
      return norm.includes(nk);
    }

    // Single-token keyword
    if (nk.length < 2) return false;

    for (const tk of toks) {
      if (tk === nk) return true;                                  // exact
      // Conservative fuzzy: latin only, keyword len >= 6, token len >= 5, distance 1
      if (!isDeva && nk.length >= 6 && tk.length >= 5 && fuzzy(nk, tk, 1)) return true;
      // Devanagari fuzzy: keyword len >= 4, token len >= 4, distance 1
      if (isDeva && nk.length >= 4 && tk.length >= 4 && fuzzy(nk, tk, 1)) return true;
    }
    return false;
  };

  for (const kw of topic.keywords.deva) if (checkKw(kw, true)) score += 2;
  for (const kw of topic.keywords.latin) if (checkKw(kw, false)) score += 2;

  return score;
}

// ── Intent patterns ──
const INTENTS = [
  { id: 'example', w: 4, pats: ['उदाहरण दो','example do','दो उदाहरण'] },
  { id: 'repeat',  w: 4, pats: ['फिर से बोलो','dobara bolo','repeat','फिर से बोल','दोबारा'] },
  { id: 'simpler', w: 4, pats: ['और आसान करो','aur aasaan karo','aasaan karo','सरल करो'] },
  { id: 'new',     w: 5, pats: ['दूसरा सवाल','नया सवाल','नया प्रश्न','दूसरा'] },
  { id: 'quiz',    w: 3, pats: ['सवाल पूछो','quiz','टेस्ट','test','पूछो','sawal puchho','sawal pucho','sawal do','टेस्ट करो'] },
  { id: 'slow',    w: 3, pats: ['धीरे बोलो','धीरे धीरे','slow','dhire'] },
  { id: 'stop',    w: 3, pats: ['रुको','बंद','stop'] },
];

export function matchIntent(text, state) {
  const n = normalise(text);
  const raw = text.toLowerCase();
  let best = null, bestW = 0;
  for (const ent of INTENTS) {
    for (const p of ent.pats) {
      const np = normalise(p);
      if (n.includes(np) || raw.includes(p.toLowerCase())) {
        if (ent.w > bestW) { bestW = ent.w; best = ent.id; }
        break;
      }
    }
  }
  return best;
}

// ── Main match ──
export function match(text, topics, state = { activeTopic: null }) {
  // Intent first if active
  if (state.activeTopic) {
    const intent = matchIntent(text, state);
    if (intent) {
      // Check if user switched topic
      const scores = topics.map(t => ({ id: t.id, s: scoreTopic(text, t) }));
      scores.sort((a, b) => b.s - a.s);
      const activeScore = scores.find(x => x.id === state.activeTopic)?.s || 0;
      if (scores[0].id !== state.activeTopic && scores[0].s >= 4 && scores[0].s >= 2 * activeScore) {
        return { type: 'topic', topicId: scores[0].id, confidence: scores[0].s, alternatives: scores.slice(1,4) };
      }
      return { type: 'intent', intent, raw: text };
    }
  }

  // Topic match
  const scored = topics.map(t => ({ id: t.id, s: scoreTopic(text, t) }));
  scored.sort((a, b) => b.s - a.s);

  const top = scored[0];
  const sec = scored[1];
  const ts = top.s;
  const ss = sec.s;

  if (ts >= 2 && ts >= 1.3 * Math.max(ss, 1)) {
    return { type: 'topic', topicId: top.id, confidence: ts, alternatives: scored.slice(1,4) };
  }
  if (ts >= 2) {
    return { type: 'ambiguous', candidates: scored.slice(0,3).map(x => x.id) };
  }
  return { type: 'none' };
}

// ── Quiz answer check ──
export function checkAnswer(text, quiz) {
  const n = normalise(text);
  const toks = tokens(n);

  const check = (keywords) => {
    for (const kw of keywords) {
      const nk = normalise(kw);
      if (nk.length < 2) continue;
      for (const tk of toks) {
        if (tk === nk) return true;
        if (tk.length >= 3 && fuzzy(nk, tk, 1)) return true;
      }
      if (nk.includes(' ') && n.includes(nk)) return true;
    }
  };

  if (quiz.accept.deva && check(quiz.accept.deva)) return true;
  if (quiz.accept.latin && check(quiz.accept.latin)) return true;
  return false;
}

export default { match, matchIntent, scoreTopic, checkAnswer, normalise };
