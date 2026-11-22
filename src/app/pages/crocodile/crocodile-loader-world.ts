import {
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  Object3D,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { easeOut, smooth, Spring } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Kiki } from './pond-kiki';
import { Dragonfly, makeLilyPad } from './pond-life';
import { ReedBed } from './pond-plants';

const DEG = Math.PI / 180;
/** One bob-and-snap takes this long; everything else repeats on the same beat, so it loops. */
export const SNAP_SECONDS = 2;
/** Where in the beat the jaws clap shut and the ripple starts. */
const SNAP_AT = 0.72;
/** The first snap lands this soon after the scene appears. */
const FIRST_SNAP = 0.25;
const POND_RADIUS = 2.3;
/** The camera looks down on the pond from this many degrees above the water. */
const PITCH = 34;
/** Lily pads float clear of the ripples, even as they rock. */
const PAD_Y = 0.06;
const RIPPLES = 3;
/** Roughly where the tip of her snout meets the water, for the splash. */
const SNOUT_X = 0.75;
const SNOUT_Z = 1.2;
/** Where the dragonfly hovers to tease her, just out past her open snout. */
const HOVER = new Vector3(0.95, 0.95, 1.55);
/** Where it zips off to as the jaws clap, and loops round from back to the hover. */
const ESCAPE = new Vector3(-0.9, 1.75, 0.2);
const LOOP_CENTRE = new Vector3(-0.2, 1.55, -0.4);
/** The loop is an ellipse, flattened front to back, through the escape point. */
const LOOP_FLAT = 0.7;
const LOOP_START = Math.atan2((ESCAPE.z - LOOP_CENTRE.z) / LOOP_FLAT, ESCAPE.x - LOOP_CENTRE.x);
const LOOP_RADIUS = Math.hypot(ESCAPE.x - LOOP_CENTRE.x, (ESCAPE.z - LOOP_CENTRE.z) / LOOP_FLAT);
/**
 * The shared loader centres its "Loading…" pill a little below the middle, with its top about
 * this many pixels under the centre line; the pond ends there, so the pill sits on clear ground.
 */
const PILL_CLEAR = 52;
/** The bank all round, and the tip of Kiki's open snout: what must stay in view. */
const FRAME_POINTS = [
  ...Array.from({ length: 16 }, (_, index) => {
    const angle = (index / 16) * Math.PI * 2;
    return new Vector3(Math.sin(angle), 0, Math.cos(angle)).multiplyScalar(POND_RADIUS + 0.22);
  }),
  new Vector3(0.5, 1.2, 0.7),
  // The top of the dragonfly's getaway, so it never flies out of the picture.
  new Vector3(-0.9, 2.2, 0.2),
];

/**
 * How far open Kiki's jaws are at `phase` seconds into a beat, 0 (shut) to 1 (wide): she opens
 * wide, waits, claps shut on the beat, chews twice and rests. Starts and ends shut, so the beat
 * repeats without a jump.
 */
export function snapJaw(phase: number): number {
  const p = ((phase % SNAP_SECONDS) + SNAP_SECONDS) % SNAP_SECONDS;
  if (p < 0.35) return smooth(p / 0.35);
  if (p < SNAP_AT - 0.08) return 1;
  if (p < SNAP_AT) return 1 - smooth((p - (SNAP_AT - 0.08)) / 0.08);
  if (p < SNAP_AT + 0.5) return Math.max(0, Math.sin(((p - SNAP_AT) / 0.25) * Math.PI)) * 0.22;
  return 0;
}

/** Seconds since the last snap at `phase` seconds into a beat. */
export function sinceSnap(phase: number): number {
  return (((phase - SNAP_AT) % SNAP_SECONDS) + SNAP_SECONDS) % SNAP_SECONDS;
}

/**
 * Where the dragonfly is at `phase` seconds into a beat, written into `out`: it flies in to hover
 * just past Kiki's snout while her jaws open, darts up and away a moment before they clap, and
 * loops lazily round over the pond back to her. It always gets away: she only plays.
 */
