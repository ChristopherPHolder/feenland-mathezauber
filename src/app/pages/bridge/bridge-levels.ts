import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import { bridgeLevels } from './bridge-cards';
export { bridgeLevels, TOTAL_STAGES } from './bridge-cards';
import { pick, randomInt, shuffle, type Random } from '../../core/random';

// ---- Units and rulers ----------------------------------------------------------------------------

export type LengthUnit = 'mm' | 'cm' | 'dm' | 'm';

/** Millimetres in one of each unit. */
export const UNIT_MM: Readonly<Record<LengthUnit, number>> = { mm: 1, cm: 10, dm: 100, m: 1000 };

/** A length the way a sign writes it: "1 dm 4 cm" is two parts. */
export interface Amount {
  readonly value: number;
  readonly unit: LengthUnit;
}

export type RulerId =
  | 'cm10'
  | 'cm15'
  | 'cm20'
  | 'cm20fives'
  | 'cm30'
  | 'half12'
  | 'mm50'
  | 'tape'
  | 'tapeM';

/**
 * A ruler: the one under Benno's log and the one laid across a gap. Places on it are whole
 * steps from its zero end; a step is a centimetre on the school ruler (half a one on the ruler
 * with half marks), a millimetre on the fine ruler and ten centimetres on the measuring tape.
 */
export interface Ruler {
  readonly id: RulerId;
  /** Millimetres in one step. */
  readonly step: number;
  /** Steps from the zero end to the other end. */
  readonly span: number;
  /** A number stands at every this many steps. */
  readonly numberEvery: number;
  /**
   * What the numbers count: centimetres all the way along, or (on the metre tape) centimetres
   * that start again after every metre flag.
   */
  readonly numbers: 'cm' | 'restart';
  /** A long mark at every this many steps: the fives on a school ruler, whole centimetres on the fine one. */
  readonly longEvery: number;
  /** A middle-length mark (the half centimetre on the fine ruler); 0 for none. */
  readonly midEvery: number;
  /** Bands of alternating shade with a flag at their end: decimetres or metres. */
  readonly band: { readonly every: number; readonly unit: 'dm' | 'm' } | null;
}

export const RULERS: Readonly<Record<RulerId, Ruler>> = {
  cm10: {
    id: 'cm10',
    step: 10,
    span: 10,
    numberEvery: 1,
    numbers: 'cm',
    longEvery: 5,
    midEvery: 0,
    band: null,
  },
  cm15: {
    id: 'cm15',
    step: 10,
    span: 15,
    numberEvery: 1,
    numbers: 'cm',
    longEvery: 5,
    midEvery: 0,
    band: null,
  },
  cm20: {
    id: 'cm20',
    step: 10,
    span: 20,
    numberEvery: 1,
    numbers: 'cm',
    longEvery: 5,
    midEvery: 0,
    band: null,
  },
  /** Numbers only at the fives: the marks between them have to be counted. */
  cm20fives: {
    id: 'cm20fives',
    step: 10,
    span: 20,
    numberEvery: 5,
    numbers: 'cm',
    longEvery: 5,
    midEvery: 0,
    band: null,
  },
  /** Three decimetres, each its own band. */
  cm30: {
    id: 'cm30',
    step: 10,
    span: 30,
    numberEvery: 5,
    numbers: 'cm',
    longEvery: 5,
    midEvery: 0,
    band: { every: 10, unit: 'dm' },
  },
  /** Twelve centimetres with a little mark in the middle of each. */
  half12: {
    id: 'half12',
    step: 5,
    span: 24,
    numberEvery: 2,
    numbers: 'cm',
    longEvery: 2,
    midEvery: 0,
    band: null,
  },
  /** Five centimetres with every millimetre marked. */
  mm50: {
    id: 'mm50',
    step: 1,
    span: 50,
    numberEvery: 10,
    numbers: 'cm',
    longEvery: 10,
    midEvery: 5,
    band: null,
  },
  /** Two metres of measuring tape in steps of 10 cm, numbered in centimetres all the way. */
  tape: {
    id: 'tape',
    step: 100,
    span: 20,
    numberEvery: 1,
    numbers: 'cm',
    longEvery: 5,
    midEvery: 0,
    band: { every: 10, unit: 'm' },
  },
  /** The same tape with a flag at each metre and the centimetres starting again after it. */
  tapeM: {
    id: 'tapeM',
    step: 100,
    span: 20,
    numberEvery: 1,
    numbers: 'restart',
    longEvery: 5,
    midEvery: 0,
    band: { every: 10, unit: 'm' },
  },
};

/** The number printed at a step, or null where the ruler shows only a mark. */
export function rulerNumber(ruler: Ruler, step: number): number | null {
  if (step % ruler.numberEvery !== 0) return null;
  const cm = (step * ruler.step) / 10;
  if (ruler.numbers === 'restart' && ruler.band) {
    // The flag stands at a whole metre, so no number goes there (and none at the zero end).
    return step % ruler.band.every === 0 ? null : cm % 100;
  }
  return cm;
}

/** The flag at a step, like "1 dm" or "2 m", or null. No flag at the zero end. */
export function rulerFlag(ruler: Ruler, step: number): Amount | null {
  if (!ruler.band || step === 0 || step % ruler.band.every !== 0) return null;
  return { value: step / ruler.band.every, unit: ruler.band.unit };
}

