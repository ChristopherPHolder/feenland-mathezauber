import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
} from 'three';
import { approach, clamp01, easeOut } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';

const EMBER = new Color('#5a2a20');
const HOT = new Color('#ffae42');
const SMOKE = new Color('#6f6a80');
const SPARK = new Color('#ffb52e');
const GLOW = new Color('#ff8a2e');

/** What the kiln shows: the child's time as a fire. */
export interface Fire {
  /** 1 a full fire, 0 none. */
  readonly heat: number;
  readonly out: boolean;
  readonly calm: boolean;
}

/**
 * The brick kiln: flames in its mouth that burn down with the time, a gush of smoke when they go
 * out, and a great roar when a window is fired.
 */
export class Kiln {
  readonly root = new Group();
  private readonly mouth = new MeshBasicMaterial({ color: '#ffae42' });
  private readonly flames: Mesh[] = [];
  private heat = 0.8;
  private roar = 0;
  private outAt = -100;
  private isOut = false;
  private drip = 0;

  constructor() {
    const brick = new MeshStandardMaterial({ color: '#b5523b', roughness: 0.9 });
    const dark = new MeshStandardMaterial({ color: '#7a3424', roughness: 0.9 });
    const add = (mesh: Mesh, x: number, y: number, z: number) => {
      mesh.position.set(x, y, z);
      this.root.add(mesh);
      return mesh;
    };
    add(new Mesh(new CylinderGeometry(0.85, 0.95, 1.3, 20), brick), 0, 0.65, 0);
    // The hearth it stands on, down to the floor.
    add(new Mesh(new CylinderGeometry(1.05, 1.1, 1, 20), dark), 0, -0.5, 0);
    add(
      new Mesh(new SphereGeometry(0.85, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), brick),
      0,
      1.3,
      0,
    );
    add(new Mesh(new CylinderGeometry(0.14, 0.16, 0.9, 10), brick), 0.25, 2.3, -0.2);
    add(new Mesh(new CircleGeometry(0.56, 20, 0, Math.PI), dark), 0, 0.55, 0.94);
    add(new Mesh(new PlaneGeometry(1.12, 0.55), dark), 0, 0.28, 0.94);
    add(new Mesh(new CircleGeometry(0.44, 20, 0, Math.PI), this.mouth), 0, 0.55, 0.96);
    add(new Mesh(new PlaneGeometry(0.88, 0.55), this.mouth), 0, 0.28, 0.96);
    const drop = new SphereGeometry(1, 12, 10);
    drop.translate(0, 0.8, 0);
    const [red, orange, yellow] = ['#ff5a1f', '#ff9b2e', '#fff0a0'].map(
      (color) => new MeshBasicMaterial({ color }),
    );
    for (const [x, wide, high, paint] of [
      [-0.24, 0.15, 0.34, red],
      [0.24, 0.15, 0.3, red],
      [0, 0.22, 0.46, orange],
      [0, 0.12, 0.24, yellow],
    ] as const) {
      const flame = add(new Mesh(drop, paint), x, 0.02, 0.98 + (paint === yellow ? 0.14 : 0));
      flame.scale.set(wide, high, 0.1);
      flame.userData = { wide, high };
      this.flames.push(flame);
    }
  }

  /** A window is fired: the flames shoot up. */
  fire() {
    this.roar = 1;
  }

  update({ heat, out, calm }: Fire, fx: ParticleSystem, dt: number, t: number) {
    if (out && !this.isOut) this.outAt = t;
    this.isOut = out;
    this.heat = calm ? heat : approach(this.heat, heat, heat > this.heat ? 7 : 4, dt);
    this.roar = calm ? 0 : Math.max(0, this.roar - dt / 1.1);
    const roar = easeOut(this.roar);
    const burning = this.heat;
    const wild = calm ? 0 : 0.1 + clamp01((0.3 - burning) / 0.3) * 0.25;
    this.mouth.color.copy(EMBER).lerp(HOT, clamp01(burning * 0.75));
    this.flames.forEach((flame, n) => {
      const { wide, high } = flame.userData as { wide: number; high: number };
      flame.visible = burning > 0.02;
      const lick = 1 + (Math.sin(t * (9 + n * 2.3) + n) + Math.sin(t * 23 + n * 2)) * wild;
      const tall = (0.18 + 0.82 * burning) * lick * (1 + roar * 2.6);
      flame.scale.set(
        wide * (0.5 + 0.5 * burning) * (1 + roar * 0.7),
        high * tall,
        0.1 + roar * 0.2,
      );
    });

    const { x, y, z } = this.root.position;
    const size = this.root.scale.x;
    const at = { x, y: y + 0.45 * size, z: z + 1.1 * size };
    fx.pin(0, at.x, at.y, at.z, 3.4 * size * (1 + roar), GLOW, burning * 0.5 + roar * 0.4);
    if (calm) return;
    // The fire is out: smoke gushes from the mouth and the chimney, then only a thread of it.
    const since = t - this.outAt;
    this.drip += dt * (out ? (since < 1.6 ? 34 : 5) : burning < 0.3 ? 5 : 0) + dt * roar * 60;
    while (this.drip >= 1) {
      this.drip--;
      const spark = !out;
      const chimney = !spark && Math.random() < 0.5;
      const spec = fx.spec.reset();
      spec.shape = spark ? ParticleShape.Glow : ParticleShape.Smoke;
      spec.life = spark ? 0.8 : 1.7;
      spec.size = (spark ? 0.16 : 0.5) * size;
      spec.grow = spark ? 0.4 : 2.6;
      spec.alpha = spark ? 1 : 0.75;
      spec.cover = spark ? 0 : 1;
      spec.curl = 0.5;
      spec.curlRate = 4;
      spec.color.copy(spark ? SPARK : SMOKE);
      const rush = since < 1.6 ? 1 : 0.3;
      fx.emit(
        x + (chimney ? 0.25 * size : (Math.random() - 0.5) * 0.6 * size),
        y + (chimney ? 2.75 : 0.5) * size,
        z + (chimney ? -0.2 : 1.05) * size,
        (Math.random() - 0.5) * 0.7 * rush,
        (spark ? 1.8 : 1.1) * (0.5 + Math.random() * 0.6),
        chimney ? 0 : 0.35 * rush * Math.random(),
      );
    }
  }
}
