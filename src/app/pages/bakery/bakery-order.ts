import { type Random } from '../../core/random';
import { BakeryStage, cookies, CutDir, Fact, product, sameFact } from './bakery-levels';
import { cutPieces, Piece } from './tray-geometry';

/**
 * One order, step by step: cut the tray (or add ghost rows), name each piece, then the total. On
 * the levels that say how many cookies, the child fills a tray instead; with a bite in the tray,
 * they name the full tray, then the bite.
 * Pure rules with no timers or sounds, so the game, the specs and the hints share them.
 */
export type OrderPhase = 'fill' | 'cut' | 'ghost' | 'bite' | 'pieces' | 'total' | 'baked';

export interface OrderState {
  readonly fact: Fact;
  /** The tray was turned round: rows and columns swap, the cookies stay the same. */
  readonly turned: boolean;
  readonly dir: CutDir | null;
  readonly cuts: readonly number[];
  /** The cut in the other direction, on a tray cut both ways. */
  readonly cross: number | null;
  readonly ghost: CutDir | null;
  /** How many ghost rows (or columns) there are. */
  readonly ghosts: number;
  /** How much of the tray is filled, while the child builds it. */
  readonly filled: Filled | null;
  /** What the child named each piece, once right. */
  readonly values: readonly (number | null)[];
  /** The full ghost tray, once named. */
  readonly ghostValue: number | null;
  /** The piece the choices are for. */
  readonly active: number;
  readonly phase: OrderPhase;
  /** Every wrong answer on this order: none keeps it a first-try order. */
  readonly slips: number;
  readonly totalSlips: number;
  /** The first way, while the child tries to cut a baked tray another way. */
  readonly firstWay: string | null;
  /** The first way's sum, to show next to the second way once both are done. */
  readonly firstSum: WaySum | null;
  readonly secondWay: boolean;
  /** The level's trick was used on the first way. */
  readonly trick: boolean;
  /** Answering straight from memory: the total, with no cut. A slip hands the knife back. */
  readonly memory: boolean;
}

export type Filled = { readonly rows: number; readonly cols: number };

/** A tray to fill has ten rows; one for any shape has ten columns too. */
export const FULL = 10;

/**
 * How a cut tray adds up: its pieces (35 + 7), or the full ghost tray less the nibbled line
 * (48 − 6). Only shown once the tray is baked, so it never gives an answer away.
 */
export interface WaySum {
  readonly parts: readonly number[];
  readonly ghost: boolean;
  /** Two shapes for the same number of cookies: rows times columns, not a sum. */
  readonly shape?: boolean;
}

export type HelpKey =
  | 'pieceOne'
  | 'pieceTwoRows'
  | 'pieceTwoCols'
  | 'pieceFiveRows'
  | 'pieceFiveCols'
  | 'pieceTenRows'
  | 'pieceTenCols'
  | 'pieceRows'
  | 'addedFactors'
  | 'ghostFull'
  | 'ghostsFull'
  | 'biteFull'
  | 'onePiece'
  | 'oneTwin'
  | 'ownPieces'
  | 'ownTwins'
  | 'ownGhost'
  | 'ownGhosts'
  | 'ownHalf'
  | 'ownBite'
  | 'fillFew'
  | 'fillMany'
  | 'fillKnown'
  | 'lookCard'
  | 'memoryMiss';

/** Help after a wrong answer: it points at the tray's structure, never at the answer. */
export interface Help {
  readonly key: HelpKey;
  readonly values?: Readonly<Record<string, number>>;
  /** The child's own, already right piece values, for "You have 35 and 7". */
  readonly list?: readonly number[];
  /** What pulses on the tray: one piece's rows as a skip-count, every piece, or one row. */
  readonly pulse?: 'rows' | 'pieces' | 'row' | 'ghost';
  readonly piece?: number;
  /** Show the picture card of the trick with other numbers. */
  readonly card?: boolean;
}