/** Steps on a ruler for a written length, or null when it does not land on a mark. */
export function stepsFor(ruler: Ruler, parts: readonly Amount[]): number | null {
  const mm = parts.reduce((sum, part) => sum + part.value * UNIT_MM[part.unit], 0);
  return mm % ruler.step === 0 ? mm / ruler.step : null;
}

/** A length in steps written in the given units, biggest first, leaving out empty parts. */
export function amountsFor(ruler: Ruler, steps: number, units: readonly LengthUnit[]): Amount[] {
  let mm = steps * ruler.step;
  const parts: Amount[] = [];
  units.forEach((unit, index) => {
    const last = index === units.length - 1;
    const value = last ? mm / UNIT_MM[unit] : Math.floor(mm / UNIT_MM[unit]);
    mm -= value * UNIT_MM[unit];
    if (value > 0) parts.push({ value, unit });
  });
  return parts;
}

/** "7", or "7½" for a length that ends on a half mark. */
function numberText(value: number): string {
  return value % 1 === 0.5 ? `${Math.floor(value) || ''}½` : String(value);
}

/** "1 dm 4 cm": unit signs are the same in every language the game speaks. */
export function amountText(parts: readonly Amount[]): string {
  return parts.map((part) => `${numberText(part.value)}\u00a0${part.unit}`).join(' ');
}

// ---- Tasks ---------------------------------------------------------------------------------------

/**
 * How a gap tells its width:
 * - `ruler`: a ruler lies across it; `from` is the mark at the gap's left post (0 on a ruler laid
 *   properly, more on a ruler that was put down any old way).
 * - `sign`: a sign over the gap names the width, often in other units than the log's ruler.
 * - `rest`: a sign names the whole gap and a labelled piece already lies in it; the child cuts
 *   the rest. With `last` another labelled piece lies at its far end, and the hole is between.
 * - `equal`: a sign names the whole gap, which takes `pieces` pieces of one length; all but one
 *   lie there already, without a label.
 * - `body`: hands and fingers (or big steps and hands, or fish) lie across it in a row.
 * - `eye`: nothing at all. The child judges by eye and a near miss still fits.
 */
export type GapTell =
  | { readonly kind: 'ruler'; readonly from: number }
  | { readonly kind: 'sign'; readonly parts: readonly Amount[] }
  | {
      readonly kind: 'rest';
      readonly whole: readonly Amount[];
      readonly piece: readonly Amount[];
      readonly last?: readonly Amount[];
    }
  | { readonly kind: 'equal'; readonly whole: readonly Amount[]; readonly pieces: number }
  | { readonly kind: 'body'; readonly parts: readonly BodyPart[] }
  | { readonly kind: 'eye' };

/** What everybody carries along to measure with: a finger, a hand, a big step. Or a row of fish. */
export type BodyMeasure = 'finger' | 'hand' | 'step' | 'fish';

export interface BodyPart {
  readonly measure: BodyMeasure;
  readonly count: number;
  /** How long one fish of this kind is, in millimetres: its label says so. */
  readonly each?: number;
}

/** About how long one of each is, in millimetres. Benno's are exactly this; fish differ. */
const BODY_MM: Readonly<Record<BodyMeasure, number>> = {
  finger: 10,
  hand: 100,
  step: 1000,
  fish: 10,
};

/** How long one of a part is, in millimetres. */
export function partMm(part: BodyPart): number {
  return part.each ?? BODY_MM[part.measure];
}

/** Steps on a ruler for a row of hands and fingers. */
export function bodySteps(ruler: Ruler, parts: readonly BodyPart[]): number {
  return parts.reduce((sum, part) => sum + part.count * partMm(part), 0) / ruler.step;
}

/** One of the logs to pick from: what is written on it, and how long it is. */
export interface LogChoice {
  readonly parts: readonly Amount[];
  /** In steps of the task's ruler; a wrong log may end between two marks. */
  readonly steps: number;
}

/** The rule a hint names after a slip. Hints say the rule, never the length. */
export type Rule =
  | 'read'
  | 'marks'
  | 'zero'
  | 'half'
  | 'broken'
  | 'dm'
  | 'm'
  | 'mm'
  | 'rest'
  | 'middle'
  | 'equal'
  | 'hand'
  | 'step'
  | 'fish'
  | 'eye'
  | 'pair';

export interface Task {
  readonly ruler: RulerId;
  /** How long the log has to be cut, in steps of its ruler. Never shown. */
  readonly length: number;
  /** Steps from the log ruler's zero to the left post of the gap, so the two never line up. */
  readonly gapAt: number;
  /** Steps of the gap a piece already bridges from the left post (`rest`, `equal`), else 0. */
  readonly placed: number;
  /** Steps a second piece bridges at the far end of the gap; the hole is between the two. */
  readonly after?: number;
  /** The log's ruler has lost its start: the number at the log's left end (0 on a whole one). */
  readonly logFrom?: number;
  readonly tell: GapTell;
  /** How many steps off still fits (only by-eye gaps allow any). */
  readonly tolerance: number;
  readonly rule: Rule;
  /** Logs that are cut already: the child picks the one that fits instead of cutting. */
  readonly logs?: readonly LogChoice[];
  /** How many of the logs go into the gap one after the other; one when left out. */
  readonly pick?: 2;
}

