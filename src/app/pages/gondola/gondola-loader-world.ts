import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  ConeGeometry,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { easeOutBack, smooth, Spring } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { CABIN_COLORS } from './gondola-frame';
import { Bunny, bunnyLook, Cabin, CABIN, Kit } from './gondola-models';
import { buildRanges } from './gondola-scenery';

/** One ride up the cable takes this long; the scene loops on it. */
export const RIDE_SECONDS = 3.2;
/** The short cable, low left to high right. */
const FROM = new Vector3(-2.6, 2.6, 0);
const TO = new Vector3(2.6, 4.4, 0);
const CABIN_SCALE = 0.62;
const DEG = Math.PI / 180;
const PITCH = 8;
/** The shared loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const FLAKES = 70;
/** How far the cabin swings back per unit of the grip's speeding up, and the most it swings. */
const SWING_GAIN = 0.05;
const SWING_MAX = 0.22;

/**
 * Where a ride stands at time `t`: how far along the cable the cabin is (0 low, 1 high), how
 * much it is shown (it pops in at the bottom and shrinks away at the top), and its swing. Which
 * ride this is picks the cabin's colour.
 */
export function ridePhase(t: number) {
  const ride = Math.floor(t / RIDE_SECONDS);
  const into = t / RIDE_SECONDS - ride;
  const along = smooth(into);
  const shown =
    into < 0.12 ? easeOutBack(into / 0.12) : into > 0.88 ? smooth((1 - into) / 0.12) : 1;
  const swing = Math.sin(into * Math.PI * 4) * 0.08 * (1 - into);
  return { ride, along, shown, swing };
}

/**
 * The gondola's loading scene: a cabin glides up a short cable between snowy pines, with far
 * mountain ranges fading into the haze behind and snow drifting down. It hangs like a pendulum
 * from its grip, so it lags back as the cable pulls away and swings through as it slows at the
 * top; three bunnies ride at the window, the middle one waving, all their ears trailing the
 * swing. Then the next cabin comes. Under calm motion it holds one posed frame halfway up.
 */