export const shownFact = (state: OrderState): Fact =>
  state.turned ? { rows: state.fact.cols, cols: state.fact.rows } : state.fact;

export function orderPieces(state: OrderState): Piece[] {
  const shown = shownFact(state);
  return state.cuts.length
    ? cutPieces(shown.rows, shown.cols, state.dir, state.cuts, state.cross)
    : [{ rows: shown.rows, cols: shown.cols, row: 0, col: 0 }];
}

export function startOrder(stage: BakeryStage, fact: Fact): OrderState {
  return {
    fact,
    turned: false,
    dir: null,
    cuts: [],
    cross: null,
    ghost: null,
    ghosts: 0,
    filled: emptyTray(stage, fact),
    values: [],
    ghostValue: null,
    active: 0,
    phase: builds(stage) ? 'fill' : fact.bite ? 'ghost' : stage.cut ? 'cut' : 'total',
    slips: 0,
    totalSlips: 0,
    firstWay: null,
    firstSum: null,
    secondWay: false,
    trick: false,
    memory: stage.recall,
    ...(stage.recall ? { phase: 'total' as const } : {}),
  };
}

/** Whether the level says how many cookies, and the child builds the tray. */
export const builds = (stage: BakeryStage) => stage.trick === 'fill' || stage.trick === 'shape';

/** The first row is laid, or on the any-shape level only the first cookie. */
const emptyTray = (stage: BakeryStage, fact: Fact): Filled | null =>
  builds(stage) ? { rows: 1, cols: stage.trick === 'fill' ? fact.cols : 1 } : null;

/** Fills the tray up to a row (and on the any-shape level a column). */
export function fillTo(stage: BakeryStage, state: OrderState, rows: number, cols: number) {
  if (state.phase !== 'fill' || !state.filled) return state;
  const clamp = (value: number) => Math.max(1, Math.min(FULL, Math.round(value)));
  const next = { rows: clamp(rows), cols: stage.trick === 'shape' ? clamp(cols) : state.fact.cols };
  return next.rows === state.filled.rows && next.cols === state.filled.cols
    ? state
    : { ...state, filled: next };
}

/**
 * Into the oven with the tray as it is filled. Too few or too many is all the help says at first,
 * never what the child's own tray holds: that is what they have to work out.
 */
export function answerFill(state: OrderState): Answer & { readonly same?: boolean } {
  const { filled } = state;
  if (state.phase !== 'fill' || !filled) return { state, right: false };
  const wanted = product(state.fact);
  const has = product(filled);
  if (has === wanted) {
    if (state.firstWay && state.firstSum && sameFact(filled, asFact(state.firstSum)))
      return { state, right: false, same: true };
    return {
      state: {
        ...state,
        fact: filled,
        filled: null,
        phase: 'baked',
        secondWay: !!state.firstWay || state.secondWay,
      },
      right: true,
    };
  }
  const slips = state.slips + 1;
  return {
    state: { ...state, slips },
    right: false,
    help:
      slips >= 3
        ? { key: 'lookCard', card: true }
        : slips === 2 && filled.rows > 1
          ? { key: 'fillKnown', values: { n: filled.cols } }
          : {
              key: has < wanted ? 'fillFew' : 'fillMany',
              values: { a: filled.rows, b: filled.cols, n: wanted },
            },
  };
}

const asFact = ({ parts }: WaySum): Fact => ({ rows: parts[0], cols: parts[1] });

/** "I know it!": skip the knife and say the total from memory, before any cut. */
export function canRecall(stage: BakeryStage, state: OrderState): boolean {
  // Not after a slip: a memory guess gone wrong is worked out with the knife, not guessed again.
  return (
    stage.cut &&
    state.phase === 'cut' &&
    !state.cuts.length &&
    !state.ghost &&
    !state.firstWay &&
    state.slips === 0
  );
}

export function recall(stage: BakeryStage, state: OrderState): OrderState {
  return canRecall(stage, state) ? { ...state, phase: 'total', memory: true } : state;
}

