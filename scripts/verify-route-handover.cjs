const { chromium } = require('playwright');
const assert = require('node:assert/strict');

// Layout shift when a child taps from the hub into a game (#401). Run it against a production
// build served with an SPA fallback (`@defer` is eager under `vp dev`), with Playwright
// available as for the other verify scripts:
//   ROUTE_BASE_URL=http://127.0.0.1:4300 node scripts/verify-route-handover.cjs
// It holds the game's chunks back so the route loader shows, throttles the CPU 4×, and sums
// the `layout-shift` entries of the navigation, loader and hand-over. The click is synthetic,
// so no shift is excused as following input.
const baseUrl = process.env.ROUTE_BASE_URL || 'http://127.0.0.1:4300';
const hold = 3000;
const games = [
  '/adventure/defend-fairy-castle',
  '/adventure/crocodile-1',
  '/adventure/unicorn-race-1',
  '/adventure/treasure-lock-1',
  '/adventure/potion-1',
  '/adventure/bakery-1',
  '/adventure/star-catcher-1',
  '/adventure/number-wall',
];
const sizes = [
  [390, 844],
  [820, 1180],
  [1180, 820],
];
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [width, height] of sizes) {
      for (const url of games) {
        const context = await browser.newContext({
          viewport: { width, height },
          serviceWorkers: 'block',
        });
        await context.addInitScript(() => {
          window.shifts = [];
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) window.shifts.push(entry.value);
          }).observe({ type: 'layout-shift', buffered: true });
        });
        const page = await context.newPage();
        let holding = false;
        await page.route('**/*.js', async (route) => {
          if (holding && !/loader-world|three/.test(route.request().url())) {
            await new Promise((resolve) => setTimeout(resolve, hold));
          }
          await route.continue().catch(() => {});
        });
        await page.goto(`${baseUrl}/games`);
        await page.waitForTimeout(2000);
        await page.evaluate(() => (window.shifts = []));
        holding = true;
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await page.evaluate((url) => {
          const link = document.querySelector(`a[href="${url}"]`);
          if (link) return link.click();
          history.pushState({}, '', url);
          dispatchEvent(new PopStateEvent('popstate'));
        }, url);
        await page.waitForTimeout(hold + 3000);
        const cls = (await page.evaluate(() => window.shifts)).reduce((sum, v) => sum + v, 0);
        console.log(`${width}×${height} ${url}: CLS ${cls.toFixed(4)}`);
        assert.ok(cls < 0.01, `${width}×${height} ${url}: CLS ${cls.toFixed(4)} ≥ 0.01`);
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