export class GondolaLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly cabin: Cabin;
  private readonly bunny: Bunny;
  private readonly riders: Bunny[] = [];
  private readonly probe = new Vector3();
  private readonly frameBox: readonly Vector3[];
  private readonly swing = new Spring(0, { frequency: 0.9, damping: 0.22 });
  private readonly snow: Points<BufferGeometry, PointsMaterial>;
  private readonly flakeSpeed = new Float32Array(FLAKES);
  private color = -1;
  private lastX = FROM.x;
  private lastSpeed = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 34 });
    this.fill.intensity = 1.6;
    this.sun.position.set(-3, 9, 7);
    const kit = this.kit;

    // The far ranges of the game's mountain, scaled down to sit behind the little cable.
    const ranges = buildRanges();
    ranges.scale.setScalar(0.42);
    ranges.position.set(0, -1.5, 0);
    this.scene.add(ranges, snowfield());

    const steel = kit.mat('#4a5260', { metalness: 0.5, roughness: 0.45 });
    const ends = [
      FROM.clone().add(new Vector3(-0.8, -0.3, 0)),
      TO.clone().add(new Vector3(0.8, 0.3, 0)),
    ];
    this.scene.add(kit.rod(steel, ends[0], ends[1], 0.03));
    // Two pylons under the cable.
    const pylon = kit.mat('#7c8796', { metalness: 0.4 });
    for (const [x, top] of [
      [ends[0].x + 0.2, ends[0].y],
      [ends[1].x - 0.2, ends[1].y],
    ]) {
      this.scene.add(
        kit.rod(pylon, new Vector3(x, 0, -0.1), new Vector3(x, top + 0.15, -0.1), 0.09, 0.06),
      );
    }
    this.scene.add(...pines(kit));

    this.cabin = new Cabin(kit, { color: CABIN_COLORS[0] });
    this.cabin.root.scale.setScalar(CABIN_SCALE);
    // Three riders at the front window, big enough to read as bunnies at loader size; the
    // middle one waves.
    this.bunny = new Bunny(kit, bunnyLook(1));
    for (const [seat, rider] of [
      [1, new Bunny(kit, bunnyLook(4))],
      [2, this.bunny],
      [3, new Bunny(kit, bunnyLook(7))],
    ] as const) {
      this.cabin.seats[seat].add(rider.root);
      rider.root.scale.setScalar(CABIN.rider * 1.55);
      rider.root.position.set(0, 0.06, 0.32);
      this.riders.push(rider);
    }
    this.bunny.paw.rotation.x = -2.3;
    this.scene.add(this.cabin.root);

    const { points, speeds } = snowfall();
    this.snow = points;
    this.flakeSpeed.set(speeds);
    this.scene.add(this.snow);

    const drop = (CABIN.height + CABIN.hanger) * CABIN_SCALE;
    this.frameBox = [
      new Vector3(ends[0].x, 0, 0.6),
      new Vector3(ends[1].x, 0, 0.6),
      new Vector3(FROM.x - 0.8, FROM.y - drop, 0.5),
      new Vector3(TO.x + 0.8, TO.y + 0.4, 0),
    ];
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill, its ground just above it.
    const { width, height } = this;
    const top = height * 0.06;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.9, y: floor - top };
    let distance = 8;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 90) {
      distance *= 1.03;
      box = this.aim(distance);
    }
    const centre = (box.left + box.right) / 2 - width / 2;
    this.camera.setViewOffset(width, height, centre, box.bottom - floor, width, height);
  }

  private aim(distance: number) {
    const camera = this.camera;
    camera.position.set(
      0,
      2.2 + Math.sin(PITCH * DEG) * distance,
      Math.cos(PITCH * DEG) * distance,
    );
    camera.lookAt(0, 2.2, 0);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of this.frameBox) {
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
    const calm = this.calm;
    const { ride, along, shown } = calm ? { ride: 0, along: 0.5, shown: 1 } : ridePhase(t);
    if (ride !== this.color) {
      this.color = ride;
      this.cabin.setColor(CABIN_COLORS[ride % CABIN_COLORS.length]);
      this.lastX = FROM.x;
      this.lastSpeed = 0;
      this.swing.snap(0);
    }
    const root = this.cabin.root;
    root.position.lerpVectors(FROM, TO, along);
    root.scale.setScalar(CABIN_SCALE * Math.max(0.001, shown));

    // The pendulum: the bottom trails when the grip speeds up and swings on when it slows.
    let swing = 0;
    if (!calm && dt > 0) {
      const speed = (root.position.x - this.lastX) / dt;
      const pull = (speed - this.lastSpeed) / dt;
      this.lastX = root.position.x;
      this.lastSpeed = speed;
      const rest = Math.max(-SWING_MAX, Math.min(SWING_MAX, -pull * SWING_GAIN));
      swing = this.swing.step(dt, rest);
    }
    this.cabin.swing.rotation.z = swing;

    // The middle bunny waves; every rider's ears trail the swing, a beat behind each other.
    this.bunny.paw.rotation.z = calm ? 0 : Math.sin(t * 10) * 0.45;
    this.riders.forEach((rider, index) => {
      const idle = calm ? 0 : Math.sin(t * 2.2 + index * 1.3) * 0.06;
      const trail = calm ? 0 : -this.swing.velocity * 0.18;
      rider.ears[0]!.rotation.x = -0.22 + idle;
      rider.ears[1]!.rotation.x = -0.22 + idle * 0.7;
      rider.ears[0]!.rotation.z = 0.16 + trail;
      rider.ears[1]!.rotation.z = -0.16 + trail;
      rider.body.rotation.z = calm ? 0 : -swing * 0.5;
    });
    if (!calm) this.fall(dt);
  }

  /** Snowflakes drift down, sway, and wrap round to the top. */
  private fall(dt: number) {
    const attribute = this.snow.geometry.getAttribute('position') as BufferAttribute;
    const array = attribute.array as Float32Array;
    for (let index = 0; index < FLAKES; index++) {
      const y = index * 3 + 1;
      array[y]! -= this.flakeSpeed[index]! * dt;
      array[index * 3]! += Math.sin(array[y]! * 1.3 + index) * 0.25 * dt;
      if (array[y]! < -0.5) array[y]! += 9;
    }
    attribute.needsUpdate = true;
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}

