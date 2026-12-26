import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  type Texture,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  shake,
  smooth,
  Spring,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone, turnOf } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { woolsOf } from './carpet-designs';
import { cloudAt, eveningOf, goneOf, heavensAt, mix, skyAt } from './carpet-evening';
import {
  FLIGHT,
  flightSeconds,
  HANG,
  LIFT,
  MISS_SECONDS,
  patternOf,
  weaveOf,
  type CarpetFrame,
  type Piece,
} from './carpet-frame';
import {
  type Box,
  cityOf,
  layoutFor,
  pieceBox,
  rollBox,
  scaleOf,
  type Layout,
  type Tower,
} from './carpet-layout';
import {
  carpetTexture,
  clothGeometry,
  makeFrame,
  makeLantern,
  makeMoth,
  makeRoll,
  makeTower,
  wave,
  windowShape,
} from './carpet-models';

export interface CarpetState {
  readonly frame: CarpetFrame;
  /** The time track lies across the top. */
  readonly timed: boolean;
}

const DISTANCE = 60;
/** How deep things stand behind the carpet, which hangs at 0. */
const CITY = -9;
const SKY = -30;
/** The world goes on this many boxes to every side. */
const AROUND = 1.35;
const STARS = 60;
/** Stars, a glow for each tower (at most nine with second chances), sun, moon and lantern. */
const PINS = STARS + 12 + 3;
const CLOUD_ROWS = 7;
/** How far the carpet comes forward where the child holds the fold. */
const CREASE = 0.6;

interface Cloth {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  piece: Piece;
  /** Its box while the carpet is in one piece, and hanging apart, from the middle of the carpet. */
  whole: Box;
  apart: Box;
  bornAt: number;
  bright: number;
  /** How far it still is from its place, while half a carpet moves under the other half. */
  readonly slide: { x: number; y: number };
}
interface Home extends Tower {
  readonly root: Group;
  readonly windows: MeshBasicMaterial;
  glow: number;
}

/**
 * The frame above the clouds. A carpet hangs on it, waves in the evening wind and comes apart where
 * the child folds it; when its number is right it takes off with Nella and the lantern, flies to its
 * tower and lights it up. With every lantern the evening gets darker and the city brighter. The page
 * writes the numbers over it. With calm motion everything is simply in its place.
 */
export class CarpetWorld extends Stage implements StateWorld<CarpetState> {
  private readonly kit = new Kit();
  private readonly fx = new ParticleSystem({ capacity: 420, pinned: PINS });
  private readonly sky = new HemisphereLight('#fff1f4', '#b79be0', 1.5);
  private readonly heaven = new Mesh(
    new PlaneGeometry(1, 1, 1, 6),
    new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  );
  private readonly sunLight = new MeshBasicMaterial({ color: '#fff0c2', toneMapped: false });
  private readonly sunDisc: Mesh;
  private readonly moonDisc: Mesh;
  private readonly clouds: InstancedMesh[] = [];
  private readonly cloudMaterial = new MeshStandardMaterial({ roughness: 1 });
  private readonly city = new Group();
  private readonly wood = new Group();
  /** Everything of this turn's carpet: hangs from the beam, and later flies. */
  private readonly rug = new Group();
  private readonly lantern = makeLantern(this.kit);
  private readonly moth = makeMoth(this.kit);
  private readonly bar: Mesh;
  private readonly misses = new EventCounter();
  private readonly tilt = new Spring(0, { frequency: 2.4, damping: 0.35 });
  private readonly warm = new Color('#ffcf5a');
  private readonly white = new Color('#ffffff');
  private readonly smoke = new Color('#8d86a8');
  private readonly tint = new Color();
  private readonly tint2 = new Color();
  private readonly dummy = new Object3D();

