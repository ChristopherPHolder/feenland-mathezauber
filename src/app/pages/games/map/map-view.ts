import { clamp01, smooth } from '../../../shared/three/motion';

/** Where the map's camera looks: a point on the ground, and how close. */
export interface MapSpot {
  readonly x: number;
  readonly z: number;
  /** 1 is the everyday view; smaller sees more. */
  readonly zoom: number;
}

export interface MapBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
  /** Pixels per world unit at that depth, for sizing what sits there. */
  readonly scale: number;
}

const DEG = Math.PI / 180;
/** The camera looks down on the map from this angle above the water. */
export const PITCH = 50 * DEG;
export const FOV = 30;
export const MIN_ZOOM = 0.45;
export const MAX_ZOOM = 2;
/** How quickly a flick runs out, per second. */
const FRICTION = 4.5;
/** Below this speed (units a second) a flick has stopped. */
const STILL = 0.25;
/** A drag starts after this many pixels, so a slightly shaky tap is still a tap. */
export const DRAG_START = 9;

interface Flight {
  readonly from: MapSpot;
  readonly to: MapSpot;
  readonly seconds: number;
  age: number;
}

/**
 * The map's camera, without Three.js: where it looks, how it is dragged, pinched and flown, and
 * where a point of the world lands on the screen. The 3D world copies it into its camera, and
 * the page places its real buttons with the same numbers, so both always agree.
 *
 * It moves on in `tick`, which the world calls once per frame before drawing.
 */