/** The whole gap in steps: what is open and what already lies in it. */
export function wholeGap(task: Task): number {
  return task.placed + task.length + (task.after ?? 0);
}

/** The ruler under the log: on a broken one the marks go on past its usual end. */
export function logRulerOf(task: Task): Ruler {
  const ruler = RULERS[task.ruler];
  return task.logFrom ? { ...ruler, span: ruler.span + task.logFrom } : ruler;
}

export type Verdict = 'fit' | 'short' | 'long';

/** What happens to a piece cut at `cut` steps. */
export function judge(task: Task, cut: number): Verdict {
  if (Math.abs(cut - task.length) <= task.tolerance) return 'fit';
  return cut < task.length ? 'short' : 'long';
}

/**
 * The classic slips, so the hint can name the right rule: reading the mark at the far post of a
 * ruler that does not start at 0, counting marks instead of steps from the last number, or
 * cutting the whole gap when a piece already lies in it.
 */
export type Slip = 'endMark' | 'whole' | 'unit' | null;

export function slipOf(task: Task, cut: number): Slip {
  if (judge(task, cut) === 'fit') return null;
  if (task.tell.kind === 'ruler' && task.tell.from > 0 && cut === task.tell.from + task.length)
    return 'endMark';
  if ((task.tell.kind === 'rest' || task.tell.kind === 'equal') && cut === wholeGap(task))
    return 'whole';
  if (task.tell.kind === 'sign') {
    // Read the sign's numbers without their units: "1 dm 4 cm" cut at 5, or "30 mm" at 30.
    const plain = task.tell.parts.reduce((sum, part) => sum + part.value, 0);
    const joined = Number(task.tell.parts.map((part) => part.value).join(''));
    if (cut === plain || cut === joined) return 'unit';
  }
  // Hands counted like fingers: "1 hand 4 fingers" cut at 5.
  if (task.tell.kind === 'body') {
    if (cut === task.tell.parts.reduce((sum, part) => sum + part.count, 0)) return 'unit';
  }
  return null;
}

/** Tells two tasks apart, so a round never asks the same gap twice. */
export function taskKey(task: Task): string {
  const tell =
    task.tell.kind === 'ruler'
      ? `r${task.tell.from}`
      : task.tell.kind === 'sign'
        ? `s${amountText(task.tell.parts)}`
        : task.tell.kind === 'rest'
          ? `p${task.placed}${task.after ? `+${task.after}` : ''}`
          : task.tell.kind === 'equal'
            ? `q${task.tell.pieces}`
            : task.tell.kind === 'body'
              ? 'b'
              : 'e';
  const from = task.logFrom ? `:from${task.logFrom}` : '';
  return `${task.ruler}:${task.length}:${tell}${from}${task.logs ? ':pick' : ''}`;
}

// ---- Making gaps ---------------------------------------------------------------------------------

/** Six gaps, then the last long gap before the lodge. */
export const GAPS = 6;
export const ROUND_LENGTH = GAPS + 1;
/** Three first-try cuts in a row: Benno's teeth glow gold and points double until a slip. */
export const GOLDEN_STREAK = 3;

/**
 * How much of a ruler laid across a gap shows past the gap's far end, in steps. Without it the
 * ruler's last number would be the answer.
 */
export function rulerTail(ruler: Ruler): number {
  return Math.max(1, Math.round(ruler.span / 10));
}

/**
 * Where the gap's left post goes: anywhere it fits with `tail` steps of room after it, but not
 * under the ruler's zero if it can be elsewhere.
 */
function placeGap(random: Random, ruler: Ruler, width: number, least = 1, tail = 0): number {
  const most = Math.max(0, ruler.span - width - tail);
  return randomInt(random, Math.min(least, most), most);
}

function rulerTask(random: Random, id: RulerId, length: number, rule: Rule, from = 0): Task {
  const ruler = RULERS[id];
  // The ruler across the gap starts at its own zero, so it needs `from` steps of room on the left.
  const gapAt = placeGap(random, ruler, length, Math.max(1, from), rulerTail(ruler));
  return { ruler: id, length, gapAt, placed: 0, tell: { kind: 'ruler', from }, tolerance: 0, rule };
}

function signTask(
  random: Random,
  id: RulerId,
  length: number,
  units: readonly LengthUnit[],
  rule: Rule,
): Task {
  const ruler = RULERS[id];
  return {
    ruler: id,
    length,
    gapAt: placeGap(random, ruler, length),
    placed: 0,
    tell: { kind: 'sign', parts: amountsFor(ruler, length, units) },
    tolerance: 0,
    rule,
  };
}

/** Level 1: a school ruler from 0 to 10, laid across the gap from its zero. */
function firstRuler(random: Random, index: number): Task {
  return rulerTask(random, 'cm10', index === GAPS ? 9 : randomInt(random, 2, 8), 'read');
}

/** Level 2: longer logs, up to 20 cm. */
function longRuler(random: Random, index: number): Task {
  const length = index === GAPS ? randomInt(random, 16, 17) : randomInt(random, 6, 15);
  return rulerTask(random, 'cm20', length, 'read');
}

