import type { CarpetFrame, Loom, Piece } from './carpet-frame';
import {
  answerTo,
  askOf,
  firstStrips,
  foldLines,
  type Answers,
  type Ask,
  type Task,
} from './carpet-tasks';

/** What the child has done in this turn so far. */
export interface Work {
  /** Where the fold is held, before the child lets go of it. */
  readonly hold: number;
  readonly answered: Answers;
  readonly solved: boolean;
}
export const NO_WORK: Work = { hold: 1, answered: {}, solved: false };

export function loomOf({ kind, strips, knots }: Task): Loom {
  switch (kind) {
    case 'share':
      // The room says no more than the choice of tens does.
      return { kind, room: Math.ceil(strips / 10) * 10, knots, across: 2, down: 1 };
    case 'nearly':
      return { kind, room: strips + 1, knots, across: 2, down: 1 };
    case 'tens':
      return { kind, room: strips, knots, across: strips / 10, down: 1 };
    case 'quarters':
      return { kind, room: strips, knots, across: 2, down: 2 };
    default:
      return { kind, room: strips, knots, across: 2, down: 1 };
  }
}

interface Cut {
  readonly c: number;
  readonly strips: number;
  readonly r?: number;
  readonly knots?: number;
  readonly column?: number;
  readonly row?: number;
  readonly ask?: Ask;
  readonly text?: string;
  readonly spare?: boolean;
}

/** The pieces on the frame, and what is still rolled up. `times`: how the language writes ×. */
export function loomView(
  task: Task,
  { hold, answered, solved }: Work,
  times: string,
): Pick<CarpetFrame, 'loom' | 'pieces' | 'cut' | 'fold' | 'roll'> {
  const loom = loomOf(task);
  const { kind, strips, knots } = task;
  const now = solved ? null : askOf(task, answered);
  const piece = (cut: Cut): Piece => {
    const high = cut.knots ?? knots;
    const known = cut.ask !== undefined && answered[cut.ask] !== undefined;
    return {
      strips: cut.strips,
      knots: high,
      c: cut.c,
      r: cut.r ?? 0,
      column: cut.column ?? 0,
      row: cut.row ?? 0,
      text: cut.text ?? (known ? `${answered[cut.ask!]}` : `${cut.strips} ${times} ${high}`),
      known,
      active: now !== null && cut.ask === now,
      spare: cut.spare ?? false,
    };
  };
  const view = { loom, cut: true, fold: null, roll: null } as const;
  switch (kind) {
    case 'fold': {
      const folded = answered.fold !== undefined;
      const at = answered.fold ?? nearestLine(task, hold);
      return {
        ...view,
        cut: folded && !solved,
        fold: folded ? null : at,
        pieces: [
          piece({ c: 0, strips: at, ask: 'left' }),
          piece({ c: at, strips: strips - at, column: 1, ask: 'right' }),
        ],
      };
    }
    case 'pair': {
      if (answered.pair === undefined)
        return { ...view, cut: false, pieces: [piece({ c: 0, strips })] };
      const at = firstStrips(task, answered);
      return {
        ...view,
        cut: !solved,
        pieces: [piece({ c: 0, strips: at }), piece({ c: at, strips: strips - at, column: 1 })],
      };
    }
    case 'nearly': {
      const big = answered.big !== undefined;
      const whole = piece({
        c: 0,
        strips,
        ask: big ? undefined : 'big',
        text: big ? `${strips} ${times} ${knots}` : `${strips + 1} ${times} ${knots}`,
      });
      if (solved) return { ...view, cut: false, pieces: [whole] };
      return {
        ...view,
        cut: big,
        pieces: [
          whole,
          piece({ c: strips, strips: 1, column: 1, text: big ? `${knots}` : '', spare: true }),
        ],
      };
    }
    case 'tens':
      return {
        ...view,
        cut: !solved,
        pieces: Array.from({ length: strips / 10 }, (_, n) =>
          piece({ c: n * 10, strips: 10, column: n, text: '10' }),
        ),
      };
    case 'share': {
      const chosen = strips < 20 || answered.chunk !== undefined;
      const first = firstStrips(task, answered);
      const pieces = chosen ? [piece({ c: 0, strips: first })] : [];
      if (answered.more !== undefined)
        return {
          ...view,
          cut: !solved,
          pieces: [...pieces, piece({ c: first, strips: answered.more, column: 1 })],
        };
      return {
        ...view,
        pieces,
        roll: {
          text: chosen
            ? answered.rest === undefined
              ? '?'
              : `${answered.rest}`
            : `${strips * knots}`,
        },
      };
    }
    case 'quarters':
      return {
        ...view,
        cut: !solved,
        pieces: [
          piece({ c: 0, strips: 10, r: 0, knots: 10, ask: 'left' }),
          piece({ c: 10, strips: strips - 10, r: 0, knots: 10, column: 1, ask: 'right' }),
          piece({ c: 0, strips: 10, r: 10, knots: knots - 10, row: 1, ask: 'left2' }),
          piece({
            c: 10,
            strips: strips - 10,
            r: 10,
            knots: knots - 10,
            column: 1,
            row: 1,
            ask: 'right2',
          }),
        ],
      };
  }
}

/** The fold snaps to the nearest place where the carpet can be folded. */
export function nearestLine(task: Task, at: number): number {
  return foldLines(task).reduce((best, line) =>
    Math.abs(line - at) < Math.abs(best - at) ? line : best,
  );
}

/** The line of numbers over the pad: what the typed number stands for. */
export function sumLine(
  task: Task,
  answered: Answers,
  signs: { readonly times: string; readonly divide: string },
): string {
  const ask = askOf(task, answered);
  const { strips, knots, kind } = task;
  const { times, divide } = signs;
  const first = firstStrips(task, answered);
  switch (ask) {
    case 'left':
    case 'right':
    case 'left2':
    case 'right2': {
      const second = ask === 'right' || ask === 'right2';
      const high =
        kind !== 'quarters' ? knots : ask === 'left2' || ask === 'right2' ? knots - 10 : 10;
      return `${second ? strips - first : first} ${times} ${high}`;
    }
    case 'big':
      return `${strips + 1} ${times} ${knots}`;
    case 'small':
      return `${strips / 10} ${times} ${knots}`;
    case 'rest':
      return `${strips * knots} − ${first} ${times} ${knots}`;
    case 'more':
      return `${answerTo(task, 'rest', answered)} ${divide} ${knots}`;
    case 'sum': {
      if (kind === 'share') return `${strips * knots} ${divide} ${knots}`;
      const parts = (['left', 'right', 'left2', 'right2'] as const)
        .map((one) => answered[one])
        .filter((one) => one !== undefined);
      return parts.length ? parts.join(' + ') : `${strips} ${times} ${knots}`;
    }
    case 'fold':
    case 'pair':
    case 'chunk':
      return '';
  }
}
