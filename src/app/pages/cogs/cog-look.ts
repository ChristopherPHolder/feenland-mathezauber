import type { Size, Way } from './cog-gears';

/** Every size has its colour, wherever it is. */
export const COGS: Readonly<Record<Size, { readonly face: string; readonly dark: string }>> = {
  1: { face: '#ff8a66', dark: '#b8432a' },
  2: { face: '#ffc93c', dark: '#b8780f' },
  3: { face: '#5ab8e8', dark: '#1f6c99' },
};
/** To the right, and to the left. The arrows say it as well: nobody has to know the colours. */
export const WAYS: Readonly<Record<Way, string>> = { [1]: '#6a35d9', [-1]: '#0a7d4b' };
export const LOOK = {
  velvet: '#7a3363',
  velvet2: '#8b4173',
  frame: '#f2b63c',
  frame2: '#c98412',
  box: '#8a4a2f',
  box2: '#73391f',
  peg: '#ffe39a',
  steel: '#c9d3e0',
  steel2: '#8d9ab3',
  belt: '#4a3040',
  mark: '#ffd9a0',
  ring: '#fff3b0',
  wax: '#fff6e0',
  flame: '#ffb02e',
  ink: '#2b2140',
} as const;
/** Dancers are drawn four units high. */
export const DANCER_SIZE = 0.42;
/** On a small cog there is less room for the hamster. */
export const hamsterSize = (size: Size): number => (size === 1 ? 0.29 : 0.38);
