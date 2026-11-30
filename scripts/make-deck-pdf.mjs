// scripts/make-deck-pdf.mjs — export deck/index.html to a 1280x720 multi-page PDF.
// Outputs: deck/Shiksha-Voice-deck.pdf and HANDOFF/Shiksha-Voice-deck.pdf
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

async function main() {
  const browser = await chromium.launch();
  const page = await (await browser.newContext()).newPage();
  await page.goto('file:///' + join(ROOT, 'deck', 'index.html').replace(/\\/g, '/'), { waitUntil: 'networkidle' });
  // wait for the Devanagari font to settle so glyphs are correct in the PDF
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 500));

  const out = await page.pdf({
    width: '1280px',
    height: '720px',
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
    pageRanges: '1-7',
  });

  const targets = [
    join(ROOT, 'deck', 'Shiksha-Voice-deck.pdf'),
    join(ROOT, 'HANDOFF', 'Shiksha-Voice-deck.pdf'),
  ];
  for (const t of targets) {
    mkdirSync(dirname(t), { recursive: true });
    writeFileSync(t, out);
    console.log('wrote', t, (out.length / 1024).toFixed(0) + ' KB');
  }
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
