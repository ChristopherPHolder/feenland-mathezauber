import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { approach, clamp01, easeOut } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { buildNova, glowTexture, HOOP_Y, Nova } from './star-nova';

const DEG = Math.PI / 180;
/** One star falls, is caught and rises away in this long; the scene loops on this beat. */
export const CATCH_SECONDS = 2.4;
/** Where a star starts its fall, above the net. */
const STAR_TOP = HOOP_Y + 1.7;
const BRIDGE_HALF = 1.8;
/** Each star falls a little to one side, so Nova glides under it to make the catch. */
const LANES = [0.5, -0.45, 0.15, -0.6] as const;
const TICKS = 9;
const STARS = 140;
/** The camera looks down on the bridge from this many degrees up. */
const PITCH = 10;
/**
 * The shared loader centres its "Loading…" pill a little below the middle, with its top about
 * this many pixels under the centre line; the bridge ends there.
 */
const PILL_CLEAR = 52;
/** The outline that must stay in view: the bridge, Nova's hoop and where a star starts. */
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-BRIDGE_HALF - 0.2, -0.28, 0.4),
  new Vector3(BRIDGE_HALF + 0.2, -0.28, 0.4),
  new Vector3(0, HOOP_Y + 0.3, 0),
  new Vector3(-0.6, STAR_TOP + 0.35, 0.3),
  new Vector3(0.6, STAR_TOP + 0.35, 0.3),
];
const CATCH_SPARKS = ['#fff6c8', '#9fe6ff', '#ffffff', '#ffd6f1'] as const;
/** The glitter a star sheds falling and rising, made once so frames allocate nothing. */
const FALL_GLITTER = new Color('#fff3c4');
const RISE_GLITTER = new Color('#bfefff');
const GLITTER_BURST = { speed: 0.35, life: 0.6 } as const;

/**
 * Where a catch stands at time `t`: how far the star has fallen toward the net (null once it is
 * in), how bright the net's flash is (null outside it), and how far the caught star has risen
 * away (null before it leaves). Which catch this is comes back as `catch`.
 */
export function catchPhase(t: number) {
  const index = Math.floor(t / CATCH_SECONDS);
  const into = t / CATCH_SECONDS - index;
  const fall = into < 0.5 ? into / 0.5 : null;
  const flash = into >= 0.5 && into < 0.8 ? (into - 0.5) / 0.3 : null;
  const rise = into >= 0.62 && into < 0.95 ? (into - 0.62) / 0.33 : null;
  return { catch: index, fall, flash, rise };
}

/** Where catch number `index`'s star falls, across the bridge. */
export function starLane(index: number): number {
  return LANES[((index % LANES.length) + LANES.length) % LANES.length]!;
}

/**
 * The Star Catcher's loading scene: Nova stands on her glowing number-line bridge in a sky full
 * of twinkling stars. A star tumbles down off to one side; she glides under it, lifting her
 * net, and catches it with a dip under its weight, a flare of her lantern, a ring of light and
 * a burst of sparkles. The star floats up and away on a trail of glitter while she cheers, and
 * the next one falls. Under calm motion it holds one frame: a star resting in the glowing net.
 */
