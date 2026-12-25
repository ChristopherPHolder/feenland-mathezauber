import type { SpriteId } from './duel';

/** The colours and light of one sprite's home; the 3D arena and the drawn one share them. */
export interface DuelPlace {
  /** The sky from high up, over the middle, down to the horizon. */
  readonly sky: readonly [string, string, string];
  readonly ground: string;
  /** The trodden floor the two fight on, and the ring each of them stands in. */
  readonly floor: string;
  readonly ring: string;
  /** The light from above (hemisphere) and from the sun or the moon. */
  readonly light: number;
  readonly sun: number;
  readonly sunColor: string;
  /** Three coats for the small creatures that watch, and how their ears stand. */
  readonly crowd: readonly [string, string, string];
  readonly ears: 'round' | 'long' | 'eyes' | 'leaf' | 'tuft';
}

/** Every sprite fights at home: a quarry, a pond, a thorn garden, a windy hill and so on. */
export const DUEL_PLACES: Readonly<Record<SpriteId, DuelPlace>> = {
  pebble: {
    sky: ['#6fb7ee', '#b7def6', '#fbeed0'],
    ground: '#d9b98a',
    floor: '#f0dcb2',
    ring: '#c9a877',
    light: 1.25,
    sun: 2.5,
    sunColor: '#fff2d6',
    crowd: ['#b98a62', '#8f98a8', '#e3c79a'],
    ears: 'round',
  },
  puddle: {
    sky: ['#58bfe6', '#a8e6ee', '#e9fbe6'],
    ground: '#7cc68a',
    floor: '#e2d8a6',
    ring: '#bfb27c',
    light: 1.3,
    sun: 2.3,
    sunColor: '#fffbe6',
    crowd: ['#6fc063', '#4fa88a', '#b5d85c'],
    ears: 'eyes',
  },
  bramble: {
    sky: ['#ff9fb4', '#ffd0cf', '#fff3df'],
    ground: '#5f9e58',
    floor: '#e6c9a2',
    ring: '#c49a72',
    light: 1.25,
    sun: 2.2,
    sunColor: '#fff0e0',
    crowd: ['#c98d62', '#f2e3d2', '#a7785a'],
    ears: 'long',
  },
  gusty: {
    sky: ['#5a8ee0', '#a9cdf7', '#fff6e4'],
    ground: '#a9cf6a',
    floor: '#e9dfae',
    ring: '#c6bb80',
    light: 1.3,
    sun: 2.4,
    sunColor: '#fff6e0',
    crowd: ['#ffffff', '#ffd97a', '#9cc4ee'],
    ears: 'tuft',
  },
  cinder: {
    sky: ['#5b1f3a', '#c4473a', '#ffb25c'],
    ground: '#6a4548',
    floor: '#a87a63',
    ring: '#7d5349',
    light: 1.15,
    sun: 2.1,
    sunColor: '#ffd9a8',
    crowd: ['#ff9a4d', '#8a5a78', '#ffd06b'],
    ears: 'round',
  },
  moth: {
    sky: ['#1f1a55', '#53409c', '#c08fd8'],
    ground: '#4a5f8f',
    floor: '#8f8cc4',
    ring: '#6b68a6',
    light: 1.15,
    sun: 1.6,
    sunColor: '#dfd6ff',
    crowd: ['#c8b8ff', '#8fd4d8', '#f2a8d4'],
    ears: 'leaf',
  },
  frost: {
    sky: ['#12275c', '#3f78b8', '#c4ecf6'],
    ground: '#e4f3fb',
    floor: '#b4dcee',
    ring: '#8cc0da',
    light: 1.1,
    sun: 1.6,
    sunColor: '#e6f2ff',
    crowd: ['#ffffff', '#b9c9de', '#f3e3d3'],
    ears: 'long',
  },
  grumble: {
    sky: ['#15122f', '#3b3568', '#9d7fb5'],
    ground: '#565a82',
    floor: '#8e8cae',
    ring: '#6a688f',
    light: 1.15,
    sun: 1.7,
    sunColor: '#e2dcff',
    crowd: ['#8d90b8', '#ffd97a', '#c9b3e6'],
    ears: 'leaf',
  },
};