/** Level 3: numbers only at the fives, so the marks have to be counted. */
function countMarks(random: Random, index: number): Task {
  const lengths = Array.from({ length: 12 }, (_, n) => n + 3).filter((n) => n % 5 !== 0);
  const length = index === GAPS ? pick(random, [16, 17]) : pick(random, lengths);
  return rulerTask(random, 'cm20fives', length, 'marks');
}

/** Level 4: the ruler across the gap does not start at 0. */
function offRuler(random: Random, index: number): Task {
  const length = index === GAPS ? randomInt(random, 8, 9) : randomInt(random, 3, 7);
  // Room for the ruler's own start before the gap and for its tail after it.
  const from = randomInt(random, 1, Math.min(5, 15 - length - rulerTail(RULERS.cm15)));
  return rulerTask(random, 'cm15', length, 'zero', from);
}

/** Level 15: half centimetres. Between two numbers is a little mark, and the gap ends on it. */
function halves(random: Random, index: number): Task {
  // In half centimetres, always an odd number of them.
  const length = 2 * (index === GAPS ? randomInt(random, 9, 10) : randomInt(random, 2, 8)) + 1;
  return index % 2 === 0
    ? rulerTask(random, 'half12', length, 'half')
    : signTask(random, 'half12', length, ['cm'], 'half');
}

/** Level 16: the ruler under the log has lost its start, so the log begins at 4, not at 0. */
function brokenRuler(random: Random, index: number): Task {
  const length = index === GAPS ? randomInt(random, 11, 12) : randomInt(random, 3, 9);
  const logFrom = index < 2 ? randomInt(random, 1, 3) : randomInt(random, 2, 8);
  const task =
    index % 2 === 0
      ? signTask(random, 'cm15', length, ['cm'], 'broken')
      : rulerTask(random, 'cm15', length, 'broken');
  return { ...task, logFrom };
}

/** Level 5: decimetres. The sign says "1 dm 4 cm", the ruler counts centimetres. */
function decimetres(random: Random, index: number): Task {
  const length =
    index === GAPS
      ? randomInt(random, 25, 29)
      : index === 3
        ? // "2 dm", never "1 dm": the hint's rule (1 dm is 10 cm) must not be the answer.
          20
        : pick(random, [11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24]);
  return signTask(random, 'cm30', length, ['dm', 'cm'], 'dm');
}

/** Level 6: metres on the measuring tape, in steps of 10 cm. */
function metres(random: Random, index: number): Task {
  // Never a bare "1 m": the hint's rule (1 m is 100 cm) must not be the answer.
  const length = index === GAPS ? pick(random, [18, 19]) : randomInt(random, 11, 17);
  return signTask(random, 'tape', length, ['m', 'cm'], 'm');
}

/** Level 7: millimetres. A fine ruler across the gap, or a sign in cm and mm, or in mm alone. */
function millimetres(random: Random, index: number): Task {
  const fine = () => {
    let length = randomInt(random, 12, 45);
    if (length % 10 === 0) length += randomInt(random, 1, 4);
    return length;
  };
  if (index === GAPS) return signTask(random, 'mm50', fine(), ['mm'], 'mm');
  if (index % 2 === 0) return rulerTask(random, 'mm50', fine(), 'mm');
  return signTask(random, 'mm50', fine(), ['cm', 'mm'], 'mm');
}

/** Level 8: a piece already lies in the gap. Cut the rest. */
function restOfGap(random: Random, index: number): Task {
  const ruler = RULERS.cm20;
  const whole = index === GAPS ? randomInt(random, 17, 19) : randomInt(random, 9, 16);
  const placed = randomInt(random, 3, whole - 3);
  return {
    ruler: 'cm20',
    length: whole - placed,
    gapAt: placeGap(random, ruler, whole, 0),
    placed,
    tell: {
      kind: 'rest',
      whole: [{ value: whole, unit: 'cm' }],
      piece: [{ value: placed, unit: 'cm' }],
    },
    tolerance: 0,
    rule: 'rest',
  };
}

/** Level 9: no ruler on the gap. Judge it by eye; one centimetre off still fits. */
function byEye(random: Random, index: number): Task {
  const ruler = RULERS.cm15;
  const length = index === GAPS ? randomInt(random, 10, 12) : randomInt(random, 3, 9);
  return {
    ruler: 'cm15',
    length,
    gapAt: placeGap(random, ruler, length, 2, rulerTail(ruler)),
    placed: 0,
    tell: { kind: 'eye' },
    tolerance: 1,
    rule: 'eye',
  };
}

/** Level 10: the sign and the ruler use different units. */
function otherUnits(random: Random, index: number): Task {
  switch (index % 4) {
    case 0:
      // "30 mm" on a centimetre ruler.
      return signTask(random, 'cm15', randomInt(random, 2, 14), ['mm'], 'mm');
    case 1:
      // "130 cm" on the tape with metre flags.
      return signTask(random, 'tapeM', randomInt(random, 11, 19), ['cm'], 'm');
    case 2:
      // "2 dm 3 cm" on the ruler that counts centimetres.
      return signTask(random, 'cm30', randomInt(random, 11, 29), ['dm', 'cm'], 'dm');
    default:
      // "4 cm" on the millimetre ruler, where every little mark is a step.
      return signTask(random, 'mm50', 10 * randomInt(random, 2, 4), ['cm'], 'mm');
  }
}

