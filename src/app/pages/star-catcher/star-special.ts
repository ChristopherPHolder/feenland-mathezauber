import {
  int,
  lengthOf,
  pick,
  type Random,
  shuffle,
  spread,
  type StarItem,
  type StarLine,
  WHOLE,
} from './star-line';
import type { StarStage } from './star-stages';

/**
 * The levels whose bridge is not simply 0 to 10, 20, 100 or 1000: a piece out of the middle,
 * a frog that jumps, posts to work out, a telescope, frost below zero and the parts of one.
 */

type Kind = 'place' | 'landed' | 'compare';

/** A bridge with posts at `posts`, the ones in `labels` with their number. */
function bridge(
  look: StarLine['look'],
  posts: readonly number[],
  labels: readonly number[],
  hintTicks: readonly number[] = [],
): StarLine {
  return {
    min: posts[0],
    max: posts[posts.length - 1],
    ticks: posts.map((value) => ({ value, labelled: labels.includes(value) })),
    mystery: false,
    unit: 0,
    hintTicks,
    look,
  };
}

const steps = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, index) => from + index * step);

/** Stars of a round with their own bridge: how one of them is made. */
type Maker = (
  random: Random,
  kind: Kind,
  /** Targets this round has had, newest last. */
  used: readonly number[],
  /** For a star that comes back: the one that was missed. */
  again?: StarItem,
) => StarItem;

const place = (line: StarLine, target: number, label = String(target)): StarItem => ({
  kind: 'place',
  line,
  target,
  label,
  finale: false,
});

/** The first of `make`'s tries that this round has not had yet. */
function fresh(random: Random, used: readonly number[], pool: readonly number[]): number {
  const left = pool.filter((value) => !used.includes(value));
  return pick(random, left.length ? left : pool.filter((value) => value !== used.at(-1)));
}

/* ------------------------------------------------------------------------------------------ */
/* A piece of the bridge: 40 to 60                                                              */
/* ------------------------------------------------------------------------------------------ */

/** How long the piece is that the fog leaves free. */
export const PIECE = 20;

const section: Maker = (random, kind, used, again) => {
  const last = used.at(-1);
  // Never the piece the star before was on: the ends have to be read anew each time.
  const starts = steps(10, 80, 10).filter(
    (start) => last === undefined || last < start || last > start + PIECE,
  );
  const from = again ? again.line.min : pick(random, starts);
  const line = bridge(
    'piece',
    [from, from + 10, from + PIECE],
    [from, from + PIECE],
    [from + 5, from + 15],
  );
  const inside = steps(from + 1, from + PIECE - 1, 1).filter((value) => value !== from + 10);
  if (kind === 'compare') {
    const below = from + 10 - int(random, 1, 3);
    const above = from + 10 + int(random, 1, 3);
    return { kind, line, pair: random() < 0.5 ? [below, above] : [above, below], finale: false };
  }
  const near = again?.kind === kind ? again.target : undefined;
  const target =
    near === undefined
      ? fresh(random, used, inside)
      : pick(
          random,
          inside.filter((value) => value !== near && Math.abs(value - near) <= 3),
        );
  if (kind === 'place') return place(line, target);
  // The same digit counted from 0, or from the next ten, looks right to a child who skips the ends.
  const others = inside.filter((value) => Math.abs(value - target) >= 4);
  const second = pick(random, others);
  const third = pick(
    random,
    others.filter((value) => Math.abs(value - second) >= 4),
  );
  return {
    kind,
    line,
    target,
    options: shuffle(random, [target, second, third]),
    finale: false,
  };
};

/* ------------------------------------------------------------------------------------------ */
/* What do the posts count?                                                                     */
/* ------------------------------------------------------------------------------------------ */

/** What one step may be worth. Tens are left out: a child would guess them. */
export const STEP_SIZES = [2, 5, 20, 25, 50] as const;

const stepsBridge = (unit: number, parts: number) =>
  bridge('steps', steps(0, unit * parts, unit), [0, unit * parts]);

const unknownSteps: Maker = (random, kind, used, again) => {
  let line: StarLine;
  let pool: number[] = [];
  do {
    const unit = pick(random, STEP_SIZES);
    line = again?.line ?? stepsBridge(unit, int(random, 4, 6));
    const posts = line.ticks.slice(1, -1).map((tick) => tick.value);
    const step = posts[0];
    // Halfway between two posts counts too, where that is a whole number.
    const halves =
      kind === 'place' && step % 2 === 0 ? posts.slice(1).map((value) => value - step / 2) : [];
    const missed = again && again.kind !== 'compare' ? again.target : undefined;
    pool = [...posts, ...halves].filter((value) => value !== missed && !used.includes(value));
  } while (!pool.length && !again);
  const target = pick(random, pool.length ? pool : [line.ticks[1].value]);
  if (kind === 'place') return place(line, target);
  const posts = line.ticks.slice(1, -1).map((tick) => tick.value);
  const others = shuffle(
    random,
    posts.filter((value) => value !== target),
  ).slice(0, 2);
  return {
    kind: 'landed',
    line,
    target,
    options: shuffle(random, [target, ...others]),
    finale: false,
  };
};

