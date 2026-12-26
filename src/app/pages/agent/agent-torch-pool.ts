import { clamp01, smooth } from '../../shared/three/motion';
import type { Layout } from './agent-layout';

/** The chameleon in its own units, from the tip of its tail to its nose. */
export const TAIL = 3.9;
const NOSE = -2.9;
/** From this share of the time on the torch flickers. */
const WEAK = 0.55;

/** The pool of torchlight on the wall, in pixels: it gets smaller, and in the end only the chameleon is in it. */
export function torchPool(
  { machine, perch }: Pick<Layout, 'machine' | 'perch'>,
  gone: number,
): { readonly x: number; readonly y: number; readonly r: number } {
  const k = smooth(gone);
  const start = machine.x + machine.w * 0.52;
  const big = machine.w * 0.72 + perch.size * 0.4;
  const small = perch.size * 0.5;
  return {
    x: start + (perch.x - start) * k,
    y: perch.y - perch.size * 0.48,
    r: gone >= 1 ? 0 : big + (small - big) * gone ** 0.8,
  };
}
/** Where on the chameleon the colour of the wall has come to: it creeps from the tail to the nose. */
export const creep = (gone: number): number => TAIL + (NOSE - TAIL) * clamp01(gone * 1.04);
/** How weak the light is just now, 0 to 1: a dip now and then, more of them towards the end. */
export function flicker(gone: number, t: number): number {
  if (gone < WEAK || gone >= 1) return 0;
  const weak = (gone - WEAK) / (1 - WEAK);
  const at = (t * (0.5 + weak)) % 1;
  return at < 0.22 ? Math.sin((at / 0.22) * Math.PI) * (0.35 + weak * 0.4) : 0;
}
