import type { Random } from '../../core/random';
import {
  endOf,
  fitting,
  type Lake,
  type LakeEnd,
  made,
  openLake,
  other,
  play,
  type Side,
  sumOf,
  wind,
} from './lake-board';
import { finishes, type Rival } from './lake-mind';
import { lakeBoard, type LakeStage } from './lake-stages';

/** A whole match: up to three lakes on one level. Pure rules; the page owns the clock. */
export interface Match {
  readonly stage: LakeStage;
  /** Which lake of the match, from 0. */
  readonly index: number;
  readonly lake: Lake;
  readonly wins: readonly [number, number];
  /** The number the firefly whose turn it is has flown to. */
  readonly picked: number | null;
  /** Pads that do not fit the sum on show. Another number, another sum: then they are free again. */
  readonly struck: readonly number[];
  /** A pad did not fit this turn, whatever the sum was: the first-try point is gone. */
  readonly slipped: boolean;
  readonly end: LakeEnd | null;
  /** The wind has just blown the other firefly on. */
  readonly windy: boolean;
  readonly last: { readonly pad: number; readonly side: Side } | null;
  /** Counters for the scene: lanterns set, and pads that did not fit. */
  readonly placed: number;
  readonly slips: number;
  readonly slipPad: number | null;
  /** The child's lanterns: whether each found its pad the first time. */
  readonly results: readonly boolean[];
  /** Lanterns set while the candle was burning. */
  readonly sparks: number;
  readonly score: number;
}

const settle = (lake: Lake): { lake: Lake; windy: boolean } => {
  const blown = wind(lake);
  return blown ? { lake: blown, windy: true } : { lake, windy: false };
};
const freshLake = (stage: LakeStage, index: number, random: Random) =>
  openLake(lakeBoard(stage, index), stage.plans[index]!, (index % 2) as Side, random);

export function startMatch(stage: LakeStage, random: Random = Math.random): Match {
  return {
    stage,
    index: 0,
    ...settle(freshLake(stage, 0, random)),
    wins: [0, 0],
    picked: null,
    struck: [],
    slipped: false,
    end: null,
    last: null,
    placed: 0,
    slips: 0,
    slipPad: null,
    results: [],
    sparks: 0,
    score: 0,
  };
}

/** The firefly flies to a number; it may think again until its lantern is set. */
export function fly(match: Match, stone: number): Match {
  const { lake, end } = match;
  if (end || !lake.plan.stones[lake.turn].includes(stone)) return match;
  const struck = stone === match.picked ? match.struck : [];
  return { ...match, picked: stone, struck, windy: false };
}

/** What the two fireflies' numbers make now, or null before the flight. */
export const target = ({ lake, picked }: Match): number | null =>
  picked === null ? null : made(lake, lake.turn, picked);
/** The sum on show, with the bigger number first for minus. */
export function shownSum({ lake, picked }: Match): readonly [number, number] | null {
  const waits = lake.at[other(lake.turn)];
  return picked === null || waits === null ? null : sumOf(lake.plan.sign, picked, waits);
}
/** Every pad with this number is lit: the firefly has to fly on. */
export const allLit = (match: Match): boolean => {
  const value = target(match);
  return value !== null && fitting(match.lake, value).length === 0;
};
/** The sum as the fact memory writes it. */
export function sumText(match: Match): string {
  const sum = shownSum(match);
  return sum ? `${sum[0]} ${match.lake.plan.sign} ${sum[1]}` : '';
}

export const POINTS = { lantern: 10, firstTry: 5, spark: 5 } as const;
/** What a lake is worth against each of them. */
export const LAKE_POINTS: Readonly<Record<Rival, number>> = { frog: 20, otter: 30, owl: 40 };

export type Attempt = 'none' | 'right' | 'wrong';
export interface SetOptions {
  /** The child plays for points on this turn; not when it is the rival's, or a friend is there. */
  readonly counts: boolean;
  readonly inTime?: boolean;
  /** Points for winning the lake with this lantern. */
  readonly prize?: number;
}

