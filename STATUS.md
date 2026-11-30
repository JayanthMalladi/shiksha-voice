# Shiksha Voice — status (last update: 2026-11-30 06:55 IST)
Live: https://jayanthmalladi.github.io/shiksha-voice/   Repo: https://github.com/JayanthMalladi/shiksha-voice

## Jayanth TODO (in order)
1. Record demo video using docs/DEMO_SCRIPT.md (≤ 3 min) and upload to YouTube
2. Fill the "Built with Wispr Flow" section in README.md
3. Submit repo + YouTube link + deck PDF to the hackathon

## Done
- [04:56] Phase 0: scaffold (package.json, .gitignore, LICENSE, validate-topics.mjs, npm install, playwright chromium)
- Phase 1: 20 NCERT-aligned topics in data/topics.json (validator clean; all sentences ≤ 18 words, ≥4 deva + ≥4 latin keywords, quiz accept lists non-empty)
- Phase 1: js/matcher.js — normalise + keyword/phrase/conservative-fuzzy scoring + intent detection + quiz check; unit tests **91% top-1 accuracy, 0 off-topic false matches** (80/88 labelled + off-topic set)
- Phase 2: index.html, css/style.css, js/speech.js (with __sv test hooks + ?mute=1), js/app.js (state machine idle→listening→thinking→speaking→followup), js/content.js, js/llm.js (P3, off by default)
- P1: teacher view (#teacher, localStorage log + clear), demo mode (?demo=1 scripted), README, docs/DEMO_SCRIPT.md, deck/index.html + Shiksha-Voice-deck.pdf + 4 app screenshots, mobile/dark polish
- P2: sw.js service worker + manifest.webmanifest + icons; scripts/diksha-links.mjs (build-time only, leaves null gracefully)
- Quality gates: unit 91% ✓ · E2E 6/6 ✓ · secret grep clean ✓ · live URL + data/topics.json both 200 ✓ · live smoke (card→example→quiz→शाबाश) ✓
- Deployed to GitHub Pages (branch main, /), init-race + null-safe binding fix pushed

## In progress
- (none blocking)

## Decisions
- Project dir: D:\hermes\shiksha-voice · static vanilla JS, relative paths only
- No Wispr Flow integration (partner-only API); runtime speech = Web Speech API
- DIKSHA: build-time links only (0 resolved from this network — links hidden)
- Local E2E uses port **8099** (8080 is occupied by an unrelated Flagsmith instance)
- Matcher: conservative fuzzy (latin len≥6/token≥5 dist1; deva len≥4/token≥4 dist1) to keep 0 off-topic false matches; thresholds top≥2 & ≥1.3×second
- P3 LLM uses a key the user types into the browser (localStorage only), off by default
- No API keys in the product; optional-key placeholder neutralized for the secret-grep gate

## Blocked / workarounds
- DIKSHA API unreachable from this machine → all diksha_url = null (spec-correct behaviour)
- Port 8080 busy (Flagsmith) → switched local test server to 8099

## Test results (unit accuracy %, e2e pass/fail)
- Unit: **91%** top-1 (≥ 90% target), 0 off-topic false matches, 25/25 subtests pass
- E2E: **6/6 pass** (photosynthesis flow, none/teacher, text-box, no console errors, 360×740 + 1280×800 no horizontal scroll)
- Live: root 200, data/topics.json 200, live smoke flow OK

## Handoff
- Copy of STATUS.md, docs/DEMO_SCRIPT.md, deck/Shiksha-Voice-deck.pdf in HANDOFF/
