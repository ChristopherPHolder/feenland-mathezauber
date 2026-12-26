import {
  BackSide,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import {
  approach,
  bounce,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  shake,
  smooth,
} from '../../shared/three/motion';
import { ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { buildHero, type HeroModel } from '../../shared/three/hero/hero';
import { LUMI_AVATAR } from '../../core/players/hero';
import { duskOf } from './market-dusk';
import { Evening, EVENING_PINS } from './market-evening';
import { MarketFrame, MONEY_LOOK, trackInset } from './market-frame';
import { Impatience } from './market-impatience';
import { GOOD_IDS, GoodId } from './market-levels';
import {
  buildCustomer,
  buildGood,
  buildPack,
  buildBasket,
  buildMoney,
  buildOlli,
  buildPriceTag,
  COIN_RADIUS,
  CustomerModel,
  Kit,
  moneyWidth,
  NOTE_SIZE,
  Olli,
  PriceTag,
  roundedBox,
  CUSTOMER_LOOKS,
} from './market-models';
import { Denomination, isNote } from './market-money';
import { buildStoreroom } from './market-storeroom';

/** The counter's top surface. */
const TOP = 1.07;
/** Where things stand on the counter. */
const GOOD_AT = new Vector3(1.0, TOP, 0.36);
const TAG_AT = new Vector3(1.68, TOP, 0.42);
const TILL_AT = new Vector3(-1.72, TOP, 0.3);
const TRAY_AT = new Vector3(-0.42, TOP, 0.42);
const OLLI_AT = new Vector3(-0.45, 0.22, -0.62);
const HERO_AT = new Vector3(2.55, 0.78, 0.78);
/** The role swap: the hero floats behind the counter at the till, Olli watches by the window. */
const HERO_TILL = new Vector3(-0.45, 0.86, -0.5);
const OLLI_ASIDE = new Vector3(-1.85, 0.22, -1.45);
/** The customer stands on a little wooden step so they can see over the counter. */
const STEP_HEIGHT = 0.42;
const CUSTOMER_SCALE = 0.95;
/** The note handed over to pay leans on the till's front. */
const NOTE_AT = new Vector3(-1.72, TOP, 0.76);
/** Where Olli counts the change out onto the counter, from left to right. */
const CHANGE_AT = new Vector3(-1.3, TOP, 0.74);

/**
 * Paying with a note and getting change (shopper role), in seconds after `pays`: the note goes
 * into the till, Olli counts the change out one coin at a time, then it slides over to the hero's
 * basket. The treat still flies as in `PAY_SECONDS`.
 */
export const CHANGE_SECONDS = {
  /** The note is in the drawer. */
  noteIn: 0.5,
  /** The first change coin lands on the counter; the others follow this far apart. */
  firstCoin: 0.8,
  coinGap: 0.15,
  /** The change starts sliding to the hero (later if there are more than four pieces). */
  slide: 1.3,
  /** It is in her basket. */
  done: 1.75,
} as const;

/** A row of two or three treats along the counter; each gets its own tag on the front edge. */
const ROW_X: Readonly<Record<number, readonly number[]>> = {
  2: [1.05, 1.7],
  3: [0.95, 1.47, 1.99],
};
/** The counter's front edge, where the row's tags clip on. */
const EDGE_Z = 0.885;
/** Treats in a row pop on and fly off one after another, this many seconds apart. */
const POP_STAGGER = 0.12;
const FLY_STAGGER = 0.08;
/** The tray's inner size, in its own plane, and how far it leans back. */
const TRAY_W = 2.05;
const TRAY_H = 0.64;
const TRAY_LEAN = -0.95;
/** The hollow tree: its wall is a cylinder round this centre. */
const TREE_CENTRE = new Vector3(0, 0, 1.2);
const TREE_RADIUS = 4.6;

/** Where treats sit in the hero's basket, most visible first. */
const BASKET_SLOTS: readonly (readonly [number, number, number])[] = [
  [0.0, 0.06, 0.08],
  [-0.1, 0.03, 0.01],
  [0.1, 0.03, 0.01],
  [-0.05, 0.05, -0.07],
  [0.06, 0.05, -0.07],
  [0.0, 0.02, -0.02],
];

/**
 * The pay animation, in seconds after the till is asked to ring. The page can wait for
 * `PAY_SECONDS.landed` before it shows the reward card.
 */
export const PAY_SECONDS = {
  /** The coins slide off the tray into the till. */
  coinsGone: 0.6,
  /** The drawer pops open with a ring. */
  ring: 0.35,
  /** The treat starts its hop into the basket (or back to the shelf). */
  lift: 0.5,
  /**
   * It lands; the hero does a little hop. With two or three treats they leave 0.08 s apart from
   * 0.45 s and the last one lands by about 1.23 s.
   */
  landed: 1.2,
  /** Everything has settled. */
  done: 1.55,
} as const;

/** Tray pieces: where each coin or note sits in the tray's plane, wrapping into two rows. */
export function trayLayout(values: readonly Denomination[]): {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}[] {
  if (!values.length) return [];
  const gap = 0.05;
  const room = TRAY_W - 0.14;
  for (let scale = 1; ; scale *= 0.88) {
    const rows: number[][] = [[]];
    let width = 0;
    values.forEach((value, index) => {
      const w = moneyWidth(value) * scale;
      if (width + w > room && rows.at(-1)!.length) {
        rows.push([]);
        width = 0;
      }
      rows.at(-1)!.push(index);
      width += w + gap * scale;
    });
    if (rows.length <= 2 || scale < 0.4) {
      const places: { x: number; y: number; scale: number }[] = [];
      const rowY = rows.length === 1 ? [TRAY_H / 2] : [TRAY_H * 0.71, TRAY_H * 0.29];
      rows.forEach((row, r) => {
        const total =
          row.reduce((sum, i) => sum + moneyWidth(values[i]) * scale, 0) +
          gap * scale * (row.length - 1);
        let x = -total / 2;
        for (const i of row) {
          const w = moneyWidth(values[i]) * scale;
          places[i] = { x: x + w / 2, y: rowY[Math.min(r, 1)], scale };
          x += w + gap * scale;
        }
      });
      return places;
    }
  }
}

interface TrayPiece {
  readonly value: Denomination;
  readonly mesh: Group;
  /** When it dropped onto the tray; −∞ for pieces that were simply there. */
  readonly born: number;
}

interface Flight {
  readonly object: Object3D;
  readonly from: Vector3;
  readonly to: Vector3;
  readonly scaleFrom: number;
  readonly scaleTo: number;
  readonly start: number;
  readonly end: number;
  readonly lift: number;
  /** Stays in the scene when it lands, because it has another flight to make. */
  readonly keep?: boolean;
  /** Coins and notes keep their face to the child instead of spinning. */
  readonly flat?: boolean;
  /** A treat (or, at the hero's till, the change) on its way into someone's basket. */
  readonly into?: 'hero' | 'customer';
  /** Runs once when it lands. */
  readonly land?: () => void;
}

const SKY_STOPS = [
  { at: 0, top: '#7ec8f2', bottom: '#dff3ff', sun: '#fff2a8', hill: '#7bbf6a' },
  { at: 0.55, top: '#f4a35a', bottom: '#ffe0a8', sun: '#ffb347', hill: '#6a9e57' },
  { at: 1, top: '#3b2d6b', bottom: '#b0607a', sun: '#ff6b5a', hill: '#3d4f4a' },
];

function skyAt(sunset: number) {
  const a = sunset <= 0.55 ? SKY_STOPS[0] : SKY_STOPS[1];
  const b = sunset <= 0.55 ? SKY_STOPS[1] : SKY_STOPS[2];
  const t = clamp01((sunset - a.at) / (b.at - a.at));
  const mix = (x: string, y: string) => '#' + new Color(x).lerp(new Color(y), t).getHexString();
  return {
    top: mix(a.top, b.top),
    bottom: mix(a.bottom, b.bottom),
    sun: mix(a.sun, b.sun),
    hill: mix(a.hill, b.hill),
  };
}

/** Warm vertical wood grain for the inside of the hollow tree. */
function barkTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#b07a4a';
  c.fillRect(0, 0, 256, 64);
  const shades = ['#9c6a3e', '#c08a58', '#a87344', '#8f5f37'];
  for (let x = 0; x < 256; x += 6) {
    c.fillStyle = shades[(x * 7) % shades.length];
    c.globalAlpha = 0.55;
    c.fillRect(x, 0, 3 + ((x * 13) % 4), 64);
  }
  c.globalAlpha = 1;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.repeat.set(5, 1);
  return texture;
}

/**
 * The Fairy Market in 3D: the inside of a hollow tree with a wooden counter, Olli the otter
 * behind it with the brass till, the hero at the end
 * with the basket, shelves of treats, a round window whose sky turns to sunset, lanterns that
 * glow gold for Lucky Shopper and the hero's own little shelf filling up with everything ever
 * bought.
 *
 * It only draws the frame: the treat with its price tag, the coins on the tray, and short
 * scenes for each event (a coin drops in, the till rings and the treat hops into the basket,
 * Olli shakes his head kindly, everyone cheers at the end). Every control stays in the DOM.
 */
export class MarketWorld extends Stage implements StateWorld<MarketFrame> {
  private readonly kit = new Kit();
  private olli: Olli;
  private hero: HeroModel;
  private heroKey = '';
  /** The hero's wicker basket; it moves to a new hero if the look changes. */
  private readonly basket: Group;
  private readonly basketItems: Group;
  private readonly tag: PriceTag;
  private readonly tray = new Group();
  private readonly till = new Group();
  private readonly drawer: Mesh;
  private readonly bell: Mesh;
  private readonly sky: CanvasTexture;
  private readonly lanterns: MeshStandardMaterial;
  private readonly lights: InstancedMesh;
  private readonly evening = new Evening(this.kit);
  private readonly fx = new ParticleSystem({ capacity: 110, pinned: EVENING_PINS + 1 });
  private readonly impatience = new Impatience(this.kit, EVENING_PINS);
  private readonly dayFill = new Color('#ffffff');
  private readonly nightFill = new Color('#8f86e8');
  private timed = false;
  private readonly warm = new PointLight('#ffcf85', 1.4, 9, 1.5);
  private readonly shelfSlots: Vector3[] = [];
  private readonly heroShelf = new Group();
  private readonly sparkles = new Group();
  private readonly confetti: InstancedMesh;
  private readonly confettiSeeds: {
    x: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    spin: number;
  }[] = [];
  private readonly probe = new Vector3();
  private readonly euler = new Euler();
  private readonly matrix = new Matrix4();
  private readonly frameBox: Vector3[];

  private frame?: MarketFrame;
  private pieces: TrayPiece[] = [];
  private paying: { mesh: Group; from: Vector3 }[] = [];
  /** The treats on the counter: the main one first, then the extras. */
  private counterGoods: Group[] = [];
  /** Tags on the counter's edge, one per treat in a row. */
  private readonly edgeTags: PriceTag[] = [];
  private goodCount = 1;
  /** When the last treat lands in the basket: the hero hops then. */
  private hopAt = -10;
  private role: MarketFrame['role'] = 'shopper';
  private narrow = false;
  /** Where the hero floats when nothing moves it, so its bob starts there. */
  private heroBaseY = HERO_AT.y;
  private customer: CustomerModel | null = null;
  private readonly customerAt = new Vector3();
  private customerEnterAt = -10;
  private readonly step: Mesh;
  /** The note or notes handed over to pay, lying by the till. */
  private notes: Group[] = [];
  private notesKey = '';
  /** The `pays` count whose change was counted out, so it is counted once. */
  private changeFor = -1;
  /** Until when the till's drawer stays open; 0 for the short ring. */
  private drawerUntil = 0;
  private goodKey = '';
  private popAt = -10;
  private paidTurn = -1;
  private flights: Flight[] = [];
  private basketKey = '';
  private shelfCount = -1;
  private skyKey = -1;
  private golden = false;
  private glow = 0;
  private payAt = -10;
  private payOutcome: MarketFrame['outcome'] = 'none';
  private slipAt = -10;
  private cheerAt = -10;
  private readonly payCount = new EventCounter();
  private readonly coinCount = new EventCounter();
  private readonly slipCount = new EventCounter();
  private readonly cheerCount = new EventCounter();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 34, background: '#3a2416' });
    const kit = this.kit;
    this.sun.position.set(-3, 8, 7);
    this.fill.intensity = 1.35;
    this.warm.position.set(0.4, 3.2, 1.2);
    this.scene.add(this.warm);

    // The hollow tree: a curved wall of warm grain, a plank floor and a round rug.
    const bark = barkTexture();
    const wall = new Mesh(
      new CylinderGeometry(
        TREE_RADIUS,
        TREE_RADIUS,
        7,
        40,
        1,
        true,
        Math.PI * 0.32,
        Math.PI * 1.36,
      ),
      new MeshStandardMaterial({ map: bark, side: BackSide, roughness: 0.9 }),
    );
    wall.position.set(TREE_CENTRE.x, 3.2, TREE_CENTRE.z);
    const floor = new Mesh(
      new CircleGeometry(TREE_RADIUS, 40),
      kit.mat('#9a6638', { roughness: 0.95 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.copy(TREE_CENTRE);
    const rug = new Mesh(new CircleGeometry(1.3, 32), kit.mat('#d98fa6'));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0.6, 0.01, 2.3);
    rug.scale.set(1.5, 1, 1);
    this.scene.add(wall, floor, rug, buildStoreroom(kit, bark));

    // The round window with its sky, top left on the wall.
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = skyCanvas.height = 256;
    this.sky = new CanvasTexture(skyCanvas);
    this.sky.colorSpace = SRGBColorSpace;
    const windowAt = this.onWall(-2.35, 2.95, 0.04);
    const pane = new Mesh(new CircleGeometry(0.64, 40), new MeshBasicMaterial({ map: this.sky }));
    pane.position.copy(windowAt.position);
    pane.rotation.y = windowAt.angle;
    const frameWood = kit.mat('#6b4226');
    const ring = new Mesh(new TorusGeometry(0.66, 0.08, 10, 40), frameWood);
    ring.position.copy(pane.position);
    ring.rotation.y = windowAt.angle;
    this.scene.add(pane, ring);
    for (const turn of [0, Math.PI / 2]) {
      const bar = new Mesh(new PlaneGeometry(1.3, 0.05), frameWood);
      bar.position
        .copy(pane.position)
        .add(new Vector3(0, 0, 0.01).applyAxisAngle(new Vector3(0, 1, 0), windowAt.angle));
      bar.rotation.set(0, windowAt.angle, turn);
      this.scene.add(bar);
    }

    // Shelves of treats on the back wall, and the hero's own shelf under the window.
    const plank = roundedBox(2.4, 0.08, 0.42, 0.03);
    const shelfWood = kit.mat('#c08a58');
    const stock: GoodId[] = [
      'honey',
      'teddy',
      'apple',
      'book',
      'cupcake',
      'ball',
      'flower',
      'wand',
      'kite',
      'cookie',
      'ribbon',
      'dragon',
    ];
    let stocked = 0;
    for (const [x, width, count] of [
      [0.55, 2.4, 4],
      [3.0, 1.3, 2],
    ] as const) {
      const at = this.onWall(x, 0, 0.25);
      for (const y of [1.75, 2.5, 3.25]) {
        const board = new Mesh(
          width === 2.4 ? plank : roundedBox(width, 0.08, 0.42, 0.03),
          shelfWood,
        );
        board.position.copy(at.position).setY(y);
        board.rotation.y = at.angle;
        this.scene.add(board);
        for (let slot = 0; slot < count; slot++) {
          const along = (slot - (count - 1) / 2) * (width / count);
          const place = new Vector3(along, y + 0.04, 0.05)
            .applyAxisAngle(new Vector3(0, 1, 0), at.angle)
            .add(new Vector3(at.position.x, 0, at.position.z));
          if (y === 3.25 && slot === count - 1 && x === 0.55) {
            // Olli's spare spot: put-back treats go here.
            this.shelfSlots.push(place);
            continue;
          }
          const good = buildGood(kit, stock[stocked++ % stock.length]);
          good.scale.setScalar(0.75);
          good.position.copy(place);
          good.rotation.y = at.angle;
          this.scene.add(good);
        }
      }
    }
    const heroAt = this.onWall(-2.35, 0, 0.25);
    for (const y of [1.45, 1.92]) {
      const board = new Mesh(roundedBox(1.5, 0.07, 0.36, 0.03), kit.mat('#d9a066'));
      board.position.copy(heroAt.position).setY(y);
      board.rotation.y = heroAt.angle;
      this.scene.add(board);
    }
    this.heroShelf.position.set(heroAt.position.x, 0, heroAt.position.z);
    this.heroShelf.rotation.y = heroAt.angle;
    this.scene.add(this.heroShelf);

    // A string of fairy lights along the top and two hanging lanterns.
    const bulbs = 40;
    this.lights = new InstancedMesh(kit.smallBall, new MeshBasicMaterial(), bulbs);
    for (let index = 0; index < bulbs; index++) {
      // On past the shop's edge, for a wide screen.
      const t = index / 25;
      const x = -3.4 + t * 7;
      const y = 3.95 - Math.sin(t * Math.PI) * 0.45 + Math.sin(t * Math.PI * 4) * 0.08;
      this.matrix
        .makeScale(0.055, 0.055, 0.055)
        .setPosition(x, y, -0.6 - Math.sin(t * Math.PI) * 0.6);
      this.lights.setMatrixAt(index, this.matrix);
    }
    this.scene.add(this.lights);
    this.lanterns = new MeshStandardMaterial({
      color: '#fff3c4',
      emissive: '#ffcf6a',
      emissiveIntensity: 0.6,
      roughness: 0.4,
    });
    const brass = kit.mat('#c99a3a', { metalness: 0.5, roughness: 0.35 });
    for (const x of [-1.35, 1.75]) {
      const lantern = new Group();
      lantern.position.set(x, 3.3, 0.2);
      lantern.add(
        kit.rod(brass, new Vector3(0, 0.25, 0), new Vector3(0, 1.4, 0), 0.012),
        kit.can(this.lanterns, 0.13, 0.26, 0, 0, 0),
        kit.can(brass, 0.16, 0.05, 0, 0.15, 0),
        kit.can(brass, 0.15, 0.04, 0, -0.14, 0),
      );
      const cap = new Mesh(kit.cone, brass);
      cap.scale.set(0.15, 0.12, 0.15);
      cap.position.y = 0.22;
      lantern.add(cap);
      this.scene.add(lantern);
    }

    // Olli stands behind the counter.
    this.olli = buildOlli(kit);
    this.olli.root.position.copy(OLLI_AT);
    this.evening.dress(this.olli);
    this.scene.add(this.olli.root, this.evening.root, this.impatience.cloud, this.fx);
    this.dayFill.copy(this.fill.color);

    // The counter: a warm wooden front with panels and a lighter top.
    const counter = new Group();
    const front = new Mesh(roundedBox(4.4, 1.0, 0.9, 0.08), kit.mat('#a8693a'));
    front.position.set(0, 0.5, 0.35);
    const top = new Mesh(roundedBox(4.62, 0.1, 1.04, 0.05), kit.mat('#dba56a'));
    top.position.set(0, TOP - 0.05, 0.35);
    counter.add(front, top);
    for (const x of [-1.5, 0, 1.5]) {
      const panel = new Mesh(roundedBox(1.2, 0.62, 0.04, 0.08), kit.mat('#93582e'));
      panel.position.set(x, 0.5, 0.81);
      counter.add(panel);
      const leaf = kit.blob(kit.mat('#6fbf7f'), 0.12, 0.06, 0.02, x, 0.5, 0.84);
      leaf.rotation.z = 0.5;
      counter.add(leaf);
    }
    this.scene.add(counter);

    // The brass till with a drawer that pops and a bell.
    this.till.position.copy(TILL_AT);
    const tillBrass = kit.mat('#d6a640', { metalness: 0.55, roughness: 0.3 });
    const box = new Mesh(roundedBox(0.66, 0.4, 0.52, 0.06), tillBrass);
    box.position.y = 0.32;
    const screen = new Mesh(roundedBox(0.5, 0.2, 0.06, 0.03), kit.mat('#7a4a1e'));
    screen.position.set(0, 0.6, -0.12);
    screen.rotation.x = -0.4;
    this.drawer = new Mesh(
      roundedBox(0.6, 0.12, 0.46, 0.03),
      kit.mat('#b9852c', { metalness: 0.5, roughness: 0.35 }),
    );
    this.drawer.position.set(0, 0.07, 0.02);
    this.bell = new Mesh(kit.hemisphere, kit.mat('#f6c945', { metalness: 0.6, roughness: 0.25 }));
    this.bell.scale.setScalar(0.08);
    this.bell.position.set(0.2, 0.52, 0.12);
    this.till.add(box, screen, this.drawer, this.bell);
    for (let key = 0; key < 6; key++) {
      const button = kit.can(
        kit.mat(key % 2 ? '#fff1d6' : '#f4c9d4'),
        0.035,
        0.03,
        -0.16 + (key % 3) * 0.12,
        0.53,
        0.04 + Math.floor(key / 3) * 0.1,
      );
      this.till.add(button);
    }
    this.scene.add(this.till);

    // The tray leans back toward Olli so the coins face the child.
    this.tray.position.copy(TRAY_AT);
    this.tray.rotation.x = TRAY_LEAN;
    const trayBoard = new Mesh(
      roundedBox(TRAY_W + 0.12, TRAY_H + 0.1, 0.06, 0.08),
      kit.mat('#c98d55'),
    );
    trayBoard.position.set(0, TRAY_H / 2, -0.04);
    const felt = new Mesh(
      roundedBox(TRAY_W, TRAY_H - 0.04, 0.02, 0.06),
      kit.mat('#3f7d5a', { roughness: 1 }),
    );
    felt.position.set(0, TRAY_H / 2, 0);
    const lip = new Mesh(roundedBox(TRAY_W + 0.16, 0.08, 0.14, 0.03), kit.mat('#a8693a'));
    lip.position.set(0, 0.0, 0.04);
    this.tray.add(trayBoard, felt, lip);
    this.scene.add(this.tray);

    // The price tag on its hook.
    this.tag = buildPriceTag(kit);
    this.tag.root.position.copy(TAG_AT);
    this.scene.add(this.tag.root);
    for (let index = 0; index < 3; index++) {
      const edge = buildPriceTag(kit, 'edge');
      edge.root.visible = false;
      this.edgeTags.push(edge);
      this.scene.add(edge.root);
    }

    // The hero floats (or rides a cloud) at the end of the counter with the basket.
    const basket = buildBasket(kit);
    this.basket = basket.root;
    this.basketItems = basket.items;
    this.hero = this.dressHero(LUMI_AVATAR);
    this.hero.root.position.copy(HERO_AT);
    this.hero.root.rotation.y = this.heroTurn();
    // The customer's step, for the role swap.
    this.step = new Mesh(roundedBox(0.66, STEP_HEIGHT, 0.56, 0.06), kit.mat('#b97a45'));
    this.step.visible = false;
    this.scene.add(this.step);

    // The big buy's sparkle ring round the treat.
    const ring2 = new Mesh(
      new TorusGeometry(0.42, 0.025, 8, 40),
      kit.mat('#ffd34d', { emissive: '#ffb300', emissiveIntensity: 0.8 }),
    );
    ring2.rotation.x = Math.PI / 2;
    this.sparkles.add(ring2);
    for (let index = 0; index < 6; index++) {
      const star = new Mesh(
        kit.sparkle,
        kit.mat(index % 2 ? '#ffe6a0' : '#f27aa8', {
          emissive: index % 2 ? '#ffcc33' : '#ff6fa8',
          emissiveIntensity: 0.7,
        }),
      );
      star.scale.set(0.05, 0.08, 0.05);
      this.sparkles.add(star);
    }
    this.sparkles.position.copy(GOOD_AT);
    this.sparkles.visible = false;
    this.scene.add(this.sparkles);

    // Confetti for the end of the round.
    const confettiCount = 48;
    this.confetti = new InstancedMesh(
      new PlaneGeometry(0.07, 0.11),
      new MeshBasicMaterial({ side: DoubleSide }),
      confettiCount,
    );
    const palette = ['#e0457b', '#ffd34d', '#3d8fe0', '#4fae55', '#ff9fb2', '#8a5cc7'];
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let index = 0; index < confettiCount; index++) {
      this.confetti.setColorAt(index, new Color(palette[index % palette.length]));
      this.confettiSeeds.push({
        x: -2.4 + rand() * 5.4,
        z: -0.2 + rand() * 1.6,
        vx: (rand() - 0.5) * 0.8,
        vy: 1.5 + rand() * 1.5,
        vz: (rand() - 0.5) * 0.4,
        spin: 3 + rand() * 6,
      });
    }
    this.confetti.visible = false;
    this.scene.add(this.confetti);

    this.paintLights(false);
    this.paintSky(0);
    this.frameBox = [
      new Vector3(-2.1, 0.45, 0.8),
      new Vector3(-0.5, 2.7, -0.6),
      new Vector3(-2.35, 2.2, 0.5),
      // The hero's side: placed in `layout`, closer in on narrow screens.
      new Vector3(),
      new Vector3(),
    ];
  }

  /**
   * Builds the hero for `spec` unless it already is that look: the player's own avatar, in
   * the old one's place, with the basket moved over into its hands.
   */
  private dressHero(spec: MarketFrame['hero']): HeroModel {
    const key = JSON.stringify(spec);
    if (key === this.heroKey) return this.hero;
    this.heroKey = key;
    const old = this.hero as HeroModel | undefined;
    const hero = buildHero(this.kit, spec);
    if (old) {
      hero.root.position.copy(old.root.position);
      hero.root.rotation.copy(old.root.rotation);
      hero.root.scale.copy(old.root.scale);
      old.root.removeFromParent();
      old.dispose();
    }
    hero.hold.add(this.basket);
    hero.root.rotation.y = this.heroTurn();
    this.scene.add(hero.root);
    this.hero = hero;
    return hero;
  }

  /** How far the hero turns from the child: a little toward Olli, or square on at the till. */
  private heroTurn(): number {
    return this.role === 'till' ? 0 : -0.45;
  }

  setState(frame: MarketFrame) {
    const now = this.elapsed;
    const previous = this.frame;
    this.frame = frame;
    const was = this.hero;
    this.dressHero(frame.hero);
    const shopping = frame.phase === 'shop';

    if (frame.role !== this.role || this.hero !== was || frame.timed !== this.timed) {
      this.role = frame.role;
      this.timed = frame.timed;
      // The cast moves (or a longer hero came), so the camera reframes.
      if (this.width > 1) this.layout(this.width / this.height);
      else this.placeCast();
    }
    this.syncCustomer(frame, previous, now);
    if (this.payCount.take(frame.pays)) this.startPay(frame, now);
    const dropped = this.coinCount.take(frame.coins) > 0;
    if (this.slipCount.take(frame.slips)) this.slipAt = now;
    if (this.cheerCount.take(frame.cheers)) this.startCheer(now);

    // New treats on the counter for a new turn (or a new level card).
    const goods = frame.empty
      ? []
      : [
          { good: frame.good, priceText: frame.priceText, count: frame.count },
          ...frame.extras,
        ].slice(0, 3);
    const key = `${frame.turn}|${goods.map((item) => item.good + (item.count ?? '')).join(',')}|${frame.big}|${frame.phase === 'intro' || frame.phase === 'complete'}`;
    const paidThisTurn = this.paidTurn === frame.turn && frame.phase !== 'intro';
    if (key !== this.goodKey && !(paidThisTurn && previous?.turn === frame.turn)) {
      this.goodKey = key;
      this.placeGoods(goods, frame.big, previous ? Math.max(now, this.payAt + 0.95) : -10);
      if (previous && previous.turn !== frame.turn) this.paidTurn = -1;
    }
    if (goods.length === 1) this.tag.setText(frame.priceText, frame.big);
    else
      goods.forEach((item, index) =>
        this.edgeTags[index].setText(item.priceText, frame.big && !index),
      );
    this.showTags();

    // Coins on the tray: only while shopping, never after this turn's purchase went through.
    this.syncTray(
      shopping && this.paidTurn !== frame.turn ? frame.tray : [],
      dropped ? now : -Infinity,
    );

    // The note handed over waits by the till until the purchase goes through.
    this.syncNotes(
      this.paidTurn !== frame.turn && frame.phase === 'shop' ? frame.paid : [],
      frame.turn,
    );
    if (
      frame.role === 'shopper' &&
      frame.change.length &&
      this.paidTurn === frame.turn &&
      this.changeFor !== frame.pays
    ) {
      this.changeFor = frame.pays;
      this.countChange(frame.change, Math.max(this.payAt, now - 0.3));
    }

    this.syncBasket();
    if (frame.shelf !== this.shelfCount) this.fillShelf(frame.shelf);
    if (frame.golden !== this.golden) this.paintLights(frame.golden);
    this.golden = frame.golden;
    if (Math.abs(frame.sunset - this.skyKey) > 0.004) this.paintSky(frame.sunset);
    this.draw();
  }

  /** Where a point on the tree's wall is, `inset` toward the room, and which way it faces. */
  private onWall(x: number, y: number, inset: number) {
    const dz = Math.sqrt(TREE_RADIUS ** 2 - (x - TREE_CENTRE.x) ** 2);
    const z = TREE_CENTRE.z - dz;
    const angle = Math.atan2(TREE_CENTRE.x - x, TREE_CENTRE.z - z);
    const position = new Vector3(x, y, z).add(
      new Vector3(Math.sin(angle), 0, Math.cos(angle)).multiplyScalar(inset),
    );
    return { position, angle };
  }

  private placeGoods(
    ids: readonly { readonly good: GoodId; readonly count?: number }[],
    big: boolean,
    popAt: number,
  ) {
    for (const good of this.counterGoods) good.removeFromParent();
    const row = ids.length > 1 ? ROW_X[ids.length] : [GOOD_AT.x];
    this.counterGoods = ids.map(({ good: id, count }, index) => {
      const good = count
        ? buildPack(this.kit, id, count, ids.length > 1 ? (ids.length > 2 ? 0.42 : 0.52) : 0.8)
        : buildGood(this.kit, id);
      good.userData['id'] = id;
      good.position.set(row[index], GOOD_AT.y, GOOD_AT.z);
      good.userData['size'] = count
        ? 1
        : ids.length === 1
          ? big
            ? 1.5
            : 1.15
          : big && !index
            ? 1.2
            : 1;
      good.userData['popAt'] = popAt < 0 ? popAt : popAt + index * POP_STAGGER;
      good.scale.setScalar(popAt < 0 ? good.userData['size'] : 0.001);
      this.scene.add(good);
      return good;
    });
    row.forEach((x, index) => {
      if (ids.length > 1) this.edgeTags[index].root.position.set(x, GOOD_AT.y, EDGE_Z);
    });
    this.sparkles.position.set(row[0], GOOD_AT.y, GOOD_AT.z);
    this.sparkles.scale.setScalar(ids.length > 1 ? 0.75 : 1);
    this.popAt = popAt;
    // An empty counter (Shop Day, before picking) keeps the one-treat framing.
    if (Math.max(1, ids.length) !== this.goodCount) {
      // The hero makes room for a row of treats, so the camera reframes.
      this.goodCount = Math.max(1, ids.length);
      if (this.width > 1) this.layout(this.width / this.height);
    }
  }

  /** Each treat's tag shows once its treat has popped on; the big buy's ring with the first. */
  private showTags() {
    const t = this.elapsed;
    const goods = this.counterGoods;
    const shown = (index: number) =>
      !!goods[index] && t >= (goods[index].userData['popAt'] as number);
    const texts = this.frame
      ? [this.frame.priceText, ...this.frame.extras.map((item) => item.priceText)]
      : [];
    const row = goods.length > 1;
    this.tag.root.visible = !row && shown(0) && !!texts[0];
    this.edgeTags.forEach((edge, index) => {
      edge.root.visible = row && shown(index) && !!texts[index];
    });
    this.sparkles.visible = !!this.frame?.big && shown(0);
  }

  private startPay(frame: MarketFrame, now: number) {
    this.payAt = now;
    this.payOutcome = frame.outcome;
    this.paidTurn = frame.turn;
    const till = this.role === 'till' && !!this.customer;
    const putBack = frame.outcome === 'putBack';
    const basket = new Vector3();
    (till ? this.customer!.basketItems : this.basketItems).getWorldPosition(basket);
    basket.y += 0.08;
    // The coins on the tray go into the till, or, at the hero's till, over to the customer.
    this.pieces.forEach((piece, index) => {
      if (!till || putBack) {
        this.paying.push({ mesh: piece.mesh, from: piece.mesh.position.clone() });
        return;
      }
      this.scene.attach(piece.mesh);
      const start = now + 0.3 + index * 0.06;
      this.flights.push({
        object: piece.mesh,
        from: piece.mesh.position.clone(),
        to: basket.clone(),
        scaleFrom: piece.mesh.scale.x,
        scaleTo: 0.2,
        start,
        end: start + 0.6,
        lift: 0.5,
        flat: true,
        into: 'customer',
      });
    });
    this.pieces = [];
    // The note slides into the till's open drawer.
    const drawer = this.till.localToWorld(new Vector3(0, 0.12, 0.42));
    this.notes.forEach((note, index) => {
      const start = now + 0.1 + index * 0.08;
      this.flights.push({
        object: note,
        from: note.position.clone(),
        to: drawer.clone(),
        scaleFrom: note.scale.x,
        scaleTo: 0.25,
        start,
        end: start + CHANGE_SECONDS.noteIn - 0.1,
        lift: 0.12,
        flat: true,
      });
    });
    const changing = this.notes.length > 0 && !till && !putBack;
    this.drawerUntil = this.notes.length && !putBack ? now + (changing ? 1.4 : 0.8) : 0;
    this.notes = [];

    const goods = this.counterGoods;
    this.counterGoods = [];
    this.showTags();
    const single = goods.length === 1;
    this.hopAt = now + PAY_SECONDS.landed;
    goods.forEach((good, index) => {
      // Of several offers only the ones that were bought go into the basket.
      const back = putBack || (!!frame.chosen && !frame.chosen.includes(index));
      const start = back
        ? now + 0.25 + index * 0.1
        : single
          ? now + PAY_SECONDS.lift
          : now + 0.45 + index * FLY_STAGGER;
      const end = single ? now + PAY_SECONDS.landed : start + (back ? 0.85 : 0.7);
      const id = good.userData['id'] as GoodId;
      this.flights.push({
        object: good,
        from: good.position.clone(),
        to: back
          ? this.shelfSlots[0].clone().add(new Vector3((index - 1) * 0.15, 0, 0))
          : basket.clone(),
        scaleFrom: good.scale.x,
        scaleTo: back ? 0 : 0.4,
        start,
        end,
        lift: 0.9 + index * 0.1,
        into: back ? undefined : till ? 'customer' : 'hero',
        land: till && !back ? () => this.addToCustomerBasket(id) : undefined,
      });
      if (!back) this.hopAt = Math.max(this.hopAt, end);
    });
  }

  /**
   * Olli counts the change out of the drawer onto the counter, one piece after another, and
   * then it all slides over into the hero's basket.
   */
  private countChange(values: readonly Denomination[], base: number) {
    const drawer = this.till.localToWorld(new Vector3(0, 0.16, 0.42));
    const basket = new Vector3();
    this.basketItems.getWorldPosition(basket);
    basket.y += 0.1;
    const scale = 0.85;
    let x = CHANGE_AT.x;
    let landed = base + CHANGE_SECONDS.firstCoin;
    const placed = values.map((value, index) => {
      const half = (moneyWidth(value) * scale) / 2;
      const high = (isNote(value) ? NOTE_SIZE[value][1] / 2 : COIN_RADIUS[value]) * scale;
      const spot = new Vector3(x + half, CHANGE_AT.y + high * 0.85 + 0.02, CHANGE_AT.z);
      x += half * 2 + 0.06;
      const mesh = buildMoney(this.kit, value);
      mesh.rotation.x = -0.55;
      mesh.scale.setScalar(0.001);
      this.scene.add(mesh);
      const start = base + CHANGE_SECONDS.firstCoin - 0.25 + index * CHANGE_SECONDS.coinGap;
      landed = start + 0.25;
      this.flights.push({
        object: mesh,
        from: drawer.clone(),
        to: spot,
        scaleFrom: 0.3,
        scaleTo: scale,
        start,
        end: landed,
        lift: 0.3,
        flat: true,
        keep: true,
      });
      return { mesh, spot };
    });
    const slide = Math.max(base + CHANGE_SECONDS.slide, landed + 0.08);
    placed.forEach(({ mesh, spot }, index) => {
      const start = slide + index * 0.03;
      this.flights.push({
        object: mesh,
        from: spot,
        to: basket.clone(),
        scaleFrom: scale,
        scaleTo: 0.15,
        start,
        end: start + 0.42,
        lift: 0.45,
        flat: true,
      });
    });
  }

  /** The note or notes handed over to pay, leaning on the till's front. */
  private syncNotes(values: readonly Denomination[], turn: number) {
    const key = `${turn}|${values.join(',')}`;
    if (key === this.notesKey) return;
    this.notesKey = key;
    for (const note of this.notes) note.removeFromParent();
    this.notes = values.map((value, index) => {
      const note = buildMoney(this.kit, value);
      // A small coin that comes with a note stands beside it, so both can be read.
      note.position.set(
        NOTE_AT.x + index * (isNote(value) ? 0.08 : 0.38),
        NOTE_AT.y + 0.15 + index * 0.02,
        NOTE_AT.z + index * 0.03,
      );
      note.rotation.set(-0.35, 0, index * 0.06);
      this.scene.add(note);
      return note;
    });
  }

  /** At the hero's till: the animal who is buying, walking in when a new one comes. */
  private syncCustomer(frame: MarketFrame, previous: MarketFrame | undefined, now: number) {
    const kind = this.role === 'till' ? frame.customer : null;
    if (kind === (this.customer?.kind ?? null)) {
      if (this.customer && previous && previous.turn !== frame.turn)
        for (const child of [...this.customer.basketItems.children]) child.removeFromParent();
      return;
    }
    // Goods still flying to a customer who has gone (a slow device) go with them.
    if (this.customer)
      this.flights = this.flights.filter((flight) => {
        if (flight.into !== 'customer') return true;
        flight.object.removeFromParent();
        return false;
      });
    this.customer?.root.removeFromParent();
    this.customer = null;
    this.step.visible = !!kind;
    if (!kind) return;
    const customer = buildCustomer(this.kit, kind);
    customer.root.scale.setScalar(CUSTOMER_SCALE);
    customer.root.position.copy(this.customerAt);
    customer.root.rotation.y = -0.4;
    this.scene.add(customer.root);
    this.customer = customer;
    this.impatience.dress(customer, CUSTOMER_LOOKS[kind].paw);
    this.customerEnterAt = previous && previous.phase !== 'intro' ? now : -10;
  }

  private addToCustomerBasket(id: GoodId) {
    const items = this.customer?.basketItems;
    if (!items) return;
    const good = buildGood(this.kit, id);
    const [x, y, z] = BASKET_SLOTS[Math.min(items.children.length, BASKET_SLOTS.length - 1)];
    good.scale.setScalar(0.4);
    good.position.set(x, y, z);
    items.add(good);
  }

  /**
   * Puts everyone in their place for the role: the hero at the end of the counter with Olli at his
   * till, or the hero at the till with Olli watching by the window and the customer on their step.
   * A row of treats or a narrow board moves the spot at the end of the counter.
   */
  private placeCast() {
    const row = this.goodCount > 1;
    const spot = new Vector3(
      this.narrow ? (row ? 2.5 : 2.05) : row && this.goodCount > 2 ? 2.75 : HERO_AT.x,
      HERO_AT.y,
      this.narrow ? (row ? 1.0 : 1.2) : HERO_AT.z,
    );
    const till = this.role === 'till';
    this.hero.root.position.copy(till ? HERO_TILL : spot);
    this.hero.root.rotation.y = this.heroTurn();
    this.hero.root.scale.setScalar(till ? 1.12 : 1);
    this.basket.visible = !till;
    this.heroBaseY = this.hero.root.position.y;
    this.olli.root.position.copy(till ? OLLI_ASIDE : OLLI_AT);
    this.olli.root.rotation.y = till ? 0.45 : 0;
    this.customerAt.set(spot.x, STEP_HEIGHT, spot.z + 0.1);
    this.step.position.set(spot.x, STEP_HEIGHT / 2, spot.z + 0.1);
    this.customer?.root.position.copy(this.customerAt);
    // The customer and their step need a little more room than the hero.
    const right = spot.x + (till ? 0.6 : 0.45);
    this.frameBox[3].set(right, till ? STEP_HEIGHT : 0.45, spot.z + (till ? 0.1 : 0));
    this.frameBox[4].set(right, 2.25, spot.z);
  }

  private startCheer(now: number) {
    this.cheerAt = now;
    this.confetti.visible = !this.calm;
  }

  private syncTray(values: readonly Denomination[], born: number) {
    const same =
      values.length === this.pieces.length &&
      values.every((value, index) => this.pieces[index].value === value);
    if (same) return;
    // Keep the pieces still on the tray, so they glide to their new places; add the rest.
    const unused = [...this.pieces];
    const grew = values.length > this.pieces.length;
    const next = values.map((value): TrayPiece => {
      const keep = unused.findIndex((piece) => piece.value === value);
      if (keep >= 0) return unused.splice(keep, 1)[0];
      const mesh = buildMoney(this.kit, value);
      this.tray.add(mesh);
      return { value, mesh, born: grew ? born : -Infinity };
    });
    for (const piece of unused) piece.mesh.removeFromParent();
    const places = trayLayout(values);
    next.forEach((piece, index) => {
      const place = places[index];
      piece.mesh.userData['target'] = new Vector3(place.x, place.y, 0.04);
      piece.mesh.userData['scale'] = place.scale;
      if (piece.born !== -Infinity || !piece.mesh.userData['placed']) {
        piece.mesh.position.set(place.x, place.y, 0.04);
        piece.mesh.scale.setScalar(place.scale);
        piece.mesh.userData['placed'] = true;
      }
    });
    this.pieces = next;
  }

  /** The hero's basket shows the treats bought this round, once they have landed. */
  private syncBasket() {
    const frame = this.frame;
    if (!frame) return;
    const flying = this.flights.filter(
      (flight) => flight.into === 'hero' && this.elapsed < flight.end,
    ).length;
    const shown = frame.basket.slice(0, Math.max(0, frame.basket.length - flying)).slice(-6);
    const key = shown.join(',');
    if (key === this.basketKey) return;
    this.basketKey = key;
    const items = this.basketItems;
    for (const child of [...items.children]) child.removeFromParent();
    // The newest treat sits on top at the front; older ones settle behind it.
    [...shown].reverse().forEach((id, index) => {
      const good = buildGood(this.kit, id);
      const [x, y, z] = BASKET_SLOTS[index];
      good.scale.setScalar(0.4);
      good.position.set(x, y, z);
      good.rotation.y = 0.45;
      items.add(good);
    });
  }

  private fillShelf(count: number) {
    this.shelfCount = count;
    for (const child of [...this.heroShelf.children]) child.removeFromParent();
    GOOD_IDS.slice(0, Math.max(0, Math.min(12, count))).forEach((id, index) => {
      const good = buildGood(this.kit, id);
      const row = Math.floor(index / 6);
      good.scale.setScalar(0.38);
      good.position.set(-0.6 + (index % 6) * 0.24, (row ? 1.45 : 1.92) + 0.04, 0.03);
      this.heroShelf.add(good);
    });
  }

  private paintLights(golden: boolean) {
    const colors = golden ? ['#ffd34d', '#ffe9a0'] : ['#ff9fb2', '#ffd34d', '#8fd0ff', '#b8f0b0'];
    const color = new Color();
    for (let index = 0; index < this.lights.count; index++)
      this.lights.setColorAt(index, color.set(colors[index % colors.length]));
    this.lights.instanceColor!.needsUpdate = true;
    // Lucky Shopper's golden coins: every coin and note metal glows a little.
    for (const look of Object.values(MONEY_LOOK))
      for (const tone of [look.rim, look.fill]) {
        const metal = this.kit.mat(tone, { metalness: 0.45, roughness: 0.35 });
        metal.emissive.set(golden ? '#ffb300' : '#000000');
        metal.emissiveIntensity = golden ? 0.35 : 0;
      }
  }

  private paintSky(sunset: number) {
    this.skyKey = sunset;
    const canvas = this.sky.image as HTMLCanvasElement;
    const c = canvas.getContext('2d')!;
    const look = skyAt(sunset);
    const gradient = c.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, look.top);
    gradient.addColorStop(1, look.bottom);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 256, 256);
    // The sun sinks from high in the window to behind the hills.
    const sunY = 70 + sunset * 170;
    c.fillStyle = look.sun;
    c.globalAlpha = 0.35;
    c.beginPath();
    c.arc(150, sunY, 46, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    c.beginPath();
    c.arc(150, sunY, 30, 0, Math.PI * 2);
    c.fill();
    if (sunset > 0.8) {
      // The moon comes up where the sun was at midday.
      const rise = (sunset - 0.8) * 5;
      c.globalAlpha = rise;
      c.fillStyle = '#fff3c4';
      c.beginPath();
      c.arc(120, 128 - rise * 40, 30, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;
    }
    if (sunset > 0.75) {
      c.fillStyle = '#fff6d0';
      c.globalAlpha = (sunset - 0.75) * 4;
      for (const [x, y] of [
        [50, 50],
        [90, 30],
        [200, 60],
        [120, 80],
        [220, 30],
      ])
        c.fillRect(x, y, 3, 3);
      c.globalAlpha = 1;
    }
    c.fillStyle = look.hill;
    c.beginPath();
    c.moveTo(0, 256);
    c.lineTo(0, 200);
    c.quadraticCurveTo(70, 160, 140, 198);
    c.quadraticCurveTo(200, 175, 256, 190);
    c.lineTo(256, 256);
    c.fill();
    this.sky.needsUpdate = true;
    // The room's light follows the sun outside.
    this.sun.color.set(skyAt(sunset).sun).lerp(new Color('#fff6e0'), 1 - sunset * 0.6);
    const dusk = duskOf(sunset);
    this.sun.intensity = 2.3 - sunset * 0.9 - dusk * 0.75;
    this.fill.intensity = 1.35 - dusk * 0.5;
    this.fill.color.copy(this.dayFill).lerp(this.nightFill, dusk * 0.8);
  }

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height } = this;
    // On narrow boards the hero (or the customer) stands in front of the counter's end, so the
    // shop can come closer.
    this.narrow = aspect < 1.45;
    this.placeCast();
    // The time track takes the top of the picture.
    const inset = this.timed ? trackInset(height) : 0;
    const room = { x: width * 0.97, y: (height - inset) * 0.92 };
    let distance = 5;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 60) {
      distance *= 1.03;
      box = this.aim(distance);
    }
    const dx = (box.left + box.right) / 2 - width / 2;
    // Sit the counter near the bottom: spare room goes to the shelves and lanterns above.
    const dy = box.bottom - height * 0.97;
    this.camera.setViewOffset(width, height, dx, dy, width, height);
    if (this.timed) this.evening.hang((z) => this.heightAt(inset, z));
  }

  /** How high a point `y` pixels under the top edge of the picture is, at the depth `z`. */
  private heightAt(y: number, z: number) {
    const { position } = this.camera;
    this.camera.updateMatrixWorld();
    const ray = this.probe.set(0, 1 - (2 * y) / this.height, 0.5).unproject(this.camera);
    ray.sub(position);
    return position.y + (ray.y * (z - position.z)) / ray.z;
  }

  private aim(distance: number) {
    const camera = this.camera;
    const pitch = (10 * Math.PI) / 180;
    camera.position.set(0.3, 1.5 + Math.sin(pitch) * distance, 0.3 + Math.cos(pitch) * distance);
    camera.lookAt(0.3, 1.5, 0.3);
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
    const pay = t - this.payAt;
    const slip = t - this.slipAt;
    const cheer = t - this.cheerAt;

    const tillRole = this.role === 'till';
    const bought = this.payOutcome === 'bought';
    const cheering = cheer >= 0 && cheer < 2.4 ? Math.sin(clamp01(cheer / 2.4) * Math.PI) : 0;
    // At the hero's till, everyone is glad when a customer pays.
    const glad =
      tillRole && bought && pay >= 0.9 && pay < 2.1 ? Math.sin(((pay - 0.9) / 1.2) * Math.PI) : 0;
    const slipping = slip >= 0 && slip < 0.9 ? Math.sin(clamp01(slip / 0.9) * Math.PI) : 0;

    // Olli: a gentle bob, reaching for the till, a kind head shake, arms up to cheer. When the hero
    // works the till he only watches proudly and cheers.
    const olli = this.olli;
    olli.body.position.y = calm ? 0 : Math.sin(t * 1.7) * 0.02;
    let reachTill = 0;
    let reachGood = 0;
    if (!tillRole && pay >= 0 && pay < 0.9 && this.payOutcome !== 'putBack')
      reachTill = Math.sin(clamp01(pay / 0.9) * Math.PI);
    if (!tillRole && this.drawerUntil && pay >= 0.5 && pay < 1.4)
      reachTill = Math.max(reachTill, Math.sin(clamp01((pay - 0.5) / 0.9) * Math.PI) * 0.8);
    if (!tillRole && pay >= 0 && pay < 1.2 && this.payOutcome === 'putBack')
      reachGood = Math.sin(clamp01(pay / 1.2) * Math.PI);
    const olliCheer = Math.max(cheering, glad);
    const wave = calm ? 0 : Math.sin(t * 9) * 0.25 * olliCheer;
    olli.arms[0].rotation.z = -0.22 - reachTill * 0.9 - olliCheer * 2.3 + wave;
    olli.arms[0].rotation.x = -reachTill * 0.6;
    olli.arms[1].rotation.z = 0.22 + reachGood * 2.2 + olliCheer * 2.3 - wave;
    olli.arms[1].rotation.x = -reachGood * 0.3;
    olli.head.rotation.y =
      (tillRole ? 0.25 : shake(t, this.slipAt, 0.9, 0.35)) + (calm ? 0 : Math.sin(t * 0.6) * 0.06);
    olli.head.rotation.z =
      !tillRole && slipping ? 0.1 * slipping : calm ? 0 : Math.sin(t * 0.9) * 0.03;
    if (olliCheer && !calm) olli.body.position.y += Math.abs(Math.sin(t * 6)) * 0.08 * olliCheer;

    // The hero: floating, wings fluttering, a hop when a treat lands, a spin for the cheer. At the
    // till she reaches for the drawer and shrugs kindly at a slip.
    const hero = this.hero;
    const hopLength = PAY_SECONDS.done - PAY_SECONDS.landed;
    const hop =
      bought && t > this.hopAt && t < this.hopAt + hopLength
        ? Math.sin(((t - this.hopAt) / hopLength) * Math.PI)
        : 0;
    hero.root.position.y =
      this.heroBaseY +
      (calm ? 0 : Math.sin(t * 2.1) * 0.05) +
      (tillRole ? 0 : hop * 0.22) +
      cheering * 0.15;
    hero.body.rotation.y =
      cheer >= 0 && cheer < 1.2 && !calm ? smooth(cheer / 1.2) * Math.PI * 2 : 0;
    const shrug = tillRole ? slipping : 0;
    hero.head.rotation.z = shrug * 0.2 + (calm ? 0 : Math.sin(t * 1.3) * 0.06);
    const reach = tillRole && pay >= 0 && pay < 0.9 ? Math.sin(clamp01(pay / 0.9) * Math.PI) : 0;
    hero.gesture({ carry: !tillRole, reach, shrug, cheer: cheering });

    // The customer hops in on a new turn, hops for joy when the treat lands, waves, tilts their
    // head at a slip and wags their tail.
    const customer = this.customer;
    if (customer) {
      const enter = clamp01((t - this.customerEnterAt) / 0.9);
      const away = calm ? 0 : 1 - easeOut(enter);
      const hopIn =
        calm || enter >= 1 ? 0 : Math.abs(Math.sin(enter * Math.PI * 3)) * 0.22 * (1 - enter);
      const joy = Math.max(glad, cheering);
      customer.root.position.set(
        this.customerAt.x + away * 3.2,
        this.customerAt.y + hopIn + hop * 0.25,
        this.customerAt.z,
      );
      customer.body.position.y = calm ? 0 : Math.sin(t * 2) * 0.012;
      customer.arms[1].rotation.set(
        -0.95 * (1 - joy),
        0,
        0.35 + joy * 2.1 + (calm ? 0 : Math.sin(t * 10) * 0.3 * joy),
      );
      customer.head.rotation.z = slipping ? 0.35 * slipping : calm ? 0 : Math.sin(t * 1.1) * 0.04;
      customer.tail.rotation.y = calm ? 0 : Math.sin(t * (3 + joy * 8)) * (0.15 + joy * 0.3);
    }
    const frame = this.frame;
    this.impatience.update(
      customer,
      { patience: frame?.patience ?? null, served: frame?.phase === 'solved', calm },
      this.customerAt,
      this.fx,
      dt,
      t,
    );
    hero.animate(t, calm, cheering);

    // The tray: new coins drop in, pieces glide to their places, and wobble on a slip.
    for (const piece of this.pieces) {
      const target = piece.mesh.userData['target'] as Vector3 | undefined;
      if (!target) continue;
      const age = t - piece.born;
      const mesh = piece.mesh;
      mesh.position.x = approach(mesh.position.x, target.x, 14, dt);
      mesh.position.y = approach(mesh.position.y, target.y, 14, dt);
      mesh.position.z = !calm && age < 0.4 ? target.z + (1 - bounce(age / 0.4)) * 0.6 : target.z;
      const scale = piece.mesh.userData['scale'] as number;
      mesh.scale.setScalar(approach(mesh.scale.x, scale, 14, dt));
      mesh.rotation.z = calm ? 0 : shake(t, this.slipAt, 0.6, 0.18);
    }
    // Paid coins slide into the till and vanish.
    if (this.paying.length) {
      const till = this.tray.worldToLocal(this.till.localToWorld(new Vector3(0, 0.35, 0.1)));
      const p = clamp01(pay / PAY_SECONDS.coinsGone);
      for (const piece of this.paying) {
        piece.mesh.position.lerpVectors(piece.from, till, smooth(p));
        piece.mesh.scale.setScalar(Math.max(0.001, 1 - p * 0.8));
      }
      if (p >= 1) {
        for (const piece of this.paying) piece.mesh.removeFromParent();
        this.paying = [];
      }
    }
    // The till: the drawer pops out with a ring.
    const ring = this.payOutcome === 'putBack' ? -1 : pay - PAY_SECONDS.ring;
    const drawer = this.drawerUntil
      ? clamp01(pay / 0.15) * clamp01((this.drawerUntil - t) / 0.2)
      : ring >= 0 && ring < 0.6
        ? Math.sin(clamp01(ring / 0.6) * Math.PI)
        : 0;
    this.drawer.position.z = 0.02 + drawer * 0.26;
    this.bell.scale.setScalar(0.08 * (1 + drawer * 0.4));
    this.till.rotation.z = calm ? 0 : shake(t, this.payAt + PAY_SECONDS.ring, 0.35, 0.03);

    // Treats in flight: into the basket or back to the shelf.
    if (this.flights.length) {
      this.flights = this.flights.filter((flight) => {
        // A flight waiting for its turn leaves the object where it is.
        if (t < flight.start) return true;
        const p = clamp01((t - flight.start) / (flight.end - flight.start));
        const k = easeOut(p);
        flight.object.position.lerpVectors(flight.from, flight.to, k);
        flight.object.position.y += Math.sin(p * Math.PI) * flight.lift;
        flight.object.scale.setScalar(
          Math.max(0.001, flight.scaleFrom + (flight.scaleTo - flight.scaleFrom) * k),
        );
        if (!flight.flat) flight.object.rotation.y = calm ? 0 : p * Math.PI * 2;
        if (t < flight.end) return true;
        if (!flight.keep) flight.object.removeFromParent();
        flight.land?.();
        return false;
      });
      this.syncBasket();
    }

    // The new treat pops onto the counter; the big buy turns in its sparkle ring.
    for (const good of this.counterGoods) {
      const size = good.userData['size'] as number;
      const pop = t - (good.userData['popAt'] as number);
      good.scale.setScalar(
        pop < 0
          ? 0.001
          : pop < 0.45 && !calm
            ? Math.max(0.001, easeOutBack(pop / 0.45) * size)
            : size,
      );
      good.rotation.y = calm ? 0 : Math.sin(t * 0.8 + good.position.x) * 0.15;
      good.position.y = GOOD_AT.y + shake(t, this.slipAt, 0.5, 0.04);
    }
    if (this.counterGoods.length) this.showTags();
    this.tag.card.rotation.z = calm
      ? 0
      : Math.sin(t * 1.4) * 0.05 + shake(t, this.slipAt, 0.8, 0.2);
    this.edgeTags.forEach((edge, index) => {
      edge.card.rotation.z = calm
        ? 0
        : Math.sin(t * 1.4 + index) * 0.03 + shake(t, this.slipAt, 0.8, 0.12);
    });
    if (this.sparkles.visible) {
      this.sparkles.rotation.y = calm ? 0 : t * 0.8;
      this.sparkles.children.forEach((star, index) => {
        if (!index) return;
        const angle = (index / 6) * Math.PI * 2;
        star.position.set(
          Math.cos(angle) * 0.42,
          0.12 + (calm ? 0 : Math.sin(t * 3 + index) * 0.08),
          Math.sin(angle) * 0.42,
        );
      });
    }

    // Lucky Shopper: the lanterns warm up gold; they glow a little more as the sun goes down.
    const sunset = this.frame?.sunset ?? 0;
    this.glow = approach(this.glow, this.golden ? 1 : 0, 4, dt);
    this.lanterns.emissiveIntensity =
      0.6 + sunset * 0.7 + this.glow * 1.6 + (calm ? 0 : Math.sin(t * 5) * 0.08 * this.glow);
    this.lanterns.emissive.set(this.glow > 0.5 ? '#ffb300' : '#ffcf6a');
    this.warm.intensity = 1.2 + sunset * 1.2 + this.glow * 1.4 + duskOf(sunset) * 2.2;
    this.evening.update(sunset, this.timed && this.role === 'shopper', calm, this.fx, dt, t);
    if (this.evening.yawn && !reachTill && !reachGood && !olliCheer) {
      // A big stretch goes with the yawn.
      olli.arms[0].rotation.z -= this.evening.yawn * 1.9;
      olli.arms[1].rotation.z += this.evening.yawn * 1.9;
      olli.head.rotation.x = -this.evening.yawn * 0.28;
    } else olli.head.rotation.x = 0;
    this.fx.update(dt);

    // Confetti falls for the cheer.
    if (this.confetti.visible) {
      if (cheer > 2.6) this.confetti.visible = false;
      else
        this.confettiSeeds.forEach((seed, index) => {
          const age = Math.max(0, cheer);
          const x = seed.x + seed.vx * age;
          const y = 4.2 + seed.vy * age * 0.4 - age * age * 0.9;
          const z = seed.z + seed.vz * age;
          this.matrix.makeRotationFromEuler(
            this.euler.set(age * seed.spin, age * seed.spin * 0.7, 0),
          );
          this.matrix.setPosition(x, y, z);
          this.confetti.setMatrixAt(index, this.matrix);
        });
      this.confetti.instanceMatrix.needsUpdate = true;
    }
  }

  override dispose() {
    this.hero.dispose();
    this.fx.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