/* ------------------------------------------------------------------------------------------ */
/* Below zero                                                                                   */
/* ------------------------------------------------------------------------------------------ */

const FROST = bridge('frost', steps(-10, 10, 1), [-10, 0, 10]);

const frost: Maker = (random, kind, used, again) => {
  if (kind === 'compare') {
    // Two below zero, or one on each side: −3 lands further along than −8.
    const a = -int(random, 2, 5);
    const b = random() < 0.6 ? a - int(random, 2, 4) : -a - 1;
    return { kind, line: FROST, pair: random() < 0.5 ? [a, b] : [b, a], finale: false };
  }
  const missed = again && again.kind !== 'compare' ? again.target : undefined;
  // Mostly below zero; a few above, so the minus has to be looked at.
  const low = missed === undefined ? random() < 0.75 : missed < 0;
  const pool = low ? steps(-9, -1, 1) : steps(2, 9, 1);
  const target = fresh(random, missed === undefined ? used : [missed], pool);
  if (kind === 'place') return place(FROST, target);
  // Its mirror number is always among the buttons: −4 or 4?
  const clear = steps(-9, 9, 1).filter(
    (value) => value !== 0 && Math.min(Math.abs(value - target), Math.abs(value + target)) >= 3,
  );
  const mirror = Math.abs(target) >= 2 ? -target : target - 4;
  const third = clear.filter((value) => Math.abs(value - mirror) >= 3);
  return {
    kind,
    line: FROST,
    target,
    options: shuffle(random, [target, mirror, pick(random, third)]),
    finale: false,
  };
};

/* ------------------------------------------------------------------------------------------ */
/* The parts of one                                                                             */
/* ------------------------------------------------------------------------------------------ */

type Fraction = readonly [top: number, bottom: number];

const EASY: readonly Fraction[] = [
  [1, 2],
  [1, 4],
  [3, 4],
];
const PARTS: readonly Fraction[] = [
  [1, 3],
  [2, 3],
  [1, 5],
  [2, 5],
  [3, 5],
  [4, 5],
  [1, 6],
  [5, 6],
  [1, 8],
  [3, 8],
  [5, 8],
  [7, 8],
];
/** The same spot under another name: two quarters are one half. */
const TWINS: readonly Fraction[] = [
  [2, 4],
  [3, 6],
  [4, 8],
  [2, 6],
  [4, 6],
  [2, 8],
  [6, 8],
];

const valueOf = ([top, bottom]: Fraction) => (top * WHOLE) / bottom;
const nameOf = ([top, bottom]: Fraction) => `${top}/${bottom}`;

/** From 0 to 1. The help card cuts it into the parts the star names, twice as fine for halves. */
const partsBridge = (bottom: number) => {
  const cut = WHOLE / (bottom === 2 ? 4 : bottom);
  return bridge('parts', [0, WHOLE], [0, WHOLE], steps(cut, WHOLE - cut, cut));
};

const parts: Maker = (random, kind, used, again) => {
  if (kind === 'compare') {
    // One part each: more parts are smaller parts. Or one part missing: the smaller gap wins.
    const [a, b] = shuffle(random, [2, 3, 4, 5, 6, 8]).slice(0, 2);
    const near = random() < 0.6;
    const pair: readonly Fraction[] = near
      ? [
          [1, a],
          [1, b],
        ]
      : [
          [a - 1, a],
          [b - 1, b],
        ];
    return {
      kind,
      line: partsBridge(2),
      pair: [valueOf(pair[0]), valueOf(pair[1])],
      finale: false,
    };
  }
  const missed = again && again.kind !== 'compare' ? again.target : undefined;
  const seen = missed === undefined ? used : [missed];
  const start = used.length < 2 && missed === undefined;
  const twin = !start && kind === 'place' && random() < 0.2;
  // A twin lands on purpose where another star may have been; the others never do.
  const all = start ? EASY : twin ? TWINS : [...EASY, ...PARTS];
  const pool = all.filter((item) =>
    twin ? valueOf(item) !== seen.at(-1) : !seen.includes(valueOf(item)),
  );
  const chosen = pick(
    random,
    pool.length ? pool : TWINS.filter((item) => valueOf(item) !== seen.at(-1)),
  );
  const target = valueOf(chosen);
  if (kind === 'place') return place(partsBridge(chosen[1]), target, nameOf(chosen));
  const options = [target];
  for (const item of shuffle(random, [...EASY, ...PARTS]))
    if (options.length < 3 && options.every((v) => Math.abs(v - valueOf(item)) >= WHOLE * 0.18))
      options.push(valueOf(item));
  return {
    kind,
    line: partsBridge(2),
    target,
    options: shuffle(random, options),
    finale: false,
  };
};

