import type { LandId } from './wild-kinds';

/** The colours of a land: the 3D world and the flat scene share them. */
export interface LandLook {
  readonly sky: string;
  /** What stands far away, the nearer one last. */
  readonly far: readonly [string, string];
  /** The steps, from the front to the back; a land has four at most. */
  readonly ground: readonly [string, string, string, string];
  readonly side: string;
  /** Little things on the edge of a step. */
  readonly dots: readonly string[];
}
export const LAND_LOOKS: Readonly<Record<LandId, LandLook>> = {
  pond: {
    sky: '#c9ecf7',
    far: ['#a9d8a4', '#86c47e'],
    ground: ['#8fcf6a', '#84c761', '#7cc05a', '#74b953'],
    side: '#8b6a45',
    dots: ['#f7d64a', '#ffffff', '#5d9f45'],
  },
  meadow: {
    sky: '#cfeefb',
    far: ['#b7e0a0', '#97d07e'],
    ground: ['#9ad86b', '#8fd162', '#84c959', '#7ac150'],
    side: '#a27a4c',
    dots: ['#ffd23f', '#ff8fb8', '#ffffff', '#b78cf0'],
  },
  forest: {
    sky: '#d8efdc',
    far: ['#8fc09a', '#68a577'],
    ground: ['#a9b766', '#9cad5c', '#8fa352', '#829948'],
    side: '#7d5a3c',
    dots: ['#e2574c', '#c98d3c', '#f0e6c8'],
  },
  sea: {
    sky: '#cfe9fb',
    far: ['#a7cdea', '#8bb9de'],
    ground: ['#d8cdb8', '#cbbfa8', '#beb29a', '#b0a48c'],
    side: '#a1947f',
    dots: ['#ffffff', '#e9f6ff'],
  },
  kelp: {
    sky: '#d3f1ee',
    far: ['#9fd3cb', '#7fc0b6'],
    ground: ['#d9cfa8', '#cdc39a', '#c1b68c', '#b5a97e'],
    side: '#8f8465',
    dots: ['#ff9c7a', '#ffd8c4', '#ffffff'],
  },
  savanna: {
    sky: '#ffe6bd',
    far: ['#f0c98a', '#e2b06a'],
    ground: ['#eccb6e', '#e6c163', '#dfb758', '#d8ad4e'],
    side: '#b07a3e',
    dots: ['#c99a3c', '#fff0c0', '#a8772e'],
  },
  ice: {
    sky: '#d9ecfb',
    far: ['#c3dcf2', '#aecdea'],
    ground: ['#f4fbff', '#eaf6fe', '#e0f0fc', '#d6eafa'],
    side: '#a9cfe8',
    dots: ['#ffffff', '#cfe8f8'],
  },
  alps: {
    sky: '#cfe6fb',
    far: ['#b3bfd2', '#97a7be'],
    ground: ['#a5d46f', '#98c963', '#8bbd58', '#7fb14e'],
    side: '#8d8a86',
    dots: ['#ffffff', '#8b5cd6', '#ffd23f'],
  },
};
/** What the leaves look like in autumn, and what lies on everything in winter. */
export const AUTUMN = { near: ['#d9772b', '#f0a93a'], far: ['#dba765', '#e8c081'] } as const;
export const SNOW = '#f7fbff';
/** In autumn the hills far away are golden. */
export const AUTUMN_HILLS = ['#ecc98f', '#dfa864'] as const;
/** Water gets lighter towards the back, where it is less deep. */
export const WATER = ['#48a7d8', '#5cb7e2', '#74c7ea', '#8ed6f1'] as const;
export const WATER_SIDE = '#3b93c4';
export const FOAM = '#e8f8ff';
/** The bottom of the pool, or the shore, when the water goes back; and the cracks in it. */
export const BOTTOM: Readonly<Record<LandId, readonly [dry: string, wet: string, crack: string]>> =
  {
    pond: ['#cfa671', '#a27c4e', '#8f6a42'],
    meadow: ['#d3a872', '#a87d4d', '#93693f'],
    forest: ['#b98f66', '#8d6845', '#785638'],
    sea: ['#ead9b4', '#cdb88e', '#b39f78'],
    kelp: ['#f0dfae', '#d3bf88', '#b8a470'],
    savanna: ['#d99f63', '#b57c45', '#9a6636'],
    ice: ['#f4fbff', '#c4dff0', '#a9cfe8'],
    alps: ['#c9bda6', '#9f917a', '#857860'],
  };
/** The still water of the pool, and its light rim. */
export const POOL_WATER = '#4fb0de';
export const POOL_RIM = '#a9def3';
