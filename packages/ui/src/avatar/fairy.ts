import { oval, type Portrait, type Shape } from './paint';

const SKIN_LINE = '#c98670';
const IRIS = '#5b84ad';

const wings: Shape[] = [
  {
    d: 'M40 80C30 66 14 53 7 57C0 61 4 74 14 80C22 84 32 84 40 82z',
    fill: 'accentLight',
    stroke: 'accent',
    width: 1.4,
    opacity: 0.62,
    both: true,
  },
  {
    d: 'M40 84C30 86 18 92 16 100C15 105 23 106 30 101C35 97 38 90 40 86z',
    fill: 'accentLight',
    stroke: 'accent',
    width: 1.4,
    opacity: 0.62,
    both: true,
  },
  { d: 'M38 81Q24 72 11 61M37 83Q26 77 17 72', stroke: 'accent', width: 0.9, both: true },
  { d: oval(14, 66, 3.2, 2, -30), fill: 'white', opacity: 0.7, both: true },
];

const dress: Shape[] = [
  {
    d: 'M27 101C28 88 36 80 45 78L55 78C64 80 72 88 73 101z',
    fill: 'skin',
    stroke: SKIN_LINE,
    width: 1.4,
  },
  {
    d: 'M33 101C33 93 35 87 37.5 83Q50 93 62.5 83C65 87 67 93 67 101z',
    fill: 'body',
    stroke: 'line',
    width: 1.6,
  },
  { d: 'M37 94C40 97 43 99 45 101M63 94C60 97 57 99 55 101', stroke: 'bodyShade', width: 1.4 },
  {
    d: 'M29 91C29 83 35 78 42 80C41 86 36 91 29 91z',
    fill: 'bodyLight',
    stroke: 'line',
    width: 1.4,
    both: true,
  },
  { d: 'M31 89Q35 84 40 81.5', stroke: 'line', width: 0.8, both: true },
  // A little daisy at the neckline, like Lumi's.
  ...[0, 72, 144, 216, 288].map((turn): Shape => ({
    d: oval(
      50 + 2.6 * Math.cos(((turn - 90) * Math.PI) / 180),
      91.5 + 2.6 * Math.sin(((turn - 90) * Math.PI) / 180),
      2,
      1.4,
      turn - 90,
    ),
    fill: 'white',
    stroke: '#d9c9b8',
    width: 0.6,
  })),
  { d: oval(50, 91.5, 1.5), fill: 'var(--star-fill)' },
];

const hairBack: Shape = {
  d: 'M50 26C28 26 21 42 24 58C25 66 20 71 21 78C21 85 26 89 31.6 87.4C29.6 84.6 31.4 82.4 34.4 83.2C37.4 79.4 36 72 38 66L62 66C64 72 62.6 79.4 65.6 83.2C68.6 82.4 70.4 84.6 68.4 87.4C74 89 79 85 79 78C80 71 75 66 76 58C79 42 72 26 50 26z',
  fill: 'accent',
  stroke: 'accentLine',
  width: 1.6,
};

const face: Shape[] = [
  { d: 'M45.5 62L54.5 62L55 79L45 79z', fill: 'skin', stroke: SKIN_LINE, width: 1.2 },
  { d: 'M45.5 68Q50 71 54.5 68L54.6 64L45.4 64z', fill: 'skinShade', opacity: 0.6 },
  {
    d: 'M33 50C28 46 24 41 21 37C22 45 25 54 33 58z',
    fill: 'skin',
    stroke: SKIN_LINE,
    width: 1.2,
    both: true,
  },
  { d: 'M31 51Q27 47 24.5 43', stroke: 'skinShade', width: 1, both: true },
  { d: oval(50, 50, 18.5, 19.5), fill: 'skin', stroke: SKIN_LINE, width: 1.3 },
  { d: oval(37, 59, 3.6, 2.2), fill: 'blush', opacity: 0.55, both: true },
  // Eyes: big and shiny, both catching the light from the top left.
  { d: oval(42, 51, 5, 5.8), fill: 'white', both: true },
  { d: oval(42.3, 51.8, 3.9, 4.6), fill: IRIS, both: true },
  { d: oval(42.3, 52.3, 2.2, 2.6), fill: 'eye', both: true },
  { d: oval(40.9, 50, 1.4) + oval(43.6, 54.1, 0.6), fill: 'white' },
  { d: oval(56.6, 50, 1.4) + oval(59.3, 54.1, 0.6), fill: 'white' },
  { d: 'M36.6 49Q42 43.6 47.6 48.4M37 49.2L34.6 47.6', stroke: 'eye', width: 1.6, both: true },
  { d: 'M38 42.4Q42 40.4 46 41.8', stroke: 'accentLine', width: 1.3, both: true },
  { d: 'M49 57.4Q50 58.6 51 57.4', stroke: SKIN_LINE, width: 1.2 },
  { d: 'M45.5 61.5Q50 65.5 54.5 61.5', stroke: 'mouth', width: 1.5, mood: 'idle' },
  {
    d: 'M44.6 60.6Q50 69.4 55.4 60.6z',
    fill: 'mouth',
    stroke: 'mouth',
    width: 1.2,
    mood: 'cheer',
  },
  { d: oval(50, 65.2, 2.6, 1.3), fill: '#ff8fa3', mood: 'cheer' },
];

const hairFront: Shape[] = [
  {
    d: 'M31 50C29 36 38 27 50 27C62 27 71 36 69 50C67 44 64 40 60 37C58 41 52 44 45 43C47 41 48 39 48 37C44 41 38 45 31 50z',
    fill: 'accent',
    stroke: 'accentLine',
    width: 1.6,
  },
  {
    d: 'M31.5 44C27 52 31 58 28 65C25 71 29.4 75 27 80.6C30.6 81.4 33.6 78 33.4 73.4C33 68 36 61 35 52z',
    fill: 'accent',
    stroke: 'accentLine',
    width: 1.4,
    both: true,
  },
  {
    d: 'M39 32Q45 29.5 52 30M30 62Q31 70 29 76M62 35Q66 38 67 43',
    stroke: 'accentLight',
    width: 1.4,
  },
  { d: 'M25.4 64Q22.6 71 24.6 79', stroke: 'accentLight', width: 1.2, both: true },
];

/** A fairy with big eyes, flowing hair and wings in the accent colour, and a leafy dress. */
export const FAIRY: Portrait = {
  shapes: [...wings, ...dress, hairBack, ...face, ...hairFront],
  hat: { x: 50, y: 29, scale: 1, turn: 0 },
};
