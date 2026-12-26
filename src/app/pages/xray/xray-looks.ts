import type { OrganId } from './xray-parts';

/** The colours of the clinic, for the flat scene, the light and the 3D room alike. */
export const EDGE = '#3a2a55';
export const FILM = {
  dark: '#0d2347',
  deep: '#123a6b',
  shade: '#5f8fc4',
  bone: '#ecf8ff',
} as const;
export const LIT = '#ffd23e';
export const WRONG = '#ff8a7a';
export const ORGAN_COLOURS: Readonly<Record<OrganId, string>> = {
  brain: '#f7a8c4',
  nose: '#8fd3f0',
  mouth: '#ef6f86',
  gullet: '#e9a06a',
  windpipe: '#9fd8ef',
  lungs: '#f39bb0',
  heart: '#e8354f',
  liver: '#a9472f',
  stomach: '#f0a23c',
  smallGut: '#f7c3ac',
  largeGut: '#cf7a6a',
};
/** Plaster casts may have a colour of their own today. */
export const CASTS = ['#ffffff', '#ffd98a', '#a9dcf2', '#c9eab4'] as const;
export const ROOM = {
  wall: '#cdebe8',
  low: '#8fcfcb',
  floor: '#e9d9bd',
  tile: '#dcc8a6',
  podium: '#f6fffe',
  ring: '#58a9a6',
  wood: '#c98f55',
  paper: '#fff6df',
  trim: '#f2b35a',
} as const;
