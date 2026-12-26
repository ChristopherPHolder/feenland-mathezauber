/** The colours of the dining room: one table for the 3D world, the flat scene and the desk. */
export const INK = '#2b2140';
export const WALL = {
  high: '#a9dccf',
  low: '#cdeee2',
  stripe: '#bbe5d9',
  rail: '#f7f1df',
  shelf: '#c98a52',
  shelfDark: '#a56a38',
} as const;
export const CLOTH = {
  base: '#fffaf0',
  check: '#f8e6d3',
  cross: '#f3d5bc',
  hem: '#e58b6d',
  hemDark: '#c96d51',
} as const;
export const PLATE = { rim: '#ffffff', shade: '#dfe3ee', well: '#f1f3f9' } as const;
export const LAMP = { shade: '#ef6f5e', light: '#ffe9a6', cord: '#5b4a5f' } as const;
export const MOUTH = { dark: '#5a1734', tongue: '#ff7f92', tooth: '#fffdf4' } as const;
/** Rings round a thing, filled with `inside`, so that a yellow thing can be seen in the yellow one. */
export const LIGHT = {
  inside: '#fffdf4',
  help: '#ffc21a',
  cursor: '#7cc6ff',
  chosen: '#8b5cd6',
} as const;

/** Somebody who comes to dinner. Never red, yellow, green or blue: that could be a hint. */
export interface Look {
  /** The same in every language. */
  readonly name: string;
  readonly fur: string;
  readonly deep: string;
  readonly belly: string;
  readonly top: 'horns' | 'ears' | 'spikes' | 'tuft' | 'stalks';
  readonly eyes: 1 | 2 | 3;
}
export const LOOKS: readonly Look[] = [
  {
    name: 'Grombo',
    fur: '#8b5cd6',
    deep: '#6a3fb3',
    belly: '#c9b0f2',
    top: 'horns',
    eyes: 2,
  },
  {
    name: 'Ziko',
    fur: '#f08a3a',
    deep: '#c9651a',
    belly: '#ffd2a3',
    top: 'spikes',
    eyes: 1,
  },
  {
    name: 'Lula',
    fur: '#e7609c',
    deep: '#b83d76',
    belly: '#ffc2dc',
    top: 'ears',
    eyes: 2,
  },
  {
    name: 'Brumo',
    fur: '#7a5a4c',
    deep: '#583d32',
    belly: '#d8bba6',
    top: 'tuft',
    eyes: 3,
  },
  {
    name: 'Zubo',
    fur: '#6b6f85',
    deep: '#4b4e63',
    belly: '#cfd2e2',
    top: 'stalks',
    eyes: 2,
  },
];
/**
 * Waves of heat that rise from the tummy to the ears while the time runs out. Between them the fur
 * is to be seen: the answers tell two guests apart by it. `step` is from one wave to the next.
 */
export const HUNGER = { hot: '#ffd9c4', cover: 0.8, step: 0.21, wave: 0.075 } as const;
/** So high the waves reach, in the height of a monster above the table; null is not hungry. */
export const hungerTop = (near: number | null): number =>
  near === null ? -0.4 : 0.1 + Math.max(0, Math.min(1, near)) * 2.15;
/** The signs for a colour. */
export const PAINT_BLOTS = {
  red: '#e5332f',
  yellow: '#ffcf1a',
  green: '#3fa544',
  blue: '#2f7fe0',
} as const;