/** Snowy pines round the cable and in the foreground: x, z, size. */
const PINES: readonly [number, number, number][] = [
  [-2.8, -0.8, 1],
  [3.0, -0.9, 1],
  [-3.9, -1.6, 0.8],
  [4.1, -1.8, 0.75],
  [-4.6, 1.4, 1.1],
  [4.8, 1.2, 1.15],
  [-3.4, 3.2, 0.75],
  [3.6, 3.8, 0.7],
  [-4.0, 6.2, 0.8],
  [4.2, 7.0, 0.85],
  [-3.3, 9.2, 0.8],
  [3.4, 10.4, 0.75],
];

/** Three tiers of branches on each pine, each tier capped with snow: two instanced meshes. */
function pines(kit: Kit): InstancedMesh[] {
  const tiers = new InstancedMesh(
    new ConeGeometry(0.6, 0.9, 9),
    kit.mat('#2f6b45'),
    PINES.length * 3,
  );
  const caps = new InstancedMesh(
    new ConeGeometry(0.36, 0.34, 9),
    kit.mat('#ffffff', { roughness: 1 }),
    PINES.length * 3,
  );
  const matrix = new Matrix4();
  PINES.forEach(([x, z, size], index) => {
    for (let tier = 0; tier < 3; tier++) {
      const s = size * (1 - tier * 0.25);
      const y = size * (0.5 + tier * 0.55);
      matrix.makeScale(s, s, s).setPosition(x, y, z);
      tiers.setMatrixAt(index * 3 + tier, matrix);
      matrix.makeScale(s, s, s).setPosition(x, y + 0.36 * s, z);
      caps.setMatrixAt(index * 3 + tier, matrix);
    }
  });
  return [tiers, caps];
}

/** The snowy ground, bright in the middle and fading at its rim into the loader's sky. */
function snowfield(): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(0.7, '#eee');
    fade.addColorStop(1, '#000');
    context.fillStyle = fade;
    context.fillRect(0, 0, 64, 64);
  }
  const alpha = new CanvasTexture(canvas);
  alpha.colorSpace = NoColorSpace;
  const ground = new Mesh(
    new CircleGeometry(1, 48),
    new MeshBasicMaterial({
      color: '#f4f9ff',
      alphaMap: alpha,
      transparent: true,
      depthWrite: false,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.01, 4);
  ground.scale.set(16, 14, 1);
  return ground;
}

/** Snowflakes scattered through the scene, each with its own fall speed. */
function snowfall(): { points: Points<BufferGeometry, PointsMaterial>; speeds: Float32Array } {
  let seed = 9;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const position = new Float32Array(FLAKES * 3);
  const speeds = new Float32Array(FLAKES);
  for (let index = 0; index < FLAKES; index++) {
    position.set([(random() - 0.5) * 12, -0.5 + random() * 9, -2 + random() * 8], index * 3);
    speeds[index] = 0.35 + random() * 0.45;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3).setUsage(DynamicDrawUsage));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d');
  if (context) {
    const flake = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    flake.addColorStop(0, 'rgba(255,255,255,1)');
    flake.addColorStop(0.5, 'rgba(255,255,255,0.8)');
    flake.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = flake;
    context.fillRect(0, 0, 32, 32);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const points = new Points(
    geometry,
    new PointsMaterial({ size: 0.14, map, color: '#ffffff', transparent: true, depthWrite: false }),
  );
  points.frustumCulled = false;
  return { points, speeds };
}