/** Back to the knife from the memory pad: cutting is always allowed, it just pays less. */
export function useKnife(state: OrderState): OrderState {
  return state.phase === 'total' && state.memory
    ? { ...state, phase: 'cut', memory: false }
    : state;
}

/** Turning is allowed before the first cut: same cookies, rows and columns swap. */
export function canTurn(state: OrderState): boolean {
  return (
    (state.phase === 'cut' ||
      (state.phase === 'total' && !state.memory && !state.cuts.length && !state.ghost)) &&
    !state.cuts.length &&
    !state.ghost &&
    !state.fact.bite &&
    state.fact.rows !== state.fact.cols
  );
}

export function turn(state: OrderState): OrderState {
  return canTurn(state) ? { ...state, turned: !state.turned } : state;
}

/** Which ways the knife may go now: the way of the first cut, or across it for a tray cut both ways. */
export function knifeDirs(stage: BakeryStage, state: OrderState): readonly CutDir[] {
  if (!state.dir) return ['rows', 'cols'];
  return [stage.trick === 'cross' ? flip(state.dir) : state.dir];
}

/** A cut must run along a gap, between two lines of cookies. */
export function canCut(stage: BakeryStage, state: OrderState, dir: CutDir, at: number): boolean {
  const shown = shownFact(state);
  const size = dir === 'rows' ? shown.rows : shown.cols;
  return (
    state.phase === 'cut' &&
    !state.ghost &&
    Number.isInteger(at) &&
    at >= 1 &&
    at < size &&
    knifeDirs(stage, state).includes(dir) &&
    !(state.dir === dir && state.cuts.includes(at)) &&
    state.cuts.length + (state.cross === null ? 0 : 1) < stage.maxCuts
  );
}

/** The cut, written so that the same cut on a turned tray, or from the other end, matches. */
export function cutSignature(state: OrderState): string {
  if (state.ghost) {
    const dir = state.turned ? flip(state.ghost) : state.ghost;
    return `ghost-${dir}`;
  }
  const dir = state.dir && state.turned ? flip(state.dir) : state.dir;
  const parts = orderPieces(state)
    .map((piece) => (state.dir === 'cols' ? piece.cols : piece.rows))
    .sort((a, b) => a - b);
  return `${dir}-${parts.join('+')}`;
}

const flip = (dir: CutDir): CutDir => (dir === 'rows' ? 'cols' : 'rows');

export type CutResult = 'cut' | 'more' | 'same' | 'invalid';

/**
 * Cuts the tray. It moves on to the pieces once the level's cuts are used up; with cuts left
 * (doubling twice) the child may cut again or go on. A second way must differ from the first.
 */
export function cut(
  stage: BakeryStage,
  state: OrderState,
  dir: CutDir,
  at: number,
): { state: OrderState; result: CutResult } {
  if (!canCut(stage, state, dir, at)) return { state, result: 'invalid' };
  if (state.dir && state.dir !== dir) return toPieces({ ...state, cross: at });
  const cutState: OrderState = { ...state, dir, cuts: [...state.cuts, at] };
  if (stage.trick === 'cross') return { state: cutState, result: 'more' };
  if (cutState.cuts.length < stage.maxCuts && cutState.cuts.length < sizeOf(cutState, dir) - 1)
    return { state: cutState, result: 'more' };
  return toPieces(cutState);
}

const sizeOf = (state: OrderState, dir: CutDir) => {
  const shown = shownFact(state);
  return dir === 'rows' ? shown.rows : shown.cols;
};

/** Done cutting: on to naming the pieces. */
export function doneCutting(state: OrderState): { state: OrderState; result: CutResult } {
  if (state.phase !== 'cut' || !state.cuts.length) return { state, result: 'invalid' };
  return toPieces(state);
}

function toPieces(state: OrderState): { state: OrderState; result: CutResult } {
  if (state.firstWay && cutSignature(state) === state.firstWay)
    return { state: { ...state, dir: null, cuts: [] }, result: 'same' };
  const pieces = orderPieces(state);
  return {
    state: { ...state, phase: 'pieces', values: pieces.map(() => null), active: 0 },
    result: 'cut',
  };
}

