import { ANIMAL_LOOKS } from '../../shared/animals/animals';
import type { Animal, Pyjamas, Resident } from './awake-house';

/** What the flat scene, the cards and the 3D world paint with. */
export const INK = '#241a3a';
export const CREAM = '#fff6e0';
export const LIGHT = '#ffd977';
/** The two halves of a house that is cut in two: up to the number, and over it. */
export const LOWER = '#8fd6ff';
export const UPPER = '#ffc04d';
export const DARK = '#2b2f5e';
export const CURTAIN = '#5f66a8';
export const CURTAIN_FOLD = '#4c5392';
export const WALLS = ['#d98f6a', '#7fae9a', '#c98aa8', '#8f9fd0', '#d8b26a'] as const;
export const FRAME = '#fff1d2';
export const ROOF = '#6a3f63';
export const ROOF_LIGHT = '#86527a';
export const GOLD = '#ffc93c';
export const CAP = '#e5486d';
export const CAP_DARK = '#b02a50';
/** The face of the moon when yes means no, and when it does not. */
export const ODD_MOON = '#ff8fc0';
export const TRUE_MOON = '#fff3c0';
export const BAT = '#7a5fb0';
export const BAT_DARK = '#54408a';
export const BAT_LIGHT = '#c9b4ee';

/** The wall of a house: another colour for every search. */
export const wallOf = (game: number): string =>
  WALLS[((game % WALLS.length) + WALLS.length) % WALLS.length]!;

export interface PyjamaLook {
  readonly base: string;
  readonly mark: string;
}
export const PYJAMA_LOOKS: Readonly<Record<Pyjamas, PyjamaLook>> = {
  stripes: { base: '#3f86d8', mark: '#ffffff' },
  dots: { base: '#e2577f', mark: '#ffffff' },
  stars: { base: '#2f8f62', mark: '#ffe066' },
};
export const furOf = (animal: Animal) => ANIMAL_LOOKS[animal];

/** Everybody who looks the same can be drawn with one shape. */
export const lookOf = ({
  animal,
  hat,
  glasses,
  pyjamas,
  thing,
}: Pick<Resident, 'animal' | 'hat' | 'glasses' | 'pyjamas' | 'thing'>): string =>
  [animal, hat, glasses ? 'glasses' : 'bare', pyjamas, thing].join(' ');

/** A four-pointed star round 0/0, half as wide as this. */
export const starPath = (x: number, y: number, r: number): string => {
  const k = r * 0.28;
  return `M${x} ${y - r}L${x + k} ${y - k} ${x + r} ${y} ${x + k} ${y + k} ${x} ${y + r} ${x - k} ${y + k} ${x - r} ${y} ${x - k} ${y - k}z`;
};

// ---- The stories ---------------------------------------------------------------------------------------

/** One book for every level: its cover, and a picture on it in a box of 60 x 60 round 0/0. */
export interface Story {
  readonly cover: string;
  readonly patches: readonly { readonly d: string; readonly fill: string }[];
}
const disc = (x: number, y: number, r: number): string =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
const oval = (x: number, y: number, a: number, b: number): string =>
  `M${x - a} ${y}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0z`;

