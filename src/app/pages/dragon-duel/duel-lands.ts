import type { FarSpriteId } from '../../shared/three/sprites/sprite-looks';
import type { LandTools } from './duel-land-tools';
import { acorn, buzzy, inky, pinch, prickle, shelly } from './duel-lands-garden';
import { clank, dash, flicker, gumdrop, jack, umbra } from './duel-lands-far';

/** The homes of the sprites that joined later. */
export const LANDS: Readonly<Record<FarSpriteId, (land: LandTools) => void>> = {
  acorn,
  buzzy,
  shelly,
  pinch,
  inky,
  prickle,
  clank,
  flicker,
  gumdrop,
  dash,
  jack,
  umbra,
};
