/*
 * Draws `public/images/wild-kinds.webp`, the picture sheet of The Little Wilderness, from the
 * game's own 3D models (`src/app/pages/wild/wild-models.ts`). Run it again after a model
 * or the order of `KINDS` (`wild-kinds.ts`) changes.
 *
 * Playwright is not a dependency of this repository. With a dev server running (`npm run dev`):
 *
 *   PLAYWRIGHT=/path/to/node_modules/playwright-core URL=http://localhost:5173 \
 *     node scripts/wild-kinds.cjs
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
    const module = await import('/src/app/pages/wild/wild-sheet-render.ts');
    return module.renderKindSheet();
  });
  const target = resolve(__dirname, '../public/images/wild-kinds.webp');
  const bytes = Buffer.from(sheet.slice(sheet.indexOf(',') + 1), 'base64');
  writeFileSync(target, bytes);
  console.log(`${target}: ${(bytes.length / 1024).toFixed(0)} kB`);
  await browser.close();
})();
