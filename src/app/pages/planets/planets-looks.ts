import type { Body, Planet } from './planets-sky';

/** The colours of the sky: one table for the 3D world, the flat scene and the buttons. */
export const SKY = '#141233';
export const SKY_LOW = '#3a2f7d';
export const INK = '#1d1740';
export const PATH = '#8f8ae0';
export const PATH_OPEN = '#ffe680';
export const SUN_LOOK = { base: '#ffc531', light: '#ffe98a', edge: '#ff8f1f' } as const;
export const HOT = '#ff5a2e';
export const COLD = '#8fdcff';

export interface PlanetLook {
  readonly base: string;
  readonly light: string;
  readonly dark: string;
  readonly spots: string;
}
export const LOOKS: Readonly<Record<Planet, PlanetLook>> = {
  mercury: { base: '#b7aca2', light: '#d5ccc3', dark: '#857a72', spots: '#958a81' },
  venus: { base: '#f0c878', light: '#fbe5b0', dark: '#c98f3c', spots: '#e0ab55' },
  earth: { base: '#3d8fe8', light: '#8ec6ff', dark: '#205db0', spots: '#5dbb63' },
  mars: { base: '#e0663a', light: '#f59a6c', dark: '#a83f20', spots: '#b94c28' },
  jupiter: { base: '#ecc9a0', light: '#fbe9d0', dark: '#b97f55', spots: '#c98f66' },
  saturn: { base: '#eed28a', light: '#fbeebf', dark: '#b8944a', spots: '#d9b765' },
  uranus: { base: '#9fe3e6', light: '#d2f6f5', dark: '#5bafb9', spots: '#83d0d8' },
  neptune: { base: '#4f74ee', light: '#8fadff', dark: '#2c48b4', spots: '#3a5bd4' },
};
/** What fades out at the edge of a picture of somebody: used for sparkles and trails. */
export const colorOf = (body: Body): string => (body === 'sun' ? SUN_LOOK.base : LOOKS[body].light);
/** Saturn lies at an angle, and Uranus has tipped right over. */
export const TILT: Readonly<Record<Planet, number>> = {
  mercury: 0,
  venus: 0.05,
  earth: -0.41,
  mars: -0.44,
  jupiter: -0.05,
  saturn: -0.47,
  uranus: -1.45,
  neptune: -0.49,
};
/** How far the rings reach, in radii of the planet. */
export const RING_FROM = 1.28;
export const RING_TO = 2.05;
