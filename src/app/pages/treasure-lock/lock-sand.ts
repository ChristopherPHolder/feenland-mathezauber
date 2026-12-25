import {
  CanvasTexture,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  RingGeometry,
  SRGBColorSpace,
  Color,
  ConeGeometry,
  SphereGeometry,
  BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';

const SAND = '#f0cd7e';
/** Where the two trickles land, beside the chest and a little behind it. */
const TRICKLES = [
  [-1.25, -0.55],
  [1.2, -0.75],
] as const;
/** From this share of the time gone the cave trembles. */
export const TREMBLE = 0.72;
/** Seconds the big slide takes to come down. */
const SLIDE = 0.55;

/**
 * The time as sand in the cave: two trickles from the ceiling pile up round the chest, faster
 * near the end, and when the time is up the whole load comes down over the chest's foot in a
 * cloud of dust. An open chest blows it all away. The numbers stay clear of it.
 */
export class CaveSand extends Group {
  private readonly dune: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly trickles: Mesh<CylinderGeometry, MeshBasicMaterial>[] = [];
  private readonly flow = flowTexture();
  private readonly dust = new ParticleSystem({ capacity: 160, blending: 'normal' });
  private readonly tint = new Color(SAND);
  private level = 0;
  private due = 0;
  private down = false;
  private downAt = -10;

  constructor(private readonly z: number) {
    super();
    this.dune = new Mesh(
      duneGeometry(),
      new MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#3a2508' }),
    );
    this.dune.position.set(0, 0.02, z);
    this.dune.receiveShadow = true;
    this.dune.castShadow = true;
    const shape = new CylinderGeometry(0.07, 0.1, 9, 10, 1, true).translate(0, 4.5, 0);
    for (const [x, back] of TRICKLES) {
      const trickle = new Mesh(
        shape,
        new MeshBasicMaterial({ map: this.flow, transparent: true, depthWrite: false }),
      );
      trickle.position.set(x, 0, z + back);
      // The printed numbers are drawn over it.
      trickle.renderOrder = -1;
      this.trickles.push(trickle);
      this.add(trickle);
    }
    this.add(this.dune, this.dust);
    this.visible = false;
  }

  /** Straight to the state of a new chest. */
  reset() {
    this.level = 0;
    this.down = false;
    this.dust.stop();
  }

  /** `gone` is the share of the time gone, or null without an hourglass or once the chest opens. */
  update(dt: number, t: number, gone: number | null, calm: boolean) {
    const over = gone === 1;
    if (over !== this.down) {
      this.down = over;
      this.downAt = t;
      if (!calm && over) this.crash();
    }
    const goal = gone ?? 0;
    const blown = goal < this.level - 0.05;
    if (blown && !calm && this.level > 0.12 && gone === null) this.blow(this.level);
    this.level = calm ? goal : gone === null ? 0 : approach(this.level, goal, 4, dt);
    const slide = !over ? 0 : calm ? 1 : easeOutBack(clamp01((t - this.downAt) / SLIDE));
    this.visible = this.level > 0.01 || this.dust.live > 0;
    if (!this.visible) return;
    const { level, dune } = this;
    const wide = 0.95 + 0.95 * level + 0.24 * slide;
    dune.scale.set(wide, 0.1 + 0.55 * level + 0.5 * slide, wide * 0.94);
    dune.visible = level > 0.01;
    this.flow.offset.y += dt * (calm ? 0 : 1.6 + level);
    const rush = goal > TREMBLE ? 1 + ((goal - TREMBLE) / (1 - TREMBLE)) * 1.6 : 1;
    // The last of it comes down all at once.
    const gush = over ? 1 - smooth((t - this.downAt - 0.25) / 0.7) : 0;
    this.trickles.forEach((trickle, n) => {
      const on = gone !== null && (over ? !calm && gush > 0.01 : true);
      trickle.visible = on;
      // Thin enough to read the numbers behind them.
      const thick = over ? 6 * gush : (0.5 + 0.35 * level) * Math.min(rush, 1.5);
      const sway = calm ? 1 : 1 + Math.sin(t * 9 + n * 2) * 0.12;
      trickle.scale.set(thick * sway, 1, thick * sway);
    });
    if (!calm && gone !== null && !over) this.sprinkle(dt, level, rush);
    this.dust.update(dt);
  }

  /** Grains bounce where the trickles land; near the end dust shakes loose from the ceiling. */
  private sprinkle(dt: number, level: number, rush: number) {
    this.due += dt * (7 + 14 * (rush - 1));
    while (this.due >= 1) {
      this.due -= 1;
      const [x, back] = TRICKLES[Math.random() < 0.5 ? 0 : 1];
      const spec = this.grain();
      spec.size = 0.09;
      spec.life = 0.5;
      spec.fall = 6;
      const turn = Math.random() * Math.PI * 2;
      this.dust.emit(
        x,
        0.15 + 0.3 * level,
        this.z + back,
        Math.cos(turn) * 0.9,
        1.4,
        Math.sin(turn) * 0.9,
      );
      if (rush > 1.2 && Math.random() < 0.35) {
        const cloud = this.cloud();
        cloud.size = 0.5;
        cloud.life = 1.1;
        cloud.alpha = 0.35;
        cloud.fall = 3;
        this.dust.emit((Math.random() - 0.5) * 7, 3.2, -3 - Math.random() * 1.5);
      }
    }
  }

  private crash() {
    for (let n = 0; n < 42; n++) {
      const turn = (n / 42) * Math.PI * 2;
      const v = 2.2 + Math.random() * 1.8;
      const cloud = this.cloud();
      cloud.size = 0.8 + Math.random() * 0.5;
      cloud.life = 1.1 + Math.random() * 0.5;
      cloud.alpha = 0.6;
      cloud.delay = 0.12;
      this.dust.emit(
        Math.cos(turn) * 0.9,
        0.25,
        this.z + Math.sin(turn) * 0.8,
        Math.cos(turn) * v,
        0.5 + Math.random() * 0.8,
        Math.sin(turn) * v,
      );
    }
  }

  private blow(level: number) {
    for (let n = 0; n < 60; n++) {
      const turn = Math.random() * Math.PI * 2;
      const v = 2.5 + Math.random() * 3.5 * level;
      const grain = this.grain();
      grain.size = 0.12;
      grain.life = 0.9;
      grain.fall = 5;
      const out = 0.8 + Math.random() * 0.8;
      this.dust.emit(
        Math.cos(turn) * out,
        0.2,
        this.z + Math.sin(turn) * out,
        Math.cos(turn) * v,
        1.5 + Math.random() * 3,
        Math.sin(turn) * v,
      );
    }
  }

  private grain() {
    const spec = this.dust.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.color.copy(this.tint);
    return spec;
  }
  private cloud() {
    const spec = this.dust.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.color.copy(this.tint);
    spec.grow = 1.2;
    spec.drag = 2.4;
    spec.hold = 0.15;
    spec.fadeIn = 0.08;
    return spec;
  }
}

/**
 * A ring-shaped dune of radius one and height one with soft ripples, highest beside and behind the
 * chest and low in front, where the padlock hangs.
 */
function duneGeometry(): BufferGeometry {
  const dune = new RingGeometry(0.02, 1, 72, 18).rotateX(-Math.PI / 2);
  const at = dune.getAttribute('position');
  const colors: number[] = [];
  const low = new Color('#c99a4d');
  const high = new Color('#ffe3a0');
  const mix = new Color();
  for (let n = 0; n < at.count; n++) {
    const x = at.getX(n);
    const z = at.getZ(n);
    const out = Math.hypot(x, z);
    const front = smooth((z / Math.max(0.01, out) - 0.35) / 0.5);
    const ripple =
      Math.sin(x * 11 + Math.sin(z * 7) * 1.4) * 0.05 + Math.sin(z * 17 + x * 4) * 0.03;
    const slope = smooth((1 - out) / 0.75);
    const y = slope * (1 - 0.85 * front) * (0.95 + ripple * 2);
    // An uneven edge, as sand runs out.
    const edge = 1 + Math.sin(Math.atan2(z, x) * 5) * 0.05 + Math.sin(Math.atan2(z, x) * 9) * 0.03;
    at.setXYZ(n, x * edge, y, z * edge);
    mix.lerpColors(low, high, clamp01(0.45 + slope * 0.4 + ripple * 4));
    colors.push(mix.r, mix.g, mix.b);
  }
  dune.setAttribute('color', new Float32BufferAttribute(colors, 3));
  dune.computeVertexNormals();
  return dune;
}

/** Grains in streaks, to run down a trickle. */
function flowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = 'rgba(240,205,126,0.72)';
    c.fillRect(0, 0, 32, 128);
    for (let n = 0; n < 90; n++) {
      c.fillStyle = n % 2 ? 'rgba(255,236,176,0.95)' : 'rgba(196,146,66,0.8)';
      c.fillRect((n * 13) % 32, (n * 47) % 128, 2, 5 + (n % 4) * 3);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(2, 5);
  return texture;
}

interface Bat {
  readonly root: Group;
  readonly wings: readonly Mesh[];
}
const BATS = 5;

/**
 * The bats of the cave: the falling sand wakes them, they burst out from behind the rocks and then
 * flutter round the torches, away from the numbers, until the chest is open.
 */
export class CaveBats extends Group {
  private readonly bats: Bat[] = [];
  private awake = false;
  private since = -10;

  constructor(
    private readonly home: { readonly x: number; readonly y: number; readonly z: number },
  ) {
    super();
    const fur = new MeshStandardMaterial({ color: '#5b4a8c', roughness: 0.9 });
    const eye = new MeshBasicMaterial({ color: '#ffe97a' });
    const body = mergeGeometries(
      [
        new SphereGeometry(0.16, 12, 9).scale(1, 1.1, 1),
        new ConeGeometry(0.06, 0.17, 6).translate(-0.09, 0.2, 0),
        new ConeGeometry(0.06, 0.17, 6).translate(0.09, 0.2, 0),
      ].map((part) => part.toNonIndexed()),
    );
    const eyes = mergeGeometries([
      new SphereGeometry(0.04, 8, 6).translate(-0.06, 0.05, 0.14),
      new SphereGeometry(0.04, 8, 6).translate(0.06, 0.05, 0.14),
    ]);
    const wing = wingGeometry();
    const skin = new MeshStandardMaterial({ color: '#7a66b8', roughness: 0.9, side: 2 });
    for (let n = 0; n < BATS; n++) {
      const root = new Group();
      const wings = [-1, 1].map((side) => {
        const mesh = new Mesh(wing, skin);
        mesh.scale.x = side;
        mesh.position.x = side * 0.1;
        return mesh;
      });
      root.add(new Mesh(body, fur), new Mesh(eyes, eye), ...wings);
      root.visible = false;
      this.bats.push({ root, wings });
      this.add(root);
    }
  }

  update(t: number, awake: boolean, calm: boolean) {
    if (awake !== this.awake) {
      this.awake = awake;
      this.since = t;
    }
    const age = t - this.since;
    this.visible = awake || age < 1.2;
    if (!this.visible) return;
    this.bats.forEach(({ root, wings }, n) => {
      const side = n % 2 ? 1 : -1;
      const turn = t * (1.5 + n * 0.13) * side + n * 1.7;
      const ring = 0.38 + (n % 3) * 0.16;
      const { x, y, z } = this.home;
      if (calm) {
        root.visible = awake && n < 2;
        root.position.set(side * (x - 0.75), y + 0.15, z);
        root.scale.setScalar(1.1);
        return;
      }
      // Out of the dark, once across the cave, then round the torches.
      const come = clamp01((age - 0.15 - n * 0.1) / 1.3);
      const out = awake ? smooth(come) : 1 + age * 1.6;
      const swoop = awake ? Math.sin(come * Math.PI) : 0;
      root.visible = awake ? come > 0 : true;
      root.position.set(
        side * (x * (awake ? out * 2 - 1 : 1) + (awake ? 0 : (out - 1) * 4)) +
          Math.cos(turn) * ring,
        y + Math.sin(turn * 1.3) * 0.28 + swoop * 0.8 + (awake ? 0 : (out - 1) * 3),
        z + Math.sin(turn) * 0.3 + swoop * 1.2,
      );
      root.scale.setScalar((1.15 + 0.5 * swoop) * (awake ? smooth(come * 5) : 1 - age / 1.2));
      root.rotation.z = Math.cos(turn) * 0.2 * side;
      const beat = Math.sin(t * 21 + n * 1.3) * 0.85;
      wings[0]!.rotation.z = -beat;
      wings[1]!.rotation.z = beat;
    });
  }
}

/** One wing with three points, spread to the right. */
function wingGeometry(): BufferGeometry {
  const wing = new BufferGeometry();
  const points = [
    [0, 0.1],
    [0.3, 0.26],
    [0.58, 0.1],
    [0.42, 0.02],
    [0.34, -0.14],
    [0.2, -0.02],
    [0.1, -0.14],
    [0, -0.06],
  ];
  const positions: number[] = [];
  for (let n = 1; n < points.length - 1; n++)
    for (const [x, y] of [points[0]!, points[n]!, points[n + 1]!]) positions.push(x!, y!, 0);
  wing.setAttribute('position', new Float32BufferAttribute(positions, 3));
  wing.computeVertexNormals();
  return wing;
}
