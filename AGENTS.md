# AGENTS.md: Shiksha Voice handoff for coding agents

Read this file first. It tells you what the product is, how the code fits together, how to run and test it, what is fragile, and what is still open. Last updated 2026-11-30 (IST).

## 1. What this is

**Shiksha Voice (शिक्षा वॉइस)** is a spoken doubt solver for Hindi-medium government-school students, Class 6-10 science and maths. A student taps the mic, says a doubt the way they'd ask a friend ("bhaiya photosynthesis samajh nahi aaya"), and hears a short explanation in simple spoken Hindi. They can then say "उदाहरण दो" (example), "फिर से बोलो" (repeat), "और आसान करो" (simpler), "धीरे बोलो" (slower), or "सवाल पूछो" (a spoken quiz they answer by voice).

- Built for the Scaler x Wispr Flow "India Runs on Voice" hackathon, Round 2, Education track. Owner: Jayanth (solo).
- Submission: public repo that runs with **no secret keys**, a YouTube demo of 3 minutes or less, and a pitch deck PDF.
- Live: https://jayanthmalladi.github.io/shiksha-voice/ (GitHub Pages, deployed from `main` at the repo root). A Vercel deploy is planned (see section 9).

## 2. Hard rules (do not break these)

1. **No keys in the product.** The app must work fully with no API key. Never commit keys or `.env`. The optional LLM path (`js/llm.js`) only ever reads a key the end user types into the browser.
2. **Static site, vanilla JS, no framework, no bundler, no backend.** ES modules loaded directly by the browser.
3. **Relative paths only** (`data/topics.json`, never `/data/topics.json`). The site is served under the sub-path `/shiksha-voice/` on GitHub Pages.
4. **No invented facts or numbers.** Content must be NCERT-level correct. The only stats allowed in the deck and README are:
   - ASER 2024: 44.8% of Class 5 children in rural government schools can read a Class 2-level text ("fewer than half").
   - UDISE+ 2024-25: about 12 crore students in government schools.
5. **Do not integrate the Wispr Flow API.** It is partner-only (no self-serve keys, no JS SDK). Wispr Flow is how Jayanth *builds* (dictation). It is not a runtime dependency.
6. **Do not call DIKSHA from the browser.** `scripts/diksha-links.mjs` is build-time only.
7. **Never remove the test hooks** (`window.__sv.*`, `?mute=1`, `?demo=1`). Headless tests depend on them.
8. Do not edit the "Built with Wispr Flow" README section. It is Jayanth's to write.

## 3. Repo map

```
index.html              Single page. All UI containers; loads js/app.js as a module and registers sw.js.
css/style.css           All styles. Tokens: green #1F3B2D, saffron #F28C28, notebook #FFF8EC.
js/app.js               UI state machine and wiring (the main file to change for UI work).
js/speech.js            Web Speech wrapper: recognition (hi-IN) + chunked speechSynthesis, plus test hooks.
js/matcher.js           Pure functions (no DOM): normalise, scoreTopic, match, matchIntent, checkAnswer.
js/content.js           Loads data/topics.json (fetch in browser, fs in Node).
js/llm.js               Optional LLM fallback. Disabled (LLM_ENABLED = false) and not called from app.js.
data/topics.json        The 20 topics. The product's core content.
tests/matcher.test.mjs  node:test unit tests (target: >= 90% utterance accuracy, 0 off-topic matches).
tests/utterances.json   Labelled utterances: {text, label}; label = topic id, "none", or "intent:<name>".
tests/e2e.spec.mjs      Playwright flows at 360x740, served on port 8099 with ?mute=1.
scripts/validate-topics.mjs  Schema and style validator for topics.json (run it after every content edit).
scripts/diksha-links.mjs     Build-time: fills diksha_url per topic. Leaves null if DIKSHA is unreachable.
sw.js, manifest.webmanifest, icons/   PWA shell (see the cache warning in section 8).
deck/index.html -> deck/Shiksha-Voice-deck.pdf   7-slide pitch deck (HTML printed to PDF); deck/shots/ = app screenshots.
docs/DEMO_SCRIPT.md     3-minute video script (what to say / what the screen shows).
README.md               Judge-facing readme.
STATUS.md               Hermes's run log. HANDOFF/ = copies of STATUS, DEMO_SCRIPT and the deck PDF.
```

## 4. How it works

