import { type Place, placeOf, type Vector, vectorOf, wrap } from './globe-geo';

/**
 * Where everything on the globe is on the screen, in pixels, and back. The 3D world, the flat
 * scene, the names and a finger on the globe all use this same arithmetic: a camera far away, looking
 * straight at the middle of a ball whose north is always on top.
 */
export interface View {
  /** The place that looks right at us. */
  readonly lat: number;
  readonly lon: number;
}
export interface GlobeLayout {
  readonly width: number;
  readonly height: number;
  /** The middle of the globe, and how big it is. */
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
}
export interface Shown {
  readonly x: number;
  readonly y: number;
  /** How much it faces us: 1 in the middle, 0 at the edge, less than that behind. */
  readonly front: number;
}
/** The whole globe, or Europe close up. */
export type Zoom = 'world' | 'europe';

/** Pixels for one unit of the 3D world, and how far away its camera is, in units. */
export const SCALE = 50;
export const DISTANCE = 60;
const DEG = Math.PI / 180;
const DEFAULT = { width: 366, height: 440 };
/** What the time track takes off the top. */
export const trackInset = (height: number): number => (height < 300 ? 40 : 52);

export function globeLayout(
  boxWidth: number,
  boxHeight: number,
  { zoom = 'world', timed = false }: { zoom?: Zoom; timed?: boolean } = {},
): GlobeLayout {
  const width = boxWidth || DEFAULT.width;
  const height = boxHeight || DEFAULT.height;
  const top = timed ? trackInset(height) : 0;
  const cy = top + (height - top) / 2;
  const least = Math.min(width, height - top);
  // Europe is as wide as two thirds of the ball it would lie on.
  const r = zoom === 'europe' ? Math.min(width / 0.66, (height - top) / 0.68) : least * 0.46;
  return { width, height, cx: width / 2, cy, r };
}

/** How far a view may turn: the poles never tip over, and close up Europe stays in the picture. */
export function holdView({ lat, lon }: View, zoom: Zoom): View {
  const within = (value: number, least: number, most: number) =>
    Math.max(least, Math.min(most, value));
  return zoom === 'world'
    ? { lat: within(lat, -78, 78), lon: wrap(lon) }
    : { lat: within(lat, 38, 66), lon: within(wrap(lon), -22, 36) };
}
export const EUROPE_VIEW: View = { lat: 53, lon: 9 };

const turned = ([x, y, z]: Vector, lat: number): Vector => {
  const [s, c] = [Math.sin(lat * DEG), Math.cos(lat * DEG)];
  return [x, y * c - z * s, y * s + z * c];
};
/** A place as a vector in front of us: `x` to the right, `y` up and `z` to the eye. */
export const facing = ({ lat, lon }: Place, view: View): Vector =>
  turned(vectorOf({ lat, lon: lon - view.lon }), view.lat);

/** Shows a place; `lift` is how high above the ground it is, as a share of the globe's size. */
export function show(place: Place, view: View, at: GlobeLayout, lift = 0): Shown {
  const [x, y, z] = facing(place, view);
  const r = at.r * (1 + lift);
  const near = (DISTANCE * SCALE) / (DISTANCE * SCALE - r * z);
  const edge = at.r / (DISTANCE * SCALE);
  return { x: at.cx + x * r * near, y: at.cy - y * r * near, front: (z - edge) / (1 - edge) };
}

/** The place under a finger, or null beside the globe. */
export function placeUnder(x: number, y: number, view: View, at: GlobeLayout): Place | null {
  const eye = DISTANCE * SCALE;
  const [dx, dy, dz] = [x - at.cx, at.cy - y, -eye];
  // From the eye through the picture, to where that first meets the ball.
  const a = dx * dx + dy * dy + dz * dz;
  const b = eye * dz;
  const root = b * b - a * (eye * eye - at.r * at.r);
  if (root < 0) return null;
  const share = (-b - Math.sqrt(root)) / a;
  const hit = turned(
    [(dx * share) / at.r, (dy * share) / at.r, (eye + dz * share) / at.r],
    -view.lat,
  );
  const { lat, lon } = placeOf(hit);
  return { lat, lon: wrap(lon + view.lon) };
}

/** Turns the globe as if a finger had hold of it. */
export function drag(view: View, dx: number, dy: number, at: GlobeLayout, zoom: Zoom): View {
  const turn = 1 / at.r / DEG;
  // Near the poles the same way of the finger is many more degrees; not too many of them.
  const wide = Math.max(0.4, Math.cos(view.lat * DEG));
  return holdView({ lat: view.lat + dy * turn, lon: view.lon - (dx * turn) / wide }, zoom);
}

/** Turns only as far as needed for a place to be well in sight. */
export function viewOf(place: Place, zoom: Zoom): View {
  return holdView(place, zoom);
}
