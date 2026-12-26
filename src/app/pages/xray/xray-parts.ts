import { along, type Dot, type Joint, oval, rounded, stroke } from './xray-draw';

/**
 * Who comes to the clinic, from outside and from inside. Everything is drawn here from a few
 * joints, on a sheet of 120 by 120, and is our own drawing. Animals stand sideways and look to the
 * right; the child stands in front of us, so its left side is on our right.
 */

export const PATIENTS = [
  'dog',
  'cat',
  'child',
  'rabbit',
  'fish',
  'elephant',
  'snake',
  'frog',
  'bat',
  'giraffe',
  'turtle',
  'parrot',
  'penguin',
] as const;
export type PatientId = (typeof PATIENTS)[number];

export const BONES = [
  'skull',
  'spine',
  'ribs',
  'pelvis',
  'upperArm',
  'foreArm',
  'hand',
  'thigh',
  'knee',
  'shin',
  'foot',
  'neck',
  'tail',
  'wing',
  'frontLeg',
  'hindLeg',
] as const;
export const ORGANS = [
  'brain',
  'nose',
  'mouth',
  'gullet',
  'windpipe',
  'lungs',
  'heart',
  'liver',
  'stomach',
  'smallGut',
  'largeGut',
] as const;
export type BoneId = (typeof BONES)[number];
export type OrganId = (typeof ORGANS)[number];
export type PartId = BoneId | OrganId;

/**
 * One colour of the outside. All shapes together get one dark edge; `own` gives a shape its own edge
 * on top (a wing, an ear), `false` leaves the edge away (spots, eyes, a smile).
 */
export interface Paint {
  readonly d: string;
  readonly fill: string;
  readonly line?: false | 'own';
}
export interface Part {
  readonly id: PartId;
  /** Every piece of it: a leg has several bones, and there are two of many things. */
  readonly d: string;
  /** Dark holes in it: the eyes of a skull. */
  readonly holes?: string;
  /** Round spots that together cover it: where a finger finds it. */
  readonly hits: readonly Joint[];
}
export interface Body {
  readonly outside: readonly Paint[];
  /** Seen from behind. */
  readonly back?: readonly Paint[];
  readonly bones: readonly Part[];
  readonly organs: readonly Part[];
  /** Places in its belly where something that was swallowed can lie. */
  readonly belly: readonly Dot[];
  /** Bones that can have a crack: where, and the direction of the bone (degrees). */
  readonly cracks: readonly {
    readonly part: BoneId;
    readonly at: Dot;
    readonly turn: number;
    readonly wide: number;
  }[];
}

export const INK = '#2b2350';
export const eye = (x: number, y: number, r = 2): readonly Paint[] => [
  { d: oval(x, y, r, r * 1.15), fill: INK, line: false },
  { d: oval(x + r * 0.3, y - r * 0.4, r * 0.38), fill: '#fff', line: false },
];
export const cheek = (x: number, y: number, r = 2.4): Paint => ({
  d: oval(x, y, r, r * 0.7),
  fill: '#ff9aa855',
  line: false,
});
export const smile = (dots: readonly Dot[]): Paint => ({
  d: stroke(dots, 0.55),
  fill: INK,
  line: false,
});

export const part = (id: PartId, d: string, hits: readonly Joint[], holes?: string): Part => ({
  id,
  d,
  hits,
  ...(holes ? { holes } : {}),
});
/** Spots along a chain, so close that a finger always finds one. */
export const spots = (chain: readonly Dot[], r: number, many = 5): readonly Joint[] =>
  Array.from({ length: many }, (_, i) => {
    const [x, y] = along(chain, i / (many - 1)).at;
    return [x, y, r];
  });
export const degrees = (from: Dot, to: Dot) =>
  (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
export const middle = (a: Dot, b: Dot, share = 0.5): Dot => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
];

/** Ribs that hang from the back in soft arcs. */
export function ribCage(
  back: readonly Dot[],
  from: number,
  to: number,
  many: number,
  deep: number,
  thick = 0.95,
) {
  const line = rounded(back);
  return Array.from({ length: many }, (_, i) => {
    const share = from + ((to - from) * i) / (many - 1);
    const { at } = along(line, share);
    // The middle ones are the longest.
    const long = deep * (0.72 + 0.28 * Math.sin((Math.PI * (i + 0.6)) / many));
    const [x, y] = at;
    return stroke(
      [
        [x, y + 1],
        [x - long * 0.16, y + long * 0.5],
        [x + long * 0.06, y + long],
      ],
      thick,
      thick * 0.74,
    );
  }).join('');
}

/** The ribs of a bird that sits up: they reach forward from the back. */
export function sideRibs(back: readonly Dot[], many: number, wide: number): string {
  const line = rounded(back);
  return Array.from({ length: many }, (_, i) => {
    const [x, y] = along(line, 0.2 + (0.7 * i) / (many - 1)).at;
    const long = wide * (0.75 + 0.25 * Math.sin((Math.PI * (i + 0.6)) / many));
    return stroke(
      [
        [x + 1, y],
        [x + long * 0.55, y - 1.4],
        [x + long, y + 3.4],
      ],
      0.85,
      0.65,
    );
  }).join('');
}