/** The lantern goes on this pad, if it fits. */
export function setLantern(
  match: Match,
  pad: number,
  { counts, inTime = false, prize = 0 }: SetOptions,
): { match: Match; attempt: Attempt } {
  const { lake, picked, struck, end } = match;
  if (end || picked === null || lake.owners[pad] !== null || struck.includes(pad))
    return { match, attempt: 'none' };
  if (lake.pads[pad] !== target(match))
    return {
      match: {
        ...match,
        struck: [...struck, pad],
        slipped: true,
        slips: match.slips + 1,
        slipPad: pad,
      },
      attempt: 'wrong',
    };
  const side = lake.turn;
  const next = play(lake, { stone: picked, pad });
  const over = endOf(next);
  const wins: [number, number] = [...match.wins];
  if (over && over.winner !== null) wins[over.winner]++;
  const first = !match.slipped;
  const gain =
    POINTS.lantern +
    (first ? POINTS.firstTry : 0) +
    (inTime ? POINTS.spark : 0) +
    (over?.winner === side ? prize : 0);
  return {
    match: {
      ...match,
      ...(over ? { lake: next, windy: false } : settle(next)),
      wins,
      picked: null,
      struck: [],
      slipped: false,
      end: over,
      last: { pad, side },
      placed: match.placed + 1,
      ...(counts
        ? {
            results: [...match.results, first],
            sparks: match.sparks + (inTime ? 1 : 0),
            score: match.score + gain,
          }
        : {}),
    },
    attempt: 'right',
  };
}

/** Nobody can catch up any more, or that was the last lake. */
export function matchOver({ stage, index, wins, end }: Match): boolean {
  const most = stage.plans.length;
  return !!end && (index + 1 >= most || Math.max(...wins) > most / 2);
}
export function nextLake(match: Match, random: Random = Math.random): Match {
  if (!match.end || matchOver(match)) return match;
  const index = match.index + 1;
  return {
    ...match,
    index,
    ...settle(freshLake(match.stage, index, random)),
    picked: null,
    struck: [],
    slipped: false,
    end: null,
    last: null,
    slipPad: null,
  };
}

/** Whether the other side could finish a row on its next turn, wherever its firefly may sit. */
export function inDanger({ lake }: Match, side: Side): boolean {
  return lake.owners.some((owner, pad) => owner === null && finishes(lake, other(side), pad));
}

/** Nearly every pad right the first time. */
export const FEW_SLIPS = 0.8;
export function matchStars(results: readonly boolean[], won: boolean): 1 | 2 | 3 {
  const sure = results.length > 0 && results.filter(Boolean).length / results.length >= FEW_SLIPS;
  return sure && won ? 3 : sure || won ? 2 : 1;
}
/** A level is mastered by its sums, whoever wins; the last one asks for three stars. */
export function isMastered(stage: LakeStage, results: readonly boolean[], stars: number): boolean {
  if (stage.stage === 11) return stars === 3;
  return results.length > 0 && results.filter(Boolean).length / results.length >= FEW_SLIPS;
}

export const LAKE_PACES = [
  { id: 'off', label: 'paceOff', seconds: 0 },
  { id: 'relaxed', label: 'paceRelaxed', seconds: 45 },
  { id: 'normal', label: 'paceNormal', seconds: 28 },
  { id: 'fast', label: 'paceFast', seconds: 16 },
] as const;
export type LakePace = (typeof LAKE_PACES)[number]['id'];
export const paceSeconds = (pace: LakePace): number =>
  LAKE_PACES.find(({ id }) => id === pace)?.seconds ?? 0;
export function parseLakePace(value: unknown): LakePace {
  return LAKE_PACES.find(({ id }) => id === value)?.id ?? 'off';
}
