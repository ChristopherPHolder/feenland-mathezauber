import { clamp01, smooth } from '../../shared/three/motion';
import type { FireworkPhase } from './firework-frame';
import type { Pattern } from './firework-levels';

/**
 * The fireworks that tell a little story instead of showing everything at once: a second rocket, a
 * cloud with sparks behind it, sparks that fall out of a cloud or fly into it. Here is what of a
 * picture can be seen when, as plain numbers over time, so that the 3D lake and the flat sky show
 * the same. `step` is 0 for the first part and 1 for the second.
 */

/** Seconds from the cloud's coming until every spark has fallen out or flown in. */
export const CHANGE = 2.8;
/** Seconds the cloud takes to close over the picture. */
export const COVER = 0.5;
/** When the falling sparks have landed, and when they fade; when the flying ones set off. */
const LANDED = 1.25;
const LEAVE = 2.2;
const GONE = CHANGE - 0.15;

/** Whether the cloud hangs in the sky. */
export function cloudUp({ story }: Pick<Pattern, 'story'>, phase: FireworkPhase): boolean {
  if (story === 'hidden')
    return (
      phase === 'launch' ||
      phase === 'look' ||
      phase === 'fade' ||
      phase === 'gone' ||
      phase === 'fizzle'
    );
  return (story === 'out' || story === 'in') && (phase === 'change' || phase === 'gone');
}

/** How brightly burst `burst` stands in the picture, from 0 to 1, apart from sparks on the move. */
export function burstLight(
  { story }: Pick<Pattern, 'story'>,
  burst: number,
  phase: FireworkPhase,
  step: 0 | 1,
): number {
  if (!story) return 1;
  // The answer: everything together, and what fell out only faintly.
  if (phase === 'bloom') return story === 'out' && burst === 1 ? 0.3 : 1;
  switch (story) {
    case 'hidden':
      return burst === 0 ? 1 : 0;
    case 'turns':
      return burst === step ? 1 : 0;
    case 'out':
      return step === 0 ? 1 : 0;
    case 'in':
      return step === 0 && burst === 0 ? 1 : 0;
  }
}

/** Whether outline `index` may be drawn now: never round something the child cannot see. */
export function groupShown(
  { story }: Pick<Pattern, 'story'>,
  index: number,
  phase: FireworkPhase,
  step: 0 | 1,
): boolean {
  if (!story || phase === 'bloom') return true;
  if (story === 'out') return false;
  return story === 'turns' ? index === step : index === 0 && step === 0;
}

export interface Flight {
  x: number;
  y: number;
  light: number;
}

/**
 * Where the `index`-th of the sparks that change the number is, `age` seconds after the cloud came:
 * it falls out of the cloud and stays below it for a moment, or waits above and drops in. Under
 * calm motion it does not travel, it only shows below or above the cloud. Writes into `out`.
 */
export function flightAt(
  pattern: Pattern,
  index: number,
  age: number,
  calm: boolean,
  out: Flight,
): Flight {
  const drop = pattern.drops![index];
  const cloud = pattern.cloud!;
  out.x = drop.x;
  out.y = drop.y;
  if (pattern.story === 'out') {
    const k = calm ? 1 : clamp01((age - COVER) / (LANDED - COVER));
    // It drops out from under the cloud and lands softly.
    out.y = cloud.y + (drop.y - cloud.y) * (1 - (1 - k) ** 2);
    out.light = smooth((age - COVER) / 0.3) * (1 - smooth((age - LEAVE) / (GONE - LEAVE)));
    return out;
  }
  const k = calm ? 0 : clamp01((age - LEAVE + 0.35) / (GONE - LEAVE + 0.35));
  out.y = drop.y + (cloud.y - drop.y) * k * k;
  out.light = smooth((age - COVER) / 0.3) * (1 - smooth((age - GONE + 0.2) / 0.2));
  return out;
}
