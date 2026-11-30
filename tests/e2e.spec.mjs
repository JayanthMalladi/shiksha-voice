// @ts-check
import { test, expect } from '@playwright/test';

// E2E: run against npx serve . -l 8080. ?mute=1 skips real audio.
// window.__sv.inject drives the flow without a mic;
// window.__sv.simulateTranscript fires a raw final event (quiz answers).
const BASE = 'http://localhost:8099/?mute=1';
test.use({ viewport: { width: 360, height: 740 } });

test('photosynthesis flow: card -> ttsLog -> example -> quiz -> shaabash', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForSelector('#mic-btn');
  await page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
  await page.waitForSelector('#topic-card .topic-title-hi');
  const title = await page.textContent('#topic-card .topic-title-hi');
  expect(title).toContain('\u0915'); // prakash
  await page.waitForFunction(() => window.__sv.ttsLog.length >= 4, null, { timeout: 20000 });
  await page.evaluate((t) => window.__sv.inject(t), 'example do');
  await page.waitForFunction(() => window.__sv.ttsLog.some(c => c.includes('\u0924\u0941\u0932\u0938\u0940') || c.includes('\u0906\u0902\u0939\u0947\u0930\u0947')), null, { timeout: 20000 });
  await page.evaluate((t) => window.__sv.inject(t), 'sawal puchho');
  await page.waitForSelector('#feedback:not(.hidden)', { timeout: 20000 });
  await page.waitForTimeout(800);
  await page.evaluate((t) => window.__sv.simulateTranscript(t), 'oxygen');
  // Quiz answer accepted -> feedback shows शाबाश (and ttsLog gets the praise chunk)
  await page.waitForFunction(
    () => document.querySelector('#feedback').textContent.includes('\u0936\u093e\u092c'), // शाब
    null,
    { timeout: 20000 }
  );
});

test('none path saves to teacher list', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForSelector('#mic-btn');
  await page.evaluate((t) => window.__sv.inject(t), 'cricket score batao');
  await page.waitForTimeout(400);
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem('sv_teacher_log') || '[]'));
  expect(log.length).toBeGreaterThan(0);
  expect(log[0].text).toContain('cricket');
});

test('text box path matches a topic', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForSelector('#mic-btn');
  await page.evaluate(() => { document.getElementById('text-fallback').open = true; });
  await page.fill('#text-input', 'magnet kaise kaam karta hai pole kya hai');
  await page.click('#text-submit');
  await page.waitForSelector('#topic-card .topic-title-hi', { timeout: 8000 });
  const title = await page.textContent('#topic-card .topic-title-hi');
  expect(title).toContain('\u091a\u0941\u0902\u092c\u0915'); // chumbak
});

test('no critical console errors', async ({ page }) => {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE);
  await page.waitForSelector('#mic-btn');
  await page.evaluate((t) => window.__sv.inject(t), 'photosynthesis samajh nahi aata');
  await page.waitForTimeout(1500);
  const critical = errors.filter(e => !e.includes('SpeechRecognition') && !e.includes('favicon') && !e.includes('net::'));
  expect(critical).toHaveLength(0);
});

test('360x740 has no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(BASE);
  await page.waitForSelector('#topic-grid', { state: 'attached' });
  const ok = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  expect(ok).toBe(true);
});

test('1280x800 has no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE);
  await page.waitForSelector('#topic-grid', { state: 'attached' });
  const ok = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  expect(ok).toBe(true);
});