export function dragonflyAt(phase: number, out: Vector3): Vector3 {
  const p = ((phase % SNAP_SECONDS) + SNAP_SECONDS) % SNAP_SECONDS;
  const leave = SNAP_AT - 0.1;
  if (p < 0.35) {
    // The last part of the loop: in from the escape point to the hover.
    const k = smooth(p / 0.35);
    out.lerpVectors(ESCAPE, HOVER, k);
    out.y += Math.sin(k * Math.PI) * 0.35;
  } else if (p < leave) {
    out.copy(HOVER);
    out.y += Math.sin(p * 18) * 0.03;
  } else if (p < leave + 0.28) {
    // The getaway: fast at first, up and back over her head.
    const k = easeOut((p - leave) / 0.28);
    out.lerpVectors(HOVER, ESCAPE, k);
    out.y += Math.sin(k * Math.PI) * 0.4;
  } else {
    // A lazy loop round the back of the pond, ending where the getaway did.
    const k = (p - leave - 0.28) / (SNAP_SECONDS - leave - 0.28);
    const angle = LOOP_START - smooth(k) * Math.PI * 2;
    out.set(
      LOOP_CENTRE.x + Math.cos(angle) * LOOP_RADIUS,
      ESCAPE.y + Math.sin(k * Math.PI) * 0.25,
      LOOP_CENTRE.z + Math.sin(angle) * LOOP_RADIUS * LOOP_FLAT,
    );
  }
  return out;
}

/**
 * The loading view's little pond: Kiki bobbing in a round of water ringed with grass and reeds.
 * A dragonfly teases her: it hovers past her snout while she opens wide and watches it, then
 * zips off just as her jaws clap shut on the beat, splashing water and sending ripples past
 * the lily pads, and loops round to try again. She turns her head to follow it. Calm motion
 * holds her still with a smile and the dragonfly resting nearby.
 */
