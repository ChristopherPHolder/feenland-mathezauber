import type { Place, PuppetKind, ThingKind } from './theatre-plays';
import type { TraySpot } from './theatre-script';

/*
 * How the puppets, the things and the painted boards look: colours both stages share, and flat
 * drawings as plain path data for the SVG stage, the film, the story cards and the posters.
 * A drawing is 100 units to one stage unit, with y down and (0, 0) at its feet or its middle.
 */

export interface Shape {
  readonly d: string;
  readonly fill: string;
  readonly stroke?: string;
  readonly width?: number;
  readonly opacity?: number;
}

export type Ears = 'long' | 'round' | 'pointy' | 'tufts' | 'tiny' | 'none';

export interface PuppetLook {
  readonly fur: string;
  readonly light: string;
  readonly dark: string;
  readonly ears: Ears;
  /** The glove: its cloth, and the trim at collar and hem. */
  readonly coat: string;
  readonly trim: string;
}

export const PUPPET_LOOKS: Readonly<Record<PuppetKind, PuppetLook>> = {
  fox: {
    fur: '#e8773a',
    light: '#fff1df',
    dark: '#4a2a1a',
    ears: 'pointy',
    coat: '#2f8f8a',
    trim: '#ffd35c',
  },
  rabbit: {
    fur: '#efe6dd',
    light: '#fffaf5',
    dark: '#eaa0b5',
    ears: 'long',
    coat: '#e4678f',
    trim: '#fff3d6',
  },
  bear: {
    fur: '#a9713f',
    light: '#e8c9a0',
    dark: '#63401f',
    ears: 'round',
    coat: '#3f6fc4',
    trim: '#ffcf4d',
  },
  mouse: {
    fur: '#b7b1b4',
    light: '#f4e9e6',
    dark: '#e99aaa',
    ears: 'round',
    coat: '#f0b429',
    trim: '#c4453c',
  },
  owl: {
    fur: '#94704f',
    light: '#f3e2c4',
    dark: '#f0a22e',
    ears: 'tufts',
    coat: '#7a55b8',
    trim: '#ffe08a',
  },
  frog: {
    fur: '#74c556',
    light: '#dcf3b0',
    dark: '#2f6f35',
    ears: 'none',
    coat: '#d4483f',
    trim: '#fff0c9',
  },
  hedgehog: {
    fur: '#d3ac82',
    light: '#f5e2c8',
    dark: '#5f4433',
    ears: 'tiny',
    coat: '#5a9a45',
    trim: '#ffdc73',
  },
};

/** Sky and hills of each painted cloth. */
export const PLACE_LOOKS: Readonly<
  Record<
    Place,
    { readonly sky: string; readonly low: string; readonly far: string; readonly near: string }
  >
> = {
  forest: { sky: '#bfe3ee', low: '#e6f4d2', far: '#8fc486', near: '#5fa35a' },
  pond: { sky: '#c5e8f7', low: '#eaf7ee', far: '#9cd3a0', near: '#6bbbdc' },
  kitchen: { sky: '#ffe6b8', low: '#fff3d9', far: '#f2c38a', near: '#d99257' },
  night: { sky: '#27336b', low: '#4c5ba0', far: '#33457c', near: '#22305c' },
  garden: { sky: '#cdeafb', low: '#f8f6d8', far: '#a9d98a', near: '#79bd5f' },
};

/** What the painted boards behind the things show. */
export const TRAY_LOOKS: Readonly<
  Record<TraySpot['kind'], { readonly fill: string; readonly edge: string }>
> = {
  apple: { fill: '#c48b4f', edge: '#7f5123' },
  carrot: { fill: '#d3b183', edge: '#7a5227' },
  mushroom: { fill: '#86b765', edge: '#4d7d38' },
  acorn: { fill: '#a8c26d', edge: '#5f7f34' },
  ball: { fill: '#b9a7dc', edge: '#6d569c' },
  cookie: { fill: '#fbe6ee', edge: '#c2587f' },
  egg: { fill: '#c29a5e', edge: '#7a5a2a' },
  duckling: { fill: '#64b7dd', edge: '#2f7fa8' },
  ladybird: { fill: '#8bcf6b', edge: '#3f8a3b' },
  flower: { fill: '#a8d889', edge: '#4f8f3d' },
  lantern: { fill: '#38468a', edge: '#1f2a5a' },
  star: { fill: '#38468a', edge: '#1f2a5a' },
  nest: { fill: '#b98a4a', edge: '#6f4c1f' },
  plate: { fill: '#fdfaf3', edge: '#6f9fd0' },
  vase: { fill: '#5f9fd6', edge: '#2c628f' },
};

