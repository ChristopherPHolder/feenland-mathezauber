import { oval, type Portrait, type Shape, silhouette } from './paint';

/*
 * An otter like Olli at the Fairy Market (src/app/pages/market/market-models.ts): a wide, flat
 * head with a cream muzzle, a big dark nose, whiskers, small round ears and shiny eyes, here
 * with a scarf and belly in the accent colour.
 */
const NOSE = '#3b2416';

const scarf: Shape[] = [
  {
    d: 'M27 78C39 85 61 85 73 78L74 86C62 93 38 93 26 86z',
    fill: 'accent',
    stroke: 'accentLine',
    width: 1.4,
  },
  {
    d: 'M59 87L64 101L74 101L68 86z',
    fill: 'accent',
    stroke: 'accentLine',
    width: 1.4,
  },
  { d: 'M61.6 93.4L70.6 92.4M63.6 98.4L72.6 97.4', stroke: 'accentShade', width: 1.6 },
  { d: 'M30 82.6C41 88.2 59 88.2 70 82.6', stroke: 'accentLight', width: 1.2 },
];

const face: Shape[] = [
  { d: oval(25.6, 41.4, 2.8), fill: 'bodyShade', both: true },
  {
    d: oval(50, 57.6, 17, 10.6) + oval(43.6, 55.6, 8.4, 6.8) + oval(56.4, 55.6, 8.4, 6.8),
    fill: 'bodyPale',
  },
  { d: oval(33.6, 54.4, 3.2, 2), fill: 'blush', opacity: 0.5, both: true },
  { d: oval(39.4, 44.6, 3.3, 3.7), fill: 'eye', both: true },
  { d: oval(38.3, 43.3, 1.2) + oval(40.5, 46.1, 0.5), fill: 'white' },
  { d: oval(59.5, 43.3, 1.2) + oval(61.7, 46.1, 0.5), fill: 'white' },
  {
    d: oval(42.6, 57.6, 0.6) + oval(41, 60, 0.6) + oval(43.6, 60.6, 0.6),
    fill: 'line',
    both: true,
  },
  {
    d: 'M40 57L25 53.6M40 59.6L24 59.6M40.6 62L26 66',
    stroke: 'line',
    width: 0.8,
    opacity: 0.8,
    both: true,
  },
  {
    d: 'M44.4 50.8C44.4 48.2 55.6 48.2 55.6 50.8C55.6 53.8 52 56 50 56C48 56 44.4 53.8 44.4 50.8z',
    fill: NOSE,
  },
  { d: oval(48, 50.4, 1.8, 0.9), fill: 'white', opacity: 0.8 },
  {
    d: 'M50 56L50 59.4M45.4 59.4Q47.7 62.2 50 59.4Q52.3 62.2 54.6 59.4',
    stroke: NOSE,
    width: 1.3,
    mood: 'idle',
  },
  { d: 'M50 56L50 59.4', stroke: NOSE, width: 1.3, mood: 'cheer' },
  { d: 'M45 59.4Q50 68 55 59.4z', fill: 'mouth', stroke: NOSE, width: 1.2, mood: 'cheer' },
  { d: oval(50, 64.4, 2.4, 1.2), fill: '#ff8fa3', mood: 'cheer' },
];

export const OTTER: Portrait = {
  shapes: [
    ...silhouette(
      ['M23 101C24 86 35 76 50 76C65 76 76 86 77 101z', 'M39 62L61 62L61 80L39 80z'],
      'body',
    ),
    { d: 'M36 101C36 91 42 84 50 84C58 84 64 91 64 101z', fill: 'accentLight' },
    ...scarf,
    ...silhouette(
      [
        'M22.4 52C22 40 34 32 50 32C66 32 78 40 77.6 52C77.2 62 65 67.6 50 67.6C35 67.6 22.8 62 22.4 52z',
        oval(25.4, 41, 5.4),
        oval(74.6, 41, 5.4),
      ],
      'body',
    ),
    { d: 'M30 40Q36 35.4 43 34.6', stroke: 'bodyLight', width: 1.4, opacity: 0.7 },
    ...face,
  ],
  hat: { x: 50, y: 33.4, scale: 1, turn: 0 },
};
