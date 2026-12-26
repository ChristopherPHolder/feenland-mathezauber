import type { ChartKind, Species, Visitor } from './meadow-stages';

/** One creature on the path, as the 3D world and the flat meadow draw it. */
export interface FrameWalker {
  readonly id: number;
  readonly kind: Visitor;
  readonly start: number;
  readonly duration: number;
  readonly waits: boolean;
  readonly counted: boolean;
}

/** What the page covers of the meadow on each side, in pixels: the camera frames the rest. */
export interface MeadowRoom {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/**
 * Everything the meadow scenes draw, worked out by the page. The scenes only draw it: they
 * never decide anything. Walkers carry their start time on the game clock, so a scene can move
 * them smoothly between frames from `clock` (the game time this frame was made) on.
 */
export interface MeadowFrame {
  readonly phase: 'count' | 'chart' | 'ask' | 'page' | 'done';
  readonly clock: number;
  /** The game clock is running (not paused by the ? film or a hidden tab). */
  readonly running: boolean;
  readonly walkers: readonly FrameWalker[];
  readonly kinds: readonly Species[];
  /** What the signboard shows; empty while counting. */
  readonly values: readonly number[];
  readonly chart: ChartKind;
  readonly scale: number;
  readonly top: number;
  /** Bars or rows lit by help. */
  readonly highlight: readonly number[];
  /** The gap marker between the two lit bars (how many more). */
  readonly gap: boolean;
  /** The bar behind the leaf; -1 when none is. */
  readonly covered: number;
  readonly fireflies: boolean;
  /** Counters the scenes turn into one-off moments. */
  readonly counted: number;
  readonly rights: number;
  readonly slips: number;
  readonly moth: number;
  readonly room?: MeadowRoom;
}

/**
 * The meadow path, shared by the 3D world and the flat meadow: `p` runs from 0 (the left edge)
 * to 1 (the right edge), and the path winds towards the viewer and back. It runs on past both
 * ends, for pictures wider than the walk. x and z are in world
 * units; the flat meadow maps them onto its picture.
 */
export function pathPoint(p: number): { x: number; z: number; heading: number } {
  const t = Math.max(-1.5, Math.min(2.5, p));
  const x = -7.2 + t * 14.4;
  const z = 1.2 + Math.sin(t * Math.PI * 1.6 + 0.3) * 1.1;
  const dx = 14.4;
  const dz = Math.cos(t * Math.PI * 1.6 + 0.3) * 1.1 * Math.PI * 1.6;
  return { x, z, heading: Math.atan2(dz, dx) };
}

/** Where a walker is at game time `now`, from 0 to 1 and beyond once it has left. */
export function framedProgress(walker: FrameWalker, now: number, hold = 0.5): number {
  const raw = (now - walker.start) / walker.duration;
  return walker.waits && !walker.counted ? Math.min(raw, hold) : raw;
}
