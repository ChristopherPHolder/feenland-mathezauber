import {
  type CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
} from 'three';
import { type Kit, rippleTexture } from './bridge-models';
import { damLevel } from './bridge-world-plan';

/** The river's stretches along z: the far bank, where it bends over the dam, and the picture's front. */
const SHORE = -4.4;
const BEND = -0.12;
const DAM = 0.62;
const FRONT = 35.6;
const WIDE = 170;
/** How big the two layers of ripples are, how strong, and how far over the water. */
const LAYERS = [
  { size: 4.6, opacity: 0.42, lift: 0.012 },
  { size: 8.5, opacity: 0.22, lift: 0.02 },
] as const;
/** The ducks swim in front of the bridge, and turn before the edge of the picture. */
const DUCKS_Z = -0.72;
/** A whole trip there and back, in seconds, and how far behind her each duckling follows. */
const TRIP = 46;
const BEHIND = 1.75;

/**
 * The river and the ducks on it. Benno's dam holds it back: behind the dam it climbs the bridge's
 * posts and the far bank, spills over the dam's edge in a slope, and in front it stays low.
 */
export class BridgeRiver extends Group {
  private readonly ripples: readonly {
    readonly map: CanvasTexture;
    readonly paint: MeshBasicMaterial;
    readonly lift: number;
  }[];
  /** Everything that goes up with the river behind the dam. */
  private readonly high: Object3D[] = [];
  /** The slope over the dam, one unit long before it is stretched, and the water in front. */
  private readonly spill = new Group();
  private readonly low = new Group();
  private readonly ducks: Mesh[];

  constructor(
    kit: Kit,
    private readonly paint: MeshStandardMaterial,
  ) {
    super();
    const lines = rippleTexture();
    this.ripples = LAYERS.map(({ size, opacity, lift }, nr) => {
      const map = nr ? lines.clone() : lines;
      map.repeat.set(1 / size, 1 / size);
      map.needsUpdate = true;
      const paint = new MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false });
      return { map, paint, lift };
    });
    const pond = new Group();
    this.lay(pond, BEND - SHORE, (SHORE + BEND) / 2);
    this.lay(this.low, FRONT - DAM, (DAM + FRONT) / 2);
    this.lay(this.spill, 1, 0.5);
    this.spill.position.z = BEND;
    this.high.push(pond);
    this.ducks = [0.95, 0.52, 0.48, 0.44].map((size, nr) => {
      const duck = nr ? duckling(kit) : mother(kit);
      duck.scale.setScalar(size);
      duck.castShadow = true;
      duck.position.z = DUCKS_Z + (nr % 2 ? 0.08 : 0);
      return duck;
    });
    this.add(pond, this.spill, this.low, ...this.ducks);
  }

  /** `part` rides on the water from now on, wherever it hangs. */
  float(part: Object3D) {
    this.high.push(part);
  }

  /** A sheet of water `deep` from back to front, with its ripples. */
  private lay(group: Group, deep: number, z: number) {
    const shape = new PlaneGeometry(WIDE, deep).rotateX(-Math.PI / 2).translate(0, 0, z);
    // The ripples are as big on every stretch: a unit of the river is a unit of the picture.
    const spots = shape.getAttribute('uv');
    for (let nr = 0; nr < spots.count; nr++)
      spots.setXY(nr, spots.getX(nr) * WIDE, spots.getY(nr) * deep);
    const water = new Mesh(shape, this.paint);
    water.receiveShadow = true;
    group.add(water);
    for (const { paint, lift } of this.ripples) {
      const sheet = new Mesh(shape, paint);
      sheet.position.y = lift;
      sheet.renderOrder = 1;
      group.add(sheet);
    }
  }

  /** The ripples drift on, hardly at all with calm motion. */
  flow(dt: number, calm: boolean) {
    const flow = calm ? 0.25 : 1;
    this.ripples.forEach(({ map }, nr) => {
      map.offset.y += dt * (nr % 2 ? 0.06 : 0.11) * flow;
      if (nr % 2) map.offset.x += dt * 0.015 * flow;
    });
  }

  /** Puts the river at `level`, on a wave `swell` high. The ducks swim about on it. */
  rise(level: number, swell: number, t: number, edge: number, calm: boolean) {
    const top = level + swell;
    for (const part of this.high) part.position.y = top;
    const front = damLevel(level) + swell * 0.3;
    this.low.position.y = front;
    const drop = top - front;
    this.spill.position.y = top;
    this.spill.rotation.x = Math.atan2(drop, DAM - BEND);
    this.spill.scale.z = Math.hypot(drop, DAM - BEND);

    const reach = Math.max(1, edge - 1.1);
    this.ducks.forEach((duck, nr) => {
      const { position, rotation } = duck;
      if (calm) {
        position.x = reach * 0.86 + (nr ? 0.35 + nr * 0.42 : 0) - 1.3;
        position.y = top;
        rotation.set(0, 0, 0);
        return;
      }
      const at = ((t - (nr ? 0.5 + nr * BEHIND : 0)) / TRIP) * Math.PI * 2 + 1.2;
      const along = -Math.sin(at);
      position.x = reach * Math.cos(at);
      position.y = top + Math.sin(t * 2.3 + nr * 1.1) * 0.02;
      // Half a turn at each end of the trip, towards the child.
      const side = Math.max(-1, Math.min(1, along * 7));
      rotation.y = Math.PI / 2 + (side * Math.PI) / 2;
      rotation.z = Math.sin(t * 2.3 + nr * 1.1 + 0.7) * 0.05;
    });
  }
}

