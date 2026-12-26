/** The cheeky sprites of the Dragon Duels; Grumble also pulls the rope in Play together. */
export type SpriteId =
  | 'pebble'
  | 'puddle'
  | 'bramble'
  | 'gusty'
  | 'cinder'
  | 'moth'
  | 'frost'
  | 'grumble'
  | FarSpriteId;

/** The sprites that joined in December 2026, each with a body of its own in `sprite-bodies.ts`. */
export type FarSpriteId =
  | 'acorn'
  | 'buzzy'
  | 'shelly'
  | 'pinch'
  | 'inky'
  | 'prickle'
  | 'clank'
  | 'flicker'
  | 'gumdrop'
  | 'dash'
  | 'jack'
  | 'umbra';

/** Each sprite's colours, shared by the 3D model, the flat arena and the loader. */
export interface SpriteLook {
  readonly body: string;
  readonly belly: string;
  /** Its hair, crown, wings or crystals. */
  readonly trim: string;
  /** Sprites that float bob in the air instead of standing. */
  readonly floats: boolean;
}

export const SPRITE_LOOKS: Readonly<Record<SpriteId, SpriteLook>> = {
  pebble: { body: '#a89a8a', belly: '#e6ddd0', trim: '#6f9c4e', floats: false },
  puddle: { body: '#5fb0e6', belly: '#d4efff', trim: '#cdf1ff', floats: false },
  bramble: { body: '#6e9e48', belly: '#dcefc4', trim: '#e0567a', floats: false },
  gusty: { body: '#c9dcf2', belly: '#f7fbff', trim: '#8fb4de', floats: true },
  cinder: { body: '#e0623a', belly: '#ffd6a8', trim: '#ffb347', floats: false },
  moth: { body: '#7a68b8', belly: '#e4dcff', trim: '#c8b8ff', floats: true },
  frost: { body: '#a9e2f3', belly: '#f0fbff', trim: '#e8fbff', floats: true },
  grumble: { body: '#5d5f86', belly: '#c9cbe8', trim: '#ffd43f', floats: true },
  acorn: { body: '#d79a4e', belly: '#ffe6b8', trim: '#7a4e2a', floats: false },
  buzzy: { body: '#ffc93c', belly: '#fff3c4', trim: '#4a3728', floats: true },
  shelly: { body: '#a8d15e', belly: '#f0f8d0', trim: '#c2703d', floats: false },
  pinch: { body: '#ee5f4a', belly: '#ffd9c2', trim: '#c63c33', floats: false },
  inky: { body: '#9a5fd0', belly: '#ecd9ff', trim: '#ff9fc4', floats: true },
  prickle: { body: '#4fa968', belly: '#d8f2c8', trim: '#ff7fa8', floats: false },
  clank: { body: '#9fb2c0', belly: '#e8eff4', trim: '#f2a53a', floats: false },
  flicker: { body: '#ffe9a8', belly: '#fffbe6', trim: '#5a4a8a', floats: true },
  gumdrop: { body: '#ff8cc0', belly: '#ffe2f0', trim: '#6fd0c8', floats: false },
  dash: { body: '#4f7ae0', belly: '#d8e6ff', trim: '#ffd257', floats: true },
  jack: { body: '#f0f0ea', belly: '#fffefa', trim: '#e0415e', floats: false },
  umbra: { body: '#2f2a5e', belly: '#8f86d8', trim: '#ffb63d', floats: true },
};
