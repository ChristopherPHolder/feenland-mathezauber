import type { AvatarHat } from './spec';
import { oval, type Shape, star } from './paint';

/*
 * The hats, drawn around their seat: x = 0 is the middle of the head and y = 0 the top of it,
 * so a hat reaches up into negative y. They keep their own colours whatever the creature's.
 */
const GOLD = 'var(--gold)';
const GOLD_LINE = '#a86f00';

const petals = (cx: number, cy: number, r: number, fill: string, line: string): Shape[] =>
  [0, 72, 144, 216, 288].map((turn) => {
    const angle = ((turn - 90) * Math.PI) / 180;
    return {
      d: oval(cx + r * Math.cos(angle), cy + r * Math.sin(angle), r * 0.95, r * 0.66, turn - 90),
      fill,
      stroke: line,
      width: 1,
    } as Shape;
  });

export const HATS: Readonly<Record<AvatarHat, readonly Shape[]>> = {
  none: [],
  flower: [
    {
      d: oval(-2, -2.6, 4.4, 2, -25) + oval(-16.4, -1, 4, 1.8, 30),
      fill: 'var(--leaf)',
      stroke: '#2f7d3a',
      width: 1,
    },
    ...petals(-9, -4, 4.6, '#ff8fb8', '#c2456f'),
    { d: oval(-9, -4, 2.8), fill: GOLD, stroke: 'var(--gold-deep)', width: 1 },
    ...petals(5.6, -1.6, 3, '#fffefb', '#b9a99a'),
    { d: oval(5.6, -1.6, 1.8), fill: GOLD, stroke: 'var(--gold-deep)', width: 0.8 },
  ],
  crown: [
    {
      d: 'M-15 0L-17 -15L-9 -8L0 -19L9 -8L17 -15L15 0z',
      fill: GOLD,
      stroke: GOLD_LINE,
      width: 1.5,
    },
    { d: 'M-15.6 -4.6L15.6 -4.6L15 0L-15 0z', fill: 'var(--sun)', stroke: GOLD_LINE, width: 1.2 },
    { d: oval(0, -2.3, 1.9), fill: 'var(--confetti-pink)' },
    { d: oval(-8.6, -2.3, 1.5), fill: 'var(--sky)' },
    { d: oval(8.6, -2.3, 1.5), fill: 'var(--leaf)' },
    {
      d: oval(-17, -15, 1.8) + oval(0, -19, 2) + oval(17, -15, 1.8),
      fill: 'var(--warm-ground)',
      stroke: GOLD_LINE,
      width: 1,
    },
    { d: 'M-6 -10L-3 -13', stroke: '#fff7d6', width: 1.4 },
  ],
  wizard: [
    { d: oval(0, -1.6, 20, 4.6), fill: '#6a42a0', stroke: '#3a2160', width: 1.5 },
    {
      d: 'M-13 -2C-7 -14 -2 -28 7 -38C5 -26 8 -12 13 -2C5 0 -5 0 -13 -2z',
      fill: 'var(--violet)',
      stroke: '#3a2160',
      width: 1.5,
    },
    {
      d: 'M-12.4 -4.4C-4 -2.4 4 -2.4 12.4 -4.4L11.4 -7.6C4 -5.6 -4 -5.6 -11.4 -7.6z',
      fill: GOLD,
      stroke: GOLD_LINE,
      width: 1,
    },
    { d: star(-1, -17, 3.4) + star(4.6, -27, 2.2), fill: GOLD, stroke: GOLD_LINE, width: 0.8 },
    { d: oval(-6, -11, 0.9) + oval(6, -16, 0.8), fill: 'var(--warm-ground)' },
  ],
  bow: [
    {
      d: 'M0 -4C-6 -14 -17 -13 -16 -4C-15 3 -6 1 0 -4z',
      fill: 'var(--confetti-pink)',
      stroke: '#9c1f4f',
      width: 1.5,
    },
    {
      d: 'M0 -4C6 -14 17 -13 16 -4C15 3 6 1 0 -4z',
      fill: 'var(--confetti-pink)',
      stroke: '#9c1f4f',
      width: 1.5,
    },
    { d: 'M-3 -5Q-9 -8 -12 -6M3 -5Q9 -8 12 -6', stroke: '#9c1f4f', width: 1 },
    { d: oval(-11, -8, 2, 1.2, -20) + oval(11, -8, 2, 1.2, 20), fill: '#ff9fc4' },
    { d: oval(0, -4, 3.6, 3.2), fill: '#ff6f9f', stroke: '#9c1f4f', width: 1.4 },
  ],
  cap: [
    {
      d: 'M-16 0C-16 -14 -8 -19 0 -19C8 -19 16 -14 16 0z',
      fill: 'var(--sky)',
      stroke: 'var(--sky-deep)',
      width: 1.5,
    },
    { d: 'M0 -19Q-6 -10 -6.4 0M0 -19Q6 -10 6.4 0', stroke: 'var(--sky-deep)', width: 1 },
    {
      d: 'M-4 -1C4 -3.6 17 -3 25 1.6C18 4.6 6 4 -4 1.6z',
      fill: 'var(--sky-deep)',
      stroke: '#16457a',
      width: 1.3,
    },
    { d: oval(0, -19, 2.2), fill: GOLD, stroke: GOLD_LINE, width: 1 },
    { d: star(-9, -8, 3), fill: '#fffefb' },
  ],
  star: [
    { d: 'M-17 2C-15 -8 15 -8 17 2', stroke: 'var(--star-ink)', width: 3 },
    { d: 'M-17 2C-15 -8 15 -8 17 2', stroke: GOLD, width: 1.4 },
    {
      d: 'M0 -5.6C3.4 -8.6 -3.4 -11 0 -13.6C2 -15.2 0 -16.4 0 -17',
      stroke: 'var(--star-ink)',
      width: 1.4,
    },
    { d: star(0, -23, 8), fill: GOLD, stroke: GOLD_LINE, width: 1.5 },
    { d: oval(-2.4, -25, 1.1, 1.4) + oval(2.4, -25, 1.1, 1.4), fill: '#5a3a00' },
    { d: 'M-2 -21.4Q0 -19.6 2 -21.4', stroke: '#5a3a00', width: 1 },
    {
      d: star(-11, -20, 2.4) + star(11, -16, 2),
      fill: 'var(--warm-ground)',
      stroke: GOLD_LINE,
      width: 0.6,
    },
  ],
};