  private homes: Home[] = [];
  private cloths: Cloth[] = [];
  private falling?: { readonly mesh: Mesh; readonly at: number };
  private texture?: Texture;
  private roll?: Mesh;
  private state?: CarpetState;
  private at?: Layout;
  private sized = false;
  private turnKey = '';
  /** The middle of the carpet in pixels, and its size. */
  private middle = { x: 0, y: 0, width: 1, height: 1 };
  private hungAt = -10;
  private missAt = -10;
  private happyAt = -10;
  private landed = true;
  private apart = 0;
  private droop = 0;
  private dusk = 0;
  private gone = 0;
  private painted = Number.NaN;
  private wasOut = false;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#c58acb' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-7, 6, 12);
    sun.color.set('#ffe2bd');
    fill.color.set('#ffdfe8');
    fill.intensity = 0.55;
    this.sunDisc = new Mesh(kit.disc, this.sunLight);
    this.moonDisc = new Mesh(
      kit.disc,
      new MeshBasicMaterial({ color: '#fbf4ff', toneMapped: false }),
    );
    this.heaven.geometry.setAttribute('color', new Float32BufferAttribute(new Float32Array(42), 3));
    this.bar = new Mesh(kit.cylinder, kit.mat('#7a1f55'));
    scene.add(
      this.sky,
      this.heaven,
      this.sunDisc,
      this.moonDisc,
      this.city,
      this.wood,
      this.rug,
      this.fx,
    );
    scene.add(this.lantern.root, this.moth.root, this.bar);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.sync(this.state.frame, true);
  }

  setState(state: CarpetState) {
    const last = this.state;
    this.state = state;
    if (this.sized) this.sync(state.frame, false, last?.frame);
  }

  // ---- Bringing the scene in line with the frame --------------------------------------------------

  private sync(frame: CarpetFrame, settled: boolean, last?: CarpetFrame) {
    const { loom, turn, towers, design } = frame;
    const key = JSON.stringify([turn, loom, towers, design, this.state!.timed]);
    const now = this.elapsed;
    const first = this.turnKey === '';
    const newTurn = first || (!!last && last.turn !== turn);
    if (key !== this.turnKey || settled) {
      this.turnKey = key;
      this.arrive(frame);
      this.misses.take(frame.misses);
      if (newTurn) {
        this.hungAt = first ? -10 : now;
        this.happyAt = frame.mood === 'happy' ? now - flightSeconds : -10;
        this.landed = true;
        this.apart = frame.cut ? 1 : 0;
      } else if (frame.mood === 'happy' && last && last.mood !== 'happy') this.takeOff(now);
      return;
    }
    if (this.misses.take(frame.misses)) this.missAt = now;
    if (frame.mood === 'happy' && last?.mood !== 'happy') this.takeOff(now);
    if (frame.pieces !== last?.pieces || frame.cut !== last?.cut) this.hang(frame, now);
    if (frame.cut && !last?.cut) this.tilt.kick(2.6);
    this.hangRoll(frame);
  }
  private takeOff(now: number) {
    this.happyAt = now;
    this.landed = false;
    this.missAt = -10;
  }

  private arrive(frame: CarpetFrame) {
    const { state, scene } = this;
    const at = (this.at = layoutFor(this.width, this.height, frame.loom, state!.timed));
    aimFarCamera(
      this.camera,
      {
        width: at.width,
        height: at.height,
        scale: scaleOf(at),
        cx: at.width / 2,
        cy: at.height / 2,
      },
      { pitch: 0, distance: DISTANCE },
    );
    this.buildSky(at);
    this.buildCity(at, frame);
    this.buildClouds(at);
    this.wood.clear();
    const unit = this.long(at.unit);
    this.wood.add(
      makeFrame(this.kit, {
        left: this.x(at.posts[0]),
        right: this.x(at.posts[1]),
        beam: this.y(at.beam),
        deck: this.y(at.deck),
        unit,
      }),
    );
    this.buildDeck(at);
    for (const { mesh } of this.cloths) this.drop(mesh);
    this.cloths = [];
    if (this.falling) this.drop(this.falling.mesh);
    this.falling = undefined;
    this.texture?.dispose();
    this.texture = carpetTexture(frame.design, weaveOf(frame.loom), {
      holes: frame.loom.holes,
      // Halves that change places have no ten to look for.
      thread: !frame.loom.weave,
    });
    if (this.roll) scene.remove(this.roll);
    this.roll = undefined;
    this.bar.material = this.kit.mat(woolsOf(frame.design)[3]!);
    this.hang(frame, -10);
    this.hangRoll(frame);
  }
  private drop(mesh: Mesh) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    (mesh.material as MeshStandardMaterial).dispose();
  }

  // Pixels of the box to units of the world, for something `z` units nearer than the carpet.
  private long(px: number, z = 0): number {
    return (px / scaleOf(this.at!)) * ((DISTANCE - z) / DISTANCE);
  }
  private x(px: number, z = 0): number {
    return this.long(px - this.at!.width / 2, z);
  }
  private y(px: number, z = 0): number {
    return this.long(this.at!.height / 2 - px, z);
  }

  private hang(frame: CarpetFrame, bornAt: number) {
    const { at, texture, rug } = this;
    if (!at || !texture) return;
    const { pieces, loom } = frame;
    const whole = { cut: false, pieces };
    const boxes = pieces.map((piece) => pieceBox(at, piece, whole));
    const left = Math.min(...boxes.map(({ x }) => x));
    const top = Math.min(...boxes.map(({ y }) => y));
    const was = this.middle;
    if (pieces.length) {
      const right = Math.max(...boxes.map(({ x, width }) => x + width));
      const bottom = Math.max(...boxes.map(({ y, height }) => y + height));
      this.middle = {
        x: (left + right) / 2,
        y: (top + bottom) / 2,
        width: right - left,
        height: bottom - top,
      };
    }
    const from = (box: Box): Box => ({
      ...box,
      x: this.long(box.x - this.middle.x),
      y: this.long(this.middle.y - box.y),
    });
    // The strip that was only basted on falls off.
    const old = this.cloths;
    const spare = old.find(({ piece }) => piece.spare);
    if (spare && !pieces.some((piece) => piece.spare)) {
      old.splice(old.indexOf(spare), 1);
      if (this.calm) this.drop(spare.mesh);
      else this.falling = { mesh: spare.mesh, at: this.elapsed };
    }
    for (const { mesh } of old.splice(pieces.length)) this.drop(mesh);
    this.cloths = pieces.map((piece, n) => {
      const before = old[n];
      const box = boxes[n]!;
      const same =
        before &&
        patternOf(before.piece).c === patternOf(piece).c &&
        before.piece.strips === piece.strips &&
        before.piece.knots === piece.knots;
      const mesh =
        before?.mesh ??
        new Mesh(
          new BufferGeometry(),
          new MeshStandardMaterial({
            map: texture,
            roughness: 0.95,
            alphaTest: 0.5,
            side: DoubleSide,
          }),
        );
      if (!same) {
        mesh.geometry.dispose();
        mesh.geometry = clothGeometry({ ...piece, ...patternOf(piece) }, weaveOf(loom), {
          width: this.long(box.width),
          height: this.long(box.height),
        });
      }
      if (!before) rug.add(mesh);
      mesh.material.transparent = piece.spare;
      mesh.material.opacity = piece.spare ? 0.72 : 1;
      const apart = from(pieceBox(at, piece, { cut: true, pieces }));
      const slide = { x: 0, y: 0 };
      if (before && loom.kind === 'swap' && before.piece.c !== piece.c) {
        slide.x = before.apart.x + this.long(was.x - this.middle.x) - apart.x;
        slide.y = before.apart.y - this.long(was.y - this.middle.y) - apart.y;
      }
      return {
        mesh,
        piece,
        whole: from(box),
        apart,
        slide,
        // A piece that was not there a moment ago unrolls.
        bornAt: before ? before.bornAt : loom.kind === 'share' ? bornAt : -10,
        bright: before?.bright ?? 1,
      };
    });
  }
  private hangRoll(frame: CarpetFrame) {
    const { at, scene } = this;
    if (!at) return;
    if (!frame.roll) {
      if (this.roll) scene.remove(this.roll);
      this.roll = undefined;
      return;
    }
    if (!this.roll) scene.add((this.roll = makeRoll(this.kit, frame.design)));
    const box = rollBox(at, frame);
    this.roll.userData['x'] = this.x(box.x + box.width / 2);
    this.roll.position.set(
      this.roll.userData['x'] as number,
      this.y(box.y + box.height / 2),
      this.long(box.width / 2),
    );
    this.roll.scale.set(this.long(box.width), this.long(box.height), this.long(box.width));
  }

  // ---- The evening, the clouds and the city ---------------------------------------------------------

  private buildSky({ width, height, horizon }: Layout) {
    const { heaven } = this;
    // The bands: far above, the top of the picture, two thirds down, the clouds, and below.
    const rows = [-height, 0, horizon * 0.55, horizon, height * 0.8, height, height * 4];
    const position = heaven.geometry.getAttribute('position');
    rows.forEach((y, row) => {
      for (const side of [0, 1])
        position.setXYZ(
          row * 2 + side,
          this.x(side ? width * 4 : -width * 3, SKY),
          this.y(y, SKY),
          SKY,
        );
    });
    position.needsUpdate = true;
    heaven.frustumCulled = false;
    this.painted = Number.NaN;
  }
  private paintSky() {
    if (Math.abs(this.painted - this.dusk) < 0.004) return;
    this.painted = this.dusk;
    const { dusk, heaven, tint, tint2 } = this;
    const rows = skyAt(dusk);
    const color = heaven.geometry.getAttribute('color');
    [0, 0, 1, 2, 3, 4, 4].forEach((row, n) => {
      tint.set(rows[row]!);
      for (const side of [0, 1]) color.setXYZ(n * 2 + side, tint.r, tint.g, tint.b);
    });
    color.needsUpdate = true;
    const late = Math.max(0, dusk);
    this.sky.intensity = 1.5 - late * 0.35;
    this.sun.intensity = 2.1 - late * 0.7;
    this.sun.color.set('#ffe2bd').lerp(tint2.set('#cdbcff'), late);
    this.cloudMaterial.color.set(cloudAt(dusk));
  }

  private buildCity(at: Layout, frame: CarpetFrame) {
    for (const { windows } of this.homes) windows.dispose();
    this.city.clear();
    const make = (tower: Tower, special: boolean, dim: boolean): Home => {
      const root = new Group();
      const tall = this.long(tower.tall, CITY);
      const half = tower.half / tower.tall;
      const body = makeTower(this.kit, half, tower.roof, special);
      const windows = new MeshBasicMaterial({ color: '#43357c' });
      const lights = new Mesh(
        this.kit.shape(`windows ${half.toFixed(3)}`, () => windowShape(half)),
        windows,
      );
      lights.position.z = half * 1.22;
      root.add(body, lights);
      root.scale.setScalar(tall);
      root.position.set(this.x(tower.x, CITY), this.y(tower.y, CITY), dim ? CITY - 2 : CITY);
      this.city.add(root);
      return { ...tower, root, windows, glow: 0 };
    };
    const last = frame.towers - 1;
    this.homes = cityOf(at, frame.towers).map((tower, n) => make(tower, n === last, false));
    this.homes.forEach(
      (home, n) => (home.glow = n < frame.lit - +(frame.mood === 'happy' && !this.landed) ? 1 : 0),
    );
    // The city goes on to both sides, behind whatever stands beside the box.
    const each = Math.max(70, at.width / frame.towers);
    for (const side of [-1, 1])
      for (let n = 1; n <= 5; n++) {
        const tall = at.height * (0.3 + 0.1 * Math.abs(Math.sin(n * 3.1 + side)));
        make(
          {
            x: (side < 0 ? 0 : at.width) + side * each * n,
            y: at.horizon + at.height * 0.17,
            tall,
            half: Math.min(each * 0.26, at.height * 0.06),
            roof: n % 2,
          },
          false,
          true,
        );
      }
  }

  private buildClouds({ width, height, horizon, deck }: Layout) {
    for (const row of this.clouds) {
      this.scene.remove(row);
      row.dispose();
    }
    this.clouds.length = 0;
    const colors = ['#ffc4c6', '#ffd0cb', '#ffdcd3', '#ffe8de', '#fff2ea', '#ffffff', '#fdf6fb'];
    const base = Math.max(30, Math.min(width / 9, height / 7));
    for (let row = 0; row < CLOUD_ROWS; row++) {
      // The front rows roll by under the deck.
      const front = row >= 4;
      const z = front ? 1.5 + (row - 4) * 1.2 : -7.5 + row * 1.6;
      const y = front
        ? deck + base * (1 + (row - 4) * 0.75)
        : horizon + height * (0.12 + row * 0.115);
      const r = base * (1 + row * 0.09);
      const count = Math.ceil((width * AROUND * 2) / (r * 0.78));
      const mesh = new InstancedMesh(this.kit.smallBall, this.cloudMaterial, count);
      for (let n = 0; n < count; n++) {
        const px = width / 2 + (n - count / 2) * r * 0.78;
        // Big puffs and small ones on top of them, like a cumulus.
        const small = n % 2;
        const size = r * (small ? 0.62 : 1) * (0.8 + 0.4 * Math.abs(Math.sin(n * 2.7 + row)));
        this.dummy.position.set(
          this.x(px, z),
          this.y(y + Math.sin(n * 1.7 + row * 2) * r * 0.24 - small * r * 0.4, z),
          z,
        );
        this.dummy.scale.set(
          this.long(size, z),
          this.long(size * 0.72, z),
          this.long(size * 0.6, z),
        );
        this.dummy.updateMatrix();
        mesh.setMatrixAt(n, this.dummy.matrix);
        mesh.setColorAt(n, this.tint.set(colors[row]!));
      }
      mesh.frustumCulled = false;
      this.clouds.push(mesh);
      this.scene.add(mesh);
    }
  }

  private buildDeck({ width, height, deck, unit }: Layout) {
    const { kit, wood } = this;
    const planks = Math.ceil((width * 1.5) / (unit * 1.7));
    const mesh = kit.bake(`deck ${width} ${height} ${unit}`, () => {
      const root = new Group();
      const each = this.long(unit * 1.7);
      const box = kit.shape('plank', () => new BoxGeometry(1, 1, 1));
      const colors = ['#b87b48', '#c78a55', '#ad7040'];
      for (let n = 0; n < planks; n++) {
        const plank = new Mesh(box, kit.mat(colors[n % 3]!));
        plank.scale.set(each * 0.97, this.long(unit * 0.55), 2.4);
        plank.position.set((n - (planks - 1) / 2) * each, this.y(deck + unit * 0.28), 0.4);
        root.add(plank);
      }
      return root;
    });
    wood.add(mesh);
  }

  // ---- Every frame -------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at, calm } = this;
    if (!state || !at) return;
    const { frame } = state;
    const gone = goneOf(frame);
    this.gone = followGone(this.gone, gone, dt, calm);
    const evening = eveningOf(gone, frame.lit / frame.towers);
    this.dusk = calm ? evening : approach(this.dusk, evening, gone === null ? 0.9 : 3, dt);
    this.paintSky();
    const fly = frame.mood === 'happy' ? t - this.happyAt : -1;
    const arrived = fly >= (calm ? 0 : flightSeconds);
    if (arrived && !this.landed) {
      this.landed = true;
      if (!calm) this.celebrate(frame);
    }
    this.lightCity(frame, at, arrived, dt, t);
    this.weave(frame, dt, t, fly);
    this.travel(frame, at, dt, t, fly);
    this.drift(t);
    this.fallOff(t);
    this.fx.update(dt);
  }

  private drift(t: number) {
    if (this.calm) return;
    this.clouds.forEach((row, n) => {
      row.position.x = Math.sin(t * 0.09 + n * 1.4) * 0.35;
      row.position.y = Math.sin(t * 0.5 + n) * 0.05;
    });
  }

  private lightCity(frame: CarpetFrame, at: Layout, arrived: boolean, dt: number, t: number) {
    const { calm, homes, fx, warm, white } = this;
    const lit = frame.mood === 'happy' && !arrived ? frame.lit - 1 : frame.lit;
    let slot = 0;
    homes.forEach((home, n) => {
      const goal = n < lit ? 1 : 0;
      home.glow = calm ? goal : approach(home.glow, goal, 5, dt);
      home.windows.color.set('#43357c').lerp(this.tint.set('#ffe27a'), home.glow);
      const { x, y, z } = home.root.position;
      const beat = calm ? 1 : 0.94 + 0.06 * Math.sin(t * 3 + n * 2);
      const size = this.long(Math.max(home.half * 6, 40), CITY);
      fx.pin(slot++, x, y + home.root.scale.y * 0.6, z + 1.4, size, warm, home.glow * 0.42 * beat);
    });
    while (slot < 12) fx.pin(slot++, 0, 0, 0, 0, warm, 0);
    // The sun goes down beside the carpet, the stars come out and the moon rises. Without a clock only as far as the city is lit.
    const timed = frame.candle !== null;
    const late = timed || this.gone > 0 ? this.gone : Math.max(0, this.dusk) * 0.6;
    const { radius, sun, moon } = heavensAt(at, late);
    const night = clamp01((late - 0.45) * 4);
    [
      { disc: this.sunDisc, spot: sun, glow: 0.55 * (1 - late * 0.5) },
      { disc: this.moonDisc, spot: moon, glow: night * 0.3 },
    ].forEach(({ disc, spot, glow }) => {
      disc.position.set(this.x(spot.x, SKY + 2), this.y(spot.y, SKY + 2), SKY + 2);
      disc.scale.setScalar(this.long(radius, SKY + 2));
      const { x, y, z } = disc.position;
      fx.pin(slot++, x, y, z + 1, this.long(radius * 6, SKY), warm, glow);
    });
    this.moonDisc.visible = night > 0;
    this.sunLight.color.set(mix('#fff0c2', '#ff8a5c', clamp01(late * 1.2)));
    for (let n = 0; n < STARS; n++) {
      const sx = at.width * (((n * 0.618) % 1) * 2.6 - 0.8);
      const sy = at.horizon * (((n * 0.377) % 1) * 1.5 - 0.6);
      const beat = calm ? 1 : 0.7 + 0.3 * Math.sin(t * (1.2 + (n % 5) * 0.3) + n);
      fx.pin(
        slot++,
        this.x(sx, SKY + 3),
        this.y(sy, SKY + 3),
        SKY + 3,
        this.long(11 + (n % 4) * 5, SKY),
        white,
        // One after the other they come out.
        Math.max(
          clamp01(this.dusk * 1.5 - 0.15) * (timed ? 0 : 1),
          turnOf(this.gone, n + 6, STARS + 6, 3),
        ) * beat,
        ParticleShape.Sparkle,
      );
    }
  }

  /** The pieces: where they hang, how they wave, and which one is asked about. */
  private weave(frame: CarpetFrame, dt: number, t: number, fly: number) {
    const { calm, cloths, middle } = this;
    const goal = frame.cut ? 1 : 0;
    this.apart = calm ? goal : approach(this.apart, goal, 11, dt);
    const since = t - this.missAt;
    const sad = since > 0 && since < MISS_SECONDS ? Math.sin((since / MISS_SECONDS) * Math.PI) : 0;
    this.droop = calm ? 0 : approach(this.droop, sad, 14, dt);
    const swing = calm ? 0 : this.tilt.step(dt);
    const free = fly > 0 && !calm ? smooth(fly / LIFT) : 0;
    const asks = frame.pieces.some(({ active }) => active);
    const whole = { width: this.long(middle.width), height: this.long(middle.height) };
    const hung = calm ? 1 : easeOut((t - this.hungAt) / HANG);
    for (const cloth of cloths) {
      const { mesh, piece, whole: one, apart } = cloth;
      const k = this.apart;
      const { slide } = cloth;
      slide.x = calm ? 0 : approach(slide.x, 0, 5, dt);
      slide.y = calm ? 0 : approach(slide.y, 0, 5, dt);
      const x = one.x + (apart.x - one.x) * k + slide.x;
      const y = one.y + (apart.y - one.y) * k + slide.y;
      const dim = asks && !piece.active ? 0.74 : 1;
      cloth.bright = calm ? dim : approach(cloth.bright, dim, 9, dt);
      mesh.material.color.setScalar(cloth.bright);
      const lift = piece.active && asks ? 0.35 : 0;
      mesh.position.set(x, y, lift * k);
      mesh.rotation.set(0, 0, 0);
      const born = calm ? 1 : easeOutBack((t - cloth.bornAt) / 0.5);
      mesh.scale.set(Math.max(0.01, born), 1, 1);
      if (frame.fold !== null) {
        // Held at the crease, which comes a little forward: the two halves lean back from it.
        const first = piece.column === 0;
        const wide = this.long(one.width);
        const lean = Math.min(0.3, CREASE / wide);
        mesh.rotation.y = first ? -lean : lean;
        mesh.position.z = first ? CREASE - wide * Math.sin(lean) : CREASE;
        if (first) mesh.position.x = x + wide * (1 - Math.cos(lean));
      }
      mesh.rotation.x = swing * 0.12;
      const px = one.x + whole.width / 2;
      const py = whole.height / 2 - one.y;
      if (!calm || !mesh.userData['still']) {
        wave(mesh.geometry, { x: px, y: py }, whole, {
          wind: 1,
          t: calm ? 0 : t,
          droop: this.droop,
          free,
        });
        mesh.userData['still'] = calm;
      }
    }
    this.rug.scale.set(1, Math.max(0.02, hung), 1);
    // The rest of the roll at its lower edge, while it unrolls.
    const { bar } = this;
    bar.visible = hung < 0.985 && cloths.length > 0 && frame.loom.kind !== 'share';
    if (bar.visible) {
      const r = this.long(this.at!.unit * 0.42) * (1 - hung * 0.75);
      bar.scale.set(r, whole.width, r);
      bar.position.set(
        this.x(middle.x),
        this.y(middle.y - middle.height / 2) - whole.height * hung,
        r * 0.6,
      );
      bar.rotation.set(-t * 9, 0, Math.PI / 2);
    }
    if (this.roll && !calm) {
      this.roll.rotation.y = Math.sin(t * 0.8) * 0.25;
      this.roll.position.x =
        (this.roll.userData['x'] as number) + shake(t, this.missAt, MISS_SECONDS, 0.12);
    }
  }

  /** The carpet, Nella and the lantern: on the frame, or on their way to the tower. */
  private travel(frame: CarpetFrame, at: Layout, dt: number, t: number, fly: number) {
    const { rug, middle, calm, moth, lantern } = this;
    const unit = this.long(at.unit);
    const homeX = this.x(middle.x);
    const homeY = this.y(middle.y);
    const hung = rug.scale.y;
    const tall = this.long(middle.height);
    const size = unit * 1.5;
    if (fly < 0) {
      rug.rotation.set(0, 0, 0);
      rug.scale.set(1, hung, 1);
      // It hangs by its upper edge.
      rug.position.set(homeX, homeY + (tall / 2) * (1 - hung), 0);
      this.sit(frame, at, t, unit);
      return;
    }
    const lift = calm ? 1 : smooth(fly / LIFT);
    const go = calm ? 1 : smooth((fly - LIFT * 0.8) / (FLIGHT + LIFT * 0.2));
    const target = this.homes[Math.min(frame.lit, this.homes.length) - 1]!;
    const wide = this.long(middle.width);
    // In the air it is as wide as a third of the picture, at the tower as wide as its roof.
    const inAir = Math.min(1, this.long(Math.min(at.width * 0.42, 330)) / wide);
    const atHome = this.long(Math.max(target.half * 3.4, 46), CITY + 3) / wide;
    const small = 1 + (inAir - 1) * lift;
    const scale = small + (atHome - small) * go;
    const { x: tx, y: ty } = target.root.position;
    const top = ty + target.root.scale.y * 0.52;
    const side = tx >= homeX ? 1 : -1;
    const hover = calm ? 0 : Math.sin(t * 2.2) * 0.12;
    const up = homeY + lift * unit * 1.2;
    const z = lift * 2.2 * (1 - go) + (CITY + 3) * go;
    rug.position.set(
      homeX + (tx - homeX) * go + Math.sin(go * Math.PI) * side * -unit * 1.6,
      up + (top - up) * go + Math.sin(go * Math.PI) * unit * 1.8 + hover * lift,
      z,
    );
    const bank = Math.sin(go * Math.PI) * 0.35;
    rug.rotation.set(-1.12 * lift, 0, -bank * side);
    rug.scale.setScalar(Math.max(0.02, scale));
    // The two riders hop on while it lifts off.
    const riders = unit * 1.35 * (1 + (Math.min(1, (atHome * wide) / (size * 1.6)) - 1) * go);
    const hop = calm ? 1 : smooth((fly - 0.12) / (LIFT * 0.85));
    const over = Math.sin(hop * Math.PI) * unit * 1.1;
    const seat = (along: number) => {
      const across = wide * scale * 0.17 * along;
      return {
        x: rug.position.x + across,
        y: rug.position.y + Math.sin(-bank * side) * across + 0.05 * riders,
        z: rug.position.z + 0.5,
      };
    };
    const post = this.perch(at, unit);
    const ride = (body: Group, from: { x: number; y: number }, along: number) => {
      const to = seat(along);
      body.position.set(
        from.x + (to.x - from.x) * hop,
        from.y + (to.y - from.y) * hop + over,
        0.4 + (to.z - 0.4) * hop,
      );
      body.rotation.set(0, 0, -bank * side * 0.6);
      body.scale.setScalar(unit * 1.5 + (riders - unit * 1.5) * hop);
    };
    ride(moth.root, post.moth, -1);
    ride(lantern.root, post.lantern, 1);
    this.flutter(t, 1);
    this.burn(frame, dt, t);
    if (!calm && go > 0.02 && go < 0.97) this.trail(wide * scale);
  }

  private perch(at: Layout, unit: number) {
    const y = this.y(at.beam) + unit * 0.62;
    return {
      moth: { x: this.x(at.posts[0]), y },
      lantern: { x: this.x(at.posts[1]), y },
    };
  }
  /** Nella on the left post, the lantern on the right one. */
  private sit(frame: CarpetFrame, at: Layout, t: number, unit: number) {
    const { moth, lantern, calm } = this;
    const post = this.perch(at, unit);
    const since = t - this.missAt;
    const no = since > 0 && since < MISS_SECONDS;
    const come = calm ? 1 : easeOutBack((t - this.hungAt) / 0.55);
    // Now and then she cannot sit still.
    const beat = t % 6;
    const hop = !calm && beat < 0.7 ? Math.sin((beat / 0.7) * Math.PI) * unit * 0.4 : 0;
    moth.root.position.set(
      post.moth.x - (1 - come) * unit * 2,
      post.moth.y + hop + (1 - come) * unit * 2,
      0.4,
    );
    moth.root.rotation.set(0, 0, 0);
    moth.root.scale.setScalar(unit * 1.5);
    moth.head.rotation.y =
      no && !calm ? Math.sin(since * 15) * 0.6 * (1 - since / MISS_SECONDS) : 0.35;
    moth.head.rotation.x = no ? 0.15 : 0;
    this.flutter(t, hop > 0 || come < 0.99 ? 1 : 0.12);
    lantern.root.position.set(post.lantern.x, post.lantern.y, 0.4);
    lantern.root.scale.setScalar(unit * 1.5 * Math.max(0.01, come));
    lantern.root.rotation.set(0, 0, calm ? 0 : Math.sin(t * 1.4) * 0.05);
    this.burn(frame, 0, t);
  }
  private flutter(t: number, strength: number) {
    const beat = this.calm ? 0 : Math.sin(t * (strength > 0.5 ? 24 : 3)) * (0.12 + strength * 0.5);
    this.moth.wings[0].rotation.y = 0.3 + beat;
    this.moth.wings[1].rotation.y = -0.3 - beat;
  }

  /** The candle burns down with the time; when it is out, a thread of smoke rises. */
  private burn(frame: CarpetFrame, _dt: number, t: number) {
    const { candle, flame, glass, root } = this.lantern;
    // On the way it always burns: Nella has lit a new one.
    const flies = frame.mood === 'happy';
    const share = frame.candle === null || (flies && frame.candle === 0) ? 0.8 : frame.candle;
    const out = share === 0;
    const tall = 0.05 + share * 0.38;
    candle.scale.y = tall;
    candle.position.y = 0.14 + tall / 2;
    const low = share < 0.25 && !out;
    const flicker = this.calm ? 1 : 1 + Math.sin(t * (low ? 23 : 11)) * (low ? 0.3 : 0.1);
    flame.visible = !out;
    flame.position.y = 0.2 + tall + 0.03;
    flame.scale.set(0.06, 0.11 * flicker, 0.06);
    glass.visible = !out;
    const { x, y, z } = root.position;
    const s = root.scale.y;
    this.fx.pin(
      PINS - 1,
      x,
      y + flame.position.y * s,
      z + 0.4,
      s * 2.6 * flicker,
      this.warm,
      out ? 0 : 0.62,
    );
    if (out && !this.calm && (!this.wasOut || Math.random() < 0.12)) {
      const spec = this.fx.spec.reset();
      spec.shape = ParticleShape.Smoke;
      spec.life = 1.3;
      spec.size = 0.35 * s;
      spec.grow = 1.4;
      spec.alpha = 0.6;
      spec.cover = 0.9;
      spec.color.copy(this.smoke);
      this.fx.emit(x, y + 0.6 * s, z + 0.5, (Math.random() - 0.5) * 0.3, 0.9 * s, 0);
    }
    this.wasOut = out;
  }

  private trail(wide: number) {
    if (Math.random() > 0.6) return;
    const spec = this.fx.spec.reset();
    spec.shape = Math.random() < 0.5 ? ParticleShape.Sparkle : ParticleShape.Star;
    spec.life = 0.9;
    spec.size = 0.45;
    spec.color.copy(Math.random() < 0.5 ? this.warm : this.white);
    const { x, y, z } = this.rug.position;
    this.fx.emit(
      x + (Math.random() - 0.5) * wide,
      y - 0.1,
      z + 0.3,
      (Math.random() - 0.5) * 0.4,
      -0.5 - Math.random() * 0.5,
      0,
    );
  }

  /** The tower lights up; with the last one the whole city does. */
  private celebrate(frame: CarpetFrame) {
    const burst = (home: Home, count: number, speed: number) => {
      const { x, y, z } = home.root.position;
      const spec = this.fx.spec.reset();
      spec.life = 1.2;
      spec.size = 0.5;
      for (let n = 0; n < count; n++) {
        spec.shape = n % 3 ? ParticleShape.Sparkle : ParticleShape.Star;
        spec.color.copy(n % 2 ? this.warm : this.white);
        const angle = (n / count) * Math.PI * 2;
        const v = speed * (0.6 + Math.random() * 0.7);
        this.fx.emit(
          x,
          y + home.root.scale.y * 0.62,
          z + 2.5,
          Math.cos(angle) * v,
          Math.sin(angle) * v + 0.6,
          0,
        );
      }
    };
    const target = this.homes[frame.lit - 1];
    if (target) burst(target, 26, 2.6);
    if (frame.special) for (const home of this.homes) burst(home, 14, 3.4);
  }

  private fallOff(t: number) {
    const { falling } = this;
    if (!falling) return;
    const since = t - falling.at;
    if (since > 1.1) {
      this.drop(falling.mesh);
      this.falling = undefined;
      return;
    }
    const { mesh } = falling;
    mesh.position.y -= since * 0.32;
    mesh.position.x += 0.02;
    mesh.position.z = 1;
    mesh.rotation.z = -since * 1.6;
  }

  override dispose() {
    for (const { mesh } of this.cloths) this.drop(mesh);
    if (this.falling) this.drop(this.falling.mesh);
    for (const { windows } of this.homes) windows.dispose();
    for (const row of this.clouds) row.dispose();
    this.texture?.dispose();
    this.cloudMaterial.dispose();
    this.heaven.geometry.dispose();
    this.heaven.material.dispose();
    this.sunLight.dispose();
    (this.moonDisc.material as MeshBasicMaterial).dispose();
    super.dispose();
    this.kit.dispose();
  }
}
