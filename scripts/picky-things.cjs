/*
 * Draws `public/images/picky-things.webp`, the picture sheet of The Picky Monsters, from the
 * game's own 3D models (`src/app/pages/picky/picky-models.ts`). Run it again after a model
 * or the order of `TOYS` (`src/app/shared/toys/toy-list.ts`) changes.
 *
 * Playwright is not a dependency of this repository. With a dev server running (`npm run dev`):
 *
 *   PLAYWRIGHT=/path/to/node_modules/playwright-core URL=http://localhost:5173 \
 *     node scripts/picky-things.cjs
 */
const { writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');

void (async () => {
  const url = process.env.URL || 'http://localhost:5173';
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage();
  await page.goto(url);
  const sheet = await page.evaluate(async () => {
    const module = await import('/src/app/pages/picky/picky-sheet-render.ts');
    return module.renderThingSheet();
  });
  const target = resolve(__dirname, '../public/images/picky-things.webp');
  const bytes = Buffer.from(sheet.slice(sheet.indexOf(',') + 1), 'base64');
  writeFileSync(target, bytes);
  console.log(`${target}: ${(bytes.length / 1024).toFixed(0)} kB`);
  await browser.close();
})();
