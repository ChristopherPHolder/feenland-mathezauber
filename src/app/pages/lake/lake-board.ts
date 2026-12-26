import { pick, type Random, shuffle } from '../../core/random';
import type { LakeSign } from './lake-levels';
import type { LakeBoard, LakeShape, LakePlan, LakeStage } from './lake-stages';

/** The child's lanterns are suns, the other side's are moons. */
export type Side = 0 | 1;
export const other = (side: Side): Side => (side === 0 ? 1 : 0);
export type Owner = Side | null;

/** The number two stones make. */
export function make(sign: LakeSign, a: number, b: number): number {
  if (sign === '+') return a + b;
  if (sign === '−') return Math.abs(a - b);
  return sign === '×' ? a * b : Math.max(a, b) / Math.min(a, b);
}
/** With minus and sharing the bigger number comes first. */
export const bigFirst = (sign: LakeSign): boolean => sign === '−' || sign === '÷';
/** The sum as it is written. */
export function sumOf(sign: LakeSign, a: number, b: number): readonly [number, number] {
  return bigFirst(sign) && b > a ? [b, a] : [a, b];
}

const lineCache = new Map<string, readonly (readonly number[])[]>();
/** Every row of `need` pads: across, down and slanted; every corner of three; or a square as well. */
export function linesOf({
  cols,
  rows,
  need,
  shape = 'row',
  rocks = [],
}: LakeBoard): readonly (readonly number[])[] {
  const key = `${cols} ${rows} ${need} ${shape} ${rocks.join()}`;
  const known = lineCache.get(key);
  if (known) return known;
  const lines: number[][] = [];
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++)
      for (const [dc, dr] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
      ]) {
        if (shape === 'corner') break;
        const endCol = col + dc * (need - 1);
        const endRow = row + dr * (need - 1);
        if (endCol < 0 || endCol >= cols || endRow >= rows) continue;
        lines.push(Array.from({ length: need }, (_, n) => (row + dr * n) * cols + col + dc * n));
      }
  if (shape !== 'row')
    for (let row = 0; row < rows - 1; row++)
      for (let col = 0; col < cols - 1; col++) {
        const pad = row * cols + col;
        const four = [pad, pad + 1, pad + cols, pad + cols + 1];
        if (shape === 'square') lines.push(four);
        else for (const out of four) lines.push(four.filter((one) => one !== out));
      }
  const free = lines.filter((line) => !line.some((pad) => rocks.includes(pad)));
  lineCache.set(key, free);
  return free;
}

/** What a finished line of pads looks like. */
export function shapeOf(line: readonly number[]): LakeShape {
  const [a, b, c] = line;
  if (b! - a! === c! - b!) return 'row';
  return line.length === 3 ? 'corner' : 'square';
}

/** The row this side has made, or null. */
export function wonLine(stage: LakeStage, owners: readonly Owner[], side: Side) {
  return linesOf(stage).find((line) => line.every((pad) => owners[pad] === side)) ?? null;
}
/** Whether anybody can still make a row here. */
export function isOpen(stage: LakeStage, owners: readonly Owner[]): boolean {
  return linesOf(stage).some(
    (line) => !(line.some((pad) => owners[pad] === 0) && line.some((pad) => owners[pad] === 1)),
  );
}

/** Which numbers can be made on this lake, with how many pairs of stones make each. */
export function numbersOf({ sign, stones }: LakePlan): ReadonlyMap<number, number> {
  const ways = new Map<number, number>();
  for (const a of stones[0])
    for (const b of stones[1]) {
      const value = make(sign, a, b);
      ways.set(value, (ways.get(value) ?? 0) + 1);
    }
  return ways;
}

/** What `pads` says where a rock lies: no sum ever makes it. */
export const ROCK = -1;

/**
 * The numbers on the pads. Every number that can be made is there about as often as the others,
 * those with more ways to make them first, and equal numbers keep apart where they can.
 */
