import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { smooth, Spring } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { HUES } from './firework-levels';
import { mergeByMaterial } from './firework-merge';
import { rocketAt, RocketPoint } from './firework-shells';
import { buildTown, seededRandom } from './firework-town';

const DEG = Math.PI / 180;
/** One rocket, rise and bloom, takes this long; the scene loops on this beat. */
export const LOOP_SECONDS = 3;
const RISE_END = 0.3;
const BLOOM_END = 0.9;
/** The clock starts here, so the first thing a child sees is Flick lighting the fuse. */
const OPENING = LOOP_SECONDS * 0.9;
/** The top of the jetty's deck, above the water at y = 0. */
const DECK = 0.32;
/** Where the fox sits, where the rocket leaves the tube and where it bursts. */
const FOX = new Vector3(-1.55, DECK, 0.75);
const FROM = new Vector3(-0.8, DECK + 0.5, 0.8);
const AT = new Vector3(0.6, 3.75, -0.6);
const SPARKS = 44;
/**
 * The lake mirrors the bloom on its surface: a spark this high above the water shows this much
 * nearer the camera on it, which reads as a reflection squashed to about a third.
 */
const REFLECT = 1.2;
/** The camera looks down a little, from this many degrees up. */
const PITCH = 6;
/** The shared loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The outline that must stay in view: Flick on his jetty, the tube and the whole bloom. */
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-2.4, -0.05, 1.4),
  new Vector3(-0.4, -0.05, 1.4),
  new Vector3(-1.3, 1.7, 0.75),
  new Vector3(AT.x - 1.7, AT.y, AT.z),
  new Vector3(AT.x + 1.7, AT.y, AT.z),
  new Vector3(AT.x, AT.y + 1.6, AT.z),
];
const STARS = 90;
/** Particle colours and launch settings used every frame, made once so frames allocate nothing. */
const FIZZ = new Color('#ffc46b');
const GLITTER = new Color('#ffe9c4');
const FIZZ_BURST = { speed: 1.4, spread: 0.35, life: 0.35 } as const;
const GLITTER_BURST = { speed: 0.4, life: 0.5 } as const;

/**
 * Where a loop stands at time `t`: how far the rocket has risen (null once it has burst), and how
 * far the bloom has opened and faded (null before the burst). Which loop it is picks the colour.
 */
export function rocketPhase(t: number) {
  const loop = Math.floor(t / LOOP_SECONDS);
  const into = t / LOOP_SECONDS - loop;
  const rise = into < RISE_END ? into / RISE_END : null;
  const bloom =
    into >= RISE_END && into < BLOOM_END ? (into - RISE_END) / (BLOOM_END - RISE_END) : null;
  return { loop, rise, bloom };
}

/** How bright a bloom is as it opens (0 → 1): it glows up smoothly and dims away, never blinks. */
export function bloomGlow(bloom: number) {
  return bloom < 0.2 ? smooth(bloom / 0.2) : 1 - smooth((bloom - 0.45) / 0.55);
}

/**
 * How far Flick's paw has dipped to the fuse (0 resting, 1 at the tube) at `into` (0..1) of a
 * loop: he reaches down in the pause after a bloom and pulls back as the rocket leaves.
 */
export function lightingReach(into: number): number {
  if (into >= BLOOM_END) return smooth((into - BLOOM_END) / 0.06);
  if (into < 0.06) return 1 - smooth(into / 0.06);
  return 0;
}

/**
 * The Firework Show's loading scene: dusk over the lake, the lantern-lit town on the far shore
 * and stars coming out. Flick the fox sits on his jetty, dips his taper to the fuse, and the
 * tube spits sparks; the rocket wobbles up on a trail of glitter, Flick's head follows it, and
 * it blooms in a new colour each time, lighting the sky and mirrored in the water, while Flick
 * hops for joy. Under calm motion it holds one frame with the bloom open and Flick watching.
 */