/** Puts the tray back together before any piece is named, to try another cut. */
export function uncut(state: OrderState): OrderState {
  if ((state.phase !== 'pieces' && state.phase !== 'cut') || state.values.some((v) => v !== null))
    return state;
  return { ...state, phase: 'cut', dir: null, cuts: [], cross: null, values: [], active: 0 };
}

/** Ghost rows by how many rows the tray has, for each trick: 9 and one make a friendly 10. */
const GHOSTS: Partial<Record<BakeryStage['trick'], Readonly<Record<number, number>>>> = {
  half: { 5: 5 },
  ghost: { 9: 1, 4: 1 },
  twoLess: { 8: 2, 3: 2 },
  free: { 9: 1, 4: 1 },
};

/** How many ghost lines would make the shown tray's rows (or columns) a friendly 5 or 10. */
export function ghostCount(stage: BakeryStage, state: OrderState, dir: CutDir): number {
  const shown = shownFact(state);
  return GHOSTS[stage.trick]?.[dir === 'rows' ? shown.rows : shown.cols] ?? 0;
}

/** Which lines Bruno's ghosts extend: a tray of 4 or 9 becomes a friendly 5 or 10. */
export function ghostDir(stage: BakeryStage, state: OrderState): CutDir | null {
  if (state.phase !== 'cut' || state.cuts.length) return null;
  return (['rows', 'cols'] as const).find((dir) => ghostCount(stage, state, dir) > 0) ?? null;
}

export function addGhost(stage: BakeryStage, state: OrderState): OrderState {
  const dir = ghostDir(stage, state);
  if (!dir || state.firstWay === `ghost-${state.turned ? flip(dir) : dir}`) return state;
  return { ...state, ghost: dir, ghosts: ghostCount(stage, state, dir), phase: 'ghost' };
}

export function removeGhost(state: OrderState): OrderState {
  return state.phase === 'ghost' && state.ghost
    ? { ...state, ghost: null, ghosts: 0, phase: 'cut' }
    : state;
}

/**
 * The full tray to name first: with the ghost lines, 10 rows of 6 for a tray of 9 rows of 6, or
 * as it was before the mouse came.
 */
export function ghostFact(state: OrderState): Fact | null {
  const shown = shownFact(state);
  if (state.fact.bite) return { rows: shown.rows, cols: shown.cols };
  if (!state.ghost) return null;
  return state.ghost === 'rows'
    ? { rows: shown.rows + state.ghosts, cols: shown.cols }
    : { rows: shown.rows, cols: shown.cols + state.ghosts };
}

/** A line the dragon nibbles: one row (or column) of the tray. */
export function ghostLine(state: OrderState): number {
  const shown = shownFact(state);
  return state.ghost === 'cols' ? shown.rows : shown.cols;
}

/** Whether the ghosts are half of the full tray, and the dragon eats half. */
export const eatsHalf = (state: OrderState) => state.ghosts === 5;

export interface Answer {
  readonly state: OrderState;
  readonly right: boolean;
  readonly help?: Help;
  /** Pieces that were named together with this one because they are twins. */
  readonly twins?: number;
}

export function answerGhost(state: OrderState, value: number): Answer {
  const full = ghostFact(state);
  if (state.phase !== 'ghost' || !full) return { state, right: false };
  if (value === product(full)) {
    // On the second way the total is already known: naming the full tray finishes it.
    const second = !!state.firstWay;
    return {
      state: {
        ...state,
        ghostValue: value,
        phase: second ? 'baked' : state.fact.bite ? 'bite' : 'total',
        secondWay: second || state.secondWay,
      },
      right: true,
    };
  }
  return {
    state: { ...state, slips: state.slips + 1 },
    right: false,
    help: { ...pieceHelp(full, value)!, pulse: state.fact.bite ? 'rows' : 'ghost' },
  };
}

