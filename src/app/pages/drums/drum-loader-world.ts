import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NoColorSpace,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { approach, impactSquash, Spring, squashStretch } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { glowTexture } from './drum-forest';
import { CAP_COLORS } from './drum-frame';
import { buildPom, MushroomKit, MushroomView, Pom, SKIN_Y, SkinRipple } from './drum-models';

const DEG = Math.PI / 180;
/** One bounce, in seconds: Pom stands for the first part of it and hops for the rest. */
export const BOUNCE_SECONDS = 0.62;
/** The share of a bounce Pom spends standing on the drum before the next hop. */
const STAND = 0.35;
/** Pom bounces 1 → 2 → 3 → 2 → 1 …, so he never has to jump back across the row. */
const ORDER = [0, 1, 2, 1] as const;
const GAP = 2.6;
const HEIGHTS = [1.0, 1.35, 1.0];
const NUMBERS = ['10', '20', '30'];
/** How long the drum ring takes to spread after a landing, in seconds. */
const RING_SECONDS = 0.45;
/** How long Pom crouches before he springs off, in seconds. */
const CROUCH = 0.12;
const HOP_HEIGHT = 1.1;
const PITCH = 16;
/** See potion-loader-world: the shared "Loading…" pill's top sits about this far below centre. */
const PILL_CLEAR = 52;
const FIREFLIES = 26;
const NOTE_COLORS = ['#ffe27a', '#ff9ad0', '#8ff5e4', '#c9b2ff'];
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-GAP - 1.25, 0, 0),
  new Vector3(GAP + 1.25, 0, 0),
  new Vector3(-GAP - 1.25, 1.6, 0),
  new Vector3(GAP + 1.25, 1.6, 0),
  new Vector3(0, 3.6, 0),
  new Vector3(0, 0, 1.3),
];

/**
 * Where a bounce stands at time `t`: the mushroom Pom stands on or jumps from, the one he jumps
 * to, how far through the hop he is (null while standing), and how far the drum ring under
 * him has spread since he landed (null once it has faded).
 */
export function bouncePhase(t: number) {
  const bounce = Math.floor(t / BOUNCE_SECONDS);
  const into = t / BOUNCE_SECONDS - bounce;
  const from = ORDER[((bounce % ORDER.length) + ORDER.length) % ORDER.length];
  const to = ORDER[(((bounce + 1) % ORDER.length) + ORDER.length) % ORDER.length];
  const hop = into >= STAND ? (into - STAND) / (1 - STAND) : null;
  const age = into * BOUNCE_SECONDS;
  const ring = age < RING_SECONDS ? age / RING_SECONDS : null;
  return { bounce, from, to, hop, ring };
}

/**
 * How far Pom crouches (0 standing tall, 1 deepest) `age` seconds after he lands: the landing
 * squash dies away, then he gathers himself just before the next hop.
 */
export function pomCrouch(age: number): number {
  const landing = Math.exp(-age * 12);
  const takeOff = STAND * BOUNCE_SECONDS;
  const gather = age > takeOff - CROUCH ? (age - (takeOff - CROUCH)) / CROUCH : 0;
  return Math.min(1, Math.max(landing, gather * 0.55));
}

/**
 * The mushroom drums' loading scene: Pom bounces in rhythm across three drum-mushrooms marked
 * 10, 20 and 30 in the night forest. He gathers himself before each hop, stretches in the air
 * and lands with a squash; the drum gives under him, its skin ripples, its cap flashes, and a
 * puff of glowing notes rises from it. Fireflies drift round the clearing. Under calm motion he
 * stands posed on the middle drum and the fireflies hold still.
 */
