import {
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  RingGeometry,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import { approach, clamp01, easeOut, easeOutBack } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { shaded } from './post-houses';
import { HALF } from './post-scenery';

/** How the weather is: 0 to 1 each. */
export interface Weather {
  /** The last quarter of the time: wind, and the first drops. */
  readonly restless: number;
  readonly rain: boolean;
  /** A letter delivered after the rain. */
  readonly sunny: boolean;
}

/**
 * Where water stands when it rains: on the sandy ways between the fields, never on one, so
 * nobody takes a puddle for a pond the dragon has to fly around.
 */
export const PUDDLES: readonly (readonly [x: number, z: number, size: number])[] = [
  [-3, -1, 0.44],
  [-1, 3, 0.5],
  [1, -3, 0.42],
  [3, 1, 0.5],
  [-1, -1, 0.36],
  [1, 1, 0.4],
  [-3, 3, 0.36],
  [3, -3, 0.34],
];
const RINGS = 34;
const RING_TIME = 0.9;
const BOLT = { first: 0.35, every: 8.5, lasts: 0.5 } as const;
const BOWS = ['#ff7a7a', '#ffb347', '#ffe45c', '#86dd77', '#6cc4f2', '#b594ee'] as const;

/** A number between 0 and 1 for every whole number, always the same one. */
const scatter = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** The umbrella somebody holds, in two colours. */
export function buildUmbrella(kit: Kit, color: string): Group {
  const umbrella = new Group();
  umbrella.add(
    shaded(
      kit.bake(`umbrella-${color}`, () => {
        const p = new SoftParts(kit);
        p.can('#7a4a26', [0, -0.34, 0], 0.022, 0.74);
        p.ball(color, [0, 0, 0], [0.48, 0.21, 0.48]);
        for (let stripe = 0; stripe < 3; stripe++)
          p.ball(
            '#fff8e6',
            [0, 0.004, 0],
            [0.483, 0.213, 0.085],
            [0, (stripe * Math.PI) / 3 + 0.3, 0],
          );
        p.ball('#ffd23f', [0, 0.22, 0], 0.045);
        return p.group;
      }),
    ),
  );
  umbrella.visible = false;
  return umbrella;
}

/** Opens an umbrella: it shoots up out of the hand and spreads. */
export function openUmbrella(umbrella: Group, open: number, t: number, calm: boolean) {
  umbrella.visible = open > 0.02;
  const wide = calm ? open : easeOutBack(open);
  umbrella.scale.set(0.12 + 0.88 * wide, 0.4 + 0.6 * open, 0.12 + 0.88 * wide);
  umbrella.rotation.z = calm ? 0.1 : 0.1 + Math.sin(t * 2.6) * 0.07 * open;
}

/**
 * What the rain does to the village: puddles on the ways, rings where drops land, a bolt under
 * the clouds, and a rainbow once the letter has come in spite of it.
 */
export class PostStorm {
  readonly root = new Group();
  /** How wet it is, 0 to 1. */
  wet = 0;
  private readonly puddles: { mesh: Mesh; size: number; late: number }[] = [];
  private readonly water = new MeshBasicMaterial({
    color: '#86b9dc',
    transparent: true,
    opacity: 0.88,
  });
  private readonly shape = new ShapeGeometry(puddleShape(), 10);
  private readonly ringShape = new RingGeometry(0.72, 1, 20).rotateX(-Math.PI / 2);
  private readonly ringPaint = new MeshBasicMaterial({
    color: '#eaf7ff',
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  private readonly rings = new InstancedMesh(this.ringShape, this.ringPaint, RINGS);
  private readonly bolt: Mesh;
  private readonly boltPaint = new MeshBasicMaterial({
    color: '#fff3a6',
    transparent: true,
    side: DoubleSide,
    toneMapped: false,
  });
  private readonly bow = new Group();
  private readonly bowPaint: MeshBasicMaterial[] = [];
  private readonly bowShapes: TorusGeometry[] = [];
  private shine = 0;
  private rainedAt = -1;
  private readonly matrix = new Matrix4();
  private readonly flat = new Quaternion();
  private readonly place = new Vector3();
  private readonly size = new Vector3();

  constructor() {
    this.shape.rotateX(-Math.PI / 2);
    PUDDLES.forEach(([x, z, size], nr) => {
      const mesh = new Mesh(this.shape, this.water);
      mesh.position.set(x, 0.034 + nr * 0.0005, z);
      mesh.rotation.y = nr * 1.3;
      this.puddles.push({ mesh, size, late: (nr % 4) * 0.12 });
      this.root.add(mesh);
    });
    this.rings.frustumCulled = false;
    this.bolt = new Mesh(new ShapeGeometry(boltShape()), this.boltPaint);
    this.bolt.visible = false;
    BOWS.forEach((color, nr) => {
      const paint = new MeshBasicMaterial({ color, transparent: true, depthWrite: false });
      const shape = new TorusGeometry(2.7 - nr * 0.15, 0.078, 8, 48, Math.PI);
      this.bowPaint.push(paint);
      this.bowShapes.push(shape);
      this.bow.add(new Mesh(shape, paint));
    });
    this.bow.position.set(-3.1, -0.5, -HALF - 0.75);
    this.bow.scale.y = 0.8;
    this.root.add(this.rings, this.bolt, this.bow);
  }

  update(dt: number, t: number, calm: boolean, { restless, rain, sunny }: Weather) {
    if (!rain) this.rainedAt = -1;
    else if (this.rainedAt < 0) this.rainedAt = t;
    this.wet = calm ? (rain ? 1 : 0) : approach(this.wet, rain ? 1 : 0, rain ? 1.5 : 1.1, dt);
    this.shine = calm ? (sunny ? 1 : 0) : approach(this.shine, sunny ? 1 : 0, 2.4, dt);

    for (const { mesh, size, late } of this.puddles) {
      const full = clamp01((this.wet - late) / (1 - late));
      mesh.visible = full > 0.02;
      mesh.scale.setScalar(Math.max(0.001, size * easeOut(full)));
    }
    this.moveRings(t, calm ? 0 : Math.max(this.wet, restless * 0.35));

    const since = t - this.rainedAt - BOLT.first;
    const strike = since % BOLT.every;
    const flash = !calm && rain && since > 0 && strike < BOLT.lasts;
    this.bolt.visible = flash;
    if (flash) {
      // Three clouds take turns. It fades once and never flickers.
      const turn = Math.floor(since / BOLT.every) % 3;
      this.bolt.position.set([-2.1, 4.7, 1.9][turn]!, 0.95, -HALF - 0.35);
      this.bolt.scale.setScalar(0.9 + 0.2 * easeOut(strike / BOLT.lasts));
      this.boltPaint.opacity = 1 - (strike / BOLT.lasts) ** 3;
    }

    this.bow.visible = this.shine > 0.02;
    this.bowPaint.forEach((paint, nr) => {
      paint.opacity = 0.72 * clamp01(this.shine * 1.6 - nr * 0.1);
    });
  }

  /** A bolt is under the clouds right now. */
  get lightning(): boolean {
    return this.bolt.visible;
  }

  private moveRings(t: number, much: number) {
    const count = Math.round(RINGS * clamp01(much));
    this.rings.count = count;
    this.rings.visible = count > 0;
    for (let nr = 0; nr < count; nr++) {
      const time = t / RING_TIME + nr * 0.618034;
      const lap = Math.floor(time);
      const k = time - lap;
      // Spread without dice: every lap the drop lands somewhere else.
      const x = scatter(nr + lap * 57) - 0.5;
      const z = scatter(nr * 3 + lap * 91 + 0.5) - 0.5;
      const wide = 0.05 + 0.2 * easeOut(k);
      this.place.set(x * HALF * 2, 0.085, z * HALF * 2);
      this.size.set(wide * (1 - k * k * k), 1, wide * (1 - k * k * k));
      this.rings.setMatrixAt(nr, this.matrix.compose(this.place, this.flat, this.size));
    }
    this.rings.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.shape.dispose();
    this.water.dispose();
    this.ringShape.dispose();
    this.ringPaint.dispose();
    this.rings.dispose();
    this.bolt.geometry.dispose();
    this.boltPaint.dispose();
    for (const paint of this.bowPaint) paint.dispose();
    for (const shape of this.bowShapes) shape.dispose();
  }
}

/** One blob running into another, about 1 across. */
function puddleShape(): Shape {
  const shape = new Shape();
  shape.moveTo(-1, 0);
  shape.bezierCurveTo(-1, 0.6, -0.4, 0.72, 0.05, 0.5);
  shape.bezierCurveTo(0.35, 0.36, 0.95, 0.5, 1, 0.05);
  shape.bezierCurveTo(1.05, -0.4, 0.5, -0.5, 0.15, -0.44);
  shape.bezierCurveTo(-0.3, -0.36, -1, -0.55, -1, 0);
  return shape;
}

function boltShape(): Shape {
  const shape = new Shape();
  shape.moveTo(-0.05, 0);
  shape.lineTo(0.22, 0);
  shape.lineTo(0.08, -0.42);
  shape.lineTo(0.26, -0.42);
  shape.lineTo(-0.16, -1.15);
  shape.lineTo(-0.04, -0.6);
  shape.lineTo(-0.22, -0.6);
  shape.closePath();
  return shape;
}
