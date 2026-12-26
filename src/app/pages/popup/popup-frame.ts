import type { ToyId } from '../../shared/toys/toy-list';
import { type Cell, cellAt, cellsOf, type Slot, unitsOf } from './popup-cross';
import { fixedCells, type PopupPlay } from './popup-game';
import type { PopupNeeds } from './popup-layout';
import type { SquareLook } from './popup-looks';

/** How a square looks. */
export type CellState =
  | 'empty'
  /** A letter of the child, or a printed one that may be wrong. */
  | 'put'
  | 'printed'
  /** Its word is right. */
  | 'solved'
  | 'wrong';
export interface CellView {
  readonly cell: Cell;
  readonly x: number;
  readonly y: number;
  readonly letter: string;
  readonly state: CellState;
  /** It belongs to the word that is being written, it is next, or it is part of the help. */
  readonly active: boolean;
  readonly cursor: boolean;
  readonly lit: boolean;
  /** The number of the word that begins here; 0: none, or there is only one word. */
  readonly number: number;
  /** Its place in its word: solved letters turn one after the other. */
  readonly n: number;
}
export interface PictureView {
  readonly toy: ToyId;
  readonly number: number;
  /** The word is right: the picture has its colours, and stands up. */
  readonly solved: boolean;
  /** Nobody knows yet what it is. */
  readonly blot: boolean;
  readonly active: boolean;
}
/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface PopupFrame {
  /** A number of its own for every fresh page. */
  readonly page: number;
  /** Which landscape is in the book. */
  readonly land: number;
  readonly columns: number;
  readonly rows: number;
  readonly list: boolean;
  /** Parts of words stand in the squares: they are broad. */
  readonly broad: boolean;
  /** Words are hidden here: every square of the page has a letter. */
  readonly grid: boolean;
  /** Is there a worm at all? It stays where it is while a page is turned. */
  readonly worm: boolean;
  readonly cells: readonly CellView[];
  readonly pictures: readonly PictureView[];
  /** How often a word was wrong: the squares shake. */
  readonly shakes: number;
  /** How near the worm is to the bookmark (0 to 1). Null: there is no worm. */
  readonly near: number | null;
  readonly late: boolean;
  /** play; the page is done and everything jumps; the last page of the round is done. */
  readonly mood: 'play' | 'glad' | 'party';
}
export const needsOf = (
  { columns, rows, pictures, list, broad, grid, worm }: PopupFrame,
  timed: boolean,
): PopupNeeds => ({ columns, rows, pictures: pictures.length, list, broad, grid, worm, timed });

/** The colours of a square. */
export function lookOf({ state, cursor, active, lit }: CellView): SquareLook {
  if (state === 'solved' || state === 'wrong') return state;
  if (cursor) return 'cursor';
  if (lit) return 'lit';
  if (state === 'empty') return active ? 'active' : 'empty';
  return active ? 'active' : state;
}

/** All squares of a page, with what they have in common. */
export function cellsIn(
  slots: readonly Slot[],
  numbered: boolean,
): readonly (Pick<CellView, 'cell' | 'x' | 'y' | 'number' | 'n'> & {
  readonly words: readonly number[];
})[] {
  const cells = new Map<
    Cell,
    { cell: Cell; x: number; y: number; number: number; n: number; words: number[] }
  >();
  slots.forEach((slot, word) => {
    const { x, y, down } = slot;
    for (let n = 0; n < unitsOf(slot).length; n++) {
      const [cx, cy] = down ? [x, y + n] : [x + n, y];
      const cell: Cell = `${cx},${cy}`;
      const one = cells.get(cell) ?? { cell, x: cx, y: cy, number: 0, n, words: [] };
      one.words.push(word);
      if (!n && numbered) one.number = word + 1;
      cells.set(cell, one);
    }
  });
  return [...cells.values()];
}

/** Every square of a page where words are hidden. Only those that were found turn. */
const gridOf = ({ page: { slots, columns, rows }, solved }: PopupPlay) =>
  Array.from({ length: columns * rows }, (_, at) => {
    const [x, y] = [at % columns, Math.floor(at / columns)];
    const cell = cellAt(x, y);
    const word = slots.findIndex((slot, n) => solved[n] && cellsOf(slot).includes(cell));
    return { cell, x, y, number: 0, n: word < 0 ? 0 : cellsOf(slots[word]!).indexOf(cell) };
  });

/** One moment of a page. `lit` are the squares of the help. */
export function frameOf(
  play: PopupPlay,
  more: Pick<PopupFrame, 'page' | 'land'> &
    Partial<Pick<PopupFrame, 'worm' | 'shakes' | 'near' | 'late' | 'mood'>> & {
      readonly lit?: ReadonlySet<Cell>;
    },
): PopupFrame {
  const { page, letters, solved, wrong, active, cursor } = play;
  const { slots, columns, rows, kind, clues } = page;
  const fixed = fixedCells(play);
  // Where a word is hidden is not told.
  const quiet = active === null || kind === 'place' || kind === 'find';
  const own = new Set(quiet ? [] : cellsOf(slots[active]!));
  const { lit, ...rest } = more;
  const labels = kind === 'place' && clues.includes('picture');
  const numbered = slots.length > 1 && kind !== 'find' && (kind !== 'place' || labels);
  return {
    worm: false,
    shakes: 0,
    near: null,
    late: false,
    mood: 'play',
    ...rest,
    columns,
    rows,
    list: kind !== 'find' && slots.every(({ x, down }) => !x && !down),
    grid: kind === 'find',
    broad: slots.some(({ units }) => !!units),
    cells: (kind === 'find' ? gridOf(play) : cellsIn(slots, numbered)).map(
      ({ cell, x, y, number, n }) => {
        const letter = letters.get(cell) ?? '';
        const state: CellState = wrong.has(cell)
          ? 'wrong'
          : fixed.has(cell)
            ? 'solved'
            : !letter
              ? 'empty'
              : kind === 'mend' || page.printed.has(cell)
                ? 'printed'
                : 'put';
        return {
          cell,
          x,
          y,
          number,
          n,
          letter,
          state,
          active: own.has(cell),
          cursor: cursor === cell,
          lit: !!lit?.has(cell),
        };
      },
    ),
    pictures: slots.map(({ toy }, n) => ({
      toy,
      number: numbered ? n + 1 : 0,
      solved: solved[n]!,
      blot: clues[n] !== 'picture',
      active: active === n,
    })),
  };
}

/** The letters turn one after the other, and then the picture stands up. */
export const TURNS = 0.07;
export const STANDS = 0.7;
/** The page is done: a moment to look at it, and then the next one comes over. */
export const LOOKS_AT = 1.9;
export const FLIPS = 1;
/** The last page, before the finish card comes. */
export const PARTY = 4;
