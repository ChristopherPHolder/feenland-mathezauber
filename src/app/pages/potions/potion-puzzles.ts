import { type PotionCard, potionCard as card } from './potion-levels';

/** A mixing spell: two bottles poured together with +, −, × or ÷ make one new bottle. */
export type PotionOp = '+' | '−' | '×' | '÷';

export const ALL_OPS: readonly PotionOp[] = ['+', '−', '×', '÷'];

/** One level of the potion cauldron: how many bottles, which spells and how big a potion. */
export interface PotionStage extends PotionCard {
  readonly bottles: number;
  /** Bottles in the big cauldron that ends a round. */
  readonly bigBottles: number;
  readonly ops: readonly PotionOp[];
  /** Smallest and largest potion the cauldron asks for. */
  readonly targets: readonly [number, number];
  /** Potions for the big cauldron, when they differ. */
  readonly bigTargets?: readonly [number, number];
  /** The most a bottle may hold while mixing. */
  readonly max: number;
  /** Spells the level is about: no recipe without them may brew the potion. */
  readonly needs?: readonly PotionOp[];
  /** Every one of the needed spells has to be used, not only one of them. */
  readonly needsEach?: boolean;
  /** Every spell can be cast one time only in a potion, then its candle is out. */
  readonly once?: boolean;
  /** A spell that has to be used twice: one alone never brews the potion. */
  readonly twice?: PotionOp;
  /** The stages this one takes its potions from: every potion of a round is of another kind. */
  readonly mixed?: readonly number[];
  /** Picks the numbers on the bottles. */
  readonly draw: (random: Random, count: number) => number[];
  /** Potions the trick is about; others are skipped. */
  readonly fits?: (values: readonly number[], target: number) => boolean;
}

export type Random = () => number;

export const ROUND_LENGTH = 6;

const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
const pick = <T>(random: Random, items: readonly T[]): T => items[int(random, 0, items.length - 1)];
const numbers = (min: number, max: number) => (random: Random, count: number) =>
  Array.from({ length: count }, () => int(random, min, max));
const shuffle = <T>(random: Random, items: readonly T[]): T[] => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = int(random, 0, index);
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
};

/**
 * Two bottles that make a full ten (7 and 3, or 27 and 3) and tens bottles to mix them with.
 * The potion is a round number the bottles only make with a − somewhere, so the friends have to
 * be mixed into a ten (or taken away together) instead of adding up everything.
 */
function friendsOfTen(random: Random, count: number) {
  // Never 5 and 5 (or 15 and 5): one taken away and the other added would land on a round
  // number too, so the friends would not have to pour as one ten.
  const ones = pick(random, [1, 2, 3, 4, 6, 7, 8, 9]);
  const values = [ones + 10 * int(random, 0, 2), 10 - ones];
  while (values.length < count) values.push(10 * int(random, 1, 8));
  return shuffle(random, values);
}

/** A number and one it shares into exactly, plus small bottles to mix with. */
function sharing(random: Random, count: number) {
  const parts = int(random, 2, 5);
  const values = [parts * int(random, 2, 6), parts];
  while (values.length < count) values.push(int(random, 1, 9));
  return shuffle(random, values);
}

/** Fives and tens: 15, 35, 40. */
const fives = (random: Random, count: number) =>
  Array.from({ length: count }, () => 5 * int(random, 1, 10));

/** Two numbers to multiply, one that shares their product evenly, and more to multiply with. */
function timesAndShare(random: Random, count: number) {
  const a = int(random, 2, 9);
  const b = int(random, 2, 9);
  const divisors = [2, 3, 4, 5, 6, 8, 9].filter((n) => (a * b) % n === 0 && a * b > n);
  const values = [a, b, pick(random, divisors.length ? divisors : [a])];
  while (values.length < count) values.push(int(random, 2, 5));
  return shuffle(random, values);
}

