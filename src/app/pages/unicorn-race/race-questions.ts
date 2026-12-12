import type { Level, Translate } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
export type RaceSkill =
  | 'bonds10'
  | 'plus10'
  | 'minus10'
  | 'plusMinus20'
  | 'crossTen'
  | 'doubles'
  | 'plusMinus100'
  | 'twoDigit'
  | 'twoDigitCarry'
  | 'easyTimes'
  | 'times34'
  | 'times6789'
  | 'missingFactor'
  | 'missingAddend'
  | 'hardTimes'
  | 'halves'
  | 'shareEasy'
  | 'shareHard'
  | 'mixed'
  | 'bigTimes'
  | 'bigMix'
  | 'grandMix';
/** How a race is run: against three friends, chasing one thief, or beating your own shadow. */
export type RaceMode = 'race' | 'chase' | 'shadow';
/** Five cups of three races each; every cup has its own scenery. */
export type RaceCup = 'meadow' | 'sky' | 'star' | 'castle' | 'rainbow';
export const raceCups: readonly RaceCup[] = ['meadow', 'sky', 'star', 'castle', 'rainbow'];
/** A track: one piece of maths with its own name and scenery, run in six heats. */
export interface RaceTrack {
  readonly stage: RaceLevel;
  readonly cup: RaceCup;
  readonly skill: RaceSkill;
  readonly example: string;
  /** Track units at the middle heat; heats scale it. */
  readonly length: number;
  /**
   * Eases the rivals and the shadow's par for maths that is slower to answer than the rest of
   * its cup, so the race stays a coin flip at Normal. 1 when left out.
   */
  readonly ease?: number;
}
export type HeatNumber = 1 | 2 | 3 | 4 | 5 | 6;
export const heatNumbers: readonly HeatNumber[] = [1, 2, 3, 4, 5, 6];
export type Sky = 'day' | 'dusk' | 'night';
/**
 * Every track is run in six heats that get longer and quicker and turn from day to night:
 * a warm-up race, a key chase, a shadow run, a big race, a night chase and the cup final.
 */
export interface Heat {
  readonly heat: HeatNumber;
  readonly mode: RaceMode;
  /** Multiplies the track length. */
  readonly scale: number;
  /** Multiplies the rivals' speed. */
  readonly rivals: number;
  /** Chases: Storm's head start as a fraction of the track. */
  readonly headStart?: number;
  readonly sky: Sky;
  readonly final?: boolean;
}
export const heats: readonly Heat[] = [
  { heat: 1, mode: 'race', scale: 0.75, rivals: 0.85, sky: 'day' },
  { heat: 2, mode: 'chase', scale: 0.9, rivals: 1, headStart: 0.15, sky: 'day' },
  { heat: 3, mode: 'shadow', scale: 1, rivals: 1, sky: 'dusk' },
  { heat: 4, mode: 'race', scale: 1.05, rivals: 1.05, sky: 'dusk' },
  { heat: 5, mode: 'chase', scale: 1.1, rivals: 1.06, headStart: 0.2, sky: 'night' },
  { heat: 6, mode: 'race', scale: 1.2, rivals: 1.1, sky: 'night', final: true },
];
export const TOTAL_HEATS = heats.length;
/** Seconds per track unit the shadow needs at par; harder sums take longer. */
export const PAR_PER_UNIT: Readonly<Record<RaceCup, number>> = {
  meadow: 0.32,
  sky: 0.37,
  star: 0.38,
  castle: 0.39,
  rainbow: 0.37,
};
/**
 * Every race opens with a trot that builds into a gallop, which costs about as long as this many
 * extra track units. Par counts it, so a short warm-up and a long final ask for the same pace:
 * without it a child's time over par would look a tenth worse on heat 1 than on heat 6.
 */
const PAR_RUN_UP = 30;
/**
 * The time the reference child (about 4 s a sum, 85% right) is given for a heat. It is the
 * shadow's time at the middle heat, as it always was, and scaled for the run-up on the others.
 */