export class CrocodileLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kiki = new Kiki();
  private readonly ripples: Mesh<RingGeometry, MeshBasicMaterial>[] = [];
  private readonly pads: Group[] = [];
  private readonly probe = new Vector3();
  private readonly fly = new Dragonfly();
  private readonly flyAt = new Vector3();
  private readonly flyWas = new Vector3();
  private readonly reeds = new ReedBed();
  private readonly splash = new ParticleBurst({ capacity: 48, size: 0.13, gravity: -7, drag: 0.6 });
  /** Her head turns after the dragonfly, a little behind it. */
  private readonly turn = new Spring(0.55, { frequency: 1.6, damping: 0.6 });
  private snapped = -1;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 36 });
    this.sun.position.set(-3, 10, 7);
    this.fill.intensity = 1.35;

    const pond = new Group();
    const bank = new Mesh(
      new CircleGeometry(POND_RADIUS + 0.22, 64),
      new MeshStandardMaterial({ color: '#7cc47f', roughness: 0.8 }),
    );
    const water = new Mesh(
      new CircleGeometry(POND_RADIUS, 64),
      new MeshStandardMaterial({ color: '#8fd0ec', roughness: 0.35 }),
    );
    bank.rotation.x = water.rotation.x = -Math.PI / 2;
    bank.position.y = -0.02;
    // A soft dark patch under her, so she sits in the water rather than on it.
    const shade = new Mesh(
      new CircleGeometry(1, 24),
      new MeshBasicMaterial({
        color: '#2f7fa6',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(0, 0.01, 0.05);
    shade.scale.set(0.62, 0.95, 1);
    pond.add(bank, water, shade);

    // Two pads of each tone share one set of materials.
    const padTones = [makeLilyPad('#4ca25f'), makeLilyPad('#5fb86c')];
    const used = new Set<Group>();
    for (const [x, z, size, turn, tone] of PADS) {
      const source = padTones[tone]!;
      const pad = used.has(source) ? source.clone() : source;
      used.add(source);
      pad.position.set(x, PAD_Y, z);
      pad.scale.setScalar(size);
      pad.rotation.y = turn;
      this.pads.push(pad);
      pond.add(pad);
    }
    const flower = new Mesh(
      new SphereGeometry(0.11, 10, 8),
      new MeshStandardMaterial({ color: '#ff8fb6', roughness: 0.5 }),
    );
    flower.position.set(0.25, 0.08, -0.1);
    flower.scale.set(1, 0.6, 1);
    this.pads[0]!.add(flower);

    const ring = new RingGeometry(0.9, 1, 64);
    for (let i = 0; i < RIPPLES; i++) {
      const ripple = new Mesh(
        ring,
        new MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }),
      );
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.y = 0.01;
      this.ripples.push(ripple);
      pond.add(ripple);
    }
    // Reeds at the back of the bank, and the meadow round the pond running down the screen.
    for (const [x, z, size, seed] of REEDS) {
      const clump = this.reeds.clump(seed);
      clump.position.set(x, 0, z);
      clump.scale.setScalar(size);
      pond.add(clump);
    }
    pond.add(meadow());
    this.splash.material.color.set('#e8f8ff');
    this.fly.root.scale.setScalar(1.7);
    pond.add(this.fly.root, this.splash);

    // Facing the camera, turned a little so her long snout shows when she opens wide.
    this.kiki.body.rotation.y = 0.55;
    this.kiki.root.scale.setScalar(1.55);
    lighten(this.kiki.root);
    pond.add(this.kiki.root);
    this.scene.add(pond);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits in the space above the loader's "Loading…" pill, its bank resting just
    // above the pill.
    const { width, height } = this;
    const top = height * 0.06;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.92, y: floor - top };
    let distance = 4;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 60) {
      distance *= 1.03;
      box = this.aim(distance);
    }
    const shift = box.bottom - floor;
    this.camera.setViewOffset(width, height, 0, shift, width, height);
  }

  /** Puts the camera `distance` away and returns the pond's box on screen, in pixels. */
  private aim(distance: number) {
    const camera = this.camera;
    camera.position.set(0, Math.sin(PITCH * DEG) * distance, Math.cos(PITCH * DEG) * distance);
    camera.lookAt(0, 0.25, 0.35);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of FRAME_POINTS) {
      const { x, y } = this.probe.copy(point).project(camera);
      const px = ((x + 1) / 2) * this.width;
      const py = ((1 - y) / 2) * this.height;
      box.left = Math.min(box.left, px);
      box.right = Math.max(box.right, px);
      box.top = Math.min(box.top, py);
      box.bottom = Math.max(box.bottom, py);
    }
    return box;
  }

  protected update(dt: number, t: number) {
    const kiki = this.kiki;
    if (this.calm) {
      // A still, happy pose: jaws shut with her smile, the ripples at rest, a very slow breath.
      kiki.jaw = 0;
      kiki.root.position.y = 0;
      kiki.body.scale.set(1, 1 + Math.sin(t * 1.1) * 0.012, 1);
      kiki.body.rotation.x = 0;
      for (const [index, ripple] of this.ripples.entries()) {
        ripple.scale.setScalar(1 + index * 0.5);
        ripple.material.opacity = 0.28 - index * 0.08;
      }
      for (const pad of this.pads) {
        pad.position.y = PAD_Y;
        pad.rotation.z = 0;
      }
      kiki.body.rotation.y = 0.55;
      kiki.animate(t, dt, true, 0, 0.4);
      this.splash.stop();
      // The dragonfly rests on the near lily pad's rim, wings still.
      this.fly.root.position.set(-1.45, 0.18, 0.62);
      this.fly.root.rotation.set(0, 0.9, 0);
      this.reeds.update(t, 0);
      return;
    }

    const phase = t + SNAP_AT - FIRST_SNAP;
    const since = sinceSnap(phase);
    const beat = (phase / SNAP_SECONDS) * Math.PI * 2;
    kiki.jaw = snapJaw(phase);
    // She bobs on the beat and dips into the water as the jaws clap.
    const dip = since < 0.4 ? Math.sin((since / 0.4) * Math.PI) * 0.08 : 0;
    kiki.root.position.y = Math.sin(beat) * 0.06 - dip;
    kiki.body.rotation.x = -kiki.jaw * 0.1 + dip * 0.6;
    kiki.body.scale.set(1, 1, 1);

    // The dragonfly: it buzzes along its path, nose first.
    this.flyWas.copy(this.flyAt);
    dragonflyAt(phase, this.flyAt);
    this.fly.update(t, false);
    this.fly.root.position.copy(this.flyAt);
    const dx = this.flyAt.x - this.flyWas.x;
    const dz = this.flyAt.z - this.flyWas.z;
    if (dx * dx + dz * dz > 1e-6) {
      const heading = Math.atan2(dx, dz);
      let delta = heading - this.fly.root.rotation.y;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      this.fly.root.rotation.y += delta * Math.min(1, dt * 12);
    }
    // Kiki follows it with her eyes and turns her head after it, a little behind.
    const look = Math.max(-1, Math.min(1, (this.flyAt.x - 0.3) * 0.9));
    kiki.body.rotation.y = this.turn.step(
      dt,
      0.55 + Math.max(-0.35, Math.min(0.3, this.flyAt.x * 0.22)),
    );
    kiki.animate(t, dt, false, 0.15, look);

    // The clap: water splashes up round her snout.
    const beatIndex = Math.floor((phase - SNAP_AT) / SNAP_SECONDS);
    if (since < 0.1 && beatIndex !== this.snapped) {
      this.snapped = beatIndex;
      this.probe.set(SNOUT_X, 0.12, SNOUT_Z);
      this.splash.burst(this.probe, '#ffffff', 16, { speed: 2.4, spread: 0.32, life: 0.6 });
      this.splash.burst(this.probe, '#bfe8ff', 10, { speed: 1.6, spread: 0.45, life: 0.5 });
    }
    this.splash.update(dt);
    this.reeds.update(t, 1);

    // A ripple leaves her after each snap; the older ones spread past the lily pads and fade.
    for (const [index, ripple] of this.ripples.entries()) {
      const age = (since + index * SNAP_SECONDS) / (SNAP_SECONDS * RIPPLES);
      ripple.scale.setScalar(0.7 + easeOut(age) * (POND_RADIUS - 0.75));
      ripple.material.opacity = 0.5 * (1 - age) * smooth(age * 12);
    }
    // The pads rock gently as the ripples pass under them.
    for (const [index, pad] of this.pads.entries()) {
      const wave = Math.sin(beat - index * 1.3);
      pad.position.y = PAD_Y + wave * 0.02;
      pad.rotation.z = wave * 0.04;
    }
  }
}