const n = (value: number) => +value.toFixed(1);

/** An ellipse as path data, turned by `turn` degrees. */
export function oval(cx: number, cy: number, rx: number, ry = rx, turn = 0): string {
  const a = (turn * Math.PI) / 180;
  const dx = Math.cos(a) * rx;
  const dy = Math.sin(a) * rx;
  return `M${n(cx - dx)} ${n(cy - dy)}A${rx} ${ry} ${turn} 1 1 ${n(cx + dx)} ${n(cy + dy)}A${rx} ${ry} ${turn} 1 1 ${n(cx - dx)} ${n(cy - dy)}z`;
}

function starPath(cx: number, cy: number, outer: number, inner: number): string {
  const points = Array.from({ length: 10 }, (_, index) => {
    const r = index % 2 ? inner : outer;
    const a = (index * Math.PI) / 5 - Math.PI / 2;
    return `${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`;
  });
  return `M${points.join('L')}z`;
}

const both = (make: (side: 1 | -1) => Shape | readonly Shape[]): Shape[] => [
  ...[make(-1)].flat(),
  ...[make(1)].flat(),
];

/** Shades a hex colour towards black (negative) or white. */
export function shade(color: string, by: number): string {
  const target = by < 0 ? 0 : 255;
  const mix = (at: number) => {
    const value = parseInt(color.slice(at, at + 2), 16);
    return Math.round(value + (target - value) * Math.abs(by))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${mix(1)}${mix(3)}${mix(5)}`;
}

const INK = '#2a1b14';

/** A glove puppet: a cloth bell with a collar, two paws and a big friendly head. */
export function puppetArt(kind: PuppetKind): readonly Shape[] {
  const look = PUPPET_LOOKS[kind];
  const { fur, light, dark, coat, trim } = look;
  const shapes: Shape[] = [];
  const add = (...more: Shape[]) => shapes.push(...more);
  // Behind the head: spines, long ears, a tail.
  if (kind === 'hedgehog') {
    const tips = Array.from({ length: 13 }, (_, index) => {
      const a = Math.PI * (1.12 - (index / 12) * 1.24);
      const b = Math.PI * (1.12 - ((index + 0.5) / 12) * 1.24);
      return `${n(Math.cos(a) * 60)} ${n(-138 - Math.sin(a) * 60)}L${n(Math.cos(b) * 44)} ${n(-138 - Math.sin(b) * 44)}`;
    });
    add({ d: `M${tips.join('L')}L0 -110z`, fill: dark });
  }
  if (kind === 'fox')
    add(
      { d: 'M34 -24q52 4 46 -52q-34 -2 -48 26z', fill: fur },
      { d: 'M80 -76q-20 -1 -31 9q14 14 27 13q6 -10 4 -22z', fill: light },
    );
  if (look.ears === 'long')
    add(
      ...both((side) => [
        { d: oval(side * 17, -196, 11, 34, side * 9), fill: fur },
        { d: oval(side * 17, -194, 5.5, 24, side * 9), fill: dark },
      ]),
    );
  if (look.ears === 'round')
    add(
      ...both((side) => {
        const r = kind === 'mouse' ? 25 : 17;
        return [
          { d: oval(side * 34, -170, r), fill: fur },
          { d: oval(side * 34, -169, r * 0.6), fill: dark },
        ];
      }),
    );
  if (look.ears === 'pointy')
    add(
      ...both((side) => [
        { d: `M${side * 10} -170L${side * 34} -206L${side * 43} -156z`, fill: fur },
        { d: `M${side * 20} -172L${side * 33} -194L${side * 38} -164z`, fill: dark },
      ]),
    );
  if (look.ears === 'tufts')
    add(
      ...both((side) => ({
        d: `M${side * 12} -172L${side * 40} -196L${side * 41} -152z`,
        fill: fur,
      })),
    );

  // The glove: a bell of cloth with folds, a hem and two paws.
  add(
    { d: 'M-24 -106Q-34 -50 -46 0H46Q34 -50 24 -106z', fill: coat },
    {
      d: 'M-8 -100Q-12 -50 -18 -8M10 -100Q14 -50 22 -8',
      fill: 'none',
      stroke: shade(coat, -0.18),
      width: 3,
    },
    { d: 'M-46 0L-43.6 -13H43.6L46 0z', fill: trim },
  );
  add(
    ...both((side) => [
      {
        d: `M${side * 18} -96Q${side * 44} -90 ${side * 58} -64L${side * 46} -52Q${side * 34} -66 ${side * 20} -70z`,
        fill: shade(coat, -0.08),
      },
      { d: oval(side * 55, -55, 10.5, 9.5), fill: fur },
    ]),
  );
  add(
    { d: 'M-27 -104Q0 -88 27 -104L22 -92Q0 -78 -22 -92z', fill: trim },
    { d: oval(0, -74, 3.6), fill: trim },
    { d: oval(0, -56, 3.6), fill: trim },
  );

  // The head.
  add({ d: oval(0, -140, 45, 41), fill: fur });
  if (look.ears === 'tiny')
    add(...both((side) => ({ d: oval(side * 32, -170, 8.5), fill: shade(fur, -0.12) })));
  if (kind === 'fox')
    add({
      d: 'M-42 -132Q-20 -150 0 -128Q20 -150 42 -132Q34 -100 0 -99Q-34 -100 -42 -132z',
      fill: light,
    });
  else if (kind !== 'frog' && kind !== 'owl') add({ d: oval(0, -123, 23, 17), fill: light });
  if (kind === 'frog')
    add(
      ...both((side) => ({ d: oval(side * 22, -175, 16.5), fill: fur })),
      { d: oval(0, -121, 33, 17), fill: light },
      { d: 'M-24 -126Q0 -107 24 -126', fill: 'none', stroke: dark, width: 3.4 },
    );
  if (kind === 'owl')
    add(...both((side) => ({ d: oval(side * 17, -146, 17.5), fill: light })), {
      d: 'M-7 -134H7L0 -120z',
      fill: dark,
    });
  const eyeY = kind === 'frog' ? -177 : -146;
  const eyeX = kind === 'frog' ? 22 : 17;
  add(
    ...both((side) => [
      { d: oval(side * eyeX, eyeY, 5.6, 6.8), fill: INK },
      { d: oval(side * eyeX + 1.9, eyeY - 2.4, 1.9), fill: '#fff' },
    ]),
  );
  if (kind !== 'frog' && kind !== 'owl')
    add(
      { d: oval(0, -131, 6.4, 4.8), fill: kind === 'rabbit' || kind === 'mouse' ? '#d9708a' : INK },
      { d: 'M-9 -121Q-4.5 -115.5 0 -121Q4.5 -115.5 9 -121', fill: 'none', stroke: INK, width: 2.6 },
    );
  add(...both((side) => ({ d: oval(side * 31, -127, 7, 4.8), fill: '#ef7f7a', opacity: 0.45 })));
  return shapes;
}

/** A thing the stories count, drawn around its middle, about 40 units across. */
export function thingArt(kind: ThingKind, tint: string | null = null): readonly Shape[] {
  switch (kind) {
    case 'apple':
      return [
        {
          d: 'M0 -9Q-8 -17 -15 -9Q-21 2 -11 14Q-5 20 0 16Q5 20 11 14Q21 2 15 -9Q8 -17 0 -9z',
          fill: '#db3b3b',
        },
        { d: oval(-7, -2, 3, 5, 25), fill: '#fff', opacity: 0.45 },
        { d: 'M0 -9Q0 -16 3 -19', fill: 'none', stroke: '#6b4423', width: 3 },
        { d: 'M3 -14Q11 -21 15 -14Q9 -9 3 -14z', fill: '#5aa84a' },
      ];
    case 'acorn':
      return [
        { d: 'M-13 -3Q-13 12 0 19Q13 12 13 -3z', fill: '#d39a4e' },
        { d: 'M-16 -3Q-16 -15 0 -15Q16 -15 16 -3Q0 3 -16 -3z', fill: '#7b5228' },
        { d: 'M0 -15V-20', fill: 'none', stroke: '#7b5228', width: 3.5 },
        { d: oval(-5, 5, 2.4, 5, 12), fill: '#fff', opacity: 0.4 },
      ];
    case 'mushroom':
      return [
        { d: 'M-7 -1Q-9 12 -9 18H9Q9 12 7 -1z', fill: '#fdf0da' },
        { d: 'M-19 1Q-18 -18 0 -18Q18 -18 19 1Q0 8 -19 1z', fill: '#d8453e' },
        { d: `${oval(-8, -7, 3.6)}${oval(5, -11, 3.2)}${oval(11, -2.5, 2.6)}`, fill: '#fff8ea' },
      ];
    case 'carrot':
      return [
        { d: 'M-3 -10Q-14 -20 -8 -20Q-2 -18 0 -11Q2 -22 6 -20Q8 -14 3 -10z', fill: '#4f9d45' },
        { d: 'M-9 -7Q0 -14 9 -7Q9 6 0 20Q-9 6 -9 -7z', fill: '#f0842c' },
        { d: 'M-7 -1H-1M1 5H6M-4 9H0', fill: 'none', stroke: '#b95a12', width: 1.8 },
      ];
    case 'cookie':
      return [
        { d: oval(0, 0, 17.5), fill: '#d9a05b' },
        { d: oval(-1, -1.5, 14.5), fill: '#e8b877' },
        {
          d: `${oval(-6, -6, 2.8)}${oval(6, -4, 2.8)}${oval(-2, 5, 2.8)}${oval(8, 7, 2.4)}`,
          fill: '#6b3f1d',
        },
      ];
    case 'lantern':
      return [
        { d: 'M0 -14V-21', fill: 'none', stroke: '#f3e6b8', width: 2.4 },
        { d: oval(0, 1, 15, 15), fill: tint ?? '#ffb63f' },
        { d: oval(0, 1, 7, 15), fill: '#ffe08c', opacity: 0.85 },
        { d: 'M-7 -14H7V-10H-7zM-7 13H7V17H-7z', fill: '#a53a35' },
      ];
    case 'egg':
      return [
        {
          d: 'M0 -18Q14 -8 14 5Q13 18 0 18Q-13 18 -14 5Q-14 -8 0 -18z',
          fill: '#ffeed6',
          stroke: '#a97c45',
          width: 2.4,
        },
        { d: `${oval(-5, 4, 2)}${oval(5, -3, 1.8)}${oval(4, 10, 1.8)}`, fill: '#c8a06a' },
      ];
    case 'duckling':
      return [
        {
          d: 'M-18 4Q-20 -4 -13 -2Q-8 1 2 -2Q17 -4 16 7Q14 17 -2 17Q-16 16 -18 4z',
          fill: '#ffd23f',
        },
        { d: oval(8, -8, 10), fill: '#ffdb5c' },
        { d: 'M16 -9L24 -6L16 -3z', fill: '#f08a2b' },
        { d: oval(10.5, -10.5, 2), fill: INK },
        { d: 'M-9 5Q-2 13 7 5Q0 1 -9 5z', fill: '#f2b51f' },
      ];
    case 'ladybird':
      return [
        { d: 'M-4 -13L-9 -20M4 -13L9 -20', fill: 'none', stroke: INK, width: 2 },
        { d: oval(0, -10, 9, 7), fill: INK },
        { d: oval(0, 3, 16.5, 15), fill: '#df3a34' },
        { d: 'M0 -11V18', fill: 'none', stroke: INK, width: 2.2 },
        {
          d: `${oval(-8, -1, 3)}${oval(8, -1, 3)}${oval(-6.5, 9, 2.7)}${oval(6.5, 9, 2.7)}`,
          fill: INK,
        },
      ];
    case 'flower': {
      const petals = Array.from({ length: 6 }, (_, index) => {
        const a = (index * Math.PI) / 3;
        return oval(Math.cos(a) * 9.5, Math.sin(a) * 9.5, 7);
      });
      return [
        { d: petals.join(''), fill: tint ?? '#e86aa4' },
        { d: oval(0, 0, 6.2), fill: tint === '#ffc928' ? '#b9671b' : '#ffd54a' },
      ];
    }
    case 'ball':
      return [
        { d: oval(0, 0, 17), fill: tint ?? '#e8455f' },
        { d: 'M-17 0Q0 -11 17 0Q0 11 -17 0z', fill: '#fff6df' },
        { d: oval(-6, -10, 4, 2.6, -25), fill: '#fff', opacity: 0.6 },
      ];
    case 'star':
      return [
        {
          d: starPath(0, 1, 19, 9),
          fill: tint ?? '#ffcb3d',
          stroke: shade(tint ?? '#ffcb3d', -0.25),
          width: 1.8,
        },
      ];
  }
}