function parFor(track: RaceTrack, length: number): number {
  const middle = (track.length * PAR_PER_UNIT[track.cup]) / (track.ease ?? 1);
  return Math.round((middle * (length + PAR_RUN_UP)) / (track.length + PAR_RUN_UP)) * 1000;
}
/** One heat of one track, with everything the engine and the scene need. */
export interface RaceStage {
  readonly stage: RaceLevel;
  readonly heat: HeatNumber;
  readonly cup: RaceCup;
  readonly mode: RaceMode;
  readonly skill: RaceSkill;
  readonly example: string;
  /** Track units; a longer track makes a longer race. */
  readonly length: number;
  /** Multiplies the rivals' speed. */
  readonly rivals: number;
  readonly headStart: number;
  readonly sky: Sky;
  /**
   * The time the reference child needs for this heat. Shadow races run it until the child sets a
   * faster best, and every race measures the child's form against it.
   */
  readonly parMs: number;
  /** A cup final: only a win masters it. */
  readonly final?: boolean;
}
/** Track numbers are saved with results, so a track keeps its number when the list grows. */
export type RaceLevel =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20
  | 21
  | 22;
export interface RaceQuestion {
  readonly text: string;
  readonly answer: number;
  /** Four choices in display order; exactly one equals `answer`. */
  readonly choices: readonly number[];
}
export const CHOICES = 4;
/**
 * Every track in play order, easiest first, cup by cup. Tracks 1 to 15 are the original five
 * cups; 16 to 19 filled the gaps: bonds to ten, crossing ten, the big times tables and carrying;
 * 20 to 22 brought halving and sharing. Track numbers are saved, so a track keeps its number when
 * its maths changes.
 */
export const raceTracks: readonly RaceTrack[] = [
  { stage: 16, cup: 'meadow', skill: 'bonds10', example: '6 + ? = 10', length: 200 },
  { stage: 1, cup: 'meadow', skill: 'plus10', example: '3 + 4', length: 200 },
  { stage: 2, cup: 'meadow', skill: 'minus10', example: '9 − 4', length: 200 },
  { stage: 3, cup: 'meadow', skill: 'plusMinus20', example: '15 − 7', length: 210 },
  { stage: 4, cup: 'sky', skill: 'doubles', example: '7 + 7', length: 220 },
  { stage: 20, cup: 'sky', skill: 'halves', example: 'half of 18', length: 220 },
  { stage: 17, cup: 'sky', skill: 'crossTen', example: '8 + 5', length: 220 },
  { stage: 5, cup: 'sky', skill: 'plusMinus100', example: '48 + 30', length: 220 },
  { stage: 6, cup: 'sky', skill: 'twoDigit', example: '34 + 25', length: 220 },
  { stage: 7, cup: 'star', skill: 'easyTimes', example: '5 × 4', length: 200 },
  { stage: 8, cup: 'star', skill: 'times34', example: '4 × 6', length: 200 },
  { stage: 21, cup: 'star', skill: 'shareEasy', example: '35 ÷ 5', length: 200 },
  { stage: 9, cup: 'star', skill: 'missingFactor', example: '5 × ? = 20', length: 200 },
  { stage: 18, cup: 'star', skill: 'times6789', example: '7 × 8', length: 200 },
  { stage: 10, cup: 'castle', skill: 'missingAddend', example: '7 + ? = 12', length: 200 },
  // The hard tables to 9 × 9 with hidden factors are a little slower than the castle's sums.
  { stage: 11, cup: 'castle', skill: 'hardTimes', example: '7 × 8', length: 190, ease: 0.93 },
  { stage: 19, cup: 'castle', skill: 'twoDigitCarry', example: '37 + 25', length: 200 },
  // Sharing by 3 to 9 takes a child about a sixth longer than the castle's other sums.
  { stage: 22, cup: 'castle', skill: 'shareHard', example: '42 ÷ 6', length: 185, ease: 0.9 },
  { stage: 12, cup: 'castle', skill: 'mixed', example: '6 × 4', length: 200 },
  // The rainbow cup is the top of the race: every table to 10 × 10, carrying, sharing by every
  // row and filling up to a whole ten, so it is harder than the castle cup before it.
  { stage: 13, cup: 'rainbow', skill: 'bigTimes', example: '8 × 7', length: 210 },
  { stage: 14, cup: 'rainbow', skill: 'bigMix', example: '46 + ? = 80', length: 210 },
  { stage: 15, cup: 'rainbow', skill: 'grandMix', example: '63 ÷ 9', length: 220 },
];
/** The heat of a track, with its length, rivals and sky worked out. */
export function stageFor(track: RaceTrack, heat: HeatNumber): RaceStage {
  const config = heats.find((entry) => entry.heat === heat) ?? heats[0];
  const length = Math.round(track.length * config.scale);
  const ease = track.ease ?? 1;
  return {
    stage: track.stage,
    heat,
    cup: track.cup,
    mode: config.mode,
    skill: track.skill,
    example: track.example,
    length,
    rivals: config.rivals * ease,
    headStart: config.headStart ?? 0,
    sky: config.sky,
    parMs: parFor(track, length),
    ...(config.final ? { final: true } : {}),
  };
}
/** Every track at its middle heat, for anything that only needs the maths and the cup. */
export const raceStages: readonly RaceStage[] = raceTracks.map((track) => stageFor(track, 3));
export const TOTAL_STAGES = raceTracks.length;
/** Every track number, in play order. */
export const raceLevels: readonly RaceLevel[] = raceTracks.map((track) => track.stage);
/** Where a track sits in play order, from 1. */
export function trackPosition(level: RaceLevel): number {
  return raceLevels.indexOf(level) + 1;
}
/** The track after this one in play order, if there is one. */
export function trackAfter(level: RaceLevel): RaceLevel | undefined {
  return raceLevels[raceLevels.indexOf(level) + 1];
}
/** Tracks a cup needs finished before Lumi gets its keepsake. */
export const KEEPSAKE_TRACKS = 3;
/** Topic of each cup for the games hub. */
export const cupGroup: Readonly<Record<RaceCup, MessageKey>> = {
  meadow: 'raceGroupMeadow',
  sky: 'raceGroupSky',
  star: 'raceGroupStar',
  castle: 'raceGroupCastle',
  rainbow: 'raceGroupRainbow',
};
export function cupTracks(cup: RaceCup): readonly RaceTrack[] {
  return raceTracks.filter((track) => track.cup === cup);
}
/** Every race is open from the start; stars only reward where you finish. */
export const raceLevelEntries: readonly Level[] = raceTracks.map((config) => ({
  id: `unicorn-race-${config.stage}`,
  example: (t: Translate) =>
    raceSumText(config.example, (n) => t('raceHalfOf', { n }), t('divide')),
  title: `race${config.stage}` as MessageKey,
  description: `race${config.stage}Help` as MessageKey,
  skills: ['fluency', config.skill],
  format: 'unicorn-race',
  group: cupGroup[config.cup],
}));
/** Halves are written in words, so the screen shows them in the child's language. */
const HALF_OF = /^half of (\d+)/;
/**
 * The question or example as shown: `half of 18` becomes `halfOf('18')`, and ÷ becomes the
 * division sign the child's school writes (German and French use `:`).
 */