/** Lily pads round Kiki: x, z, size, turn, tone. */
const PADS: readonly [number, number, number, number, number][] = [
  [-1.5, 0.55, 0.42, 0.4, 0],
  [1.45, -0.75, 0.48, 2.3, 1],
  [0.2, -1.75, 0.3, 4.1, 1],
  [-0.65, 1.65, 0.3, 5.2, 0],
];

/** Reed clumps round the back of the bank: x, z, size, seed. */
const REEDS: readonly [number, number, number, number][] = [
  [-1.9, -1.45, 0.75, 1],
  [-2.35, -0.6, 0.6, 2],
  [1.95, -1.4, 0.7, 3],
  [2.4, 0.2, 0.55, 4],
];

/**
 * The meadow round the pond, fading into the loader's colour at its rim, so the grass runs on
 * down the screen under the loader's pill.
 */
function meadow(): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(0.65, '#ddd');
    fade.addColorStop(1, '#000');
    context.fillStyle = fade;
    context.fillRect(0, 0, 64, 64);
  }
  const alpha = new CanvasTexture(canvas);
  alpha.colorSpace = NoColorSpace;
  const grass = new Mesh(
    new CircleGeometry(1, 48),
    new MeshStandardMaterial({
      color: '#8fd08a',
      roughness: 0.9,
      alphaMap: alpha,
      transparent: true,
      depthWrite: false,
    }),
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, -0.04, 2.5);
  grass.scale.set(9, 8, 1);
  return grass;
}

/**
 * Swaps Kiki's smooth spheres for lighter ones. The loader only shows her for a moment, so she
 * can draw with about half the triangles and still look round.
 */
function lighten(root: Object3D) {
  const light = new SphereGeometry(1, 14, 10);
  const heavy = new Set<SphereGeometry>();
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const geometry = object.geometry;
    if (geometry instanceof SphereGeometry && geometry.parameters.widthSegments > 14) {
      heavy.add(geometry);
      object.geometry = light;
    }
  });
  for (const geometry of heavy) geometry.dispose();
}
