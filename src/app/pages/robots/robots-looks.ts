import type { Part } from './robots-parts';

/** The colours of the workshop: one table for the 3D world, the flat scene and the desk. */
export const INK = '#2a2140';
export const HOLE = '#2b2347';
export const HOLE_EDGE = '#17112b';
export const HOLE_LINE = '#4a3f74';
export const LAMP = '#ffe680';
export const WALL = { base: '#3f8f8a', dark: '#2f7471', light: '#58a8a1' } as const;
export const WOOD = { base: '#c98a4e', dark: '#9b6233', light: '#e0a868' } as const;
/** What is outside the window, from the night to the morning, and the light that comes in. */
export const SKY = {
  nightHigh: '#1b2150',
  nightLow: '#39407f',
  dawnHigh: '#6a5ca8',
  dawnLow: '#ff9a76',
  dayHigh: '#6cc3f2',
  dayLow: '#ffe6ad',
  sun: '#ffd84a',
  roof: '#2c2a55',
  light: '#ffe48a',
} as const;
/** The wall in the morning. */
export const MORNING = '#8fbf97';

export const PART_COLORS: Readonly<Record<Part, string>> = {
  fuse: '#ffcf45',
  spring: '#6cc6ff',
  horn: '#ff9a4d',
  pipe: '#8fd968',
  crank: '#ff7d93',
  propeller: '#b69aff',
  battery: '#4fd0a0',
  cable: '#ffb3d6',
  motor: '#f58a5a',
  lever: '#6a9dff',
  magnet: '#ff5f5f',
  bracket: '#d58cf0',
  hammer: '#e2bd7a',
  chain: '#7fdde0',
  key: '#f3dd6a',
  stairs: '#a9cf55',
};

/** A rusty part looks like no other. */
export const RUST = { base: '#93431f', spot: '#e2853a', deep: '#6b2c12' } as const;
/** The card under the picture on a square, and the line in the middle of the mirror robot. */
export const PICTURE = '#fff3d6';
/** How much of a square the longest side of a picture takes. */
export const PICTURE_SIZE = 0.6;
export const MIRROR = '#9fe3ff';

/** What a robot does when it wakes up. */
export type Act = 'sway' | 'hop' | 'spin' | 'fly' | 'nod';
/** And what flies about while it does. */
export type Spark = 'note' | 'bubble' | 'star' | 'puff' | 'drop';
export interface RobotLook {
  readonly name: string;
  readonly head: 'box' | 'dome' | 'screen' | 'pot' | 'cat';
  readonly top: 'ball' | 'twin' | 'propeller' | 'funnel' | 'spring' | 'crown';
  readonly feet: 'shoes' | 'wheels' | 'track' | 'spring';
  readonly color: string;
  readonly dark: string;
  readonly light: string;
  readonly accent: string;
  readonly act: Act;
  readonly spark: Spark;
}
const look = (
  name: string,
  [head, top, feet]: readonly [RobotLook['head'], RobotLook['top'], RobotLook['feet']],
  [color, dark, light, accent]: readonly [string, string, string, string],
  act: Act,
  spark: Spark,
): RobotLook => ({ name, head, top, feet, color, dark, light, accent, act, spark });

/** One robot for every level. The names are the same in every language. */
export const ROBOTS: readonly RobotLook[] = [
  look(
    'Flip',
    ['box', 'ball', 'shoes'],
    ['#ff8a5c', '#c9552c', '#ffb691', '#ffd257'],
    'nod',
    'star',
  ),
  look(
    'Blubb',
    ['dome', 'funnel', 'shoes'],
    ['#5bb8f0', '#2b7db5', '#9ad8ff', '#ff9ec4'],
    'sway',
    'bubble',
  ),
  look(
    'Nota',
    ['pot', 'twin', 'wheels'],
    ['#b08af0', '#7550bd', '#d3bcff', '#ffd257'],
    'sway',
    'note',
  ),
  look(
    'Kiko',
    ['cat', 'spring', 'spring'],
    ['#7ccf5a', '#4a9433', '#b2ec95', '#ff7d93'],
    'hop',
    'star',
  ),
  look(
    'Rondo',
    ['screen', 'ball', 'wheels'],
    ['#ffc640', '#c28a10', '#ffe493', '#5b8dff'],
    'spin',
    'puff',
  ),
  look(
    'Tulpo',
    ['pot', 'funnel', 'track'],
    ['#59c79f', '#2b8c68', '#9de8cb', '#ff8fb8'],
    'nod',
    'drop',
  ),
  look(
    'Zack',
    ['screen', 'twin', 'track'],
    ['#f06a6a', '#b23a3f', '#ffa5a1', '#ffe28a'],
    'hop',
    'puff',
  ),
  look(
    'Pom',
    ['cat', 'ball', 'shoes'],
    ['#ff9ac2', '#c95c8a', '#ffc9df', '#7ad1ff'],
    'sway',
    'star',
  ),
  look(
    'Tilt',
    ['box', 'twin', 'spring'],
    ['#c3b8d8', '#857a9f', '#e6def4', '#ff8a5c'],
    'spin',
    'bubble',
  ),
  look(
    'Bombo',
    ['pot', 'ball', 'track'],
    ['#6d86e8', '#3f55ab', '#a9b8ff', '#ffc640'],
    'nod',
    'puff',
  ),
  look(
    'Zisch',
    ['dome', 'propeller', 'shoes'],
    ['#f2f0ff', '#a39fca', '#ffffff', '#f0506a'],
    'fly',
    'puff',
  ),
  look(
    'Pixel',
    ['screen', 'spring', 'wheels'],
    ['#4ecbd0', '#238b91', '#99ecee', '#ffb347'],
    'sway',
    'star',
  ),
  look(
    'Tock',
    ['dome', 'twin', 'wheels'],
    ['#d9a05b', '#99662c', '#f4cb95', '#59c79f'],
    'nod',
    'note',
  ),
  look(
    'Maxima',
    ['box', 'crown', 'shoes'],
    ['#a3cf4e', '#6b942a', '#d3f08c', '#ffd257'],
    'hop',
    'star',
  ),
  look(
    'Knarr',
    ['pot', 'spring', 'shoes'],
    ['#c98563', '#8a4c2f', '#eab99c', '#7fdde0'],
    'nod',
    'note',
  ),
  look(
    'Otto',
    ['cat', 'crown', 'wheels'],
    ['#7fb2ff', '#3f6cc0', '#bdd6ff', '#ff9ac2'],
    'sway',
    'star',
  ),
  look(
    'Dodo',
    ['dome', 'spring', 'track'],
    ['#f7a6d8', '#b9609a', '#ffd3ee', '#8fd968'],
    'hop',
    'bubble',
  ),
  look(
    'Plock',
    ['screen', 'funnel', 'spring'],
    ['#8fd3b6', '#4a8f73', '#c5f0de', '#ff7d5c'],
    'spin',
    'star',
  ),
  look(
    'Momo',
    ['pot', 'propeller', 'wheels'],
    ['#ffd98a', '#c79632', '#fff0c4', '#b69aff'],
    'fly',
    'drop',
  ),
  look(
    'Titan',
    ['screen', 'crown', 'track'],
    ['#8d95b8', '#565d80', '#c3c9e2', '#ff8a5c'],
    'nod',
    'puff',
  ),
];
/** Robots count from 1, like the levels. */
export const robotLook = (robot: number): RobotLook => ROBOTS[robot - 1] ?? ROBOTS[0]!;