export class DrumLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new MushroomKit();
  private readonly mushrooms: MushroomView[] = [];
  private readonly wobble: Spring[] = [];
  private readonly glow: number[] = [];
  private readonly pom: Pom;
  private readonly ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly skinRipple = new SkinRipple();
  private readonly notes = new ParticleBurst({
    capacity: 48,
    size: 0.32,
    glow: true,
    gravity: 1.4,
  });
  private readonly fireflies: Points<BufferGeometry, PointsMaterial>;
  private readonly fireflyHome: Float32Array;
  private readonly fireflyLight: Float32Array;
  private readonly glowMap = glowTexture(128);
  private readonly probe = new Vector3();
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private yaw = 0.5;
  private landed = -1;
  private landedAt = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 34 });
    this.fill.color.set('#8c80d8');
    this.fill.intensity = 1.6;
    this.sun.color.set('#e2e6ff');
    this.sun.position.set(-3, 9, 7);

    this.scene.add(clearing(this.glowMap));
    HEIGHTS.forEach((height, index) => {
      const view = this.kit.build(CAP_COLORS[index], height, false);
      view.group.position.set((index - 1) * GAP, 0, 0);
      view.label.update(NUMBERS[index]);
      this.mushrooms.push(view);
      this.wobble.push(new Spring(0, { frequency: 2.6, damping: 0.25 }));
      this.glow.push(view.cap.emissiveIntensity);
      this.scene.add(view.group);
    });
    this.pom = buildPom();
    this.pom.group.scale.setScalar(1.1);
    this.scene.add(this.pom.group);
    this.ring = new Mesh(
      new RingGeometry(0.78, 0.92, 40),
      new MeshBasicMaterial({
        color: '#ffe27a',
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.ring.rotation.x = -Math.PI / 2 + 0.2;
    this.ring.visible = false;
    this.scene.add(this.ring, this.notes);

    // Fireflies scattered round the clearing, in front of and behind the drums.
    const position = new Float32Array(FIREFLIES * 3);
    const color = new Float32Array(FIREFLIES * 4);
    this.fireflyHome = new Float32Array(FIREFLIES * 3);
    this.fireflyLight = new Float32Array(FIREFLIES);
    for (let index = 0; index < FIREFLIES; index++) {
      const across = ((index * 0.618) % 1) * 2 - 1;
      const home = this.fireflyHome;
      home[index * 3] = across * (GAP + 2.4);
      home[index * 3 + 1] = 0.4 + ((index * 0.37) % 1) * 3.2;
      home[index * 3 + 2] = -2.2 + ((index * 0.71) % 1) * 6.5;
      position.set(home.subarray(index * 3, index * 3 + 3), index * 3);
      color.set(index % 3 ? [1, 0.93, 0.6, 0.8] : [0.7, 1, 0.9, 0.8], index * 4);
      this.fireflyLight[index] = (index * 0.29) % 1;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('color', new BufferAttribute(color, 4).setUsage(DynamicDrawUsage));
    this.fireflies = new Points(
      geometry,
      new PointsMaterial({
        size: 0.5,
        map: glowTexture(),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.fireflies.frustumCulled = false;
    this.scene.add(this.fireflies);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits in the space above the loader's "Loading…" pill, the stems' feet just above it.
    const { width, height } = this;
    const top = height * 0.06;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.9, y: floor - top };
    let distance = 6;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 80) {
      distance *= 1.03;
      box = this.aim(distance);
    }
    const centre = (box.left + box.right) / 2 - width / 2;
    this.camera.setViewOffset(width, height, centre, box.bottom - floor, width, height);
  }

  /** Puts the camera `distance` away and returns the scene's box on screen, in pixels. */
  private aim(distance: number) {
    const camera = this.camera;
    camera.position.set(
      0,
      1.5 + Math.sin(PITCH * DEG) * distance,
      Math.cos(PITCH * DEG) * distance,
    );
    camera.lookAt(0, 1.5, 0);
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

  /** The middle of drum `index`'s skin. */
  private top(index: number, target: Vector3) {
    const view = this.mushrooms[index];
    return target.set(view.group.position.x, view.top, SKIN_Y * Math.sin(0.2));
  }

  protected update(dt: number, t: number) {
    if (this.calm) {
      this.still();
      return;
    }
    const { bounce, from, to, hop, ring } = bouncePhase(t);
    if (bounce !== this.landed) this.land(bounce, from);
    const age = t - this.landedAt;
    this.top(from, this.a);
    this.top(to, this.b);

    // Gather, spring off, stretch through the arc and squash on the landing.
    let lift = 0;
    let stretch = 0;
    let crouch = 0;
    if (hop !== null) {
      this.pom.group.position.lerpVectors(this.a, this.b, hop);
      lift = 4 * HOP_HEIGHT * hop * (1 - hop);
      stretch = Math.sin(Math.min(1, hop * 1.6) * Math.PI) * 0.14;
    } else {
      this.pom.group.position.copy(this.a);
      // He rides the drum's give.
      this.pom.group.position.y *= this.mushrooms[from]!.group.scale.y;
      crouch = pomCrouch(age);
    }
    this.pom.group.position.y += lift;
    const sy = 1 - crouch * 0.26 + stretch;
    const sxz = 1 + crouch * 0.13 - stretch * 0.4;
    this.pom.body.scale.set(sxz, sy, sxz);
    // Leans into the take-off and tips back as he comes down.
    this.pom.body.rotation.x = hop === null ? crouch * 0.12 : (0.5 - hop) * 0.35;
    // Turns in profile toward where he is heading, smoothly, so his snout leads the way.
    const side = to > from ? 1 : -1;
    this.yaw = approach(this.yaw, side * (Math.PI / 2 + 0.45), 9, dt);
    this.pom.group.rotation.y = this.yaw;
    this.pom.ripple(age < 0.6 ? 1 - age / 0.6 : 0, t);

    this.mushrooms.forEach((view, index) => {
      const squash = index === from ? impactSquash(age, 0, 0.16, 0.55) : 1;
      squashStretch(squash, view.group.scale);
      view.head.rotation.z = this.wobble[index]!.step(dt, 0);
      const flash = index === from && age < 0.5 ? (1 - age / 0.5) * 1.6 : 0;
      view.cap.emissiveIntensity = this.glow[index]! + flash;
    });
    this.skinRipple.update(age, 0.9);
    this.ring.visible = ring !== null;
    if (ring !== null) {
      this.ring.position.set(this.a.x, this.a.y + 0.06, this.a.z);
      this.ring.scale.setScalar(1 + ring * 1.6);
      this.ring.material.opacity = 0.9 * (1 - ring) * (1 - ring);
    }
    this.notes.update(dt);
    this.drift(t);
  }

  /** Pom touches down on drum `index`: the skin rings, the cap wobbles and notes rise. */
  private land(bounce: number, index: number) {
    this.landed = bounce;
    this.landedAt = bounce * BOUNCE_SECONDS;
    const view = this.mushrooms[index]!;
    this.skinRipple.attach(view.skin, this.kit.skinRest);
    this.wobble[index]!.kick((bounce % 2 ? 1 : -1) * 0.9);
    this.top(index, this.probe);
    this.probe.y += 0.25;
    const color = NOTE_COLORS[bounce % NOTE_COLORS.length]!;
    this.notes.burst(this.probe, color, 9, { speed: 1.9, spread: 0.3, life: 0.9 });
  }

  /** The fireflies wander round their homes and glow up and down. */
  private drift(t: number) {
    const geometry = this.fireflies.geometry;
    const position = geometry.getAttribute('position') as BufferAttribute;
    const color = geometry.getAttribute('color') as BufferAttribute;
    const home = this.fireflyHome;
    for (let index = 0; index < FIREFLIES; index++) {
      const seed = this.fireflyLight[index]! * 10;
      position.setXYZ(
        index,
        home[index * 3]! + Math.sin(t * 0.5 + seed) * 0.35,
        home[index * 3 + 1]! + Math.sin(t * 0.8 + seed * 1.7) * 0.25,
        home[index * 3 + 2]! + Math.cos(t * 0.4 + seed) * 0.3,
      );
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + seed * 2);
      color.setW(index, 0.25 + pulse * pulse * 0.75);
    }
    position.needsUpdate = true;
    color.needsUpdate = true;
  }

  /** A still, posed frame: Pom on the middle drum looking out, everything at rest. */
  private still() {
    this.top(1, this.a);
    this.pom.group.position.copy(this.a);
    this.pom.group.rotation.y = 0.5;
    this.pom.body.scale.set(1, 1, 1);
    this.pom.body.rotation.x = 0;
    this.pom.ripple(0, 0);
    this.ring.visible = false;
    this.notes.stop();
    this.skinRipple.detach();
    this.mushrooms.forEach((view, index) => {
      view.group.scale.set(1, 1, 1);
      view.head.rotation.z = 0;
      view.cap.emissiveIntensity = this.glow[index]!;
    });
    this.drift(0);
  }

  override dispose() {
    this.glowMap.dispose();
    this.skinRipple.dispose();
    for (const view of this.mushrooms) this.kit.release(view);
    this.kit.dispose();
    super.dispose();
  }
}

/** Toadstools round the clearing: x, z, size, colour index. */
const TOADSTOOLS: readonly [number, number, number, number][] = [
  [-3.4, 2.6, 1.2, 0],
  [-2.2, 3.9, 0.8, 1],
  [3.6, 2.2, 1.1, 2],
  [2.4, 4.3, 0.9, 0],
  [-4.4, 0.6, 1, 2],
  [4.6, 0.9, 0.9, 1],
  [-0.9, 4.8, 0.7, 2],
  [1.1, 3.2, 0.6, 1],
  [-1.6, -1.6, 0.9, 1],
  [1.8, -1.9, 1, 0],
  [-2.8, 6.6, 1.3, 2],
  [2.2, 7.4, 1.4, 1],
  [-0.6, 8.8, 1.2, 0],
  [3.4, 9.6, 1.5, 2],
  [-3.6, 10.2, 1.6, 1],
];
/** Grass tufts: x, z, size. */
const TUFTS: readonly [number, number, number][] = Array.from({ length: 40 }, (_, index) => {
  const across = ((index * 0.618) % 1) * 2 - 1;
  const z = -1.4 + ((index * 0.43) % 1) * 12;
  return [across * (5 + z * 0.3), z, 0.6 + ((index * 0.29) % 1) * 0.6 + z * 0.05];
});

/**
 * The night clearing the drums stand in: a mossy floor fading into the dark, a pool of moonlight
 * under the drums, glowing toadstools and grass tufts, so the ground runs on down the screen
 * under the loader's pill. Instanced, so it draws in a handful of calls.
 */
function clearing(glow: CanvasTexture): Group {
  const group = new Group();
  const floor = new Mesh(
    new CircleGeometry(1, 48),
    new MeshBasicMaterial({
      color: '#363a7c',
      alphaMap: fadeTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.02, 6);
  floor.scale.set(13, 13, 1);
  const moonlight = new Mesh(
    new PlaneGeometry(9, 6),
    new MeshBasicMaterial({
      color: '#6f6bd6',
      map: glow,
      transparent: true,
      opacity: 0.6,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  moonlight.rotation.x = -Math.PI / 2;
  moonlight.position.set(0, 0, 0.6);
  group.add(floor, moonlight);

  const matrix = new Matrix4();
  const tint = new Color();
  const caps = new InstancedMesh(
    new SphereGeometry(0.16, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    new MeshBasicMaterial({ color: '#ffffff' }),
    TOADSTOOLS.length,
  );
  const stems = new InstancedMesh(
    new CylinderGeometry(0.035, 0.05, 1, 6).translate(0, 0.5, 0),
    new MeshLambertMaterial({ color: '#cfc4dc', emissive: '#3c3160' }),
    TOADSTOOLS.length,
  );
  TOADSTOOLS.forEach(([x, z, size, colour], index) => {
    const height = 0.22 * size;
    matrix.makeScale(size, size, size).setPosition(x, height, z);
    caps.setMatrixAt(index, matrix);
    caps.setColorAt(index, tint.set(CAP_COLORS[colour]!));
    matrix.makeScale(size, height, size).setPosition(x, 0, z);
    stems.setMatrixAt(index, matrix);
  });
  const tufts = new InstancedMesh(
    new ConeGeometry(0.07, 0.4, 4).translate(0, 0.2, 0),
    new MeshLambertMaterial({ color: '#3d6f8a', emissive: '#1b2a52' }),
    TUFTS.length * 3,
  );
  TUFTS.forEach(([x, z, size], index) => {
    for (let blade = 0; blade < 3; blade++) {
      const lean = (blade - 1) * 0.35;
      matrix
        .makeRotationZ(lean)
        .scale(new Vector3(size, size * (1 - Math.abs(blade - 1) * 0.25), size))
        .setPosition(x + (blade - 1) * 0.06 * size, 0, z);
      tufts.setMatrixAt(index * 3 + blade, matrix);
    }
  });
  group.add(caps, stems, tufts);
  return group;
}

/** A round alpha ramp, opaque in the middle and clear at the rim. */
function fadeTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(0.6, '#ccc');
    fade.addColorStop(1, '#000');
    context.fillStyle = fade;
    context.fillRect(0, 0, 64, 64);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  return texture;
}