/** The second step of a tray with a bite in it: what the mouse took. */
export function answerBite(state: OrderState, value: number): Answer {
  const { bite } = state.fact;
  if (state.phase !== 'bite' || !bite) return { state, right: false };
  if (value === product(bite))
    return { state: { ...state, values: [value], phase: 'total' }, right: true };
  return {
    state: { ...state, slips: state.slips + 1 },
    right: false,
    help: { ...pieceHelp(bite, value)!, pulse: 'ghost' },
  };
}

export function answerPiece(state: OrderState, index: number, value: number): Answer {
  const pieces = orderPieces(state);
  const piece = pieces[index];
  if (state.phase !== 'pieces' || !piece || state.values[index] !== null)
    return { state, right: false };
  if (value !== piece.rows * piece.cols) {
    return {
      state: { ...state, slips: state.slips + 1 },
      right: false,
      help: { ...pieceHelp(piece, value)!, piece: index },
    };
  }
  // Twins share the answer: name one, and its twin lights up too.
  let twins = 0;
  const values = state.values.map((current, at) => {
    if (at === index) return value;
    const other = pieces[at];
    if (current === null && other.rows === piece.rows && other.cols === piece.cols) {
      twins++;
      return value;
    }
    return current;
  });
  const next = values.findIndex((current) => current === null);
  const done = next === -1;
  return {
    state: {
      ...state,
      values,
      active: done ? index : next,
      phase: done ? (state.firstWay ? 'baked' : 'total') : 'pieces',
      secondWay: done && !!state.firstWay ? true : state.secondWay,
    },
    right: true,
    twins,
  };
}

/** Help for naming one piece: it names the rows' pattern, never the number. */
function pieceHelp(piece: { rows: number; cols: number }, value: number): Help | null {
  const { rows, cols } = piece;
  const pulse = 'rows' as const;
  if (rows > 1 && cols > 1 && value === rows + cols && rows + cols !== rows * cols)
    return { key: 'addedFactors', values: { sum: value, a: rows, b: cols }, pulse: 'row' };
  if (rows === 1 || cols === 1) return { key: 'pieceOne', pulse };
  if (cols === 10) return { key: 'pieceTenCols', pulse };
  if (cols === 5) return { key: 'pieceFiveCols', pulse };
  if (cols === 2) return { key: 'pieceTwoCols', pulse };
  if (rows === 10) return { key: 'pieceTenRows', values: { n: cols }, pulse };
  if (rows === 5) return { key: 'pieceFiveRows', values: { n: cols }, pulse };
  if (rows === 2) return { key: 'pieceTwoRows', pulse };
  return { key: 'pieceRows', values: { n: cols }, pulse };
}

export function answerTotal(state: OrderState, value: number): Answer {
  if (state.phase !== 'total') return { state, right: false };
  const shown = shownFact(state);
  if (value === cookies(state.fact)) return { state: { ...state, phase: 'baked' }, right: true };
  if (state.memory) {
    // Not from memory this time: the knife comes back, so the trick can work it out.
    const added =
      shown.rows > 1 &&
      shown.cols > 1 &&
      value === shown.rows + shown.cols &&
      value !== product(shown);
    return {
      state: { ...state, slips: state.slips + 1, phase: 'cut', memory: false },
      right: false,
      help: added
        ? {
            key: 'addedFactors',
            values: { sum: value, a: shown.rows, b: shown.cols },
            pulse: 'row',
          }
        : { key: 'memoryMiss' },
    };
  }
  const help = totalHelp(state, value);
  // Only slips the game cannot explain move the help on to the recipe card.
  const known = [
    'addedFactors',
    'ghostFull',
    'ghostsFull',
    'biteFull',
    'onePiece',
    'oneTwin',
  ].includes(help.key);
  const slipped: OrderState = {
    ...state,
    slips: state.slips + 1,
    totalSlips: state.totalSlips + (known ? 0 : 1),
  };
  return { state: slipped, right: false, help };
}

