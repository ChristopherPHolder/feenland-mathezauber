import {
  compareAnswer,
  fewestFor,
  Load,
  MAX_PIECES,
  MissingTask,
  jugAnswer,
  orderAnswer,
  Side,
  Task,
} from './scales-levels';
import { sum, tiltFor } from './scales-math';

/**
 * What the last check said. The beam (or the pot) is the feedback: which side went down, or
 * whether the pot is over or under its line. It never says by how much.
 */
export type Verdict =
  | 'level'
  | 'leftDown'
  | 'rightDown'
  | 'over'
  | 'under'
  | 'misread'
  | 'wrongPick'
  | null;

export type Pick = Side | 'yes' | 'no';

/**
 * A slip that shows a known misunderstanding, so the hint can name the rule it misses (never
 * the number):
 * - `sameAs`: "=" read as "the answer comes next": the box (or the child's pan) was given the
 *   other side's total, leaving out what already sits beside it.
 * - `eachMark`: every mark on the dial counted as 1, when one mark is worth more.
 * - `nearMark`: the needle read one mark off.
 * - `wholeJug`: asked what is missing up to the line, the child read what is in the jug, or the line.
 */
export type Mistake = 'sameAs' | 'eachMark' | 'nearMark' | 'wholeJug';

/** One recipe line as the child works on it. */
export interface LineState {
  readonly task: Task;
  /** Weights the child put on the pan, or what they poured, in order. */
  readonly placed: readonly number[];
  /** Weights laid across, beside the food, where they may lie on either pan. */
  readonly across: readonly number[];
  /** Which of the things to sort lies on the left and on the right pan, by index. */
  readonly pans: readonly [number | null, number | null];
  /** The pairs of things weighed against each other so far, each once. */
  readonly weighings: readonly string[];
  /** The number typed for a dial or a mystery box. */
  readonly entry: string;
  /**
   * Bramble steadies the beam while the child changes the pan, so it only tips when they let go
   * and weigh. Before the first weight the beam shows what is on it.
   */
  readonly held: boolean;
  /** A wrong number for a mystery box: Bramble swaps the box for a weight of that number. */
  readonly guess: number | null;
  readonly slips: number;
  readonly verdict: Verdict;
  /** What the last slip suggests the child misunderstood, if anything. */
  readonly mistake: Mistake | null;
  readonly done: boolean;
}

export function startLine(task: Task): LineState {
  return {
    task,
    placed: [],
    across: [],
    pans: [null, null],
    weighings: [],
    entry: '',
    held: task.kind === 'compare' && task.labelled,
    guess: null,
    slips: 0,
    verdict: null,
    mistake: null,
    done: false,
  };
}

const sideWeight = (loads: readonly Load[], box: number) =>
  sum(loads.map((load) => (load.kind === 'mystery' ? box : load.amount)));

/** Left pan minus right pan as things stand, with the child's weights and any guessed box. */
export function difference(line: LineState): number {
  const task = line.task;
  switch (task.kind) {
    case 'compare':
      return task.left.amount - task.right.amount;
    case 'order': {
      const [left, right] = line.pans.map((at) => (at === null ? 0 : task.things[at].amount));
      return left - right;
    }
    case 'balance': {
      // What lies across pulls the other way.
      const added = sum(line.placed) - sum(line.across);
      return (
        sum(task.left.map((l) => l.amount)) +
        (task.side === 'left' ? added : 0) -
        sum(task.right.map((l) => l.amount)) -
        (task.side === 'right' ? added : 0)
      );
    }
    case 'missing': {
      const box = line.guess ?? task.answer;
      return sideWeight(task.left, box) - sideWeight(task.right, box);
    }
    default:
      return 0;
  }
}

/** How big the amounts on the scale are, so the tilt grows sensibly. */
function tiltRange(task: Task): number {
  if (task.kind === 'balance') return Math.max(task.need, ...task.sizes);
  if (task.kind === 'missing') return Math.max(4, task.answer);
  return 6;
}

/** Where the beam settles now: level while Bramble holds it. */
export function lineTilt(line: LineState): number {
  if (line.held || line.task.kind === 'dial' || line.task.kind === 'pour') return 0;
  if (line.task.kind === 'jug') return 0;
  return tiltFor(difference(line), tiltRange(line.task));
}

/** The pieces on the pan or poured so far. */
export const pieces = (line: LineState) => line.placed.length + line.across.length;

