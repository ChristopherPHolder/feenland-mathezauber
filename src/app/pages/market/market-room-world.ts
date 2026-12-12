import {
  AdditiveBlending,
  CanvasTexture,
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import type { GoodId } from './market-levels';
import { LUMI_AVATAR } from '../../core/players/hero';
import { buildHero, type HeroModel } from '../../shared/three/hero/hero';
import { buildGood, Kit, roundedBox } from './market-models';
import { EMPTY_ROOM_FRAME, RoomFrame } from './market-room-frame';
import {
  BED_Y,
  BED_Z,
  ROOM_CAMERA,
  ROOM_SPOTS,
  RoomSpot,
  RoomSurface,
  SHELF_Y,
  SILL_Y,
  TABLE_Y,
  TABLE_Z,
  WALL_Z,
} from './market-room-layout';

/** The back wall of the treehouse room. */
const BACK = -2.15;
/** The side walls, angled in a little like a stage set. */
const SIDE = 3.7;
const WINDOW_AT = new Vector3(-1.75, SILL_Y + 0.72, BACK + 0.02);
const WINDOW_RADIUS = 0.62;
const BOOKCASE_X = 1.65;
const BOOKCASE_WIDTH = 2.7;
const BOOKCASE_TOP = 3.3;
const BED_X = -1.7;
const BED_LENGTH = 2.5;
const BED_DEPTH = 1.2;
const TABLE_X = 0.78;
const TABLE_RADIUS = 0.68;
/** Where the hero drifts while nothing happens: the open air between the bed and the table. */
const HERO_HOME = new Vector3(0.05, 1.72, 1.2);
const HERO_SCALE = 0.62;
/** How far a unicorn hero stands turned from the child at rest, to show its side. */
const HORSE_REST_TURN = -0.65;
/** How long the hero's visit to a new treat lasts before drifting home. */
const VISIT_SECONDS = 2.6;
const TWIRL_SECONDS = 0.9;
const POP_SECONDS = 0.55;
const HOP_SECONDS = 0.5;

/** How big a treat stands on each surface (a treat is about 0.5 tall at scale 1). */
const SURFACE_SCALE: Record<RoomSurface, number> = {
  sill: 0.85,
  shelf: 0.9,
  bed: 0.95,
  table: 0.95,
  floor: 1.3,
};

const SPOTS = new Map(ROOM_SPOTS.map((spot) => [spot.id, spot]));

interface Placed {
  readonly group: Group;
  readonly shadow: Mesh;
  spot: RoomSpot;
  /** Where it stood before its last move, for the hop across. */
  readonly from: Vector3;
  readonly to: Vector3;
  movedAt: number;
  poppedAt: number;
  /** A little turn of its own, so a row of treats does not look stamped. */
  readonly turn: number;
  lift: number;
}

/** A canvas texture drawn once. */
function painted(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Honey-coloured planks for the walls, with dark seams and a few knots. */
function plankTexture(base: string, shades: readonly string[], vertical: boolean) {
  const texture = painted(512, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 256);
    const plank = 64;
    for (let at = 0, index = 0; at < 512; at += plank, index++) {
      c.fillStyle = shades[index % shades.length];
      if (vertical) c.fillRect(at, 0, plank, 256);
      else c.fillRect(0, at / 2, 512, plank / 2);
      c.fillStyle = '#00000026';
      if (vertical) c.fillRect(at, 0, 3, 256);
      else c.fillRect(0, at / 2, 512, 2);
      // Fine grain.
      c.fillStyle = '#ffffff12';
      for (let line = 0; line < 4; line++) {
        const offset = 10 + line * 13 + ((index * 7) % 5);
        if (vertical) c.fillRect(at + offset, 0, 1.5, 256);
        else c.fillRect(0, at / 2 + offset / 2, 512, 1);
      }
      // A knot.
      c.fillStyle = '#5a341a33';
      c.beginPath();
      const x = vertical ? at + plank / 2 : (index * 173) % 512;
      const y = vertical ? (index * 97) % 256 : at / 2 + plank / 4;
      c.ellipse(x, y, 5, 8, 0, 0, Math.PI * 2);
      c.fill();
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

/** A patchwork quilt in the market's pinks, creams and mints, with stitched seams. */
function quiltTexture() {
  return painted(256, 128, (c) => {
    const colours = ['#f7b6c8', '#fff1d6', '#bfe6d2', '#ffd98a', '#d9c8f5', '#fff1d6'];
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 8; col++) {
        c.fillStyle = colours[(row * 3 + col) % colours.length];
        c.fillRect(col * 32, row * 32, 32, 32);
        if ((row + col) % 3 === 0) {
          // A little heart on some patches.
          c.fillStyle = '#e8708f';
          const x = col * 32 + 16;
          const y = row * 32 + 14;
          c.beginPath();
          c.moveTo(x, y + 8);
          c.bezierCurveTo(x - 10, y, x - 5, y - 7, x, y - 2);
          c.bezierCurveTo(x + 5, y - 7, x + 10, y, x, y + 8);
          c.fill();
        }
      }
    c.strokeStyle = '#ffffffb3';
    c.setLineDash([3, 3]);
    c.lineWidth = 1.5;
    for (let at = 32; at < 256; at += 32) {
      c.beginPath();
      c.moveTo(at, 0);
      c.lineTo(at, 128);
      c.stroke();
    }
    for (let at = 32; at < 128; at += 32) {
      c.beginPath();
      c.moveTo(0, at);
      c.lineTo(256, at);
      c.stroke();
    }
  });
}

/** The view out of the round window: a soft day sky, a cloud and a leafy branch. */
function skyTexture() {
  return painted(256, 256, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#8fd0f5');
    sky.addColorStop(1, '#e8f7ff');
    c.fillStyle = sky;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#ffffff';
    for (const [x, y, r] of [
      [70, 92, 22],
      [96, 82, 28],
      [126, 94, 20],
      [180, 150, 14],
      [198, 144, 18],
    ]) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#ffe9a0';
    c.beginPath();
    c.arc(196, 62, 20, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#7a4e2c';
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(0, 210);
    c.quadraticCurveTo(110, 190, 170, 236);
    c.stroke();
    c.fillStyle = '#6fbf7f';
    for (let leaf = 0; leaf < 9; leaf++) {
      const x = 14 + leaf * 18;
      const y = 206 - Math.sin(leaf * 0.5) * 6 + (leaf % 2 ? -12 : 10);
      c.beginPath();
      c.ellipse(x, y, 11, 6, leaf % 2 ? -0.6 : 0.6, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** A soft round glow for the free spots and the lifted treat. */
function glowTexture() {
  return painted(64, 64, (c) => {
    const glow = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,240,180,0.95)');
    glow.addColorStop(0.5, 'rgba(255,214,110,0.55)');
    glow.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 64, 64);
  });
}

function heartShape(size: number) {
  const shape = new Shape();
  shape.moveTo(0, -size);
  shape.bezierCurveTo(-size * 1.3, -size * 0.1, -size * 0.7, size * 0.95, 0, size * 0.4);
  shape.bezierCurveTo(size * 0.7, size * 0.95, size * 1.3, -size * 0.1, 0, -size);
  return shape;
}

/**
 * The hero's treehouse room in 3D: a cosy plank room in the hollow tree with a round window and its
 * sill, a mint bookcase, a bed with a patchwork quilt, a little round table, a rug and strings
 * of fairy lights. Every treat the child put in the room stands on its spot; free spots glow
 * while a treat is in the child's hand, and the hero flies over and twirls whenever one lands.
 *
 * It only draws the frame. The spots are buttons in the DOM over the canvas.
 */
export class MarketRoomWorld extends Stage implements StateWorld<RoomFrame> {
  private readonly kit = new Kit();
  private hero: HeroModel;
  private heroKey = '';
  private readonly placed = new Map<string, Placed>();
  private readonly glows = new Map<string, Mesh>();
  private readonly glowMaterial: MeshBasicMaterial;
  private readonly shadowMaterial = new MeshBasicMaterial({
    color: '#2a1408',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  private readonly sparkles = new ParticleBurst({ glow: true, size: 0.14, gravity: -1.5 });
  private readonly lights: InstancedMesh;
  private readonly warm = new PointLight('#ffcf85', 1.6, 10, 1.4);
  private readonly cheerCount = new EventCounter();
  private readonly heroAt = HERO_HOME.clone();
  private readonly heroTarget = HERO_HOME.clone();
  private readonly probe = new Vector3();
  private readonly matrix = new Matrix4();
  private readonly tint = new Color();
  private frame: RoomFrame = EMPTY_ROOM_FRAME;
  private started = false;
  private twirlAt = -10;
  private visitAt = -10;
  private holdingSince = -10;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: ROOM_CAMERA.fov, background: '#2e1c12' });
    this.camera.position.set(...ROOM_CAMERA.position);
    this.camera.lookAt(...ROOM_CAMERA.target);
    this.sun.position.set(-2.5, 7, 6);
    this.sun.intensity = 2.1;
    this.fill.intensity = 1.45;
    this.warm.position.set(0.3, 3.4, 1.4);
    this.scene.add(this.warm);

    this.buildRoom();
    this.buildFurniture();
    this.lights = this.buildLights();

    this.glowMaterial = new MeshBasicMaterial({
      map: glowTexture(),
      transparent: true,
      depthWrite: false,
      // Drawn over the furniture, so a glow on the rug is never cut off by the bed's edge.
      depthTest: false,
      blending: AdditiveBlending,
    });
    const glowShape = new PlaneGeometry(1, 1);
    for (const spot of ROOM_SPOTS) {
      const glow = new Mesh(glowShape, this.glowMaterial);
      const scale = SURFACE_SCALE[spot.surface];
      glow.position.set(spot.at[0], spot.at[1] + 0.26 * scale, spot.at[2] + 0.05);
      glow.scale.setScalar(0.66 * scale);
      glow.renderOrder = 2;
      glow.visible = false;
      this.glows.set(spot.id, glow);
      this.scene.add(glow);
    }

    this.hero = this.dressHero(LUMI_AVATAR);
    this.scene.add(this.sparkles);
  }

  /** Builds the hero for `spec` unless it already is that look, in the old one's place. */
  private dressHero(spec: RoomFrame['hero']): HeroModel {
    const key = JSON.stringify(spec);
    if (key === this.heroKey) return this.hero;
    this.heroKey = key;
    const old = this.hero as HeroModel | undefined;
    const hero = buildHero(this.kit, spec);
    hero.root.scale.setScalar(HERO_SCALE);
    hero.root.position.copy(old?.root.position ?? HERO_HOME);
    old?.root.removeFromParent();
    // The basket stays at the market: both arms rest by the hero's sides here.
    this.scene.add(hero.root);
    this.hero = hero;
    return hero;
  }

  setState(frame: RoomFrame) {
    this.dressHero(frame.hero);
    const first = !this.started;
    this.started = true;
    const t = this.elapsed;
    const keep = new Set<string>();
    for (const item of frame.items) {
      const spot = SPOTS.get(item.spot);
      if (!spot) continue;
      keep.add(item.key);
      const existing = this.placed.get(item.key);
      if (!existing) this.add(item.key, item.good, spot, first ? -10 : t);
      else if (existing.spot !== spot) this.move(existing, spot, t);
    }
    for (const [key, placed] of this.placed) {
      if (keep.has(key)) continue;
      this.scene.remove(placed.group, placed.shadow);
      this.placed.delete(key);
    }
    if (frame.holding && !this.frame.holding) this.holdingSince = t;
    if (this.cheerCount.take(frame.cheers) && frame.cheerSpot) this.cheer(frame.cheerSpot, t);
    this.frame = frame;
  }

  protected override layout(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  protected update(dt: number, t: number) {
    const calm = this.calm;
    this.updateItems(dt, t, calm);
    this.updateGlows(t, calm);
    this.updateHero(dt, t, calm);
    this.sparkles.update(dt);
    // The fairy lights twinkle softly, one after another.
    const palette = ['#ffd34d', '#ff9fb2', '#8fd0ff', '#b8f0b0'];
    for (let index = 0; index < this.lights.count; index++) {
      const twinkle = calm ? 1 : 0.75 + 0.25 * Math.sin(t * 2.2 + index * 1.7);
      this.tint.set(palette[index % palette.length]).multiplyScalar(twinkle);
      this.lights.setColorAt(index, this.tint);
    }
    if (this.lights.instanceColor) this.lights.instanceColor.needsUpdate = true;
  }

  override dispose() {
    this.kit.dispose();
    super.dispose();
  }

  // -------------------------------------------------------------------------------------------
  // Treats

  private add(key: string, good: GoodId, spot: RoomSpot, at: number) {
    const group = buildGood(this.kit, good);
    const shadow = new Mesh(this.kit.disc, this.shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    const hash = [...key].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const to = new Vector3(...spot.at);
    const placed: Placed = {
      group,
      shadow,
      spot,
      from: to.clone(),
      to,
      movedAt: -10,
      poppedAt: at,
      turn: ((hash % 7) - 3) * 0.08,
      lift: 0,
    };
    this.placed.set(key, placed);
    this.scene.add(group, shadow);
    this.pose(placed, this.elapsed, this.calm);
  }

  private move(placed: Placed, spot: RoomSpot, t: number) {
    placed.from.copy(placed.group.position);
    placed.from.y -= placed.lift;
    placed.to.set(...spot.at);
    placed.spot = spot;
    placed.movedAt = t;
  }

  private updateItems(dt: number, t: number, calm: boolean) {
    for (const [key, placed] of this.placed) {
      const lifted = this.frame.lifted === key;
      placed.lift = approach(placed.lift, lifted ? 0.2 : 0, 12, dt);
      this.pose(placed, t, calm);
    }
  }

  /** Puts a treat where it stands now: popping in, hopping across, or lifted and bobbing. */
  private pose(placed: Placed, t: number, calm: boolean) {
    const scale = SURFACE_SCALE[placed.spot.surface];
    const hop = clamp01((t - placed.movedAt) / (calm ? 0.2 : HOP_SECONDS));
    const along = smooth(hop);
    const position = placed.group.position.lerpVectors(placed.from, placed.to, along);
    if (!calm) position.y += Math.sin(hop * Math.PI) * 0.45;
    const bob = calm ? 0 : Math.sin(t * 3.2) * 0.04;
    position.y += placed.lift + (placed.lift > 0.01 ? bob : 0);
    const pop = clamp01((t - placed.poppedAt) / POP_SECONDS);
    const grow = calm ? Math.min(1, pop * 4) : easeOutBack(pop);
    placed.group.scale.setScalar(scale * Math.max(0.001, grow));
    placed.group.rotation.y = placed.turn + (calm ? 0 : (1 - grow) * 1.5);
    placed.shadow.position.set(position.x, placed.to.y + 0.006, position.z);
    if (hop < 1) placed.shadow.position.lerpVectors(placed.from, placed.to, along).y += 0.006;
    placed.shadow.scale.setScalar(0.24 * scale * grow * (1 - placed.lift));
  }

  private updateGlows(t: number, calm: boolean) {
    const taken = new Set(this.frame.items.map((item) => item.spot));
    const since = t - this.holdingSince;
    const pulse = calm ? 0.7 : 0.55 + 0.25 * Math.sin(t * 4);
    this.glowMaterial.opacity = pulse * Math.min(1, since * 4);
    for (const [spot, glow] of this.glows) {
      glow.visible = this.frame.holding && !taken.has(spot);
      glow.quaternion.copy(this.camera.quaternion);
    }
  }

  // -------------------------------------------------------------------------------------------
  // The hero

  private cheer(spotId: string, t: number) {
    const spot = SPOTS.get(spotId);
    if (!spot) return;
    // She flies to just beside the treat, on the side towards the middle of the room.
    const [x, y, z] = spot.at;
    const side = x > 0 ? -1 : 1;
    this.heroTarget.set(x + side * 0.55, Math.max(0.7, y + 0.15), z + 0.75);
    this.visitAt = t;
    this.twirlAt = t + 0.45;
    if (!this.calm) {
      const scale = SURFACE_SCALE[spot.surface];
      const origin = this.probe.set(x, y + 0.3 * scale, z + 0.1);
      this.sparkles.burst(origin, '#ffd34d', 16, { speed: 1.4, spread: 0.6, life: 0.9 });
      this.sparkles.burst(origin, '#ff9fb2', 10, { speed: 1.1, spread: 0.6, life: 0.8 });
    }
  }

  private updateHero(dt: number, t: number, calm: boolean) {
    const hero = this.hero;
    if (t - this.visitAt > VISIT_SECONDS) {
      // Drifting home in slow loops.
      this.heroTarget.copy(HERO_HOME);
      if (!calm) {
        this.heroTarget.x += Math.sin(t * 0.37) * 0.32;
        this.heroTarget.y += Math.sin(t * 0.53) * 0.12;
        this.heroTarget.z += Math.cos(t * 0.29) * 0.18;
      }
    }
    const rate = calm ? 3 : 2.2;
    this.heroAt.x = approach(this.heroAt.x, this.heroTarget.x, rate, dt);
    this.heroAt.y = approach(this.heroAt.y, this.heroTarget.y, rate, dt);
    this.heroAt.z = approach(this.heroAt.z, this.heroTarget.z, rate, dt);
    const float = calm ? 0 : Math.sin(t * 2.1) * 0.05;
    hero.root.position.set(this.heroAt.x, this.heroAt.y + float, this.heroAt.z);
    // She faces where she is heading, then turns back to the child. A unicorn turns right round
    // to trot where it is going and stands three-quarters on, so it shows its side.
    const heading = this.heroTarget.x - this.heroAt.x;
    const twirl = clamp01((t - this.twirlAt) / TWIRL_SECONDS);
    const spin = calm || twirl <= 0 || twirl >= 1 ? 0 : smooth(twirl) * Math.PI * 2;
    const four = hero.fourLegged;
    const limit = four ? 1.3 : 0.7;
    const facing = Math.max(-limit, Math.min(limit, heading * (four ? 3 : 1.5)));
    const going = four ? Math.min(1, Math.abs(heading) * 4) : 1;
    hero.root.rotation.y = HORSE_REST_TURN * (1 - going) + facing * going + spin;
    const speed = Math.hypot(this.heroTarget.x - this.heroAt.x, this.heroTarget.z - this.heroAt.z);
    hero.body.rotation.z = calm ? 0 : Math.sin(t * 1.3) * 0.04;
    hero.head.rotation.y = calm ? 0 : Math.sin(t * 0.7) * 0.15;
    // A happy wave during a visit; a unicorn trots through the air on its cloud.
    const visiting = t - this.visitAt < VISIT_SECONDS;
    hero.gesture({ wave: visiting ? 1 : 0, speed: speed * rate });
    hero.animate(t, calm, visiting ? 1 : 0);
  }

  // -------------------------------------------------------------------------------------------
  // The room

  private buildRoom() {
    const kit = this.kit;
    const wallTexture = plankTexture('#d9a46c', ['#d39c62', '#dcaa72', '#cf9659', '#d8a56b'], true);
    wallTexture.repeat.set(2.4, 1.6);
    const wallMaterial = new MeshStandardMaterial({ map: wallTexture, roughness: 0.9 });
    const back = new Mesh(new PlaneGeometry(SIDE * 2, 5), wallMaterial);
    back.position.set(0, 2.5, BACK);
    const sideTexture = wallTexture.clone();
    sideTexture.repeat.set(1.8, 1.6);
    const sideMaterial = new MeshStandardMaterial({
      map: sideTexture,
      roughness: 0.9,
      color: '#e6c9a8',
    });
    for (const side of [-1, 1]) {
      const wall = new Mesh(new PlaneGeometry(5.5, 5), sideMaterial);
      wall.position.set(side * SIDE, 2.5, BACK + 2.75);
      wall.rotation.y = -side * Math.PI * 0.5;
      this.scene.add(wall);
    }
    const floorTexture = plankTexture('#a86d3e', ['#a46a3b', '#b07446', '#9c6236'], false);
    floorTexture.repeat.set(2, 2.5);
    const floor = new Mesh(
      new PlaneGeometry(SIDE * 2, 9),
      new MeshStandardMaterial({ map: floorTexture, roughness: 0.95 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, BACK + 4.5);
    this.scene.add(back, floor);

    this.scene.add(
      kit.bake('room-trim', () => {
        const g = new Group();
        const trim = kit.mat('#8a5530');
        // A skirting board, a beam along the top and two posts in the corners.
        const skirting = new Mesh(roundedBox(SIDE * 2, 0.16, 0.08, 0.03), trim);
        skirting.position.set(0, 0.08, BACK + 0.04);
        const beam = new Mesh(roundedBox(SIDE * 2, 0.24, 0.3, 0.06), kit.mat('#7a4826'));
        beam.position.set(0, 4.25, BACK + 0.15);
        g.add(skirting, beam);
        for (const side of [-1, 1])
          g.add(kit.can(kit.mat('#7a4826'), 0.16, 5, side * (SIDE - 0.12), 2.5, BACK + 0.1));
        // A round rug: rose with a cream ring and a scalloped edge.
        const rug = new Mesh(new CircleGeometry(1, 40), kit.mat('#e899b0'));
        rug.rotation.x = -Math.PI / 2;
        rug.scale.set(1.75, 0.85, 1);
        rug.position.set(0.55, 0.008, 1.55);
        const ring = new Mesh(new RingGeometry(0.66, 0.74, 48), kit.mat('#fff1d6'));
        ring.rotation.x = -Math.PI / 2;
        ring.scale.set(1.75, 0.85, 1);
        ring.position.set(0.55, 0.012, 1.55);
        const inner = new Mesh(new CircleGeometry(0.35, 32), kit.mat('#f6c3d2'));
        inner.rotation.x = -Math.PI / 2;
        inner.scale.set(1.75, 0.85, 1);
        inner.position.set(0.55, 0.012, 1.55);
        g.add(rug, ring, inner);
        return g;
      }),
    );

    // The round window with a day sky, curtains and a sill.
    const pane = new Mesh(
      new CircleGeometry(WINDOW_RADIUS, 40),
      new MeshBasicMaterial({ map: skyTexture() }),
    );
    pane.position.copy(WINDOW_AT);
    this.scene.add(pane);
    this.scene.add(
      kit.bake('room-window', () => {
        const g = new Group();
        const frame = kit.mat('#6b4226');
        const ring = new Mesh(new TorusGeometry(WINDOW_RADIUS + 0.03, 0.08, 10, 40), frame);
        ring.position.copy(WINDOW_AT);
        g.add(ring);
        for (const turn of [0, Math.PI / 2]) {
          const bar = new Mesh(roundedBox(WINDOW_RADIUS * 2, 0.05, 0.04, 0.02), frame);
          bar.position.copy(WINDOW_AT).setZ(WINDOW_AT.z + 0.02);
          bar.rotation.z = turn;
          g.add(bar);
        }
        const sill = new Mesh(roundedBox(2.0, 0.09, 0.46, 0.03), kit.mat('#e2ad73'));
        sill.position.set(WINDOW_AT.x, SILL_Y - 0.045, WALL_Z - 0.06);
        const bracket = kit.mat('#b97a45');
        g.add(sill);
        for (const side of [-1, 1]) {
          const leg = new Mesh(roundedBox(0.08, 0.26, 0.24, 0.03), bracket);
          leg.position.set(WINDOW_AT.x + side * 0.75, SILL_Y - 0.2, BACK + 0.12);
          g.add(leg);
        }
        // Rose curtains gathered at the sides with a gold tie.
        const curtain = kit.mat('#f4a6bd', { roughness: 0.8 });
        const tie = kit.mat('#f2c14e', { metalness: 0.3, roughness: 0.4 });
        for (const side of [-1, 1]) {
          const x = WINDOW_AT.x + side * (WINDOW_RADIUS + 0.2);
          g.add(
            // Three soft pleats from the rail down to the sill.
            ...[-1, 0, 1].map((pleat) =>
              kit.blob(
                curtain,
                0.075,
                0.8,
                0.05,
                x + pleat * 0.085,
                WINDOW_AT.y + 0.02,
                BACK + 0.12 + Math.abs(pleat) * 0.015,
              ),
            ),
            kit.blob(tie, 0.17, 0.045, 0.09, x, WINDOW_AT.y - 0.28, BACK + 0.17),
          );
        }
        const rail = kit.rod(
          kit.mat('#8a5530'),
          new Vector3(WINDOW_AT.x - 1.05, WINDOW_AT.y + 0.8, BACK + 0.12),
          new Vector3(WINDOW_AT.x + 1.05, WINDOW_AT.y + 0.8, BACK + 0.12),
          0.03,
        );
        g.add(rail);
        // Bunting over the window.
        const flags = ['#ff9fb2', '#ffd34d', '#8fd0ff', '#b8f0b0', '#d9c8f5'];
        for (let index = 0; index < 9; index++) {
          const u = index / 8;
          const flag = new Mesh(kit.cone, kit.mat(flags[index % flags.length]));
          flag.scale.set(0.09, 0.18, 0.02);
          flag.rotation.z = Math.PI;
          flag.position.set(
            WINDOW_AT.x - 1.1 + u * 2.2,
            WINDOW_AT.y + 1.18 - Math.sin(u * Math.PI) * 0.22,
            BACK + 0.08,
          );
          g.add(flag);
        }
        return g;
      }),
    );

    // A potted plant in the corner and a little framed heart on the wall.
    const plant = kit.bake('room-plant', () => {
      const g = new Group();
      const leaf = kit.mat('#5fae6e');
      const leafLight = kit.mat('#86c98a');
      g.add(kit.can(kit.mat('#d9744a'), 0.22, 0.42, 0, 0.21, 0));
      g.add(kit.can(kit.mat('#c4643c'), 0.25, 0.08, 0, 0.42, 0));
      for (let index = 0; index < 7; index++) {
        const angle = (index / 7) * Math.PI * 2;
        const piece = kit.blob(
          index % 2 ? leaf : leafLight,
          0.1,
          0.28,
          0.04,
          Math.sin(angle) * 0.13,
          0.72 + (index % 3) * 0.08,
          Math.cos(angle) * 0.13,
        );
        piece.rotation.set(Math.cos(angle) * 0.5, angle, -Math.sin(angle) * 0.5);
        g.add(piece);
      }
      const frame = new Mesh(roundedBox(0.62, 0.62, 0.06, 0.12), kit.mat('#8a5530'));
      frame.position.set(0.32, 2.15, 0.02);
      const card = new Mesh(roundedBox(0.5, 0.5, 0.02, 0.08), kit.mat('#fff1d6'));
      card.position.set(0.32, 2.15, 0.06);
      const heart = new Mesh(new ShapeGeometry(heartShape(0.13)), kit.mat('#e8708f'));
      heart.position.set(0.32, 2.17, 0.075);
      heart.rotation.z = Math.PI;
      g.add(frame, card, heart);
      return g;
    });
    plant.position.set(-0.3, 0, BACK + 0.35);
    this.scene.add(plant);
  }

  private buildFurniture() {
    const kit = this.kit;
    // The mint bookcase: two shelves for the child's treats over a cupboard with two doors.
    this.scene.add(
      kit.bake('room-bookcase', () => {
        const g = new Group();
        const mint = kit.mat('#9fd8c0');
        const deep = kit.mat('#79bfa3');
        const back = kit.mat('#c8eadb');
        const depth = 0.5;
        const z = BACK + depth / 2 + 0.02;
        const half = BOOKCASE_WIDTH / 2;
        const panel = new Mesh(roundedBox(BOOKCASE_WIDTH, BOOKCASE_TOP, 0.04, 0.04), back);
        panel.position.set(BOOKCASE_X, BOOKCASE_TOP / 2, BACK + 0.04);
        g.add(panel);
        for (const side of [-1, 1]) {
          const post = new Mesh(roundedBox(0.12, BOOKCASE_TOP, depth, 0.04), mint);
          post.position.set(BOOKCASE_X + side * (half - 0.06), BOOKCASE_TOP / 2, z);
          g.add(post);
        }
        const crown = new Mesh(roundedBox(BOOKCASE_WIDTH + 0.16, 0.14, depth + 0.1, 0.05), deep);
        crown.position.set(BOOKCASE_X, BOOKCASE_TOP + 0.05, z);
        g.add(crown);
        for (const y of [...SHELF_Y, 1.0]) {
          const board = new Mesh(roundedBox(BOOKCASE_WIDTH - 0.2, 0.08, depth - 0.04, 0.03), mint);
          board.position.set(BOOKCASE_X, y - 0.04, z);
          g.add(board);
        }
        // Scalloped trim under the crown.
        for (let index = 0; index < 9; index++) {
          const bump = kit.blob(
            deep,
            0.13,
            0.08,
            0.03,
            BOOKCASE_X - half + 0.2 + index * ((BOOKCASE_WIDTH - 0.4) / 8),
            BOOKCASE_TOP - 0.06,
            z + depth / 2,
          );
          g.add(bump);
        }
        for (const side of [-1, 1]) {
          const door = new Mesh(roundedBox(half - 0.2, 0.82, 0.05, 0.08), kit.mat('#b6e3cf'));
          door.position.set(BOOKCASE_X + side * (half / 2 - 0.02), 0.5, z + depth / 2);
          const knob = kit.blob(
            kit.mat('#f2c14e', { metalness: 0.4, roughness: 0.35 }),
            0.05,
            0.05,
            0.04,
            BOOKCASE_X + side * 0.14,
            0.55,
            z + depth / 2 + 0.04,
          );
          const heart = new Mesh(new ShapeGeometry(heartShape(0.09)), kit.mat('#f4a6bd'));
          heart.rotation.z = Math.PI;
          heart.position.set(BOOKCASE_X + side * (half / 2 - 0.02), 0.62, z + depth / 2 + 0.03);
          g.add(door, knob, heart);
        }
        // Feet.
        for (const side of [-1, 1])
          g.add(kit.can(deep, 0.06, 0.08, BOOKCASE_X + side * (half - 0.12), 0.0, z + 0.15));
        return g;
      }),
    );

    // The bed along the left, headboard at the far end, with a patchwork quilt and a pillow.
    const quilt = quiltTexture();
    quilt.wrapS = quilt.wrapT = RepeatWrapping;
    const cover = new Mesh(
      roundedBox(BED_LENGTH - 0.5, 0.1, BED_DEPTH + 0.08, 0.05),
      new MeshStandardMaterial({ map: quilt, roughness: 0.85 }),
    );
    cover.position.set(BED_X + 0.22, BED_Y - 0.05, BED_Z);
    // The extruded box maps its texture in world units: one patch is about a fifth of a unit.
    quilt.repeat.set(0.55, 0.55);
    this.scene.add(cover);
    this.scene.add(
      kit.bake('room-bed', () => {
        const g = new Group();
        const wood = kit.mat('#c48a52');
        const dark = kit.mat('#a8713a');
        const frame = new Mesh(roundedBox(BED_LENGTH, 0.22, BED_DEPTH, 0.06), wood);
        frame.position.set(BED_X, 0.27, BED_Z);
        const mattress = new Mesh(
          roundedBox(BED_LENGTH - 0.15, 0.16, BED_DEPTH - 0.08, 0.07),
          kit.mat('#fffaf0'),
        );
        mattress.position.set(BED_X, 0.46, BED_Z);
        g.add(frame, mattress);
        // A folded-back sheet edge and a fat pillow by the headboard.
        const fold = new Mesh(roundedBox(0.14, 0.12, BED_DEPTH + 0.1, 0.05), kit.mat('#fff1d6'));
        fold.position.set(BED_X + 0.22 - (BED_LENGTH - 0.5) / 2, BED_Y - 0.04, BED_Z);
        const pillow = kit.blob(
          kit.mat('#ffffff'),
          0.22,
          0.11,
          0.42,
          BED_X - BED_LENGTH / 2 + 0.32,
          0.62,
          BED_Z,
        );
        g.add(fold, pillow);
        for (const [x, height] of [
          [BED_X - BED_LENGTH / 2, 1.35],
          [BED_X + BED_LENGTH / 2, 0.85],
        ] as const) {
          const board = new Mesh(roundedBox(0.14, height, BED_DEPTH + 0.1, 0.12), dark);
          board.position.set(x, height / 2, BED_Z);
          const top = kit.blob(wood, 0.1, 0.1, 0.1, x, height, BED_Z - BED_DEPTH / 2);
          const top2 = kit.blob(wood, 0.1, 0.1, 0.1, x, height, BED_Z + BED_DEPTH / 2);
          g.add(board, top, top2);
        }
        // A moon on the headboard.
        const moon = kit.blob(
          kit.mat('#ffe08a', { emissive: '#ffcf6a', emissiveIntensity: 0.25 }),
          0.04,
          0.18,
          0.18,
          BED_X - BED_LENGTH / 2 + 0.08,
          1.05,
          BED_Z,
        );
        g.add(moon);
        return g;
      }),
    );

    // The little round table with a lace-edged cloth, and a mushroom stool beside it.
    this.scene.add(
      kit.bake('room-table', () => {
        const g = new Group();
        const wood = kit.mat('#c48a52');
        g.add(
          kit.can(wood, TABLE_RADIUS, 0.06, TABLE_X, TABLE_Y - 0.03, TABLE_Z),
          kit.can(kit.mat('#fff6e6'), TABLE_RADIUS + 0.06, 0.03, TABLE_X, TABLE_Y - 0.005, TABLE_Z),
          kit.can(wood, 0.07, TABLE_Y, TABLE_X, TABLE_Y / 2, TABLE_Z),
          kit.can(kit.mat('#a8713a'), 0.32, 0.06, TABLE_X, 0.03, TABLE_Z),
        );
        for (let index = 0; index < 18; index++) {
          const angle = (index / 18) * Math.PI * 2;
          g.add(
            kit.blob(
              kit.mat(index % 2 ? '#f7b6c8' : '#fff6e6'),
              0.07,
              0.06,
              0.03,
              TABLE_X + Math.sin(angle) * (TABLE_RADIUS + 0.06),
              TABLE_Y - 0.05,
              TABLE_Z + Math.cos(angle) * (TABLE_RADIUS + 0.06),
            ),
          );
        }
        const stool = { x: 2.55, z: 0.55 };
        g.add(
          kit.can(kit.mat('#fff1d6'), 0.12, 0.42, stool.x, 0.21, stool.z),
          kit.blob(kit.mat('#e0473c'), 0.36, 0.17, 0.36, stool.x, 0.44, stool.z),
        );
        for (let dot = 0; dot < 5; dot++) {
          const angle = (dot / 5) * Math.PI * 2 + 0.4;
          g.add(
            kit.blob(
              kit.mat('#ffffff'),
              0.06,
              0.03,
              0.06,
              stool.x + Math.sin(angle) * 0.2,
              0.54,
              stool.z + Math.cos(angle) * 0.2,
            ),
          );
        }
        return g;
      }),
    );
  }

  /** A string of fairy lights swagging along the beam. */
  private buildLights(): InstancedMesh {
    const bulbs = 30;
    const lights = new InstancedMesh(this.kit.smallBall, new MeshBasicMaterial(), bulbs);
    for (let index = 0; index < bulbs; index++) {
      const u = index / (bulbs - 1);
      const x = -SIDE + 0.3 + u * (SIDE * 2 - 0.6);
      const sag = Math.abs(Math.sin(u * Math.PI * 3));
      this.matrix.makeScale(0.05, 0.05, 0.05).setPosition(x, 4.08 - sag * 0.32, BACK + 0.3);
      lights.setMatrixAt(index, this.matrix);
      lights.setColorAt(index, this.tint.set('#ffd34d'));
    }
    const sag = (from: number, to: number, a: number) =>
      new Vector3(from + (to - from) * a, 4.08 - Math.sin(a * Math.PI) * 0.32, BACK + 0.3);
    this.scene.add(
      this.kit.bake('room-wire', () => {
        const g = new Group();
        const wire = this.kit.mat('#4a3020');
        const span = (SIDE * 2 - 0.6) / 3;
        for (let swag = 0; swag < 3; swag++) {
          const from = -SIDE + 0.3 + swag * span;
          for (let piece = 0; piece < 8; piece++)
            g.add(
              this.kit.rod(
                wire,
                sag(from, from + span, piece / 8),
                sag(from, from + span, (piece + 1) / 8),
                0.008,
              ),
            );
        }
        return g;
      }),
    );
    this.scene.add(lights);
    return lights;
  }
}
