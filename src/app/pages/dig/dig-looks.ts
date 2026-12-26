/** The colours of the dig: one table for the 3D world, the flat scene and the cards. */
export const INK = '#3a2a20';
export const SKY = { high: '#8fd3ef', low: '#ffe9b8' } as const;
export const SUN = '#ffd25e';
export const DUNES = {
  far: '#f3cf8e',
  near: '#e9b869',
  ground: '#dfa552',
  dark: '#c98a3c',
} as const;
/** The old wall, its plaques, and where a square is bare. */
export const WALL = {
  stone: '#d9bf96',
  light: '#efdcb8',
  dark: '#94714a',
  bare: '#7a5532',
  hollow: '#6a4828',
} as const;
export const PLAQUE = { plain: '#f6e3bb', read: '#c9ab7b', look: '#ffd84a' } as const;
/** A round number: all the stones of its line. */
export const ROUND = '#6a48a8';
export const SAND = { base: '#f0cb84', light: '#fbe3ae', dark: '#d6a85c' } as const;
export const FLAG = '#e0454f';
export const STORM = '#c98f4a';

/** The three meerkats of the dig, each with something of its own. */
export type Wear = 'hat' | 'scarf' | 'goggles';
export const KATS: readonly { readonly wear: Wear; readonly fur: string; readonly dark: string }[] =
  [
    { wear: 'hat', fur: '#d8a566', dark: '#8a5c34' },
    { wear: 'scarf', fur: '#c98f55', dark: '#744a29' },
    { wear: 'goggles', fur: '#e4b87e', dark: '#96683d' },
  ];