/** Level 12: hands and fingers across the gap, then big steps and hands. */
function handsAndFingers(random: Random, index: number): Task {
  const big = index === 3 || index === 5 || index === GAPS;
  const id: RulerId = big ? 'tape' : 'cm30';
  const ruler = RULERS[id];
  // Never a hand or a step alone: the hint's rule (a hand is about 10 cm) must not be the answer.
  const small = index === GAPS ? randomInt(random, 7, 9) : randomInt(random, 1, big ? 6 : 8);
  const parts: BodyPart[] = big
    ? [
        { measure: 'step', count: 1 },
        { measure: 'hand', count: small },
      ]
    : [
        { measure: 'hand', count: randomInt(random, 1, 2) },
        { measure: 'finger', count: small },
      ];
  const length = bodySteps(ruler, parts);
  return {
    ruler: id,
    length,
    gapAt: placeGap(random, ruler, length),
    placed: 0,
    tell: { kind: 'body', parts },
    tolerance: 0,
    rule: big ? 'step' : 'hand',
  };
}

/** Level 17: a row of fish across the gap, all of one length; later two kinds in one row. */
function rowOfFish(random: Random, index: number): Task {
  const ruler = RULERS.cm20;
  const shoal = (each: number, count: number): BodyPart => ({
    measure: 'fish',
    count,
    each: each * 10,
  });
  const two = index === 3 || index === 5 || index === GAPS;
  const [least, most] = index === GAPS ? [16, 18] : [6, 15];
  let parts: BodyPart[];
  let length: number;
  do {
    parts = two
      ? [
          shoal(randomInt(random, 4, 5), randomInt(random, 1, 2)),
          shoal(randomInt(random, 2, 3), randomInt(random, 2, 3)),
        ]
      : [shoal(randomInt(random, 2, 5), randomInt(random, 2, 5))];
    length = bodySteps(ruler, parts);
  } while (length < least || length > most);
  return {
    ruler: 'cm20',
    length,
    gapAt: placeGap(random, ruler, length),
    placed: 0,
    tell: { kind: 'body', parts },
    tolerance: 0,
    rule: 'fish',
  };
}

/** Level 18: a piece at each end of the gap, and the hole is in the middle. */
function holeInTheMiddle(random: Random, index: number): Task {
  const long = index === GAPS;
  const id: RulerId = long ? 'cm30' : 'cm20';
  const ruler = RULERS[id];
  const whole = long ? randomInt(random, 23, 28) : randomInt(random, 11, 18);
  const placed = randomInt(random, long ? 6 : 2, long ? 9 : Math.min(7, whole - 5));
  const after = randomInt(random, long ? 4 : 2, long ? 8 : Math.min(7, whole - placed - 3));
  return {
    ruler: id,
    length: whole - placed - after,
    gapAt: placeGap(random, ruler, whole, 0),
    placed,
    after,
    tell: {
      kind: 'rest',
      whole: amountsFor(ruler, whole, long ? ['dm', 'cm'] : ['cm']),
      piece: [cm(placed)],
      last: [cm(after)],
    },
    tolerance: 0,
    rule: 'middle',
  };
}

/** Level 19: the gap takes two to five pieces of one length, and one is missing. */
function equalPieces(random: Random, index: number): Task {
  const long = index === GAPS;
  const id: RulerId = long ? 'cm30' : 'cm20';
  const ruler = RULERS[id];
  const pieces = long ? randomInt(random, 4, 5) : [2, 3, 2, 4, 3, 4][index % GAPS];
  const [least, most] = long
    ? [5, 6]
    : [
        [4, 9],
        [3, 6],
        [3, 5],
      ][pieces - 2];
  const length = randomInt(random, least, most);
  return {
    ruler: id,
    length,
    gapAt: placeGap(random, ruler, length * pieces, 0),
    placed: length * (pieces - 1),
    tell: {
      kind: 'equal',
      whole: amountsFor(ruler, length * pieces, long ? ['dm', 'cm'] : ['cm']),
      pieces,
    },
    tolerance: 0,
    rule: 'equal',
  };
}

