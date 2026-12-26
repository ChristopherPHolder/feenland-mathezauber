/**
 * The dogs of the team, one for every level. A few numbers and colours make a whole dog: the 3D
 * world, the flat scene and the cards all draw it from here.
 */
export interface Breed {
  readonly coat: string;
  /** The darker or second colour: the back, the ears or the mask. */
  readonly dark: string;
  /** Snout, chest and paws. */
  readonly light: string;
  readonly ears: 'up' | 'half' | 'flop' | 'long';
  /** The dark colour lies over the back and the forehead, or only on the ears, or in spots. */
  readonly pattern: 'mask' | 'saddle' | 'ears' | 'spots' | 'plain';
  readonly fur: 'smooth' | 'fluffy' | 'curly';
  readonly tail: 'curl' | 'bush' | 'thin';
  /** 1 is a husky. */
  readonly size: number;
  /** How long the legs are. */
  readonly legs: number;
  /** How long the body is. */
  readonly long: number;
  readonly eyes?: string;
  /** Marks over the eyes. */
  readonly brows?: string;
}
const breed = (
  coat: string,
  dark: string,
  light: string,
  ears: Breed['ears'],
  pattern: Breed['pattern'],
  more: Partial<Breed> = {},
): Breed => ({
  coat,
  dark,
  light,
  ears,
  pattern,
  fur: 'smooth',
  tail: 'bush',
  size: 1,
  legs: 1,
  long: 1,
  ...more,
});

export const BREEDS = {
  husky: breed('#8c97a8', '#525d70', '#ffffff', 'up', 'mask', { tail: 'curl', eyes: '#3aa0e8' }),
  beagle: breed('#c9803f', '#3c332f', '#ffffff', 'long', 'saddle', { size: 0.88, tail: 'thin' }),
  collie: breed('#32343c', '#1f2128', '#ffffff', 'half', 'mask', { fur: 'fluffy', size: 0.96 }),
  dachshund: breed('#9a5228', '#6b3416', '#d9925a', 'long', 'ears', {
    size: 0.8,
    legs: 0.5,
    long: 1.4,
    tail: 'thin',
  }),
  labrador: breed('#efc987', '#d6a55c', '#fbe6bd', 'flop', 'ears', { tail: 'thin' }),
  samoyed: breed('#ffffff', '#e6e2da', '#fffdf8', 'up', 'plain', { fur: 'fluffy', tail: 'curl' }),
  bernese: breed('#33302f', '#201e1e', '#ffffff', 'flop', 'mask', {
    fur: 'fluffy',
    size: 1.12,
    brows: '#c9743a',
  }),
  dalmatian: breed('#ffffff', '#2b2b31', '#ffffff', 'flop', 'spots', { tail: 'thin' }),
  newfoundland: breed('#4a3a34', '#33271f', '#64504a', 'flop', 'plain', {
    fur: 'fluffy',
    size: 1.16,
  }),
  poodle: breed('#f2b8a0', '#e39a80', '#fbd8c8', 'long', 'ears', { fur: 'curly', size: 0.94 }),
  shepherd: breed('#c08a4c', '#3f3431', '#e0b27a', 'up', 'saddle', { size: 1.05 }),
  malamute: breed('#6d625e', '#3f3937', '#ffffff', 'up', 'mask', {
    fur: 'fluffy',
    tail: 'curl',
    size: 1.12,
  }),
  akita: breed('#e08a48', '#c76c2c', '#fff6ea', 'up', 'plain', { tail: 'curl', size: 1.04 }),
  bernard: breed('#c5713a', '#6e3a20', '#ffffff', 'flop', 'mask', { size: 1.18 }),
  corgi: breed('#e39a4c', '#b9722c', '#ffffff', 'up', 'mask', {
    size: 0.86,
    legs: 0.5,
    long: 1.25,
  }),
  spitz: breed('#d9682a', '#a8481a', '#f6b77c', 'up', 'ears', {
    fur: 'fluffy',
    tail: 'curl',
    size: 0.9,
  }),
  lagotto: breed('#fff0d8', '#a06a3c', '#fffaf0', 'flop', 'ears', {
    fur: 'curly',
    size: 0.9,
    tail: 'thin',
  }),
  dane: breed('#7f8a99', '#59636f', '#a4aebb', 'half', 'plain', {
    size: 1.2,
    legs: 1.3,
    tail: 'thin',
  }),
  greenland: breed('#f4f1ea', '#2f333d', '#ffffff', 'up', 'saddle', {
    fur: 'fluffy',
    tail: 'curl',
    size: 1.08,
  }),
  greyhound: breed('#c9b7a6', '#8f7a68', '#f3e8dc', 'long', 'plain', {
    legs: 1.3,
    long: 1.15,
    tail: 'thin',
  }),
} as const satisfies Readonly<Record<string, Breed>>;
export type DogId = keyof typeof BREEDS;
export const DOG_IDS = Object.keys(BREEDS) as readonly DogId[];

/** Fips the fox, who would like to have it all. */
export const FOX: Breed = breed('#f07d2c', '#c9541a', '#ffffff', 'up', 'plain', {
  size: 0.92,
  legs: 0.9,
});
