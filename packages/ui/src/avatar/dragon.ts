import { oval, type Portrait, type Shape, silhouette } from './paint';

/*
 * A young dragon with the same round face as `ui-dragon-face` (big eyes, a soft snout, horns
 * and a pale belly), here with a neck, shoulders and little wings behind them.
 */
const wings: Shape[] = [
  {
    d: 'M31 84C23 72 13 62 3 57C6 63 6 69 4 75C8 73 12 74 13 79C16 77 20 79 21 84C24 83 28 84 31 86z',
    fill: 'accent',
    stroke: 'line',
    width: 1.5,
    both: true,
  },
  {
    d: 'M31 84C23 72 13 62 3 57M14 67Q15 73 13 79M22 75Q22 80 21 84',
    stroke: 'body',
    width: 2.2,
    both: true,
  },
];

const torso = 'M17 101C19 86 31 78 41 76L42 62L58 62L59 76C69 78 81 86 83 101z';

const chest: Shape[] = [
  {
    d: 'M40 101C39 90 42 81 50 77C58 81 61 90 60 101z',
    fill: 'accent',
    stroke: 'accentLine',
    width: 1.3,
  },
  { d: 'M42.2 86Q50 89 57.8 86M40.6 94Q50 97.4 59.4 94', stroke: 'accentShade', width: 1.3 },
];

const crest: Shape[] = [
  {
    d: 'M38 33C33 25 30 18 28 9C35 14 41 21 45 29z',
    fill: 'accent',
    stroke: 'accentLine',
    width: 1.4,
    both: true,
  },
  { d: 'M33.4 21.4L36.6 20.4M31 15.4L33.4 14.8', stroke: 'accentShade', width: 1.1, both: true },
  {
    d: 'M29 45C22 41 17 39 12 40C16 45 18 51 23 54C22 50 25 48 29 51z',
    fill: 'accent',
    stroke: 'accentLine',
    width: 1.3,
    both: true,
  },
  { d: 'M45.6 30L50 21.6L54.4 30z', fill: 'accent', stroke: 'accentLine', width: 1.3 },
];

const face: Shape[] = [
  { d: oval(50, 58.6, 11.6, 7.6), fill: 'bodyLight' },
  { d: oval(46, 33.6, 1.6) + oval(50, 32, 1.8) + oval(54, 33.6, 1.6), fill: 'bodyShade' },
  { d: oval(33.6, 53.4, 3.2, 1.9), fill: 'blush', opacity: 0.5, both: true },
  { d: oval(41, 45, 6.2, 6.8), fill: 'white', stroke: 'line', width: 1.2, both: true },
  { d: oval(41.4, 46, 3.8, 4.4), fill: 'eye', both: true },
  { d: oval(40, 44.2, 1.5) + oval(42.8, 48.2, 0.6), fill: 'white' },
  { d: oval(58, 44.2, 1.5) + oval(60.8, 48.2, 0.6), fill: 'white' },
  { d: 'M34.6 37.6Q40.6 34.4 46.4 37.4', stroke: 'line', width: 1.6, both: true },
  { d: oval(46.4, 56.4, 1.1, 1.4, -20), fill: 'line', both: true },
  { d: 'M43 62Q50 66.6 57 62', stroke: 'line', width: 1.6, mood: 'idle' },
  {
    d: 'M42.6 61.4Q50 70.4 57.4 61.4z',
    fill: 'mouth',
    stroke: 'line',
    width: 1.3,
    mood: 'cheer',
  },
  { d: 'M45 62.2L46.2 64.6L47.4 62.6z', fill: 'white', mood: 'cheer', both: true },
];

export const DRAGON: Portrait = {
  shapes: [
    ...wings,
    ...silhouette([torso], 'body'),
    ...chest,
    ...crest,
    ...silhouette([oval(50, 46, 21.5, 18.5), oval(50, 58, 14, 9.6)], 'body'),
    ...face,
  ],
  hat: { x: 50, y: 29, scale: 0.95, turn: 0 },
};