export function raceSumText(text: string, halfOf: (n: string) => string, divide = '÷'): string {
  return text.replace(HALF_OF, (_, n: string) => halfOf(n)).replace('÷', divide);
}
export function raceTrack(id: string | null | undefined): RaceTrack | undefined {
  const match = /^unicorn-race-(\d{1,2})$/.exec(id ?? '');
  return match ? raceTracks.find((track) => track.stage === Number(match[1])) : undefined;
}
/** The track's middle heat, for callers that only need the maths and the example. */
export function raceStage(id: string | null | undefined): RaceStage | undefined {
  const track = raceTrack(id);
  return track ? stageFor(track, 3) : undefined;
}
type Random = () => number;
const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
const pick = <T>(random: Random, items: readonly T[]): T => items[int(random, 0, items.length - 1)];
interface Fact {
  readonly text: string;
  readonly answer: number;
}
function plus(random: Random, max: number): Fact {
  const answer = int(random, 2, max);
  const a = int(random, 1, answer - 1);
  return { text: `${a} + ${answer - a}`, answer };
}
function minus(random: Random, max: number): Fact {
  const a = int(random, 2, max);
  const b = int(random, 1, a - 1);
  return { text: `${a} − ${b}`, answer: a - b };
}
/** Bonds to ten: the missing part that makes 10, like 6 + ? = 10. */
function bonds10(random: Random): Fact {
  const a = int(random, 1, 9);
  return random() < 0.5
    ? { text: `${a} + ? = 10`, answer: 10 - a }
    : { text: `? + ${a} = 10`, answer: 10 - a };
}
/** Adding or taking away across ten within 20: 8 + 5 or 13 − 6. */
function crossTen(random: Random): Fact {
  const a = int(random, 2, 9);
  const b = int(random, 11 - a, 9);
  return random() < 0.5
    ? { text: `${a} + ${b}`, answer: a + b }
    : { text: `${a + b} − ${b}`, answer: a };
}
/** Two two-digit numbers where the ones cross a ten: 37 + 25 or 62 − 28. */
function twoDigitCarry(random: Random): Fact {
  const onesA = int(random, 2, 9);
  const onesB = int(random, 11 - onesA, 9);
  if (random() < 0.5) {
    const tensA = int(random, 1, 6);
    const tensB = int(random, 1, 8 - tensA);
    const a = tensA * 10 + onesA;
    const b = tensB * 10 + onesB;
    return { text: `${a} + ${b}`, answer: a + b };
  }
  const sum = int(random, 3, 9) * 10 + ((onesA + onesB) % 10);
  const b = int(random, 1, Math.floor(sum / 10) - 2) * 10 + onesB;
  return { text: `${sum} − ${b}`, answer: sum - b };
}
/** Doubles up to 10 + 10 and the near doubles beside them, the backbone of mental adding. */
function doubles(random: Random): Fact {
  const a = int(random, 2, 10);
  const roll = random();
  if (roll < 0.5 || a === 10) return { text: `${a} + ${a}`, answer: a + a };
  const b = roll < 0.75 ? a + 1 : a - 1;
  return random() < 0.5
    ? { text: `${a} + ${b}`, answer: a + b }
    : { text: `${b} + ${a}`, answer: a + b };
}
/** Sums to 100 stay mental: whole tens, or a one-digit step that may cross a ten. */
function plusTens(random: Random): Fact {
  if (random() < 0.5) {
    const a = int(random, 1, 8) * 10;
    const b = int(random, 1, 9 - a / 10) * 10;
    return { text: `${a} + ${b}`, answer: a + b };
  }
  const a = int(random, 11, 89);
  const b = int(random, 2, 9);
  return a + b > 100 ? plusTens(random) : { text: `${a} + ${b}`, answer: a + b };
}
function minusTens(random: Random): Fact {
  if (random() < 0.5) {
    const a = int(random, 2, 9) * 10;
    const b = int(random, 1, a / 10 - 1) * 10;
    return { text: `${a} − ${b}`, answer: a - b };
  }
  const a = int(random, 12, 99);
  const b = int(random, 2, 9);
  return { text: `${a} − ${b}`, answer: a - b };
}
/** Two two-digit numbers, tens and ones separately, without carrying or borrowing. */
function twoDigit(random: Random): Fact {
  if (random() < 0.5) {
    const tensA = int(random, 1, 7);
    const tensB = int(random, 1, 9 - tensA);
    const onesA = int(random, 1, 8);
    const onesB = int(random, 1, 9 - onesA);
    const a = tensA * 10 + onesA;
    const b = tensB * 10 + onesB;
    return { text: `${a} + ${b}`, answer: a + b };
  }
  const tensA = int(random, 3, 9);
  const tensB = int(random, 1, tensA - 1);
  const onesA = int(random, 2, 9);
  const onesB = int(random, 1, onesA - 1);
  const a = tensA * 10 + onesA;
  const b = tensB * 10 + onesB;
  return { text: `${a} − ${b}`, answer: a - b };
}
function times(
  random: Random,
  rows: readonly number[],
  maxProduct: number,
  others: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10],
): Fact {
  const row = pick(random, rows);
  const other = pick(
    random,
    others.filter((candidate) => candidate * row <= maxProduct),
  );
  return random() < 0.5
    ? { text: `${row} × ${other}`, answer: row * other }
    : { text: `${other} × ${row}`, answer: row * other };
}
/** One factor is hidden: 5 × ? = 20. The answer is the missing factor. */
function missingFactor(random: Random): Fact {
  const row = pick(random, [2, 3, 4, 5, 10]);
  const other = int(random, 2, Math.min(10, Math.floor(30 / row)));
  return random() < 0.5
    ? { text: `${row} × ? = ${row * other}`, answer: other }
    : { text: `? × ${row} = ${row * other}`, answer: other };
}
/** A missing part: 7 + ? = 12 or 15 − ? = 9, up to 20, plus whole-ten versions to 100. */
function missingAddend(random: Random): Fact {
  const roll = random();
  if (roll < 0.35) {
    const sum = int(random, 5, 20);
    const a = int(random, 1, sum - 1);
    return { text: `${a} + ? = ${sum}`, answer: sum - a };
  }
  if (roll < 0.7) {
    const a = int(random, 5, 20);
    const b = int(random, 1, a - 1);
    return { text: `${a} − ? = ${a - b}`, answer: b };
  }
  const a = int(random, 1, 8) * 10;
  const b = int(random, 1, 9 - a / 10) * 10;
  return { text: `${a} + ? = ${a + b}`, answer: b };
}
/**
 * Halving up to 100: the undoing of doubles to 20, whole tens like half of 70, and two-digit
 * numbers whose tens and ones halve on their own (half of 48) or whose tens are odd (half of 34).
 */