export function poured(line: LineState): number {
  return line.task.kind === 'pour' ? sum(line.placed) : 0;
}

/** Puts one more weight on the pan. Bramble takes hold of the beam again. */
export function addWeight(line: LineState, size: number): LineState {
  const task = line.task;
  if (line.done || task.kind !== 'balance' || !task.sizes.includes(size)) return line;
  if (line.placed.length >= MAX_PIECES) return line;
  return { ...line, placed: [...line.placed, size], held: true, verdict: null, mistake: null };
}

/** Takes one weight off the pan. */
export function removeWeight(line: LineState, index: number): LineState {
  if (line.done || index < 0 || index >= line.placed.length) return line;
  return {
    ...line,
    placed: line.placed.filter((_, at) => at !== index),
    held: true,
    verdict: null,
    mistake: null,
  };
}

/**
 * Where each weight is there once: lays it on a pan, moves it over from the other one, or takes it
 * off again when it already lies there.
 */
export function layWeight(line: LineState, size: number, side: Side): LineState {
  const task = line.task;
  if (line.done || task.kind !== 'balance' || !task.either || !task.sizes.includes(size))
    return line;
  const mine = side === task.side;
  const lay = (loads: readonly number[], here: boolean) =>
    here && !loads.includes(size) ? [...loads, size] : loads.filter((one) => one !== size);
  return {
    ...line,
    placed: lay(line.placed, mine),
    across: lay(line.across, !mine),
    held: true,
    verdict: null,
    mistake: null,
  };
}

// ---- Which is the heaviest of all? ---------------------------------------------------------------

/** Puts a thing on the free pan, or takes it off. With both pans full, one has to go first. */
export function togglePan(line: LineState, index: number): LineState {
  const task = line.task;
  if (line.done || task.kind !== 'order' || !task.things[index]) return line;
  const [left, right] = line.pans;
  const pans: LineState['pans'] =
    left === index
      ? [null, right]
      : right === index
        ? [left, null]
        : left === null
          ? [index, right]
          : right === null
            ? [left, index]
            : line.pans;
  if (pans === line.pans) return line;
  const pair = pans.includes(null) ? null : [...pans].sort((a, b) => a! - b!).join('-');
  const weighings =
    pair && !line.weighings.includes(pair) ? [...line.weighings, pair] : line.weighings;
  return { ...line, pans, weighings, verdict: null, mistake: null };
}

/** Before this many weighings nobody can know the heaviest of all. */
export function weighedEnough(line: LineState): boolean {
  return line.task.kind === 'order' && line.weighings.length >= line.task.things.length - 1;
}

/** "This one is the heaviest of all." */
export function chooseThing(line: LineState, index: number): LineState {
  if (line.done || line.task.kind !== 'order' || !weighedEnough(line)) return line;
  if (index === orderAnswer(line.task)) return { ...line, verdict: 'level', done: true };
  return { ...line, slips: line.slips + 1, verdict: 'wrongPick', mistake: null };
}

/** Bramble lets go: level cooks the line, anything else tips the beam and counts a slip. */
export function weigh(line: LineState): LineState {
  if (line.done || line.task.kind !== 'balance' || !pieces(line)) return line;
  const diff = difference(line);
  if (diff === 0) return { ...line, held: false, verdict: 'level', done: true };
  return {
    ...line,
    held: false,
    slips: line.slips + 1,
    verdict: diff > 0 ? 'leftDown' : 'rightDown',
    mistake: balanceMistake(line),
  };
}

/**
 * 7 + □ = 4 + 5 answered with 9 on the pan: the child made their weights match the other side
 * and forgot the weight already beside them.
 */
function balanceMistake(line: LineState): Mistake | null {
  const task = line.task;
  if (task.kind !== 'balance' || !task.equation) return null;
  const other = sum((task.side === 'left' ? task.right : task.left).map((l) => l.amount));
  return sum(line.placed) === other ? 'sameAs' : null;
}

/**
 * □ + 6 = 15 answered with 15 (or 21): the box was given the other side's total, or everything
 * on the scale added up.
 */
function boxMistake(task: MissingTask, value: number): Mistake | null {
  const boxLeft = task.left.some((l) => l.kind === 'mystery');
  const [mine, other] = boxLeft ? [task.left, task.right] : [task.right, task.left];
  const known = (loads: readonly Load[]) =>
    sum(loads.filter((l) => l.kind !== 'mystery').map((l) => l.amount));
  const total = known(other);
  return value === total || value === total + known(mine) ? 'sameAs' : null;
}

