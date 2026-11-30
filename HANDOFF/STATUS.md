# Shiksha Voice — status (last update: 2026-11-30 19:50 IST, v2 UI + Vercel run)
Live (Vercel): https://shiksha-voice.vercel.app  ·  Backup (GitHub Pages): https://jayanthmalladi.github.io/shiksha-voice/  ·  Repo: https://github.com/JayanthMalladi/shiksha-voice

## Jayanth TODO (in order)
Vercel import is **done by the agent** (deployed + curl-verified live), so the remaining steps are:
1. **Record demo video** using docs/DEMO_SCRIPT.md (≤ 3 min) and upload to YouTube.
2. **Fill the "Built with Wispr Flow" section** in README.md.
3. **Submit** repo + YouTube link + deck PDF to the hackathon (submission closes 11:59 PM IST).

## Done (v2 UI + Vercel run)
- **Content:** PR #1 (claude/content-rewrite) already merged to main before this run — topic Hindi rewritten for accuracy. Unit 92%, validator clean, 0 off-topic false matches. No new keys added (icon/formula are handled-if-present).
- **P0 UI redesign** (index.html, css/style.css, js/app.js, new js/icons.js): Noto Sans Devanagari 18px base, spec colour tokens + dark variants, 16px cards / 999px chips, one shadow level, 8px grid. Mobile-first; desktop = centred phone-width app on a soft chalkboard backdrop.
  - Zero emoji — all inline Lucide SVGs (mic/keyboard/lightbulb/repeat/feather/turtle/help/plus/book/users/settings/x/check/star/share/logo). Mic is SVG, not 🎤.
  - Screens: landing (logo mark, "नमस्ते!…", 128px big mic "दबाओ और बोलो", 3 tappable example doubts, 2 subject tiles विज्ञान(15)/गणित(5) replacing the hidden `<details>`, Chrome-hint only when SpeechRecognition missing) · conversation (big mic docks into a 72px sticky bottom bar, right-aligned student bubbles, keep last 5, auto-scroll) · answer card (subject-accent header strip, one big TTS-synced sentence + progress dots + prev/pause–play/"पूरा पढ़ो" + share) · "समझ आया?" yes/no loop · quiz card (saffron border, pulsing mic, +1 star with pop, header star total in localStorage) · did-you-mean (3 full-width buttons) · not-found (friendly line + 2 subject tiles) · teacher page (कक्षा के सवाल, top-topic bars, unmatched list w/ time, WhatsApp + साफ़ करो).
  - Mic states distinct: idle(saffron) / listening(rings + 5 bars + "सुन रहा हूँ…") / thinking(spinner dots) / speaking(green + sound-wave, tap = stop). Never listens while speaking.
- **P1 share:** answer-card share icon → wa.me with title + sentences + site link.
- **Test hooks preserved:** `window.__sv.inject`, `simulateTranscript`, `ttsLog`, `?mute=1`, `?demo=1` (demo now types the student bubble char-by-char).
- **Quality:** e2e 9/9 green; automated sweep across 360×740 / 412×915 / 1280×800 × {landing, answer, quiz-correct, did-you-mean, not-found, teacher}: no horizontal scroll, no console errors, 0 emoji (Extended_Pictographic). Screenshots in eval-shots/ (gitignored) + fresh deck/shots/.
- **Vercel deploy (P0):** added `vercel.json` (cleanUrls, no-cache on sw.js, Permissions-Policy microphone=(self)). `npx vercel link` + `npx vercel --prod --yes` → **https://shiksha-voice.vercel.app** (curl 200; every asset 200; Permissions-Policy + sw.js no-cache headers confirmed; live smoke card→quiz→शाबाश with stars=1). No framework/build; output dir = repo root; GH Pages kept as backup.
- **Docs:** README live URL → Vercel (GH Pages as backup), v2 "try it" steps, Deploy section; deck slide 7 → Vercel URL; DEMO_SCRIPT (docs/ + HANDOFF/) rewritten to the v2 UI; re-took deck shots + re-exported deck/Shiksha-Voice-deck.pdf and HANDOFF/Shiksha-Voice-deck.pdf. Service worker bumped to v2 (+ caches js/icons.js).

## In progress
- (none)

## Decisions (v2 run)
- Built the v2 UI as one coordinated pass (a single coupled design system + state machine), then enforced the "polished consumer app" bar with a screenshot review pass + a final Opus review.
- Subject-tile counts read live from data/topics.json (विज्ञान 15, गणित 5 today) so tiles stay correct if content changes counts.
- "समझ आया?" yes/no only triggers on short responses (< 15 chars) so a new doubt that contains "नहीं/हाँ" still matches its real topic.
- A separate "division practice" feature (js/division*.js, practice.html, css/division.css, docs/DIVISION_HANDOFF.md, tests/division-logic.test.mjs) was found in the working tree from a parallel agent and is **out of this task's scope** — left untracked, not committed, and backed up; `js/speech.js` + `package.json` were restored to their HEAD (pre-division) state so this commit ships a clean, tested v2.
- `eval-shots/` and `.vercel/` are gitignored; `deck/shots/` stay committed (deck source of truth). `.env.local` (Vercel OIDC token) is gitignored and never committed.
- Vercel CLI was authenticated as `jayanthmalladi`, so the import was automated rather than deferred to Jayanth.

## Blocked / workarounds
- DIKSHA API unreachable from this machine → all diksha_url = null (spec-correct; links render only if present).
- Port 8080 busy (unrelated Flagsmith) → local test server uses 8099.

## Test results (unit accuracy %, e2e pass/fail)
- Unit: **92%** top-1 (≥ 90% target), 0 off-topic false matches, 25/25 subtests pass.
- E2E: **9/9 pass** (photosynthesis→example→quiz→शाबाश, did-you-mean, not-found→teacher log, text-box, teacher page, no console errors, 360/1280 no-H-scroll, zero-emoji).
- Quality sweep: **18/18 PASS** (3 sizes × 6 states).
- Live: Vercel 200 + assets 200 + live smoke (card→quiz→शाबाश, stars=1) ✓

## Handoff
- STATUS.md, docs/DEMO_SCRIPT.md, deck/Shiksha-Voice-deck.pdf in HANDOFF/ (deck re-exported after the content merge + v2 screenshots).
