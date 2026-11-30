// scripts/check-quality.mjs — automated quality-bar checks for every screen state.
// For 360x740, 412x915, 1280x800 × {landing, answer, quiz-correct, did-you-mean, not-found, teacher}:
//   - no horizontal scroll
//   - no critical console errors
//   - no emoji (\p{Extended_Pictographic}) in document.body.innerText
// Usage: node scripts/check-quality.mjs  (server on 8099)
import { chromium } from 'playwright-core';

const BASE = 'http://localhost:8099/?mute=1';
const SIZES = [ { w: 360, h: 740 }, { w: 412, h: 915 }, { w: 1280, h: 800 } ];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function drive(page, name) {
  if (name === 'landing') return;
  if (name === 'answer') {
    await page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
    await page.waitForSelector('.answer-card');
    await sleep(1500);
  } else if (name === 'quiz-correct') {
    await page.evaluate((t) => window.__sv.inject(t), 'mujhe prakash sanshleshan samajh nahi aaya');
    await page.waitForSelector('.answer-card');
    await page.waitForFunction(() => window.__sv.ttsLog.length >= 4, null, { timeout: 30000 });
    await page.evaluate((t) => window.__sv.inject(t), 'sawal puchho');
    await page.waitForSelector('.quiz-card .quiz-mic-pulse');
    await sleep(1700);
    await page.evaluate((t) => window.__sv.simulateTranscript(t), 'oxygen');
    await page.waitForFunction(
      () => document.querySelector('.quiz-result.correct')?.textContent.includes('\u0936\u093e\u092c'),
      null, { timeout: 30000 },
    );
    await sleep(2500); // let the praise TTS timer finish so state settles
  } else if (name === 'did-you-mean') {
    await page.evaluate((t) => window.__sv.inject(t), 'barish aur photosynthesis');
    await page.waitForSelector('.dy-card');
    await sleep(300);
  } else if (name === 'not-found') {
    await page.evaluate((t) => window.__sv.inject(t), 'cricket score batao');
    await page.waitForSelector('.nf-card');
    await sleep(300);
  } else if (name === 'teacher') {
    await page.evaluate(() => {
      localStorage.setItem('sv_teacher_log', JSON.stringify([
        { text: 'barish aur photosynthesis', topicId: 'photosynthesis', timestamp: new Date().toISOString() },
        { text: 'cricket score batao', topicId: null, timestamp: new Date().toISOString() },
      ]));
    });
    await page.goto('http://localhost:8099/?mute=1&teacher', { waitUntil: 'networkidle' });
    await page.waitForSelector('#teacher-page:not(.hidden)');
    await sleep(200);
  }
}

async function main() {
  const browser = await chromium.launch();
  let failures = 0;
  for (const s of SIZES) {
    for (const name of ['landing', 'answer', 'quiz-correct', 'did-you-mean', 'not-found', 'teacher']) {
      const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h } });
      const page = await ctx.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'networkidle' });
      await page.waitForSelector('#big-mic');
      if (name === 'teacher') await drive(page, name); // re-seeds via goto
      else await drive(page, name);
      const checks = await page.evaluate(() => {
        const emoji = (document.body.innerText.match(/\p{Extended_Pictographic}/gu) || []).length;
        const noHScroll = document.documentElement.scrollWidth <= window.innerWidth + 1;
        return { emoji, noHScroll };
      });
      const critical = errors.filter((e) => !e.includes('SpeechRecognition') && !e.includes('favicon') && !e.includes('net::'));
      const ok = checks.emoji === 0 && checks.noHScroll && critical.length === 0;
      if (!ok) failures++;
      console.log(
        `${ok ? 'PASS' : 'FAIL'} ${s.w}x${s.h} ${name}` +
        (checks.emoji ? ` [emoji=${checks.emoji}]` : '') +
        (!checks.noHScroll ? ' [H-SCROLL]' : '') +
        (critical.length ? ` [console: ${critical.join(' | ').slice(0, 120)}]` : ''),
      );
      await ctx.close();
    }
  }
  await browser.close();
  if (failures) { console.error(failures + ' check(s) failed'); process.exit(1); }
  console.log('all quality checks passed');
}

main().catch((e) => { console.error(e); process.exit(1); });