/**
 * Escalating help for a wrong total. Known mistakes get their own prompt: adding the factors,
 * giving only one piece, or forgetting the nibbled row. Otherwise the first slip restates the
 * child's own piece values and the next ones show the picture card with other numbers.
 */
function totalHelp(state: OrderState, value: number): Help {
  const shown = shownFact(state);
  const values = state.values.filter((v): v is number => v !== null);
  if (
    shown.rows > 1 &&
    shown.cols > 1 &&
    value === shown.rows + shown.cols &&
    shown.rows + shown.cols !== product(shown)
  )
    return {
      key: 'addedFactors',
      values: { sum: value, a: shown.rows, b: shown.cols },
      pulse: 'row',
    };
  const { bite } = state.fact;
  if (bite && value === state.ghostValue) return { key: 'biteFull', pulse: 'ghost' };
  if (state.ghost && value === state.ghostValue)
    return { key: state.ghosts > 1 ? 'ghostsFull' : 'ghostFull', pulse: 'ghost' };
  if (values.length > 1 && values.includes(value)) {
    const twins = values.every((v) => v === values[0]);
    return { key: twins ? 'oneTwin' : 'onePiece', pulse: 'pieces' };
  }
  if (state.totalSlips === 0) {
    if (bite && state.ghostValue !== null)
      return {
        key: 'ownBite',
        values: { full: state.ghostValue, n: product(bite) },
        pulse: 'ghost',
      };
    if (state.ghost && state.ghostValue !== null)
      return {
        key: eatsHalf(state) ? 'ownHalf' : state.ghosts > 1 ? 'ownGhosts' : 'ownGhost',
        values: { full: state.ghostValue, g: state.ghosts, line: ghostLine(state) },
        pulse: 'ghost',
      };
    if (values.length > 1) {
      const twins = values.every((v) => v === values[0]);
      return twins
        ? { key: 'ownTwins', values: { n: values.length, v: values[0] }, pulse: 'pieces' }
        : { key: 'ownPieces', list: values, pulse: 'pieces' };
    }
    return { ...pieceHelp(shown, value)!, piece: 0 };
  }
  return { key: 'lookCard', card: true };
}

/** Starts cutting a baked tray another way, for the flexibility bonus. */
export function tryAnotherWay(stage: BakeryStage, state: OrderState): OrderState {
  if (stage.trick === 'shape' && state.phase === 'baked' && !state.firstWay)
    return {
      ...state,
      firstWay: 'shape',
      firstSum: waySum(state),
      phase: 'fill',
      filled: emptyTray(stage, state.fact),
    };
  if (state.phase !== 'baked' || state.firstWay || (!state.cuts.length && !state.ghost))
    return state;
  return {
    ...state,
    firstWay: cutSignature(state),
    firstSum: waySum(state),
    phase: 'cut',
    dir: null,
    cuts: [],
    cross: null,
    ghost: null,
    ghosts: 0,
    values: [],
    active: 0,
  };
}

/** The sum a cut tray was worked out with, or null before every piece is named. */
export function waySum(state: OrderState): WaySum | null {
  if (state.ghost) {
    return state.ghostValue === null
      ? null
      : { parts: [state.ghostValue, state.ghosts * ghostLine(state)], ghost: true };
  }
  // A tray built for a number of cookies: its own shape.
  if (state.phase === 'baked' && !state.memory && !state.cuts.length && !state.fact.bite)
    return { parts: [state.fact.rows, state.fact.cols], ghost: false, shape: true };
  if (!state.cuts.length || state.values.some((value) => value === null)) return null;
  return { parts: state.values as number[], ghost: false };
}

