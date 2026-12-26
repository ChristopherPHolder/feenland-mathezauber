import {
  int,
  lengthOf,
  pick,
  type Random,
  share,
  shuffle,
  spread,
  type StarItem,
  type StarLine,
} from './star-line';
import { specialEncore, specialRound } from './star-special';
import {
  type StarStage,
  starStages,
  STAR_PACES,
  type StarPace,
  type StarTrick,
} from './star-stages';

// The levels are a file of their own: the menu knows them, the puzzles come with the game.
export * from './star-stages';
export * from './star-line';

export function starStage(id: string | null | undefined): StarStage | undefined {
  const match = /^star-catcher-([1-9]\d*)$/.exec(id ?? '');
  return match ? starStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

/** Where a level sits in the list, counting from 1: the number a child sees. */
export function starPosition(stage: StarStage): number {
  return starStages.indexOf(stage) + 1;
}

/* ------------------------------------------------------------------------------------------ */
/* Items                                                                                        */
/* ------------------------------------------------------------------------------------------ */

/** Stars in a round before the finale: fewer when every star is a sum to work out. */
export function roundLength(stage: StarStage): number {
  return stage.sums ? 8 : 10;
}

/** The shooting-star finale: three stars, one after another, worth double. */
export const FINALE_LENGTH = 3;

/** The bridge for one star. Only a mystery bridge changes from star to star. */
export function lineFor(stage: StarStage, random: Random = Math.random): StarLine {
  if (stage.trick === 'mystery') {
    const unit = random() < 0.5 ? 10 : 100;
    const steps = int(random, 4, 8);
    return {
      min: 0,
      max: unit * steps,
      ticks: [
        { value: 0, labelled: true },
        { value: unit, labelled: true },
      ],
      mystery: true,
      unit,
      hintTicks: Array.from({ length: steps - 2 }, (_, index) => unit * (index + 2)),
    };
  }
  const values = new Set<number>([0, stage.max]);
  if (stage.tickStep)
    for (let value = stage.tickStep; value < stage.max; value += stage.tickStep) values.add(value);
  if (stage.labels !== 'all') for (const value of stage.labels) values.add(value);
  const ticks = [...values]
    .sort((a, b) => a - b)
    .map((value) => ({
      value,
      labelled: stage.labels === 'all' || stage.labels.includes(value),
    }));
  const hintTicks: number[] = [];
  if (stage.hintStep)
    for (let value = stage.hintStep; value < stage.max; value += stage.hintStep)
      if (!values.has(value)) hintTicks.push(value);
  return { min: 0, max: stage.max, ticks, mystery: false, unit: 0, hintTicks };
}

/** The numbers a level's stars may carry, before spreading them out. */
function range(stage: StarStage, line: StarLine): readonly [number, number] {
  if (stage.stage <= 2) return [1, line.max - 1];
  // The very ends are too easy: keep 3% away from them.
  const margin = Math.max(1, Math.ceil(line.max * 0.03));
  return [margin, line.max - margin];
}

/** The times-table facts with this answer: 6 × 7 and 7 × 6. Never × 1. */
function factsFor(result: number): (readonly [number, number])[] {
  const facts: (readonly [number, number])[] = [];
  for (let a = 2; a <= 10; a++)
    if (result % a === 0 && result / a >= 2 && result / a <= 10) facts.push([a, result / a]);
  return facts;
}

/** Every answer of the tables that a star can carry: not right at the ends of the bridge. */
export const PRODUCTS: readonly number[] = Array.from({ length: 90 }, (_, i) => i + 6).filter(
  (value) => factsFor(value).length > 0,
);

/** `count` answers of the tables from all along the bridge. */
function productTargets(count: number, random: Random): number[] {
  const slice = PRODUCTS.length / count;
  return shuffle(
    random,
    Array.from(
      { length: count },
      (_, index) => PRODUCTS[Math.floor(slice * index + random() * Math.floor(slice))],
    ),
  );
}

/** "a + b" or "a − b" whose answer is `result`, within `max`. */
export function sumFor(stage: StarStage, result: number, random: Random): string {
  if (stage.trick === 'sums20') {
    if (random() < 0.5 && result >= 4) {
      const a = int(random, 2, result - 2);
      return `${a} + ${result - a}`;
    }
    const b = int(random, 2, Math.min(9, 20 - result));
    return `${result + b} − ${b}`;
  }
  if (stage.trick === 'times') {
    const facts = factsFor(result);
    const [a, b] = pick(random, facts);
    return `${a} × ${b}`;
  }
  if (stage.trick === 'tensSums') {
    if (result % 10 === 0) {
      if (random() < 0.5 && result >= 20) {
        const a = 10 * int(random, 1, result / 10 - 1);
        return `${a} + ${result - a}`;
      }
      const b = 10 * int(random, 1, Math.min(5, (100 - result) / 10));
      return `${result + b} − ${b}`;
    }
    // A two-digit number plus a single digit, usually stepping over a ten: 47 + 5.
    const b = int(random, 2, Math.min(9, result - 10));
    return `${result - b} + ${b}`;
  }
  // Two two-digit numbers: 38 + 25 or 72 − 29.
  if ((random() < 0.5 && result >= 30) || result > 88) {
    const a = int(random, 11, result - 11);
    return `${a} + ${result - a}`;
  }
  const b = int(random, 11, Math.min(49, 99 - result));
  return `${result + b} − ${b}`;
}

/** The answer to a sum label like "38 + 25" or "72 − 29". */
export function sumValue(label: string): number {
  const match = /^(\d+) ([+−×]) (\d+)$/.exec(label);
  if (!match) return Number(label);
  const a = Number(match[1]);
  const b = Number(match[3]);
  return match[2] === '×' ? a * b : match[2] === '+' ? a + b : a - b;
}

/** Results for a sum level: tens results and "47 + 5" results mixed on the tens-sums level. */
function sumTargets(stage: StarStage, count: number, random: Random, used: number[]) {
  if (stage.trick === 'sums20') return spread(random, count, 3, 18, 1, used);
  if (stage.trick === 'tensSums') {
    const tens = Math.ceil(count / 2);
    const picked = spread(random, tens, 20, 90, 10, used);
    const rest = spread(random, count - tens, 14, 95, 1, [...used, ...picked]).map((value) =>
      value % 10 === 0 ? value + 3 : value,
    );
    return shuffle(random, [...picked, ...rest]);
  }
  if (stage.trick === 'times') return productTargets(count, random);
  return spread(random, count, 22, 95, 1, used);
}

/** The plain numbers for a round, with the level's special shares built in. */
function placeTargets(stage: StarStage, line: StarLine, count: number, random: Random) {
  const [low, high] = range(stage, line);
  if (stage.trick === 'tens') return spread(random, count, 10, 90, 10);
  if (stage.trick === 'squash' || stage.trick === 'thousand') {
    // The squash zone, where children squeeze big numbers toward 0: at least 30% of stars.
    const zone: readonly [number, number] = stage.trick === 'squash' ? [11, 30] : [100, 250];
    const step = stage.trick === 'thousand' ? 10 : 1;
    const inZone = Math.ceil(count * 0.3);
    const zoned = spread(random, inZone, zone[0], zone[1], step);
    if (stage.trick === 'thousand') {
      // Hundreds first, to build the skeleton, then any number.
      const hundreds = spread(random, 3, 100, 900, 100, zoned);
      const rest = spread(random, count - inZone - 3, low, high, 1, [...zoned, ...hundreds]);
      return [...hundreds, ...shuffle(random, [...zoned, ...rest])];
    }
    const rest = spread(random, count - inZone, low, high, 1, zoned);
    return shuffle(random, [...zoned, ...rest]);
  }
  if (stage.trick === 'nearTen') {
    // Two pairs either side of a ten, one straight after the other: 59 then 61.
    const tens = shuffle(random, [2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2);
    const pairs = tens.map((ten) =>
      random() < 0.5 ? [ten * 10 - 1, ten * 10 + 1] : [ten * 10 + 1, ten * 10 - 1],
    );
    const rest = spread(random, count - 4, low, high, 1, pairs.flat());
    const order = shuffle(random, [...rest.map((value) => [value]), ...pairs]);
    return order.flat();
  }
  return spread(random, count, low, high);
}

/** Three or four number buttons for a landed star: far enough apart to tell by position. */
export function landedOptions(line: StarLine, target: number, random: Random): number[] {
  const gap = lengthOf(line) * 0.18;
  const step = line.max >= 1000 ? 10 : line.mystery ? line.unit / 2 : 1;
  const options = [target];
  for (let attempt = 0; attempt < 200 && options.length < 3; attempt++) {
    const value = Math.round(int(random, step, line.max - step) / step) * step;
    if (options.every((option) => Math.abs(option - value) >= gap)) options.push(value);
  }
  return shuffle(random, options);
}

/** Two numbers either side of a landmark, close enough that the tens digit matters. */
export function comparePair(line: StarLine, random: Random): [number, number] {
  const unit = line.mystery ? line.unit : line.max >= 1000 ? 100 : line.max >= 100 ? 10 : 5;
  const small = line.max >= 1000 ? 10 : line.mystery ? line.unit / 10 : 1;
  const steps = Math.max(2, Math.floor(line.max / unit));
  const landmark = unit * int(random, 1, steps - 1);
  const below = landmark - small * int(random, 1, 3);
  const above = landmark + small * int(random, 1, 3);
  return random() < 0.5 ? [below, above] : [above, below];
}

/** Two products a few steps apart: 6 × 7 or 5 × 8? */
function productPair(random: Random): [number, number] {
  const first = pick(random, PRODUCTS);
  const near = PRODUCTS.filter(
    (value) => Math.abs(value - first) >= 2 && Math.abs(value - first) <= 9,
  );
  return [first, pick(random, near)];
}

function compareItem(stage: StarStage, line: StarLine, random: Random): StarItem {
  if (stage.trick !== 'times')
    return { kind: 'compare', line, pair: comparePair(line, random), finale: false };
  const pair = productPair(random);
  return {
    kind: 'compare',
    line,
    pair,
    labels: [sumFor(stage, pair[0], random), sumFor(stage, pair[1], random)],
    finale: false,
  };
}

function middleItem(stage: StarStage, line: StarLine, random: Random): StarItem {
  const gap = pick(random, [20, 40, 60]);
  const from = 10 * int(random, 0, (100 - gap) / 10);
  const to = from + gap;
  return {
    kind: 'place',
    line,
    target: (from + to) / 2,
    label: `${from} ↔ ${to}`,
    between: [from, to],
    finale: false,
  };
}

/**
 * Which stars of a round are one of the other item types: about one in five, never in the
 * finale, and never between two neighbours of a ten that belong one straight after the other.
 */
function mixedSlots(stage: StarStage, count: number, places: readonly number[], random: Random) {
  if (!stage.mixed) return new Set<number>();
  const splits = (slot: number, before: number) => {
    const at = slot - before;
    const a = places[at - 1];
    const b = places[at];
    return a !== undefined && b !== undefined && Math.abs(a - b) === 2 && (a + b) % 20 === 0;
  };
  const slots: number[] = [];
  for (const [from, to] of [
    [2, Math.floor(count / 2) - 1],
    [Math.floor(count / 2) + 1, count - 1],
  ]) {
    let slot = int(random, from, to);
    while (splits(slot, slots.length) && slot < to) slot++;
    while (splits(slot, slots.length) && slot > from) slot--;
    slots.push(slot);
  }
  return new Set(slots);
}

/** The levels whose bridges come back on the last one, where every star has another. */
export const MIXED_TRICKS = [
  'squash',
  'section',
  'jumps',
  'times',
  'thousand',
  'steps',
  'mystery',
  'frost',
  'fractions',
] as const satisfies readonly StarTrick[];
/** Its shooting stars come from the hardest ones. */
const MIXED_FINALE = ['steps', 'frost', 'fractions'] as const satisfies readonly StarTrick[];

/** Every star on another kind of bridge, never the same kind twice in a row. */
function mixedRound(count: number, random: Random): StarItem[] {
  const tricks: StarTrick[] = shuffle(random, MIXED_TRICKS);
  while (tricks.length < count)
    tricks.push(
      pick(
        random,
        MIXED_TRICKS.filter((trick) => trick !== tricks.at(-1)),
      ),
    );
  const finale = shuffle(random, MIXED_FINALE);
  while (finale[0] === tricks[count - 1]) finale.push(finale.shift()!);
  // Two of them are stars to name or to compare, one in each half.
  const others = [int(random, 2, 4), int(random, 6, count - 1)];
  return [...tricks, ...finale].map((trick, index) => {
    const as = starStages.find((stage) => stage.trick === trick)!;
    const round = createRound(as, random);
    const other = others.includes(index) && round.find((item) => item.kind !== 'place');
    if (other) return { ...other, as };
    const places = round.filter((item) => item.kind === 'place');
    return { ...pick(random, places), as, finale: index >= count };
  });
}

/** A whole round: the level's stars, then the three shooting stars of the finale. */
export function createRound(stage: StarStage, random: Random = Math.random): StarItem[] {
  const count = roundLength(stage);
  if (stage.trick === 'mix') return mixedRound(count, random);
  const special = specialRound(stage, count, random);
  if (special) return special;
  const total = count + FINALE_LENGTH;
  const line = lineFor(stage, random);
  const mixed = stage.mixed ? 2 : 0;
  const places = stage.sums
    ? sumTargets(stage, total - mixed, random, [])
    : line.mystery
      ? []
      : placeTargets(stage, line, total - mixed, random);
  const slots = mixedSlots(stage, count, places, random);
  const kinds: ('landed' | 'compare' | 'middle')[] = ['landed', 'compare'];
  if (stage.middle) kinds.push('middle');
  const order = shuffle(random, kinds);
  const items: StarItem[] = [];
  let cursor = 0;
  for (let index = 0; index < total; index++) {
    const finale = index >= count;
    // A mystery bridge changes length from star to star, so its numbers are picked per star.
    const own = line.mystery ? lineFor(stage, random) : line;
    const fresh = () => spread(random, 1, own.unit / 2, own.max - own.unit / 2, own.unit / 2)[0];
    if (slots.has(index)) {
      const kind = order[[...slots].indexOf(index) % order.length];
      if (kind === 'middle') items.push(middleItem(stage, own, random));
      else if (kind === 'compare') items.push(compareItem(stage, own, random));
      else {
        // Landed stars are plain numbers spread over the bridge, even on sum levels.
        const step = own.mystery ? own.unit / 2 : own.max >= 1000 ? 10 : 1;
        const [low, high] = range(stage, own);
        const used = items.flatMap((item) => (item.kind === 'compare' ? [] : [item.target]));
        const target = own.mystery ? fresh() : spread(random, 1, low, high, step, used)[0];
        items.push({
          kind,
          line: own,
          target,
          options: landedOptions(own, target, random),
          finale: false,
        });
      }
      continue;
    }
    const target = line.mystery ? fresh() : places[cursor++];
    const label = stage.sums ? sumFor(stage, target, random) : String(target);
    items.push({ kind: 'place', line: own, target, label, finale });
  }
  return items;
}

/* ------------------------------------------------------------------------------------------ */
/* Stars that come back                                                                         */
/* ------------------------------------------------------------------------------------------ */

/** Stars that took more than one try come back as a close neighbour: this many per round. */
export const MAX_ENCORES = 2;
/** How many stars come in between before a missed star comes back. */
export const ENCORE_GAP = 2;

/** The numbers a level's stars may carry and the step between them, for a neighbour. */
function neighbourRange(stage: StarStage, line: StarLine, target: number) {
  if (line.mystery)
    return { low: line.unit / 2, high: line.max - line.unit / 2, step: line.unit / 2 };
  if (stage.trick === 'sums20') return { low: 3, high: 18, step: 1 };
  if (stage.trick === 'tensSums')
    return target % 10 === 0 ? { low: 20, high: 90, step: 10 } : { low: 14, high: 95, step: 1 };
  if (stage.trick === 'estimate' || stage.trick === 'times')
    return { low: stage.trick === 'times' ? 6 : 22, high: 95, step: 1 };
  if (stage.trick === 'tens') return { low: 10, high: 90, step: 10 };
  const [low, high] = range(stage, line);
  return { low, high, step: line.max >= 1000 ? 10 : 1 };
}

/**
 * A number close to `target` on the same bridge, never `target` itself: within 6% of the bridge
 * (at least two steps), in the level's own range and steps. A teen stays a teen, and "47 + 5"
 * results stay off the tens.
 */
export function neighbour(
  stage: StarStage,
  line: StarLine,
  target: number,
  random: Random,
): number {
  const { low, high, step } = neighbourRange(stage, line, target);
  const reach = Math.max(2 * step, Math.round((line.max * 0.06) / step) * step);
  const candidates: number[] = [];
  for (let value = target - reach; value <= target + reach; value += step) {
    if (value === target || value < low || value > high) continue;
    if (stage.trick === 'teens' && (value < 11 || value > 19) && target > 10 && target < 20)
      continue;
    if (stage.trick === 'tensSums' && target % 10 !== 0 && value % 10 === 0) continue;
    if (stage.trick === 'times' && !PRODUCTS.includes(value)) continue;
    candidates.push(value);
  }
  return candidates.length ? pick(random, candidates) : target;
}

/** A star like `item`, for another go at the same part of the bridge. */
export function encoreItem(
  stage: StarStage,
  item: StarItem,
  random: Random = Math.random,
): StarItem {
  const own = item.as ?? stage;
  const special = specialEncore(own, item, random) ?? usualEncore(own, item, random);
  return { ...special, encore: true, ...(item.as && { as: item.as }) };
}

function usualEncore(stage: StarStage, item: StarItem, random: Random): StarItem {
  const line = item.line;
  if (item.kind === 'compare') {
    let next = compareItem(stage, line, random);
    const seen = (value: number) => item.pair.includes(value);
    for (let tries = 0; tries < 20 && next.kind === 'compare' && next.pair.every(seen); tries++)
      next = compareItem(stage, line, random);
    return next;
  }
  if (item.kind === 'landed') {
    const target = neighbour(stage, line, item.target, random);
    return {
      kind: 'landed',
      line,
      target,
      options: landedOptions(line, target, random),
      finale: false,
    };
  }
  if (item.between) return middleItem(stage, line, random);
  const target = neighbour(stage, line, item.target, random);
  const label = stage.sums ? sumFor(stage, target, random) : String(target);
  return { kind: 'place', line, target, label, finale: false };
}

const isCloser = (item: StarItem) => item.kind === 'place' && !!item.closer;

/**
 * The round with `encore` slotted in a couple of stars after `index`, and always before the
 * shooting-star finale.
 */
export function withEncore(
  items: readonly StarItem[],
  index: number,
  encore: StarItem,
): StarItem[] {
  const finale = items.findIndex((item) => item.finale);
  const end = finale < 0 ? items.length : finale;
  let at = Math.min(index + 1 + ENCORE_GAP, end);
  // A number and its close-up belong together.
  while (at < end && isCloser(items[at])) at++;
  return [...items.slice(0, at), encore, ...items.slice(at)];
}

/* ------------------------------------------------------------------------------------------ */
/* Catching                                                                                     */
/* ------------------------------------------------------------------------------------------ */

/**
 * How much smaller Nova's small net is than her big one. She takes it on levels the child
 * already has three stars on, where the big one has become too easy to miss with.
 */
export const SMALL_NET = 0.65;

/** The small net is only for the first try: after a miss Nova catches with the big one. */
export function hasSmallNet(sharp: boolean, misses: number): boolean {
  return sharp && misses === 0;
}

/**
 * Half the catch window after `misses` misses on this star. From the third miss on it widens a
 * little each time, so a child is never stuck; it never covers more than a quarter each way.
 * With `sharp` the first try is made with the small net.
 */
export function catchWindow(stage: StarStage, misses: number, sharp = false): number {
  if (hasSmallNet(sharp, misses)) return stage.window * SMALL_NET;
  return Math.min(0.25, stage.window * (1 + 0.5 * Math.max(0, misses - 2)));
}

export type CatchResult =
  | { readonly caught: true; readonly golden: boolean; readonly closeness: number }
  | { readonly caught: false; readonly direction: 'further' | 'back'; readonly far: boolean };

/** A miss within this many catch windows of the spot is "nearly"; anything further is "much". */
export const NEAR_MISS = 2;

/** Whether Nova's net at `net` (0 to 1) catches a star that belongs at `target`. */
export function tryCatch(
  stage: StarStage,
  line: StarLine,
  target: number,
  net: number,
  misses: number,
  sharp = false,
): CatchResult {
  const off = net - share(line, target);
  const window = catchWindow(stage, misses, sharp);
  const golden = stage.golden * (hasSmallNet(sharp, misses) ? SMALL_NET : 1);
  if (Math.abs(off) <= window + 1e-9) {
    return {
      caught: true,
      golden: Math.abs(off) <= golden + 1e-9,
      closeness: 1 - Math.abs(off) / window,
    };
  }
  return {
    caught: false,
    direction: off < 0 ? 'further' : 'back',
    far: Math.abs(off) > window * NEAR_MISS + 1e-9,
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Points, streak, stars                                                                        */
/* ------------------------------------------------------------------------------------------ */

/** Three first-try catches in a row light the comet trail: points double until a miss. */
export const COMET_STREAK = 3;
/** The most stardust a star carries while it falls. */
export const STARDUST = 15;

export interface Catch {
  readonly firstTry: boolean;
  readonly golden: boolean;
  /** How close inside the window, from 0 (at the edge) to 1 (dead on). */
  readonly closeness: number;
  /** The comet trail was already lit before this catch. */
  readonly comet: boolean;
  readonly finale: boolean;
  /** Stardust left on the star when it was caught. */
  readonly stardust: number;
  /** Caught with the small net: worth more. */
  readonly small?: boolean;
}

/** What a catch with the small net adds before the doublings. */
export const SMALL_NET_POINTS = 5;

/** Points for one caught star. */
export function catchPoints(caught: Catch): number {
  const base =
    (caught.firstTry ? 10 + Math.round(10 * caught.closeness) : 5) +
    (caught.small ? SMALL_NET_POINTS : 0);
  const multiplier = (caught.golden ? 2 : 1) * (caught.comet ? 2 : 1) * (caught.finale ? 2 : 1);
  return base * multiplier + caught.stardust;
}

/** Round stars from first-try catches: 8 of 10 earns three, 5 earns two, finishing earns one. */
export function roundStars(firstTries: number, total: number): 1 | 2 | 3 {
  const part = total ? firstTries / total : 0;
  return part >= 0.8 ? 3 : part >= 0.5 ? 2 : 1;
}

export function isMastered(stars: number): boolean {
  return stars >= 2;
}

export function fallSeconds(pace: StarPace, sums: boolean): number {
  const option = STAR_PACES.find((item) => item.id === pace)!;
  return sums ? option.sums : option.plain;
}

/** Stardust left on a star that has fallen `fall` of the way (0 at the top, 1 at the bridge). */
export function stardust(fall: number): number {
  return Math.round(STARDUST * Math.max(0, 1 - fall));
}

/* ------------------------------------------------------------------------------------------ */
/* Telling where Nova is without giving the answer                                              */
/* ------------------------------------------------------------------------------------------ */

export type Whereabouts =
  | { readonly kind: 'about'; readonly value: number }
  | {
      readonly kind: 'zone';
      readonly zone: 'start' | 'nearStart' | 'beforeHalf' | 'half' | 'pastHalf' | 'nearEnd' | 'end';
    };

/**
 * Where Nova stands, as a screen reader hears it. On a bridge whose posts are numbered close
 * together (every number, every ten) it is "about" the nearest numbered post, which a seeing
 * child reads off the bridge anyway. Elsewhere it is only a coarse zone, never a number,
 * because the number would be the answer.
 */
export function whereabouts(line: StarLine, net: number): Whereabouts {
  const labelled = line.ticks.filter((tick) => tick.labelled).map((tick) => tick.value);
  const gaps = labelled.slice(1).map((value, index) => value - labelled[index]);
  if (!line.mystery && gaps.length && Math.max(...gaps) <= lengthOf(line) * 0.1) {
    const at = line.min + net * lengthOf(line);
    const value = labelled.reduce((best, v) => (Math.abs(v - at) < Math.abs(best - at) ? v : best));
    return { kind: 'about', value };
  }
  const zone =
    net < 0.04
      ? 'start'
      : net < 0.3
        ? 'nearStart'
        : net < 0.45
          ? 'beforeHalf'
          : net <= 0.55
            ? 'half'
            : net < 0.7
              ? 'pastHalf'
              : net < 0.96
                ? 'nearEnd'
                : 'end';
  return { kind: 'zone', zone };
}

/* ------------------------------------------------------------------------------------------ */
/* Help after a miss: the rule, never the spot                                                  */
/* ------------------------------------------------------------------------------------------ */

export type LandmarkHint =
  | 'hintMiddleQuestion'
  | 'hintFindMiddle'
  | 'hintNearTen'
  | 'hintNearHundred'
  | 'hintCountSteps'
  | 'hintWorkOut'
  | 'hintTeens'
  | 'hintCountPosts'
  | 'hintPiece'
  | 'hintSteps'
  | 'hintZoom'
  | 'hintFrost'
  | 'hintFrog'
  | 'hintParts'
  | 'hintHalf'
  | 'hintTimes';

/** The special bridges have a help of their own, then the question about the middle. */
const LOOK_HINTS: Record<NonNullable<StarLine['look']>, LandmarkHint[]> = {
  piece: ['hintPiece', 'hintMiddleQuestion'],
  steps: ['hintSteps'],
  zoom: ['hintZoom'],
  frost: ['hintFrost'],
  frog: ['hintFrog'],
  parts: ['hintParts', 'hintHalf'],
};

/**
 * The landmark question on the help card, picked by the level and how many tries this star
 * has had, never by the answer.
 */
export function landmarkHint(stage: StarStage, line: StarLine, misses: number): LandmarkHint {
  const turn = Math.max(0, misses - 2);
  const options: LandmarkHint[] = line.look
    ? LOOK_HINTS[line.look]
    : line.mystery
      ? ['hintCountSteps']
      : stage.trick === 'times'
        ? ['hintTimes', 'hintMiddleQuestion']
        : stage.trick === 'count'
          ? ['hintCountPosts', 'hintFindMiddle']
          : stage.trick === 'teens'
            ? ['hintTeens', 'hintMiddleQuestion']
            : stage.sums
              ? ['hintWorkOut', 'hintMiddleQuestion']
              : line.max >= 1000
                ? ['hintMiddleQuestion', 'hintNearHundred']
                : line.max >= 100
                  ? ['hintMiddleQuestion', 'hintFindMiddle', 'hintNearTen']
                  : ['hintMiddleQuestion', 'hintFindMiddle'];
  return options[turn % options.length];
}

/** The middle of the bridge, for "Is 63 more or less than 50, the middle?". */
export function middleOf(line: StarLine): number {
  return (line.min + line.max) / 2;
}
