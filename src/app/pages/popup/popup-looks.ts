/** The colours of the book: one table for the 3D world, the flat scene and the desk. */
export const INK = '#2b2140';
export const DESK = { wood: '#a9683c', dark: '#8c5230', light: '#bb7a4b' } as const;
export const COVER = { cloth: '#8e2f4b', dark: '#6d1f38', gold: '#f0c04a' } as const;
export const PAPER = {
  page: '#fff8e7',
  edge: '#eadbb9',
  line: '#dccaa2',
  fold: '#d9c79f',
} as const;
/** A square: its paper and its rim. */
export const SQUARES = {
  empty: { paper: '#ffffff', rim: '#b9a884' },
  active: { paper: '#fff3c0', rim: '#c99a1e' },
  cursor: { paper: '#ffd84a', rim: '#a86f00' },
  put: { paper: '#ffffff', rim: '#7a6aa8' },
  printed: { paper: '#f4ead2', rim: '#a08d62' },
  wrong: { paper: '#ffc9c4', rim: '#b3342d' },
  lit: { paper: '#c4ecff', rim: '#1f7fb0' },
  solved: { paper: '#c9efc4', rim: '#2f8a45' },
} as const;
export type SquareLook = keyof typeof SQUARES;
export const WORM = {
  body: '#7cc04b',
  light: '#a9dd78',
  dark: '#4d8a2c',
  glass: '#3a2a55',
} as const;
export const MARK = { gold: '#ffc83a', deep: '#c98a12' } as const;
export const BLOT = '#3b3560';

/** The same colour before the book has its words again: pencil on paper. */
export function pale(color: string): string {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
  const light = 0.3 * r! + 0.59 * g! + 0.11 * b!;
  const to = 176 + light * 0.27;
  return `#${[1, 0.985, 0.94]
    .map((warm) =>
      Math.round(to * warm)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
