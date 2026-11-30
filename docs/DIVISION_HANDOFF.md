# Shiksha Voice demo and submission

**Track** Inclusive education

## Submission copy

Shiksha Voice helps a Class 5 learner explain a division problem aloud in Hindi or Hinglish. The learner talks through their answer, hears a hint tied to the way they grouped the objects, then attempts a new problem. The teacher sees the first response, the hint delivered, and whether the learner solved the second problem. The prototype focuses on equal sharing and works through the browser microphone on Chrome.

ASER 2024 found that 30.7% of rural Class 5 children nationally could solve its division task. Teaching at the Right Level already uses short arithmetic checks to guide the next activity. Shiksha Voice prototypes one such check where the learner can say how they thought through the problem.

- [ASER 2024](https://asercentre.org/aser-2024/)
- [Pratham’s Teaching at the Right Level](https://www.pratham.org/teaching-at-the-right-level/)

## Main take

Use the deployed `practice.html` URL in Android Chrome. Test that both app audio and the demo speaker are audible in the recording. An external camera is fine if screen recording does not capture the two audio sources.

| Time | Action |
|---|---|
| 0:00–0:10 | “A wrong answer tells a teacher very little. Listen to what happens when a learner can say how they got it.” |
| 0:10–0:32 | Start practice and let the whole first question play. When the mic is listening, say “मैंने छह-छह के चार ढेर बनाए, इसलिए हर बच्चे को छह टॉफियाँ मिलेंगी।” |
| 0:32–0:56 | Show the six bowls as the app gives a hint. Let it ask the new question. |
| 0:56–1:10 | Say “हर बच्चे को पाँच टॉफियाँ मिलेंगी, क्योंकि सात बच्चों को पाँच-पाँच देने पर पैंतीस टॉफियाँ होती हैं।” |
| 1:10–1:25 | Show the teacher card with both responses, the hint, and the result. Say “The teacher can use this single check to decide what to practise next.” |

## Before submitting

- Open the [current public prototype](https://jayanthmalladi.github.io/shiksha-voice/) on Android Chrome and record a genuine mic take as a fallback if its spoken flow works. If it differs from the work in progress, record the public version and label it accordingly.
- Confirm the actual submission fields in the signed-in portal. Keep the product link, repository link, and demo URL handy. Provide Wispr Flow usage details that reflect how the builder actually used it.
- On the deployed practice link, test the demo with two speakers. Also try a bare “पाँच,” a contradictory self-correction, and a turn with no speech. Bare and contradictory answers should lead to clarification. Silence should leave the mic available for retry.
- Paste the deployed practice link and recording link into a fresh browser session to verify both can be opened before sending the submission.

## Publish the candidate

Run `npm test` in the repo. To preview on the machine serving the files, run `npm run serve` and open `http://localhost:8099/practice.html` in Chrome. For an Android phone, use the HTTPS deployment so Chrome can request microphone access.

Stage the division files selectively so concurrent work on the original app stays out of this release:

```sh
git add -- practice.html css/division.css js/division.js js/division-logic.js js/speech.js tests/division-logic.test.mjs docs/DIVISION_HANDOFF.md package.json
git diff --cached --name-only
git commit -m "Add voice-first division practice"
git push origin main
```

If other files are already staged, commit only the division paths or use a clean checkout. Once GitHub Pages finishes publishing, open `https://jayanthmalladi.github.io/shiksha-voice/practice.html` in a fresh browser session and run the real-mic checks above.