function halves(random: Random): Fact {
  const roll = random();
  const half =
    roll < 0.35
      ? int(random, 2, 10)
      : roll < 0.65
        ? int(random, 2, 10) * 5
        : roll < 0.85
          ? int(random, 1, 4) * 10 + int(random, 1, 4)
          : int(random, 11, 19);
  return { text: `half of ${half * 2}`, answer: half };
}
/** Sharing undoes a times table: 35 ÷ 5. Every division comes out whole. */
function share(
  random: Random,
  rows: readonly number[],
  answers: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10],
): Fact {
  const divisor = pick(random, rows);
  const answer = pick(random, answers);
  return { text: `${divisor * answer} ÷ ${divisor}`, answer };
}
/** Every times table up to 10 × 10, or one factor hidden: 7 × ? = 56. */
function bigTimes(random: Random): Fact {
  const row = int(random, 2, 10);
  const other = int(random, 2, 10);
  if (random() < 0.25)
    return random() < 0.5
      ? { text: `${row} × ? = ${row * other}`, answer: other }
      : { text: `? × ${row} = ${row * other}`, answer: other };
  return random() < 0.5
    ? { text: `${row} × ${other}`, answer: row * other }
    : { text: `${other} × ${row}`, answer: row * other };
}
const HARD_ROWS = [3, 4, 6, 7, 8, 9];
/**
 * The castle's hard tables come after the star cup's 6 to 9 rows, so they go all the way to
 * 9 × 9: neither factor is an easy 2, 5 or 10, and every third sum hides a factor: 8 × ? = 56.
 */
