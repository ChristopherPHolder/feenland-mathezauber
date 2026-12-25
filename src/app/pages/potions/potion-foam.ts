import {
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { SURFACE_RADIUS, SURFACE_Y } from './potion-cauldron';

/** The colour of a brew that is about to boil over, and of its foam. */
export const BOIL_COLOR = new Color('#6fd52c');
const FOAM_COLOR = '#d9f7a8';

/** Blobs of the head on the brew; the outer ones come first, so a ring of foam closes slowly. */
const HEAD = 54;
/** Streams that run down the pot when it boils over, and the blobs in each. */
const STREAMS = 9;
const STEPS = 14;
/** How far each stream gets, as a share of the way: some drip only a little. */
const REACH = [1, 0.45, 0.8, 1, 0.36, 1, 0.6, 0.42, 1];
const BLOBS = HEAD + STREAMS * STEPS;
/** The outline of the pot a stream runs down: how far out, how high, how fat the foam is. */
const RUN: readonly (readonly [number, number, number])[] = [
  [1.3, 1.78, 0.26],
  [1.46, 1.52, 0.25],
  [1.52, 1.2, 0.23],
  [1.52, 0.88, 0.22],
  [1.42, 0.56, 0.2],
  [1.42, 0.24, 0.23],
  [1.68, 0.1, 0.27],
  [1.98, 0.05, 0.24],
];
/** Seconds the foam takes from one blob of a stream to the next. */
const CREEP = 0.045;

/**
 * The foam of a brew that gets too hot: a head that closes over the potion and swells while the
 * time runs out, and streams that run down the pot into a puddle when it boils over. Every blob
 * is one instance. Under calm motion the foam only stands there.
 */
export class Foam {
  readonly group = new Group();
  private readonly blobs: InstancedMesh<SphereGeometry, MeshStandardMaterial>;
  private readonly puddle: Mesh<CircleGeometry, MeshStandardMaterial>;
  /** Per blob: where it sits, how big it is, and at which share of the heat it comes. */
  private readonly homes = new Float32Array(BLOBS * 5);
  private readonly matrix = new Matrix4();
  /** How far the head has grown and the streams have run, 0 to 1 each. */
  private head = 0;
  private spill = 0;
  private spilledAt = -10;
  private over = false;

  constructor() {
    const white = new MeshStandardMaterial({
      color: FOAM_COLOR,
      emissive: '#4f9a1a',
      emissiveIntensity: 0.32,
      roughness: 0.35,
    });
    this.blobs = new InstancedMesh(new SphereGeometry(1, 14, 10), white, BLOBS);
    this.blobs.castShadow = true;
    this.blobs.frustumCulled = false;
    const tint = new Color();
    for (let i = 0; i < BLOBS; i++) {
      const at = i * 5;
      if (i < HEAD) {
        // A sunflower: the spots spread evenly from the middle to the wall.
        const out = Math.sqrt((i + 0.5) / HEAD);
        const turn = i * 2.399963;
        this.homes[at] = Math.cos(turn) * out * (SURFACE_RADIUS - 0.06);
        this.homes[at + 1] = SURFACE_Y + 0.02;
        this.homes[at + 2] = Math.sin(turn) * out * (SURFACE_RADIUS - 0.06);
        this.homes[at + 3] = 0.13 + ((i * 37) % 11) * 0.012;
        this.homes[at + 4] = 0.12 + (1 - out) * 0.75 + ((i * 53) % 7) * 0.015;
      } else {
        const stream = Math.floor((i - HEAD) / STEPS);
        const step = (i - HEAD) % STEPS;
        const along = (step / (STEPS - 1)) * (RUN.length - 1);
        const from = RUN[Math.floor(along)]!;
        const to = RUN[Math.min(RUN.length - 1, Math.floor(along) + 1)]!;
        const between = (part: 0 | 1 | 2) => from[part] + (to[part] - from[part]) * (along % 1);
        const share = step / (STEPS - 1) / REACH[stream]!;
        const out = between(0);
        const y = between(1);
        // A stream ends in a fat drop.
        const size =
          share > 1.04 ? 0 : between(2) * (share > 0.9 ? 1.05 : 0.8 + (1 - share) * 0.15);
        // Round the front and the sides, where the child sees them, each a little crooked.
        const turn =
          -0.35 +
          (stream / (STREAMS - 1)) * (Math.PI + 0.7) +
          Math.sin(step * 0.9 + stream * 2) * 0.05;
        this.homes[at] = Math.cos(turn) * out;
        this.homes[at + 1] = y;
        this.homes[at + 2] = Math.sin(turn) * out;
        this.homes[at + 3] = size * (0.85 + ((i * 29) % 7) * 0.05);
        this.homes[at + 4] = (step + ((stream * 5) % 7) * 0.7) * CREEP;
      }
      const light = 0.86 + ((i * 41) % 9) * 0.017;
      this.blobs.setColorAt(i, tint.setRGB(light, light, light));
    }
    this.puddle = new Mesh(
      new CircleGeometry(2.05, 40),
      new MeshStandardMaterial({
        color: '#8fe04a',
        emissive: '#3f8a12',
        emissiveIntensity: 0.4,
        roughness: 0.2,
      }),
    );
    this.puddle.rotation.x = -Math.PI / 2;
    this.puddle.position.y = 0.02;
    this.puddle.receiveShadow = true;
    this.group.add(this.blobs, this.puddle);
    this.place(0, true);
  }

  /** `heat` is the share of the time gone, 0 to 1; `over` when it has boiled over. */
  update(dt: number, t: number, heat: number, over: boolean, calm: boolean) {
    if (over !== this.over) {
      this.over = over;
      this.spilledAt = t;
    }
    const swell = over ? 1.18 : heat;
    this.head = calm ? swell : approach(this.head, swell, swell < this.head ? 7 : 4, dt);
    this.spill = calm ? (over ? 1 : 0) : over ? 1 : approach(this.spill, 0, 6, dt);
    const shown = this.head > 0.02 || this.spill > 0.02;
    this.group.visible = shown;
    if (shown) this.place(t, calm);
  }

  private place(t: number, calm: boolean) {
    const { homes, head, spill } = this;
    const since = t - this.spilledAt;
    for (let i = 0; i < BLOBS; i++) {
      const at = i * 5;
      const x = homes[at]!;
      const z = homes[at + 2]!;
      let y = homes[at + 1]!;
      let size = homes[at + 3]!;
      const come = homes[at + 4]!;
      if (i < HEAD) {
        size *= smooth((head - come) / 0.18);
        // The head rises into a dome, higher in the middle.
        const out = (x * x + z * z) / (SURFACE_RADIUS * SURFACE_RADIUS);
        y += (0.1 + 0.42 * (1 - out)) * head * head;
        size *= 0.8 + 0.45 * head;
        if (!calm) size *= 1 + Math.sin(t * (2 + head * 5) + i * 1.9) * 0.08;
      } else {
        size *= calm || !this.over ? spill : easeOutBack(clamp01((since - come) / 0.28)) * spill;
        if (!calm) size *= 1 + Math.sin(t * 2.4 + i * 1.3) * 0.05;
      }
      size = Math.max(0, size);
      this.matrix.makeScale(size, size * 0.86, size).setPosition(x, y, z);
      this.blobs.setMatrixAt(i, this.matrix);
    }
    this.blobs.instanceMatrix.needsUpdate = true;
    const wide = calm || !this.over ? spill : smooth((since - 0.35) / 0.8);
    this.puddle.scale.setScalar(Math.max(0.001, wide * spill));
    this.puddle.visible = wide * spill > 0.02;
  }
}