/** Whether the cut made is the level's trick. */
export function usedTrick(stage: BakeryStage, state: OrderState): boolean {
  if (stage.trick === 'turn') return state.turned;
  if (stage.trick === 'read') return false;
  // Building the right tray, or working out a bite, at the first go is the trick.
  if (builds(stage) || state.fact.bite) return state.slips === 0;
  if (state.ghost) return true;
  if (!state.dir || !state.cuts.length) return false;
  const shown = shownFact(state);
  const size = state.dir === 'rows' ? shown.rows : shown.cols;
  const pieces = orderPieces(state);
  if (stage.trick === 'cross')
    return pieces.some((piece) => piece.rows === 10 && piece.cols === 10);
  if (stage.trick === 'tenRows')
    return size > 10 && pieces.length === 2 && endsAtTen(pieces, state.dir);
  if (stage.trick === 'square')
    return pieces.some((piece) => piece.rows === piece.cols && piece.rows > 1);
  const parts = pieces
    .map((piece) => (state.dir === 'rows' ? piece.rows : piece.cols))
    .sort((a, b) => a - b);
  const equal = parts.every((part) => part === parts[0]);
  if (stage.trick === 'free')
    return (equal && parts.length > 1) || parts.every((part) => [1, 2, 5, 10].includes(part));
  if (size !== stage.table) return false;
  if (stage.trick === 'oneMore') return parts.length === 2 && parts[0] === 1;
  if (stage.trick === 'fiveSplit') return parts.length === 2 && parts.includes(5);
  if (stage.trick === 'double')
    return (
      (equal && (parts.length === 2 || parts.length === 4)) ||
      (parts.length === 3 &&
        parts[0] === size / 4 &&
        parts[1] === size / 4 &&
        parts[2] === size / 2)
    );
  return false;
}

/** Whether one of the pieces is ten rows (or columns), from either end. */
const endsAtTen = (pieces: readonly Piece[], dir: CutDir) =>
  pieces.some((piece) => (dir === 'rows' ? piece.rows : piece.cols) === 10);

/** The gaps that glow for the level's trick: a suggestion, any cut along a gap is fine. */
export function guideGaps(
  stage: BakeryStage,
  state: OrderState,
): { dir: CutDir; gaps: number[] } | null {
  if (state.phase !== 'cut' || state.firstWay) return null;
  const shown = shownFact(state);
  if (stage.trick === 'cross') {
    const dir = knifeDirs(stage, state)[0];
    return { dir, gaps: [10] };
  }
  if (stage.trick === 'tenRows' || stage.trick === 'square') {
    const dir: CutDir = shown.rows > shown.cols ? 'rows' : 'cols';
    return { dir, gaps: [stage.trick === 'tenRows' ? 10 : Math.min(shown.rows, shown.cols)] };
  }
  if (!stage.table) return null;
  const dir: CutDir | null =
    shown.rows === stage.table ? 'rows' : shown.cols === stage.table ? 'cols' : null;
  if (!dir || (state.dir && state.dir !== dir)) return null;
  const t = stage.table;
  const gaps =
    stage.trick === 'oneMore'
      ? [t - 1]
      : stage.trick === 'fiveSplit'
        ? [5]
        : stage.trick === 'double'
          ? state.cuts.length
            ? [t / 4, (3 * t) / 4].filter(Number.isInteger)
            : [t / 2]
          : [];
  const open = gaps.filter((gap) => !state.cuts.includes(gap));
  return open.length ? { dir, gaps: open } : null;
}

/**
 * Four big choices for a piece: the product, the added factors, and near misses (a row too
 * many or too few, one off, ten off). The near misses are drawn so that the answer can be the
 * smallest, the biggest or anywhere between: with "a row more" and "a row less" every time, the
 * answer was always the middle one and could be picked without working anything out.
 */