function hardTimes(random: Random): Fact {
  const row = pick(random, HARD_ROWS);
  const other = pick(random, HARD_ROWS);
  if (random() < 1 / 3)
    return random() < 0.5
      ? { text: `${row} × ? = ${row * other}`, answer: other }
      : { text: `? × ${row} = ${row * other}`, answer: other };
  return random() < 0.5
    ? { text: `${row} × ${other}`, answer: row * other }
    : { text: `${other} × ${row}`, answer: row * other };
}
/** Filling a two-digit number up to a whole ten: 46 + ? = 80. */
function fillToTen(random: Random): Fact {
  const target = int(random, 3, 10) * 10;
  const a = int(random, 11, target - 2);
  return a % 10 === 0 ? fillToTen(random) : { text: `${a} + ? = ${target}`, answer: target - a };
}
function fact(random: Random, skill: RaceSkill): Fact {
  switch (skill) {
    case 'bonds10':
      return bonds10(random);
    case 'crossTen':
      return crossTen(random);
    case 'twoDigitCarry':
      return twoDigitCarry(random);
    case 'times6789':
      return times(random, [6, 7, 8, 9], 100, [3, 4, 5, 6, 7, 8, 9]);
    case 'plus10':
      return plus(random, 10);
    case 'minus10':
      return minus(random, 10);
    case 'plusMinus20':
      return random() < 0.5 ? plus(random, 20) : minus(random, 20);
    case 'doubles':
      return doubles(random);
    case 'plusMinus100':
      return random() < 0.5 ? plusTens(random) : minusTens(random);
    case 'twoDigit':
      return twoDigit(random);
    case 'easyTimes':
      return times(random, [2, 5, 10], 30);
    case 'times34':
      return times(random, [3, 4], 30);
    case 'missingFactor':
      return missingFactor(random);
    case 'missingAddend':
      return missingAddend(random);
    case 'hardTimes':
      return hardTimes(random);
    case 'halves':
      return halves(random);
    case 'shareEasy':
      return share(random, [2, 5, 10]);
    case 'shareHard':
      return share(random, [3, 4, 5, 6, 7, 8, 9]);
    case 'mixed': {
      const roll = random();
      if (roll < 0.4) return times(random, [2, 3, 4, 5, 6, 7, 8, 9, 10], 30);
      if (roll < 0.55) return missingFactor(random);
      if (roll < 0.7) return missingAddend(random);
      if (roll < 0.85) return twoDigit(random);
      return random() < 0.5 ? plusTens(random) : minusTens(random);
    }
    case 'bigTimes':
      return bigTimes(random);
    case 'bigMix': {
      const roll = random();
      if (roll < 0.4) return twoDigitCarry(random);
      if (roll < 0.7) return fillToTen(random);
      return halves(random);
    }
    case 'grandMix': {
      const roll = random();
      if (roll < 0.35) return bigTimes(random);
      if (roll < 0.55) return share(random, [2, 3, 4, 5, 6, 7, 8, 9, 10]);
      if (roll < 0.8) return twoDigitCarry(random);
      return fillToTen(random);
    }
  }
}
/** A hidden factor or a plain product, the way the times-table tracks ask them. */
function product(random: Random, row: number, other: number, hidden: boolean): Fact {
  if (hidden)
    return random() < 0.5
      ? { text: `${row} × ? = ${row * other}`, answer: other }
      : { text: `? × ${row} = ${row * other}`, answer: other };
  return random() < 0.5
    ? { text: `${row} × ${other}`, answer: row * other }
    : { text: `${other} × ${row}`, answer: row * other };
}
const TOP_ROWS = [6, 7, 8, 9];
/**
 * The top of a track's own rows without going past its largest product: a row times the
 * biggest factors (3 to 9) that keep the product from 18 up to the limit, so 5 × 6 and 3 × 9
 * for tables to 30, never 5 × 8.
 */
