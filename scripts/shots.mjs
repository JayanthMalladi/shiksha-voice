// scripts/shots.mjs — capture eval + deck screenshots for the v2 UI.
// Usage: node scripts/shots.mjs   (server must be running on 8099)
import { chromium } from 'playwright-core';
import { existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const EVAL = join(ROOT, 'eval-shots');
const DECK = join(ROOT, 'deck', 'shots');

async function makePage(browser, w, h, url) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'networkidle' });
  return { page, ctx, errors };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await chromium.launch();
  const sizes = [
    { name: '360x740', w: 360, h: 740 },
    { name: '412x915', w: 412, h: 915 },
    { name: '1280x800', w: 1280, h: 800 },
  ];
  const shots = {};
  for (const s of sizes) {
    shots[s.name] = {};
    const base = `http://localhost:8099/?mute=1`;
    const { page, ctx } = await makePage(browser, s.w, s.h, base);
    await page.waitForSelector('#big-mic');

    // landing
    await page.screenshot({ path: join(EVAL, `${s.name}-landing.png`) });
    shots[s.name].landing = true;

    // answer (mid-speak of photosynthesis)
    await page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
    await page.waitForSelector('.answer-card');
    await sleep(1800); // 3rd sentence live
    await page.evaluate(() => { const m = document.getElementById('main'); if (m) m.scrollTop = m.scrollHeight; });
    await page.screenshot({ path: join(EVAL, `${s.name}-answer.png`) });
    shots[s.name].answer = true;
    await ctx.close();

    // quiz-correct (fresh page)
    {
      const p2 = await makePage(browser, s.w, s.h, base);
      await p2.page.waitForSelector('#big-mic');
      await p2.page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
      await p2.page.waitForSelector('.answer-card');
      await p2.page.waitForFunction(() => window.__sv.ttsLog.length >= 4, null, { timeout: 30000 });
      await p2.page.evaluate((t) => window.__sv.inject(t), 'sawal puchho');
      await p2.page.waitForSelector('.quiz-card');
      await p2.page.waitForSelector('.quiz-card .quiz-mic-pulse');
      await sleep(1700);
      await p2.page.evaluate((t) => window.__sv.simulateTranscript(t), 'oxygen');
      await p2.page.waitForFunction(
        () => document.querySelector('.quiz-result.correct')?.textContent.includes('\u0936\u093e\u092c'),
        null, { timeout: 30000 },
      );
      await sleep(300);
      await p2.page.evaluate(() => { const m = document.getElementById('main'); if (m) m.scrollTop = m.scrollHeight; });
      await p2.page.screenshot({ path: join(EVAL, `${s.name}-quiz-correct.png`) });
      shots[s.name].quizCorrect = true;
      await p2.ctx.close();
    }

    // did-you-mean (fresh page)
    {
      const p3 = await makePage(browser, s.w, s.h, base);
      await p3.page.waitForSelector('#big-mic');
      await p3.page.evaluate((t) => window.__sv.inject(t), 'barish aur photosynthesis');
      await p3.page.waitForSelector('.dy-card');
      await sleep(300);
      await p3.page.evaluate(() => { const m = document.getElementById('main'); if (m) m.scrollTop = m.scrollHeight; });
      await p3.page.screenshot({ path: join(EVAL, `${s.name}-didyoumean.png`) });
      shots[s.name].didYouMean = true;
      await p3.ctx.close();
    }

    // not-found (fresh page)
    {
      const p4 = await makePage(browser, s.w, s.h, base);
      await p4.page.waitForSelector('#big-mic');
      await p4.page.evaluate((t) => window.__sv.inject(t), 'cricket score batao');
      await p4.page.waitForSelector('.nf-card');
      await sleep(300);
      await p4.page.evaluate(() => { const m = document.getElementById('main'); if (m) m.scrollTop = m.scrollHeight; });
      await p4.page.screenshot({ path: join(EVAL, `${s.name}-notfound.png`) });
      shots[s.name].notFound = true;
      await p4.ctx.close();
    }

    // teacher (fresh page, seed localStorage)
    {
      const p5 = await makePage(browser, s.w, s.h, base);
      await p5.page.addInitScript(() => { /* noop, re-goto with seed */ });
      await p5.ctx.close();
      // re-do with seeding
      const ctx2 = await browser.newContext({ viewport: { width: s.w, height: s.h } });
      const page2 = await ctx2.newPage();
      await page2.goto(base, { waitUntil: 'domcontentloaded' });
      await page2.evaluate(() => {
        localStorage.setItem('sv_teacher_log', JSON.stringify([
          { text: 'barish aur photosynthesis', topicId: 'photosynthesis', timestamp: new Date().toISOString() },
          { text: 'mujhe prakash sanshleshan', topicId: 'photosynthesis', timestamp: new Date().toISOString() },
          { text: 'barish aur photosynthesis', topicId: 'photosynthesis', timestamp: new Date().toISOString() },
          { text: 'magnet aur electricity', topicId: 'magnet', timestamp: new Date().toISOString() },
          { text: 'cricket score batao', topicId: null, timestamp: new Date().toISOString() },
        ]));
      });
      await page2.goto('http://localhost:8099/?mute=1&teacher', { waitUntil: 'networkidle' });
      await page2.waitForSelector('#teacher-page:not(.hidden)');
      await sleep(200);
      await page2.screenshot({ path: join(EVAL, `${s.name}-teacher.png`) });
      shots[s.name].teacher = true;
      await ctx2.close();
    }
    console.log('captured', s.name, Object.keys(shots[s.name]).join(','));
  }

  // Deck shots (mobile 360x740) — 1-ask, 2-explain, 3-example, 4-quiz
  const { page, ctx } = await makePage(browser, 360, 740, 'http://localhost:8099/?mute=1');
  await page.waitForSelector('#big-mic');
  await page.screenshot({ path: join(DECK, '1-ask.png') });

  // 2-explain: photosynthesis mid-sentence
  await page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
  await page.waitForSelector('.answer-card');
  await sleep(1500);
  await page.evaluate(() => { const m = document.getElementById('main'); if (m) m.scrollTop = m.scrollHeight; });
  await page.screenshot({ path: join(DECK, '2-explain.png') });
  await ctx.close();

  // 3-example
  const e2 = await makePage(browser, 360, 740, 'http://localhost:8099/?mute=1');
  await e2.page.waitForSelector('#big-mic');
  await e2.page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
  await e2.page.waitForSelector('.answer-card');
  await e2.page.waitForFunction(() => window.__sv.ttsLog.length >= 4, null, { timeout: 30000 });
  await e2.page.evaluate((t) => window.__sv.inject(t), 'example do');
  await e2.page.waitForSelector('.note-card');
  await sleep(900);
  await e2.page.evaluate(() => { const m = document.getElementById('main'); if (m) m.scrollTop = m.scrollHeight; });
  await e2.page.screenshot({ path: join(DECK, '3-example.png') });
  await e2.ctx.close();

  // 4-quiz (correct)
  const q = await makePage(browser, 360, 740, 'http://localhost:8099/?mute=1');
  await q.page.waitForSelector('#big-mic');
  await q.page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
  await q.page.waitForSelector('.answer-card');
  await q.page.waitForFunction(() => window.__sv.ttsLog.length >= 4, null, { timeout: 30000 });
  await q.page.evaluate((t) => window.__sv.inject(t), 'sawal puchho');
  await q.page.waitForSelector('.quiz-card .quiz-mic-pulse');
  await sleep(1700);
  await q.page.evaluate((t) => window.__sv.simulateTranscript(t), 'oxygen');
  await q.page.waitForFunction(
    () => document.querySelector('.quiz-result.correct')?.textContent.includes('\u0936\u093e\u092c'),
    null, { timeout: 30000 },
  );
  await sleep(300);
  await q.page.evaluate(() => { const m = document.getElementById('main'); if (m) m.scrollTop = m.scrollHeight; });
  await q.page.screenshot({ path: join(DECK, '4-quiz.png') });
  await q.ctx.close();

  await browser.close();
  console.log('done');
}

main().catch((e) => { console.error(e); process.exit(1); });
