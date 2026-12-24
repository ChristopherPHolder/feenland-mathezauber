import { quickSum, type QuickSum, type SumKind, type Tier } from '../../core/facts/quick-sums';
import type { Random } from '../../core/random';

/**
 * Play together: two children on one device pull a rope over a puddle, each with sums of their
 * own. Pure rules: the page owns the clock and the scene only draws.
 *
 * It is fair without anyone noticing: a pull is worth more for a child who needs longer for
 * their sums, measured by their own pace so far. So a round is won by who is quick and careful
 * *for them*, not by who is older.
 */
export type TugMode = 'rivals' | 'team';
/** The left or the right of the screen. */
export type Seat = 0 | 1;
export const SEATS: readonly Seat[] = [0, 1];

/** The kinds of sums on offer, from easy to hard, with the example the setup shows. */
export const TUG_SUMS: readonly {
  readonly kind: SumKind;
  readonly example: string;
  /** Seconds a child at home in these sums needs for one: where their own pace starts. */
  readonly par: number;
}[] = [
  { kind: 'add10', example: '3 + 4', par: 4 },
  { kind: 'take10', example: '9 − 4', par: 4.5 },
  { kind: 'plusMinus20', example: '8 + 5', par: 5.5 },
  { kind: 'missing', example: '7 + ? = 12', par: 6.5 },
  { kind: 'tens100', example: '34 + 20', par: 6 },
  { kind: 'times', example: '5 × 6', par: 5.5 },
  { kind: 'plus100', example: '47 + 28', par: 9 },
  { kind: 'tables', example: '7 × 8', par: 7 },
  { kind: 'share', example: '42 ÷ 7', par: 7 },
];
export const sumsOf = (kind: SumKind) => TUG_SUMS.find((sums) => sums.kind === kind) ?? TUG_SUMS[0];

/** Rounds to win a match. */
export const TO_WIN = 2;
/** A right answer stays on show this long before the next sum. */
export const SHOW_SECONDS = 0.45;
/** What a slip costs, longer for each one on the same sum: tapping at random never pays. */
export const SLIP_SECONDS = [1.2, 1.8, 2.4] as const;
/** How much of a pull is left after a slip on that sum. */
const AFTER_SLIP = 0.35;
/** One pull of a child at `REFERENCE` seconds a sum, of the way from the middle to the puddle. */
const PULL = 0.15;
const REFERENCE = 5;
/** Who is close to the puddle digs their heels in, so a round turns round more often. */
const HEELS = 0.35;
/** The mud gets slippery: the pulls grow with the round, so none goes on for ever. */
const SLIPPERY = 45;
/** Two right answers of the two children this close together are one big heave. */
export const TOGETHER_SECONDS = 3;
const TOGETHER_BONUS = 0.5;
/** Grumble's strength against what the two children pull together, round by round. */
const GRUMBLE = [1.2, 1.28, 1.32] as const;
/** With one child away for a moment nobody can pull together, and Grumble goes easy. */
const ALONE = 0.55;
/** Slips make Grumble go easier, down to this much: tapping at random still loses. */
const COUNTED_ON = 0.7;
/** Grumble pulls in heaves: some rest, a big breath, and then a pull. */
export const HEAVE = { every: 9, breath: 5.5, pull: 7 } as const;
const HEAVE_REST = 0.55;
const RECENT = 6;

export interface TugSide {
  readonly kind: SumKind;
  readonly tier: Tier;
  readonly sum: QuickSum;
  /** Wrong choices already tried on this sum. */
  readonly struck: readonly number[];
  /** When this sum came up, and until when the side cannot answer, in seconds of the round. */
  readonly askedAt: number;
  readonly waitUntil: number;
  /** Seconds this child needs for a sum, on average so far. */
  readonly pace: number;
  /** The share of sums solved without a slip, lately. */
  readonly clean: number;
  /** Sums solved in the whole match. */
  readonly right: number;
  /** First tries in a row, and the longest such row. */
  readonly row: number;
  readonly best: number;
  /** Slips in the whole match, for the scene. */
  readonly slips: number;
  /** When the last pull came, for pulling together. */
  readonly pulledAt: number;
  readonly recent: readonly string[];
}

