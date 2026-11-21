import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NoColorSpace,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three';
import {
  bounce,
  clamp01,
  easeOutBack,
  impactSquash,
  smooth,
  Spring,
  squashStretch,
} from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { WallFx } from './wall-fx';
import { BRICK, Brick, brickCentre, BrickLook, lambert } from './wall-models';

const FOV = 38;
/** The camera looks down on the wall by this much (radians). */
const PITCH = 0.2;
/** One full build: drop, sparkle, pop away. */
export const LOOP = 4.6;
/** Seconds between one brick and the next starting to fall. */
const STAGGER = 0.3;
/** Seconds a brick takes to fall and bounce to rest. */
const FALL = 0.55;
/** How far above its place a brick starts falling. */
const DROP = 3.2;
/** The first brick is already falling, so something lands within the first moments. */
const HEAD_START = 0.32;
/** When the golden top brick starts to shine. */
const SHINE = 5 * STAGGER + FALL;
/** When the bricks start popping away, top first, ready for the next build. */
const CLEAR = 3.65;
const POP = 0.22;
/** The share of the fall at which a brick first touches down (where `bounce` reaches 1). */
const TOUCH = 1 / 2.75;
/** The fairy darts to the top brick this long before it shines, and home again after. */
const TRIP = { out: 0.45, stay: 0.75, back: 0.6 };
const WAND = new Vector3(0.55, 0.32, 0.1);
const GOLD_GLOW = new Color('#ffb300');

/**
 * A little number wall: bottom row given, middle row worked out, the top brick golden, just
 * like a finished wall in the game. Each brick is the sum of the two below it.
 */
const PLAN: readonly { row: number; col: number; text: string; look: BrickLook }[] = [
  { row: 0, col: 0, text: '2', look: 'given' },
  { row: 0, col: 1, text: '3', look: 'given' },
  { row: 0, col: 2, text: '4', look: 'given' },
  { row: 1, col: 0, text: '5', look: 'filled' },
  { row: 1, col: 1, text: '7', look: 'filled' },
  { row: 2, col: 0, text: '12', look: 'golden' },
];

/** When brick `index` starts to fall, on the loop's clock. */
export function dropStart(index: number): number {
  return index * STAGGER - HEAD_START;
}

/** When brick `index` first touches down on its place. */
export function landTime(index: number): number {
  return dropStart(index) + FALL * TOUCH;
}

/** How far a brick sits above its place (0 resting, 1 at the top of its fall) at loop time `t`. */
export function dropHeight(index: number, t: number): number {
  return 1 - bounce((t - dropStart(index)) / FALL);
}

/** Its size while the wall clears away, top brick first: 1 standing, 0 gone. */
export function popScale(index: number, t: number): number {
  const order = PLAN.length - 1 - index;
  const k = clamp01((t - CLEAR - order * 0.07) / POP);
  return 1 - k * k;
}

/**
 * How much of the fairy's trip to the top brick is done at loop time `t`: 0 at home, 1 beside
 * the brick. She sets off so she arrives just as it shines, waits while it does, and flies home.
 */
export function fairyTrip(t: number): number {
  const start = SHINE - TRIP.out;
  if (t < start) return 0;
  if (t < SHINE) return smooth((t - start) / TRIP.out);
  if (t < SHINE + TRIP.stay) return 1;
  return 1 - smooth((t - SHINE - TRIP.stay) / TRIP.back);
}

/** Half the width the wall needs, plinth and shadow included. */
const HALF_WIDTH = 3.1;
/** The wall's lowest and highest points in the frame: its shadow up to the top sparkles. */
const BOTTOM = -0.3;
const TOP = 4.3;
/**
 * The loader's "Loading…" pill sits just below the middle of the screen, so the wall stands in
 * the band above it: from a small margin at the top down to this many pixels below the middle.
 */
const PILL_CLEARANCE = 56;

/**
 * How far back the camera stands and where it looks so the wall fills the band above the
 * loader's pill on a `width` x `height` pixel canvas, at any shape from phone to landscape iPad.
 */
