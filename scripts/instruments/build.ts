/// <reference types="node" />
/**
 * Packs the recordings in `catalogue.ts` for the app:
 *
 *   vpx scripts/instruments/build.ts <folder for the downloads> [instrument …]
 *
 * One file per instrument in `public/sounds/`, and `src/app/core/audio/recordings.ts` with where
 * each note starts in it. Each recording is trimmed to its attack, levelled against the others and
 * measured, because a recorded A is rarely exactly 440 Hz: the player corrects the rest. Needs
 * ffmpeg. Naming instruments rebuilds only those.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { CATALOGUE, DRUMS, type InstrumentSpec, type Library } from './catalogue.ts';

const run = promisify(execFile);
const RATE = 44100;
/** A click at the start of every file: MP3 decoders add a few ms, and the player measures it. */
const MARK_AT = 0.05;
const FIRST_AT = 0.25;
const GAP = 0.06;
const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const [, , cacheArg, ...only] = process.argv;
if (!cacheArg) throw new Error('Name a folder for the downloads.');
const cache = resolve(cacheArg);
const outDir = resolve('public/sounds');
const index = resolve('src/app/core/audio/recordings.ts');
mkdirSync(cache, { recursive: true });
mkdirSync(outDir, { recursive: true });

const repoOf = (library: Library) =>
  library === 'VSCO' ? 'sgossner/VSCO-2-CE' : library === 'VCSL' ? 'sgossner/VCSL' : library;

async function get(url: string, file: string) {
  if (existsSync(file)) return;
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url);
    if (response.ok) return writeFileSync(file, Buffer.from(await response.arrayBuffer()));
    if (attempt === 4) throw new Error(`${response.status} for ${url}`);
    await new Promise((done) => setTimeout(done, attempt * 1000));
  }
}

const trees = new Map<Library, Promise<string[]>>();
function filesOf(library: Library): Promise<string[]> {
  let tree = trees.get(library);
  if (!tree) {
    tree = (async () => {
      const file = join(cache, `${library.replace('/', '-')}.json`);
      await get(`https://api.github.com/repos/${repoOf(library)}/git/trees/HEAD?recursive=1`, file);
      const { tree: entries } = JSON.parse(readFileSync(file, 'utf8')) as {
        tree: { path: string }[];
      };
      return entries.map((entry) => entry.path).filter((path) => /\.(?:wav|flac)$/i.test(path));
    })();
    trees.set(library, tree);
  }
  return tree;
}

function midi(name: string) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(-?\d)$/.exec(name)!;
  const step = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return LETTERS[letter] + step + (Number(octave) + 1) * 12;
}

async function decode(file: string, tone?: string): Promise<Float32Array> {
  const filter = ['highpass=f=28', ...(tone ? [tone] : [])].join(',');
  const { stdout } = await run(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-af', filter, '-ac', '1', '-ar', `${RATE}`, '-f', 'f32le', '-'],
    { encoding: 'buffer', maxBuffer: 1 << 28 },
  );
  const copy = new Uint8Array(stdout);
  return new Float32Array(copy.buffer, 0, Math.floor(copy.length / 4));
}

