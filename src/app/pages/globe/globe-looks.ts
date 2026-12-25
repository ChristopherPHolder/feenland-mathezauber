import type { Continent } from './globe-geo';

/** The colours of the globe: one table for the 3D world, the flat scene and the photos. */
export const LAND: Readonly<Record<Continent | 'ru', string>> = {
  af: '#ffd05a',
  as: '#f79a72',
  eu: '#8fd06f',
  na: '#f2b04e',
  sa: '#5fc084',
  oc: '#f58fa8',
  an: '#fdfdff',
  ru: '#c9b06a',
};
/** The part of Russia that belongs to Europe has the colour of Europe, and the rest Asia's. */
export const URAL = 60;
export const SEA = { pole: '#8bd4f0', warm: '#2f97d8', shallow: '#86d3f1' } as const;
export const COAST = '#2f6d8f';
export const LINE = '#fffdf2';
export const INK = '#1b2a4a';
export const SKY = { top: '#4fb4ea', low: '#d9f3ff' } as const;
export const NIGHT = '#0d1436';
export const LAMP = '#ffd97a';
