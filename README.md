# शिक्षा वॉइस — Shiksha Voice

**बोलो, समझो — a spoken doubt solver for Hindi-medium students (Class 6–10, science & maths).**

Tap one big saffron mic, say your doubt the way you'd ask a friend (*"bhaiya photosynthesis samajh nahi aaya"*), and hear a short Hindi explanation with a desi analogy. Then say *"example do"*, *"phir se bolo"*, *"aur aasaan karo"*, *"धीरे बोलो"*, or *"sawal puchho"* to get an example, a repeat, a simpler version, slower speech, or a spoken quiz question you answer by voice.

**Live:** https://jayanthmalladi.github.io/shiksha-voice/
**Built for:** Scaler × Wispr Flow "India Runs on Voice" hackathon — Education track.

---

## Try it in 20 seconds

1. Open the live link **on Chrome** (Android works best).
2. Tap the mic 🎤 and say: **"photosynthesis samajh nahi aaya"**.
3. Shiksha Voice speaks the explanation, sentence-by-sentence with a highlight.
4. Say **"example do"** → a real-life example. Say **"sawal puchho"** → a quiz; answer *"oxygen"* and it says **"शाबाश!"**

> **No keys, no sign-in, no backend.** Everything runs in the browser. Optional LLM upgrade (if you add your own key in ⚙️) is off by default and never required.

## Why voice?

- **Typing Hinglish on an English keyboard is a wall** for a Hindi-medium student; *speaking* takes 5 seconds.
- Kids ask doubts **the way they ask a friend**, not by typing textbook terms.
- It works on a **cheap shared Android phone (~₹8–10k) over patchy 4G** — no typing, no search.

## How it works

```
Mic 🎤 ──> Web Speech API (hi-IN recognition)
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
        js/speech.js   ──> speechSynthesis (hi-IN), spoken in short chunks,
                           current sentence highlighted (karaoke style)
```

**No secrets needed.** The whole app works with zero API keys. Recognition uses the browser's built-in Web Speech API; output uses the built-in `speechSynthesis`. Text box + a 20-tile topic grid are always available as fallbacks when the mic isn't.

## Run it locally

```bash
npm install
npx serve . -l 8080      # or: python -m http.server 8000
```

> The mic needs **HTTPS or localhost** (browser requirement). For a real phone, use the live GitHub Pages URL.

## Tests

- **Unit** (`node --test`): `tests/matcher.test.mjs` — matcher accuracy on `tests/utterances.json` (Devanagari, romanised Hinglish, follow-ups, off-topic). Target **≥ 90%** top-1, **0 off-topic false matches**.
- **E2E** (`npx playwright test`): `tests/e2e.spec.mjs` — drives the full flow via the `?mute=1` test hooks (`window.__sv.inject` / `window.__sv.simulateTranscript`), plus ambiguous/none/text-box paths and mobile/desktop layout checks.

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