/** A number to share, its share-out number and one to multiply with, plus small bottles. */
function shareAndTimes(random: Random, count: number) {
  const parts = int(random, 2, 6);
  const values = [parts * int(random, 2, 9), parts, int(random, 3, 9)];
  while (values.length < count) values.push(int(random, 1, 9));
  return shuffle(random, values);
}

export const potionStages: readonly PotionStage[] = [
  {
    ...card(1),
    bottles: 2,
    bigBottles: 3,
    ops: ['+', '−'],
    targets: [3, 20],
    max: 20,
    draw: numbers(2, 12),
  },
  {
    ...card(2),
    bottles: 3,
    bigBottles: 4,
    ops: ['+', '−'],
    targets: [4, 20],
    max: 20,
    needs: ['−'],
    draw: numbers(1, 10),
  },
  {
    ...card(9),
    bottles: 4,
    bigBottles: 5,
    ops: ['+', '−'],
    targets: [5, 30],
    max: 30,
    needs: ['−'],
    draw: numbers(1, 12),
  },
  {
    ...card(3),
    bottles: 3,
    bigBottles: 4,
    ops: ['+', '−'],
    targets: [10, 90],
    max: 100,
    needs: ['−'],
    draw: friendsOfTen,
    fits: (_, target) => target % 10 === 0,
  },
  {
    ...card(10),
    bottles: 3,
    bigBottles: 4,
    ops: ['+', '−'],
    targets: [10, 95],
    max: 100,
    needs: ['−'],
    draw: fives,
  },
  {
    ...card(11),
    bottles: 3,
    bigBottles: 4,
    ops: ['+', '−'],
    targets: [11, 99],
    max: 100,
    needs: ['−'],
    draw: numbers(11, 58),
    fits: (_, target) => target % 10 !== 0,
  },
  {
    ...card(12),
    bottles: 5,
    bigBottles: 5,
    ops: ['+', '−'],
    targets: [10, 40],
    bigTargets: [40, 80],
    max: 100,
    needs: ['−'],
    draw: numbers(3, 24),
  },
  {
    ...card(4),
    bottles: 3,
    bigBottles: 4,
    ops: ['+', '−', '×'],
    targets: [10, 60],
    bigTargets: [20, 80],
    max: 100,
    needs: ['×'],
    draw: numbers(2, 10),
  },
  {
    ...card(13),
    bottles: 3,
    bigBottles: 4,
    ops: ['−', '×'],
    targets: [8, 50],
    bigTargets: [20, 80],
    max: 100,
    needs: ['−', '×'],
    needsEach: true,
    draw: numbers(2, 10),
  },
  {
    ...card(5),
    bottles: 4,
    bigBottles: 4,
    ops: ['+', '−', '×'],
    targets: [12, 40],
    bigTargets: [40, 90],
    max: 100,
    needs: ['×'],
    draw: numbers(1, 9),
  },
  {
    ...card(14),
    bottles: 4,
    bigBottles: 4,
    ops: ['+', '−', '×'],
    targets: [20, 60],
    bigTargets: [60, 99],
    max: 100,
    needs: ['×'],
    twice: '×',
    draw: numbers(2, 9),
  },
  {
    ...card(15),
    bottles: 4,
    bigBottles: 4,
    ops: ['+', '−', '×'],
    targets: [10, 60],
    bigTargets: [50, 99],
    max: 100,
    once: true,
    draw: numbers(2, 10),
  },
  {
    ...card(6),
    bottles: 3,
    bigBottles: 4,
    ops: ALL_OPS,
    targets: [2, 30],
    max: 100,
    needs: ['÷'],
    draw: sharing,
  },
  {
    ...card(16),
    bottles: 3,
    bigBottles: 4,
    ops: ['−', '÷'],
    targets: [1, 20],
    max: 100,
    needs: ['−', '÷'],
    needsEach: true,
    draw: sharing,
  },
  {
    ...card(17),
    bottles: 4,
    bigBottles: 4,
    ops: ['×', '÷'],
    targets: [4, 60],
    max: 100,
    needs: ['×', '÷'],
    needsEach: true,
    draw: timesAndShare,
  },
  {
    ...card(7),
    bottles: 4,
    bigBottles: 4,
    ops: ALL_OPS,
    targets: [10, 50],
    bigTargets: [30, 90],
    max: 100,
    needs: ['×', '÷'],
    draw: numbers(1, 10),
  },
  {
    ...card(18),
    bottles: 4,
    bigBottles: 4,
    ops: ['−', '×', '÷'],
    targets: [5, 40],
    bigTargets: [30, 80],
    max: 100,
    needs: ['×', '÷'],
    needsEach: true,
    draw: shareAndTimes,
  },
  {
    ...card(8),
    bottles: 5,
    bigBottles: 5,
    ops: ALL_OPS,
    targets: [20, 60],
    bigTargets: [50, 99],
    max: 100,
    needs: ['×', '÷'],
    draw: numbers(1, 10),
  },
  {
    ...card(19),
    bottles: 5,
    bigBottles: 5,
    ops: ALL_OPS,
    targets: [10, 60],
    bigTargets: [40, 99],
    max: 100,
    once: true,
    draw: shareAndTimes,
  },
  {
    ...card(20),
    bottles: 4,
    bigBottles: 5,
    ops: ALL_OPS,
    targets: [2, 99],
    max: 100,
    mixed: [11, 14, 17, 15, 18, 19],
    draw: numbers(1, 10),
  },
];

