import {
  Color,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { SkyDragon } from '../../shared/three/sky-dragon';
import { Kit } from '../../shared/three/toy-kit';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { TextLabel } from '../../shared/three/labels';
import {
  approach,
  clamp01,
  EventCounter,
  easeOut,
  easeOutBack,
  shake,
  smooth,
} from '../../shared/three/motion';
import { BrickId, sameBrick } from './number-wall';
import { WallExtras } from './wall-extras';
import { BRICKS_EVENT, BrickRect, hasBrick, WallFrame } from './wall-frame';
import {
  Brick,
  BRICK,
  brickCentre,
  BrickLook,
  Castle,
  crackTexture,
  heartGeometry,
  Scenery,
} from './wall-models';
import { WallFx } from './wall-fx';
import {
  DROP_END,
  DROP_LAND,
  DropPose,
  dropPose,
  numberGlow,
  numberScale,
  RIPPLE_COL,
  RIPPLE_ROW,
  rippleGlow,
  rippleHop,
  settleDip,
  SWAP,
  swapPose,
  WOBBLE,
  WobblePose,
  wobblePose,
  wobbleTint,
} from './wall-motion';
import { Troll } from './wall-troll-model';
import { wallCameraFrame, WALL_FOV as FOV, WALL_PITCH as PITCH } from './wall-camera';

/** Seconds from the start of a bonk to the club hitting the wall. */
const IMPACT = 0.42;
const SWOOP = 2.6;
/** How far a neighbour sinks when a brick lands on or beside it, in world units. */
const SETTLE = 0.07;
/** Seconds the rising sparkles keep coming after a wall is finished. */
const CELEBRATE = 2.6;
const MISS_RED = new Color('#ff4d5e');
const PINK_GLOW = new Color('#ff3d8b');
const VIOLET_GLOW = new Color('#8a3df5');
const BLUE_GLOW = new Color('#1a8cff');
const PAIR_GLOW = new Color('#ffbf1f');
const GOLD_GLOW = new Color('#ffcf3a');
const DANGER_SKY = new Color('#ffc7a6');
const WHITE = new Color('#ffffff');
const GEM_COLORS = ['#41c7ff', '#ff5fa8', '#a774ff'];

interface Trip {
  readonly start: number;
  /** Where the dragon hovers, and what it breathes its stars at. */
  readonly to: Vector3;
  readonly at: Vector3;
  readonly cast: boolean;
}

interface Drop {
  readonly row: number;
  readonly col: number;
  readonly at: number;
}

/**
 * The castle wall in 3D: chunky bricks with their numbers, two towers on a meadow, the dragon
 * that helps and the troll who marches down the road to bonk the wall. It only draws the
 * `WallFrame` it is given; the page decides everything.
 *
 * A right answer drops the brick in with weight: it gathers itself in the air, falls, squashes
 * on landing in a puff of dust while its neighbours settle, and its number lights up. A row
 * that is done lights up from left to right; a finished wall lights up row by row from the
 * bottom, glows, and sends sparkles up while the dragon loops and the troll reacts.
 */
export class WallWorld extends Stage implements StateWorld<WallFrame> {
  private frame?: WallFrame;
  private readonly scenery = new Scenery();
  private castle?: Castle;
  private castleKey = '';
  private readonly wallGroup = new Group();
  private bricks: Brick[] = [];
  /** Bricks top row first, the order they tumble in when the troll knocks the wall down. */
  private tumbleOrder: Brick[] = [];
  private readonly troll = new Troll();
  private readonly kit = new Kit();
  private readonly dragon = new SkyDragon(this.kit);
  private readonly dragonHome = new Vector3();
  private readonly dragonGoal = new Vector3();
  private readonly dragonLook = new Vector3();
  private dragonHere = false;
  private looped = false;
  private trip?: Trip;
  private readonly fx = new WallFx();
  private readonly glow = new PointLight('#ffd27a', 0, 14, 1.6);
  private readonly sky = new HemisphereLight('#e4f4ff', '#7fbf63', 0.9);
  private readonly extras = new WallExtras();
  private readonly bubble = new Group();
  private readonly heart: Mesh;
  private readonly halves: Mesh[];
  private readonly gems: Mesh[] = [];
  private readonly zzz: Sprite[] = [];
  private cracks: Mesh[] = [];

  private readonly placed = new EventCounter();
  private readonly misses = new EventCounter();
  private readonly bonks = new EventCounter();
  private readonly casts = new EventCounter();
  private readonly swaps = new EventCounter();
  private swapAt = -10;
  /** The sums over two swapped bricks wait until both have landed. */
  private sumsWait = false;
  /** Bricks over the loose ones whose number has just changed, which light up. */
  private changed: Brick[] = [];
  private build = -1;
  private buildAt = -10;
  private readonly dropAt = new Map<string, number>();
  private lastDrop?: Drop;
  private rowRipple?: { readonly row: number; readonly at: number };
  private missAt = -10;
  private bonkAt = -10;
  private castAt = -10;
  private builtAt = -10;
  private crumbleAt = -10;
  private wasBuilt = false;
  private wasCrumbled = false;
  private wasAsleep = false;
  private danger = 0;
  private trollShown = 0;
  private trollPhase = 0;
  private sparkleClock = 0;
  private riseClock = 0;

  private aspect = 1;
  private restDistance = 12;
  private lookX = 0;
  private lookY = 2;
  private rectsDirty = true;
  private lastRects = '';
  private readonly pose: DropPose = { y: 0, z: 0, scaleY: 1, scaleXZ: 1, tilt: 0 };
  private readonly wobble: WobblePose = { x: 0, y: 0, z: 0, roll: 0 };
  private readonly at = new Vector3();
  private readonly heartOrigin = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { shadows: true, fov: FOV, background: '#bfe6f8', shadowSoftness: 3 });
    this.sun.position.set(-5, 12, 9);
    this.sun.intensity = 2;
    // A sky-and-meadow light under the sun: soft blue from above, green bounced from the grass.
    this.fill.intensity = 0.75;
    this.scene.fog = new Fog('#d6eef8', 26, 80);
    const shadow = this.sun.shadow.camera;
    shadow.left = -9;
    shadow.right = 9;
    shadow.top = 9;
    shadow.bottom = -6;
    shadow.far = 40;
    this.glow.position.set(0, 2.5, 3.2);
    this.scene.add(
      this.sky,
      this.glow,
      this.scenery.group,
      this.wallGroup,
      this.troll.root,
      this.fx,
    );
    this.troll.root.scale.setScalar(0.92);

    this.dragon.root.scale.setScalar(DRAGON_SCALE);
    this.scene.add(this.dragon.root);

    this.wallGroup.add(this.extras.group);

    const bubbleSkin = new Mesh(
      new SphereGeometry(1.45, 22, 14),
      new MeshLambertMaterial({
        color: '#a8dcff',
        emissive: new Color('#2c6fd0'),
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      }),
    );
    this.bubble.add(bubbleSkin);
    const ice = new MeshBasicMaterial({ color: '#e6f6ff' });
    const flake = new OctahedronGeometry(0.09);
    for (let i = 0; i < 8; i++) {
      const bit = new Mesh(flake, ice);
      const angle = (i / 8) * Math.PI * 2;
      bit.position.set(Math.cos(angle) * 1.5, ((i % 3) - 1) * 0.6, Math.sin(angle) * 1.5);
      this.bubble.add(bit);
    }
    this.bubble.visible = false;
    this.scene.add(this.bubble);

    const red = new MeshBasicMaterial({ color: '#e8344e', side: DoubleSide, transparent: true });
    this.heart = new Mesh(heartGeometry('whole'), red);
    this.halves = (['left', 'right'] as const).map(
      (half) => new Mesh(heartGeometry(half), red.clone()),
    );
    for (const piece of [this.heart, ...this.halves]) {
      piece.visible = false;
      piece.renderOrder = 6;
      this.scene.add(piece);
    }

    const gem = new OctahedronGeometry(0.3);
    for (const color of GEM_COLORS) {
      const mesh = new Mesh(
        gem,
        new MeshLambertMaterial({ color, emissive: new Color(color).multiplyScalar(0.45) }),
      );
      mesh.scale.y = 1.35;
      mesh.visible = false;
      this.gems.push(mesh);
      this.scene.add(mesh);
    }

    const z = new TextLabel('z', { ink: '#3d4f86', width: 96, height: 96 });
    for (let i = 0; i < 3; i++) {
      const sprite = new Sprite(new SpriteMaterial({ map: z.texture, transparent: true }));
      sprite.visible = false;
      this.zzz.push(sprite);
      this.scene.add(sprite);
    }
  }

  setState(frame: WallFrame) {
    const t = this.elapsed;
    // The frame goes in first: restacking frames the camera on this wall's rows, not the last.
    this.frame = frame;
    if (frame.build !== this.build) this.restack(frame, t);

    if (this.placed.take(frame.placed) && frame.justFilled) {
      const id = frame.justFilled;
      const twins = frame.marks?.twins ?? [];
      for (const brick of hasBrick(twins, id) ? twins : [id]) this.dropAt.set(keyOf(brick), t);
      this.lastDrop = { row: id.row, col: id.col, at: t };
      if (!frame.built && rowDone(frame, id.row)) this.rowRipple = { row: id.row, at: t };
      const brick = this.brickAt(id);
      if (brick) {
        const to = brick.root.position.clone().add(new Vector3(-0.85, 0.95, 0.75));
        this.trip = { start: t, to, at: brick.root.position.clone(), cast: false };
      }
    }
    if (this.misses.take(frame.misses)) this.missAt = t;
    if (this.bonks.take(frame.bonks)) this.bonkAt = t;
    if (this.casts.take(frame.casts)) {
      this.castAt = t;
      const head = this.troll.root.position.clone().add(new Vector3(-1.1, 2.4, 0.4));
      const at = this.troll.root.position.clone().setY(1.2);
      this.trip = { start: t, to: head, at, cast: true };
    }
    if (this.swaps.take(frame.swaps)) {
      this.swapAt = t;
      this.changed = [];
      this.sumsWait = !this.calm;
    }
    // The celebration starts when the last brick lands, not when it is typed.
    if (frame.built && !this.wasBuilt)
      this.builtAt = t + (this.lastDrop ? DROP_LAND : this.sumsWait ? SWAP + 0.25 : 0);
    if (frame.crumbled && !this.wasCrumbled) this.crumbleAt = t + IMPACT;
    if (frame.trollAsleep && !this.wasAsleep && this.castAt < t - 0.1) this.castAt = t;
    this.wasBuilt = frame.built;
    this.wasCrumbled = frame.crumbled;
    this.wasAsleep = frame.trollAsleep;

    this.paintBricks(frame);
    const wish = frame.marks?.wish;
    this.extras.place(
      this.bricks,
      frame.marks,
      wish === undefined ? '' : String(wish),
      !frame.crumbled && (!frame.built || !!frame.marks?.times),
    );
    this.castle?.pennants.forEach((pennant, index) => {
      pennant.visible = index < frame.wallsDone;
    });
    if (this.castle) this.castle.flag.visible = frame.wallsDone >= frame.total;
  }

  private paintBricks(frame: WallFrame) {
    for (const brick of this.bricks) {
      const { look, text } = lookOf(frame, brick);
      // A wrong brick that was tapped falls to dust, and its gap is there to fill.
      if (brick.look !== 'selected' && look === 'selected' && brick.text !== '?' && text === '?')
        this.fx.dust(this.at.copy(brick.root.position).setZ(BRICK.d / 2), 14, '#d9c9a8', 1.2);
      const sum = !!frame.marks?.wish && brick.row > 0;
      if (sum && this.sumsWait) continue;
      if (sum && brick.text && brick.text !== text) this.changed.push(brick);
      brick.setLook(look, text);
    }
  }

  /** A new wall: builds the castle for its size and stacks fresh bricks that pop in. */
  private restack(frame: WallFrame, t: number) {
    this.build = frame.build;
    this.buildAt = t;
    this.dropAt.clear();
    this.lastDrop = undefined;
    this.rowRipple = undefined;
    this.crumbleAt = -10;
    this.builtAt = -10;
    this.swapAt = -10;
    this.sumsWait = false;
    this.changed = [];
    this.extras.release();
    this.wasCrumbled = frame.crumbled;
    this.wasBuilt = frame.built;
    const bottom = frame.rows[0]?.length ?? 2;
    const key = `${bottom}x${frame.rows.length}`;
    if (key !== this.castleKey) {
      if (this.castle) {
        this.scene.remove(this.castle.group);
        disposeGroup(this.castle.group);
      }
      this.castle = new Castle(bottom, frame.rows.length);
      this.castleKey = key;
      this.scene.add(this.castle.group);
      this.trollShown = 0;
    }
    for (const brick of this.bricks) {
      this.wallGroup.remove(brick.root);
      brick.dispose();
    }
    for (const crack of this.cracks) {
      crack.removeFromParent();
      crack.geometry.dispose();
      if (crack.material instanceof MeshBasicMaterial) {
        crack.material.map?.dispose();
        crack.material.dispose();
      }
    }
    this.cracks = [];
    this.bricks = frame.rows.flatMap((row, rowIndex) =>
      row.map((_, col) => {
        const brick = new Brick(rowIndex, col);
        brick.root.position.copy(brickCentre(rowIndex, col, bottom));
        this.wallGroup.add(brick.root);
        return brick;
      }),
    );
    this.tumbleOrder = [...this.bricks].sort((a, b) => b.row - a.row || a.col - b.col);
    const top = BRICK.base + frame.rows.length * BRICK.rise;
    this.dragonHome.set(-(this.castle!.halfWidth + 0.15), top + 0.15, 1.1);
    if (!this.dragonHere) this.dragon.place(this.dragonHome, HOVER_YAW);
    this.dragonHere = true;
    this.frameCamera();
  }

  private brickAt(id: BrickId): Brick | undefined {
    return this.bricks.find((brick) => brick.row === id.row && brick.col === id.col);
  }

  protected override layout(aspect: number) {
    this.aspect = aspect;
    this.frameCamera();
  }

  /** Keep the camera and the brick input projections on the same framing. */
  private frameCamera() {
    const castle = this.castle;
    const half = castle?.halfWidth ?? 1.6;
    const framing = wallCameraFrame(
      this.width,
      this.height,
      this.frame?.rows.length ?? 2,
      half,
      castle?.towerX ?? half + 1.95,
      castle?.towerTop ?? 3.2,
    );
    this.restDistance = framing.distance;
    this.lookX = framing.lookX;
    this.lookY = framing.lookY;
    this.placeCamera(this.camera, 0, 1);
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    this.rectsDirty = true;
  }

  private placeCamera(camera: PerspectiveCamera, orbit: number, dolly: number, lift = 0) {
    const distance = this.restDistance * dolly;
    camera.position.set(
      this.lookX + Math.sin(orbit) * distance * Math.cos(PITCH),
      this.lookY + distance * Math.sin(PITCH) + lift,
      Math.cos(orbit) * distance * Math.cos(PITCH),
    );
    camera.lookAt(this.lookX, this.lookY + lift * 0.5, 0);
  }

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame) return;
    const calm = this.calm;
    this.updateScenery(dt, t, calm);

    const troll = frame.troll;
    const threatened = troll !== undefined && troll > 0.7 && !frame.trollAsleep && !frame.built;
    this.danger = approach(this.danger, threatened || frame.crumbled ? 1 : 0, 2, dt);
    this.scenery.sky.material.color.copy(WHITE).lerp(DANGER_SKY, this.danger);
    this.scenery.sunGlow.scale.setScalar(1 + this.danger * 0.35 + (calm ? 0 : Math.sin(t) * 0.04));

    this.wallGroup.position.x = shake(t, this.bonkAt + IMPACT, 0.6, 0.16);
    if (this.sumsWait && t >= this.swapAt + SWAP) {
      this.sumsWait = false;
      this.changed = [];
      this.paintBricks(frame);
    }
    this.updateBricks(frame, t, calm);
    this.extras.sway(t, calm);
    this.updateCelebration(frame, dt, t, calm);
    this.updateCracks(frame, t);
    this.updateTroll(frame, dt, t, calm);
    this.updateDragon(frame, dt, t, calm);
    this.updateHeart(t);
    this.updateGems(frame, t);
    this.fx.update(dt);

    const age = t - this.builtAt;
    const swoop =
      !calm && frame.built && age >= 0 && age < SWOOP ? Math.sin((Math.PI * age) / SWOOP) : 0;
    // The wall already fills the box, so the victory swoop circles and eases back a touch
    // instead of diving in: the top brick and the plinth stay in view.
    this.placeCamera(this.camera, swoop * 0.38, 1 + swoop * 0.08, swoop * 0.25);

    if (this.rectsDirty) this.sendRects();
  }

  /** Idle life: drifting clouds, grass and trees in the breeze, birds, fluttering bunting. */
  private updateScenery(dt: number, t: number, calm: boolean) {
    const { scenery } = this;
    if (calm) return;
    for (const cloud of scenery.clouds) {
      cloud.position.x += dt * 0.35;
      if (cloud.position.x > 30) cloud.position.x = -30;
    }
    scenery.wind.value = t;
    scenery.trees.forEach((tree, index) => {
      tree.rotation.z = Math.sin(t * 0.9 + index * 1.3) * 0.025;
      tree.rotation.x = Math.sin(t * 0.7 + index) * 0.015;
    });
    scenery.birds.update(t, false);
    const castle = this.castle;
    if (!castle) return;
    castle.pennants.forEach((pennant, index) => {
      pennant.rotation.x = Math.sin(t * 2.6 + index * 0.9) * 0.35;
    });
    const cloth = castle.flag.children[1];
    if (cloth) cloth.rotation.y = Math.sin(t * 3.1) * 0.25;
  }

  private updateBricks(frame: WallFrame, t: number, calm: boolean) {
    const pulse = calm ? 0.7 : 0.5 + 0.5 * Math.sin(t * 4.2);
    const { picked = [], shaking = [], lit = [], taps } = frame.marks ?? {};
    const swapped = t - this.swapAt;
    const pose = this.pose;
    const drop = this.lastDrop;
    const rowRipple = this.rowRipple;
    const built = frame.built;
    const builtAge = t - this.builtAt;
    const miss = t - this.missAt;
    for (const brick of this.bricks) {
      const { block } = brick;
      // Pop in row by row when a wall goes up.
      const rise = clamp01((t - this.buildAt - brick.row * 0.12 - brick.col * 0.04) / 0.45);
      // Calm motion skips the pop: the wall is simply there.
      const grow = calm ? 1 : easeOutBack(rise);
      block.position.set(0, 0, 0);
      block.rotation.set(0, 0, 0);
      block.scale.setScalar(grow);
      brick.face.scale.setScalar(1);
      let shine = 0;

      const dropped = this.dropAt.get(keyOf(brick));
      if (dropped !== undefined && t - dropped < DROP_END + 1.6) {
        const age = t - dropped;
        dropPose(age, pose, calm);
        block.position.set(0, pose.y, pose.z);
        block.rotation.x = pose.tilt;
        block.scale.set(pose.scaleXZ, pose.scaleY, pose.scaleXZ);
        brick.face.scale.setScalar(Math.max(0.001, numberScale(age, calm)));
        shine = numberGlow(age);
        if (age >= DROP_LAND && !block.userData['puffed']) {
          block.userData['puffed'] = true;
          const centre = brick.root.position;
          // On the plinth the dust rolls out in front; on other bricks it stays a small puff
          // along the joint, so it never covers the numbers below for long.
          const onGround = brick.row === 0;
          this.at.set(centre.x, centre.y - BRICK.h / 2, centre.z + BRICK.d / 2 - 0.1);
          this.fx.dust(this.at, calm ? 4 : onGround ? 12 : 8, '#efe3cc', 1.3, onGround ? 1 : 0.6);
        }
      } else if (drop && !calm) {
        // Its neighbours take the weight: the bricks under it most, beside it a little.
        const weight = settleWeight(brick, drop);
        if (weight) {
          const dip = settleDip(t - drop.at - DROP_LAND) * SETTLE * weight;
          block.position.y += dip;
          block.scale.y *= 1 + dip * 0.6;
        }
      }

      const isSelected = hasBrick(picked, brick);
      const missing = miss >= 0 && miss < WOBBLE && !built && hasBrick(shaking, brick);
      if (brick.row === 0 && frame.swap && swapped < SWAP) {
        // Loose bricks change places: each comes flying from where the other one lay.
        const at = frame.swap.indexOf(brick.col);
        const from = at < 0 ? 0 : (frame.swap[1 - at]! - brick.col) * (BRICK.w + BRICK.gap);
        const { x, y, z } = swapPose(swapped, from, calm);
        block.position.set(x, y, z);
      } else if (isSelected && taps === 'bottom') {
        // Picked up: it slides out towards us and waits for the other brick.
        block.position.set(0, 0.16 + (calm ? 0 : 0.03 * Math.sin(t * 5)), 0.6);
        block.rotation.x = -0.08;
      }
      if (this.changed.includes(brick)) {
        const flash = rippleGlow(swapped - (calm ? 0 : SWAP), (brick.row - 1) * 0.12, 0);
        shine = Math.max(shine, flash);
        if (!calm) brick.face.scale.setScalar(1 + 0.25 * flash);
      }
      if (missing) {
        // A wrong answer: the brick won't fit. It slides out, wobbles and slides back in,
        // the same way for any wrong number, so it never points at the right one.
        wobblePose(miss, this.wobble, calm);
        block.position.x += this.wobble.x;
        block.position.y += this.wobble.y;
        block.position.z += this.wobble.z;
        block.rotation.z = this.wobble.roll;
      }
      const inPair = hasBrick(lit, brick);

      if (built) {
        // The finished wall lights up from the bottom row up, each brick hopping as the light
        // passes, and keeps a warm shimmering glow.
        const delay = brick.row * RIPPLE_ROW + brick.col * RIPPLE_COL;
        const glow = 0.8 * rippleGlow(builtAge, delay, 0.3);
        const shimmer = calm ? 0 : 0.07 * Math.sin(t * 3.2 - brick.row * 1.1 - brick.col * 0.7);
        brick.glowTo(GOLD_GLOW, Math.max(0, glow + (builtAge > delay + 0.3 ? shimmer : 0)));
        if (!calm) block.position.y += rippleHop(builtAge, delay);
        shine = Math.max(shine, 0.55 * rippleGlow(builtAge, delay, 0.1));
      } else if (isSelected) {
        brick.glowTo(
          brick.look === 'pickedTwin'
            ? VIOLET_GLOW
            : brick.look === 'lifted'
              ? PAIR_GLOW
              : PINK_GLOW,
          0.25 + (brick.look === 'lifted' ? 0.15 : 0.45) * pulse,
        );
        if (!calm) block.scale.multiplyScalar(1 + 0.035 * pulse);
      } else if (inPair) {
        const strength = frame.hinting ? 0.35 + 0.5 * pulse : 0.12 + 0.3 * pulse;
        // Gold on blue would turn white, and the wall must stay blue.
        brick.glowTo(brick.look === 'times' ? BLUE_GLOW : PAIR_GLOW, strength);
        if (frame.hinting && !calm) block.scale.multiplyScalar(1 + 0.05 * pulse);
      } else brick.glowTo(PAIR_GLOW, 0);

      if (rowRipple && !built && brick.row === rowRipple.row) {
        // A row that is done: the light runs along it once.
        const delay = DROP_LAND + 0.15 + brick.col * RIPPLE_COL * 1.6;
        const flash = rippleGlow(t - rowRipple.at, delay, 0);
        if (flash > 0.01) {
          brick.glowTo(GOLD_GLOW, flash * 0.75);
          shine = Math.max(shine, flash * 0.8);
          if (!calm) block.position.y += rippleHop(t - rowRipple.at, delay) * 0.6;
        }
      }
      if (missing) {
        // A soft red flush that fades: no blinking.
        const tint = wobbleTint(miss);
        brick.glowTo(MISS_RED, tint * 0.7);
        brick.tint(MISS_RED, tint);
      } else brick.tint(MISS_RED, 0);
      brick.shine(shine);

      if (frame.crumbled && t > this.crumbleAt) {
        const index = this.tumbleOrder.indexOf(brick);
        const k = clamp01((t - this.crumbleAt - index * 0.13) / 0.75);
        const fall = k * k;
        const ground = BRICK.d / 2 - brick.root.position.y + 0.02;
        block.position.set((brick.col - 1) * 0.35 * k, ground * fall, (1.2 + brick.row * 0.45) * k);
        block.rotation.x = -fall * Math.PI * 0.5;
        block.rotation.z = (index % 2 ? 1 : -1) * 0.35 * fall;
        brick.shine(0);
        if (k >= 1 && !block.userData['landed']) {
          block.userData['landed'] = true;
          this.at.copy(brick.root.position).add(block.position);
          this.fx.dust(this.at, 7);
        }
      }
    }
  }

  /** A finished wall: warm light on the wall and sparkles rising from it for a while. */
  private updateCelebration(frame: WallFrame, dt: number, t: number, calm: boolean) {
    const age = t - this.builtAt;
    const on = frame.built && age >= 0;
    const rows = frame.rows.length;
    const lit = on ? smooth(age / (rows * RIPPLE_ROW + 0.4)) : 0;
    this.glow.intensity = approach(this.glow.intensity, lit * (calm ? 1.5 : 2.5), 6, dt);
    if (!on || calm || age > CELEBRATE) return;
    this.riseClock -= dt;
    if (this.riseClock > 0) return;
    this.riseClock = 0.07;
    const half = this.castle?.halfWidth ?? 2;
    // The sparkles start from the row the light has reached.
    const row = Math.min(rows - 1, Math.floor(age / RIPPLE_ROW));
    const y = BRICK.base + row * BRICK.rise + BRICK.h * 0.6;
    const width = (half * 2 * (rows - row)) / rows;
    this.fx.rise(0, y, BRICK.d / 2, width, age < rows * RIPPLE_ROW + 0.3 ? 4 : 2);
  }

  /** One crack per bonk, painted on a brick when the club lands. */
  private updateCracks(frame: WallFrame, t: number) {
    if (frame.crumbled || t < this.bonkAt + IMPACT) return;
    while (this.cracks.length < Math.min(frame.cracks, 2) && this.bricks.length) {
      const index = this.cracks.length;
      const bottom = this.bricks.filter((brick) => brick.row === index % 2);
      const brick = bottom[bottom.length - 1 - (index % bottom.length)] ?? this.bricks[0]!;
      const crack = new Mesh(
        new PlaneGeometry(BRICK.w * 0.8, BRICK.h * 0.8),
        new MeshBasicMaterial({
          map: crackTexture(index + 3),
          transparent: true,
          depthWrite: false,
        }),
      );
      crack.position.z = BRICK.d / 2 + 0.012;
      crack.renderOrder = 3;
      brick.block.add(crack);
      this.cracks.push(crack);
      // Bits of stone fly off where the club hit.
      this.at.copy(brick.root.position).add(new Vector3(BRICK.w * 0.45, -0.2, 0.6));
      this.fx.dust(this.at, 4, '#d9c9a8', 0.4);
    }
  }

  private updateTroll(frame: WallFrame, dt: number, t: number, calm: boolean) {
    const { troll } = this;
    const road = this.castle?.road;
    const progress = frame.troll;
    troll.root.rotation.set(0, 0, 0);
    troll.body.scale.set(1, 1, 1);
    troll.body.position.y = 0;
    troll.head.rotation.set(0, 0, 0);
    troll.leftArm.rotation.set(0, 0, -0.25);
    troll.clubArm.rotation.set(0, 0, 0.25);
    for (const z of this.zzz) z.visible = false;
    const won = t - this.builtAt;
    if (progress === undefined || !road) {
      this.nap(frame, t, calm, won);
      return;
    }

    const goingBack = progress < this.trollShown - 0.02;
    const before = this.trollShown;
    this.trollShown = goingBack
      ? approach(this.trollShown, progress, 2.2, dt)
      : approach(this.trollShown, progress, 6, dt);
    const shown = clamp01(this.trollShown);
    const point = road.getPointAt(shown, this.at);
    troll.root.position.copy(point);
    const tangent = road.getTangentAt(Math.min(shown, 0.999), this.at);
    troll.root.rotation.y = Math.atan2(tangent.x, tangent.z);

    const moved = Math.abs(this.trollShown - before) * road.getLength();
    const speed = dt > 0 ? moved / dt : 0;
    const stepping = frame.trollAsleep || frame.crumbled ? 0 : clamp01(speed / 0.25);
    this.trollPhase += moved * (goingBack ? -3.5 : 3.5);
    troll.walk(this.trollPhase, Math.max(stepping, frame.trollAsleep ? 0 : 0.15));
    if (!calm && stepping < 0.3 && !frame.trollAsleep) {
      // Waiting between steps he breathes and glances about.
      troll.body.scale.y = 1 + Math.sin(t * 2.1) * 0.03;
      troll.body.scale.x = 1 - Math.sin(t * 2.1) * 0.012;
      troll.head.rotation.y = Math.sin(t * 0.55) * 0.35;
    }

    // The bonk: wind the club up over his head, then bring it down on the wall.
    const bonk = t - this.bonkAt;
    if (bonk >= 0 && bonk < 0.9) {
      const raise = smooth(bonk / 0.28);
      const smash = easeOut((bonk - 0.28) / (IMPACT - 0.28));
      troll.clubArm.rotation.x = -0.4 - raise * 2.4 + smash * 1.5;
      troll.body.rotation.x = 0.1 + smash * 0.35 - clamp01((bonk - 0.6) / 0.3) * 0.35;
      troll.root.rotation.y = -Math.PI / 2 + 0.2;
    }
    troll.daze(t, (frame.trollBump && bonk > IMPACT) || (goingBack && !frame.crumbled));

    // A wrong answer: the troll turns to us and hops with his club up, cheering the slip.
    const miss = t - this.missAt;
    if (
      miss >= 0 &&
      miss < WOBBLE &&
      !frame.trollAsleep &&
      !(bonk >= 0 && bonk < 0.9) &&
      !frame.crumbled &&
      !frame.built
    ) {
      const k = miss / WOBBLE;
      const lift = smooth(clamp01(k * 5)) * smooth(clamp01((1 - k) * 4));
      troll.root.rotation.y += (-0.4 - troll.root.rotation.y) * lift;
      troll.clubArm.rotation.x = -0.4 - 2.2 * lift + (calm ? 0 : Math.sin(miss * 16) * 0.25 * lift);
      if (!calm)
        troll.body.position.y = Math.abs(Math.sin((miss / WOBBLE) * Math.PI * 2.5)) * 0.35 * lift;
    }

    if (frame.built && won >= 0) this.sulk(won, calm);

    if (frame.crumbled && t > this.crumbleAt) {
      // Victory: he turns to us and hops with his club up.
      troll.root.rotation.y = -0.4;
      troll.body.position.y = calm ? 0 : Math.abs(Math.sin(t * 6)) * 0.3;
      troll.clubArm.rotation.x = -2.6 + (calm ? 0 : Math.sin(t * 6) * 0.3);
      troll.leftArm.rotation.x = -2.4;
    }

    const asleep = frame.trollAsleep;
    this.bubble.visible = asleep;
    if (asleep) {
      const grow = calm ? 1 : easeOutBack((t - this.castAt - 0.45) / 0.5);
      this.bubble.position.copy(troll.root.position).setY(1.15);
      this.bubble.scale.setScalar(Math.max(0.01, grow));
      if (!calm) this.bubble.rotation.y = t * 0.6;
      troll.walk(0, 0);
      troll.body.rotation.x = -0.1;
      troll.head.rotation.y = 0.3;
    }
  }

  /**
   * The wall stands before he got there: he jumps in surprise, stamps twice with his fists
   * shaking, then slumps with his head hanging and the club dragging.
   */
  private sulk(age: number, calm: boolean) {
    const { troll } = this;
    troll.walk(0, 0);
    troll.root.rotation.y = -0.45;
    const slump = smooth((age - 1.7) / 0.6);
    if (!calm && age < 1.8) {
      // Crouch, jump with arms flung up, land with a squash.
      const crouch = Math.sin(Math.PI * clamp01(age / 0.18));
      const air = Math.sin(Math.PI * clamp01((age - 0.15) / 0.42));
      const land = Math.sin(Math.PI * clamp01((age - 0.57) / 0.16));
      troll.body.position.y = air * 0.45;
      troll.body.scale.y = 1 - crouch * 0.12 - land * 0.1 + air * 0.06;
      troll.body.scale.x = 1 + crouch * 0.06 + land * 0.05;
      troll.leftArm.rotation.x = -2.5 * air;
      troll.clubArm.rotation.x = -2.5 * air;
      // Two stamps, fists shaking.
      const stamp = clamp01((age - 0.8) / 0.9);
      if (stamp > 0 && stamp < 1) {
        const step = Math.sin(stamp * Math.PI * 2);
        troll.leftLeg.rotation.x = Math.max(0, step) * -0.9;
        troll.rightLeg.rotation.x = Math.max(0, -step) * -0.9;
        troll.body.position.y = Math.abs(step) * 0.08;
        const fists = -1.3 + Math.sin(age * 30) * 0.2;
        troll.leftArm.rotation.x = fists;
        troll.clubArm.rotation.x = fists;
        troll.head.rotation.y = Math.sin(age * 14) * 0.25;
      }
    }
    if (slump > 0 || calm) {
      const s = calm ? 1 : slump;
      troll.body.rotation.x = 0.32 * s;
      troll.head.rotation.x = 0.45 * s;
      troll.leftArm.rotation.x = 0.15 * s;
      troll.clubArm.rotation.x = 0.35 * s;
      troll.body.scale.y = 1 - 0.05 * s;
    }
  }

  /** Cozy: nobody is coming. He naps on the meadow, and sits up to clap for a finished wall. */
  private nap(frame: WallFrame, t: number, calm: boolean, won: number) {
    const { troll } = this;
    const half = this.castle?.halfWidth ?? 2;
    const napX = half + 1.1;
    const awake = frame.built && won >= 0 ? (calm ? 1 : smooth(won / 0.6)) : 0;
    troll.root.position.set(napX, 0.55 * (1 - awake), -4.2);
    troll.root.rotation.set(0, -0.6 + awake * 0.2, (Math.PI / 2 - 0.15) * (1 - awake));
    troll.walk(0, 0);
    troll.daze(t, false);
    this.bubble.visible = false;
    if (awake > 0) {
      // Sitting up, clapping his big hands over his head.
      const clap = calm ? 0.5 : 0.5 + 0.5 * Math.sin(won * 14);
      troll.leftLeg.rotation.x = -1.2 * awake;
      troll.rightLeg.rotation.x = -1.2 * awake;
      troll.body.position.y = -0.35 * awake;
      troll.leftArm.rotation.set(-2.4 * awake, 0, -0.25 - 0.45 * clap * awake);
      troll.clubArm.rotation.set(-2.4 * awake, 0, 0.25 + 0.45 * clap * awake);
      troll.head.rotation.x = -0.2 * awake;
      return;
    }
    troll.body.scale.y = 1 + (calm ? 0 : Math.sin(t * 1.6) * 0.03);
    this.zzz.forEach((z, index) => {
      const age = (t * 0.45 + index / 3) % 1;
      z.visible = true;
      z.position.set(napX + 0.2 + age * 0.6, 1.2 + age * 1.4, -4);
      z.scale.setScalar(0.35 + age * 0.35);
      z.material.opacity = calm ? 0.9 : 1 - age;
    });
  }

  /**
   * The little dragon hovers beside the wall and watches. For a right brick it dashes over and
   * blows golden stars on it, for the stardust icy ones on the troll, and a finished wall it
   * circles with a barrel roll.
   */
  private updateDragon(frame: WallFrame, dt: number, t: number, calm: boolean) {
    const { dragon, trip, dragonGoal: goal, dragonLook: look } = this;
    const age = trip ? t - trip.start : 0;
    if (trip && age > 1.6) this.trip = undefined;
    if (calm) {
      const there = trip && age < 1.6;
      dragon.place(there ? trip.to : this.dragonHome, HOVER_YAW);
      dragon.breath = there ? 1 : 0;
      dragon.animate(dt, true);
    } else {
      const won = t - this.builtAt;
      const party = frame.built && won >= 0 && won < 2.7;
      let speed = 2.4;
      dragon.breath = 0;
      if (party) {
        // Round the finished wall in front of the towers, and over once.
        const angle = won * 2.9 - 1;
        goal.set(Math.sin(angle) * 2.5, this.lookY + 1 + Math.cos(angle * 2) * 0.55, 2);
        goal.z += Math.cos(angle) * 0.7;
        speed = 6;
        dragon.breath = won > 0.5 && won < 2.3 ? 1 : 0;
        if (!this.looped && won > 0.7) dragon.roll();
        this.looped = won > 0.7;
      } else if (trip && age < 1.6) {
        goal.copy(trip.to);
        look.copy(trip.at);
        speed = 7;
        dragon.breath = smooth((age - 0.4) / 0.12) * (1 - smooth((age - 1.4) / 0.2));
      } else {
        goal.copy(this.dragonHome);
        goal.x += Math.sin(t * 0.9) * 0.12;
        goal.y += Math.sin(t * 1.6) * 0.1;
        look.set(goal.x + 1.4, goal.y, goal.z + 1.5);
        speed = 4;
      }
      if (!party) this.looped = false;
      dragon.steer(goal, dt, { speed, face: party ? null : look });
      dragon.animate(dt);
    }

    this.sparkleClock -= dt;
    if (this.sparkleClock > 0) return;
    if (dragon.breath > 0.5 && !(calm && age > 0.9)) {
      const mouth = dragon.mouth(this.at);
      const way = dragon.aim(this.dragonLook);
      // The breath starts at its mouth and streams the way it looks.
      const palette = trip?.cast ? 'ice' : trip ? 'gold' : 'party';
      this.fx.breathe(mouth, way, palette, 4);
      this.sparkleClock = 0.04;
    } else if (frame.combo && !calm) {
      dragon.root.localToWorld(this.at.set(0, 0, -0.8));
      this.fx.sprinkle(this.at, 'gold', 1);
      this.sparkleClock = 0.12;
    }
  }

  /** On impact a heart pops out of the wall and breaks in two. */
  private updateHeart(t: number) {
    const age = t - this.bonkAt - IMPACT;
    const on = age >= 0 && age < 1.4;
    const castle = this.castle;
    const origin = this.heartOrigin.set((castle?.halfWidth ?? 2) - 0.6, BRICK.base + 1.7, 1.2);
    this.heart.visible = on && age < 0.45;
    if (this.heart.visible) {
      this.heart.position.copy(origin).setY(origin.y + easeOut(age / 0.45) * 0.5);
      this.heart.scale.setScalar(easeOutBack(age / 0.3) * 0.9);
    }
    this.halves.forEach((half, index) => {
      half.visible = on && age >= 0.45;
      if (!half.visible) return;
      const k = age - 0.45;
      const side = index ? 1 : -1;
      half.position.set(
        origin.x + side * (0.08 + k * 0.6),
        origin.y + 0.5 + k * 0.8 - k * k * 3,
        origin.z,
      );
      half.rotation.z = side * -k * 1.4;
      half.scale.setScalar(0.9);
      (half.material as MeshBasicMaterial).opacity = 1 - clamp01((k - 0.4) / 0.55);
    });
  }

  /** Gems fly up out of a finished wall once the light reaches the top. */
  private updateGems(frame: WallFrame, t: number) {
    const rows = frame.rows.length;
    const age = t - this.builtAt - rows * RIPPLE_ROW;
    const top = BRICK.base + rows * BRICK.rise;
    this.gems.forEach((gem, index) => {
      const k = (age - index * 0.15) / 1.8;
      gem.visible = frame.built && k > 0 && k < 1;
      if (!gem.visible) return;
      const angle = k * 5 + index * 2.1;
      gem.position.set(
        Math.cos(angle) * 0.9 * (1 - k * 0.5),
        top + k * 3,
        0.8 + Math.sin(angle) * 0.6,
      );
      gem.rotation.y = t * 4;
      gem.scale.setScalar(easeOutBack(k * 4) * (1 - clamp01((k - 0.8) / 0.2)));
      gem.scale.y *= 1.35;
      if (Math.random() < 0.3) this.fx.sprinkle(gem.position, 'gold', 1);
    });
  }

  /** Tells the page where every brick sits on screen, so real buttons can lie over them. */
  private sendRects() {
    this.rectsDirty = false;
    if (!this.frame || !this.castle) return;
    const probe = this.camera.clone();
    this.placeCamera(probe, 0, 1);
    probe.updateMatrixWorld();
    const bottom = this.frame.rows[0]?.length ?? 2;
    const corner = new Vector3();
    const rects: BrickRect[] = this.bricks.map((brick) => {
      const centre = brickCentre(brick.row, brick.col, bottom);
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const dx of [-0.5, 0.5])
        for (const dy of [-0.5, 0.5]) {
          corner.set(centre.x + dx * BRICK.w, centre.y + dy * BRICK.h, BRICK.d / 2).project(probe);
          minX = Math.min(minX, corner.x);
          maxX = Math.max(maxX, corner.x);
          minY = Math.min(minY, corner.y);
          maxY = Math.max(maxY, corner.y);
        }
      const round = (value: number) => Math.round(value * 100) / 100;
      return {
        build: this.build,
        row: brick.row,
        col: brick.col,
        x: round(((minX + maxX) / 2 + 1) * 50),
        y: round((1 - (minY + maxY) / 2) * 50),
        w: round((maxX - minX) * 50),
        h: round((maxY - minY) * 50),
      };
    });
    const signature = JSON.stringify(rects);
    if (signature === this.lastRects) return;
    this.lastRects = signature;
    this.host.dispatchEvent(new CustomEvent(BRICKS_EVENT, { detail: rects }));
  }

  override dispose() {
    this.extras.dispose();
    for (const brick of this.bricks) brick.dispose();
    super.dispose();
    this.kit.dispose();
  }
}