function topOfRows(random: Random, rows: readonly number[], maxProduct: number): Fact {
  const row = pick(random, rows);
  const others = [3, 4, 5, 6, 7, 8, 9].filter(
    (other) => row * other >= 18 && row * other <= maxProduct,
  );
  return product(random, row, pick(random, others), false);
}
/** The one-digit step that crosses a ten: 47 + 8 or 63 − 7. */
function stretchTens(random: Random): Fact {
  if (random() < 0.5) {
    const ones = int(random, 2, 9);
    const a = int(random, 1, 8) * 10 + ones;
    const b = int(random, 11 - ones, 9);
    return { text: `${a} + ${b}`, answer: a + b };
  }
  const ones = int(random, 1, 7);
  const a = int(random, 2, 9) * 10 + ones;
  const b = int(random, ones + 1, 9);
  return { text: `${a} − ${b}`, answer: a - b };
}
/** No carrying, but two big numbers: both at least 20 and every digit worth working out. */
function stretchTwoDigit(random: Random): Fact {
  if (random() < 0.5) {
    const tensA = int(random, 2, 6);
    const tensB = int(random, 2, 8 - tensA);
    const onesA = int(random, 3, 6);
    const onesB = int(random, 3, 9 - onesA);
    const a = tensA * 10 + onesA;
    const b = tensB * 10 + onesB;
    return { text: `${a} + ${b}`, answer: a + b };
  }
  const tensA = int(random, 5, 9);
  const tensB = int(random, 2, tensA - 2);
  const onesA = int(random, 5, 9);
  const onesB = int(random, 2, onesA - 2);
  const a = tensA * 10 + onesA;
  const b = tensB * 10 + onesB;
  return { text: `${a} − ${b}`, answer: a - b };
}
/** Carrying with big ones on both sides: 48 + 37 or 85 − 47. */
function stretchCarry(random: Random): Fact {
  const onesA = int(random, 6, 9);
  const onesB = int(random, 6, 9);
  if (random() < 0.5) {
    const tensA = int(random, 1, 6);
    const tensB = int(random, 1, 8 - tensA);
    const a = tensA * 10 + onesA;
    const b = tensB * 10 + onesB;
    return { text: `${a} + ${b}`, answer: a + b };
  }
  const sum = int(random, 3, 9) * 10 + ((onesA + onesB) % 10);
  const b = int(random, 1, Math.floor(sum / 10) - 2) * 10 + onesB;
  return { text: `${sum} − ${b}`, answer: sum - b };
}
/** The missing part crosses ten: 7 + ? = 15 or 16 − ? = 9. */
function stretchAddend(random: Random): Fact {
  const b = int(random, 4, 9);
  const a = int(random, 11 - b, 9);
  return random() < 0.5
    ? { text: `${a} + ? = ${a + b}`, answer: b }
    : { text: `${a + b} − ? = ${a}`, answer: b };
}
/** A hidden factor of 6 to 10 in the 3 and 4 rows: 3 × ? = 27. */
function stretchFactor(random: Random): Fact {
  const row = pick(random, [3, 4]);
  return product(random, row, row === 3 ? int(random, 6, 10) : int(random, 5, 7), true);
}
/** Halving a number with odd tens, so a ten has to be split: half of 70, half of 56. */
function stretchHalves(random: Random): Fact {
  const whole = pick(random, [3, 5, 7, 9]) * 10 + pick(random, [0, 2, 4, 6, 8]);
  return { text: `half of ${whole}`, answer: whole / 2 };
}
/** Filling up across more than two tens: 27 + ? = 80. */
function stretchFill(random: Random): Fact {
  const target = int(random, 5, 10) * 10;
  const a = int(random, 11, target - 23);
  return a % 10 === 0 ? stretchFill(random) : { text: `${a} + ? = ${target}`, answer: target - a };
}
/** How many of a track's sums are stretch sums once they are switched on. */
export const STRETCH_SHARE = 0.25;
/**
 * A stretch sum: the harder end of the same skill, for a child the rivals cannot keep up with any
 * more. It never brings in a new operation or the maths of a later track; it asks the big numbers
 * and the awkward facts the track already covers.
 */
