/**
 * Renders games' music to WAV files and measures them, so a score can be heard and judged without
 * playing the game:
 *
 *   node scripts/music/render.cjs <output folder> [-l 0,1,2] [game …]
 *
 * A game is the name in front of `-music.ts` (`bakery`, `pond`, `tug`); without one it renders
 * all of them. `-l` picks the intensities (default 1). Needs ffmpeg, Chrome and a global
 * Playwright (`npm i -g playwright`, or `PLAYWRIGHT` with the path of one).
 *
 * What to aim for at intensity 1 is in `docs/architecture/audio.md`.
 */
const { execFile } = require('node:child_process');
const {
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  rmSync,
} = require('node:fs');
const { join, resolve } = require('node:path');
const { promisify } = require('node:util');
const esbuild = require('esbuild');
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright');

const run = promisify(execFile);
const root = resolve(__dirname, '../..');
const pages = join(root, 'src/app/pages');

const args = process.argv.slice(2);
const at = args.indexOf('-l');
const levels = at < 0 ? [1] : args.splice(at, 2)[1].split(',').map(Number);
const [folder, ...named] = args;
if (!folder) throw new Error('Name a folder for the WAV files.');
const out = resolve(folder);

const scores = new Map();
for (const page of readdirSync(pages))
  for (const file of readdirSync(join(pages, page)))
    if (file.endsWith('-music.ts'))
      scores.set(file.slice(0, -'-music.ts'.length), join(pages, page, file));
const games = named.length ? named : [...scores.keys()];
for (const game of games)
  if (!scores.has(game))
    throw new Error(`No score called ${game}. There are: ${[...scores.keys()].join(', ')}`);

/** Loudness, and how much of the sound lies between 2 and 4 kHz and above 4 kHz. */
async function measure(file) {
  const listen = async (filters) =>
    (await run('ffmpeg', ['-hide_banner', '-i', file, '-af', filters, '-f', 'null', '-'])).stderr;
  const mean = (text) => Number(/mean_volume: (-?[\d.]+)/.exec(text)[1]);
  const steep = (kind, hertz) => Array(3).fill(`${kind}=f=${hertz}`).join(',');
  const [loudness, all, presence, squeak] = await Promise.all([
    listen('ebur128'),
    listen('volumedetect'),
    listen(`${steep('highpass', 2000)},${steep('lowpass', 4000)},volumedetect`),
    listen(`${steep('highpass', 4000)},volumedetect`),
  ]);
  const last = (pattern) => Number([...loudness.matchAll(pattern)].at(-1)[1]);
  return {
    'loudness (LUFS)': last(/I:\s+(-?[\d.]+) LUFS/g),
    'range (LU)': last(/LRA:\s+([\d.]+) LU/g),
    '2-4 kHz (dB)': Math.round(mean(presence) - mean(all)),
    'over 4 kHz (dB)': Math.round(mean(squeak) - mean(all)),
  };
}

async function main() {
  mkdirSync(out, { recursive: true });
  const { outputFiles } = await esbuild.build({
    stdin: {
      contents: [
        `import { renderScore } from './scripts/music/page';`,
        ...games.map((game, i) => `import * as m${i} from ${JSON.stringify(scores.get(game))};`),
        `const scores = { ${games.map((game, i) => `${JSON.stringify(game)}: Object.values(m${i})[0]`).join(', ')} };`,
        `globalThis.render = (game, level) => renderScore(scores[game], level);`,
      ].join('\n'),
      resolveDir: root,
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'iife',
  });

  const browser = await chromium.launch({ channel: 'chrome' });
  const jobs = games.flatMap((game) => levels.map((level) => ({ game, level })));
  const rows = {};
  const work = async () => {
    const page = await browser.newPage();
    let samples;
    // Nothing leaves the computer: the page and the recordings come from this folder.
    await page.route('**/*', (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/save') {
        samples = route.request().postDataBuffer();
        return route.fulfill({ body: 'ok' });
      }
      const sound = join(root, 'public', pathname);
      if (pathname.startsWith('/sounds/') && existsSync(sound))
        return route.fulfill({ body: readFileSync(sound), contentType: 'audio/mpeg' });
      return route.fulfill({ body: '<!doctype html>', contentType: 'text/html' });
    });
    await page.goto('https://render.test/');
    await page.addScriptTag({ content: outputFiles[0].text });
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      await page.evaluate(({ game, level }) => globalThis.render(game, level), job);
      const name = `${job.game}-${job.level}`;
      const raw = join(out, `${name}.raw`);
      const wav = join(out, `${name}.wav`);
      writeFileSync(raw, samples);
      await run('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-f',
        'f32le',
        '-ar',
        '44100',
        '-ac',
        '2',
        '-i',
        raw,
        wav,
      ]);
      rmSync(raw);
      rows[name] = await measure(wav);
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, work));
  } finally {
    await browser.close();
  }
  console.table(Object.fromEntries(Object.entries(rows).sort(([a], [b]) => a.localeCompare(b))));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
