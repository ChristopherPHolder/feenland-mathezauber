import type { CarpetFrame, Loom, Piece } from './carpet-frame';
import {
  allKnots,
  answerTo,
  askOf,
  bigStrips,
  firstStrips,
  foldLines,
  knotsIn,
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

export function loomOf(task: Task): Loom {
  const { kind, strips, knots, loose, holes } = task;
  switch (kind) {
    case 'share':
      // The room says no more than the choice of tens does.
      return { kind, room: Math.ceil(strips / 10) * 10, knots, across: loose ? 3 : 2, down: 1 };
    case 'round':
      return { kind, room: Math.max(strips, bigStrips(task)), knots, across: 2, down: 1 };
    case 'swap':
      return { kind, room: strips, knots: knots * 2, across: 2, down: 2, weave: { strips, knots } };
    case 'hole':
      return { kind, room: strips, knots, across: 1, down: 1, holes };
    case 'blocks':
      return { kind, room: strips, knots, across: strips / 10, down: knots / 10 };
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
  readonly from?: number;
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
      from: cut.from,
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
    case 'join': {
      const first = task.first!;
      const sewn = answered.together !== undefined;
      // Sewn together it is one carpet, and the sum over the pad says how big.
      const text = sewn ? '' : undefined;
      return {
        ...view,
        cut: !sewn,
        pieces: [
          piece({ c: 0, strips: first, text }),
          piece({ c: first, strips: strips - first, column: 1, text }),
        ],
      };
    }
    case 'swap': {
      const half = strips / 2;
      if (answered.half === undefined)
        return {
          ...view,
          pieces: [
            piece({ c: 0, strips: half, from: 0, text: '' }),
            piece({ c: half, strips: half, from: half, column: 1, text: '' }),
          ],
        };
      return {
        ...view,
        cut: !solved,
        pieces: [
          piece({ c: half / 2, strips: half, from: 0 }),
          piece({ c: half / 2, r: knots, strips: half, from: half, row: 1 }),
        ],
      };
    }
    case 'round': {
      const tens = bigStrips(task);
      const [asksBig, asksOff] = [answered.big === undefined, answered.off === undefined];
      if (tens < strips)
        return {
          ...view,
          cut: !solved,
          pieces: [
            piece({ c: 0, strips: tens, ask: 'big' }),
            piece({ c: tens, strips: strips - tens, column: 1, ask: 'off' }),
          ],
        };
      const whole = piece({
        c: 0,
        strips,
        ask: asksBig ? 'big' : undefined,
        text: `${asksBig ? tens : strips} ${times} ${knots}`,
      });
      if (solved) return { ...view, cut: false, pieces: [whole] };
      return {
        ...view,
        cut: !asksBig,
        pieces: [
          whole,
          piece({
            c: strips,
            strips: tens - strips,
            column: 1,
            ask: asksBig ? undefined : 'off',
            text: asksBig || !asksOff ? (asksBig ? '' : `${answered.off}`) : undefined,
            spare: true,
          }),
        ],
      };
    }
    case 'hole':
      return { ...view, cut: false, pieces: [piece({ c: 0, strips })] };
    case 'blocks':
      return {
        ...view,
        cut: !solved,
        pieces: Array.from({ length: knotsIn(task) / 100 }, (_, n) => {
          const column = n % (strips / 10);
          const row = Math.floor(n / (strips / 10));
          return piece({
            c: column * 10,
            r: row * 10,
            strips: 10,
            knots: 10,
            column,
            row,
            text: '100',
          });
        }),
      };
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
          pieces: [
            ...pieces,
            piece({ c: first, strips: answered.more, column: 1 }),
            // What fills no strip hangs beside them, too short.
            ...(task.loose
              ? [
                  piece({
                    c: strips,
                    strips: 1,
                    knots: task.loose,
                    column: 2,
                    ask: 'loose',
                    text: answered.loose === undefined ? '?' : undefined,
                  }),
                ]
              : []),
          ],
        };
      return {
        ...view,
        pieces,
        roll: {
          text: chosen
            ? answered.rest === undefined
              ? '?'
              : `${answered.rest}`
            : `${allKnots(task)}`,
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
    case 'together':
      return `${first} + ${strips - first}`;
    case 'half':
      return `${strips} ${divide} 2`;
    case 'big':
      return `${bigStrips(task)} ${times} ${knots}`;
    case 'off':
      return kind === 'hole'
        ? task.holes!.map((hole) => `${hole.strips} ${times} ${hole.knots}`).join(' + ')
        : `${Math.abs(task.gap!)} ${times} ${knots}`;
    case 'small':
      return `${strips / 10} ${times} ${kind === 'blocks' ? knots / 10 : knots}`;
    case 'rest':
      return `${allKnots(task)} − ${first} ${times} ${knots}`;
    case 'loose':
      return `${answered.rest} − ${answered.more} ${times} ${knots}`;
    case 'more':
      return `${answerTo(task, 'rest', answered)} ${divide} ${knots}`;
    case 'sum': {
      if (kind === 'share')
        return task.loose ? `${first} + ${answered.more}` : `${strips * knots} ${divide} ${knots}`;
      if (kind === 'swap') return `${strips / 2} ${times} ${knots * 2}`;
      if (kind === 'hole' || kind === 'round')
        return `${answered.big} ${task.gap! > 0 ? '+' : '−'} ${answered.off}`;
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
