# शिक्षा वॉइस — Shiksha Voice

**बोलो, समझो — a spoken doubt solver for Hindi-medium students (Class 6–10, science & maths).**

Tap one big saffron mic, say your doubt the way you'd ask a friend (*"bhaiya photosynthesis samajh nahi aaya"*), and hear a short Hindi explanation with a desi analogy. Then say *"example do"*, *"phir se bolo"*, *"aur aasaan karo"*, *"धीरे बोलो"*, or *"sawal puchho"* to get an example, a repeat, a simpler version, slower speech, or a spoken quiz question you answer by voice.

**Live:** https://shiksha-voice.vercel.app  ·  **Backup (GitHub Pages):** https://jayanthmalladi.github.io/shiksha-voice/
**Built for:** Scaler × Wispr Flow "India Runs on Voice" hackathon — Education track.

---

## Try it in 20 seconds

1. Open the live link **on Chrome** (Android works best): https://shiksha-voice.vercel.app
2. Tap the big saffron mic and say: **"photosynthesis samajh nahi aaya"** — or just tap one of the three example doubts on the home screen.
3. Shiksha Voice speaks the explanation, one big sentence at a time, synced and highlighted; use the controls (prev / pause–play / "पूरा पढ़ो") or say the follow-ups.
4. Say **"example do"** → a real-life example. Say **"sawal puchho"** → a spoken quiz; answer **"oxygen"** and it says **"शाबाश!"** and awards a star.
5. Say "हाँ / समझ गया" after an explanation to jump straight into the quiz, or "नहीं / फिर से" for a simpler version.

> **No keys, no sign-in, no backend.** Everything runs in the browser. An optional LLM upgrade (if you add your own key in Settings) is off by default and never required.

## Why voice?

- **Typing Hinglish on an English keyboard is a wall** for a Hindi-medium student; *speaking* takes 5 seconds.
- Kids ask doubts **the way they ask a friend**, not by typing textbook terms.
- It works on a **cheap shared Android phone (~₹8–10k) over patchy 4G** — no typing, no search.

## How it works

```
Mic (SVG) ──> Web Speech API (hi-IN recognition)
                 │  returns mostly Devanagari, English terms transliterated
                 ▼
             js/matcher.js   (pure, unit-tested)
                 • normalise (Devanagari + romanised-Hinglish phonetic keys)
                 • keyword / phrase / fuzzy scoring across both scripts
                 • intent detection (example / repeat / simpler / slow / quiz / new)
                 • quiz-answer checking
                 ▼
             data/topics.json  (20 hand-written, NCERT-aligned topics)
                 ▼
             js/speech.js   ──> speechSynthesis (hi-IN), one sentence at a time,
                                current line highlighted + progress dots (karaoke style)
```

**No secrets needed.** The whole app works with zero API keys. Recognition uses the browser's built-in Web Speech API; output uses the built-in `speechSynthesis`. Text box + a 20-tile topic grid are always available as fallbacks when the mic isn't.

## Run it locally

```bash
npm install
npx serve . -l 8099       # or: python -m http.server 8000
```

> The mic needs **HTTPS or localhost** (browser requirement). For a real phone, use the live Vercel URL. `?mute=1` skips audio and `?demo=1` plays a scripted take.

## Deploy

Static site — no framework, no build step.

- **Vercel (primary):** every push to `main` redeploys. `vercel.json` sets `cleanUrls`, `Cache-Control: no-cache` on `sw.js`, and `Permissions-Policy: microphone=(self)`. First time: `npx vercel link` then `npx vercel --prod --yes` → **https://shiksha-voice.vercel.app**.
- **GitHub Pages (backup):** deploy the repo root to Pages → **https://jayanthmalladi.github.io/shiksha-voice/**. Paths are relative, so it works at a subpath too.

## Tests

- **Unit** (`npm test`): `tests/matcher.test.mjs` — matcher accuracy on `tests/utterances.json` (Devanagari, romanised Hinglish, follow-ups, off-topic). Target **≥ 90%** top-1, **0 off-topic false matches** (currently **92%**).
- **E2E** (`npm run e2e`): `tests/e2e.spec.mjs` — drives the full v2 flow via the `?mute=1` test hooks (`window.__sv.inject` / `window.__sv.simulateTranscript`): answer card, did-you-mean, not-found → teacher log, text-box, teacher page, no-console-errors, no-horizontal-scroll at 360×740 & 1280×800, and a zero-emoji check. **9/9 pass.**
- **Screenshots + quality sweep** (`node scripts/shots.mjs`, `node scripts/check-quality.mjs`): capture landing / answer / quiz-correct / did-you-mean / not-found / teacher at 360×740, 412×915 and 1280×800; verify no horizontal scroll, no console errors, and 0 emoji (via `/\p{Extended_Pictographic}/u`) in every state.
- **Content** (`npm run validate-topics`): structural + NCERT-alignment checks on `data/topics.json`.

## Content & accuracy

- 20 topics are **hand-written to NCERT-level correctness** in simple, spoken Hindi; English science words are written in Devanagari (क्लोरोफिल, ऑक्सीजन).
- When a fact was uncertain, it was written **more simply** rather than guessed.

## Limitations

- **Needs internet** for speech *recognition* (Google Web Speech API). The app shell + content work offline after first load (service worker).
- **20 topics**, Class 6–10. Best on **Chrome** (Android/desktop). Firefox has no `SpeechRecognition`.
- Recognition returns mostly Devanagari; the matcher handles both scripts.

## Roadmap

More topics & classes · other Indian languages · teacher dashboard · on-device/offline ASR · optional LLM answers (opt-in, your key only).

## Data sources

- **ASER 2024**: 44.8% of rural govt-school Class 5 children can read a Class 2-level text.
- **UDISE+ 2024-25**: ~12 crore students study in government schools.
- Content: NCERT (Class 6–10, Science & Maths). DIKSHA links (build-time only, P2).

## Built with Wispr Flow

> **TODO (Jayanth):** describe how Wispr Flow was used in the build (this round asks builders to "build your answer by voice"). Fill this in.

---

**Licence:** MIT — see `LICENSE`.