export function pieceChoices(piece: Fact, random: Random = Math.random): number[] {
  const { rows, cols } = piece;
  const answer = rows * cols;
  const usable = (value: number, taken: readonly number[]) =>
    value > 0 && value <= 200 && value !== answer && !taken.includes(value);
  const sum = rows > 1 && cols > 1 && usable(rows + cols, []) ? [rows + cols] : [];
  const steps = [...new Set([cols, rows, 1, 10, 2 * cols])];
  const above = shuffled(
    random,
    steps.map((step) => answer + step),
  );
  const below = shuffled(
    random,
    steps.map((step) => answer - step),
  );
  // How many near misses sit under the answer: any number, as far as small answers allow.
  const misses = 3 - sum.length;
  const target = Math.floor(random() * (misses + 1));
  const near: number[] = [];
  while (near.length < misses) {
    const taken = [...sum, ...near];
    const under = near.filter((value) => value < answer).length;
    const [side, other] = under < target ? [below, above] : [above, below];
    const value =
      side.find((item) => usable(item, taken)) ?? other.find((item) => usable(item, taken));
    if (value === undefined) break;
    near.push(value);
  }
  const picked = [...sum, ...near];
  return shuffled(random, [answer, ...picked]);
}

function shuffled<T>(random: Random, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

/** The picture card: the level's trick worked through with other numbers than the order's. */
export interface TrickCard {
  readonly rows: number;
  readonly cols: number;
  /** Row parts the card's tray is cut into; a negative part is that many nibbled ghost rows. */
  readonly parts: readonly number[];
  /** A tray cut both ways: its column parts. */
  readonly across?: readonly number[];
  /** A tray with a bite in its corner. */
  readonly bite?: { readonly rows: number; readonly cols: number };
}

export function trickCard(stage: BakeryStage, state: OrderState): TrickCard {
  const shown = shownFact(state);
  const avoid = new Set([shown.rows, shown.cols]);
  const total = product(shown);
  const other = (values: readonly number[], rows: (value: number) => number) =>
    values.find((value) => !avoid.has(value) && rows(value) * value !== total) ?? values[0];
  if (stage.trick === 'cross') {
    const side = other([12, 13, 11, 14], (value) => value);
    return { rows: side, cols: side, parts: [10, side - 10], across: [10, side - 10] };
  }
  if (stage.trick === 'tenRows') {
    const cols = other([4, 3, 5, 6], () => 12);
    return { rows: 12, cols, parts: [10, 2] };
  }
  if (stage.trick === 'square') {
    const cols = other([4, 3, 5, 6], (value) => value + 1);
    return { rows: cols + 1, cols, parts: [cols, 1] };
  }
  if (stage.trick === 'bite') {
    const cols = other([6, 5, 7, 8], () => 4);
    return { rows: 4, cols, parts: [4], bite: { rows: 2, cols: 3 } };
  }
  if (builds(stage)) {
    const cols = stage.trick === 'shape' ? 6 : other([4, 3, 6, 5], () => 6);
    return stage.trick === 'shape'
      ? { rows: total === 12 ? 3 : 2, cols, parts: [total === 12 ? 3 : 2] }
      : { rows: 6, cols, parts: [5, 1] };
  }
  const rowsFor = (): number => {
    if (stage.table)
      return stage.table === shown.rows || stage.table === shown.cols ? stage.table : shown.rows;
    return shown.rows >= 3 ? shown.rows : 6;
  };
  let rows =
    stage.trick === 'read' || stage.trick === 'turn' ? (shown.rows === 4 ? 3 : 4) : rowsFor();
  if (state.ghost) rows = state.ghost === 'rows' ? shown.rows : shown.cols;
  const cols =
    [4, 3, 6, 8, 7, 2, 9, 5].find((value) => !avoid.has(value) && rows * value !== total) ?? 4;
  const ghosts = state.ghost || stage.trick !== 'free' ? (GHOSTS[stage.trick]?.[rows] ?? 0) : 0;
  const parts: number[] = ghosts
    ? [rows + ghosts, -ghosts]
    : stage.trick === 'read' || stage.trick === 'turn'
      ? [rows]
      : stage.trick === 'oneMore'
        ? [rows - 1, 1]
        : stage.trick === 'double' && rows % 2 === 0
          ? [rows / 2, rows / 2]
          : rows > 5
            ? [5, rows - 5]
            : rows > 2
              ? [2, rows - 2]
              : [1, rows - 1];
  return { rows, cols, parts };
}