export class FireworkLoaderWorld extends Stage implements StateWorld<null> {
  private readonly glow = glowTexture();
  private readonly sky: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly lake: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly stars: Points<BufferGeometry, PointsMaterial>;
  private readonly rocket = new Group();
  private readonly tube = new Group();
  private readonly flash: Sprite;
  private readonly bloom = new ParticleBurst({
    capacity: SPARKS * 2 + 12,
    size: 0.42,
    glow: true,
    gravity: -1.1,
    drag: 1.6,
  });
  private readonly mirror: Points<BufferGeometry, PointsMaterial>;
  /** The rocket's glitter, the fuse's fizz and the fading tails the bloom's sparks leave. */
  private readonly trail = new ParticleBurst({
    capacity: 420,
    size: 0.16,
    glow: true,
    gravity: -1,
  });
  private readonly sparkTint = new Color();
  private trailTick = 0;
  private readonly tailBurst = { speed: 0.15, life: 0.45 };
  private readonly fox: Flick;
  private readonly tail = new Spring(0, { frequency: 1.6, damping: 0.3 });
  private readonly point: RocketPoint = { x: 0, y: 0, lean: 0, glow: 0 };
  private readonly probe = new Vector3();
  private readonly tint = new Color();
  private readonly skyBase = new Color('#ffffff');
  private current = -1;
  private bloomed = -1;
  private bloomAt = -10;
  private posed = false;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 34 });
    this.fill.intensity = 1.1;
    this.fill.color.set('#8f86d6');
    this.sun.intensity = 1.2;
    this.sun.color.set('#ffc9a0');
    this.sun.position.set(-6, 6, 10);

    // The dusk sky, tall and wide enough to fill any screen, with its glow on the horizon.
    this.sky = new Mesh(
      new PlaneGeometry(140, 40),
      new MeshBasicMaterial({
        map: gradientTexture([
          [0, '#0f0c2e'],
          [0.55, '#251d5c'],
          [0.78, '#4c3378'],
          [0.88, '#a86a86'],
          [0.93, '#e3a07c'],
          [1, '#e3a07c'],
        ]),
      }),
    );
    this.sky.position.set(0, 17.2, -9);
    this.lake = new Mesh(
      new PlaneGeometry(140, 40),
      new MeshBasicMaterial({
        map: gradientTexture([
          [0, '#5d4f8f'],
          [0.06, '#34306c'],
          [0.3, '#1d1c4a'],
          [1, '#121233'],
        ]),
      }),
    );
    this.lake.rotation.x = -Math.PI / 2;
    this.lake.position.set(0, 0, 11);
    const town = buildTown().root;
    town.position.set(0, 0, -7.2);
    town.scale.setScalar(1.3);
    this.stars = starField(this.glow);
    this.scene.add(this.sky, this.stars, town, this.lake);

    this.buildJetty();
    this.fox = buildFlick(this.glow);
    this.fox.root.position.copy(FOX);
    this.scene.add(this.fox.root);

    const body = new Mesh(
      new CylinderGeometry(0.06, 0.06, 0.3, 10),
      new MeshStandardMaterial({ color: '#ffd45c', emissive: '#6b4a00' }),
    );
    const tip = new Mesh(
      new ConeGeometry(0.07, 0.14, 10),
      new MeshStandardMaterial({ color: '#7cc8ff', emissive: '#1d4a6b' }),
    );
    tip.position.y = 0.22;
    this.rocket.add(body, tip);
    this.flash = new Sprite(
      new SpriteMaterial({
        map: this.glow,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.flash.position.copy(AT);
    this.flash.visible = false;

    // The lake's reflection of the bloom: the same sparks and colours, mirrored and squashed.
    const mirrored = new BufferGeometry();
    mirrored.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(this.bloom.pool.capacity * 3), 3).setUsage(
        DynamicDrawUsage,
      ),
    );
    mirrored.setAttribute('color', this.bloom.geometry.getAttribute('color'));
    this.mirror = new Points(
      mirrored,
      new PointsMaterial({
        size: 0.3,
        map: this.glow,
        vertexColors: true,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.mirror.frustumCulled = false;
    this.scene.add(this.rocket, this.flash, this.trail, this.bloom, this.mirror);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits in the space above the loader's "Loading…" pill, resting just above it.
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
    camera.position.set(0, 2 + Math.sin(PITCH * DEG) * distance, Math.cos(PITCH * DEG) * distance);
    camera.lookAt(0, 2, 0);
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

  protected update(dt: number, elapsed: number) {
    if (this.calm) {
      this.still();
      return;
    }
    this.posed = false;
    const t = elapsed + OPENING;
    const { loop, rise, bloom } = rocketPhase(t);
    const into = t / LOOP_SECONDS - loop;
    const color = HUES[loop % HUES.length]!;
    if (loop !== this.current) {
      this.current = loop;
      this.tint.set(color);
    }

    // Lighting the fuse: the paw dips the taper to the tube, which fizzes and gives a jolt.
    const reach = lightingReach(into);
    const fizzing = into >= BLOOM_END + 0.04 || into < 0.03;
    if (fizzing) {
      this.probe.set(FROM.x, DECK + 0.48, FROM.z);
      this.trail.burst(this.probe, FIZZ, 1, FIZZ_BURST);
    }
    this.tube.position.x = FROM.x + (into < 0.04 ? Math.sin(into * 600) * 0.02 : 0);
    this.tube.scale.y = into < 0.05 ? 1 - Math.sin((into / 0.05) * Math.PI) * 0.12 : 1;

    // The rocket wobbles up on a trail of glitter, slowing at the top before it bursts.
    this.rocket.visible = rise !== null;
    if (rise !== null) {
      const p = rocketAt(rise, FROM.x, FROM.y, AT.x, AT.y, 1, this.point);
      const z = FROM.z + (AT.z - FROM.z) * rise;
      this.rocket.position.set(p.x, p.y, z);
      this.rocket.rotation.z = p.lean;
      this.rocket.scale.setScalar(0.9 + p.glow * 0.2);
      this.probe.set(p.x, p.y - 0.18, z);
      this.trail.burst(this.probe, GLITTER, 2, GLITTER_BURST);
    }

    if (bloom !== null && this.bloomed !== loop) {
      this.bloomed = loop;
      this.bloomAt = elapsed;
      // Light hues wash out to white in additive light, so the sparks burn a deeper shade.
      this.sparkTint.copy(this.tint).offsetHSL(0, 0.25, -0.12);
      this.bloom.burst(AT, this.sparkTint, SPARKS, { speed: 3.4, life: 1.5 });
      this.bloom.burst(AT, '#fff3c4', 12, { speed: 2, life: 1.1 });
      this.tail.kick(3);
    }
    const shine = bloom === null ? 0 : bloomGlow(bloom);
    this.flash.visible = bloom !== null && bloom < 0.25;
    if (this.flash.visible) {
      this.flash.material.color.copy(this.tint);
      this.flash.material.opacity = 1 - bloom! / 0.25;
      this.flash.scale.setScalar(0.6 + bloom! * 8);
    }
    // The bloom lights the sky and the water in its colour for a moment.
    this.sky.material.color.copy(this.skyBase).lerp(this.tint, shine * 0.25);
    this.lake.material.color.copy(this.skyBase).lerp(this.tint, shine * 0.35);

    this.bloom.update(dt);
    this.tails();
    this.trail.update(dt);
    this.reflect();
    this.twinkle(elapsed);
    this.poseFox(elapsed, dt, reach, rise, elapsed - this.bloomAt);
  }

  /** Every other frame each flying spark sheds a fading glint, drawing its tail. */
  private tails() {
    this.trailTick = (this.trailTick + 1) % 2;
    if (this.trailTick || !this.bloom.visible) return;
    const pool = this.bloom.pool;
    for (let index = 0; index < pool.capacity; index++) {
      const left = pool.remaining(index);
      if (left < 0.25) continue;
      this.probe.fromArray(pool.position, index * 3);
      this.tailBurst.life = 0.45 * left;
      this.trail.burst(this.probe, this.sparkTint, 1, this.tailBurst);
    }
  }

  /** Copies the bloom onto the lake below it, as its reflection. */
  private reflect() {
    this.mirror.visible = this.bloom.visible;
    if (!this.mirror.visible) return;
    const source = this.bloom.pool.position;
    const attribute = this.mirror.geometry.getAttribute('position') as BufferAttribute;
    const target = attribute.array as Float32Array;
    for (let index = 0; index < source.length; index += 3) {
      const height = Math.max(0, source[index + 1]!);
      target[index] = source[index]!;
      target[index + 1] = 0.02;
      target[index + 2] = source[index + 2]! + height * REFLECT;
    }
    attribute.needsUpdate = true;
  }

  /** The stars glow up and down, each at its own pace. */
  private twinkle(t: number) {
    const color = this.stars.geometry.getAttribute('color') as BufferAttribute;
    for (let index = 0; index < STARS; index++) {
      const pulse = 0.5 + 0.5 * Math.sin(t * (1.2 + (index % 5) * 0.3) + index * 1.7);
      color.setW(index, 0.35 + pulse * 0.6);
    }
    color.needsUpdate = true;
  }

  /**
   * Flick reaches down to light the fuse, follows the rocket up with his head, and hops for joy
   * when it blooms, crouching first, his tail swinging after him.
   */
  private poseFox(t: number, dt: number, reach: number, rise: number | null, cheer: number) {
    const fox = this.fox;
    fox.body.scale.y = 1 + Math.sin(t * 2) * 0.012;
    fox.scarf.rotation.z = -0.25 + Math.sin(t * 2.6) * 0.14;
    fox.tail.rotation.y = Math.sin(t * 1.3) * 0.15 + this.tail.step(dt, 0) * 0.2;
    fox.taper.visible = reach > 0.01;
    fox.arm.rotation.z = 0.15 + reach * 0.6;
    // He looks down at the fuse, then up after the rocket and at the bloom.
    const look = rise !== null ? -0.1 + smooth(rise * 1.4) * 0.5 : reach > 0 ? -0.15 : 0.38;
    fox.head.rotation.z += (look - fox.head.rotation.z) * Math.min(1, dt * 10);
    const crouch = cheer >= 0 && cheer < 0.12 ? Math.sin((cheer / 0.12) * Math.PI * 0.5) : 0;
    const hop = cheer >= 0.12 && cheer < 0.82 ? Math.sin(((cheer - 0.12) / 0.7) * Math.PI) : 0;
    fox.root.position.y = FOX.y + 0.04 + hop * 0.2;
    fox.root.scale.set(1 + crouch * 0.05, 1 - crouch * 0.1 + hop * 0.05, 1 + crouch * 0.05);
    fox.head.rotation.x = hop * Math.sin(cheer * 16) * 0.1;
  }

  /** One posed frame: the bloom open and glowing, Flick sitting and watching it. */
  private still() {
    if (this.posed) return;
    this.posed = true;
    const random = seededRandom(5);
    this.trail.stop();
    this.bloom.stop();
    this.bloom.burst(AT, HUES[0], SPARKS, { speed: 3.4, life: 3, random });
    this.bloom.burst(AT, '#fff3c4', 12, { speed: 2, life: 3, random });
    for (let step = 0; step < 24; step++) this.bloom.update(1 / 60);
    this.reflect();
    this.rocket.visible = false;
    this.flash.visible = false;
    this.tube.position.x = FROM.x;
    this.tube.scale.y = 1;
    this.sky.material.color.copy(this.skyBase);
    this.lake.material.color.copy(this.skyBase);
    this.twinkle(0);
    const fox = this.fox;
    fox.taper.visible = false;
    fox.arm.rotation.z = 0.15;
    fox.head.rotation.set(0, 0, 0.38);
    fox.tail.rotation.y = 0;
    fox.scarf.rotation.z = -0.25;
    fox.body.scale.y = 1;
    fox.root.position.y = FOX.y + 0.04;
    fox.root.scale.set(1, 1, 1);
  }

  /** The jetty Flick sits on, its lantern post, and the launch tube. */
  private buildJetty() {
    const jetty = new Group();
    const wood = new MeshStandardMaterial({ color: '#8a5a36', roughness: 0.85 });
    const dark = new MeshStandardMaterial({ color: '#5e3c24', roughness: 0.9 });
    const deck = new Mesh(new BoxGeometry(1.9, 0.12, 2.2), wood);
    deck.position.set(0, DECK - 0.06, 0);
    jetty.add(deck);
    for (const [x, z] of [
      [-0.85, -0.95],
      [0.85, -0.95],
      [-0.85, 0.95],
      [0.85, 0.95],
    ]) {
      const post = new Mesh(new CylinderGeometry(0.07, 0.07, 0.7, 10), dark);
      post.position.set(x, DECK - 0.3, z);
      jetty.add(post);
    }
    const pole = new Mesh(new CylinderGeometry(0.035, 0.035, 1.2, 8), dark);
    pole.position.set(-0.78, DECK + 0.6, -0.85);
    const lamp = new Mesh(
      new SphereGeometry(0.11, 12, 10),
      new MeshBasicMaterial({ color: '#ffcf7a' }),
    );
    lamp.position.set(-0.78, DECK + 1.25, -0.85);
    jetty.add(pole, lamp);
    jetty.position.set(-1.25, 0, 0.9);
    mergeByMaterial(jetty).forEach((geometry) => geometry.dispose());

    const paper = new MeshStandardMaterial({ color: '#2f8f9a', roughness: 0.7 });
    const tube = new Mesh(new CylinderGeometry(0.13, 0.15, 0.5, 14), paper);
    tube.position.y = 0.25;
    const band = new Mesh(
      new CylinderGeometry(0.155, 0.155, 0.08, 14),
      new MeshStandardMaterial({ color: '#ffd45c' }),
    );
    band.position.y = 0.3;
    this.tube.add(tube, band);
    this.tube.position.set(FROM.x, DECK, FROM.z);
    this.scene.add(jetty, this.tube);
  }

  override dispose() {
    this.glow.dispose();
    super.dispose();
  }
}

interface Flick {
  readonly root: Group;
  readonly body: Group;
  readonly head: Group;
  readonly tail: Group;
  readonly arm: Group;
  readonly taper: Group;
  readonly scarf: Group;
}

/**
 * Flick, the same fox who lights the rockets in the show: sitting up, three-quarters toward the
 * sky, with a long snout, big dark-tipped ears, brass goggles pushed up, a teal scarf and a big
 * white-tipped tail. His still parts are baked into one mesh per material.
 */
function buildFlick(glow: CanvasTexture): Flick {
  const root = new Group();
  const body = new Group();
  const head = new Group();
  const tail = new Group();
  const arm = new Group();
  const taper = new Group();
  const scarf = new Group();
  const orange = new MeshStandardMaterial({ color: '#e0782f', roughness: 0.75 });
  const cream = new MeshStandardMaterial({ color: '#fff0d8', roughness: 0.8 });
  const sock = new MeshStandardMaterial({ color: '#3b2418', roughness: 0.8 });
  const brass = new MeshStandardMaterial({ color: '#d6a63f', metalness: 0.6, roughness: 0.35 });
  const lens = new MeshStandardMaterial({ color: '#9fe3ff', emissive: '#2d6f8c', roughness: 0.1 });
  const teal = new MeshStandardMaterial({ color: '#2fb5a8', roughness: 0.7 });
  const eye = new MeshStandardMaterial({ color: '#1d130c', roughness: 0.3 });
  const sphere = new SphereGeometry(1, 18, 14);
  const part = (material: Material, s: readonly number[], at: readonly number[]) => {
    const mesh = new Mesh(sphere, material);
    mesh.scale.set(s[0]!, s[1]!, s[2]!);
    mesh.position.set(at[0]!, at[1]!, at[2]!);
    return mesh;
  };

  // Haunches, body and chest: a sitting fox leans its chest up and forward.
  const torso = part(orange, [0.24, 0.42, 0.24], [0.08, 0.62, 0]);
  torso.rotation.z = -0.45;
  const chest = part(cream, [0.15, 0.3, 0.17], [0.2, 0.66, 0.05]);
  chest.rotation.z = -0.4;
  body.add(
    part(orange, [0.36, 0.32, 0.3], [-0.12, 0.3, 0]),
    torso,
    chest,
    part(orange, [0.2, 0.22, 0.12], [-0.08, 0.26, 0.2]),
    part(orange, [0.16, 0.06, 0.08], [0.06, 0.05, 0.23]),
  );
  const leg = new CylinderGeometry(0.045, 0.04, 0.5, 10);
  const socks = new CylinderGeometry(0.045, 0.05, 0.16, 10);
  const farLeg = new Mesh(leg, orange);
  farLeg.position.set(0.28, 0.27, -0.1);
  const farSock = new Mesh(socks, sock);
  farSock.position.set(0.28, 0.07, -0.1);
  body.add(farLeg, farSock);

  // The near foreleg holds the glowing taper he lights the fuse with.
  const upper = new Mesh(leg, orange);
  upper.position.y = -0.25;
  const paw = new Mesh(socks, sock);
  paw.position.y = -0.52;
  arm.add(upper, paw);
  arm.position.set(0.28, 0.6, 0.1);
  const stick = new Mesh(
    new CylinderGeometry(0.015, 0.015, 0.4, 6),
    new MeshStandardMaterial({ color: '#c8b28a' }),
  );
  stick.position.y = 0.15;
  const flame = new Sprite(
    new SpriteMaterial({
      map: glow,
      color: '#ffc46b',
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  flame.scale.setScalar(0.24);
  flame.position.y = 0.36;
  taper.add(stick, flame);
  taper.position.y = -0.55;
  taper.rotation.z = Math.PI;
  arm.add(taper);

  // The head: round skull, long tapering snout with a dark nose, cream cheeks.
  const snout = new Mesh(new ConeGeometry(0.1, 0.32, 16), orange);
  snout.rotation.z = -Math.PI / 2;
  snout.scale.set(1, 1, 0.85);
  snout.position.set(0.27, -0.05, 0);
  const jaw = new Mesh(new ConeGeometry(0.08, 0.26, 14), cream);
  jaw.rotation.z = -Math.PI / 2;
  jaw.position.set(0.24, -0.1, 0);
  head.add(
    part(orange, [0.2, 0.18, 0.18], [0, 0, 0]),
    snout,
    jaw,
    part(sock, [0.035, 0.03, 0.035], [0.43, -0.05, 0]),
    part(cream, [0.1, 0.08, 0.06], [0.08, -0.08, 0.13]),
    part(cream, [0.1, 0.08, 0.06], [0.08, -0.08, -0.13]),
    part(eye, [0.032, 0.036, 0.02], [0.14, 0.03, 0.12]),
    part(eye, [0.032, 0.036, 0.02], [0.14, 0.03, -0.12]),
  );
  for (const side of [-1, 1]) {
    const ear = new Mesh(new ConeGeometry(0.1, 0.3, 4), orange);
    ear.scale.set(1, 1, 0.45);
    ear.position.set(-0.04, 0.24, side * 0.1);
    ear.rotation.set(side * -0.25, 0, 0.08);
    const inner = new Mesh(new ConeGeometry(0.06, 0.2, 4), cream);
    inner.scale.set(1, 1, 0.3);
    inner.position.set(0.02, -0.02, 0);
    const tip = new Mesh(new ConeGeometry(0.045, 0.1, 4), sock);
    tip.position.y = 0.11;
    ear.add(inner, tip);
    const ring = new Mesh(new TorusGeometry(0.055, 0.018, 8, 18), brass);
    ring.position.set(0.12, 0.12, side * 0.075);
    ring.rotation.y = Math.PI / 2 - 0.3 * side;
    head.add(ear, ring, part(lens, [0.012, 0.05, 0.05], [0.125, 0.12, side * 0.075]));
  }
  const strap = new Mesh(
    new TorusGeometry(0.185, 0.016, 6, 30),
    new MeshStandardMaterial({ color: '#5a3a24' }),
  );
  strap.position.set(0, 0.11, 0);
  strap.rotation.set(Math.PI / 2, -0.25, 0);
  head.add(strap);
  head.position.set(0.3, 1.04, 0);

  // The scarf, with an end that flutters.
  const wrap = new Mesh(new TorusGeometry(0.15, 0.055, 10, 24), teal);
  wrap.position.set(0.24, 0.86, 0);
  wrap.rotation.set(Math.PI / 2, 0.35, 0);
  const end = new Mesh(new BoxGeometry(0.1, 0.3, 0.04), teal);
  end.position.y = -0.15;
  scarf.add(end);
  scarf.position.set(0.12, 0.84, 0.13);
  body.add(wrap);

  // The big bushy tail curls round the haunches and ends in a white tip.
  for (const [x, y, z, r, material] of [
    [-0.42, 0.18, 0.05, 0.15, orange],
    [-0.56, 0.12, 0.2, 0.19, orange],
    [-0.5, 0.08, 0.42, 0.18, orange],
    [-0.3, 0.07, 0.55, 0.15, orange],
    [-0.1, 0.07, 0.58, 0.11, cream],
  ] as const)
    tail.add(part(material, [r * 1.15, r * 0.8, r], [x, y, z]));

  const old = new Set<BufferGeometry>();
  for (const group of [body, head, tail, arm, scarf, taper])
    mergeByMaterial(group).forEach((geometry) => old.add(geometry));
  for (const geometry of old) geometry.dispose();
  body.add(arm, head, scarf, tail);
  root.add(body);
  root.rotation.y = -0.55;
  return { root, body, head, tail, arm, taper, scarf };
}

/** Stars over the town, coming out in the dusk; each one twinkles at its own pace. */
function starField(glow: CanvasTexture): Points<BufferGeometry, PointsMaterial> {
  const random = seededRandom(7);
  const position = new Float32Array(STARS * 3);
  const color = new Float32Array(STARS * 4).fill(1);
  for (let index = 0; index < STARS; index++) {
    position.set([(random() - 0.5) * 34, 4.5 + random() * 16, -8.8], index * 3);
    color[index * 4 + 2] = 1;
    color[index * 4 + 1] = 0.9 + random() * 0.1;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('color', new BufferAttribute(color, 4).setUsage(DynamicDrawUsage));
  const stars = new Points(
    geometry,
    new PointsMaterial({
      size: 0.32,
      map: glow,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  );
  stars.frustumCulled = false;
  return stars;
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.4)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/** A vertical gradient, top to bottom, for the sky and the water. */
function gradientTexture(stops: readonly [number, string][]) {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of stops) g.addColorStop(at, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 256);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}