export class MapView {
  private spot: MapSpot = { x: 0, z: 0, zoom: 1 };
  private bounds: MapBounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };
  private flight: Flight | null = null;
  private flick = { x: 0, z: 0 };
  /** Pixels per world unit at zoom 1. */
  private base = 20;
  width = 1;
  height = 1;
  /** The clear part of the screen is centred this many pixels right of and below the middle. */
  offsetX = 0;
  offsetY = 0;
  private wantX = 0;
  private wantY = 0;
  /** Called after every change, so buttons can follow. */
  moved: () => void = () => undefined;

  get at(): MapSpot {
    return this.spot;
  }
  get flying(): boolean {
    return this.flight !== null;
  }
  /** Distance from the camera to the point it looks at. */
  get distance(): number {
    return this.focal / this.unit;
  }
  /** Pixels per world unit where the camera looks. */
  get unit(): number {
    return this.base * this.spot.zoom;
  }
  /** Focal length in pixels. */
  private get focal(): number {
    return this.height / 2 / Math.tan((FOV * DEG) / 2);
  }

  setSize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.moved();
  }

  /** A new map: how far it reaches and how many pixels a unit takes at zoom 1. */
  setMap(bounds: MapBounds, base: number) {
    this.bounds = bounds;
    this.base = base;
    this.spot = this.clamp(this.spot);
    if (this.flight) this.flight = { ...this.flight, to: this.clamp(this.flight.to) };
  }

  /** The panel covers part of the screen: centre on what is left, gliding there unless `now`. */
  setClear(offsetX: number, offsetY: number, now = false) {
    this.wantX = offsetX;
    this.wantY = offsetY;
    if (!now) return;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.moved();
  }

  /** Looks somewhere at once. */
  jump(to: Partial<MapSpot>) {
    this.flight = null;
    this.flick = { x: 0, z: 0 };
    this.spot = this.clamp({ ...this.spot, ...to });
    this.moved();
  }

  /** Glides somewhere; 0 seconds jumps. */
  fly(to: Partial<MapSpot>, seconds = 0.8) {
    if (seconds <= 0) return this.jump(to);
    this.flick = { x: 0, z: 0 };
    this.flight = { from: this.spot, to: this.clamp({ ...this.spot, ...to }), seconds, age: 0 };
  }

  /** Stops gliding: a finger landed on the map. */
  hold() {
    this.flight = null;
    this.flick = { x: 0, z: 0 };
  }

  /** Lets go of a drag at this speed (world units a second), so the map runs on a little. */
  release(speedX: number, speedZ: number) {
    this.flick = { x: speedX, z: speedZ };
  }

  /** Moves the ground so the point `anchor` lies under the screen point again. */
  drag(anchor: { x: number; z: number }, screenX: number, screenY: number) {
    const now = this.ground(screenX, screenY);
    if (!now) return;
    this.spot = this.clamp({
      ...this.spot,
      x: this.spot.x + anchor.x - now.x,
      z: this.spot.z + anchor.z - now.z,
    });
    this.moved();
  }

  /** Zooms, keeping what is under the screen point in place. */
  zoomTo(zoom: number, screenX: number, screenY: number) {
    const anchor = this.ground(screenX, screenY);
    this.flight = null;
    this.spot = this.clamp({ ...this.spot, zoom });
    if (anchor) this.drag(anchor, screenX, screenY);
    else this.moved();
  }

  /** Moves on by `dt` seconds. */
  tick(dt: number, calm = false) {
    let changed = false;
    if (this.flight) {
      const flight = this.flight;
      flight.age += dt;
      const share = calm ? 1 : clamp01(flight.age / flight.seconds);
      const eased = smooth(share);
      const mix = (from: number, to: number) => from + (to - from) * eased;
      this.spot = {
        x: mix(flight.from.x, flight.to.x),
        z: mix(flight.from.z, flight.to.z),
        zoom: mix(flight.from.zoom, flight.to.zoom),
      };
      if (share >= 1) this.flight = null;
      changed = true;
    } else if (Math.hypot(this.flick.x, this.flick.z) > STILL && !calm) {
      this.spot = this.clamp({
        ...this.spot,
        x: this.spot.x + this.flick.x * dt,
        z: this.spot.z + this.flick.z * dt,
      });
      const slow = Math.exp(-FRICTION * dt);
      this.flick = { x: this.flick.x * slow, z: this.flick.z * slow };
      changed = true;
    }
    if (this.offsetX !== this.wantX || this.offsetY !== this.wantY) {
      const share = calm ? 1 : 1 - Math.exp(-9 * dt);
      this.offsetX += (this.wantX - this.offsetX) * share;
      this.offsetY += (this.wantY - this.offsetY) * share;
      if (Math.abs(this.wantX - this.offsetX) < 0.3) this.offsetX = this.wantX;
      if (Math.abs(this.wantY - this.offsetY) < 0.3) this.offsetY = this.wantY;
      changed = true;
    }
    if (changed) this.moved();
  }

  /** Where a point of the world lands on the screen, or null behind the camera. */
  project(x: number, y: number, z: number): ScreenPoint | null {
    const rx = x - this.spot.x;
    const rz = z - this.spot.z;
    const depth = this.distance - y * Math.sin(PITCH) - rz * Math.cos(PITCH);
    if (depth < 0.5) return null;
    const scale = this.focal / depth;
    return {
      x: this.width / 2 + this.offsetX + rx * scale,
      y: this.height / 2 + this.offsetY - (y * Math.cos(PITCH) - rz * Math.sin(PITCH)) * scale,
      scale,
    };
  }

  /** The point of the ground under a point of the screen, or null above the horizon. */
  ground(screenX: number, screenY: number): { x: number; z: number } | null {
    const up = this.height / 2 + this.offsetY - screenY;
    const right = screenX - this.width / 2 - this.offsetX;
    const sin = Math.sin(PITCH);
    const cos = Math.cos(PITCH);
    const slope = this.focal * sin - up * cos;
    if (slope <= 1e-3) return null;
    const rz = (-up * this.distance) / slope;
    const depth = this.distance - rz * cos;
    return { x: this.spot.x + (right * depth) / this.focal, z: this.spot.z + rz };
  }

  private clamp(spot: MapSpot): MapSpot {
    const between = (value: number, low: number, high: number) =>
      low > high ? (low + high) / 2 : Math.max(low, Math.min(high, value));
    const zoom = between(spot.zoom, MIN_ZOOM, MAX_ZOOM);
    // From high up the whole map fits: there it stays in the middle of the screen.
    const pull = 0.8 * clamp01((1 - zoom) / (1 - MIN_ZOOM));
    const within = (value: number, low: number, high: number) => {
      const slack = ((high - low) / 2) * pull;
      return between(value, low + slack, high - slack);
    };
    return {
      x: within(spot.x, this.bounds.minX, this.bounds.maxX),
      z: within(spot.z, this.bounds.minZ, this.bounds.maxZ),
      zoom,
    };
  }
}