export const TOTAL_STAGES = potionStages.length;

export function potionStage(id: string | null | undefined): PotionStage | undefined {
  const match = /^potion-([1-9]\d*)$/.exec(id ?? '');
  return match ? potionStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

/** Where a level sits in the list, counting from 1: the number a child sees. */
export function potionPosition(stage: PotionStage): number {
  return potionStages.indexOf(stage) + 1;
}

/**
 * What two bottles make together, or null when the spell cannot work: a bottle never goes
 * empty or below zero, sharing must come out even, and no bottle holds more than `max`.
 */
export function mix(a: number, op: PotionOp, b: number, max: number): number | null {
  const result =
    op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : b > 0 && a % b === 0 ? a / b : 0;
  return result >= 1 && result <= max ? result : null;
}

/** Why a spell cannot pour `b` into `a`: the message key a greyed-out bottle explains. */
export function blockReason(
  a: number,
  op: PotionOp,
  b: number,
  max: number,
): 'tooMuch' | 'notEnough' | 'cannotShare' | null {
  if (mix(a, op, b, max) !== null) return null;
  if (op === '−') return 'notEnough';
  if (op === '÷') return 'cannotShare';
  return 'tooMuch';
}

/** One mixing step of a recipe: `a op b = result`. */
export interface MixStep {
  readonly a: number;
  readonly op: PotionOp;
  readonly b: number;
  readonly result: number;
}

/**
 * A recipe that mixes every bottle into exactly `target`, or null when there is none.
 * Tries every pair of bottles with every spell, so it also proves a potion can be brewed. The
 * spells in `once` can be cast one time only.
 */
export function solve(
  values: readonly number[],
  target: number,
  ops: readonly PotionOp[],
  max: number,
  once: readonly PotionOp[] = [],
): MixStep[] | null {
  const dead = new Set<string>();
  const search = (bottles: readonly number[], left: readonly PotionOp[]): MixStep[] | null => {
    if (bottles.length === 1) return bottles[0] === target ? [] : null;
    const key = `${[...bottles].sort((x, y) => x - y).join(',')}${left.join('')}`;
    if (dead.has(key)) return null;
    for (let i = 0; i < bottles.length; i++)
      for (let j = 0; j < bottles.length; j++) {
        if (i === j) continue;
        for (const op of left) {
          const result = mix(bottles[i], op, bottles[j], max);
          if (result === null) continue;
          const rest = bottles.filter((_, index) => index !== i && index !== j);
          const recipe = search(
            [...rest, result],
            once.includes(op) ? left.filter((o) => o !== op) : left,
          );
          if (recipe) return [{ a: bottles[i], op, b: bottles[j], result }, ...recipe];
        }
      }
    dead.add(key);
    return null;
  };
  return search(values, ops);
}

/**
 * Times and sharing steps a child knows from the tables: 7 × 5 and 35 ÷ 5, never 6 × 12 or ×1.
 * Potions are built from these, though a child may brew them any way that works.
 */
function tableFact(a: number, op: PotionOp, b: number): boolean {
  if (op === '×') return a > 1 && b > 1 && a <= 10 && b <= 10;
  if (op === '÷') return b > 1 && b <= 10 && a / b <= 10;
  return true;
}

/**
 * Mixes the bottles in a random order with random spells: the result is a potion that brews. A
 * level that needs each of its spells casts every one of them.
 */
function brewAtRandom(
  values: readonly number[],
  { ops, max, needs, needsEach, once }: PotionStage,
  random: Random,
): number | null {
  let bottles = [...values];
  const due = once ? shuffle(random, ops) : needsEach && needs ? shuffle(random, needs) : [];
  while (bottles.length > 1) {
    const i = int(random, 0, bottles.length - 1);
    const j = (i + int(random, 1, bottles.length - 1)) % bottles.length;
    const op = due.pop() ?? pick(random, ops);
    const result = mix(bottles[i], op, bottles[j], max);
    if (result === null || !tableFact(bottles[i], op, bottles[j])) return null;
    bottles = [...bottles.filter((_, index) => index !== i && index !== j), result];
  }
  return bottles[0];
}

/** Whether the bottles only make the potion with the spells the level is about. */
export function needsItsSpells(
  stage: PotionStage,
  values: readonly number[],
  target: number,
): boolean {
  const { needs, needsEach, twice, ops, max } = stage;
  // Spells that burn out are all used up in the end, so none can be missing.
  if (stage.once) return true;
  if (twice && solve(values, target, ops, max, [twice])) return false;
  if (!needs) return true;
  const missing = needsEach ? needs.map((op) => [op]) : [needs];
  return missing.every(
    (left) =>
      !solve(
        values,
        target,
        ops.filter((op) => !left.includes(op)),
        max,
      ),
  );
}

/** One potion to brew: every bottle must be mixed in, and the last one must be `target`. */
export interface PotionPuzzle {
  readonly values: readonly number[];
  readonly target: number;
  readonly ops: readonly PotionOp[];
  readonly max: number;
  /** Spells burn out: each one works one time. */
  readonly once?: boolean;
  /** The stage it comes from, in a mixed round. */
  readonly from?: number;
}

/**
 * One potion for a stage. The last potion of a round is the big cauldron, with more bottles
 * or a bigger potion. A potion always brews, never equals one of its bottles, and needs the
 * spells the level is about.
 */
export function createPotion(
  stage: PotionStage,
  options: { big?: boolean; avoid?: readonly number[] } = {},
  random: Random = Math.random,
): PotionPuzzle {
  const count = options.big ? stage.bigBottles : stage.bottles;
  const [low, high] = (options.big && stage.bigTargets) || stage.targets;
  for (let attempt = 0; attempt < 6000; attempt++) {
    const values = stage.draw(random, count);
    const target = brewAtRandom(values, stage, random);
    if (
      target === null ||
      target < low ||
      target > high ||
      values.includes(target) ||
      // Late on, a target may come back with other bottles rather than fail.
      (attempt < 1500 && options.avoid?.includes(target)) ||
      !(stage.fits?.(values, target) ?? true) ||
      !needsItsSpells(stage, values, target)
    )
      continue;
    return { values, target, ops: stage.ops, max: stage.max, ...(stage.once && { once: true }) };
  }
  throw new Error(`No potion fits stage ${stage.stage}`);
}

/** Missed potions that come back in one round, each before the big cauldron. */
export const MAX_ENCORES = 2;

/**
 * A potion that comes back after one fizzled: the same bottles, shuffled, for a new number, so
 * the child plans those bottles again instead of remembering the recipe. When the bottles make
 * no other number the level wants, a fresh potion of the same size that avoids the round's
 * numbers comes instead.
 */
export function encorePotion(
  stage: PotionStage,
  missed: PotionPuzzle,
  avoid: readonly number[] = [],
  random: Random = Math.random,
): PotionPuzzle {
  const kind = missed.from && potionStages.find((other) => other.stage === missed.from);
  if (kind)
    return {
      ...encorePotion(kind, { ...missed, from: undefined }, avoid, random),
      from: missed.from,
    };
  const [low, high] = stage.targets;
  const values = missed.values;
  for (let attempt = 0; attempt < 600; attempt++) {
    const target = brewAtRandom(values, stage, random);
    if (
      target === null ||
      target < low ||
      target > high ||
      target === missed.target ||
      values.includes(target) ||
      !(stage.fits?.(values, target) ?? true) ||
      !needsItsSpells(stage, values, target)
    )
      continue;
    return { ...missed, values: shuffle(random, values), target };
  }
  return createPotion(stage, { avoid: [...avoid, missed.target] }, random);
}

/** Six potions with the big cauldron last and no potion twice. */
export function createRound(stage: PotionStage, random: Random = Math.random): PotionPuzzle[] {
  const potions: PotionPuzzle[] = [];
  for (let index = 0; index < ROUND_LENGTH; index++) {
    const from = stage.mixed?.[index];
    const kind = potionStages.find((other) => other.stage === from) ?? stage;
    const potion = createPotion(
      kind,
      { big: index === ROUND_LENGTH - 1, avoid: potions.map((other) => other.target) },
      random,
    );
    potions.push(from ? { ...potion, from } : potion);
  }
  return potions;
}

/** Three stars for a potion brewed without a fizz, two after one fizz, one after more. */
export function potionStars(fizzles: number): 1 | 2 | 3 {
  return fizzles === 0 ? 3 : fizzles === 1 ? 2 : 1;
}

/** A potion brewed again after a fizzle wins back one star for the potion it came back for. */
export function mendedStars(missed: number, encore: number): number {
  return encore === 3 ? Math.min(3, missed + 1) : missed;
}

/** The round's stars from every potion's stars: one slip still earns three. */
export function roundStars(stars: readonly number[]): 1 | 2 | 3 {
  const total = stars.reduce((sum, value) => sum + value, 0);
  return total >= ROUND_LENGTH * 3 - 1 ? 3 : total >= ROUND_LENGTH * 2 ? 2 : 1;
}

export function isMastered(stars: readonly number[]): boolean {
  return roundStars(stars) >= 2;
}

/** Three perfect potions in a row start the rainbow fever: potions pay double coins. */
export const FEVER_STREAK = 3;

export interface Brew {
  readonly stars: number;
  /** Brewed without undoing a step: Olli adds a moon drop. */
  readonly moon: boolean;
  /** Brewed before the hourglass ran out. */
  readonly sparkle: boolean;
  readonly streak: number;
  readonly big: boolean;
}

/** Coins for one brewed potion. */
export function potionCoins(brew: Brew): number {
  const potion = brew.stars * 10 * (brew.big ? 2 : 1) * (brew.streak >= FEVER_STREAK ? 2 : 1);
  return potion + (brew.moon ? 10 : 0) + (brew.sparkle ? 15 : 0);
}

/** How long the hourglass runs for one potion: longer for more bottles. */
export const POTION_PACES = [
  { id: 'off', label: 'paceOff', base: 0, perBottle: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 20, perBottle: 12 },
  { id: 'normal', label: 'paceNormal', base: 10, perBottle: 8 },
  { id: 'fast', label: 'paceFast', base: 6, perBottle: 5 },
] as const;

export type PotionPace = (typeof POTION_PACES)[number]['id'];

export function hourglassSeconds(pace: PotionPace, bottles: number): number {
  const option = POTION_PACES.find((item) => item.id === pace)!;
  return option.base ? option.base + option.perBottle * bottles : 0;
}

export function parsePotionPace(value: unknown): PotionPace {
  return POTION_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}
