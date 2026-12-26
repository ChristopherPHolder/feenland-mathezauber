import { COS, DISTANCE, type Layout, project, RIM, SIN, trackInset } from './turtle-layout';

/**
 * The way of the gull while the time runs out: she comes from far off, flies round the shell in
 * circles that grow smaller and lower, and in the end she is close in front of it, from where she
 * swoops. She keeps to the sea; only her shadow crosses the fields.
 */
export interface GullPlace {
  /** Her picture covers this point of the shell's plane. */
  readonly x: number;
  readonly z: number;
  /** How high she really is: so far from her is her shadow. */
  readonly y: number;
  readonly size: number;
  /** Where her beak points, as a turn around the vertical; 0 is to the right. */
  readonly turn: number;
}
/** How often she flies round, and how far she comes where nothing should move much. */
export const ROUNDS = 2.5;
export const GLIDE = 0.43;
const LAST = 2;

const soft = (u: number) => Math.tanh(1.8 * u) / Math.tanh(1.8);
/** The point of the shell's plane that shows so far down the box. */
const depthAt = (at: Layout, y: number) => {
  const q = (y - at.cy) / at.scale;
  return (q * DISTANCE) / (SIN * DISTANCE + q * COS);
};

/** She swoops to the right, or to the left where the open sea is on the right of the turtle. */
export const wayOfGull = ({ aside }: Layout): 1 | -1 => (aside ? -1 : 1);

function pointOf(at: Layout, gone: number, rounds: number) {
  const { cols, rows } = at.grid;
  const wide = cols / 2 + RIM;
  const deep = rows / 2 + RIM;
  const out = 0.85 + 2 * (1 - gone);
  const even = LAST + (1 - gone) * rounds * Math.PI * 2;
  // Where the open sea is on one side only, she takes her time there.
  const a = at.aside ? even + 0.45 * Math.sin(even) : even;
  // She stays in the picture, as far as there is sea beside the shell.
  const within = (shell: number, view: number, least: number) =>
    Math.min(shell + out, Math.max(shell + least, view));
  const [u, v] = [wayOfGull(at) * soft(Math.cos(a)), soft(Math.sin(a))];
  const side = u < 0 ? at.cx / at.scale : (at.width - at.cx) / at.scale;
  const top = (at.height < 300 ? 0 : trackInset(at.height)) + 30;
  const edge = v < 0 ? -depthAt(at, top) : depthAt(at, at.height - 34);
  return { x: u * within(wide, side - 0.35, 0.85), z: v * within(deep, edge, 0.7) };
}

/** Where she is when so much of the time is gone. */
export function gullPlace(at: Layout, gone: number, rounds = ROUNDS): GullPlace {
  const k = Math.max(0, Math.min(1, gone));
  const here = pointOf(at, k, rounds);
  const next = pointOf(at, k + 0.004, rounds);
  const turn = Math.atan2(here.z - next.z, next.x - here.x);
  return { ...here, y: 3.6 - 2.3 * k, size: 0.5 + 0.45 * k, turn };
}
/** The place at this height that shows where the point (x, 0, z) shows. */
export function lifted(x: number, z: number, y: number): { x: number; y: number; z: number } {
  const near = DISTANCE / (DISTANCE - z * COS);
  const r = (z * SIN * near) / DISTANCE;
  const back = (r * (DISTANCE - y * SIN) + y * COS) / (SIN + r * COS);
  return { x: (x * near * (DISTANCE - y * SIN - back * COS)) / DISTANCE, y, z: back };
}
/** The same for a scene without depth: her picture and her shadow, in pixels and degrees. */
export function flatGull(at: Layout, gone: number) {
  const { x, z, y, size, turn } = gullPlace(at, gone, GLIDE);
  const up = lifted(x, z, y);
  const [bird, shade] = [project(at, x, 0, z), project(at, up.x, 0, up.z)];
  // Never the long way round between two ticks.
  const degrees = (((-turn * 180) / Math.PI + 380) % 360) - 20;
  return { bird, shade, degrees, scale: (at.scale * size) / 100 };
}