export function dealPads(stage: LakeStage, plan: LakePlan, random: Random): readonly number[] {
  const { rocks = [] } = stage;
  const count = stage.cols * stage.rows - rocks.length;
  const ways = numbersOf(plan);
  const values: number[] = [];
  while (values.length < count) {
    const round = shuffle(random, [...ways.keys()]).sort((a, b) => ways.get(b)! - ways.get(a)!);
    // Which of the rarer numbers come is left to chance, so no two lakes are the same.
    const keep = Math.min(count - values.length, round.length);
    const sure = round.slice(0, Math.floor(keep / 2));
    const rest = shuffle(random, round.slice(sure.length)).slice(0, keep - sure.length);
    values.push(...sure, ...rest);
  }
  const deal = () => {
    const pads = shuffle(random, values);
    // In order, so each rock ends up on its own place.
    for (const rock of rocks) pads.splice(rock, 0, ROCK);
    return pads;
  };
  let best = deal();
  let least = twins(stage, best);
  for (let go = 0; go < 24 && least > 0; go++) {
    const next = deal();
    const close = twins(stage, next);
    if (close < least) [best, least] = [next, close];
  }
  return best;
}
/** How many neighbours carry the same number. */
function twins({ cols, rows }: LakeStage, pads: readonly number[]): number {
  let close = 0;
  pads.forEach((value, pad) => {
    if (value === ROCK) return;
    const col = pad % cols;
    const row = Math.floor(pad / cols);
    for (const [dc, dr] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, 1],
    ]) {
      const c = col + dc;
      const r = row + dr;
      if (c >= 0 && c < cols && r < rows && pads[r * cols + c] === value) close++;
    }
  });
  return close;
}

/** One lake in play. */
export interface Lake {
  readonly stage: LakeStage;
  readonly plan: LakePlan;
  readonly pads: readonly number[];
  readonly owners: readonly Owner[];
  /** The number each side's firefly sits on; null before its first flight. */
  readonly at: readonly [number | null, number | null];
  readonly turn: Side;
}

/** A turn: fly to a number and set the lantern on a pad with what the two make. */
export interface Move {
  readonly stone: number;
  readonly pad: number;
}

/** The number a side would make by flying to `stone`. */
export function made(lake: Lake, side: Side, stone: number): number {
  return make(lake.plan.sign, stone, lake.at[other(side)] ?? 0);
}
/** The free pads with this number. */
export function fitting(lake: Lake, value: number): readonly number[] {
  return lake.pads.flatMap((n, pad) => (n === value && lake.owners[pad] === null ? [pad] : []));
}
export function movesOf(lake: Lake, side: Side = lake.turn): readonly Move[] {
  return lake.plan.stones[side].flatMap((stone) =>
    fitting(lake, made(lake, side, stone)).map((pad) => ({ stone, pad })),
  );
}

/** A new lake. The side that waits already has its firefly on a number. */
export function openLake(
  stage: LakeStage,
  plan: LakePlan,
  turn: Side,
  random: Random = Math.random,
): Lake {
  const pads = dealPads(stage, plan, random);
  const waits = other(turn);
  const at: [number | null, number | null] = [null, null];
  const lake: Lake = { stage, plan, pads, owners: pads.map(() => null), at, turn };
  // Never one that leaves the other side with hardly anything to choose from.
  const stones = shuffle(random, plan.stones[waits]);
  const roomy = (stone: number) => {
    const next: [number | null, number | null] = [null, null];
    next[waits] = stone;
    return new Set(movesOf({ ...lake, at: next }).map((move) => move.stone)).size;
  };
  const most = Math.max(...stones.map(roomy));
  at[waits] = pick(
    random,
    stones.filter((stone) => roomy(stone) >= most - 1),
  );
  return { ...lake, at };
}

/** The lantern lies there, and it is the other side's turn. */
export function play(lake: Lake, { stone, pad }: Move): Lake {
  const { turn } = lake;
  const at: [number | null, number | null] = [...lake.at];
  at[turn] = stone;
  return {
    ...lake,
    at,
    owners: lake.owners.map((owner, index) => (index === pad ? turn : owner)),
    turn: other(turn),
  };
}

/**
 * When nothing fits any more, the wind blows the other firefly on to the number with the most
 * to choose from. Null when there is no need.
 */
export function wind(lake: Lake): Lake | null {
  if (movesOf(lake).length) return null;
  const waits = other(lake.turn);
  let best: Lake | null = null;
  let most = 0;
  for (const stone of lake.plan.stones[waits]) {
    const at: [number | null, number | null] = [...lake.at];
    at[waits] = stone;
    const next = { ...lake, at };
    const moves = movesOf(next).length;
    if (moves > most) [best, most] = [next, moves];
  }
  return best;
}

export type LakeEnd =
  | { readonly winner: Side; readonly line: readonly number[] }
  | { readonly winner: null };
/** How the lake ended, or null while it goes on. */
export function endOf(lake: Lake): LakeEnd | null {
  for (const side of [0, 1] as const) {
    const line = wonLine(lake.stage, lake.owners, side);
    if (line) return { winner: side, line };
  }
  return isOpen(lake.stage, lake.owners) ? null : { winner: null };
}
