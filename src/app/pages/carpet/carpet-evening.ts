import type { CarpetFrame } from './carpet-frame';
import type { Layout, Point } from './carpet-layout';

/*
 * The time as the evening over the city: the sun sinks beside the carpet, the sky turns from gold
 * to violet, the stars come out one by one and the moon rises on the other side. The 3D world and
 * the flat scene show the same one.
 */

/** From the top of the sky down to the mist under the clouds. */
type Sky = readonly [string, string, string, string, string];
/** The golden hour, the pink evening every city begins with, and the last light. */
const SKIES: readonly [Sky, Sky, Sky] = [
  ['#7fb0ee', '#b7cdf4', '#ffe2a2', '#fff0bd', '#fff3e2'],
  ['#7b6cc9', '#c58acb', '#ffa98c', '#ffd2a0', '#f3e2ee'],
  ['#231c5e', '#4a3390', '#a45a9f', '#f0988e', '#ab98d4'],
];
/** What the clouds are tinted with. */
const CLOUDS = ['#fff3cf', '#ffffff', '#9480cf'] as const;

/**
 * The share of the time that is gone in this frame; null without a clock. A carpet that flew off in
 * time brings the sun back.
 */
export function goneOf({ candle, mood }: Pick<CarpetFrame, 'candle' | 'mood'>): number | null {
  if (candle === null) return null;
  return mood === 'happy' && candle > 0 ? 0 : 1 - candle;
}
/**
 * How late it looks, from -1 (golden) over 0 (pink) to 1 (violet). Without a clock it only gets
 * darker with every tower that has its light.
 */
export const eveningOf = (gone: number | null, lit: number): number =>
  gone === null ? lit : gone * 2 - 1;

const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
export function mix(from: string, to: string, share: number): string {
  const one = (at: number) => {
    const value = Math.round(part(from, at) + (part(to, at) - part(from, at)) * share);
    return value.toString(16).padStart(2, '0');
  };
  return `#${one(1)}${one(3)}${one(5)}`;
}
const between = (tones: readonly [string, string, string], evening: number): string =>
  evening < 0 ? mix(tones[1], tones[0], -evening) : mix(tones[1], tones[2], Math.min(1, evening));

export const skyAt = (evening: number): readonly string[] =>
  SKIES[0].map((_, row) => between([SKIES[0][row]!, SKIES[1][row]!, SKIES[2][row]!], evening));
export const cloudAt = (evening: number): string => between(CLOUDS, evening);

export interface Heavens {
  readonly radius: number;
  readonly sun: Point;
  readonly moon: Point;
}
/** Beside the carpet where there is room for them, else over the beam it hangs on. */
export function heavensAt(at: Layout, gone: number): Heavens {
  const { width, height, horizon, posts, beam, unit } = at;
  const aside = posts[0] > 84;
  const radius = aside ? Math.min(posts[0] * 0.3, height * 0.09) : unit * 0.78;
  const x = aside ? posts[0] * 0.48 : width * 0.2;
  const high = Math.min(beam - radius * 1.1, at.sign.y + radius * 0.2);
  const low = (aside ? horizon + height * 0.12 : beam) + radius * 1.6;
  // The moon comes when the sun is nearly down.
  const late = Math.max(0, (gone - 0.45) / 0.55);
  return {
    radius,
    sun: { x, y: high + (low - high) * gone },
    moon: { x: width - x, y: low + (high - low) * late },
  };
}