/** 300 g read as 3 (each mark counted as 1), or the needle read one mark off. */
function markMistake(step: number, answer: number, value: number): Mistake | null {
  if (step > 1 && value * step === answer) return 'eachMark';
  if (Math.abs(value - answer) === step) return 'nearMark';
  return null;
}

/** Pours one jug into the pot, as long as the pot does not run over its rim. */
export function pour(line: LineState, jug: number): LineState {
  const task = line.task;
  if (line.done || task.kind !== 'pour' || !task.jugs.includes(jug)) return line;
  if (line.placed.length >= MAX_PIECES || poured(line) + jug > task.capacity) return line;
  return { ...line, placed: [...line.placed, jug], verdict: null, mistake: null };
}

export function canPour(line: LineState, jug: number): boolean {
  return pour(line, jug) !== line;
}

/** Tips the pot out to start again. */
export function emptyPot(line: LineState): LineState {
  if (line.done || !line.placed.length) return line;
  return { ...line, placed: [], verdict: null, mistake: null };
}

/** "Done pouring": right on the line cooks it; over or under counts a slip. */
export function checkPour(line: LineState): LineState {
  const task = line.task;
  if (line.done || task.kind !== 'pour' || !line.placed.length) return line;
  const filled = poured(line);
  if (filled === task.target) return { ...line, verdict: 'level', done: true };
  return {
    ...line,
    slips: line.slips + 1,
    verdict: filled > task.target ? 'over' : 'under',
    mistake: null,
  };
}

/** Lines answered with the number pad. */
export const typed = (task: Task) =>
  task.kind === 'dial' || task.kind === 'missing' || task.kind === 'jug';

/** Digits for a dial reading or a mystery box: up to four (2000 g), no leading zero. */
export function typeDigit(line: LineState, digit: number): LineState {
  if (line.done || !typed(line.task)) return line;
  if (line.entry.length >= 4) return line;
  const entry = line.entry === '0' ? String(digit) : line.entry + digit;
  return { ...line, entry, guess: null, verdict: null, mistake: null };
}

export function eraseDigit(line: LineState): LineState {
  if (line.done || !line.entry) return line;
  return { ...line, entry: line.entry.slice(0, -1), guess: null, verdict: null, mistake: null };
}

/**
 * Checks a typed number. A wrong mystery box turns into a weight of that number on the pan,
 * so the beam shows which side is now heavier; a wrong dial reading just asks again.
 */
export function submitEntry(line: LineState): LineState {
  const task = line.task;
  if (line.done || !line.entry) return line;
  const value = Number(line.entry);
  if (task.kind === 'dial' || task.kind === 'jug') {
    const answer = task.kind === 'jug' ? jugAnswer(task) : task.amount;
    const whole =
      task.kind === 'jug' &&
      task.target !== null &&
      (value === task.target || value === task.amount);
    return value === answer
      ? { ...line, verdict: 'level', done: true }
      : {
          ...line,
          entry: '',
          slips: line.slips + 1,
          verdict: 'misread',
          mistake: whole ? 'wholeJug' : markMistake(task.dial.step, answer, value),
        };
  }
  if (task.kind !== 'missing') return line;
  if (value === task.answer) return { ...line, guess: null, verdict: 'level', done: true };
  const tried = { ...line, guess: value };
  return {
    ...tried,
    entry: '',
    slips: line.slips + 1,
    verdict: difference(tried) > 0 ? 'leftDown' : 'rightDown',
    mistake: boxMistake(task, value),
  };
}

/** Heavier, lighter or ✓/✗. Once right, Bramble lets go of a held beam. */
export function answerCompare(line: LineState, choice: Pick): LineState {
  const task = line.task;
  if (line.done || task.kind !== 'compare') return line;
  if (compareAnswer(task) === choice) return { ...line, held: false, verdict: 'level', done: true };
  return { ...line, slips: line.slips + 1, verdict: 'wrongPick', mistake: null };
}

/** Cooked with as few weights or pours as possible. */
export function usedFewest(line: LineState): boolean {
  const fewest = fewestFor(line.task);
  const used = line.task.kind === 'order' ? line.weighings.length : pieces(line);
  return fewest > 0 && line.done && used === fewest;
}
