import type { Value } from './ball-wings';

/** The colours of the night of the ball: one table for the 3D world, the flat scene and the cards. */
export const INK = '#1e1f4a';
export const SKY = { high: '#141a4a', low: '#4a4e9c' } as const;
export const MOONLIGHT = {
  face: '#fff3c4',
  rim: '#ffe18f',
  spot: '#f0d88e',
  glow: '#8f8fd6',
} as const;
/** As light as the moon: the butterflies are to be seen as well in front of it. */
export const CLOUD = { rim: '#f1efff', body: '#cfd1f0', puff: '#dcdef7' } as const;
export const GLOW_WORM = '#ffd76a';
export const HEDGE = {
  back: '#1f4a4e',
  front: '#2a6153',
  leaf: '#3a7a62',
  dark: '#173a40',
} as const;
export const FLOWER = { petal: '#f3efff', shade: '#d5cdf2', heart: '#ffd76a' } as const;
/** Light, middle and dark, so that they are told apart without their colour too. */
export const WING: Readonly<Record<Value, { readonly main: string; readonly deep: string }>> = {
  0: { main: '#ffb52e', deep: '#e08a00' },
  1: { main: '#2fa3e6', deep: '#1677b8' },
  2: { main: '#a3246e', deep: '#741549' },
};
export const HAT = { felt: '#1e1f4a', band: '#e0503f', gold: '#ffc928', gem: '#e0503f' } as const;
export const DOT = '#fff9e6';
export const BODY = { back: '#33284f', light: '#5d4c86' } as const;
export const LAMP = { off: '#5a5f9e', me: '#ffcf4a', nox: '#b9a4ff', string: '#c9c9ee' } as const;
export const NOX = {
  wing: '#7d76b8',
  wingDark: '#575091',
  ring: '#ffe08a',
  body: '#46407a',
  face: '#d9d3f5',
} as const;
export const LIGHT = {
  help: '#ffd23f',
  cursor: '#9fd4ff',
  good: '#3f9f5c',
  bad: '#e0503f',
} as const;