/** Mother duck, looking to the left, her water line at y 0. */
function mother(kit: Kit): Mesh {
  return kit.bake('duck', () => {
    const duck = new Group();
    const brown = kit.mat('#c98f5b');
    const dark = kit.mat('#8a5a34');
    duck.add(
      kit.blob(brown, 0.42, 0.24, 0.27, 0, 0.12, 0),
      kit.blob(kit.mat('#f6e3c4'), 0.26, 0.2, 0.23, -0.17, 0.1, 0),
      kit.blob(brown, 0.16, 0.12, 0.13, 0.36, 0.26, 0),
      kit.blob(brown, 0.12, 0.2, 0.12, -0.26, 0.32, 0),
      kit.blob(kit.mat('#3f8f63'), 0.18, 0.17, 0.17, -0.3, 0.52, 0),
      kit.blob(kit.mat('#ffffff'), 0.135, 0.04, 0.135, -0.27, 0.37, 0),
      kit.blob(kit.mat('#f5a52a'), 0.13, 0.045, 0.09, -0.48, 0.49, 0),
      kit.blob(kit.mat('#ef9a1f'), 0.1, 0.03, 0.075, -0.46, 0.455, 0),
    );
    for (const side of [-1, 1])
      duck.add(
        kit.blob(dark, 0.27, 0.14, 0.06, 0.08, 0.2, side * 0.23),
        kit.blob(kit.mat('#ffffff'), 0.045, 0.05, 0.03, -0.38, 0.57, side * 0.13),
        kit.blob(kit.mat('#1d1712'), 0.026, 0.034, 0.02, -0.395, 0.57, side * 0.152),
      );
    return duck;
  });
}

/** A yellow duckling, looking to the left. */
function duckling(kit: Kit): Mesh {
  return kit.bake('duckling', () => {
    const duck = new Group();
    const yellow = kit.mat('#ffd54a');
    duck.add(
      kit.blob(yellow, 0.36, 0.25, 0.27, 0, 0.13, 0),
      kit.blob(yellow, 0.12, 0.1, 0.1, 0.31, 0.27, 0),
      kit.blob(yellow, 0.24, 0.23, 0.23, -0.23, 0.47, 0),
      kit.blob(kit.mat('#f08a1c'), 0.12, 0.05, 0.09, -0.47, 0.44, 0),
    );
    for (const side of [-1, 1])
      duck.add(
        kit.blob(kit.mat('#f0bd2e'), 0.2, 0.12, 0.06, 0.08, 0.19, side * 0.23),
        kit.blob(kit.mat('#1d1712'), 0.035, 0.045, 0.025, -0.33, 0.54, side * 0.18),
      );
    return duck;
  });
}