/** Level 13: the sign speaks in one unit, the piece in the gap in another. Cut the rest. */
function restInTwoUnits(random: Random, index: number): Task {
  const long = index === GAPS;
  const kinds = ['dm', 'mm', 'm'] as const;
  const rule = kinds[index % kinds.length];
  const id: RulerId = rule === 'dm' ? 'cm30' : rule === 'mm' ? 'mm50' : 'tape';
  const ruler = RULERS[id];
  const [whole, units, piece]: [number, LengthUnit[], LengthUnit[]] =
    rule === 'dm'
      ? // "2 dm 3 cm", and 8 cm of it are there.
        [long ? randomInt(random, 26, 29) : randomInt(random, 14, 24), ['dm', 'cm'], ['cm']]
      : rule === 'mm'
        ? // "4 cm", and 13 mm of it are there.
          [10 * randomInt(random, 3, 5), ['cm'], ['mm']]
        : // "1 m 50 cm", and 8 dm of it are there.
          [randomInt(random, 12, 18), ['m', 'cm'], ['dm']];
  let placed: number;
  do {
    placed = randomInt(random, 3, whole - 3);
    // A rest as long as one of the big unit would be the hint's own number. Whole centimetres
    // of millimetres would need no thinking in millimetres.
  } while (
    whole - placed === 10 ||
    placed === 10 ||
    (rule === 'm' && placed > 9) ||
    (rule === 'mm' && placed % 10 === 0)
  );
  return {
    ruler: id,
    length: whole - placed,
    gapAt: placeGap(random, ruler, whole, 0),
    placed,
    tell: {
      kind: 'rest',
      whole: amountsFor(ruler, whole, units),
      piece: amountsFor(ruler, placed, piece),
    },
    tolerance: 0,
    rule,
  };
}

/** Three logs on the bench. */
export const LOGS = 3;

const cm = (value: number): Amount => ({ value, unit: 'cm' });
const mm = (value: number): Amount => ({ value, unit: 'mm' });
const dm = (value: number): Amount => ({ value, unit: 'dm' });
const m = (value: number): Amount => ({ value, unit: 'm' });

/** Level 14: three logs, each marked in a unit of its own. Which one fits? */
function whichLog(random: Random, index: number): Task {
  const log = (ruler: Ruler, ...parts: Amount[]): LogChoice => ({
    parts,
    steps: parts.reduce((sum, part) => sum + part.value * UNIT_MM[part.unit], 0) / ruler.step,
  });
  let task: Task;
  let right: LogChoice[];
  let wrong: LogChoice[];
  if (index % 3 === 0) {
    // "1 dm 4 cm": 140 mm or 14 cm, not 104 mm, not 5 cm.
    task = signTask(random, 'cm30', twoPart(random, index === GAPS ? 2 : 1), ['dm', 'cm'], 'dm');
    const ruler = RULERS.cm30;
    const [tens, ones] = [Math.floor(task.length / 10), task.length % 10];
    right = [log(ruler, mm(task.length * 10)), log(ruler, cm(task.length))];
    wrong = [
      log(ruler, mm(tens * 100 + ones)),
      log(ruler, cm(tens + ones)),
      log(ruler, mm(task.length)),
      log(ruler, dm(tens), mm(ones)),
    ];
  } else if (index % 3 === 1) {
    // "80 mm": 8 cm, not 80 cm (as long as the river is wide), not 8 mm.
    task = signTask(random, 'cm15', randomInt(random, 3, 13), ['mm'], 'mm');
    const ruler = RULERS.cm15;
    right = [log(ruler, cm(task.length))];
    wrong = [
      log(ruler, mm(task.length)),
      log(ruler, cm(task.length + 1)),
      log(ruler, cm(task.length - 1)),
      log(ruler, dm(1), cm(task.length)),
    ];
  } else {
    // "1 m 40 cm": 140 cm or 14 dm, not 104 cm, not 14 cm.
    task = signTask(random, 'tapeM', twoPart(random, 1), ['m', 'cm'], 'm');
    const ruler = RULERS.tapeM;
    const tens = task.length % 10;
    right = [log(ruler, cm(task.length * 10)), log(ruler, dm(task.length))];
    wrong = [
      log(ruler, cm(100 + tens)),
      log(ruler, cm(task.length)),
      log(ruler, dm(1 + tens)),
      log(ruler, m(1), cm(tens)),
    ];
  }
  const logs = [pick(random, right)];
  const spare = wrong.filter(({ steps }) => steps > 0 && steps <= RULERS[task.ruler].span);
  while (logs.length < LOGS && spare.length) {
    const [next] = spare.splice(randomInt(random, 0, spare.length - 1), 1);
    // Two logs of one length could not both be wrong for a reason of their own.
    if (!logs.some(({ steps }) => steps === next.steps)) logs.push(next);
  }
  return { ...task, logs: shuffle(random, logs) };
}

/** Four logs on the bench where two of them go into the gap. */
export const PAIR_LOGS = 4;

/** Level 20: two of the four logs together are as long as the gap, and only those two. */
function twoLogs(random: Random, index: number): Task {
  const long = index >= 4;
  const id: RulerId = long ? 'cm30' : 'cm20';
  const { span } = RULERS[id];
  const whole = long ? pick(random, [21, 22, 23, 24, 25, 26]) : randomInt(random, 11, 16);
  let lengths: number[];
  let sums: number[];
  do {
    const first = randomInt(random, long ? 6 : 3, whole - (long ? 6 : 3));
    const second = whole - first;
    // One wrong log is only a centimetre off, so it takes the sum and not a glance.
    const near = second + pick(random, [-1, 1]);
    lengths = [first, second, near, randomInt(random, 2, long ? 14 : 9)];
    sums = lengths.flatMap((a, at) => lengths.slice(at + 1).map((b) => a + b));
  } while (
    new Set(lengths).size < PAIR_LOGS ||
    lengths.some((length) => length < 2 || length === whole) ||
    sums.filter((sum) => sum === whole).length !== 1 ||
    sums.some((sum) => sum > span)
  );
  return {
    ...signTask(random, id, whole, long ? ['dm', 'cm'] : ['cm'], 'pair'),
    logs: shuffle(
      random,
      lengths.map((length) => ({ parts: [cm(length)], steps: length })),
    ),
    pick: 2,
  };
}