export interface Tug {
  readonly mode: TugMode;
  readonly sides: readonly [TugSide, TugSide];
  /**
   * Where the rope stands: 0 in the middle, −1 when the left child (or the team) has won, 1
   * when the right child (or Grumble) has.
   */
  readonly rope: number;
  /** Seconds into this round. */
  readonly time: number;
  /** Rounds won: by the left child or the team, and by the right child or Grumble. */
  readonly wins: readonly [number, number];
  /** Who won this round, once it is over: 0 the left child or the team, 1 the other end. */
  readonly winner: Seat | null;
  /** Big heaves of both children at once, for the scene. */
  readonly together: number;
}

export interface SeatSetup {
  readonly kind: SumKind;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** How much one pull of a child at this pace is worth. */
const weight = (pace: number) => clamp(pace / REFERENCE, 0.4, 2.6);
const slippery = (time: number) => 1 + (time / SLIPPERY) ** 1.6;

function side(kind: SumKind, random: Random): TugSide {
  const sum = quickSum(kind, 0, random);
  return {
    kind,
    tier: 0,
    sum,
    struck: [],
    askedAt: 0,
    waitUntil: 0,
    pace: sumsOf(kind).par,
    clean: 0.9,
    right: 0,
    row: 0,
    best: 0,
    slips: 0,
    pulledAt: -100,
    recent: [sum.key],
  };
}

export function startTug(
  mode: TugMode,
  seats: readonly [SeatSetup, SeatSetup],
  random: Random = Math.random,
): Tug {
  return {
    mode,
    sides: [side(seats[0].kind, random), side(seats[1].kind, random)],
    rope: 0,
    time: 0,
    wins: [0, 0],
    winner: null,
    together: 0,
  };
}

/** The match is over: somebody has the rounds it takes. */
export const matchOver = (tug: Tug) => tug.wins.some((wins) => wins >= TO_WIN);

/** The next round: the rope back in the middle, fresh sums, each child's pace and step kept. */
export function nextRound(tug: Tug, random: Random = Math.random): Tug {
  const fresh = (one: TugSide): TugSide => ({
    ...ask(one, random),
    askedAt: 0,
    waitUntil: 0,
    pulledAt: -100,
  });
  return {
    ...tug,
    sides: [fresh(tug.sides[0]), fresh(tug.sides[1])],
    rope: 0,
    time: 0,
    winner: null,
  };
}

function ask(one: TugSide, random: Random): TugSide {
  const sum = quickSum(one.kind, one.tier, random, one.recent);
  return { ...one, sum, struck: [], recent: [...one.recent, sum.key].slice(-RECENT) };
}

/** Whether a side may answer right now. */
export const mayAnswer = (tug: Tug, seat: Seat) =>
  tug.winner === null && tug.time >= tug.sides[seat].waitUntil;

/** What Grumble is up to: resting on the rope, breathing in, or heaving. */
export type Grumbling = 'rest' | 'breath' | 'heave';
export function grumbling(time: number): Grumbling {
  const into = time % HEAVE.every;
  return into >= HEAVE.pull ? 'heave' : into >= HEAVE.breath ? 'breath' : 'rest';
}

/** What one child pulls per second right now, as far as Grumble can tell. */
function strength({ pace, askedAt, clean }: TugSide, time: number): number {
  // Who sits a while over a sum, or went for a drink, is not counted on meanwhile.
  const now = Math.max(pace, time - askedAt);
  const worth = Math.max(COUNTED_ON, AFTER_SLIP + (1 - AFTER_SLIP) * clean);
  return (PULL * weight(pace) * worth) / (now + SHOW_SECONDS);
}

/** Grumble's pull per second: a share of what these two children pull, in heaves. */
function grumblePull(tug: Tug): number {
  const { sides, time } = tug;
  const alone = sides.some(({ pace, askedAt }) => time - askedAt > Math.min(2 * pace + 2, 14));
  const joint = (strength(sides[0], time) + strength(sides[1], time)) * (alone ? ALONE : 1);
  const round = Math.min(GRUMBLE.length - 1, tug.wins[0] + tug.wins[1]);
  const now = grumbling(time);
  const { every, breath, pull } = HEAVE;
  const heave = (every - breath * HEAVE_REST) / (every - pull);
  const effort = now === 'rest' ? HEAVE_REST : now === 'breath' ? 0 : heave;
  return joint * GRUMBLE[round] * effort * slippery(time);
}

function moved(tug: Tug, by: number): Tug {
  const rope = clamp(tug.rope + by, -1, 1);
  if (Math.abs(rope) < 0.999) return { ...tug, rope };
  const winner: Seat = rope < 0 ? 0 : 1;
  const wins: [number, number] = [tug.wins[0], tug.wins[1]];
  wins[winner]++;
  return { ...tug, rope: Math.sign(rope), winner, wins };
}

/** Lets `seconds` pass. */
export function pass(tug: Tug, seconds: number): Tug {
  if (tug.winner !== null) return tug;
  const next = { ...tug, time: tug.time + seconds };
  return tug.mode === 'team' ? moved(next, grumblePull(tug) * seconds) : next;
}

/** A child taps a choice. Taps while their side waits, and on a struck choice, do nothing. */
export function answerTug(tug: Tug, seat: Seat, value: number, random: Random = Math.random): Tug {
  const one = tug.sides[seat];
  if (!mayAnswer(tug, seat) || one.struck.includes(value)) return tug;
  const put = (changed: TugSide): Tug['sides'] =>
    seat === 0 ? [changed, tug.sides[1]] : [tug.sides[0], changed];

  if (value !== one.sum.answer) {
    const wait = SLIP_SECONDS[Math.min(one.struck.length, SLIP_SECONDS.length - 1)];
    return {
      ...tug,
      sides: put({
        ...one,
        struck: [...one.struck, value],
        waitUntil: tug.time + wait,
        slips: one.slips + 1,
        row: 0,
        tier: Math.max(0, one.tier - (one.struck.length ? 0 : 1)) as Tier,
      }),
    };
  }

  const clean = !one.struck.length;
  const took = clamp(tug.time - one.askedAt, 0.6, 25);
  const row = clean ? one.row + 1 : 0;
  // Every third first try in a row that kept their own pace is a step up.
  const up = clean && row % 3 === 0 && took <= one.pace * 1.15 && one.tier < 2;
  const share = Math.max(0.25, 1 / (one.right + 1.5));
  const solved: TugSide = {
    ...one,
    tier: (up ? one.tier + 1 : one.tier) as Tier,
    pace: one.pace + (took - one.pace) * share,
    clean: one.clean + ((clean ? 1 : 0) - one.clean) * 0.2,
    right: one.right + 1,
    row,
    best: Math.max(one.best, row),
    pulledAt: tug.time,
    askedAt: tug.time + SHOW_SECONDS,
    waitUntil: tug.time + SHOW_SECONDS,
  };
  const other = tug.sides[seat === 0 ? 1 : 0];
  const together = tug.mode === 'team' && tug.time - other.pulledAt <= TOGETHER_SECONDS;
  const toLeft = tug.mode === 'team' || seat === 0;
  const behind = Math.max(0, toLeft ? tug.rope : -tug.rope);
  const pull =
    PULL *
    (1 + HEELS * behind) *
    weight(one.pace) *
    (clean ? 1 : AFTER_SLIP) *
    slippery(tug.time) *
    (together ? 1 + TOGETHER_BONUS : 1);
  return moved(
    {
      ...tug,
      sides: put(ask(solved, random)),
      together: tug.together + (together ? 1 : 0),
    },
    toLeft ? -pull : pull,
  );
}