export function wallFraming(width: number, height: number): { distance: number; lookY: number } {
  const tan = Math.tan(((FOV / 2) * Math.PI) / 180);
  const top = height * 0.08;
  const bottom = Math.min(height * 0.94, height / 2 + PILL_CLEARANCE);
  const band = bottom - top;
  // Pixels per world unit at the wall is height / (2 * distance * tan).
  const distance = Math.max(
    ((TOP - BOTTOM) * height) / (2 * tan * band),
    (2 * HALF_WIDTH * height) / (2 * tan * width * 0.9),
  );
  const scale = height / (2 * distance * tan);
  const centre = (top + bottom) / 2;
  return { distance, lookY: (TOP + BOTTOM) / 2 - (height / 2 - centre) / scale };
}

interface LoaderBrick {
  readonly brick: Brick;
  readonly rest: number;
  /** Gives under a brick landing on top and springs back. */
  readonly give: Spring;
  landed: boolean;
}

/**
 * The loading scene for the number wall: the game's own clay bricks drop one by one onto their
 * stone plinth in the meadow, land with a squash and a puff of dust, the bricks underneath give
 * a little, and each number pops onto its brick as it lands. The fairy darts over and taps the
 * top brick, which turns golden and sparkles; then the bricks pop away and the wall builds
 * again. Under calm motion it holds the finished wall with the fairy beside it, still.
 */