```
mic tap -> speech.startListening({lang:'hi-IN'})            (js/speech.js)
        -> 'final' event (text, alternatives)
        -> app.processInput(text)                            (js/app.js)
             -> matcher.match(text, topics, {activeTopic})   (js/matcher.js)
                  type 'intent'    -> handleIntent: example | repeat | simpler | slow | quiz | new | stop
                  type 'topic'     -> showTopic(id): render card, speak topic.explain chunk by chunk
                  type 'ambiguous' -> showAmbiguous: top 3 topic buttons
                  type 'none'      -> handleNone: message, topic grid, save to teacher log
        -> speakChunks(sentences) -> speech.speak(): one sentence per utterance, highlights the current one
        -> state FOLLOWUP: chips shown, mic can be tapped again
```

**States** (`State` in app.js): `idle -> listening -> thinking -> speaking -> awaiting-followup`. The app never listens while speaking: opening the mic cancels speech.

**Matcher** (js/matcher.js):
- `normalise`: lowercases, strips nukta from Devanagari, and builds a Latin phonetic key (aa->a, ee->i, oo->u, w->v, z->j, collapses repeated letters).
- `scoreTopic`: +3 for each phrase found as a substring, +2 for each keyword hit (exact, or fuzzy at edit distance 1: Latin keyword length >= 6 and token >= 5; Devanagari keyword and token length >= 4). Stopword lists (`STOP_DEVA`, `STOP_LATIN`) are ignored. Note that `khana` and `food` are Latin stopwords.
- `match`: `topic` if top >= 2 and top >= 1.3 x second, `ambiguous` if top >= 2, otherwise `none`. When a topic is active, intents are checked first. A strong match to another topic (>= 4 and >= 2 x the active topic's score) switches topic.
- **One distinctive keyword (score 2) is enough to match.** So never add generic words shared across topics (e.g. पानी, प्रकाश, भाप, "food"). They cause ambiguity or wrong matches.
- Chrome's hi-IN recognition returns mostly **Devanagari**, with English terms transliterated ("फोटोसिंथेसिस"). Devanagari keywords matter most; keep Latin ones for typed input.

## 5. Content schema (data/topics.json)

An array of 20 objects:

```
id, subject ("science"|"maths"), class (6-10), title_hi, title_en,
keywords: { deva: [], latin: [], phrases: [] },   // >= 4 Devanagari and >= 4 Latin keywords
explain:  [5-8 sentences, each <= 18 words]       // spoken in full, ~45-60 s
simpler:  [>= 3 sentences]                        // Class-5 level
example:  [>= 2 sentences]                        // everyday or village example
quiz: { q, accept: { deva: [], latin: [] }, answer, hint }
ncert_ref, diksha_url (string|null)
formula   (optional, maths only): display-only text such as "कर्ण² = आधार² + लंब²". Not spoken.
          The current UI does not render it yet.
```

Writing rules:
- Devanagari, simple spoken register, one idea per sentence.
- English science words are written in Devanagari (ऑक्सीजन, क्लोरोफिल).
- **Maths is written in words** ("दो एक्स धन तीन बराबर ग्यारह") so TTS reads it properly. Symbols go only in `formula`.

The current content was rewritten for accuracy in PR #1 (the first Hermes draft had factual errors and garbled Hindi). **If you edit content, have someone who reads Hindi check it.** Passing the validator proves nothing about correctness.

Topic ids:
- Science: photosynthesis, digestion-human, respiration, food-chain, magnet, electric-circuit, acids-bases, water-cycle, friction, sound, light-reflection, states-of-matter, cell, gravity, atoms-molecules.
- Maths: fractions, lcm-hcf, area-perimeter, pythagoras, linear-equations-one-variable.

## 6. Run and test

```bash
npm install                      # devDependencies only: @playwright/test, serve
npm run serve                    # http://localhost:8099  (or: python -m http.server 8099)
npm run validate-topics          # schema + sentence-length checks
npm test                         # matcher unit tests; prints "Accuracy: N/M" and off-topic count
npx playwright install chromium  # first time only
npm run e2e                      # 6 Playwright tests (starts serve on 8099 itself)
```

- Port 8099 is used because 8080 is taken on Jayanth's machine.
- Before pushing, also run the secret check: `grep -rIn "sk-ant" --exclude-dir=node_modules --exclude=AGENTS.md .` must print nothing.
- Speech can't run headless. Tests use the hooks below.

| Hook | What it does |
|---|---|
| `window.__sv.inject(text)` (app.js) | Runs `text` as a final transcript in **any** state; waits for init. Use this to drive flows. |
| `window.__sv.simulateTranscript(text)` (speech.js) | Fires a raw recognition 'final' event; only acted on while the app is listening (e.g. quiz answers). |
| `window.__sv.ttsLog` | Array of every chunk "spoken". |
| `?mute=1` | No audio; chunk events fire on a timer so flows still advance. |
| `?demo=1` | Shows a "▶ Demo" button that plays a scripted sequence (photosynthesis, then example, then quiz) with typed-out transcripts. It is scripted input; say so wherever it is shown. |
| `?teacher` | Opens the teacher view (doubts asked on this device). |

localStorage keys: `sv_visited` (first-visit hint), `sv_teacher_log` (array of `{text, topicId, timestamp}`, newest first, capped at 100), `sv_api_key` (optional user key).

## 7. Deploy

- **GitHub Pages:** serves `main` at `/`. Every push to main goes live in about 1-2 minutes. No build step.
- **Vercel (planned):** no build step; Framework "Other"; Output Directory `.`. A `vercel.json` with `Cache-Control: no-cache` on `/sw.js` and `Permissions-Policy: microphone=(self)` is specified in the UI prompt. Linking the project needs Jayanth's Vercel account: either import the repo at vercel.com/new, or run `npx vercel --prod` on a machine already logged in. Keep Pages working as a backup.
- The mic needs HTTPS or localhost. Both hosts provide HTTPS.

## 8. Known issues and gotchas (fix these first if you touch the area)

1. **Service worker serves stale files.** `sw.js` is cache-first with a fixed cache name `shiksha-voice-v1`, so returning visitors keep old JS and content after a deploy. **Bump `CACHE` on every deploy** (or switch data/ and js/ to network-first). This matters for the demo phone: clear site data before recording.
2. **`js/llm.js` is dead code.** It isn't imported by app.js, `LLM_ENABLED` is hardcoded to false, and the browser-access header name is wrong. The correct header is `anthropic-dangerous-direct-browser-access: true`. If you wire it up, call it only on `none`, with a user-entered key, and fall back silently.
3. **The `formula` field isn't rendered** (see section 5).
4. **The UI still uses emoji** (🎤, 👩‍🏫, ⚙️) and romanised labels ("kaksha 7 vigyaan", chips like "udaharan do"). The planned redesign replaces them (section 9).
5. **No "समझ आया?" loop yet.** After an answer the mic does not re-arm automatically; the student must tap again.
6. Node prints a `MODULE_TYPELESS_PACKAGE_JSON` warning when tests import `js/*.js`. Harmless. Adding `"type": "module"` to package.json would break `playwright.config.js` (CommonJS) unless you rename it to `.cjs`.
7. Recognition is Chrome-only (Firefox and old iOS have no SpeechRecognition). The text box and topic grid are the fallback and must keep working.
8. All `diksha_url` values are null (DIKSHA wasn't reachable from the build machine), so the link is hidden.
9. The 8 utterances labelled `intent:*` count as misses in the accuracy number, because `match()` is called without an active topic. Accuracy is about 92%, and real topic recall is higher.

## 9. Open work (as of 2026-11-30 evening IST)

Hermes (Jayanth's autonomous agent, working in `D:\hermes\shiksha-voice` on his machine) was given a v2 prompt covering a **UI redesign + Vercel deploy**. Nothing from it had been pushed when this file was written, so **`git pull` and check `STATUS.md` before starting**, to avoid duplicate work. The v2 scope:

- Landing with greeting, 3 tappable example doubts, and subject tiles (विज्ञान 15 / गणित 5) instead of hidden `<details>`.
- After the first question: a sticky bottom mic bar and a conversation layout (student bubble, then answer card).
- Answer card shows one large sentence at a time, synced to TTS, with progress dots, pause/previous controls and "पूरा पढ़ो".
- Spoken "समझ आया?" prompt with automatic mic re-arm. "नहीं" goes to the simpler version; "हाँ" offers the quiz.
- Quiz card with stars in localStorage; did-you-mean card; friendly not-found card.
- Teacher view with top-topics bars, unmatched doubts list, and "WhatsApp पर भेजो" (`https://wa.me/?text=`).
- Inline SVG icons only (no emoji), all labels in Devanagari, dark mode.
- `vercel.json` + Vercel deploy. Re-shoot the deck screenshots and re-export the PDF afterwards.

Jayanth's own remaining steps:
1. Vercel import (if not done by an agent).
2. Record the demo from docs/DEMO_SCRIPT.md (Chrome on Android, cleared site data).
3. Fill the "Built with Wispr Flow" README section.
4. Submit repo + YouTube link + deck PDF before 11:59 PM IST, 30 Nov 2026.

## 10. Background docs

The original build spec and both Hermes prompts live in Jayanth's Claude project files under `hackathons/wispr-flow-round2/` (`SPEC.md`, `HERMES_PROMPT.md`, `HERMES_PROMPT_V2_UI.md`). The spec's section 0 records the verified research behind the decisions in section 2 above.
