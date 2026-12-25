/**
 * Takes the pictures of the games for the guide pages (`guides/images`), one per game and
 * language, from a running dev server:
 *
 *   vp dev --port 4391 --strictPort
 *   node scripts/guide-pictures.cjs http://127.0.0.1:4391 [-l de,en] [game …]
 *
 * Without a game or a language it takes them all, in about two minutes. Needs Chrome and a global
 * Playwright (`npm i -g playwright`, or `PLAYWRIGHT` with the path of one). Playwright sets
 * `navigator.webdriver`, so none of this counts in the usage statistics.
 *
 * Look at the pictures afterwards: a dialog, a loader or an unlucky moment is easy to miss.
 */
const { join, resolve } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright');

const folder = resolve(__dirname, '../guides/images');
const [server, ...rest] = process.argv.slice(2);
if (!server?.startsWith('http')) throw new Error('First argument: the address of the dev server');

let locales = ['de', 'en', 'fr', 'es'];
if (rest[0] === '-l') locales = rest.splice(0, 2)[1].split(',');

/** Taps the start button, and the button of a dialog that explains the game. */
const start =
  (taps = 1, wait = 4000) =>
  async (page) => {
    for (let tap = 0; tap < taps; tap++) {
      await page.locator('button.primary:visible').last().click({ timeout: 15_000 });
      await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(wait);
  };

/** Each picture: the page, and what to do there before the picture is taken. */
const PICTURES = {
  home: { path: '/', play: (page) => page.waitForTimeout(3000) },
  race: { path: '/adventure/unicorn-race-7', play: start(2, 8000) },
  walls: {
    path: '/adventure/number-wall',
    play: async (page) => {
      await page.locator('ui-level-row button:visible, .levels button:visible').nth(4).click();
      await page.waitForTimeout(500);
      await start()(page);
    },
  },
  castle: { path: '/adventure/practice-30-13', play: start() },
  gondola: { path: '/adventure/gondola-1', play: start() },
  bakery: { path: '/adventure/bakery-1', play: start() },
  crocodile: { path: '/adventure/crocodile-1', play: start(2) },
  clock: { path: '/adventure/clock-1', play: start() },
  ferry: { path: '/adventure/ferry-1', play: start() },
  garden: { path: '/adventure/garden-3', play: start() },
  fireworks: {
    path: '/adventure/fireworks-3',
    play: async (page) => {
      await start(1, 2500)(page);
      // The sparks are only up for a moment: peek again and catch them.
      await page.locator('button.peek:visible').click({ timeout: 15_000 });
      await page.waitForTimeout(1300);
    },
  },
  market: { path: '/adventure/market-1', play: start(), locales: ['de', 'fr', 'es'] },
  pasture: { path: '/adventure/pasture-5', play: start() },
  dive: { path: '/adventure/dive-1', play: start() },
  book: { path: '/book', play: (page) => page.waitForTimeout(1500), locales: ['de'] },
};

const names = rest.length ? rest : Object.keys(PICTURES);
const size = { width: 1200, height: 750 };

async function takeAll() {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
  });

  // One guest for all pictures, so no page starts at the start screen.
  const first = await browser.newContext({ viewport: size });
  const setUp = await first.newPage();
  await setUp.goto(`${server}/start?next=/games`);
  await setUp.locator('button.try').first().click({ timeout: 30_000 });
  await setUp.locator('button.creature').first().click();
  await setUp.waitForURL('**/games');
  const session = await setUp.evaluate(() => ({ ...sessionStorage }));
  const storageState = await first.storageState();
  await first.close();

  const jobs = names.flatMap((name) =>
    (PICTURES[name].locales ?? ['de', 'en', 'fr', 'es'])
      .filter((locale) => locales.includes(locale))
      .map((locale) => ({ name, locale, ...PICTURES[name] })),
  );
  let failed = 0;
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const context = await browser.newContext({ viewport: size, storageState });
      await context.addInitScript(
        ([locale, saved]) => {
          localStorage.setItem('feenland.locale', locale);
          for (const [key, value] of Object.entries(saved)) sessionStorage.setItem(key, value);
        },
        [job.locale, session],
      );
      const page = await context.newPage();
      try {
        await page.goto(server + job.path);
        await job.play(page);
        const path = join(folder, `${job.name}-${job.locale}.jpg`);
        await page.screenshot({ path, type: 'jpeg', quality: 78 });
      } catch (error) {
        failed++;
        console.error(job.name, job.locale, String(error).split('\n')[0]);
      }
      await context.close();
    }
  };
  await Promise.all([work(), work(), work(), work(), work()]);
  await browser.close();
  if (failed) process.exitCode = 1;
}

takeAll().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
