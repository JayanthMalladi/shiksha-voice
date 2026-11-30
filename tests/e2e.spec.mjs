import { test, expect } from '@playwright/test';

// E2E for the v2 UI. Run against `npx serve . -l 8099` (playwright.config webServer).
// ?mute=1 skips real audio but still fires TTS chunk timers on a clock.
// window.__sv.inject drives the flow without a mic;
// window.__sv.simulateTranscript fires a raw final recognition event (quiz answers).
const BASE = 'http://localhost:8099/?mute=1';
test.use({ viewport: { width: 360, height: 740 } });

test('photosynthesis flow: card -> ttsLog -> example -> quiz -> shaabash', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForSelector('#big-mic');
  await page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
  // answer card header strip + live sentence
  await page.waitForSelector('.answer-card .t-hi');
  const title = await page.textContent('.answer-card .t-hi');
  expect(title).toContain('\u092a'); // प्रकाश
  // TTS chunks flow (photosynthesis explain has 8 sentences)
  await page.waitForFunction(() => window.__sv.ttsLog.length >= 4, null, { timeout: 30000 });
  // follow-up "उदाहरण दो"
  await page.evaluate((t) => window.__sv.inject(t), 'example do');
  await page.waitForFunction(
    () => window.__sv.ttsLog.some((c) => c.includes('\u0924\u0941\u0932\u0938\u0940') || c.includes('\u0906\u0902\u0939\u0947\u0930\u0947')),
    null,
    { timeout: 30000 },
  );
  // quiz
  await page.evaluate((t) => window.__sv.inject(t), 'sawal puchho');
  await page.waitForSelector('.quiz-card');
  await page.waitForSelector('.quiz-card .quiz-mic-pulse');
  // let the spoken question finish so the quiz "final" handler is armed
  await page.waitForTimeout(1600);
  await page.evaluate((t) => window.__sv.simulateTranscript(t), 'oxygen');
  await page.waitForFunction(
    () => { const r = document.querySelector('.quiz-result.correct'); return !!r && r.textContent.includes('\u0936\u093e\u092c'); },
    null,
    { timeout: 30000 },
  );
  // a star was awarded
  expect(await page.evaluate(() => parseInt(localStorage.getItem('sv_stars') || '0', 10))).toBeGreaterThanOrEqual(1);
});

test('did-you-mean card from an ambiguous question', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForSelector('#big-mic');
  await page.evaluate((t) => window.__sv.inject(t), 'barish aur photosynthesis');
  await page.waitForSelector('.dy-card');
  const btns = page.locator('.dy-card .dy-btn');
  expect(await btns.count()).toBeGreaterThanOrEqual(2);
  // tapping a candidate opens its answer card
  await btns.first().click();
  await page.waitForSelector('.answer-card .t-hi');
});

test('not-found path logs to teacher list and shows subject tiles', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForSelector('#big-mic');
  await page.evaluate((t) => window.__sv.inject(t), 'cricket score batao');
  await page.waitForSelector('.nf-card');
  expect(await page.locator('.nf-card .nf-tile').count()).toBe(2);
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem('sv_teacher_log') || '[]'));
  expect(log.length).toBeGreaterThan(0);
  expect(log[0].text).toContain('cricket');
});

test('text box path matches a topic', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForSelector('#big-mic');
  // enter a conversation (bottom bar appears), then open the inline text input
  await page.click('#example-doubts .example-doubt');
  await page.waitForSelector('#bottom-bar.show');
  await page.click('#bar-keyboard');
  await page.waitForSelector('#text-box:not(.hidden)');
  await page.fill('#text-input', 'magnet kaise kaam karta hai pole kya hai');
  await page.click('#text-submit');
  // the newest answer card is the magnet one
  await page.waitForFunction(
    () => [...document.querySelectorAll('.answer-card')].slice(-1)[0]?.querySelector('.t-hi')?.textContent?.includes('\u091a\u0941\u0902\u092c\u0915'),
    null,
    { timeout: 8000 },
  );
});

test('teacher page renders bars, list and actions', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sv_teacher_log', JSON.stringify([
      { text: 'barish aur photosynthesis', topicId: 'photosynthesis', timestamp: new Date().toISOString() },
      { text: 'cricket score batao', topicId: null, timestamp: new Date().toISOString() },
      { text: 'mujhe prakash sanshleshan', topicId: 'photosynthesis', timestamp: new Date().toISOString() },
    ]));
  });
  await page.goto('http://localhost:8099/?mute=1&teacher');
  await page.waitForSelector('#teacher-page:not(.hidden)');
  expect(await page.locator('#teacher-bars .tbar').count()).toBe(1); // photosynthesis x2
  expect(await page.locator('#teacher-list li').count()).toBe(1);    // one unmatched
  await page.click('#teacher-clear');
  expect(await page.locator('#teacher-list li').count()).toBe(0);
});

test('no critical console errors', async ({ page }) => {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE);
  await page.waitForSelector('#big-mic');
  await page.evaluate((t) => window.__sv.inject(t), 'photosynthesis samajh nahi aata');
  await page.waitForTimeout(1500);
  const critical = errors.filter((e) => !e.includes('SpeechRecognition') && !e.includes('favicon') && !e.includes('net::'));
  expect(critical).toHaveLength(0);
});

test('360x740 has no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(BASE);
  await page.waitForSelector('#subject-tiles');
  const ok = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  expect(ok).toBe(true);
});

test('1280x800 has no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE);
  await page.waitForSelector('#subject-tiles');
  const ok = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  expect(ok).toBe(true);
});

test('no emoji characters in rendered text', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForSelector('#big-mic');
  await page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
  await page.waitForSelector('.answer-card .t-hi');
  await page.waitForTimeout(500);
  const count = await page.evaluate(() => (document.body.innerText.match(/\p{Extended_Pictographic}/gu) || []).length);
  expect(count).toBe(0);
});