/** A length whose two digits differ and are not 0, with `tens` in front: 14, never 11 or 20. */
function twoPart(random: Random, tens: number): number {
  const ones = pick(
    random,
    [2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => digit !== tens),
  );
  return tens * 10 + ones;
}

/** Level 11: everything in turn. */
function master(random: Random, index: number): Task {
  const makers = [offRuler, decimetres, millimetres, restOfGap, metres, countMarks, otherUnits];
  // Each maker gets an ordinary line, except the last gap, which is that maker's long one.
  return makers[index % makers.length](random, index === GAPS ? GAPS : index % GAPS);
}

// ---- Levels --------------------------------------------------------------------------------------

/** The film a level shows on its card and behind "?". */
export type DemoKind =
  | 'read'
  | 'marks'
  | 'zero'
  | 'sign'
  | 'fine'
  | 'rest'
  | 'eye'
  | 'body'
  | 'pick'
  | 'half'
  | 'broken'
  | 'fish'
  | 'middle'
  | 'equal'
  | 'pair';

export interface BridgeStage {
  readonly stage: number;
  readonly group: MessageKey;
  /** The worked example on the level card and the hub card. */
  readonly example: string;
  readonly masteryStars: 2 | 3;
  readonly demo: DemoKind;
  /** Makes gap `index` of a round; the last one (`GAPS`) is the long gap before the lodge. */
  readonly make: (random: Random, index: number) => Task;
}

export const bridgeStages = stagesFrom<BridgeStage>(bridgeLevels, [
  {
    stage: 1,
    masteryStars: 2,
    demo: 'read',
    make: firstRuler,
  },
  {
    stage: 2,
    masteryStars: 2,
    demo: 'read',
    make: longRuler,
  },
  {
    stage: 3,
    masteryStars: 2,
    demo: 'marks',
    make: countMarks,
  },
  {
    stage: 4,
    masteryStars: 2,
    demo: 'zero',
    make: offRuler,
  },
  { stage: 15, masteryStars: 2, demo: 'half', make: halves },
  { stage: 16, masteryStars: 2, demo: 'broken', make: brokenRuler },
  {
    stage: 5,
    masteryStars: 2,
    demo: 'sign',
    make: decimetres,
  },
  {
    stage: 12,
    masteryStars: 2,
    demo: 'body',
    make: handsAndFingers,
  },
  { stage: 17, masteryStars: 2, demo: 'fish', make: rowOfFish },
  {
    stage: 6,
    masteryStars: 2,
    demo: 'sign',
    make: metres,
  },
  {
    stage: 7,
    masteryStars: 2,
    demo: 'fine',
    make: millimetres,
  },
  {
    stage: 8,
    masteryStars: 2,
    demo: 'rest',
    make: restOfGap,
  },
  { stage: 18, masteryStars: 2, demo: 'middle', make: holeInTheMiddle },
  { stage: 19, masteryStars: 2, demo: 'equal', make: equalPieces },
  {
    stage: 13,
    masteryStars: 2,
    demo: 'rest',
    make: restInTwoUnits,
  },
  { stage: 9, masteryStars: 2, demo: 'eye', make: byEye },
  {
    stage: 10,
    masteryStars: 3,
    demo: 'sign',
    make: otherUnits,
  },
  {
    stage: 14,
    masteryStars: 3,
    demo: 'pick',
    make: whichLog,
  },
  { stage: 20, masteryStars: 2, demo: 'pair', make: twoLogs },
  {
    stage: 11,
    masteryStars: 3,
    demo: 'zero',
    make: master,
  },
]);