/** How strongly the sound contains `hz`, over a soft-edged window. */
function strength(data: Float32Array, from: number, size: number, hz: number) {
  const step = (2 * Math.PI * hz) / RATE;
  // A rotating pointer instead of a sine per sample; exact enough over half a second.
  const [cos, sin] = [Math.cos(step), Math.sin(step)];
  let [x, y] = [1, 0];
  let re = 0;
  let im = 0;
  for (let i = 0; i < size; i++) {
    const value = data[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
    re += value * x;
    im += value * y;
    [x, y] = [x * cos - y * sin, x * sin + y * cos];
  }
  return Math.hypot(re, im) / size;
}

/**
 * The sounding pitch near `expected`: the place where the note's first partials are strongest.
 */
function measure(data: Float32Array, expected: number) {
  const hz = 440 * 2 ** ((expected - 69) / 12);
  const from = Math.floor(Math.min(0.08, data.length / RATE / 8) * RATE);
  const size = Math.min(Math.floor(0.6 * RATE), data.length - from);
  const at = (cents: number) => {
    let sum = 0;
    for (let n = 1; n <= 4; n++) {
      const f = hz * n * 2 ** (cents / 1200);
      if (f < 5000) sum += strength(data, from, size, f);
    }
    return sum;
  };
  let best = { cents: 0, sum: -1 };
  for (const [step, reach] of [
    [10, 150],
    [2, 10],
  ]) {
    const middle = best.cents;
    for (let cents = middle - reach; cents <= middle + reach; cents += step) {
      const sum = at(cents);
      if (sum > best.sum) best = { cents, sum };
    }
  }
  const exact = hz * 2 ** (best.cents / 1200);
  const own = strength(data, from, size, exact);
  return {
    cents: best.cents,
    // Far above 1 means that the note really sounds an octave lower, or higher.
    below: strength(data, from, size, exact / 2) / own,
    above: strength(data, from, size, exact * 2) / own,
  };
}

/** The strongest single tone from an octave below `label` to two above it, for bars and bells. */
function strongest(data: Float32Array, label: number) {
  const from = Math.floor(0.03 * RATE);
  const size = Math.min(Math.floor(0.5 * RATE), data.length - from);
  let best = { midi: label, value: -1 };
  for (const [step, low, high] of [
    [0.08, label - 13, label + 26],
    [0.01, -0.1, 0.1],
  ]) {
    const middle = step === 0.01 ? best.midi : 0;
    for (let note = middle + low; note <= middle + high; note += step) {
      const value = strength(data, from, size, 440 * 2 ** ((note - 69) / 12));
      if (value > best.value) best = { midi: note, value };
    }
  }
  return best.midi;
}

function onset(data: Float32Array, kind: InstrumentSpec['kind']) {
  let peak = 0;
  for (const value of data) peak = Math.max(peak, Math.abs(value));
  const limit = peak * (kind === 'hold' ? 0.12 : 0.04);
  const first = data.findIndex((value) => Math.abs(value) > limit);
  return Math.max(0, first - Math.floor(0.004 * RATE));
}

/** Loudness of the part of a note one hears as "the note". */
function loudness(data: Float32Array, kind: InstrumentSpec['kind']) {
  const size = Math.min(data.length, Math.floor((kind === 'drum' ? 0.12 : 0.6) * RATE));
  let sum = 0;
  for (let i = 0; i < size; i++) sum += data[i] ** 2;
  return Math.sqrt(sum / size);
}

interface Take {
  readonly name: string;
  readonly midi: number;
  readonly data: Float32Array;
}

async function takes(name: string, spec: InstrumentSpec): Promise<Take[]> {
  const chosen: { path: string; from: Library; midi: number }[] = [];
  for (const source of spec.sources) {
    for (const path of await filesOf(source.from)) {
      const slash = path.lastIndexOf('/');
      if (path.slice(0, Math.max(0, slash)) !== source.dir) continue;
      const match = source.files.exec(path.slice(slash + 1).replace(/\.\w+$/, ''));
      if (!match) continue;
      const pitch = spec.kind === 'drum' ? 0 : midi(match[1]) + (source.shift ?? 0);
      if (source.range && (pitch < source.range[0] || pitch > source.range[1])) continue;
      chosen.push({ path, from: source.from, midi: pitch });
    }
  }
  if (!chosen.length) throw new Error(`${name}: no recordings match.`);
  chosen.sort((a, b) => a.midi - b.midi || a.path.localeCompare(b.path));
  const kept =
    spec.kind === 'drum'
      ? chosen.slice(0, 4)
      : chosen.filter(
          (() => {
            let last = -99;
            return (take: { midi: number }) => {
              if (take.midi - last < (spec.every ?? 1)) return false;
              last = take.midi;
              return true;
            };
          })(),
        );
  return Promise.all(
    kept.map(async (take) => {
      const file = join(
        cache,
        createHash('sha1')
          .update(take.from + take.path)
          .digest('hex'),
      );
      const path = take.path.split('/').map(encodeURIComponent).join('/');
      await get(`https://raw.githubusercontent.com/${repoOf(take.from)}/HEAD/${path}`, file);
      const raw = await decode(file, spec.tone);
      const start = onset(raw, spec.kind);
      const data = raw.slice(start, start + Math.floor(spec.seconds * RATE));
      const label = take.path.slice(take.path.lastIndexOf('/') + 1);
      if (spec.kind === 'drum') return { name: label, midi: 0, data };
      if (spec.free) {
        const exact = strongest(data, take.midi);
        console.log(`  ${name} ${label} (${take.midi}): sounds ${exact.toFixed(2)}`);
        return { name: label, midi: exact, data };
      }
      const { cents, below, above } = measure(data, take.midi);
      const exact = take.midi + cents / 100;
      if (Math.abs(cents) > 40)
        console.log(
          `  ${name} ${label} (${take.midi}): ${cents} cents, octave below ${below.toFixed(2)}, above ${above.toFixed(2)}`,
        );
      return { name: label, midi: exact, data };
    }),
  );
}

interface Recording {
  /** The file, named after its content: a new recording never meets an old list of notes. */
  readonly file: string;
  readonly rings?: boolean;
  readonly short?: string;
  readonly kind: InstrumentSpec['kind'];
  readonly release: number;
  readonly notes: [number, number, number][];
}

async function pack(name: string, spec: InstrumentSpec): Promise<Recording> {
  const all = await takes(name, spec);
  const target = 0.12 * (spec.level ?? 1);
  let at = FIRST_AT;
  const notes: [number, number, number][] = [];
  const placed = all.map((take) => {
    const { data } = take;
    let peak = 0;
    for (const value of data) peak = Math.max(peak, Math.abs(value));
    const gain = Math.min(target / (loudness(data, spec.kind) + 1e-9), 0.85 / peak);
    const fadeIn = Math.floor(0.002 * RATE);
    const fadeOut = Math.min(data.length, Math.floor((spec.kind === 'drum' ? 0.06 : 0.3) * RATE));
    for (let i = 0; i < data.length; i++) {
      const edge = Math.min(1, i / fadeIn, (data.length - 1 - i) / fadeOut);
      data[i] *= gain * edge;
    }
    const start = Math.round(at * RATE);
    const seconds = data.length / RATE;
    notes.push([round(take.midi, 2), round(start / RATE, 4), round(seconds, 2)]);
    at += seconds + GAP;
    return { start, data };
  });
  const total = new Float32Array(Math.ceil(at * RATE));
  const mark = Math.round(MARK_AT * RATE);
  for (let i = 0; i < 44; i++) total[mark + i] = 0.8 * Math.sin((Math.PI * 2 * i) / 44);
  for (const { start, data } of placed) total.set(data, start);
  const raw = join(cache, `${name}.f32`);
  writeFileSync(raw, Buffer.from(total.buffer));
  const packed = join(cache, `${name}.mp3`);
  // prettier-ignore
  await run('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', `${RATE}`, '-ac', '1', '-i', raw,
    '-c:a', 'libmp3lame', '-q:a', '5', '-map_metadata', '-1', '-fflags', '+bitexact', packed]);
  const bytes = readFileSync(packed);
  const file = `${name}-${createHash('sha256').update(bytes).digest('hex').slice(0, 6)}.mp3`;
  for (const old of readdirSync(outDir)) {
    if (old.startsWith(`${name}-`)) rmSync(join(outDir, old));
  }
  writeFileSync(join(outDir, file), bytes);
  console.log(`${name}: ${notes.length} notes, ${Math.round(bytes.length / 1000)} kB`);
  const { kind, release, rings, short } = spec;
  return { file, kind, release, ...(rings && { rings }), ...(short && { short }), notes };
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

const everything = { ...CATALOGUE, ...DRUMS };
const previous: Record<string, Recording> = existsSync(index)
  ? (JSON.parse(
      /\/\* data \*\/ ([\s\S]*?) as const/.exec(readFileSync(index, 'utf8'))![1],
    ) as Record<string, Recording>)
  : {};
const names = Object.keys(everything).filter((name) => !only.length || only.includes(name));
const queue = [...names];
const done: Record<string, Recording> = {};
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      done[name] = await pack(name, everything[name]);
    }
  }),
);
const recordings = Object.fromEntries(
  Object.keys(everything)
    .map((name) => [name, done[name] ?? previous[name]] as const)
    .filter(([, recording]) => recording),
);
writeFileSync(
  index,
  `// Written by scripts/instruments/build.ts. Do not edit.
/* oxfmt-ignore */
/** Per instrument: how it rings, and for each recorded note its pitch, start and length. */
export const RECORDINGS = /* data */ ${JSON.stringify(recordings)} as const;
`,
);
