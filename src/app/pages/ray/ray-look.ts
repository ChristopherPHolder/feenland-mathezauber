import type { Light } from './ray-optics';

/** The colours of light, and of what waits for it. */
export const LIGHT: Readonly<Record<Light | 'moon', string>> = {
  sun: '#ffd35c',
  red: '#ff5546',
  blue: '#4a9bff',
  green: '#45d96c',
  moon: '#cfe2ff',
};
/** Deeper, for glass and for signs on light ground. */
export const GLASS = { red: '#d8362b', blue: '#2a6fd8', green: '#1f9a45' } as const;
/** Every colour has a sign of its own, so nobody needs to tell red from green: a ball, a square on its tip, a triangle. */
export const SIGNS = {
  red: 'M0-7a7 7 0 1 0 .01 0z',
  blue: 'M0-9L9 0L0 9L-9 0z',
  green: 'M0-8L9 7H-9z',
} as const;
export const LOOK = {
  jungle: '#1f5a4a',
  tile: '#e9d6ab',
  tile2: '#d9bf8d',
  tile3: '#1f9c9a',
  tile4: '#d8573f',
  joint: '#a58a5c',
  wall: '#d9a566',
  wall2: '#c48c50',
  gold: '#f4b52e',
  moss: '#7fae4c',
  moss2: '#5d9443',
  leaf: '#3f9a52',
  leaf2: '#2f7f4a',
  bronze: '#d99a3a',
  bronze2: '#a86a1f',
  silver: '#dfe9f5',
  face: '#eaf6ff',
  stone: '#a7a79c',
  stone2: '#85867c',
  wood: '#8a5a34',
  crystal: '#b48cf0',
  sky: '#ffe9a8',
} as const;
/** What joins two mirrors that turn together: colours that light does not have here. */
export const CHAINS = ['#7a3fd0', '#e8741f', '#c22f84'] as const;