export function bridgeStage(id: string | null | undefined): BridgeStage | undefined {
  const match = /^bridge-([1-9]\d*)$/.exec(id ?? '');
  return match ? bridgeStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

export function bridgePosition(stage: BridgeStage): number {
  return bridgeStages.indexOf(stage) + 1;
}

/** Six gaps and the long last one, none asked twice. */
export function createRound(stage: BridgeStage, random: Random = Math.random): Task[] {
  const tasks: Task[] = [];
  const keys = new Set<string>();
  for (let index = 0; index < ROUND_LENGTH; index++) {
    let task = stage.make(random, index);
    for (let tries = 0; tries < 30 && keys.has(taskKey(task)); tries++)
      task = stage.make(random, index);
    keys.add(taskKey(task));
    tasks.push(task);
  }
  return tasks;
}

/**
 * Where the cut mark starts on a fresh log: the middle of the ruler, moved on where that would
 * already fit (a by-eye gap takes a near miss too), so no gap is mended without moving the mark.
 */
export function startCut(task: Task): number {
  // Nothing to cut: Benno waits at the end of the bench.
  if (task.logs) return 0;
  const span = RULERS[task.ruler].span;
  let cut = Math.round(span / 2);
  while (cut < span && judge(task, cut) === 'fit') cut++;
  while (cut > 1 && judge(task, cut) === 'fit') cut--;
  return cut;
}

// ---- Second chances ------------------------------------------------------------------------------

/** A round takes at most this many missed gaps back for a second chance. */
export const MAX_COMEBACKS = 2;

/** Two gaps of one kind: the same ruler, the same rule and the same way of telling the width. */
export function sameKind(a: Task, b: Task): boolean {
  if (a.ruler !== b.ruler || a.rule !== b.rule || a.tell.kind !== b.tell.kind) return false;
  if (!a.logs !== !b.logs || a.pick !== b.pick) return false;
  if (a.tell.kind === 'ruler' && b.tell.kind === 'ruler')
    return a.tell.from > 0 === b.tell.from > 0;
  return true;
}

/**
 * A second chance at a gap that took more than one cut: the same kind of gap from the same
 * level, with another length. `index` is where the missed gap stood in the round, since some
 * levels take turns by place. A gap the round has not asked yet is preferred.
 */
export function comebackTask(
  stage: BridgeStage,
  missed: Task,
  index: number,
  taken: readonly Task[],
  random: Random = Math.random,
): Task {
  const keys = new Set(taken.map(taskKey));
  let spare: Task | null = null;
  for (let tries = 0; tries < 60; tries++) {
    // The gap's own place first; other places when that one only ever makes the same gap.
    const task = stage.make(random, tries < 20 ? index : randomInt(random, 0, GAPS - 1));
    if (!sameKind(task, missed) || task.length === missed.length) continue;
    if (!keys.has(taskKey(task))) return task;
    spare ??= task;
  }
  return spare ?? stage.make(random, index);
}

/** A round's gaps in order, and for each second chance the place of the gap it comes back for. */
export interface RoundPlan {
  readonly tasks: readonly Task[];
  readonly comebackOf: readonly (number | null)[];
}

/**
 * The plan after gap `index` took more than one cut: a second chance goes in just before the
 * long last gap, so the lodge stays the end. The last gap, a second chance itself and a gap
 * past the round's limit get none, and the plan comes back as it was.
 */
export function withComeback(
  stage: BridgeStage,
  plan: RoundPlan,
  index: number,
  random: Random = Math.random,
): RoundPlan {
  const last = plan.tasks.length - 1;
  const comebacks = plan.comebackOf.filter((of) => of !== null).length;
  if (
    index < 0 ||
    index >= last ||
    plan.comebackOf[index] !== null ||
    plan.comebackOf.includes(index) ||
    comebacks >= MAX_COMEBACKS
  )
    return plan;
  const task = comebackTask(stage, plan.tasks[index], index, plan.tasks, random);
  return {
    tasks: [...plan.tasks.slice(0, last), task, plan.tasks[last]],
    comebackOf: [...plan.comebackOf.slice(0, last), index, plan.comebackOf[last]],
  };
}

// ---- Timer, points and stars ---------------------------------------------------------------------

/** Seconds before the rain cloud reaches the bridge, per gap. */
export const BRIDGE_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 50 },
  { id: 'normal', label: 'paceNormal', base: 32 },
  { id: 'fast', label: 'paceFast', base: 20 },
] as const;

export type BridgePace = (typeof BRIDGE_PACES)[number]['id'];

/** A plain ruler is read quickly; signs in other units and fine marks take longer. */
const PACE_SHARE: Readonly<Record<Rule, number>> = {
  read: 0.8,
  marks: 1,
  zero: 1,
  half: 1,
  broken: 1.2,
  dm: 1,
  m: 1,
  mm: 1.25,
  rest: 1,
  middle: 1.2,
  equal: 1.2,
  hand: 1,
  step: 1,
  fish: 1.2,
  eye: 0.8,
  pair: 1.25,
};

export function cloudSeconds(pace: BridgePace, rule: Rule): number {
  const base = BRIDGE_PACES.find((item) => item.id === pace)?.base ?? 0;
  return base ? Math.round(base * PACE_SHARE[rule]) : 0;
}

export function parseBridgePace(value: unknown): BridgePace {
  return BRIDGE_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

export interface Mend {
  readonly firstTry: boolean;
  /** A by-eye gap cut to the exact step. */
  readonly exact: boolean;
  /** Mended before the rain came, with the timer on. */
  readonly inTime: boolean;
  readonly golden: boolean;
  readonly finale: boolean;
}

export const POINTS = { gap: 10, firstTry: 10, exact: 10, inTime: 15 } as const;

/** Points for a gap: golden teeth and the last gap double the gap, not the timer bonus. */
export function mendPoints(mend: Mend): number {
  const gap =
    (POINTS.gap + (mend.firstTry ? POINTS.firstTry : 0) + (mend.exact ? POINTS.exact : 0)) *
    (mend.finale ? 2 : 1) *
    (mend.golden ? 2 : 1);
  return gap + (mend.inTime ? POINTS.inTime : 0);
}

/**
 * Three stars when all but one of the seven gaps were cut right first time, two for four of
 * them. A second chance won first time counts too: it stands in for the gap it came back for,
 * which took more than one cut, so there are never more than seven.
 */
export function roundStars(firstTries: number): 1 | 2 | 3 {
  return firstTries >= ROUND_LENGTH - 1 ? 3 : firstTries >= 4 ? 2 : 1;
}

export function isMastered(stage: BridgeStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}