export class WallLoaderWorld extends Stage implements StateWorld<null> {
  private readonly wall = new Group();
  private readonly bricks: LoaderBrick[] = [];
  private readonly fx = new WallFx();
  private readonly fairy: Sprite;
  private readonly fairyHome = new Vector3(-2.05, 3.05, 0.9);
  private readonly fairyTo = new Vector3(-0.95, 3.25, 0.95);
  private readonly at = new Vector3();
  private readonly tan = Math.tan((FOV * Math.PI) / 360);
  private loopIndex = -1;
  private shoneLoop = -1;
  private sparkleClock = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: FOV });
    this.sun.position.set(-5, 12, 9);
    this.sun.intensity = 2.1;
    this.fill.intensity = 1.5;

    for (const { row, col, text, look } of PLAN) {
      const brick = new Brick(row, col);
      brick.setLook(look, text);
      brick.root.position.copy(brickCentre(row, col, 3));
      this.wall.add(brick.root);
      this.bricks.push({
        brick,
        rest: brick.root.position.y,
        give: new Spring(1, { frequency: 4, damping: 0.35 }),
        landed: false,
      });
    }

    const plinth = new Mesh(
      new BoxGeometry(3 * BRICK.w + 2 * BRICK.gap + 0.5, BRICK.base, BRICK.d + 0.4),
      lambert('#a99f92', { flatShading: true }),
    );
    plinth.position.y = BRICK.base / 2;
    const shadow = new Mesh(
      new CircleGeometry(1, 24),
      new MeshBasicMaterial({
        color: '#1d2a4a',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(3, 1, 1);
    shadow.position.y = 0.002;
    this.wall.add(meadow(), shadow, plinth);

    // The game's fairy, painted, the same picture that flies round the castle wall.
    const texture = new TextureLoader().load('/images/fairy-defense/fairy.webp');
    texture.colorSpace = SRGBColorSpace;
    this.fairy = new Sprite(new SpriteMaterial({ map: texture, transparent: true }));
    this.fairy.scale.set(1.8, 1.2, 1);
    this.fairy.renderOrder = 5;
    this.wall.add(this.fairy, this.fx.points);
    this.scene.add(this.wall);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    const { distance, lookY } = wallFraming(this.width, this.height);
    this.camera.position.set(0, lookY + Math.sin(PITCH) * distance, Math.cos(PITCH) * distance);
    this.camera.lookAt(0, lookY, 0);
    super.layout(aspect);
  }

  protected update(dt: number, elapsed: number) {
    // The stage lowers the pixel ratio on slow frames, so the sparkles' size follows it.
    this.fx.setScale((this.height * this.renderer.getPixelRatio()) / (2 * this.tan));
    if (this.calm) {
      this.still();
      return;
    }
    // The clock runs a little ahead so the first brick is already falling as the scene appears.
    const t = ((elapsed + HEAD_START) % LOOP) - HEAD_START;
    const loop = Math.floor((elapsed + HEAD_START) / LOOP);
    if (loop !== this.loopIndex) {
      this.loopIndex = loop;
      for (const entry of this.bricks) entry.landed = false;
    }

    this.bricks.forEach((entry, index) => {
      const { brick, rest, give } = entry;
      const landAt = landTime(index);
      if (!entry.landed && t >= landAt) {
        entry.landed = true;
        this.land(index);
      }
      const lift = dropHeight(index, t);
      const scale = popScale(index, t);
      // A little hop as it pops away.
      brick.root.position.y = rest + lift * DROP + (1 - scale) * 0.5;
      brick.root.visible = t >= dropStart(index) && scale > 0.01;
      // It falls stretched a touch, squashes as it lands and springs back; bricks below give.
      const falling = t < landAt ? 1.06 : impactSquash(t, landAt, 0.18, 0.45);
      squashStretch(falling * give.step(dt), brick.block.scale);
      brick.block.scale.multiplyScalar(scale);
      brick.block.rotation.z = t < landAt ? Math.sin((t - dropStart(index)) * 9 + index) * 0.05 : 0;
      // The number pops onto the brick once it has landed, never while it falls.
      const shown = t < landAt ? 0 : easeOutBack((t - landAt) / 0.3);
      brick.face.scale.setScalar(Math.max(0.001, shown));
    });

    // The top brick shines gold once the fairy taps it, and fades back before it pops away.
    const top = this.bricks[this.bricks.length - 1]!;
    const glow = smooth((t - SHINE) / 0.3) * (1 - smooth((t - CLEAR + 0.2) / 0.3));
    top.brick.glowTo(GOLD_GLOW, glow * (0.25 + 0.12 * Math.sin((t - SHINE) * 9)));
    top.brick.shine(glow * 0.75);
    top.brick.block.rotation.z = Math.sin(clamp01((t - SHINE) / 0.6) * Math.PI * 2) * 0.06;
    if (t >= SHINE && this.shoneLoop !== loop) {
      // The tap: a fountain of sparkles from the golden brick.
      this.shoneLoop = loop;
      const at = top.brick.root.position;
      this.fx.rise(at.x, at.y, BRICK.d / 2, BRICK.w, 12);
      this.fx.sprinkle(this.at.set(at.x, at.y + 0.3, BRICK.d / 2 + 0.2), 'party', 14);
    }

    this.flyFairy(t, elapsed, dt);
    this.fx.update(dt);
  }

  /** Brick `index` touches down: a puff of dust, and the two bricks under it give a little. */
  private land(index: number) {
    const { brick } = this.bricks[index]!;
    this.at.copy(brick.root.position);
    this.at.y = brick.root.position.y - BRICK.h / 2;
    this.fx.dust(this.at, brick.row === 0 ? 10 : 6, '#efe3cc', 1.3, brick.row === 0 ? 1 : 0.6);
    for (const below of this.bricks) {
      const { row, col } = below.brick;
      if (row === brick.row - 1 && (col === brick.col || col === brick.col + 1))
        below.give.kick(-1.6);
    }
  }

  /** The fairy bobs beside the wall, darts to the top brick to tap it and sprinkles gold. */
  private flyFairy(t: number, elapsed: number, dt: number) {
    const trip = fairyTrip(t);
    this.at.lerpVectors(this.fairyHome, this.fairyTo, trip);
    // A small arc up and over on the way there and back.
    this.at.y += Math.sin(trip * Math.PI) * 0.35 * (trip < 1 ? 1 : 0);
    this.fairy.position.copy(this.at).setY(this.at.y + Math.sin(elapsed * 2.4) * 0.09);
    this.fairy.material.rotation =
      Math.sin(elapsed * 1.7) * 0.06 - (trip > 0 && trip < 1 ? 0.12 : 0);

    this.sparkleClock -= dt;
    if (this.sparkleClock > 0) return;
    const wand = this.at.copy(this.fairy.position).add(WAND);
    if (trip === 1 && t >= SHINE) {
      this.fx.sprinkle(wand, 'gold', 3);
      this.sparkleClock = 0.05;
    } else {
      this.fx.sprinkle(wand, 'gold', 1);
      this.sparkleClock = 0.22;
    }
  }

  /** The finished wall, golden on top, with the fairy beside it and nothing moving. */
  private still() {
    for (const { brick, rest } of this.bricks) {
      brick.root.position.y = rest;
      brick.root.visible = true;
      brick.block.scale.set(1, 1, 1);
      brick.block.rotation.z = 0;
      brick.face.scale.setScalar(1);
    }
    const top = this.bricks[this.bricks.length - 1]!.brick;
    top.glowTo(GOLD_GLOW, 0.25);
    top.shine(0.6);
    this.fairy.position.copy(this.fairyHome);
    this.fairy.material.rotation = 0;
  }

  override dispose() {
    for (const { brick } of this.bricks) brick.dispose();
    super.dispose();
  }
}

/** Grass tufts in front of and round the wall: x, z, size. */
const TUFTS: readonly [number, number, number][] = Array.from({ length: 44 }, (_, index) => {
  const z = -1.6 + ((index * 0.43) % 1) * 12;
  const across = ((index * 0.618) % 1) * 2 - 1;
  const x = across * (3.2 + z * 0.4);
  // Keep the plinth's front clear.
  return [Math.abs(x) < 2.8 && z < 1.2 ? x + Math.sign(x || 1) * 2.8 : x, z, 0.7 + z * 0.05];
});
const FLOWERS = ['#ff8fb8', '#ffffff', '#ffd23f', '#c9a2ff'];

/**
 * The meadow the wall stands in, fading into the loader's sky at its rim, with tufts of grass
 * and little flowers, so the ground runs on down the screen under the loader's pill.
 */
function meadow(): Group {
  const group = new Group();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, '#fff');
    fade.addColorStop(0.6, '#ddd');
    fade.addColorStop(1, '#000');
    context.fillStyle = fade;
    context.fillRect(0, 0, 64, 64);
  }
  const alpha = new CanvasTexture(canvas);
  alpha.colorSpace = NoColorSpace;
  const ground = new Mesh(
    new CircleGeometry(1, 48),
    new MeshLambertMaterial({
      color: '#9bd67c',
      alphaMap: alpha,
      transparent: true,
      depthWrite: false,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.01, 5);
  ground.scale.set(12, 12, 1);
  group.add(ground);

  const matrix = new Matrix4();
  const tint = new Color();
  const tufts = new InstancedMesh(
    new ConeGeometry(0.06, 0.36, 4).translate(0, 0.18, 0),
    new MeshLambertMaterial({ color: '#5fae55' }),
    TUFTS.length * 3,
  );
  const flowers = new InstancedMesh(
    new CircleGeometry(0.09, 6).rotateX(-Math.PI / 2 + 0.6),
    new MeshBasicMaterial({ color: '#ffffff' }),
    TUFTS.length,
  );
  const scale = new Vector3();
  TUFTS.forEach(([x, z, size], index) => {
    for (let blade = 0; blade < 3; blade++) {
      matrix
        .makeRotationZ((blade - 1) * 0.4)
        .scale(scale.set(size, size * (1 - Math.abs(blade - 1) * 0.3), size))
        .setPosition(x + (blade - 1) * 0.05 * size, 0, z);
      tufts.setMatrixAt(index * 3 + blade, matrix);
    }
    matrix.makeScale(size, size, size).setPosition(x + 0.18 * size, 0.3 * size, z + 0.05);
    flowers.setMatrixAt(index, matrix);
    flowers.setColorAt(index, tint.set(FLOWERS[index % FLOWERS.length]!));
  });
  group.add(tufts, flowers);
  return group;
}