export const STORIES: readonly Story[] = [
  // The moon in the pond.
  {
    cover: '#27407a',
    patches: [
      { d: disc(8, -12, 13), fill: '#ffe680' },
      { d: disc(14, -15, 11), fill: '#27407a' },
      { d: oval(0, 17, 27, 11), fill: '#5fb6e8' },
      { d: oval(5, 17, 9, 4), fill: '#fff3b0' },
      { d: 'M-22 22q-6-18-2-26M-17 22q-2-12 4-20', fill: '#4fae62' },
    ],
  },
  // The snail with the lantern.
  {
    cover: '#3d7a54',
    patches: [
      { d: 'M-26 22q0-8 10-8h26q4-20 12-22q8 4 2 14l-4 16z', fill: '#f2cf9a' },
      { d: disc(-4, 4, 15), fill: '#e2775a' },
      { d: disc(-4, 4, 9.5), fill: '#ffd3a0' },
      { d: disc(-4, 4, 4), fill: '#e2775a' },
      { d: 'M-8-22h12v11h-12z', fill: '#ffe680' },
    ],
  },
  // The cloud who was a pillow.
  {
    cover: '#7a5fc0',
    patches: [
      { d: disc(-13, 0, 12) + disc(3, -7, 15) + disc(17, 2, 11), fill: '#ffffff' },
      { d: 'M-25 2h52v8q0 6-6 6h-40q-6 0-6-6z', fill: '#ffffff' },
      { d: disc(-6, 3, 2.5) + disc(8, 3, 2.5), fill: INK },
      { d: starPath(-20, -20, 6) + starPath(22, -20, 5), fill: '#ffe680' },
    ],
  },
  // The whale in the teapot.
  {
    cover: '#c2486e',
    patches: [
      { d: 'M-18-2h32q4 26-16 26T-18-2zM14 4q14-2 10 8t-12 6zM-18 6l-9-9 4-3 7 6z', fill: CREAM },
      { d: 'M-14-2q0-13 13-13 12 0 12 13z', fill: '#4a90d9' },
      { d: 'M-1-16q-8-8-3-10 3-1 4 5 2-6 5-4 4 3-4 9z', fill: '#bfe6ff' },
      { d: disc(4, -7, 2), fill: INK },
    ],
  },
  // The star fisher.
  {
    cover: '#1f5f7a',
    patches: [
      { d: 'M-24 8h40q-3 14-12 14h-18q-8 0-10-14z', fill: '#c9824a' },
      { d: 'M-6 8l-3-28 3-1 4 29z', fill: CREAM },
      { d: 'M-8-20q22 2 24 14l-2 1q-4-11-22-13z', fill: CREAM },
      { d: starPath(16, 0, 8), fill: '#ffe066' },
    ],
  },
  // The king of the buttons.
  {
    cover: '#b8791f',
    patches: [
      { d: disc(0, 7, 18), fill: '#5fb6e8' },
      { d: disc(0, 7, 13), fill: '#8fd6ff' },
      { d: disc(-4, 3, 2.5) + disc(5, 3, 2.5) + disc(-4, 12, 2.5) + disc(5, 12, 2.5), fill: INK },
      { d: 'M-15-9l-2-15 9 7 8-10 8 10 9-7-2 15z', fill: '#ffe066' },
    ],
  },
  // The hedgehog in the balloon.
  {
    cover: '#4a90c9',
    patches: [
      { d: 'M0-26c22 0 24 22 6 34h-12c-18-12-16-34 6-34z', fill: '#e5486d' },
      { d: 'M0-26c8 0 9 22 3 34h-6c-6-12-5-34 3-34z', fill: '#ffe066' },
      { d: 'M-9 13h18l-3 12h-12z', fill: '#b9813f' },
      { d: disc(0, 12, 5), fill: '#6b4224' },
    ],
  },
  // The lighthouse that was afraid of the dark.
  {
    cover: '#2b2f5e',
    patches: [
      { d: 'M6-16L28-24v18z', fill: '#fff3b0' },
      { d: 'M-8 22l3-32h10l3 32z', fill: CREAM },
      { d: 'M-6.500 6h13l.8 7h-14.600z', fill: '#e5486d' },
      { d: 'M-6-10h12v-9h-12z', fill: '#ffe066' },
      { d: 'M-8-18l8-8 8 8z', fill: '#e5486d' },
    ],
  },
  // The paper boat.
  {
    cover: '#d0673f',
    patches: [
      { d: 'M-26 14q7-6 13 0t13 0 13 0 13 0v11h-52z', fill: '#5fb6e8' },
      { d: 'M-22 0h44l-9 15h-26z', fill: '#ffffff' },
      { d: 'M0-22l13 22h-26z', fill: '#e7eefc' },
    ],
  },
  // The midnight train.
  {
    cover: '#51407f',
    patches: [
      { d: 'M-24-4h30v18h-30zM6-14h16v28h-16z', fill: '#e5486d' },
      { d: 'M10-9h8v9h-8z', fill: '#ffe680' },
      { d: 'M-20-14h7v11h-7z', fill: CREAM },
      { d: disc(-15, 17, 6) + disc(0, 17, 6) + disc(15, 17, 6), fill: '#ffe066' },
    ],
  },
  // School for owls.
  {
    cover: '#7a5a2e',
    patches: [
      { d: 'M-15-18l6 5h18l6-5v24q0 17-15 17t-15-17z', fill: '#c69a6a' },
      { d: disc(-7, -3, 7) + disc(7, -3, 7), fill: '#ffffff' },
      { d: disc(-6, -3, 3) + disc(6, -3, 3), fill: INK },
      { d: 'M-3 4h6l-3 5z', fill: '#ffa53c' },
      { d: 'M-16-17L0-25l16 8-16 6z', fill: INK },
    ],
  },
  // The mouse who saved the snow.
  {
    cover: '#4f9fc9',
    patches: [
      { d: 'M-27 24q27-16 54 0z', fill: '#ffffff' },
      { d: disc(0, 6, 12) + disc(-10, -6, 7) + disc(10, -6, 7), fill: '#a7a0a8' },
      { d: disc(-10, -6, 4) + disc(10, -6, 4), fill: '#f2a9ba' },
      { d: disc(-4, 4, 2) + disc(4, 4, 2) + disc(0, 9, 2), fill: INK },
      { d: disc(-22, -18, 2.5) + disc(0, -21, 2.5) + disc(22, -16, 2.5), fill: '#ffffff' },
    ],
  },
  // The umbrella that wanted to see the sea.
  {
    cover: '#2f8f7a',
    patches: [
      {
        d: 'M-25 3q2-24 25-24t25 24q-6-5-12.500 0-6-5-12.500 0-6-5-12.500 0-6.500-5-12.500 0z',
        fill: '#ffc93c',
      },
      { d: 'M-8 2q0-20 8-23 8 3 8 23-4-3-8 0-4-3-8 0z', fill: '#e5486d' },
      { d: 'M-1.500 2h3v16q0 6-6 6t-6-5h3q0 2 3 2t3-3z', fill: CREAM },
    ],
  },
  // The dragon who had to yawn.
  {
    cover: '#a33a5c',
    patches: [
      {
        d: 'M-16-12l-2-12 9 7 5-9 5 9 9-7-2 12q10 9 4 22-4 13-16 13t-16-13q-6-13 4-22z',
        fill: '#6cc46a',
      },
      { d: oval(-4, 11, 8, 9), fill: '#4a1a30' },
      { d: oval(-4, 16, 5, 3.5), fill: '#ff8fa3' },
      { d: 'M-13-3q4 4 8 0l-1-2h-6zM-3-3q4 4 8 0l-1-2h-6z', fill: INK },
    ],
  },
  // The key without a door.
  {
    cover: '#3f5fa8',
    patches: [
      {
        d: disc(-12, -8, 13) + 'M-6-2l24 24 7-7-5-5 4-4-5-5-4 4-13-13z',
        fill: '#ffc93c',
      },
      { d: disc(-12, -8, 6), fill: '#3f5fa8' },
      { d: starPath(16, -18, 6) + starPath(-20, 18, 5), fill: '#ffe680' },
    ],
  },
  // The fish who learned to fly.
  {
    cover: '#6fb7dd',
    patches: [
      { d: disc(-18, 18, 8) + disc(-6, 20, 10) + disc(8, 19, 8), fill: '#ffffff' },
      { d: 'M-22-2q14-18 32-2l12-9v22l-12-9q-18 14-32-2z', fill: '#ff8a5c' },
      { d: 'M-6-6q-6-20 10-20 2 12-2 20zM-6 4q0 12 10 12 0-8-3-13z', fill: '#ffe066' },
      { d: disc(-14, -3, 2.5), fill: INK },
    ],
  },
  // The mushroom palace.
  {
    cover: '#4a8a5a',
    patches: [
      { d: 'M-10 0h20l4 24h-28z', fill: CREAM },
      { d: 'M-26 2q2-28 26-28t26 28z', fill: '#e5486d' },
      { d: disc(-13, -8, 4) + disc(2, -16, 5) + disc(15, -6, 4), fill: '#ffffff' },
      { d: 'M-4 24v-9q0-4 4-4t4 4v9z', fill: '#6b4224' },
    ],
  },
  // The rain that fell upwards.
  {
    cover: '#c25a86',
    patches: [
      { d: disc(-12, 12, 10) + disc(3, 8, 12) + disc(16, 14, 9), fill: '#ffffff' },
      { d: 'M-22 14h47q0 9-8 9h-31q-8 0-8-9z', fill: '#ffffff' },
      {
        d: 'M-14-6q-5-6 0-14 5 8 0 14zM2-10q-5-6 0-14 5 8 0 14zM16-4q-5-6 0-14 5 8 0 14z',
        fill: '#bfe6ff',
      },
    ],
  },
  // The letter from the stars.
  {
    cover: '#27306e',
    patches: [
      { d: 'M-24-8h48v30h-48z', fill: CREAM },
      { d: 'M-24-8h48l-24 18z', fill: '#e0cfa8' },
      { d: disc(0, 9, 6), fill: '#e5486d' },
      { d: starPath(-16, -20, 7) + starPath(4, -20, 5) + starPath(20, -18, 7), fill: '#ffe680' },
    ],
  },
  // The rocket made of cheese.
  {
    cover: '#4c3f8f',
    patches: [
      { d: 'M-10 10l-11 12 12-2zM10 10l11 12-12-2z', fill: '#e5486d' },
      { d: 'M-6 19h12l-6 11z', fill: '#ff8a3c' },
      { d: 'M0-28q14 14 10 48h-20q-4-34 10-48z', fill: '#ffd24a' },
      { d: disc(-3, 10, 3) + disc(5, 4, 2.5) + disc(3, 14, 2), fill: '#d99a1e' },
      { d: disc(0, -8, 5), fill: '#8fd6ff' },
    ],
  },
];
