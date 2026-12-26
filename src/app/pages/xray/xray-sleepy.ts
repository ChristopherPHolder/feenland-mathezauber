import type { Dot } from './xray-draw';

/**
 * How Doctor Glim gets tired while the time runs out: 0 is wide awake, at 1 it sits on its cushion
 * and sleeps. The doctor, the light on the wall and the flat room all use these numbers.
 */
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** How much of the eyes the lids cover: they begin to droop soon and are nearly shut in the end. */
export const lidOf = (sleepy: number): number => clamp((sleepy - 0.08) / 0.92) * 0.78;
/** The upper part of a round eye, as a lid that has come down over the share `shut` of it. */
export function lidPath(x: number, y: number, r: number, shut: number): string {
  if (shut <= 0) return '';
  const low = y - r + 2 * r * clamp(shut);
  const wide = Math.sqrt(Math.max(0, r * r - (low - y) ** 2));
  const f = (n: number) => n.toFixed(2);
  return `M${f(x - wide)} ${f(low)}A${r} ${r} 0 ${shut > 0.5 ? 1 : 0} 1 ${f(x + wide)} ${f(low)}z`;
}
/** How big and how bright the tail still glows. */
export const tailGlow = (sleepy: number): { readonly r: number; readonly alpha: number } => ({
  r: 11.5 - 7.5 * clamp(sleepy),
  alpha: 1 - 0.75 * clamp(sleepy),
});

const TURN = Math.PI / 180;
/** Between wide awake and asleep it slides down along the light, from above it to below it. */
const HIGH = -48;
const LOW = 58;
/**
 * Where the doctor flies, seen from the middle of a light of this size. `side` is the side with room.
 * With no room above (`low`) it is beside the light from the start.
 */
export function doctorSpot(r: number, sleepy: number, side: 1 | -1, low: boolean): Dot {
  const from = low ? 6 : HIGH;
  const a = (from + (LOW - from) * clamp(sleepy)) * TURN;
  return [side * Math.cos(a) * (r + 9), Math.sin(a) * (r + 9)];
}

/** How far the light reaches over the wall round the doctor, as a share of the picture. */
export const wallLight = (sleepy: number): number => 1.15 - 0.85 * clamp(sleepy);
/** How dark the room is out of its reach. */
export const roomDark = (sleepy: number): number => clamp(sleepy * 2.2) * 0.72;
