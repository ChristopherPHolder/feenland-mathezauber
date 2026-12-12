import { oval, type Portrait, type Shape, silhouette } from './paint';

/*
 * The unicorn is the race pony's head and neck (src/app/pages/unicorn-race/racer-art.ts) seen
 * from the side, so the avatar and the pony in the race share one outline. The paths are in
 * that drawing's coordinates; `transform` frames the head, neck and chest in the portrait.
 * Stroke widths are in those units too, so they come out 1.6 times as thick.
 */
const SCALE = 1.6;
const LEFT = 97;
const TOP = 4;

const HORN = '#ffe7a3';
const HORN_LINE = 'var(--star-ink)';

const chest =
  'M78.8 48.1C82.7 48.6 86.5 48.5 89.8 48.4C93.1 48.3 95.8 48 98.6 47.5C101.4 47 103.7 45.5 106.4 45.4C109.2 45.3 112.7 45.7 115.1 47C117.5 48.3 119.5 51.1 120.8 53C122.1 54.9 122.7 56.7 123.1 58.5C123.5 60.3 123.5 62.2 123.1 64C122.7 65.8 121.8 67.6 120.8 69.5C119.8 71.4 118.7 73.9 117.3 75.5C115.9 77.1 114.8 78.2 112.2 79C109.6 79.8 105.7 80.4 101.6 80.5L78.8 80.5z';
const neck =
  'M92.9 52.7C91.1 48.2 100.1 46.5 103.1 43.8C106.1 41.1 108.5 39 111 36.4C113.5 33.8 115.9 30.8 118 28.3C120.1 25.8 122 22.9 123.7 21.3C125.5 19.7 126.6 18.4 128.5 18.8C130.4 19.2 134.2 22.1 135.2 23.7C136.2 25.3 135.1 26.4 134.4 28.5C133.7 30.6 132.3 33.2 131 36.2C129.8 39.2 128.4 42.8 126.9 46.5C125.4 50.2 124.2 54.5 122 58.5C119.8 62.5 118.5 71.8 113.7 70.8C108.9 69.8 94.7 57.2 92.9 52.7z';
const head =
  'M128 19.6C129.6 18.6 131.6 18.9 133.5 19.6C135.4 20.3 137.7 22.1 139.4 24C141.1 25.9 142.4 28.8 143.8 30.9C145.2 33 146.7 35.1 148 36.7C149.3 38.3 151.1 39.3 151.9 40.5C152.8 41.7 153.6 42.9 153.1 44.1C152.6 45.4 150.4 47.5 149.2 48C148 48.5 147.2 47.8 145.9 47C144.6 46.3 143.2 44.8 141.5 43.5C139.8 42.2 137.6 40.6 135.5 39.2C133.4 37.8 130.7 36.5 128.9 35C127.1 33.5 125.6 31.8 124.7 30.2C123.8 28.6 123.2 27.4 123.7 25.6C124.3 23.8 126.4 20.6 128 19.6z';
/** Fills the notch between the jaw and the throat. */
const throat = 'M131 36C134 38.5 138 41 141.5 43.5C136.5 43.4 130.6 44.2 126.6 47.4z';
const muzzle = oval(148.6, 43.6, 5.4, 4.9, 43);

/** Mane locks down the crest, from the poll to the withers, painted in three tones. */
const mane: Shape[] = [
  ['M129.4 18.5C126.7 24.6 125.3 29.6 128 34C131.4 28.2 134.7 23.9 132.8 18.5z', 'accent'],
  ['M124.4 19.5C121.7 26.1 119.7 31.7 122.4 36.5C125.8 30.1 129.7 25.3 127.8 19.5z', 'accentLight'],
  ['M119.5 24.2C116.8 31.3 114.2 37.5 116.9 42.7C120.3 35.7 124.8 30.4 122.9 24.2z', 'accentShade'],
  ['M114.7 29.8C112 37.5 108.8 44.1 111.5 49.8C114.9 42.2 120 36.5 118.1 29.8z', 'accent'],
  ['M109.9 35.4C107.2 43.6 103.4 50.8 106.1 56.9C109.5 48.7 115.2 42.5 113.3 35.4z', 'accentLight'],
  ['M105.4 40C102.7 48.7 98.3 56.4 101 63C104.4 54.2 110.7 47.6 108.8 40z', 'accentShade'],
  ['M100.9 44.5C98.2 53.7 93.2 62 95.9 69C99.3 59.6 106.2 52.5 104.3 44.5z', 'accent'],
  [
    'M128.5 18.6C132.5 17.8 136.5 20.2 138.6 24.6C135.6 23.4 133 23.6 130.6 24.8C130.8 22.4 130 20.4 128.5 18.6z',
    'accentLight',
  ],
].map(([d, fill]) => ({ d, fill, stroke: 'accentLine', width: 0.6 }) as Shape);

export const UNICORN: Portrait = {
  transform: `matrix(${SCALE} 0 0 ${SCALE} ${-LEFT * SCALE} ${-TOP * SCALE})`,
  shapes: [
    { d: 'M131 19.5L134.2 9.8L136.6 20.5z', fill: 'bodyShade', stroke: 'line', width: 1 },
    ...silhouette([chest, neck, throat, head], 'body', 2),
    // The shadow under the jaw and down the throat, and the round cheek.
    {
      d: 'M126.9 46.5C125.4 50.2 124.2 54.5 122 58.5C120.6 61 119.6 65.5 118 68.4C121 60 124 50 131 38.5C133 40 136 41.5 139 42.8C134 41.8 130 42 126.9 46.5z',
      fill: 'bodyShade',
      opacity: 0.6,
    },
    { d: 'M130.8 36.2C133.2 40.2 138.6 40.8 141.4 37.4', stroke: 'line', width: 0.7 },
    { d: muzzle, fill: 'bodyPale' },
    { d: oval(151.3, 43, 0.95, 1.2, 40), fill: 'line' },
    { d: 'M146.4 47C147.8 47.5 149.2 47.2 150.3 46.2', stroke: 'line', width: 0.8, mood: 'idle' },
    {
      d: 'M145.6 46.2Q148.2 50.6 151.2 45.6z',
      fill: 'mouth',
      stroke: 'mouth',
      width: 0.6,
      mood: 'cheer',
    },
    { d: oval(142.6, 37.6, 2.6, 1.6, 40), fill: 'blush', opacity: 0.5 },
    { d: 'M126.2 22L128.4 9.6L133.2 20z', fill: 'body', stroke: 'line', width: 1 },
    { d: 'M128 18.5L128.8 13.2L131 18.6z', fill: '#f7b7c8' },
    { d: 'M137 22.4L151.6 5.6L141 25z', fill: HORN, stroke: HORN_LINE, width: 0.8 },
    {
      d: 'M140.3 18.9L143.6 21.1M143 15.2L145.8 17.1M145.9 11.6L148.1 13.1',
      stroke: HORN_LINE,
      width: 0.7,
    },
    ...mane,
    // A big, friendly eye with lashes, catching the light from the top left.
    { d: oval(135.4, 28.8, 2.7, 3.1, 10), fill: 'eye' },
    { d: oval(134.6, 27.6, 1, 1) + oval(136.4, 30.4, 0.45), fill: 'white' },
    {
      d: 'M132.4 27.2Q135.2 24.6 138.2 27.6M132.8 27.4L131 26.4M133.8 26.2L132.6 24.8',
      stroke: 'eye',
      width: 0.8,
    },
  ],
  hat: { x: 50.5, y: 23, scale: 0.72, turn: 18 },
};