const DRAGON_SCALE = 0.62;
/** Its heading while it waits beside the wall: toward the bricks, its face to the child. */
const HOVER_YAW = 0.75;

function keyOf(brick: BrickId): string {
  return `${brick.row}-${brick.col}`;
}

/** True once every brick in `row` is known: given from the start or filled in. */
function rowDone(frame: WallFrame, row: number): boolean {
  const count = frame.rows[row]?.length ?? 0;
  for (let col = 0; col < count; col++) {
    const id = { row, col };
    const open = frame.missing.some((m) => sameBrick(m, id));
    if (open && !frame.filled.some((f) => sameBrick(f, id))) return false;
  }
  return true;
}

/**
 * How much of a landing brick's weight a neighbour feels: full for the two it rests on, less
 * beside it, a little for the ones resting on it.
 */
function settleWeight(brick: Brick, drop: Drop): number {
  if (brick.row === drop.row - 1 && (brick.col === drop.col || brick.col === drop.col + 1))
    return 1;
  if (brick.row === drop.row && Math.abs(brick.col - drop.col) === 1) return 0.55;
  if (brick.row === drop.row + 1 && (brick.col === drop.col || brick.col === drop.col - 1))
    return 0.4;
  return 0;
}

function lookOf(frame: WallFrame, brick: Brick): { look: BrickLook; text: string } {
  const { marks } = frame;
  const value = String(frame.rows[brick.row]?.[brick.col] ?? '');
  const picked = hasBrick(marks?.picked ?? [], brick);
  const filled = hasBrick(frame.filled, brick);
  if (hasBrick(frame.missing, brick) && !filled) {
    const twin = hasBrick(marks?.twins ?? [], brick);
    return {
      look: twin ? (picked ? 'pickedTwin' : 'twin') : picked ? 'selected' : 'open',
      text: picked && frame.entry ? frame.entry : '?',
    };
  }
  if (hasBrick(frame.golden, brick)) return { look: 'golden', text: value };
  if (filled) return { look: 'filled', text: value };
  if (marks?.taps === 'bottom' && brick.row === 0)
    return { look: picked ? 'lifted' : 'loose', text: value };
  return { look: marks?.times ? 'times' : 'given', text: value };
}

function disposeGroup(group: Group) {
  group.traverse((object) => {
    if (object instanceof Mesh) {
      object.geometry.dispose();
      (Array.isArray(object.material) ? object.material : [object.material]).forEach((m) =>
        m.dispose(),
      );
    }
  });
}