export class StarLoaderWorld extends Stage implements StateWorld<null> {
  private readonly nova: Nova;
  private readonly star: Sprite;
  private readonly ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly sparks = new ParticleBurst({
    capacity: 160,
    size: 0.14,
    glow: true,
    gravity: -1.6,
  });
  private readonly sky: Points<BufferGeometry, PointsMaterial>;
  private readonly probe = new Vector3();
  private readonly hoop = new Vector3();
  /** The hoop's offset from Nova's feet. */
  private readonly reach = new Vector3();
  private novaX = 0;
  private caught = -1;
  private caughtAt = -10;
  private glitter = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 34 });
    this.fill.color.set('#8590dc');
    this.fill.intensity = 1.3;
    this.sun.color.set('#c6d0ff');
    this.sun.intensity = 1.5;

    this.sky = starField();
    this.scene.add(this.sky, ...nebulae());
    this.buildBridge();

    this.nova = buildNova();
    this.scene.add(this.nova.group);
    this.nova.group.updateMatrixWorld();
    this.nova.hoop.getWorldPosition(this.reach);

    this.star = new Sprite(
      new SpriteMaterial({ map: glowTexture('star'), transparent: true, depthWrite: false }),
    );
    this.star.scale.setScalar(0.55);
    this.ring = new Mesh(
      new RingGeometry(0.27, 0.31, 36),
      new MeshBasicMaterial({
        color: '#fff2b0',
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    this.scene.add(this.star, this.ring, this.sparks);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits in the space above the loader's "Loading…" pill, the bridge just above it.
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
    const look = 1.6;
    camera.position.set(
      0,
      look + Math.sin(PITCH * DEG) * distance,
      Math.cos(PITCH * DEG) * distance,
    );
    camera.lookAt(0, look, 0);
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
    if (this.calm) {
      this.still();
      return;
    }
    const nova = this.nova;
    const { catch: index, fall, flash, rise } = catchPhase(t);
    const into = t / CATCH_SECONDS - index;
    const lane = starLane(index);

    // Nova glides under the falling star, leaning into the move, wings beating faster.
    const before = this.novaX;
    if (fall !== null) this.novaX = approach(this.novaX, lane, 5, dt);
    const speed = Math.abs(this.novaX - before) / Math.max(dt, 1e-3);
    nova.group.position.x = this.novaX;
    nova.body.rotation.z = Math.max(-0.14, Math.min(0.14, (this.novaX - before) * -60));
    nova.wings.forEach((wing, wingIndex) => {
      const side = wing.scale.x < 0 ? -1 : 1;
      const fast = speed > 0.3;
      wing.rotation.y =
        side * (0.5 + Math.sin(t * (fast ? 24 : 8) + (wingIndex % 2) * 0.6) * (fast ? 0.45 : 0.2));
    });
    this.hoop.copy(this.reach).setX(this.reach.x + this.novaX);

    if (fall === null && this.caught !== index) {
      this.caught = index;
      this.caughtAt = t;
      this.catchBurst();
    }
    const sinceCatch = t - this.caughtAt;
    // A dip under the star's weight that springs back, then a happy hop and a wave.
    const give =
      sinceCatch < 0.7 ? Math.exp(-sinceCatch * 6) * Math.sin(sinceCatch * 16) * 0.09 : 0;
    nova.body.scale.set(1 + give, 1 - give, 1 + give);
    const cheer = rise !== null ? Math.sin(rise * Math.PI) : 0;
    nova.body.position.y = Math.sin(t * 2.1) * 0.02 + cheer * 0.12;
    nova.arms[0]!.rotation.z = -0.25 - cheer * 2.4;
    // She lifts the net to meet the star as it comes down.
    const lift = fall !== null ? clamp01((fall - 0.5) / 0.4) : flash !== null ? 1 - flash : 0;
    nova.arms[1]!.rotation.z = 2.55 + lift * 0.12;
    nova.head.rotation.x = -0.12 * (fall ?? 0);

    // The star tumbles down into the net, rests in its glow, then floats up and fades.
    this.star.visible = rise === null || rise < 1;
    this.star.material.rotation = t * (fall !== null ? 2.2 : 0.8);
    const rest = this.probe.set(this.hoop.x, this.hoop.y + 0.12, this.hoop.z + 0.1);
    if (fall !== null) {
      const eased = fall * fall;
      this.star.position.set(
        lane + (rest.x - lane) * eased + Math.sin(fall * Math.PI * 2) * 0.08,
        STAR_TOP + (rest.y - STAR_TOP) * eased,
        rest.z,
      );
      this.star.material.opacity = Math.min(1, fall * 4);
      this.trailGlitter(dt, FALL_GLITTER);
    } else if (rise !== null) {
      const up = easeOut(rise);
      this.star.position.set(rest.x - up * 0.6, rest.y + up * 1.8, rest.z - 0.1);
      this.star.material.opacity = 1 - rise;
      this.trailGlitter(dt, RISE_GLITTER);
    } else {
      this.star.position.copy(rest);
      this.star.material.opacity = 1;
    }
    const squash = sinceCatch < 0.4 ? 1 + Math.sin((sinceCatch / 0.4) * Math.PI) * 0.25 : 1;
    this.star.scale.set(
      0.55 * squash * (rise === null ? 1 : 1 - rise * 0.5),
      (0.55 / squash) * (rise === null ? 1 : 1 - rise * 0.5),
      1,
    );

    // The net flashes and a ring of light spreads when the star drops in.
    this.ring.visible = flash !== null;
    if (flash !== null) {
      this.ring.position.set(this.hoop.x, this.hoop.y, this.hoop.z + 0.12);
      this.ring.scale.setScalar(1 + easeOut(flash) * 3);
      this.ring.material.opacity = 0.7 * (1 - flash) * (1 - flash);
    }
    const flare = sinceCatch < 0.7 ? 1 - sinceCatch / 0.7 : 0;
    nova.lantern.emissiveIntensity = 1.2 + 1.4 * (fall ?? 0) + 3 * flare;
    nova.hoopMaterial.emissiveIntensity = 0.5 + 1.2 * flare;
    nova.light.intensity = nova.lantern.emissiveIntensity * 1.6;
    // A breath of pause between catches keeps the loop from feeling hurried.
    if (into > 0.95) this.star.visible = false;

    this.sparks.update(dt);
    this.twinkle(t);
  }

  /** The catch: a burst of sparkles out of the net in the night sky's colours. */
  private catchBurst() {
    this.probe.copy(this.hoop);
    this.probe.y += 0.1;
    CATCH_SPARKS.forEach((color) =>
      this.sparks.burst(this.probe, color, 7, { speed: 2.4, spread: 0.65, life: 0.8 }),
    );
  }

  /** Glitter shed by the star as it moves, a few sparkles a second. */
  private trailGlitter(dt: number, color: Color) {
    this.glitter += dt * 24;
    while (this.glitter >= 1) {
      this.glitter -= 1;
      this.sparks.burst(this.star.position, color, 1, GLITTER_BURST);
    }
  }

  /** The stars glow up and down, each at its own pace. */
  private twinkle(t: number) {
    const color = this.sky.geometry.getAttribute('color') as BufferAttribute;
    for (let index = 0; index < STARS; index++) {
      const pulse = 0.5 + 0.5 * Math.sin(t * (1 + (index % 7) * 0.35) + index * 2.3);
      color.setW(index, 0.3 + pulse * pulse * 0.7);
    }
    color.needsUpdate = true;
  }

  /** A still frame: a star resting in the glowing net, Nova smiling, the sky at rest. */
  private still() {
    const nova = this.nova;
    nova.group.position.x = 0;
    nova.body.position.y = 0;
    nova.body.rotation.z = 0;
    nova.body.scale.set(1, 1, 1);
    nova.arms[0]!.rotation.z = -0.25;
    nova.arms[1]!.rotation.z = 2.55;
    nova.head.rotation.x = 0;
    this.hoop.copy(this.reach);
    this.star.visible = true;
    this.star.position.set(this.hoop.x, this.hoop.y + 0.12, this.hoop.z + 0.1);
    this.star.material.opacity = 1;
    this.star.material.rotation = 0;
    this.star.scale.setScalar(0.55);
    this.ring.visible = false;
    this.sparks.stop();
    nova.lantern.emissiveIntensity = 2.6;
    nova.light.intensity = 4;
    for (const wing of nova.wings) wing.rotation.y = (wing.scale.x < 0 ? -1 : 1) * 0.5;
    this.twinkle(0);
  }

  /** The glowing bridge: a walkway, its glass top, a gold edge, ticks of the number line, lamps. */
  private buildBridge() {
    const walkway = new Mesh(
      new BoxGeometry(BRIDGE_HALF * 2, 0.24, 0.7),
      new MeshStandardMaterial({ color: '#6d6fa8', roughness: 0.85 }),
    );
    walkway.position.y = -0.12;
    const glass = new Mesh(
      new BoxGeometry(BRIDGE_HALF * 2 - 0.1, 0.03, 0.6),
      new MeshStandardMaterial({
        color: '#bdeaff',
        emissive: '#5fc8ff',
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.85,
      }),
    );
    const gold = new MeshBasicMaterial({ color: '#ffe9a8' });
    const line = new Mesh(new BoxGeometry(BRIDGE_HALF * 2 - 0.2, 0.04, 0.02), gold);
    line.position.set(0, -0.05, 0.36);
    // The number line's ticks along the front edge, the ends and middle a little taller.
    const ticks = new InstancedMesh(new BoxGeometry(0.03, 1, 0.02), gold, TICKS);
    const matrix = new Matrix4();
    for (let index = 0; index < TICKS; index++) {
      const x = -BRIDGE_HALF + 0.1 + (index / (TICKS - 1)) * (BRIDGE_HALF * 2 - 0.2);
      const tall = index === 0 || index === TICKS - 1 || index === (TICKS - 1) / 2 ? 0.16 : 0.09;
      matrix.makeScale(1, tall, 1).setPosition(x, -0.05 - tall / 2, 0.37);
      ticks.setMatrixAt(index, matrix);
    }
    // A glowing lamp on a post at each end.
    const post = new MeshStandardMaterial({ color: '#4b4d86', roughness: 0.7 });
    const lamp = new MeshBasicMaterial({ color: '#fff1b8' });
    const halo = new SpriteMaterial({
      map: glowTexture('spark'),
      color: '#ffe38a',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    for (const side of [-1, 1]) {
      const pole = new Mesh(new BoxGeometry(0.06, 0.5, 0.06), post);
      pole.position.set(side * (BRIDGE_HALF - 0.08), 0.25, 0.25);
      const bulb = new Mesh(new SphereGeometry(0.07, 12, 8), lamp);
      bulb.position.set(side * (BRIDGE_HALF - 0.08), 0.54, 0.25);
      const glow = new Sprite(halo);
      glow.scale.setScalar(0.5);
      glow.position.copy(bulb.position);
      this.scene.add(pole, bulb, glow);
    }
    this.scene.add(walkway, glass, line, ticks);
  }
}

/**
 * The night sky all round the bridge, above and below it: one draw call of stars spread over a
 * wide sheet far behind, so the whole screen is sky whatever its shape.
 */
function starField(): Points<BufferGeometry, PointsMaterial> {
  let seed = 2024;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const position = new Float32Array(STARS * 3);
  const color = new Float32Array(STARS * 4);
  const tints = [
    [1, 1, 1],
    [1, 0.95, 0.8],
    [0.85, 0.9, 1],
    [1, 0.85, 0.95],
  ] as const;
  for (let index = 0; index < STARS; index++) {
    position.set([(random() - 0.5) * 34, -9 + random() * 26, -9], index * 3);
    const tint = tints[index % tints.length]!;
    color.set([tint[0], tint[1], tint[2], 1], index * 4);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('color', new BufferAttribute(color, 4).setUsage(DynamicDrawUsage));
  const stars = new Points(
    geometry,
    new PointsMaterial({
      size: 0.5,
      map: glowTexture('spark'),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  stars.frustumCulled = false;
  return stars;
}

/** Two soft, faint glows of colour far behind the bridge, for depth in the night. */
function nebulae(): Sprite[] {
  const map: CanvasTexture = glowTexture('puff');
  return (
    [
      ['#6f62d8', -4, 4.5, 9],
      ['#3fa8c9', 4.5, -1.5, 8],
    ] as const
  ).map(([color, x, y, size]) => {
    const glow = new Sprite(
      new SpriteMaterial({
        map,
        color,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    glow.position.set(x, y, -8.5);
    glow.scale.setScalar(size);
    return glow;
  });
}
