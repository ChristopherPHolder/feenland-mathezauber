import { DOWN, LEFT, RIGHT, UP } from './maze-board';

/** What the flat scene and the 3D world paint with. */
export const LOOK = {
  hall: '#5a3726',
  plank: '#8a5836',
  plank2: '#7d4e2f',
  rim: '#4a2a1c',
  rim2: '#d6a24a',
  floor: '#b98352',
  way: '#f4dfb2',
  edge: '#d9b97c',
  near: '#ffd23e',
  far: '#6fd0ff',
  wood: '#6b3f26',
  wood2: '#8c5836',
  gold: '#e2b04a',
  cream: '#fff6e2',
  ink: '#2a2140',
} as const;
/** A hatch in the floor: its rim, the dark below, and the steps that lead down. */
export const HATCH = { rim: '#8f5fd6', hole: '#241433', step: '#b48ff0' } as const;
export const HATCH_WIDE = 0.18;
export const STEPS = 'M-.09 -.075h.18M-.1 -.02h.2M-.08 .035h.16M-.045 .085h.09';
/** Spines on a shelf: quiet colours, so the way stands out. */
export const SPINES = ['#8e3b46', '#2f6f73', '#46518c', '#7a7a3a', '#b8813a', '#6b4a86'] as const;
/** The rings under the books, and the scarves of those who look for them. */
export const OWN = ['#ffc42e', '#2f86ea'] as const;

/** How wide a way is, and how high the shelves are, in pieces of floor. */
export const WAY = 0.42;
export const PIECE = 0.96;
export const HIGH = 0.3;

export interface Patch {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
}
const HALF = PIECE / 2;
const DEEP = (PIECE - WAY) / 2 - 0.015;
const OFF = HALF - DEEP / 2;
/** Where the ways of a piece run: its middle, and an arm to every open side. */
export const waysOf = (open: number): readonly Patch[] => {
  const arm = HALF - WAY / 2;
  const far = WAY / 2 + arm / 2;
  return [
    { x: 0, z: 0, w: WAY, d: WAY },
    ...(open & UP ? [{ x: 0, z: -far, w: WAY, d: arm }] : []),
    ...(open & RIGHT ? [{ x: far, z: 0, w: arm, d: WAY }] : []),
    ...(open & DOWN ? [{ x: 0, z: far, w: WAY, d: arm }] : []),
    ...(open & LEFT ? [{ x: -far, z: 0, w: arm, d: WAY }] : []),
  ];
};
/** Where its shelves stand: in every corner, and across every side without a way. */
export const shelvesOf = (open: number): readonly Patch[] => {
  const long = WAY + 0.03;
  return [
    ...[-OFF, OFF].flatMap((z) => [-OFF, OFF].map((x) => ({ x, z, w: DEEP, d: DEEP }))),
    ...(open & UP ? [] : [{ x: 0, z: -OFF, w: long, d: DEEP }]),
    ...(open & RIGHT ? [] : [{ x: OFF, z: 0, w: DEEP, d: long }]),
    ...(open & DOWN ? [] : [{ x: 0, z: OFF, w: long, d: DEEP }]),
    ...(open & LEFT ? [] : [{ x: -OFF, z: 0, w: DEEP, d: long }]),
  ];
};
