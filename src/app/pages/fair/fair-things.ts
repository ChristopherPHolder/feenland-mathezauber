/**
 * What lies on Rosa's stall. Every colour of ball has its own symbol, so nothing has to be told
 * apart by colour alone; ice creams differ by their specks and swirls, clothes and toppings by
 * their shape. Outlines are SVG path data in a box from -50 to 50 (y down), drawn by the flat
 * pictures and extruded or stamped on the 3D ones.
 */

export type Kind = 'red' | 'blue' | 'yellow' | 'green';
export const KINDS: readonly Kind[] = ['red', 'blue', 'yellow', 'green'];

export interface KindLook {
  readonly color: string;
  readonly shade: string;
  /** The symbol's colour, clear against the ball. */
  readonly ink: string;
  readonly symbol: string;
  /** Its step on the tune's five-note scale. */
  readonly note: number;
}

const round = (value: number) => Math.round(value * 10) / 10;
const at = (degrees: number, radius: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${round(Math.cos(angle) * radius)} ${round(Math.sin(angle) * radius)}`;
};
const burst = (points: number, inner: number, outer = 50) =>
  `M${Array.from({ length: points * 2 }, (_, n) =>
    at(-90 + (n * 180) / points, n % 2 ? inner : outer),
  ).join('L')}Z`;

const MOON =
  'M14 -46C-24 -46 -46 -22 -46 4C-46 30 -24 48 4 46C24 45 38 34 45 18C10 30 -14 -8 14 -46Z';
const CLOVER =
  'M0 -4C-14 -14 -24 -30 -12 -42C-6 -48 0 -44 0 -40C0 -44 6 -48 12 -42C24 -30 14 -14 0 -4' +
  'C16 -8 34 -6 42 6C46 14 40 20 36 19C40 24 38 32 28 32C14 30 6 14 0 -4' +
  'C4 16 4 32 10 48L-10 48C-4 32 -4 16 0 -4C-6 14 -14 30 -28 32C-38 32 -40 24 -36 19C-40 20 -46 14 -42 6C-34 -6 -16 -8 0 -4Z';

export const LOOKS: Readonly<Record<Kind, KindLook>> = {
  red: { color: '#e2404e', shade: '#8f1c2b', ink: '#ffffff', symbol: burst(5, 22), note: 0 },
  blue: { color: '#2f7ce6', shade: '#143f86', ink: '#ffffff', symbol: MOON, note: 2 },
  yellow: {
    color: '#ffca2e',
    shade: '#946000',
    ink: '#6a3f00',
    symbol: burst(8, 27),
    note: 4,
  },
  green: { color: '#2fa35a', shade: '#125a2d', ink: '#ffffff', symbol: CLOVER, note: 5 },
};

/** How many balls of each colour lie in a bag. */
export type Bag = Readonly<Record<Kind, number>>;
export const EMPTY_BAG: Bag = { red: 0, blue: 0, yellow: 0, green: 0 };
export const bagSize = (bag: Bag): number => KINDS.reduce((sum, kind) => sum + bag[kind], 0);
export const kindsIn = (bag: Bag): readonly Kind[] => KINDS.filter((kind) => bag[kind] > 0);
/** The balls one by one, colour after colour. */
export const ballsOf = (bag: Bag): readonly Kind[] =>
  KINDS.flatMap((kind) => Array.from({ length: bag[kind] }, () => kind));

// ---- Things put together from parts --------------------------------------------------------------

export const FLAVORS = ['vanilla', 'berry', 'choco', 'mint', 'plum'] as const;
export const TOPPINGS = ['cherry', 'wafer', 'parasol'] as const;
export const HATS = ['tophat', 'beanie', 'crown'] as const;
export const GLASSES = ['roundGlasses', 'starGlasses'] as const;
export const NECKS = ['scarf', 'bowtie'] as const;
export type Flavor = (typeof FLAVORS)[number];
export type Topping = (typeof TOPPINGS)[number];
export type Hat = (typeof HATS)[number];
export type Glasses = (typeof GLASSES)[number];
export type Neck = (typeof NECKS)[number];
/** Guests are parts too: two of them share a boat. */
export type PartId = Flavor | Topping | Hat | Glasses | Neck | Kind | Guest;

/** Colours of a scoop: the ice, its darker swirl, and its specks. */
export const ICE: Readonly<
  Record<Flavor, { readonly color: string; readonly swirl: string; readonly speck: string }>
> = {
  vanilla: { color: '#ffeeb5', swirl: '#efcf7c', speck: '#8a6a2c' },
  berry: { color: '#ff92b4', swirl: '#e5638c', speck: '#a81e4c' },
  choco: { color: '#8a5434', swirl: '#643820', speck: '#f3d3a7' },
  mint: { color: '#9fe6c4', swirl: '#62c198', speck: '#4a2c1a' },
  plum: { color: '#b48af0', swirl: '#8457cf', speck: '#ffffff' },
};

export const PART_COLORS = {
  cherry: '#d92544',
  wafer: '#e2a552',
  parasol: '#33a7c9',
  tophat: '#3b3468',
  beanie: '#ef7d3b',
  crown: '#ffc62e',
  roundGlasses: '#2f7ce6',
  starGlasses: '#e8508d',
  scarf: '#2fa35a',
  bowtie: '#c9304f',
} as const;

/** Who comes to the stall. */
export const GUESTS = [
  'fox',
  'bunny',
  'bear',
  'frog',
  'mouse',
  'owl',
  'pig',
  'cat',
  'hedgehog',
] as const;
export type Guest = (typeof GUESTS)[number];

/** How a guest is built, flat or round: fur, the pale parts, ears and a mark of its own. */
export interface GuestLook {
  readonly fur: string;
  readonly pale: string;
  readonly dark: string;
  readonly ears: 'pointed' | 'long' | 'round' | 'big' | 'eyes' | 'tufts' | 'floppy';
  readonly nose: string;
  readonly mark: 'muzzle' | 'snout' | 'beak' | 'mouth' | 'whiskers' | 'spikes';
  /** What the guest wears round the neck. */
  readonly shirt: string;
}
export const GUEST_LOOKS: Readonly<Record<Guest, GuestLook>> = {
  fox: {
    fur: '#f0833a',
    pale: '#fff1de',
    dark: '#5a2d17',
    ears: 'pointed',
    nose: '#3a2118',
    mark: 'muzzle',
    shirt: '#3f8fd0',
  },
  bunny: {
    fur: '#f4ece4',
    pale: '#ffffff',
    dark: '#e9a5b5',
    ears: 'long',
    nose: '#e0708b',
    mark: 'whiskers',
    shirt: '#8a63cf',
  },
  bear: {
    fur: '#a8703f',
    pale: '#e8c79c',
    dark: '#7a4a24',
    ears: 'round',
    nose: '#2f1c12',
    mark: 'muzzle',
    shirt: '#e0564f',
  },
  frog: {
    fur: '#6fc24f',
    pale: '#d9f2b8',
    dark: '#3d8a2c',
    ears: 'eyes',
    nose: '#2f6b22',
    mark: 'mouth',
    shirt: '#f3b02f',
  },
  mouse: {
    fur: '#b3b1c4',
    pale: '#e9e7f3',
    dark: '#f0a9bd',
    ears: 'big',
    nose: '#e0708b',
    mark: 'whiskers',
    shirt: '#2f9f86',
  },
  owl: {
    fur: '#9a7452',
    pale: '#f3dfc0',
    dark: '#6b4a2e',
    ears: 'tufts',
    nose: '#f0a531',
    mark: 'beak',
    shirt: '#d94f7c',
  },
  pig: {
    fur: '#ffb3c4',
    pale: '#ff97ae',
    dark: '#ef8aa2',
    ears: 'floppy',
    nose: '#c65470',
    mark: 'snout',
    shirt: '#4b9bd8',
  },
  cat: {
    fur: '#6e6a86',
    pale: '#f3eef8',
    dark: '#4a4662',
    ears: 'pointed',
    nose: '#e88aa0',
    mark: 'whiskers',
    shirt: '#ffb52e',
  },
  hedgehog: {
    fur: '#e8c49a',
    pale: '#fbe6cb',
    dark: '#7a5638',
    ears: 'round',
    nose: '#2f1c12',
    mark: 'spikes',
    shirt: '#58a94e',
  },
};

/**
 * The parts of the fair, one per level: the first belongs to `fair-1`, the second to `fair-2`. In the
 * order the levels are played they are `PARK_ORDER` in `fair-scores.ts`.
 */
export const FAIR_PARTS = [
  'gate',
  'balloons',
  'tent',
  'carousel',
  'candy',
  'ferris',
  'slide',
  'icecream',
  'train',
  'theatre',
  'lanterns',
  'fireworks',
  'crystal',
  'swings',
  'popcorn',
  'pirate',
  'teacups',
  'cans',
  'pretzels',
  'swans',
] as const;
export type FairPart = (typeof FAIR_PARTS)[number];