function stretchFact(random: Random, skill: RaceSkill): Fact {
  switch (skill) {
    case 'bonds10': {
      // The small given part leaves the big one to find: 2 + ? = 10.
      const a = int(random, 1, 4);
      return random() < 0.5
        ? { text: `${a} + ? = 10`, answer: 10 - a }
        : { text: `? + ${a} = 10`, answer: 10 - a };
    }
    case 'plus10': {
      // Totals of 7 to 10 from two parts of at least 3: 4 + 5, 3 + 7.
      const answer = int(random, 7, 10);
      const a = int(random, 3, answer - 3);
      return { text: `${a} + ${answer - a}`, answer };
    }
    case 'minus10': {
      // From 7 to 10, taking at least 3 away and leaving at least 2: 9 − 6.
      const a = int(random, 7, 10);
      const b = int(random, 3, a - 2);
      return { text: `${a} − ${b}`, answer: a - b };
    }
    case 'plusMinus20': {
      // Totals of 13 to 20 with both parts at least 4: 8 + 7, 17 − 9.
      const total = int(random, 13, 20);
      const part = int(random, 4, total - 4);
      return random() < 0.5
        ? { text: `${part} + ${total - part}`, answer: total }
        : { text: `${total} − ${part}`, answer: total - part };
    }
    case 'doubles': {
      // The doubles and near doubles of 6 to 9: 8 + 8, 7 + 8.
      const a = int(random, 6, 9);
      const roll = random();
      if (roll < 0.4) return { text: `${a} + ${a}`, answer: a + a };
      const b = roll < 0.7 ? a + 1 : a - 1;
      return random() < 0.5
        ? { text: `${a} + ${b}`, answer: a + b }
        : { text: `${b} + ${a}`, answer: a + b };
    }
    case 'halves':
      return stretchHalves(random);
    case 'crossTen': {
      // Both numbers from 6 to 9: 7 + 8, 16 − 9.
      const a = int(random, 6, 9);
      const b = int(random, 6, 9);
      return random() < 0.5
        ? { text: `${a} + ${b}`, answer: a + b }
        : { text: `${a + b} − ${b}`, answer: a };
    }
    case 'plusMinus100':
      return stretchTens(random);
    case 'twoDigit':
      return stretchTwoDigit(random);
    case 'easyTimes':
      // The top of its own rows, still at most 30: 2 × 9, 5 × 6, 10 × 3.
      return topOfRows(random, [2, 5, 10], 30);
    case 'times34':
      // The top of the 3 and 4 rows, still at most 30: 3 × 9, 4 × 7.
      return topOfRows(random, [3, 4], 30);
    case 'shareEasy':
      // Sharing by 2 and 5 with an answer of 6 to 9: 45 ÷ 5.
      return share(random, [2, 5], TOP_ROWS);
    case 'missingFactor':
      return stretchFactor(random);
    case 'times6789':
      // Both factors from 6 to 9: 7 × 8.
      return product(random, pick(random, TOP_ROWS), pick(random, TOP_ROWS), false);
    case 'missingAddend':
      return stretchAddend(random);
    case 'hardTimes':
    case 'bigTimes':
      // Both factors from 6 to 9, every other one hidden: 7 × ? = 63.
      return product(random, pick(random, TOP_ROWS), pick(random, TOP_ROWS), random() < 0.5);
    case 'twoDigitCarry':
      return stretchCarry(random);
    case 'shareHard':
      // Sharing by 6 to 9 with an answer of 6 to 9: 56 ÷ 7.
      return share(random, TOP_ROWS, TOP_ROWS);
    case 'mixed': {
      const roll = random();
      if (roll < 0.4) {
        // Products of 18 to 30 without the easy rows: 4 × 7, 9 × 3.
        const row = pick(random, [3, 4, 6, 7, 8, 9]);
        const others = [3, 4, 5, 6, 7, 8, 9, 10].filter(
          (other) => row * other >= 18 && row * other <= 30,
        );
        return product(random, row, pick(random, others), false);
      }
      if (roll < 0.55) return stretchFactor(random);
      if (roll < 0.7) return stretchAddend(random);
      if (roll < 0.85) return stretchTwoDigit(random);
      return stretchTens(random);
    }
    case 'bigMix': {
      const roll = random();
      if (roll < 0.4) return stretchCarry(random);
      if (roll < 0.7) return stretchFill(random);
      return stretchHalves(random);
    }
    case 'grandMix': {
      const roll = random();
      if (roll < 0.35)
        return product(random, pick(random, TOP_ROWS), pick(random, TOP_ROWS), random() < 0.5);
      if (roll < 0.55) return share(random, TOP_ROWS, TOP_ROWS);
      if (roll < 0.8) return stretchCarry(random);
      return stretchFill(random);
    }
  }
}
/** Near misses a child actually makes: off by one or two, off by a ten, or a digit swap. */
function distractors(random: Random, sum: Fact, skill: RaceSkill): number[] {
  const { answer } = sum;
  const candidates = new Set<number>();
  // A hidden factor is a small number, so its near misses are its neighbours, not a ten away.
  const hiddenFactor = sum.text.includes('×') && sum.text.includes('?');
  const offsets = hiddenFactor
    ? [1, -1, 2, -2, 3, -3]
    : skill === 'easyTimes' ||
        skill === 'times34' ||
        skill === 'times6789' ||
        skill === 'hardTimes' ||
        skill === 'mixed' ||
        skill === 'bigTimes' ||
        skill === 'grandMix'
      ? [1, -1, 2, -2, 10, -10, 5, -5]
      : skill === 'shareEasy' || skill === 'shareHard'
        ? [1, -1, 2, -2, 3, -3]
        : skill === 'halves'
          ? [1, -1, 2, -2, 5, -5, 10, -10]
          : skill === 'plusMinus100' ||
              skill === 'twoDigit' ||
              skill === 'twoDigitCarry' ||
              skill === 'bigMix'
            ? [10, -10, 1, -1, 2, -2, 20, -20]
            : [1, -1, 2, -2, 3, -3, 10, -10];
  const swapped = Number(String(answer).split('').reverse().join(''));
  // A digit swap only fools anyone for two-digit answers that are not whole tens.
  if (swapped !== answer && swapped >= 10 && answer % 10 !== 0) candidates.add(swapped);
  for (const offset of offsets) if (answer + offset >= 1) candidates.add(answer + offset);
  const pool = [...candidates].filter((value) => value !== answer && value <= 100);
  const chosen: number[] = [];
  while (chosen.length < CHOICES - 1 && pool.length) {
    const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
    chosen.push(pool.splice(index, 1)[0]);
  }
  let filler = answer + 3;
  while (chosen.length < CHOICES - 1) chosen.push(filler++);
  return chosen;
}
function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}
/**
 * One question with four shuffled choices. It avoids the sums in `avoid`: the one just asked, so
 * nothing repeats twice in a row, and missed ones still waiting to come back. A stretch question
 * comes from the harder end of the skill.
 */
export function raceQuestion(
  skill: RaceSkill,
  random: Random = Math.random,
  avoid: string | readonly string[] = [],
  stretch = false,
): RaceQuestion {
  const avoided = typeof avoid === 'string' ? [avoid] : avoid;
  const draw = () => (stretch ? stretchFact(random, skill) : fact(random, skill));
  let next = draw();
  for (let tries = 0; tries < 6 && avoided.includes(next.text); tries++) next = draw();
  return questionFor(next, skill, random);
}
/** A sum asked again, with fresh near misses in a new order so the place is not remembered. */
export function questionFor(
  sum: Pick<RaceQuestion, 'text' | 'answer'>,
  skill: RaceSkill,
  random: Random = Math.random,
): RaceQuestion {
  return {
    text: sum.text,
    answer: sum.answer,
    choices: shuffle(random, [sum.answer, ...distractors(random, sum, skill)]),
  };
}
