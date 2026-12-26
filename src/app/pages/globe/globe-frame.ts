import type { Lines } from './globe-borders';
import { onTheWay, type Place } from './globe-geo';
import type { Subject } from './globe-places';
import { type GlobeLayout, show, type Shown, type View, type Zoom } from './globe-view';

/**
 * The balloon's way. Without a place it waits in the sky beside the globe; `share` says how far it
 * has come, from 0 to 1.
 */
export interface Flight {
  readonly from: Place | null;
  readonly to: Place | null;
  readonly share: number;
}
/** Somebody or something that stands on the globe. */
export interface Pin {
  readonly subject: Subject;
  readonly at: Place;
  /** The photo has been taken. */
  readonly done: boolean;
}

/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface GlobeFrame {
  /** A number of its own for every task. */
  readonly game: number;
  readonly zoom: Zoom;
  readonly view: View;
  readonly lines: Lines;
  readonly pins: readonly Pin[];
  readonly flight: Flight;
  /** Who or what stands in the basket with Ria. */
  readonly rider: Subject | null;
  /** Photos taken in this task, and whether the last one shows what was asked for. */
  readonly photos: number;
  readonly hit: boolean;
  /** How far the night has come, from 0 to 1. */
  readonly dark: number;
  readonly mood: 'seek' | 'fly' | 'photo' | 'party';
}
export const PARKED: Flight = { from: null, to: null, share: 1 };

/** How long a flight takes: to a photo, and between two stops of a tour. */
export const FLIES = 1.05;
export const TOURS = 1.7;
export const HOPS = 0.9;
/** The last trip round the world, before the finish card comes. */
export const PARTY = 4.6;

export interface Balloon extends Shown {
  /** From the bottom of the basket to the top, in pixels. */
  readonly tall: number;
  /** Where its shadow falls on the globe. */
  readonly ground: Shown | null;
  /** How far it leans, in radians. */
  readonly lean: number;
}
const FACES: Shown = { x: 0, y: 0, front: 1 };
/**
 * Where the balloon waits: low beside the globe, in the free corner of the picture. Close up there is
 * no free corner: it waits over the Atlantic, west of France.
 */
export function parkAt({ cx, cy, r, height }: GlobeLayout, zoom: Zoom): Shown & { tall: number } {
  const least = Math.min(r * 2, height);
  const close = zoom === 'europe';
  const tall = close
    ? Math.max(70, Math.min(130, least * 0.2))
    : Math.max(74, Math.min(190, least * 0.36));
  return {
    ...FACES,
    x: Math.max(tall * 0.31 + 4, close ? cx - r * 0.42 : (cx - r) / 2),
    y: close ? cy + r * 0.15 : Math.min(height - 8, cy + r * 1.06),
    tall,
  };
}
export function balloonAt(
  { flight: { from, to, share }, view, zoom }: Pick<GlobeFrame, 'flight' | 'view' | 'zoom'>,
  at: GlobeLayout,
): Balloon {
  const park = parkAt(at, zoom);
  if (!to) return { ...park, ground: null, lean: 0 };
  const tall = park.tall * 0.86;
  if (from) {
    // From one stop of a tour to the next: high over the globe.
    const place = onTheWay(from, to, share);
    // Close up it is smaller, so that it does not hide the countries next door.
    const close = zoom === 'europe';
    const lift = Math.sin(share * Math.PI) * (close ? 0.04 : 0.16);
    const over = show(place, view, at, lift);
    const [a, b] = [show(from, view, at), show(to, view, at)];
    const lean = Math.sin(share * Math.PI) * Math.max(-0.3, Math.min(0.3, (b.x - a.x) / at.r));
    const size = close ? tall * 0.62 : tall;
    return { ...over, tall: size, ground: show(place, view, at), lean: -lean };
  }
  const goal = show(to, view, at);
  const up = Math.sin(share * Math.PI) * Math.min(at.r * 0.22, at.height * 0.12);
  const x = park.x + (goal.x - park.x) * share;
  const y = park.y + (goal.y - park.y) * share - up;
  return {
    x,
    y,
    front: goal.front,
    tall: park.tall + (tall - park.tall) * share,
    ground: share > 0.6 ? goal : null,
    lean: -Math.sin(share * Math.PI) * 0.16,
  };
}

/** How big somebody on the globe is, in pixels: smaller towards the edge, gone behind it. */
export const pinTall = ({ r }: GlobeLayout, front: number): number =>
  Math.max(0, Math.min(1, front * 5)) * (0.82 + 0.18 * front) * Math.max(46, r * 0.3);

/** The world from high above: a line through places, broken off where it goes behind the globe. */
export function lineOver(places: readonly Place[], view: View, at: GlobeLayout): string {
  let path = '';
  let on = false;
  for (const place of places) {
    const { x, y, front } = show(place, view, at);
    if (front > 0.01) path += `${on ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    on = front > 0.01;
  }
  return path;
}
export const EQUATOR: readonly Place[] = Array.from({ length: 121 }, (_, n) => ({
  lat: 0,
  lon: n * 3 - 180,
}));