const MAKERS: Partial<Record<StarStage['trick'], Maker>> = {
  section,
  steps: unknownSteps,
  frost,
  fractions: parts,
};

/* ------------------------------------------------------------------------------------------ */
/* The frog's jumps                                                                             */
/* ------------------------------------------------------------------------------------------ */

const FROG_LINE = bridge('frog', steps(0, 20, 5), [0, 10, 20]);

/** One jump from `from`: at least 2 far, never off the bridge, over the ten where it can. */
function jump(random: Random, from: number, not?: number): StarItem {
  const all = [...steps(-9, -2, 1), ...steps(2, 9, 1)].filter((by) => {
    const to = from + by;
    return to >= 1 && to <= 19 && to !== not;
  });
  const over = all.filter((by) => (from - 10) * (from + by - 10) < 0);
  const by = pick(random, over.length && random() < 0.65 ? over : all);
  return {
    ...place(FROG_LINE, from + by, `${by < 0 ? '−' : '+'} ${Math.abs(by)}`),
    from,
  } as StarItem;
}

/** Each jump starts where the last one landed, so the frog travels up and down the bridge. */
function jumps(random: Random, count: number): StarItem[] {
  const items: StarItem[] = [];
  let at = int(random, 5, 9);
  let before: number | undefined;
  while (items.length < count) {
    const item = jump(random, at, before);
    items.push(item);
    before = at;
    at = item.kind === 'compare' ? at : item.target;
  }
  return items;
}

/* ------------------------------------------------------------------------------------------ */
/* The telescope                                                                                */
/* ------------------------------------------------------------------------------------------ */

const THOUSAND = bridge(undefined, steps(0, 1000, 100), [0, 500, 1000]);

/** The piece around `target` that the telescope shows: its hundred, or its ten. */
export function zoomLine(target: number, size: 100 | 10): StarLine {
  const from = Math.floor(target / size) * size;
  return bridge('zoom', steps(from, from + size, size / 10), [from, from + size]);
}

const closer = (target: number, size: 100 | 10): StarItem =>
  ({ ...place(zoomLine(target, size), target), closer: true }) as StarItem;

/** A number that sits clearly inside its hundred and its ten. */
const inHundred = (random: Random, hundred: number) =>
  hundred * 100 + int(random, 1, 7) * 10 + int(random, 2, 8);

/** Every number twice, far off and close up; the last one three times, down to its ten. */
function zoom(random: Random, count: number): StarItem[] {
  const hundreds = shuffle(random, steps(1, 9, 1));
  const numbers = Array.from({ length: count / 2 + 1 }, (_, index) =>
    inHundred(random, hundreds[index]),
  );
  return numbers.flatMap((target, index) => [
    place(THOUSAND, target),
    closer(target, 100),
    ...(index === numbers.length - 1 ? [closer(target, 10)] : []),
  ]);
}

/* ------------------------------------------------------------------------------------------ */
/* Rounds                                                                                       */
/* ------------------------------------------------------------------------------------------ */

const FINALE = 3;

/** Every star of a round on one of these bridges, or null where the usual rules make them. */
export function specialRound(stage: StarStage, count: number, random: Random): StarItem[] | null {
  const total = count + FINALE;
  const finish = (items: StarItem[]) =>
    items.map((item, index) =>
      item.kind === 'place' && index >= count ? { ...item, finale: true } : item,
    );
  if (stage.trick === 'jumps') return finish(jumps(random, total));
  if (stage.trick === 'zoom') return finish(zoom(random, count));
  const maker = MAKERS[stage.trick];
  if (!maker) return null;
  // Two stars of the other kinds, one in each half. Nothing to compare where only steps matter.
  const others: Kind[] =
    stage.trick === 'steps' ? ['landed', 'landed'] : shuffle(random, ['landed', 'compare']);
  const at = [int(random, 2, 4), int(random, 6, count - 1)];
  const items: StarItem[] = [];
  const used: number[] = [];
  for (let index = 0; index < total; index++) {
    const item = maker(random, others[at.indexOf(index)] ?? 'place', used);
    items.push(item);
    if (item.kind !== 'compare') used.push(item.target);
  }
  return finish(items);
}

/** A star like `item` once more, or null where the usual rules make it. */
export function specialEncore(stage: StarStage, item: StarItem, random: Random): StarItem | null {
  if (stage.trick === 'jumps' && item.kind === 'place')
    return jump(random, item.from ?? 8, item.target);
  if (stage.trick === 'zoom' && item.kind === 'place') {
    const { min, max } = item.line;
    if (!item.closer) {
      const hundred = Math.floor(item.target / 100);
      return place(THOUSAND, inHundred(random, hundred > 1 ? hundred - 1 : hundred + 1));
    }
    const step = lengthOf(item.line) / 10;
    const target = spread(random, 1, min + 2 * step, max - 2 * step, 1, [item.target])[0];
    return { ...item, target, label: String(target), finale: false };
  }
  return MAKERS[stage.trick]?.(random, item.kind, [], item) ?? null;
}
