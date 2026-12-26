import { timeTrackRoom } from '@feenland/ui';
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TorusGeometry,
  Vector3,
} from 'three';
import { approach, EventCounter, shake, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { DragonModel } from '../../shared/three/dragons/dragon-model';
import { dragonById, DAY_DRAGONS } from '../../core/dragons/dragons';
import { Animal, AnimalKind, ball, Bruno, paint } from './bakery-characters';
import { BakeryFrame, cookieColor, dragonCustomer, hasCookie, treatSpot } from './bakery-frame';
import { BakeryShop, SHOP_WIDTH } from './bakery-shop';
import { OvenAlarm } from './bakery-alarm';
import { DustMotes, softTextures } from './bakery-fx';
import {
  CHOP_IMPACT,
  CHOP_TIME,
  chopSquash,
  knifeChop,
  ovenFlicker,
  pieceHop,
  popIn,
  turnLeft,
} from './bakery-motion';
import { fitTray, trayGeometry, TrayGeometry, trayRegion, WIDE_BOARD } from './tray-geometry';

const FOV = 36;
/** How far in front of the camera the tray stands, facing it square on. */
const TRAY_DEPTH = 11;
const BACK_DEPTH = 19;
const CAST_DEPTH = 15;
/** The biggest tray is 16 rows of 7 or, with the area model's cookies on, 14 rows of 14. */
const MAX_COOKIES = 196;
const MAX_PIECES = 16;
const MAX_SUGAR = 320;
const SLIDE_IN = 0.55;
const INTO_OVEN = 0.9;
/** When the box lid shuts after the bake: the order is delivered. */
const LID_SHUT = INTO_OVEN + 0.5;

const PULSE = new Color('#fff3b0');
const TWIN = new Color('#ffe14d');
const WRONG = new Color('#ff9ab4');
const LIT = new Color('#fff8dc');
const WHITE = new Color('#ffffff');
const STEAM = new Color('#fffaf2');
const GOLD = new Color('#ffd34d');
/** What a particle looks like: a soft puff (flour, steam), a crisp crumb or a twinkling star. */
const PUFF = ParticleShape.Puff;
const CRUMB = ParticleShape.Crumb;
const STAR = ParticleShape.Sparkle;
const CRUMB_COLOUR = new Color('#c98a45');
const CHIP_COLOUR = new Color('#4a2a12');
const SPRINKLES = ['#f7a8c4', '#ffd34d', '#8fd0e8', '#a8e6b8', '#c9a8f5', '#ff8a8a'].map(
  (colour) => new Color(colour),
);
/** The three chocolate chips on every cookie, relative to the cookie. */
const CHIPS = [
  [-0.15, 0.1],
  [0.14, 0.02],
  [-0.02, -0.17],
].map(([x, y]) => new Matrix4().makeTranslation(x, y, 0.15));

function roundedRect(width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/** One piece of the tray: its tin, paper and lines move together; its shadow stays put. */
interface SheetPart {
  readonly group: Group;
  readonly shadow: Mesh;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The fire behind the oven's window: a hot glow with coals, painted once. */
function fireTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 72;
  const c = canvas.getContext('2d');
  if (c) {
    const back = c.createLinearGradient(0, 0, 0, 72);
    back.addColorStop(0, '#8a2a10');
    back.addColorStop(0.55, '#e8641c');
    back.addColorStop(1, '#ffd36b');
    c.fillStyle = back;
    c.fillRect(0, 0, 128, 72);
    const heart = c.createRadialGradient(64, 70, 4, 64, 70, 62);
    heart.addColorStop(0, 'rgba(255,250,210,1)');
    heart.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = heart;
    c.fillRect(0, 0, 128, 72);
    // A rack across the middle, and glowing coals along the floor.
    c.fillStyle = 'rgba(70,24,10,0.55)';
    c.fillRect(6, 34, 116, 4);
    for (let index = 0; index < 9; index++) {
      c.fillStyle = index % 2 ? '#ffb347' : '#fff0a8';
      c.beginPath();
      c.ellipse(10 + index * 13.5, 66, 7, 4, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/**
 * Bruno's bakery in 3D. The tray stands square on to the camera exactly where the game's tray
 * geometry puts it, so the knife, piece labels and taps in the DOM line up with it. Behind it
 * are the oven with its flickering fire and timer ring, the menu board that fills with
 * cookies, the shop window with its treats and a shaft of dusty sunlight, Bruno and the
 * customer. It only draws: the game decides everything and hands it a `BakeryFrame`.
 */
export class BakeryWorld extends Stage implements StateWorld<BakeryFrame> {
  private frame?: BakeryFrame;
  private shape?: TrayGeometry;
  private shapeKey = '';
  private guideKey = '';
  private order = -1;
  private orderAt = -10;
  private finishedAt = -10;
  /** Where the tray sits now and how big a cookie unit is, in world space. */
  private trayScale = 1;
  /** Room beside the tray, in cookie units, for the knife's handle. */
  private handleRoom = { left: 2, top: 2 };
  private readonly tray = new Group();
  private readonly trayInner = new Group();
  private readonly sheets = new Group();
  private parts: SheetPart[] = [];
  private readonly sheetMetal = paint('#b8bec8', { metalness: 0.55, roughness: 0.4 });
  private readonly parchment = paint('#f5e7c6', { roughness: 0.95 });
  private readonly cakePaper = paint('#fbd3e2', { roughness: 0.95 });
  private readonly doughSlab = paint('#e3b06a', { roughness: 0.9 });
  private readonly cookies: InstancedMesh;
  private readonly chips: InstancedMesh;
  private readonly ghosts: InstancedMesh;
  /** Marks on the paper where a cookie is missing: rows still to fill, or the mouse's bite. */
  private readonly spotsLeft: InstancedMesh;
  /** The mouse that has been at a tray, in its corner. */
  private readonly mouse = new Group();
  private readonly sugar: InstancedMesh;
  private readonly guides = new Group();
  private readonly guideMaterial = new MeshBasicMaterial({
    color: '#ffe14d',
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  private readonly knife = new Group();
  private readonly blade: Mesh;
  private readonly knifeHandle: Mesh;
  private readonly knifeShadow: Mesh;
  private readonly knifeAt = { x: 0, y: 0, angle: 0, ready: false };
  /** Where the knife came down for the last chop, held there until the chop is over. */
  private readonly chopLine = { x: 0, y: 0, angle: 0, length: 1, rows: true };
  /** Current cookie spots, sliding toward their targets so pieces part and close smoothly. */
  private spots: { x: number; y: number }[] = [];
  private spotCols = 0;
  /** Per cookie: how far it has popped up on a tray that is being filled. */
  private readonly popped = new Float32Array(MAX_COOKIES);
  private ghostSpots: { x: number; y: number }[] = [];
  /** Per cookie: how lit it is by the row under the child's finger. */
  private readonly litGlow = new Float32Array(MAX_COOKIES);
  private readonly litStrip: Mesh;
  private readonly litMaterial: MeshBasicMaterial;
  /** Per piece: summed slide offset and cookie count, to move its tin with its cookies. */
  private readonly drift = new Float32Array(MAX_PIECES * 3);
  private twinPieces: boolean[] = [];
  private readonly dummy = new Object3D();
  private readonly chipMatrix = new Matrix4();
  private readonly tint = new Color();
  private readonly base = new Color();
  private readonly v1 = new Vector3();
  private readonly v2 = new Vector3();
  private readonly axis = new Vector3();
  /** The box's and the cake's resting sizes for this layout, before they pop and squash. */
  private boxSize = 1;
  private cakeSize = 1;

  private readonly textures = softTextures();
  private readonly quad = new PlaneGeometry(1, 1);
  private readonly shadowMaterial = new MeshBasicMaterial({
    map: this.textures.slab,
    color: '#6b3a16',
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  private readonly blobMaterial = new MeshBasicMaterial({
    map: this.textures.glow,
    color: '#6b3a16',
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  private readonly glowMaterial = new MeshBasicMaterial({
    map: this.textures.glow,
    color: '#ff9a3c',
    transparent: true,
    opacity: 0.5,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  private readonly spillMaterial = new MeshBasicMaterial({
    map: this.textures.glow,
    color: '#ffb35c',
    transparent: true,
    opacity: 0.4,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  private readonly shaftMaterial = new MeshBasicMaterial({
    map: this.textures.shaft,
    color: '#fff1c9',
    transparent: true,
    opacity: 0.32,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  /** Every flour puff, curl of steam, crumb, sprinkle and sparkle in one draw call. */
  private readonly fx = new ParticleSystem({ capacity: 360, blending: 'normal', renderOrder: 20 });
  private readonly alarm = new OvenAlarm(this.fx, this.textures.glow);
  private readonly fillDay = new Color('#fff1dc');
  private readonly fillSmoke = new Color('#cdb9ad');
  private readonly motes = new DustMotes(56);
  private readonly shaft = new Group();
  private readonly shaftBeam: Mesh;

  private readonly oven = new Group();
  private readonly ovenBody: MeshStandardMaterial;
  private readonly fire: MeshBasicMaterial;
  private readonly ovenLight = new PointLight('#ffb347', 0, 8);
  private readonly ringCanvas = document.createElement('canvas');
  private readonly ringTexture: CanvasTexture;
  private ringShare = -1;
  private readonly menu = new Group();
  private readonly menuCanvas = document.createElement('canvas');
  private readonly menuTexture: CanvasTexture;
  private menuKey = '';
  private readonly shop = new Group();
  private readonly treats = new Group();
  private treatCount = -1;
  private readonly bruno = new Bruno();
  private readonly brunoHolder = new Group();
  private readonly guestHolder = new Group();
  private guest?: Animal | DragonModel;
  private guestKey = '';
  private guestAt = -10;
  private readonly box = new Group();
  private readonly boxLid = new Group();
  private readonly cake = new Group();
  /** A warm golden glow that swells behind Bruno when the day is done. */
  private readonly partyGlow: Mesh;
  private readonly partyMaterial = new MeshBasicMaterial({
    map: this.textures.glow,
    color: '#ffcf4d',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  private readonly flames: Mesh[] = [];
  private nextBurst = 0;
  private nibbler?: DragonModel;
  private nibblerKey = '';
  private readonly warmLight = new PointLight('#ffd27a', 0, 30);

  private readonly chops = new EventCounter();
  private readonly turns = new EventCounter();
  private readonly rights = new EventCounter();
  private readonly wrongs = new EventCounter();
  private readonly twins = new EventCounter();
  private readonly bakes = new EventCounter();
  private readonly nibbles = new EventCounter();
  private readonly pulses = new EventCounter();
  private chopAt = -10;
  private wrongAt = -10;
  private rightAt = -10;
  private twinAt = -10;
  private bakeAt = -10;
  private nibbleAt = -10;
  private pulseAt = -10;
  private turnAt = -10;
  /** How much bigger the tray was before the last turn, so it turns without jumping in size. */
  private turnRatio = 1;

  private readonly side = new BakeryShop();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { shadows: false, fov: FOV, background: '#f8dfc0' });
    this.fill.color.set('#fff1dc');
    this.fill.intensity = 1.55;
    this.sun.intensity = 2.1;
    this.sun.position.set(-4, 9, 12);
    this.scene.add(this.warmLight);

    // The back wall, a shelf line and a floor, far behind everything.
    const wall = new Mesh(new PlaneGeometry(200, 120), paint('#f6d9b4', { roughness: 1 }));
    wall.position.set(0, 0, -BACK_DEPTH + 2);
    this.scene.add(wall);
    const wainscot = new Mesh(new PlaneGeometry(200, 6), paint('#e7b98a', { roughness: 1 }));
    wainscot.position.set(0, -4.5, -BACK_DEPTH + 2.05);
    this.scene.add(wainscot);

    // Below the panels the tiled floor comes forward, and beside the oven the shop goes on.
    this.side.floor.position.set(0, -7.5, -BACK_DEPTH + 22);
    this.scene.add(this.side.floor, this.side.shelf, this.side.baskets);

    // Sunlight slanting in from the shop window, with flour dust turning in it.
    this.shaftBeam = new Mesh(this.quad, this.shaftMaterial);
    this.shaft.add(this.shaftBeam, this.motes.points);
    this.shaft.renderOrder = 5;
    this.scene.add(this.shaft);

    // Cookies: a soft dome with three chocolate chips, drawn as instances.
    const dome = new SphereGeometry(0.4, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.rotateX(Math.PI / 2);
    dome.scale(1, 1, 0.42);
    this.cookies = new InstancedMesh(dome, paint('#ffffff', { roughness: 0.8 }), MAX_COOKIES);
    const chip = new SphereGeometry(0.065, 8, 6);
    this.chips = new InstancedMesh(chip, paint('#4a2a12', { roughness: 0.5 }), MAX_COOKIES * 3);
    this.ghosts = new InstancedMesh(
      dome,
      new MeshStandardMaterial({
        color: '#a9d8ff',
        emissive: '#6fb6ff',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
      MAX_COOKIES,
    );
    this.spotsLeft = new InstancedMesh(
      new RingGeometry(0.2, 0.27, 18),
      new MeshBasicMaterial({ color: '#c39a63', transparent: true, opacity: 0.75 }),
      MAX_COOKIES,
    );
    this.sugar = new InstancedMesh(
      new SphereGeometry(0.05, 6, 4),
      paint('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.3 }),
      MAX_SUGAR,
    );
    for (const mesh of [this.cookies, this.chips, this.ghosts, this.spotsLeft, this.sugar]) {
      mesh.count = 0;
      mesh.frustumCulled = false;
    }
    // The row (or column) under the child's finger glows softly, so "4 rows" is what they see.
    this.litMaterial = new MeshBasicMaterial({
      map: this.textures.slab,
      color: '#ffe680',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.litStrip = new Mesh(this.quad, this.litMaterial);
    this.knifeShadow = new Mesh(this.quad, this.shadowMaterial.clone());
    this.trayInner.add(
      this.sheets,
      this.litStrip,
      this.cookies,
      this.chips,
      this.ghosts,
      this.spotsLeft,
      this.mouse,
      this.sugar,
      this.guides,
      this.knifeShadow,
    );
    this.tray.add(this.trayInner);
    this.scene.add(this.tray);

    this.buildMouse();

    // A big, friendly baker's knife: a wide rounded blade and a chunky wooden handle.
    const bladeShape = roundedRect(1, 0.34, 0.16);
    this.blade = new Mesh(
      new ExtrudeGeometry(bladeShape, {
        depth: 0.05,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.02,
        bevelSegments: 2,
      }),
      paint('#e8edf3', {
        metalness: 0.6,
        roughness: 0.25,
        emissive: '#8aa0b8',
        emissiveIntensity: 0.1,
      }),
    );
    this.knifeHandle = new Mesh(
      new ExtrudeGeometry(roundedRect(1.25, 0.5, 0.24), {
        depth: 0.3,
        bevelEnabled: true,
        bevelSize: 0.06,
        bevelThickness: 0.06,
        bevelSegments: 3,
      }),
      paint('#b8763e', { roughness: 0.7 }),
    );
    const rivet = paint('#f1d48a', { metalness: 0.7, roughness: 0.3 });
    for (const x of [-0.3, 0.3])
      this.knifeHandle.add(ball(rivet, 0.06, x, 0, 0.38, [1, 1, 0.5], 8));
    this.knife.add(this.blade, this.knifeHandle);
    this.trayInner.add(this.knife);

    // The oven: a red-brick body, a dark door with a window onto the fire, and a timer ring.
    this.ovenBody = paint('#b5523b', { roughness: 0.8 });
    const body = new Mesh(new BoxGeometry(2.6, 2.3, 1.4), this.ovenBody);
    const crown = new Mesh(
      new CylinderGeometry(1.3, 1.3, 1.4, 32, 1, false, -Math.PI / 2, Math.PI),
      this.ovenBody,
    );
    crown.rotation.x = Math.PI / 2;
    crown.scale.set(1, 1, 0.32);
    crown.position.y = 1.15;
    // The door hangs on its lower edge, so it can fall open.
    const { door: hatch } = this.alarm;
    hatch.position.set(0, -0.9, 0.72);
    const door = new Mesh(new BoxGeometry(1.9, 1.3, 0.1), paint('#3a2318', { roughness: 0.6 }));
    door.position.y = 0.65;
    this.fire = new MeshBasicMaterial({ map: fireTexture() });
    const window = new Mesh(new PlaneGeometry(1.5, 0.85), this.fire);
    window.position.set(0, 0.65, 0.06);
    // A brass frame round the window.
    const frameShape = roundedRect(1.66, 1.0, 0.16);
    frameShape.holes.push(roundedRect(1.5, 0.85, 0.1));
    const rim = new Mesh(
      new ExtrudeGeometry(frameShape, { depth: 0.04, bevelEnabled: false, curveSegments: 4 }),
      rivet,
    );
    rim.position.set(0, 0.65, 0.05);
    const handleBar = new Mesh(new CylinderGeometry(0.05, 0.05, 1.2, 10), rivet);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.4, 0.1);
    hatch.add(door, window, rim, handleBar);
    const chimney = new Mesh(new CylinderGeometry(0.22, 0.26, 0.8, 16), paint('#7a3424'));
    chimney.position.set(0.8, 1.6, -0.2);
    this.ringCanvas.width = this.ringCanvas.height = 128;
    this.ringTexture = new CanvasTexture(this.ringCanvas);
    this.ringTexture.colorSpace = SRGBColorSpace;
    const ring = new Mesh(
      new PlaneGeometry(0.86, 0.86),
      new MeshBasicMaterial({ map: this.ringTexture, transparent: true }),
    );
    ring.position.set(0, 1, 0.8);
    // The fire's warm light on the wall behind, and its bloom in front of the window.
    const halo = new Mesh(this.quad, this.glowMaterial);
    halo.scale.set(6.5, 5.5, 1);
    halo.position.set(0, -0.2, -0.75);
    const spill = new Mesh(this.quad, this.spillMaterial);
    spill.scale.set(3, 2, 1);
    spill.position.set(0, -0.3, 0.86);
    const ovenShadow = new Mesh(this.quad, this.shadowMaterial);
    ovenShadow.scale.set(3.3, 3.6, 1);
    ovenShadow.position.set(0.2, -0.15, -0.8);
    this.ovenLight.position.set(0, -0.2, 1.6);
    this.oven.add(
      ovenShadow,
      halo,
      body,
      crown,
      hatch,
      this.alarm.fittings,
      chimney,
      ring,
      spill,
      this.ovenLight,
    );
    this.scene.add(this.oven);

    // The menu board: a chalkboard times-table chart that fills with cookies.
    this.menuCanvas.width = this.menuCanvas.height = 256;
    this.menuTexture = new CanvasTexture(this.menuCanvas);
    this.menuTexture.colorSpace = SRGBColorSpace;
    const frame = new Mesh(new BoxGeometry(2.3, 2.3, 0.12), paint('#9a6a3f'));
    const chalk = new Mesh(
      new PlaneGeometry(2.05, 2.05),
      new MeshBasicMaterial({ map: this.menuTexture }),
    );
    chalk.position.z = 0.07;
    const menuShadow = new Mesh(this.quad, this.shadowMaterial);
    menuShadow.scale.set(3, 3, 1);
    menuShadow.position.set(0.18, -0.22, -0.2);
    this.menu.add(menuShadow, frame, chalk);
    this.scene.add(this.menu);

    // The shop window: a wooden frame, sunny glass and a shelf for the treats.
    const shopFrame = new Mesh(new BoxGeometry(2.4, 2.3, 0.14), paint('#9a6a3f'));
    const glass = new Mesh(
      new PlaneGeometry(2.1, 2),
      paint('#cfe8f5', { roughness: 0.2, emissive: '#ffefc4', emissiveIntensity: 0.32 }),
    );
    glass.position.z = 0.08;
    const shelf = new Mesh(new BoxGeometry(2.1, 0.08, 0.4), paint('#7a4f2a'));
    shelf.position.set(0, -0.05, 0.25);
    const shelf2 = shelf.clone();
    shelf2.position.y = -0.85;
    const shopShadow = new Mesh(this.quad, this.shadowMaterial);
    shopShadow.scale.set(3.1, 3, 1);
    shopShadow.position.set(0.18, -0.22, -0.2);
    this.treats.position.z = 0.3;
    this.shop.add(shopShadow, shopFrame, glass, shelf, shelf2, this.treats);
    this.scene.add(this.shop);

    // Bruno and the customer, each with a soft shadow at their feet.
    this.brunoHolder.add(this.bruno.root, this.footShadow(1.9));
    this.guestHolder.add(this.footShadow(1.2));
    this.scene.add(this.brunoHolder, this.guestHolder);

    // The customer's cake box: pink with a ribbon; the lid closes with a sparkle.
    const pink = paint('#f7a8c4');
    const boxBody = new Mesh(new BoxGeometry(1, 0.6, 0.8), pink);
    boxBody.position.y = 0.3;
    const lid = new Mesh(new BoxGeometry(1.06, 0.12, 0.86), pink);
    lid.position.set(0, 0.06, 0.43);
    this.boxLid.position.set(0, 0.6, -0.43);
    this.boxLid.add(lid);
    const ribbon = new Mesh(new BoxGeometry(0.14, 0.62, 0.82), paint('#fffdf5'));
    ribbon.position.y = 0.3;
    const bow = ball(paint('#fffdf5'), 0.12, 0, 0.74, 0, [1.6, 0.8, 0.8], 12);
    this.boxLid.add(bow);
    bow.position.set(0, 0.12, 0.43);
    this.box.add(this.footShadow(1.4), boxBody, ribbon, this.boxLid);
    this.box.visible = false;
    this.scene.add(this.box);

    this.buildCake();
    this.partyGlow = new Mesh(this.quad, this.partyMaterial);
    this.partyGlow.visible = false;
    this.scene.add(this.partyGlow, this.cake, this.fx);
  }

  /** A round grey mouse with big ears and a pink tail, about a cookie and a half long. */
  private buildMouse() {
    const fur = paint('#a59db0', { roughness: 0.9 });
    const pink = paint('#f0a6ba', { roughness: 0.8 });
    const black = paint('#2b1a10', { roughness: 0.3 });
    const tail = new Mesh(new TorusGeometry(0.42, 0.05, 6, 14, Math.PI), pink);
    tail.position.set(0.75, -0.1, 0.12);
    this.mouse.add(
      ball(fur, 0.55, 0.12, 0, 0.35, [1.15, 0.85, 0.8], 18),
      ball(fur, 0.38, -0.42, 0.06, 0.45, [1.1, 0.95, 0.9], 16),
      ball(fur, 0.24, -0.52, 0.42, 0.5, [1, 1, 0.45], 14),
      ball(fur, 0.24, -0.12, 0.44, 0.5, [1, 1, 0.45], 14),
      ball(pink, 0.15, -0.52, 0.42, 0.6, [1, 1, 0.3], 12),
      ball(pink, 0.15, -0.12, 0.44, 0.6, [1, 1, 0.3], 12),
      ball(black, 0.055, -0.6, 0.1, 0.78, [1, 1, 1], 8),
      ball(black, 0.055, -0.36, 0.12, 0.8, [1, 1, 1], 8),
      ball(pink, 0.075, -0.68, -0.05, 0.78, [1, 0.8, 1], 8),
      tail,
    );
    this.mouse.visible = false;
  }

  /** A soft round shadow on the floor under a character, tipped toward the camera. */
  private footShadow(size: number) {
    const shadow = new Mesh(this.quad, this.blobMaterial);
    shadow.scale.set(size, size * 0.9, 1);
    shadow.rotation.x = -1.25;
    shadow.position.set(0, 0.03, 0.15);
    shadow.renderOrder = -1;
    return shadow;
  }

  /** The cake for a finished day: three tiers, pink icing, cherries and three candles. */
  private buildCake() {
    const cream = paint('#fffdf5', { roughness: 0.6 });
    const pink = paint('#f7a8c4', { roughness: 0.6 });
    const plate = new Mesh(
      new CylinderGeometry(0.78, 0.7, 0.08, 32),
      paint('#f1d48a', { metalness: 0.6, roughness: 0.3 }),
    );
    plate.position.y = 0.04;
    this.cake.add(plate, this.footShadow(2));
    let y = 0.08;
    for (const [radius, height, material] of [
      [0.6, 0.42, cream],
      [0.46, 0.36, pink],
      [0.32, 0.3, cream],
    ] as const) {
      const tier = new Mesh(new CylinderGeometry(radius, radius, height, 32), material);
      tier.position.y = y + height / 2;
      const icing = new Mesh(
        new TorusGeometry(radius, 0.05, 8, 32),
        material === pink ? cream : pink,
      );
      icing.rotation.x = Math.PI / 2;
      icing.position.y = y + height;
      this.cake.add(tier, icing);
      y += height;
    }
    const cherry = paint('#e0304d', { roughness: 0.3 });
    for (let index = 0; index < 5; index++) {
      const angle = (index / 5) * Math.PI * 2;
      this.cake.add(
        ball(cherry, 0.07, Math.cos(angle) * 0.5, 0.88, Math.sin(angle) * 0.5, [1, 1, 1], 10),
      );
    }
    const wax = paint('#8fd0e8', { roughness: 0.5 });
    const flame = paint('#ffd23f', { emissive: '#ff9a1f', emissiveIntensity: 1.2 });
    for (const x of [-0.15, 0, 0.15]) {
      const candle = new Mesh(new CylinderGeometry(0.035, 0.035, 0.26, 10), wax);
      candle.position.set(x, y + 0.13, x === 0 ? 0.05 : -0.04);
      const tip = ball(flame, 0.05, 0, 0.2, 0, [1, 1.7, 1], 10);
      candle.add(tip);
      this.flames.push(tip);
      this.cake.add(candle);
    }
    this.cake.visible = false;
  }

  setState(frame: BakeryFrame) {
    const first = !this.frame;
    const before = this.frame;
    this.frame = frame;
    if (frame.order !== this.order) {
      const fresh = this.order !== -1;
      this.order = frame.order;
      this.orderAt = fresh ? this.elapsed : -10;
      this.spots = [];
      this.ghostSpots = [];
      this.box.visible = false;
    }
    if (frame.finished && (!before || !before.finished)) {
      this.finishedAt = this.elapsed;
      this.nextBurst = this.elapsed + 0.5;
    }
    if (this.chops.take(frame.chops)) {
      this.chopAt = this.elapsed;
      this.aimChop(frame, before);
    }
    const turned = this.turns.take(frame.turns) > 0;
    const scaleBefore = this.trayScale;
    if (turned) {
      this.turnAt = this.elapsed;
      this.spots = [];
    }
    if (this.rights.take(frame.rights)) this.rightAt = this.elapsed;
    if (this.wrongs.take(frame.wrongs)) {
      this.wrongAt = this.elapsed;
      this.flour();
    }
    if (this.twins.take(frame.twins)) this.twinAt = this.elapsed;
    if (this.bakes.take(frame.bakes)) this.bakeAt = this.elapsed;
    if (this.nibbles.take(frame.nibbles)) this.nibbleAt = this.elapsed;
    if (this.pulses.take(frame.pulses)) this.pulseAt = this.elapsed;
    this.syncShape(frame);
    if (turned) this.turnRatio = this.trayScale ? scaleBefore / this.trayScale : 1;
    this.syncGuest(frame);
    this.paintMenu(frame.board);
    this.fillShop(frame.treats);
    if (first || before?.finished !== frame.finished || before?.timed !== frame.timed)
      this.layoutScene();
    this.draw();
  }

  /**
   * The blade comes down on the gap just cut, in the tray as it was before the cut, so it lands
   * between the cookies the child sees even if the knife was still gliding there.
   */
  private aimChop(frame: BakeryFrame, before: BakeryFrame | undefined) {
    const old = this.shape;
    const across = frame.cross !== null && before?.cross === null;
    const cut = across ? frame.cross : frame.cuts.find((at) => !before?.cuts.includes(at));
    if (!old || cut === undefined || cut === null || !frame.dir) {
      Object.assign(this.chopLine, {
        x: this.knifeAt.x,
        y: this.knifeAt.y,
        angle: this.knifeAt.angle,
        rows: this.knifeAt.angle === 0,
        length: this.blade.scale.x,
      });
      return;
    }
    const rows = (frame.dir === 'rows') !== across;
    const gap = (rows ? old.rowGaps[cut - 1] : old.colGaps[cut - 1]) ?? 0;
    Object.assign(
      this.chopLine,
      rows
        ? { x: -0.1, y: old.height / 2 - gap, angle: 0, rows, length: old.width + 0.2 }
        : { x: gap - old.width / 2, y: 0.1, angle: -Math.PI / 2, rows, length: old.height + 0.2 },
    );
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    this.camera.position.set(0, 3.2, 14);
    this.camera.lookAt(0, 1.6, 0);
    this.camera.updateMatrixWorld();
    this.layoutScene();
  }

  /** A point at screen spot (u, v), 0–1 from the top left, `depth` in front of the camera. */
  private anchor(u: number, v: number, depth: number, out = new Vector3()) {
    const half = depth * Math.tan((FOV * Math.PI) / 360);
    const axis = this.axis;
    out.copy(this.camera.position).addScaledVector(this.camera.getWorldDirection(axis), depth);
    axis.setFromMatrixColumn(this.camera.matrixWorld, 0);
    out.addScaledVector(axis, (u * 2 - 1) * half * this.camera.aspect);
    axis.setFromMatrixColumn(this.camera.matrixWorld, 1);
    return out.addScaledVector(axis, (1 - v * 2) * half);
  }

  /** World size of one screen pixel at `depth`. */
  private pixel(depth: number) {
    return (2 * depth * Math.tan((FOV * Math.PI) / 360)) / this.height;
  }

  /** Places the backdrop, Bruno and the customer around the tray for this board's shape. */
  private layoutScene() {
    if (!this.shape) return;
    // With a timer everything hangs below the time track: `height` is the room that is left.
    const { width } = this;
    const inset = timeTrackRoom(this.frame?.timed, width, this.height);
    const height = this.height - inset;
    const below = (v: number) => (inset + v * height) / this.height;
    const fit = fitTray(width, this.height, this.shape, inset);
    const top = fit.y - inset;
    const wide = width / this.height > WIDE_BOARD;
    const region = trayRegion(width, this.height);
    const finished = !!this.frame?.finished;
    const place = (
      object: Object3D,
      u: number,
      v: number,
      depth: number,
      px: number,
      size: number,
    ) => {
      this.anchor(u, below(v), depth, object.position);
      object.quaternion.copy(this.camera.quaternion);
      object.scale.setScalar((px * this.pixel(depth)) / size);
    };
    // The tray, square on to the camera.
    const centre = {
      u: (fit.x + fit.width / 2) / width,
      v: (fit.y + fit.height / 2) / this.height,
    };
    this.anchor(centre.u, centre.v, TRAY_DEPTH, this.tray.position);
    this.tray.quaternion.copy(this.camera.quaternion);
    this.trayScale = fit.scale * this.pixel(TRAY_DEPTH);
    this.tray.scale.setScalar(this.trayScale);
    this.handleRoom = { left: fit.x / fit.scale, top: top / fit.scale };

    let shopU: number;
    let shopV: number;
    let beamTo: [number, number];
    if (finished) {
      place(this.brunoHolder, 0.5, 0.92, CAST_DEPTH, height * 0.7, 2.6);
      place(this.oven, 0.5, 0.2, BACK_DEPTH, height * 0.3, 2.3);
      place(this.menu, 0.16, 0.3, BACK_DEPTH, Math.min(height * 0.3, width * 0.24), 2.3);
      place(this.shop, 0.84, 0.3, BACK_DEPTH, Math.min(height * 0.3, width * 0.24), 2.3);
      place(this.guestHolder, 0.82, 0.95, CAST_DEPTH, height * 0.36, 1.6);
      place(this.cake, 0.22, 0.93, CAST_DEPTH - 1, Math.min(height * 0.34, width * 0.2), 1.3);
      this.cakeSize = this.cake.scale.x;
      this.anchor(0.5, 0.55, BACK_DEPTH - 1, this.partyGlow.position);
      this.partyGlow.quaternion.copy(this.camera.quaternion);
      this.partyGlow.scale.setScalar(Math.min(width, height * 1.4) * this.pixel(BACK_DEPTH - 1));
      [shopU, shopV, beamTo] = [0.84, 0.3, [0.56, 1]];
    } else if (wide) {
      const column = width * region.left;
      const item = Math.min(column * 0.85, height * 0.3);
      place(this.oven, region.left / 2, 0.2, BACK_DEPTH, item, 2.3);
      place(this.menu, 1 - region.left / 2, 0.2, BACK_DEPTH, item, 2.3);
      place(this.shop, 0.5, 0.02, BACK_DEPTH, height * 0.12, 2.3);
      const cast = Math.min(height * 0.6, column * 1.4);
      place(this.brunoHolder, region.left / 2, 0.98, CAST_DEPTH, cast, 2.6);
      place(this.guestHolder, 1 - region.left / 2, 0.98, CAST_DEPTH, cast * 0.62, 1.6);
      [shopU, shopV, beamTo] = [0.5, 0.02, [0.36, 0.95]];
    } else {
      const band = Math.max(40, top);
      const item = Math.min(band * 0.92, width * 0.26);
      place(this.oven, 0.5, (band * 0.5) / height, BACK_DEPTH, item, 2.3);
      place(this.menu, 0.27, (band * 0.5) / height, BACK_DEPTH, item * 0.95, 2.3);
      place(this.shop, 0.73, (band * 0.5) / height, BACK_DEPTH, item * 0.95, 2.3);
      // Bruno and the customer stand behind the counter, peeking over the tray's top edge.
      const cast = Math.min(band * 2.1, width * 0.34);
      place(this.brunoHolder, 0.1, (band + cast * 0.5) / height, CAST_DEPTH, cast, 2.6);
      place(
        this.guestHolder,
        0.9,
        (band + cast * 0.62 * 0.45) / height,
        CAST_DEPTH,
        cast * 0.62,
        1.6,
      );
      [shopU, shopV, beamTo] = [0.73, (band * 0.5) / height, [0.42, 0.9]];
    }
    // Right of the board, where only a wide screen looks.
    const beside = width * 0.78;
    place(this.side.shelf, 1.46, 0.02, BACK_DEPTH - 1, beside, SHOP_WIDTH);
    place(this.side.baskets, 1.46, 0.99, CAST_DEPTH, beside, SHOP_WIDTH);
    this.layoutShaft(shopU, below(shopV), beamTo[0], below(beamTo[1]));
    this.anchor(
      wide && !finished ? 1 - region.left / 2 : 0.78,
      below(wide && !finished ? 0.62 : (top * 0.95) / height),
      CAST_DEPTH - 1,
      this.box.position,
    );
    this.box.quaternion.copy(this.camera.quaternion);
    this.boxSize = Math.min(height, width) * 0.13 * this.pixel(CAST_DEPTH - 1);
    this.box.scale.setScalar(this.boxSize);
    this.anchor(0.5, 0.4, TRAY_DEPTH - 3, this.warmLight.position);
  }

  /** A random spot in the smoke under the ceiling, behind everyone; gives its size back. */
  private readonly underCeiling = (out: Vector3) => {
    const depth = BACK_DEPTH - 1.5;
    this.anchor(Math.random(), 0.1 + Math.random() * 0.16, depth, out);
    return Math.min(this.width, this.height) * 0.16 * this.pixel(depth);
  };

  /** Lays the shaft of sunlight from the shop window at (u, v) down to (toU, toV). */
  private layoutShaft(u: number, v: number, toU: number, toV: number) {
    const depth = BACK_DEPTH - 0.6;
    const start = this.anchor(u, v, depth, new Vector3());
    const end = this.anchor(toU, toV, depth, new Vector3());
    this.shaft.position.copy(start).add(end).multiplyScalar(0.5);
    this.shaft.quaternion.copy(this.camera.quaternion);
    const px = this.pixel(depth);
    const dx = (u - toU) * this.width * px;
    const dy = (toV - v) * this.height * px;
    const length = Math.hypot(dx, dy);
    const breadth = Math.min(this.width, this.height) * 0.34 * px;
    this.shaftBeam.scale.set(breadth, length, 1);
    this.shaftBeam.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    this.motes.points.rotation.z = this.shaftBeam.rotation.z;
    this.motes.points.scale.set(breadth * 0.7, length * 0.85, breadth);
    this.motes.setSize(px * 5);
  }

  /** Rebuilds the tray's sheets, lines and guides when its shape changes. */
  private syncShape(frame: BakeryFrame) {
    const key = [
      frame.order,
      frame.rows,
      frame.cols,
      frame.dir,
      frame.cuts.join('.'),
      frame.cross,
      frame.ghost,
      frame.look,
      frame.cookies,
      frame.cake,
    ].join('|');
    const shape = trayGeometry(frame);
    const resized =
      !this.shape || this.shape.width !== shape.width || this.shape.height !== shape.height;
    this.shape = shape;
    if (key !== this.shapeKey) {
      this.shapeKey = key;
      this.buildSheets(frame, shape);
      this.twinPieces = shape.pieces.map(
        (piece, index) =>
          shape.pieces.length > 1 &&
          shape.pieces.some(
            (other, at) => at !== index && other.rows === piece.rows && other.cols === piece.cols,
          ),
      );
    }
    if (resized) this.layoutScene();
    // Guides: glowing strips along the gaps the trick suggests.
    const guide = frame.guide && frame.phase === 'cut' ? frame.guide : null;
    const guideKey = guide ? `${key}|${guide.dir}|${guide.gaps.join('.')}` : '';
    if (guideKey === this.guideKey) return;
    this.guideKey = guideKey;
    this.guides.clear();
    if (guide)
      for (const at of guide.gaps) {
        const strip = new Mesh(this.quad, this.guideMaterial);
        const rows = guide.dir === 'rows';
        strip.scale.set(rows ? shape.width + 0.8 : 0.3, rows ? 0.3 : shape.height + 0.8, 1);
        const gap = rows ? shape.rowGaps[at - 1] : shape.colGaps[at - 1];
        strip.position.set(
          rows ? 0 : gap - shape.width / 2,
          rows ? shape.height / 2 - gap : 0,
          0.2,
        );
        this.guides.add(strip);
      }
  }

  private buildSheets(frame: BakeryFrame, shape: TrayGeometry) {
    this.clear(this.sheets);
    this.parts = [];
    const toLocal = (x: number, y: number) => [x - shape.width / 2, shape.height / 2 - y] as const;
    const paper = frame.cake ? this.cakePaper : this.parchment;
    const area = frame.look === 'area' && !frame.cookies;
    const rects = frame.ghost
      ? [{ x: 0, y: 0, width: shape.width, height: shape.height }]
      : shape.pieceRects.length > 1
        ? shape.pieceRects
        : [{ x: 0, y: 0, width: shape.width, height: shape.height }];
    for (const rect of rects) {
      const [cx, cy] = toLocal(rect.x + rect.width / 2, rect.y + rect.height / 2);
      const group = new Group();
      group.position.set(cx, cy, 0);
      const metal = new Mesh(
        new ExtrudeGeometry(roundedRect(rect.width, rect.height, 0.32), {
          depth: 0.12,
          bevelEnabled: true,
          bevelSize: 0.08,
          bevelThickness: 0.06,
          bevelSegments: 2,
        }),
        this.sheetMetal,
      );
      metal.position.z = -0.2;
      const top = new Mesh(
        new ShapeGeometry(roundedRect(rect.width - 0.25, rect.height - 0.25, 0.22)),
        area ? this.doughSlab : paper,
      );
      top.position.z = area ? 0.04 : 0;
      group.add(metal, top);
      const shadow = new Mesh(this.quad, this.shadowMaterial);
      this.sheets.add(shadow, group);
      this.parts.push({ group, shadow, x: cx, y: cy, width: rect.width, height: rect.height });
      if (area) {
        // The area model: a slab of dough with faint lines between the rows and columns.
        const points: number[] = [];
        const inside = (gaps: readonly number[], lo: number, hi: number) =>
          gaps.filter((g) => g > lo && g < hi);
        for (const g of inside(shape.rowGaps, rect.y + 0.4, rect.y + rect.height - 0.4)) {
          const [, y] = toLocal(0, g);
          points.push(-rect.width / 2 + 0.2, y - cy, 0.06, rect.width / 2 - 0.2, y - cy, 0.06);
        }
        for (const g of inside(shape.colGaps, rect.x + 0.4, rect.x + rect.width - 0.4)) {
          const [x] = toLocal(g, 0);
          points.push(x - cx, -rect.height / 2 + 0.2, 0.06, x - cx, rect.height / 2 - 0.2, 0.06);
        }
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
        group.add(
          new LineSegments(
            geometry,
            new LineBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.7 }),
          ),
        );
      }
    }
    if (frame.look === 'blocks' && !area) {
      // Outlines around each friendly block of up to 5 × 5 cookies, on that piece's tin.
      const edges = (count: number) => {
        const out: [number, number][] = [];
        for (let start = 0; start < count; start += 5)
          out.push([start, Math.min(count, start + 5) - 1]);
        return out;
      };
      shape.pieces.forEach((piece, index) => {
        const part = this.parts[this.parts.length === shape.pieces.length ? index : 0];
        const points: number[] = [];
        for (const [r0, r1] of edges(piece.rows))
          for (const [c0, c1] of edges(piece.cols)) {
            const [l, t] = toLocal(
              shape.colX[piece.col + c0] - 0.48,
              shape.rowY[piece.row + r0] - 0.48,
            );
            const [r, b] = toLocal(
              shape.colX[piece.col + c1] + 0.48,
              shape.rowY[piece.row + r1] + 0.48,
            );
            const [x0, x1, y0, y1] = [l - part.x, r - part.x, t - part.y, b - part.y];
            points.push(x0, y0, 0.03, x1, y0, 0.03, x1, y0, 0.03, x1, y1, 0.03);
            points.push(x1, y1, 0.03, x0, y1, 0.03, x0, y1, 0.03, x0, y0, 0.03);
          }
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
        part.group.add(new LineSegments(geometry, new LineBasicMaterial({ color: '#c98a45' })));
      });
    }
  }

  private syncGuest(frame: BakeryFrame) {
    if (frame.customer === this.guestKey) return;
    this.guestKey = frame.customer;
    this.guestAt = this.elapsed;
    if (this.guest) {
      this.guestHolder.remove(this.guest.root);
      this.disposeObject(this.guest.root);
    }
    const guest = dragonCustomer(frame.customer);
    if (guest) {
      const dragon = dragonById(guest.id) ?? DAY_DRAGONS[0];
      const model = new DragonModel(dragon, guest.stage);
      // Evolved forms are taller and wider, so they stand a little further into the counter.
      model.root.scale.setScalar([1.45, 1.25, 1.05][guest.stage] ?? 1.45);
      this.guest = model;
    } else {
      this.guest = new Animal(frame.customer as AnimalKind);
    }
    this.guestHolder.add(this.guest.root);
  }

  /** Redraws the chalkboard: a cookie in every square baked, with a star for a clever one. */
  private paintMenu(board: readonly number[]) {
    const key = board.join('');
    if (key === this.menuKey) return;
    this.menuKey = key;
    const c = this.menuCanvas.getContext('2d');
    if (!c) return;
    c.fillStyle = '#33473a';
    c.fillRect(0, 0, 256, 256);
    const cell = 236 / 10;
    for (let index = 0; index < 100; index++) {
      const x = 10 + (index % 10) * cell + cell / 2;
      const y = 10 + Math.floor(index / 10) * cell + cell / 2;
      if (board[index]) {
        c.fillStyle = '#e3a95c';
        c.beginPath();
        c.arc(x, y, cell * 0.42, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#5a3418';
        c.beginPath();
        c.arc(x - 3, y - 2, 1.8, 0, Math.PI * 2);
        c.arc(x + 3, y + 2, 1.8, 0, Math.PI * 2);
        c.fill();
        if (board[index] === 2) {
          c.fillStyle = '#ffe14d';
          c.beginPath();
          c.arc(x + cell * 0.32, y - cell * 0.32, 3.4, 0, Math.PI * 2);
          c.fill();
        }
      } else {
        c.strokeStyle = '#ffffff40';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(x, y, cell * 0.3, 0, Math.PI * 2);
        c.stroke();
      }
    }
    this.menuTexture.needsUpdate = true;
  }

  /** One treat in the shop window per bakery level finished: cupcakes, cakes, houses, donuts. */
  private fillShop(count: number) {
    if (count === this.treatCount) return;
    this.treatCount = count;
    this.clear(this.treats);
    for (let index = 0; index < count; index++) {
      const treat = new Group();
      const kind = index % 4;
      if (kind === 0) {
        const cup = new Mesh(new CylinderGeometry(0.18, 0.13, 0.22, 14), paint('#8fd0e8'));
        treat.add(
          cup,
          ball(paint('#f7a8c4'), 0.2, 0, 0.17, 0, [1, 0.8, 1], 14),
          ball(paint('#e0304d'), 0.06, 0, 0.32, 0, [1, 1, 1], 8),
        );
      } else if (kind === 1) {
        const donut = new Mesh(new TorusGeometry(0.15, 0.08, 10, 18), paint('#f28cb1'));
        donut.position.y = 0.12;
        treat.add(donut);
      } else if (kind === 2) {
        const house = new Mesh(new BoxGeometry(0.34, 0.26, 0.28), paint('#c98a45'));
        house.position.y = 0.13;
        const roof = new Mesh(new CylinderGeometry(0.01, 0.28, 0.2, 4), paint('#fffdf5'));
        roof.position.y = 0.36;
        roof.rotation.y = Math.PI / 4;
        treat.add(house, roof);
      } else {
        const low = new Mesh(new CylinderGeometry(0.22, 0.22, 0.16, 18), paint('#fffdf5'));
        low.position.y = 0.08;
        const high = new Mesh(new CylinderGeometry(0.14, 0.14, 0.14, 18), paint('#f7c6d9'));
        high.position.y = 0.23;
        treat.add(
          low,
          high,
          ball(
            paint('#ffd23f', { emissive: '#ff9a1f', emissiveIntensity: 0.5 }),
            0.04,
            0,
            0.36,
            0,
            [1, 1.6, 1],
            8,
          ),
        );
      }
      const { across, up, size } = treatSpot(index, count);
      treat.position.set((across - 0.5) * 1.6, [0, -0.8, 0.5][up], 0);
      treat.scale.setScalar(size);
      this.treats.add(treat);
    }
  }

  protected update(dt: number, t: number) {
    const frame = this.frame;
    const shape = this.shape;
    if (!frame || !shape) return;
    const calm = this.calm;
    // The tray slides in for a new order, wobbles at a slip, thunks at a chop, turns a quarter
    // turn for "Turn!" and goes into the oven when baked.
    const arrive = (t - this.orderAt) / SLIDE_IN;
    const intoOven =
      frame.phase === 'baked' && this.bakeAt > this.orderAt
        ? smooth((t - this.bakeAt) / INTO_OVEN)
        : 0;
    this.tray.visible = !frame.finished && intoOven < 1;
    const turn = turnLeft(t - this.turnAt);
    const chopAge = t - this.chopAt;
    const thunk = chopAge > CHOP_IMPACT && chopAge < CHOP_IMPACT + 0.3;
    this.trayInner.position.x = arrive < 1 ? (1 - smooth(arrive)) * (shape.width * 1.6) : 0;
    this.trayInner.position.y =
      intoOven * shape.height * 0.6 -
      (thunk ? Math.sin(((chopAge - CHOP_IMPACT) / 0.3) * Math.PI) * 0.08 : 0);
    this.trayInner.scale.setScalar((1 - intoOven * 0.75) * (1 + (this.turnRatio - 1) * turn));
    this.trayInner.rotation.set(
      0,
      0,
      (calm ? 0 : shake(t, this.wrongAt, 0.5, 0.05)) + turn * (Math.PI / 2),
    );

    this.updateCookies(frame, shape, t, dt, calm);
    this.updateKnife(frame, shape, t, dt, calm);
    // On bare dough, almost as yellow as the light, the line needs more of it.
    const least = frame.look === 'area' ? 0.7 : 0.5;
    this.guideMaterial.opacity = calm ? 0.85 : least + Math.sin(t * 4) * 0.28;

    this.updateOven(frame, t, dt, calm);
    this.alarm.update(
      {
        timed: frame.timed,
        gone: frame.timer === null ? 0 : 1 - frame.timer,
      },
      this.oven,
      this.underCeiling,
      dt,
      t,
      calm,
    );
    const { murk } = this.alarm;
    this.fill.color.lerpColors(this.fillDay, this.fillSmoke, murk);
    this.fill.intensity = 1.55 - 0.35 * murk;
    this.sun.intensity = 2.1 - 0.7 * murk;
    this.shaftMaterial.opacity = 0.32 - 0.2 * murk;
    this.warmLight.intensity = frame.golden ? 1.4 + (calm ? 0 : Math.sin(t * 3) * 0.3) : 0;
    this.motes.update(calm ? 0 : t);

    // Bruno and the customer.
    this.bruno.update(t, {
      calm,
      chopAt: this.chopAt,
      shrugAt: this.wrongAt,
      cheerAt: Math.max(this.rightAt, this.bakeAt),
      dancing: frame.finished,
      worried: frame.timer !== null && frame.timer < 0.25 && !frame.crispy,
      alarmAt: this.alarm.burntAt,
      look: frame.finished ? 0 : 1,
    });
    const pop = popIn(t - this.guestAt, 0.5);
    this.guest?.root.position.set(0, (pop - 1) * 1.2, 0);
    const delivered = this.bakeAt + LID_SHUT;
    const partyCheer = frame.finished
      ? this.finishedAt + Math.floor(Math.max(0, t - this.finishedAt) / 2.2) * 2.2
      : -10;
    if (this.guest instanceof Animal)
      this.guest.update(t, {
        calm,
        cheerAt: frame.finished ? partyCheer : delivered,
        puzzledAt: Math.max(this.wrongAt, this.alarm.burntAt),
        look: frame.finished ? 0 : -1,
      });
    else if (this.guest) {
      const cheerAt = frame.finished ? partyCheer : delivered;
      if (t >= cheerAt && t - dt < cheerAt) this.guest.cheer(t);
      this.guest.update(t, true, calm);
    }

    this.updateBox(frame, t, dt, calm);
    this.updateParty(frame, t, dt, calm);
    this.updateNibbler(frame, shape, t);
    this.fx.update(dt);
  }

  /** The oven's fire flickers and glows hotter as the timer runs; it flares at a bake. */
  private updateOven(frame: BakeryFrame, t: number, dt: number, calm: boolean) {
    const heat = frame.timer === null ? 0.3 : 1 - frame.timer;
    const flare = Math.max(0, 1 - (t - this.bakeAt - INTO_OVEN * 0.6) / 1.2);
    const flicker = calm ? 1 : ovenFlicker(t);
    // Burnt: the fire is out, only embers are left.
    const burnt = this.alarm.murk;
    const glow = (0.75 + heat * 0.25) * flicker * (1 - 0.75 * burnt);
    this.fire.color.setRGB(
      Math.min(1, 0.8 * glow + flare * 0.3),
      Math.min(1, 0.72 * glow + flare * 0.3),
      Math.min(1, 0.62 * glow + flare * 0.2),
    );
    this.glowMaterial.opacity = Math.min(
      0.85,
      (0.32 + heat * 0.25 + flare * 0.35) * flicker * (1 - burnt),
    );
    this.glowMaterial.color.set(frame.golden ? '#ffc840' : heat > 0.75 ? '#ff7a2a' : '#ff9a3c');
    this.spillMaterial.opacity = Math.min(
      0.7,
      (0.28 + heat * 0.2 + flare * 0.3) * flicker * (1 - burnt),
    );
    this.ovenLight.intensity =
      (1.2 + heat * 1.5) * flicker * (1 - 0.7 * burnt) + flare * 6 + (frame.golden ? 2 : 0);
    this.ovenBody.color.set(frame.golden ? '#e0a800' : '#b5523b');
    this.ovenBody.emissive.set(frame.golden ? '#7a5200' : '#000000');
    this.paintRing(frame.timer);
    if (!calm && Math.random() < dt * 1.6) this.steam();
  }

  private updateCookies(
    frame: BakeryFrame,
    shape: TrayGeometry,
    t: number,
    dt: number,
    calm: boolean,
  ) {
    const area = frame.look === 'area' && !frame.cookies;
    this.base.set(cookieColor(frame));
    const rows = frame.rows;
    const cols = frame.cols;
    if (this.spotCols !== cols) {
      // Another shape of tray: the cookies do not know their places any more.
      this.spotCols = cols;
      this.spots = [];
    }
    const pulseAge = t - this.pulseAt;
    const twinAge = t - this.twinAt;
    const rightAge = t - this.rightAt;
    const wrongAge = t - this.wrongAt;
    const chopAge = t - this.chopAt;
    // Pieces hold together until the blade lands, then part.
    const holding = chopAge >= 0 && chopAge < CHOP_IMPACT;
    const rate = calm ? 30 : 9;
    const squash = calm ? 0 : chopSquash(chopAge);
    const line = this.chopLine;
    const lit = frame.lit;
    const litRate = calm ? 40 : 14;
    const pieces = shape.pieces;
    const perPiece = pieces.length === this.parts.length;
    this.drift.fill(0);
    let n = 0;
    let chipIndex = 0;
    let left = 0;
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) {
        const tx = shape.colX[col] - shape.width / 2;
        const ty = shape.height / 2 - shape.rowY[row];
        const place = row * cols + col;
        if (!hasCookie(frame, row, col)) {
          this.popped[place] = 0;
          this.dummy.position.set(tx, ty, 0.03);
          this.dummy.rotation.set(0, 0, 0);
          this.dummy.scale.setScalar(1);
          this.dummy.updateMatrix();
          this.spotsLeft.setMatrixAt(left++, this.dummy.matrix);
          continue;
        }
        const up = (this.popped[place] = frame.filled
          ? approach(this.popped[place], 1, calm ? 60 : 16, dt)
          : 1);
        const spot = (this.spots[place] ??= { x: tx, y: ty });
        if (!holding) {
          spot.x = approach(spot.x, tx, rate, dt);
          spot.y = approach(spot.y, ty, rate, dt);
        }
        const piece = pieceIndex(shape, row, col);
        const local = piece >= 0 ? row - pieces[piece].row : row;
        const slot = perPiece && piece >= 0 ? piece : 0;
        this.drift[slot * 3] += spot.x - tx;
        this.drift[slot * 3 + 1] += spot.y - ty;
        this.drift[slot * 3 + 2] += 1;
        const hop = calm ? 0 : pieceHop(chopAge - CHOP_IMPACT - slot * 0.05).lift;
        let scale = up * (1 + hop * 0.06);
        this.tint.copy(this.base);
        if (frame.pulses && pulseAge < 4) {
          const pulse = frame.pulse;
          const hit =
            pulse.kind === 'pieces' ||
            (pulse.kind === 'row' && row === 0) ||
            (pulse.kind === 'rows' && (piece === pulse.piece || frame.cuts.length === 0));
          if (hit) {
            const delay = pulse.kind === 'rows' ? local * 0.32 : 0;
            const age = pulseAge - delay;
            if (age > 0 && age < 0.45) {
              scale += Math.sin((age / 0.45) * Math.PI) * 0.35;
              this.tint.lerp(PULSE, Math.sin((age / 0.45) * Math.PI) * 0.6);
            }
          }
        }
        if (this.twinPieces[piece] && twinAge < 1.4) {
          const flash = Math.max(0, Math.sin(twinAge * Math.PI * 2.8));
          this.tint.lerp(TWIN, flash * 0.75);
          scale += flash * 0.12;
        }
        if (piece === frame.active && frame.phase === 'pieces' && wrongAge < 0.9)
          this.tint.lerp(WRONG, Math.sin((wrongAge / 0.9) * Math.PI) * 0.6);
        if (
          rightAge < 0.6 &&
          (frame.phase === 'pieces' || frame.phase === 'total' || frame.phase === 'baked')
        )
          scale += Math.sin((rightAge / 0.6) * Math.PI) * 0.08;
        // The row or column under the finger.
        const under = !!lit && (lit.dir === 'rows' ? row === lit.index : col === lit.index);
        const glow = (this.litGlow[n] = approach(this.litGlow[n], under ? 1 : 0, litRate, dt));
        if (glow > 0.01) {
          this.tint.lerp(LIT, glow * 0.55);
          scale += glow * 0.09;
        }
        // Cookies by the cut squash flat and spread as the blade lands.
        let spread = 1;
        let flat = 1;
        if (squash) {
          const off = line.rows ? Math.abs(spot.y - line.y) : Math.abs(spot.x - line.x);
          const near = Math.max(0, 1 - off / 1.6);
          spread = 1 + squash * near * 0.16;
          flat = 1 - squash * near * 0.45;
        }
        this.dummy.position.set(spot.x, spot.y + hop * 0.16, 0.02 + hop * 0.3);
        this.dummy.rotation.set(0, 0, ((row * 7 + col * 3) % 5) * 0.3);
        if (area) this.dummy.scale.setScalar(0);
        else this.dummy.scale.set(scale * spread, scale * spread, scale * flat);
        this.dummy.updateMatrix();
        this.cookies.setMatrixAt(n, this.dummy.matrix);
        this.cookies.setColorAt(n, this.tint);
        for (const offset of CHIPS)
          this.chips.setMatrixAt(
            chipIndex++,
            this.chipMatrix.multiplyMatrices(this.dummy.matrix, offset),
          );
        n++;
      }
    this.spotsLeft.count = left;
    this.spotsLeft.instanceMatrix.needsUpdate = true;
    this.mouse.visible = !!frame.bite;
    if (frame.bite) {
      const nibble = calm ? 0 : Math.max(0, Math.sin(t * 2.2)) * Math.sin(t * 22) * 0.035;
      this.mouse.position.set(shape.width / 2 - 0.5, -shape.height / 2 + 0.05 + nibble, 0.2);
      this.mouse.scale.setScalar(1.25);
    }
    this.cookies.count = n;
    this.chips.count = chipIndex;
    this.cookies.instanceMatrix.needsUpdate = true;
    this.chips.instanceMatrix.needsUpdate = true;
    if (this.cookies.instanceColor) this.cookies.instanceColor.needsUpdate = true;

    // Each tin rides along with its cookies and hops with them; its shadow stays on the counter.
    this.parts.forEach((part, index) => {
      const count = this.drift[index * 3 + 2] || 1;
      const dx = this.drift[index * 3] / count;
      const dy = this.drift[index * 3 + 1] / count;
      const hop = calm ? { lift: 0, squash: 0 } : pieceHop(chopAge - CHOP_IMPACT - index * 0.05);
      part.group.position.set(part.x + dx, part.y + dy + hop.lift * 0.16, hop.lift * 0.3);
      part.group.scale.set(1 + hop.lift * 0.03 + hop.squash * 0.02, 1 + hop.lift * 0.03, 1);
      part.shadow.position.set(part.x + dx + 0.18, part.y + dy - 0.3, -0.45);
      part.shadow.scale.set(
        part.width * 1.18 + hop.lift * 0.3,
        part.height * 1.18 + hop.lift * 0.3,
        1,
      );
    });

    // The soft strip behind the lit row.
    const strip = this.litStrip;
    if (lit) {
      const rowsLit = lit.dir === 'rows';
      const at = rowsLit ? shape.rowY[lit.index] : shape.colX[lit.index];
      if (at !== undefined) {
        strip.position.set(
          rowsLit ? 0 : at - shape.width / 2,
          rowsLit ? shape.height / 2 - at : 0,
          0.01,
        );
        strip.scale.set(rowsLit ? shape.width + 0.9 : 2.1, rowsLit ? 2.1 : shape.height + 0.9, 1);
      }
    }
    this.litMaterial.opacity = approach(this.litMaterial.opacity, lit ? 1 : 0, litRate, dt);
    strip.visible = this.litMaterial.opacity > 0.01;

    // The ghost row: see-through cookies, nibbled away one by one after the full tray is named.
    let g = 0;
    if (frame.ghost) {
      const along = frame.ghost === 'rows' ? cols : rows;
      const count = along * frame.ghosts;
      const nibble = frame.ghostValue !== null ? (t - this.nibbleAt) / 1.6 : -1;
      for (let index = 0; index < count; index++) {
        // The dragon flies along the lines once and takes all of them with it.
        const at = index % along;
        const line = Math.floor(index / along);
        const row = frame.ghost === 'rows' ? rows + line : at;
        const col = frame.ghost === 'rows' ? at : cols + line;
        const gone = nibble >= 0 ? smooth((nibble - at / along) * 3) : 0;
        if (nibble >= 0 && this.nibbleAt < 0) continue;
        if (gone >= 1 || (frame.ghostValue !== null && this.nibbleAt < this.orderAt)) continue;
        const x = shape.colX[col] - shape.width / 2;
        const y = shape.height / 2 - shape.rowY[row];
        if (gone > 0 && gone < 0.2 && !this.ghostSpots[index]) {
          this.ghostSpots[index] = { x, y };
          this.crumbs(x, y, 5, false);
        }
        this.dummy.position.set(x, y, 0.02);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar(Math.max(0.001, 1 - gone));
        this.dummy.updateMatrix();
        this.ghosts.setMatrixAt(g++, this.dummy.matrix);
      }
    }
    this.ghosts.count = g;
    this.ghosts.instanceMatrix.needsUpdate = true;

    // Sugar lines: dotted lines along every fifth gap, so the friendly rows stand out.
    let s = 0;
    if (!area) {
      for (let row = 5; row < shape.rowY.length; row += 5) {
        const y = shape.height / 2 - (shape.rowY[row - 1] + shape.rowY[row]) / 2;
        for (let x = 0.4; x < shape.width - 0.3 && s < MAX_SUGAR; x += 0.32)
          this.setSugar(s++, x - shape.width / 2, y);
      }
      for (let col = 5; col < shape.colX.length; col += 5) {
        const x = (shape.colX[col - 1] + shape.colX[col]) / 2 - shape.width / 2;
        for (let y = 0.4; y < shape.height - 0.3 && s < MAX_SUGAR; y += 0.32)
          this.setSugar(s++, x, shape.height / 2 - y);
      }
    }
    this.sugar.count = s;
    this.sugar.instanceMatrix.needsUpdate = true;
  }

  private setSugar(index: number, x: number, y: number) {
    this.dummy.position.set(x, y, 0.04);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.setScalar(1);
    this.dummy.updateMatrix();
    this.sugar.setMatrixAt(index, this.dummy.matrix);
  }

  private updateKnife(
    frame: BakeryFrame,
    shape: TrayGeometry,
    t: number,
    dt: number,
    calm: boolean,
  ) {
    const chopAge = t - this.chopAt;
    const chopping = chopAge >= 0 && chopAge < CHOP_TIME;
    this.knife.visible = frame.phase === 'cut' || chopping;
    this.knifeShadow.visible = this.knife.visible;
    if (!this.knife.visible) return;
    const shadow = this.knifeShadow.material as MeshBasicMaterial;
    if (chopping) {
      // The blade stays on the line it cut until the chop is over.
      const line = this.chopLine;
      const { lift, tilt } = knifeChop(chopAge);
      const up = calm ? Math.min(lift, 0.2) : lift;
      this.blade.scale.set(line.length, 1, 1);
      this.knifeHandle.position.set(-line.length / 2 - 0.62 + this.handleShift(line.rows), 0, 0);
      this.knife.position.set(line.x, line.y + up * 0.35, 0.55 + up);
      this.knife.rotation.set(line.rows ? tilt : 0, line.rows ? 0 : -tilt, line.angle);
      this.knife.scale.setScalar(1 + up * 0.12);
      this.knifeShadow.position.set(line.x + 0.1, line.y - 0.12, 0.03);
      this.knifeShadow.rotation.z = line.angle;
      this.knifeShadow.scale.set(line.length + 1.4 + up, 0.9 + up * 0.8, 1);
      shadow.opacity = 0.28 - up * 0.12;
      if (!calm && chopAge >= CHOP_IMPACT && chopAge - dt < CHOP_IMPACT) this.chopCrumbs();
      return;
    }
    const knife = frame.knife ?? { dir: 'rows' as const, at: 1 };
    const rows = knife.dir === 'rows';
    const gap = rows ? (shape.rowGaps[knife.at - 1] ?? 0) : (shape.colGaps[knife.at - 1] ?? 0);
    const length = (rows ? shape.width : shape.height) + 0.2;
    const target = rows
      ? { x: -0.1, y: shape.height / 2 - gap, angle: 0 }
      : { x: gap - shape.width / 2, y: 0.1, angle: -Math.PI / 2 };
    if (!this.knifeAt.ready || this.knifeAt.angle !== target.angle)
      Object.assign(this.knifeAt, target, { ready: true });
    this.knifeAt.x = approach(this.knifeAt.x, target.x, 18, dt);
    this.knifeAt.y = approach(this.knifeAt.y, target.y, 18, dt);
    this.blade.scale.set(length, 1, 1);
    this.blade.position.set(0, 0, 0);
    this.knifeHandle.position.set(-length / 2 - 0.62 + this.handleShift(rows), 0, 0.0);
    this.knife.position.set(this.knifeAt.x, this.knifeAt.y, 0.55);
    this.knife.rotation.set(0, 0, target.angle);
    this.knife.scale.setScalar(1);
    this.knifeShadow.position.set(this.knifeAt.x + 0.1, this.knifeAt.y - 0.12, 0.03);
    this.knifeShadow.rotation.z = target.angle;
    this.knifeShadow.scale.set(length + 1.4, 0.9, 1);
    shadow.opacity = 0.28;
  }

  /** Moves the knife's handle in over the tray's edge when the board has no room beside it. */
  private handleShift(rows: boolean) {
    const room = rows ? this.handleRoom.left : this.handleRoom.top;
    return Math.max(0, Math.min(0.95, 1.3 - room));
  }

  /** A little dragon swoops along the ghost row and nibbles it. */
  private updateNibbler(frame: BakeryFrame, shape: TrayGeometry, t: number) {
    const age = (t - this.nibbleAt) / 1.9;
    const active =
      !!frame.ghost &&
      frame.ghostValue !== null &&
      age >= 0 &&
      age < 1 &&
      this.nibbleAt > this.orderAt;
    // The nibbler is always the little baby form, whatever the customer has evolved into.
    const id = dragonCustomer(frame.customer)?.id ?? DAY_DRAGONS[0].id;
    if (active && (!this.nibbler || this.nibblerKey !== id)) {
      if (this.nibbler) {
        this.nibbler.root.removeFromParent();
        this.disposeObject(this.nibbler.root);
      }
      this.nibbler = new DragonModel(dragonById(id) ?? DAY_DRAGONS[0]);
      this.nibblerKey = id;
      this.trayInner.add(this.nibbler.root);
    }
    if (!this.nibbler) return;
    this.nibbler.root.visible = active;
    if (!active) return;
    const ghostRows = frame.ghost === 'rows';
    const along = -0.2 + age * 1.4;
    // Several ghost lines need a bigger bite: it flies along their middle.
    const lines = (centres: readonly number[]) =>
      (centres[centres.length - frame.ghosts] + centres[centres.length - 1]) / 2;
    const size = 1.3 + (frame.ghosts - 1) * 0.35;
    this.nibbler.root.position.set(
      ghostRows ? (along - 0.5) * shape.width : lines(shape.colX) - shape.width / 2,
      ghostRows ? shape.height / 2 - lines(shape.rowY) - 0.4 * size : (0.5 - along) * shape.height,
      0.9,
    );
    this.nibbler.root.scale.setScalar(size);
    this.nibbler.root.rotation.set(0.9, ghostRows ? -0.7 : 0.3, 0);
    this.nibbler.update(t, true, this.calm);
  }

  /** The box pops up by the customer, its lid shuts with a burst of stars, and it steams. */
  private updateBox(frame: BakeryFrame, t: number, dt: number, calm: boolean) {
    const boxAge = t - this.bakeAt - INTO_OVEN;
    this.box.visible = frame.phase === 'baked' && boxAge > 0 && !frame.finished;
    if (!this.box.visible) return;
    const shut = LID_SHUT - INTO_OVEN;
    this.boxLid.rotation.x = boxAge < shut ? -1.6 * (1 - smooth(boxAge / shut)) : 0;
    const pop = popIn(boxAge, 0.35);
    // A squash as the lid slams, then round again.
    const slam =
      boxAge > shut && boxAge < shut + 0.3 ? Math.sin(((boxAge - shut) / 0.3) * Math.PI) : 0;
    const base = this.boxSize;
    this.box.scale.set(base * pop * (1 + slam * 0.1), base * pop * (1 - slam * 0.12), base * pop);
    if (boxAge >= shut && boxAge - dt < shut) {
      this.sparkle(this.box.position, calm ? 8 : 16, base * 1.1, 2);
      if (!calm) this.sparkle(this.box.position, 10, base * 0.6, 3.2);
    }
    // Warm wisps from the fresh bake inside.
    if (!calm && boxAge > shut && Math.random() < dt * 3) {
      const top = this.box.localToWorld(this.v1.set((Math.random() - 0.5) * 0.4, 0.8, 0));
      this.particle(
        PUFF,
        top.x,
        top.y,
        top.z,
        0,
        base * 0.9,
        0,
        1.8,
        base * 0.55,
        STEAM,
        0.45,
        1.4,
        0,
        0,
        base * 0.4,
        3,
      );
    }
  }

  /** The finished day: the cake pops up by Bruno, sprinkles rain and stars burst over it. */
  private updateParty(frame: BakeryFrame, t: number, dt: number, calm: boolean) {
    this.cake.visible = this.partyGlow.visible = frame.finished;
    if (!frame.finished) return;
    const age = t - this.finishedAt;
    const swell = smooth(age / 0.8);
    this.partyMaterial.opacity = swell * (calm ? 0.55 : 0.5 + Math.sin(t * 4) * 0.1);
    const base = this.cakeSize;
    this.cake.scale.setScalar(Math.max(0.001, base * popIn(age - 0.2, 0.55)));
    for (const [index, flame] of this.flames.entries())
      flame.scale.set(1, calm ? 1.7 : 1.5 + Math.sin(t * 17 + index * 2) * 0.35, 1);
    if (age > 0.75 && t >= this.nextBurst) {
      this.nextBurst = t + (calm ? 1e9 : 1.4);
      const top = this.cake.localToWorld(this.v2.set(0, 1.3, 0));
      this.sparkle(top, 16, base * 0.8, 2.4);
    }
    if (calm) return;
    // Sprinkles flutter down over the whole bakery.
    const rate = age < 3 ? 26 : 10;
    const fall = this.height * this.pixel(CAST_DEPTH - 2);
    for (let count = Math.floor(rate * dt + Math.random()); count > 0; count--) {
      const from = this.anchor(Math.random(), -0.03, CAST_DEPTH - 2, this.v2);
      this.particle(
        CRUMB,
        from.x,
        from.y,
        from.z,
        0,
        -fall * (0.28 + Math.random() * 0.12),
        0,
        3.6,
        fall * 0.022,
        SPRINKLES[Math.floor(Math.random() * SPRINKLES.length)],
        1,
        0,
        0,
        0,
        fall * 0.06,
        3 + Math.random() * 2,
      );
    }
    if (Math.random() < dt * 2.5) this.flour(true);
  }

  private paintRing(share: number | null) {
    const value = share === null ? -2 : Math.round(share * 50) / 50;
    if (value === this.ringShare) return;
    this.ringShare = value;
    const c = this.ringCanvas.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, 128, 128);
    if (share === null) {
      this.ringTexture.needsUpdate = true;
      return;
    }
    c.lineWidth = 16;
    c.strokeStyle = '#ffe9c4';
    c.beginPath();
    c.arc(64, 64, 50, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = share < 0.25 ? '#ff4f7b' : '#ff9a1f';
    c.beginPath();
    c.arc(64, 64, 50, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - share));
    c.stroke();
    this.ringTexture.needsUpdate = true;
  }

  // ---- Particles: flour puffs, sparkles, crumbs and steam, all from one pool -----------------

  /** A soft puff of flour off the tray's lower corners at a slip, or round Bruno as he dances. */
  /**
   * Starts a particle at (x, y, z) moving at (vx, vy, vz) for `life` seconds. It grows by
   * `grow` times its size over its life, falls with `fall`, slows with `drag`, and sways
   * sideways by `curl` (world units per second) `rate` times a second, as steam curls. Puffs
   * swell in from small and fade in and out; crumbs and stars are bright at once.
   */
  private particle(
    shape: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    color: Color,
    alpha = 1,
    grow = 0,
    fall = 0,
    drag = 0,
    curl = 0,
    rate = 0,
  ) {
    const spec = this.fx.spec;
    const puff = shape === PUFF;
    spec.shape = shape;
    spec.life = life;
    spec.size = size;
    spec.color.copy(color);
    spec.alpha = alpha;
    spec.grow = grow;
    spec.fall = fall;
    spec.drag = drag;
    spec.curl = curl;
    spec.curlRate = rate;
    spec.swell = puff ? 0.4 : 1;
    spec.fadeIn = puff ? life / 6 : 0;
    spec.hold = puff ? 0 : 0.5;
    this.fx.emit(x, y, z, vx, vy, vz);
  }

  private flour(dance = false) {
    if (this.calm) return;
    const origin = dance ? this.brunoHolder.position : this.tray.position;
    const unit = dance ? this.brunoHolder.scale.x : this.trayScale;
    const half = dance ? unit * 1.1 : (this.shape?.width ?? 6) * this.trayScale * 0.5;
    const low = dance ? 0 : -(this.shape?.height ?? 4) * this.trayScale * 0.5;
    for (let index = 0; index < (dance ? 2 : 6); index++) {
      const side = index % 2 ? 1 : -1;
      this.particle(
        PUFF,
        origin.x + side * half * (0.75 + Math.random() * 0.3),
        origin.y + low + Math.random() * unit * 0.6,
        origin.z + 0.4,
        side * unit * (0.3 + Math.random() * 0.5),
        unit * (0.6 + Math.random() * 0.6),
        0,
        1.1,
        unit * (dance ? 0.8 : 1.5),
        WHITE,
        0.6,
        1.2,
        0,
        1.5,
      );
    }
  }

  /** Stars bursting out from `at`, `size` world units across. */
  private sparkle(at: Vector3, count: number, size: number, speed = 1.6) {
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * Math.PI * 2 + Math.random() * 0.3;
      const pace = size * speed * (0.8 + Math.random() * 0.5);
      this.particle(
        STAR,
        at.x,
        at.y + size * 0.4,
        at.z + size * 0.4,
        Math.cos(angle) * pace,
        Math.sin(angle) * pace + size * 0.6,
        0,
        0.9,
        size * 0.55,
        GOLD,
        1,
        -0.5,
        size * 1.5,
        2,
      );
    }
  }

  /** Crumbs flying from a spot on the tray (tray units), dough-coloured with a chip or two. */
  private crumbs(x: number, y: number, count: number, puff: boolean) {
    const s = this.trayScale;
    const at = this.trayInner.localToWorld(this.v1.set(x, y, 0.3));
    for (let index = 0; index < count; index++)
      this.particle(
        CRUMB,
        at.x,
        at.y,
        at.z,
        (Math.random() - 0.5) * 3 * s,
        (1 + Math.random() * 2) * s,
        0.5 * s,
        0.75,
        (0.1 + Math.random() * 0.08) * s,
        index % 4 ? CRUMB_COLOUR : CHIP_COLOUR,
        1,
        -0.3,
        9 * s,
      );
    if (puff)
      this.particle(PUFF, at.x, at.y, at.z, 0, 0.5 * s, 0, 0.7, s * 0.9, WHITE, 0.45, 1, 0, 2);
  }

  /** Where the blade lands: crumbs spray up all along the cut. */
  private chopCrumbs() {
    const line = this.chopLine;
    const steps = Math.max(3, Math.round(line.length / 1.4));
    for (let index = 0; index < steps; index++) {
      const along = (index + 0.5) / steps - 0.5;
      const x = line.rows ? line.x + along * line.length : line.x;
      const y = line.rows ? line.y : line.y + along * line.length;
      this.crumbs(x, y, 3, index % 2 === 0);
    }
  }

  /** A curl of steam from the oven's chimney. */
  private steam() {
    const s = this.oven.scale.x;
    const top = this.oven.localToWorld(this.v1.set(0.8, 2.05, -0.2));
    this.particle(
      PUFF,
      top.x,
      top.y,
      top.z,
      0.1 * s,
      1.3 * s,
      0,
      2.6,
      s * 0.9,
      STEAM,
      0.55,
      1.4,
      0,
      0.2,
      0.45 * s,
      2.4,
    );
  }

  // ---- Clean-up -----------------------------------------------------------------------------

  private clear(group: Group) {
    for (const child of [...group.children]) {
      group.remove(child);
      this.disposeObject(child, true);
    }
  }

  /** Frees an object's own geometry and materials, keeping the shared ones. */
  private disposeObject(root: Object3D, keepShared = false) {
    const shared = new Set<unknown>([
      this.sheetMetal,
      this.parchment,
      this.cakePaper,
      this.doughSlab,
      this.guideMaterial,
      this.shadowMaterial,
      this.blobMaterial,
      this.quad,
    ]);
    root.traverse((object) => {
      if (!(object instanceof Mesh || object instanceof LineSegments)) return;
      if (!shared.has(object.geometry)) object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials)
        if (!keepShared || !shared.has(material)) material.dispose();
    });
  }

  override dispose() {
    this.fx.dispose();
    this.motes.dispose();
    this.side.dispose();
    this.ringTexture.dispose();
    this.menuTexture.dispose();
    for (const texture of Object.values(this.textures) as Texture[]) texture.dispose();
    super.dispose();
    this.quad.dispose();
  }
}

/** Which piece a cookie is in, without allocating. */
function pieceIndex(shape: TrayGeometry, row: number, col: number): number {
  const pieces = shape.pieces;
  for (let index = 0; index < pieces.length; index++) {
    const p = pieces[index];
    if (row >= p.row && row < p.row + p.rows && col >= p.col && col < p.col + p.cols) return index;
  }
  return -1;
}
