# Shiksha Voice — status (last update: 2026-11-30 19:xx IST, v2 UI unattended run)
Live: https://jayanthmalladi.github.io/shiksha-voice/  ·  Vercel: see "In progress"  ·  Repo: https://github.com/JayanthMalladi/shiksha-voice

## Jayanth TODO (in order)
1. **Vercel import** — only if I couldn't deploy myself (CLI was authenticated as jayanthmalladi, so this should already be done; check "In progress"). If not: open https://vercel.com/new → Import JayanthMalladi/shiksha-voice → Framework "Other", Build Command empty, Output Directory `.` → Deploy.
2. **Record demo video** using docs/DEMO_SCRIPT.md (≤ 3 min) and upload to YouTube.
3. **Fill the "Built with Wispr Flow" section** in README.md.
4. **Submit** repo + YouTube link + deck PDF to the hackathon (submission closes 11:59 PM IST).

## Done (v2 UI phase)
- Content PR (#1 claude/content-rewrite) already merged to main; content rewritten. Unit 92%, validator clean, 0 off-topic false matches.
- **P0 UI redesign:** new design system (Noto Sans Devanagari 18px base, spec colour tokens + dark variants, 16px cards / 999px chips, one shadow level, 8px grid). Mobile-first; desktop = centred phone-width app on a soft chalkboard backdrop.
- **Icons:** zero emoji — all inline Lucide SVGs (mic/keyboard/lightbulb/repeat/feather/turtle→gauge/help/plus/book/users/settings/x/check/star/share/logo). Mic is SVG, not 🎤.
- **Screens:** landing (logo mark, greeting, 128px big mic, 3 tappable example doubts, 2 subject tiles विज्ञान(15)/गणित(5) replacing hidden `<details>`, Chrome-hint only when SpeechRecognition missing) · conversation (big mic docks into a 72px sticky bottom bar, right-aligned student bubbles, keep last 5, auto-scroll) · answer card (subject-accent header strip, live sentence synced to TTS, progress dots, prev/pause-play/"पूरा पढ़ो", share) · "समझ आया?" yes/no loop · quiz card (saffron border, pulsing mic, +1 star with pop, header star total in localStorage) · did-you-mean (3 full-width buttons) · not-found (friendly line + 2 subject tiles) · teacher page (कक्षा के सवाल, top-topic bars, unmatched list w/ time, WhatsApp + साफ़ करो).
- **Mic states** clearly distinct: idle (saffron), listening (rings + 5 bars + "सुन रहा हूँ…"), thinking (spinner dots), speaking (green + sound-wave, tap = stop). Never listens while speaking.
- **P1 share:** answer-card share icon → wa.me with title + sentences + site link.
- **Test hooks preserved:** `window.__sv.inject`, `simulateTranscript`, `ttsLog`, `?mute=1`, `?demo=1` (demo now types the student bubble char-by-char).
- **Quality:** e2e 9/9 green; automated sweep across 360×740 / 412×915 / 1280×800 × {landing, answer, quiz-correct, did-you-mean, not-found, teacher}: no horizontal scroll, no console errors, 0 emoji (Extended_Pictographic) in every state.
- **Deploy config:** added `vercel.json` (cleanUrls, no-cache sw.js, Permissions-Policy microphone=(self)); bumped service worker to v2 + caches js/icons.js.

## In progress
- Vercel prod deploy + curl-verify the assigned URL; then README/deck slide 7/HANDOFF/DEMO_SCRIPT URL updates; re-take deck shots + re-export deck PDF; re-run all tests; final STATUS/HANDOFF sync.

## Decisions (v2 run)
- Implemented the full v2 UI as one coordinated build (a single coupled design system + state machine) rather than many parallel workers; the "polished consumer app" bar is enforced by a Sonnet screenshot review pass + an Opus final review, as specified.
- `eval-shots/` and `.vercel/` are gitignored; `deck/shots/` stay committed (deck source of truth).
- Subject-tile counts read live from data/topics.json (विज्ञान 15, गणित 5 today) so tiles stay correct if content changes counts.
- "समझ आया?" yes/no only triggers on short responses (< 15 chars) so a new doubt that happens to contain "नहीं/हाँ" still matches its real topic.
- Vercel CLI was authenticated (`npx vercel whoami` → jayanthmalladi), so deploy is automated; GitHub Pages kept as the backup.

## Blocked / workarounds
- (none this run)

## Test results (unit accuracy %, e2e pass/fail)
- Unit: **92%** top-1 (≥ 90% target), 0 off-topic false matches, 25/25 subtests pass.
- E2E: **9/9 pass** (photosynthesis→example→quiz→शाबाश, did-you-mean, not-found→teacher log, text-box, teacher page, no console errors, 360/1280 no-H-scroll, zero-emoji).
- Quality sweep: **18/18 PASS** (3 sizes × 6 states).

## Handoff
- STATUS.md, docs/DEMO_SCRIPT.md, deck/Shiksha-Voice-deck.pdf in HANDOFF/ (deck re-exported after content merge).
