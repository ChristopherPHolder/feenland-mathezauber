import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Bramble, Face } from './scales-giant';
import { ScalesLand } from './scales-land';
import { DISHES, ITEM_LOOKS, JugMarks, PanThing, ScalesFrame, stackPan } from './scales-frame';
import type { ItemId } from './scales-levels';
import { dialAngle, dialMarks, swing } from './scales-math';
import { Kit, makeItem, makeJug, makeThing } from './scales-models';

/** The beam turns here; its arms reach this far; the pans hang this far below. */
const PIVOT_Y = 3.5;
const ARM = 2.2;
const HANG = 1.45;
/** The balance stands left of centre, so the soup cauldron fits beside it, not under it. */
const BALANCE_X = -0.55;
/** A pan is 100 layout units wide; this many world units each. */
const PAN_UNIT = 0.023;
/** Where the soup cauldron stands for each view: beside the balance, the counter or the pot. */
const CAULDRONS: Record<ScalesFrame['mode'], Vector3> = {
  balance: new Vector3(3.35, 0, 1.25),
  dial: new Vector3(2.75, 0, 1.2),
  pour: new Vector3(2.75, 0, 1.1),
  jug: new Vector3(2.75, 0, 1.2),
};
/**
 * On a phone the dial view comes close, so the cauldron steps forward, in front of the counter's
 * right corner, where its rim and bubbling soup stay in frame under the dial.
 */
const CLOSE_DIAL_CAULDRON = new Vector3(1.75, 0, 1.55);
/** Upright there is little width but a lot of height: the cauldron comes to the front, and the balance has all the width. */
const TALL_CAULDRON = new Vector3(1.5, 0, 2.5);
const CAULDRON_SCALE = 0.88;
/** The cauldron's rim, in its own units. */
const RIM = 1.22;
/** Where the rim is in the cauldron's group, which stands on its legs. */
const RIM_UP = RIM + 0.25;
/** The froth on the soup: its colour, the puffs on the dome and the tongues that run over. */
const FROTH = '#fff7e6';
const PUFFS = 26;
const TONGUES = 9;
/** How high the froth stands over the rim just before it runs over, in the cauldron's units. */
const FROTH_HIGH = 0.95;
const GIANT = new Vector3(0.35, 0, -4.2);
/** The top of Bramble's head, under the puff of his toque: every view keeps it in frame. */
const HEAD_TOP = new Vector3(GIANT.x, 8.5, GIANT.z + 0.4);
/** Just above his eyes: views that need every pixel for a dial keep at least his face. */
const FACE = new Vector3(GIANT.x, 6.95, GIANT.z + 1.3);
const POT_X = 0.2;
const POT_HEIGHT = 2.3;
const POT_RADIUS = 0.95;
/** A measuring jug stands on the counter, close up, with a strip of marks this wide down its front. */
const JUG_SIZE = 1.25;
const STRIP = 0.95;
/** The kitchen scale stands on a wooden counter, a bit smaller than life. */
const COUNTER_TOP = 1.05;
const SCALE_SIZE = 0.78;
const DIAL_Y = 1.75;
const DIAL_R = 1.15;
/** A weight drops from Bramble's hand this long after the tap, as his hand reaches the pan. */
const PLACE_SECONDS = 0.75;
const LAND = 0.32;
/** The food flies this long before it lands in the soup. */
const FLIGHT = 0.9;
/** When the soup bubbles over, Bramble flaps a hand at the steam this long, looking sheepish. */
const FLAP_SECONDS = 2.4;
/** The soup before anything goes in: a pale broth. */
const BROTH = '#ecd9a6';

const at = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Points each view keeps in frame (tall boxes, wide boxes) and how steeply it looks down. */
const VIEWS: Record<
  ScalesFrame['mode'],
  {
    tall: Vector3[];
    wide: Vector3[];
    /** For a small board (a phone): what must stay big enough to read comes first. */
    close?: Vector3[];
    /** The same for a short, wide board (a phone on its side). */
    low?: Vector3[];
    pitch: number;
    tallPitch: number;
  }
> = {
  balance: {
    tall: [
      at(BALANCE_X - 3.05, 2.2, 0.6),
      at(BALANCE_X + 3.05, 2.2, 0.6),
      at(BALANCE_X, 0, 1.2),
      at(TALL_CAULDRON.x, 0, TALL_CAULDRON.z + 0.7),
      FACE,
    ],
    wide: [
      at(BALANCE_X - 3.3, 0.5, 0.9),
      at(CAULDRONS.balance.x + 0.8, 0, CAULDRONS.balance.z + 0.6),
      at(BALANCE_X - 3.3, 4.6, 0),
      at(CAULDRONS.balance.x + 0.6, 4.6, 0),
      at(0.4, 0, 1.6),
      FACE,
    ],
    pitch: 0.2,
    tallPitch: 0.16,
  },
  dial: {
    tall: [
      at(-1.7, 0, 1.0),
      at(CAULDRONS.dial.x + 0.3, 0.6, CAULDRONS.dial.z),
      at(0, 4.2, 0),
      HEAD_TOP,
    ],
    // On a phone the dial comes first, big enough to count its marks, with Bramble's face (not
    // his whole hat) above it.
    close: [
      at(-1.1, 1.45, 0.9),
      at(1.1, 1.45, 0.9),
      at(0, 3.9, 0.3),
      FACE,
      // The front of the cauldron's rim, so the soup timer stays in sight.
      at(CLOSE_DIAL_CAULDRON.x, 0.72, CLOSE_DIAL_CAULDRON.z + 0.55),
    ],
    // A phone on its side: the dial and the cauldron's rim, with Bramble's face above, not his hat.
    low: [
      at(-1.4, 1.2, 1.0),
      at(CAULDRONS.dial.x + 0.7, 0.8, CAULDRONS.dial.z + 0.4),
      at(0, 4.2, 0.3),
      FACE,
    ],
    wide: [
      at(-2.1, 0, 1.0),
      at(CAULDRONS.dial.x + 0.8, 0, CAULDRONS.dial.z),
      at(-2.1, 4.2, 0),
      at(CAULDRONS.dial.x + 0.8, 4.2, 0),
      HEAD_TOP,
    ],
    pitch: 0.12,
    tallPitch: 0.05,
  },
  pour: {
    tall: [at(-3.2, 0, 1), at(3.3, 0, 1.1), at(-3.2, 3.0, 0), at(3.3, 3.0, 0), HEAD_TOP],
    wide: [at(-3.3, 0, 1.2), at(3.5, 0, 1.2), at(-3.3, 3.4, 0), at(3.5, 3.4, 0), HEAD_TOP],
    pitch: 0.16,
    tallPitch: 0.1,
  },
  jug: {
    tall: [
      at(-1.7, 0, 1.0),
      at(CAULDRONS.jug.x + 0.3, 0.6, CAULDRONS.jug.z),
      at(0, 4.2, 0),
      HEAD_TOP,
    ],
    // Above the jug stays room for the time track.
    close: [
      at(-1.4, 1.0, 0.9),
      at(1.4, 1.0, 0.9),
      at(0, 4.9, 0.6),
      at(CLOSE_DIAL_CAULDRON.x, 0.72, CLOSE_DIAL_CAULDRON.z + 0.55),
    ],
    low: [
      at(-1.5, 1.0, 1.0),
      at(CAULDRONS.jug.x + 0.7, 0.8, CAULDRONS.jug.z + 0.4),
      at(0, 5.3, 0.6),
    ],
    wide: [
      at(-2.1, 0, 1.0),
      at(CAULDRONS.jug.x + 0.8, 0, CAULDRONS.jug.z),
      at(-2.1, 4.2, 0),
      at(CAULDRONS.jug.x + 0.8, 4.2, 0),
      HEAD_TOP,
    ],
    pitch: 0.1,
    tallPitch: 0.05,
  },
};

interface Flier {
  readonly mesh: Object3D;
  readonly from: Vector3;
  readonly start: number;
}

/**
 * Bramble's open-air kitchen in 3D: the giant brass balance whose beam swings past level and
 * settles like a real one, the kitchen scale on its counter, the glass pot and jugs, the soup
 * cauldron that steams and bubbles faster as the soup timer runs down, the feast table whose
 * bowls fill line by line, and Bramble himself, who places each weight, steadies the beam,
 * worries while it swings and grins when it sits level. It only draws the frame the game gives
 * it; every control stays in the DOM.
 */
export class ScalesWorld extends Stage implements StateWorld<ScalesFrame> {
  private readonly kit = new Kit();
  private readonly land = new ScalesLand();
  private frame?: ScalesFrame;
  private readonly temp = new Vector3();
  private readonly look = new Vector3();
  private readonly gaze = new Vector3();
  private readonly probe = new Vector3();

  // The balance
  private readonly balance = new Group();
  private readonly beam = new Group();
  private readonly crown = new Vector3(BALANCE_X, PIVOT_Y + 0.55, 0.05);
  private readonly pans: Group[] = [];
  private readonly loads: Group[] = [new Group(), new Group()];
  private panKeys = ['', ''];
  private angle = 0;
  private speed = 0;
  private kickAt = -10;
  private kick = 0;

  // The kitchen scale on its counter
  private readonly counter = new Group();
  private readonly kitchenScale = new Group();
  private readonly needle = new Group();
  private readonly dialCanvas = document.createElement('canvas');
  private readonly dialTexture: CanvasTexture;
  private readonly platformLoad = new Group();
  private dialKey = '';
  private needleAngle = -135;
  private needleSpeed = 0;

  // The pot and jugs
  private readonly potRig = new Group();
  private readonly water: Mesh;
  private readonly waterMaterial: MeshStandardMaterial;
  private readonly targetRing: Mesh;
  private readonly lineTag: Mesh;
  /** The marks up a measuring jug, and the red arrow that rides on the water beside them. */
  private readonly strip: Mesh;
  private readonly stripCanvas = document.createElement('canvas');
  private readonly stripTexture: CanvasTexture;
  private readonly waterMark: Mesh;
  /** The line on a measuring jug: it stops beside the numbers, so they stay readable. */
  private readonly jugLine = new Group();
  private readonly jugs = new Group();
  private jugKey = '';
  private waterLevel = 0;
  private pourStart = -10;

  // Bramble
  private readonly bramble: Bramble;
  private readonly hands: [Vector3, Vector3] = [new Vector3(), new Vector3()];
  private readonly rest: [Vector3, Vector3] = [new Vector3(), new Vector3()];
  private readonly grips: [number, number] = [0, 0];
  private placeSide = 1;
  /** The pan the last new thing landed on. */
  private grownSide = 1;
  private addAt = -10;

  // The cauldron
  private cauldron!: Group;
  private readonly soup: Mesh;
  private readonly soupMaterial: MeshStandardMaterial;
  private readonly fire: Mesh;
  private readonly bubbles: Mesh[] = [];
  private readonly bubblePhase: number[] = [];
  private readonly froth = new Group();
  private readonly frothMaterial: MeshStandardMaterial;
  private readonly tongues: Mesh[] = [];
  /** How far the froth has risen, 0 (none) to 1 (about to run over). */
  private risen = 0;
  private readonly glow: PointLight;
  private readonly steam = new ParticleBurst({
    capacity: 72,
    size: 0.55,
    gravity: 1.1,
    drag: 1.4,
  });
  private readonly drops = new ParticleBurst({ capacity: 64, size: 0.16, gravity: -9, drag: 0.4 });
  private readonly base = new Color(BROTH);
  private readonly swirlColor = new Color();
  private readonly mixed = new Color();
  private swirl = 0;
  private soupLevel = 0;
  private steamDue = 0;
  private heat = 0.3;
  private wasBubbling = false;
  private overAt = -10;
  private landedAt = -10;

  // The feast table: twenty level plates at the back, this round's seven bowls in front
  private readonly dishes: Group[] = [];
  private readonly bowls: Group[] = [];
  private readonly bowlFood: Mesh[] = [];
  private bowlKey = '';
  private readonly bowlBorn: number[] = [];

  private readonly fliers: Flier[] = [];
  private readonly cooks = new EventCounter();
  private readonly slips = new EventCounter();
  private readonly adds = new EventCounter();
  private readonly pours = new EventCounter();
  private slipAt = -10;
  private cookAt = -10;
  private mode: ScalesFrame['mode'] = 'balance';
  private readonly camTarget = new Vector3();
  private readonly camPosition = new Vector3();
  private readonly views = new Map<ScalesFrame['mode'], { position: Vector3; target: Vector3 }>();
  private cauldronInFront = false;
  private snapCamera = true;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 36, shadows: true });
    this.fill.intensity = 1.5;
    this.sun.position.set(-4, 11, 8);
    this.sun.shadow.camera.left = -9;
    this.sun.shadow.camera.right = 9;
    this.sun.shadow.camera.top = 9;
    this.sun.shadow.camera.bottom = -9;
    this.scene.add(this.land.root);
    this.buildBalance();
    this.dialTexture = new CanvasTexture(this.dialCanvas);
    this.dialTexture.colorSpace = SRGBColorSpace;
    this.buildCounter();
    this.stripTexture = new CanvasTexture(this.stripCanvas);
    this.stripTexture.colorSpace = SRGBColorSpace;
    ({
      strip: this.strip,
      waterMark: this.waterMark,
      water: this.water,
      material: this.waterMaterial,
      ring: this.targetRing,
      tag: this.lineTag,
    } = this.buildPot());
    this.bramble = new Bramble(this.kit, this.scene, GIANT);
    this.bramble.restFor(-1, this.rest[0]);
    this.bramble.restFor(1, this.rest[1]);
    ({
      soup: this.soup,
      material: this.soupMaterial,
      foam: this.frothMaterial,
      glow: this.glow,
      fire: this.fire,
    } = this.buildCauldron());
    this.buildTable();
    this.scene.add(this.steam, this.drops);
  }

  // ---- Building ----------------------------------------------------------------------------

  private buildBalance() {
    const brass = this.kit.paint('#d8ac45', { metal: 0.65, rough: 0.3 });
    const dark = this.kit.paint('#8a6421', { metal: 0.5, rough: 0.4 });
    const base = new Mesh(new CylinderGeometry(0.85, 1.05, 0.28, 32), brass);
    base.position.y = 0.14;
    const step = new Mesh(new CylinderGeometry(0.55, 0.7, 0.2, 32), dark);
    step.position.y = 0.38;
    const column = new Mesh(new CylinderGeometry(0.12, 0.16, PIVOT_Y - 0.4, 16), brass);
    column.position.y = 0.4 + (PIVOT_Y - 0.4) / 2;
    const crown = new Mesh(new ConeGeometry(0.22, 0.5, 16), dark);
    crown.position.y = PIVOT_Y + 0.42;
    const knot = new Mesh(new SphereGeometry(0.2, 16, 12), dark);
    knot.position.y = PIVOT_Y;
    for (const part of [base, step, column, crown, knot]) part.castShadow = true;
    this.balance.add(base, step, column, crown, knot);

    this.beam.position.y = PIVOT_Y;
    const bar = new Mesh(new BoxGeometry(ARM * 2 + 0.3, 0.16, 0.18), brass);
    bar.castShadow = true;
    // A pointer that stands straight up when the beam is level.
    const pointer = new Mesh(new ConeGeometry(0.07, 0.7, 10), dark);
    pointer.position.y = 0.42;
    this.beam.add(bar, pointer);
    const chain = new CylinderGeometry(0.018, 0.018, 1, 6);
    const dish = new LatheGeometry(
      [
        [0.01, 0],
        [0.7, 0.02],
        [0.98, 0.16],
        [1.02, 0.2],
        [0.96, 0.2],
        [0.68, 0.08],
        [0.01, 0.07],
      ].map(([x, y]) => new Vector2(x, y)),
      32,
    );
    [-1, 1].forEach((side, index) => {
      const end = new Mesh(new SphereGeometry(0.13, 12, 8), dark);
      end.position.x = side * (ARM + 0.15);
      this.beam.add(end);
      const pan = new Group();
      pan.position.x = side * ARM;
      for (let k = 0; k < 3; k++) {
        const angle = (k / 3) * Math.PI * 2 + 0.5;
        const foot = new Vector3(Math.cos(angle) * 0.92, -HANG + 0.18, Math.sin(angle) * 0.92);
        const link = new Mesh(chain, dark);
        link.position.copy(foot).multiplyScalar(0.5);
        link.scale.y = foot.length();
        link.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), foot.clone().normalize());
        pan.add(link);
      }
      const plate = new Mesh(dish, brass);
      plate.position.y = -HANG;
      plate.castShadow = true;
      plate.receiveShadow = true;
      this.loads[index].position.y = -HANG + 0.08;
      pan.add(plate, this.loads[index]);
      this.beam.add(pan);
      this.pans.push(pan);
    });
    this.balance.add(this.beam);
    this.balance.position.x = BALANCE_X;
    this.scene.add(this.balance);
  }

  /** A wooden kitchen counter with the pink scale on it. */
  private buildCounter() {
    const wood = this.kit.paint('#b07a45', { rough: 0.8 });
    const top = new Mesh(
      new BoxGeometry(3.1, 0.16, 1.7),
      this.kit.paint('#c98f55', { rough: 0.7 }),
    );
    top.position.y = COUNTER_TOP - 0.08;
    top.castShadow = true;
    top.receiveShadow = true;
    const front = new Mesh(new BoxGeometry(2.9, COUNTER_TOP - 0.16, 1.5), wood);
    front.position.y = (COUNTER_TOP - 0.16) / 2;
    front.castShadow = true;
    const door = new BoxGeometry(1.25, COUNTER_TOP - 0.42, 0.04);
    for (const x of [-0.7, 0.7]) {
      const panel = new Mesh(door, this.kit.paint('#9a6535', { rough: 0.8 }));
      panel.position.set(x, (COUNTER_TOP - 0.16) / 2, 0.77);
      this.counter.add(panel);
    }
    this.counter.add(top, front);

    const pink = this.kit.paint('#e2467c', { rough: 0.5 });
    const body = new Mesh(new BoxGeometry(2.9, 3.2, 1.1), pink);
    body.position.y = 1.6;
    body.castShadow = true;
    const plate = new Mesh(
      new CylinderGeometry(1.2, 1.1, 0.12, 32),
      this.kit.paint('#d8ac45', { metal: 0.6, rough: 0.3 }),
    );
    plate.position.y = 3.27;
    const rim = new Mesh(new TorusGeometry(DIAL_R + 0.06, 0.07, 10, 48), this.kit.paint('#8c1f49'));
    rim.position.set(0, DIAL_Y, 0.57);
    const face = new Mesh(
      new CircleGeometry(DIAL_R, 64),
      new MeshBasicMaterial({ map: this.dialTexture }),
    );
    face.position.set(0, DIAL_Y, 0.56);
    this.needle.position.set(0, DIAL_Y, 0.6);
    const hand = new Mesh(new BoxGeometry(0.06, DIAL_R * 0.86, 0.02), this.kit.paint('#d8343b'));
    hand.position.y = DIAL_R * 0.4;
    const hub = new Mesh(new CylinderGeometry(0.08, 0.08, 0.06, 16), this.kit.paint('#3a2418'));
    hub.rotation.x = Math.PI / 2;
    this.needle.add(hand, hub);
    this.platformLoad.position.y = 3.33;
    this.kitchenScale.add(body, plate, rim, face, this.needle, this.platformLoad);
    this.kitchenScale.scale.setScalar(SCALE_SIZE);
    this.kitchenScale.position.set(0, COUNTER_TOP, 0.05);
    this.counter.add(this.kitchenScale);
    this.counter.visible = false;
    this.scene.add(this.counter);
  }

  private buildPot() {
    const glass = new Mesh(
      new CylinderGeometry(POT_RADIUS, POT_RADIUS * 0.94, POT_HEIGHT, 32, 1, true),
      new MeshStandardMaterial({
        color: '#bfe3f7',
        transparent: true,
        opacity: 0.4,
        roughness: 0.1,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    glass.position.y = POT_HEIGHT / 2 + 0.06;
    const floor = new Mesh(
      new CylinderGeometry(POT_RADIUS * 0.94, POT_RADIUS * 0.94, 0.06, 32),
      this.kit.paint('#4d7f9e'),
    );
    floor.position.y = 0.03;
    const lip = new Mesh(new TorusGeometry(POT_RADIUS, 0.04, 8, 40), this.kit.paint('#4d7f9e'));
    lip.rotation.x = Math.PI / 2;
    lip.position.y = POT_HEIGHT + 0.06;
    const material = new MeshStandardMaterial({
      color: '#5fb2e6',
      transparent: true,
      opacity: 0.85,
    });
    const water = new Mesh(
      new CylinderGeometry(POT_RADIUS * 0.92, POT_RADIUS * 0.9, 1, 32),
      material,
    );
    water.position.y = 0.06;
    water.scale.y = 0.001;
    const ring = new Mesh(
      new TorusGeometry(POT_RADIUS + 0.03, 0.035, 8, 48),
      this.kit.paint('#e2467c', { emissive: '#e2467c' }),
    );
    ring.rotation.x = Math.PI / 2;
    const tag = new Mesh(new PlaneGeometry(1, 0.5), this.kit.label('…'));
    tag.scale.setScalar(0.95);
    const pot = new Group();
    pot.position.x = POT_X;
    const strip = new Mesh(
      new PlaneGeometry(STRIP, POT_HEIGHT),
      new MeshBasicMaterial({ map: this.stripTexture }),
    );
    strip.position.set(0.2, POT_HEIGHT / 2 + 0.06, POT_RADIUS + 0.01);
    const waterMark = new Mesh(
      new ConeGeometry(0.1, 0.3, 4),
      this.kit.paint('#d8343b', { emissive: '#d8343b' }),
    );
    waterMark.rotation.z = -Math.PI / 2;
    waterMark.position.set(0.2 - STRIP / 2 - 0.15, 0, POT_RADIUS + 0.02);
    const pink = this.kit.paint('#e2467c', { emissive: '#e2467c' });
    for (const [from, to] of [
      [-POT_RADIUS, 0.2 - STRIP / 2 + 0.3],
      [0.2 + STRIP / 2 - 0.06, POT_RADIUS],
    ]) {
      const bar = new Mesh(new BoxGeometry(to - from, 0.05, 0.03), pink);
      bar.position.set((from + to) / 2, 0, POT_RADIUS + 0.03);
      this.jugLine.add(bar);
    }
    pot.add(water, glass, floor, lip, ring, tag, strip, waterMark, this.jugLine);
    this.potRig.add(pot, this.jugs);
    this.potRig.visible = false;
    this.scene.add(this.potRig);
    return { water, material, ring, tag, strip, waterMark };
  }

  private buildCauldron() {
    const iron = this.kit.paint('#3b3b46', { metal: 0.4, rough: 0.6 });
    const pot = new Mesh(
      new LatheGeometry(
        [
          [0.01, 0],
          [0.6, 0.05],
          [0.95, 0.45],
          [1.0, 0.85],
          [0.9, 1.15],
          [0.98, RIM],
          [0.86, RIM],
          [0.84, 0.9],
          [0.01, 0.88],
        ].map(([x, y]) => new Vector2(x, y)),
        32,
      ),
      iron,
    );
    pot.position.y = 0.25;
    pot.castShadow = true;
    const legs = new CylinderGeometry(0.08, 0.06, 0.35, 8);
    const group = new Group();
    for (let k = 0; k < 3; k++) {
      const leg = new Mesh(legs, iron);
      const a = (k / 3) * Math.PI * 2;
      leg.position.set(Math.cos(a) * 0.6, 0.17, Math.sin(a) * 0.6);
      group.add(leg);
    }
    // Two handles, so it reads as a cooking pot.
    for (const side of [-1, 1]) {
      const handle = new Mesh(new TorusGeometry(0.18, 0.05, 6, 14), iron);
      handle.position.set(side * 1.02, 1.25, 0);
      handle.rotation.y = Math.PI / 2;
      group.add(handle);
    }
    const fire = new Mesh(
      new ConeGeometry(0.45, 0.5, 8),
      this.kit.paint('#ff9a1f', { emissive: '#ff6a00' }),
    );
    fire.position.y = 0.2;
    const logs = new CylinderGeometry(0.07, 0.07, 0.9, 8);
    for (const turn of [0.6, -0.6]) {
      const log = new Mesh(logs, this.kit.paint('#6b4226'));
      log.rotation.set(Math.PI / 2, turn, 0);
      log.position.y = 0.06;
      group.add(log);
    }
    const material = new MeshStandardMaterial({ color: BROTH, roughness: 0.35 });
    const foam = new MeshStandardMaterial({ color: FROTH, roughness: 0.9 });
    const soup = new Mesh(new CircleGeometry(0.86, 32), material);
    soup.rotation.x = -Math.PI / 2;
    soup.position.y = 0.9;
    const bubble = new SphereGeometry(0.08, 10, 8);
    for (let k = 0; k < 8; k++) {
      const b = new Mesh(bubble, material);
      this.bubbles.push(b);
      this.bubblePhase.push(k / 8);
      group.add(b);
    }
    // The froth: a dome that swells out of the pot with the time that is gone, puffs all over it,
    // and tongues that run down the outside once it boils over.
    const puff = new SphereGeometry(1, 14, 10);
    const dome = new Mesh(new SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), foam);
    this.froth.add(dome);
    for (let k = 0; k < PUFFS; k++) this.froth.add(new Mesh(puff, foam));
    for (const mesh of this.froth.children) mesh.castShadow = true;
    this.froth.visible = false;
    group.add(this.froth);
    for (let k = 0; k < TONGUES; k++) {
      const tongue = new Mesh(puff, foam);
      tongue.visible = false;
      this.tongues.push(tongue);
      group.add(tongue);
    }
    const glow = new PointLight('#ffd23f', 0, 6);
    glow.position.y = 2;
    group.add(pot, fire, soup, glow);
    group.position.copy(CAULDRONS.balance);
    group.scale.setScalar(CAULDRON_SCALE);
    this.cauldron = group;
    this.scene.add(group);
    return { soup, material, foam, glow, fire };
  }

  private buildTable() {
    const wood = this.kit.paint('#a0703c', { rough: 0.85 });
    const table = new Group();
    const top = new Mesh(new BoxGeometry(5, 0.16, 2.1), wood);
    top.position.y = 1.15;
    top.castShadow = true;
    top.receiveShadow = true;
    table.add(top);
    const leg = new BoxGeometry(0.14, 1.1, 0.14);
    for (const [x, z] of [
      [-2.3, -0.85],
      [2.3, -0.85],
      [-2.3, 0.85],
      [2.3, 0.85],
    ]) {
      const part = new Mesh(leg, wood);
      part.position.set(x, 0.55, z);
      table.add(part);
    }
    const china = this.kit.paint('#f7f3ea', { rough: 0.3 });
    // At the back: a plate per level, with its dish once that level is finished.
    const plate = new CylinderGeometry(0.215, 0.18, 0.05, 20);
    const dome = new SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let index = 0; index < DISHES.length; index++) {
      const x = -2.1 + (index % 10) * 0.465;
      const z = index < 10 ? -0.7 : -0.2;
      const dish = new Mesh(plate, china);
      dish.position.set(x, 1.26, z);
      const food = new Group();
      const heap = new Mesh(dome, this.kit.paint(DISHES[index].color, { rough: 0.6 }));
      const cream = new Mesh(dome, this.kit.paint(DISHES[index].top, { rough: 0.6 }));
      cream.scale.set(0.55, 0.5, 0.55);
      cream.position.y = 0.15;
      food.add(heap, cream);
      food.position.set(x, 1.28, z);
      food.visible = false;
      this.dishes.push(food);
      table.add(dish, food);
    }
    // In front: this round's six bowls and the feast platter, filled as each line is cooked.
    const bowl = new LatheGeometry(
      [
        [0.01, 0],
        [0.16, 0.01],
        [0.27, 0.12],
        [0.3, 0.24],
        [0.27, 0.24],
        [0.24, 0.13],
        [0.01, 0.05],
      ].map(([x, y]) => new Vector2(x, y)),
      20,
    );
    const filling = new SphereGeometry(0.25, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let index = 0; index < 7; index++) {
      const feast = index === 6;
      const group = new Group();
      const cup = new Mesh(bowl, feast ? this.kit.paint('#f1c94a', { metal: 0.4 }) : china);
      cup.castShadow = true;
      const food = new Mesh(filling, this.kit.paint(BROTH, { rough: 0.5 }));
      food.position.y = 0.1;
      food.scale.set(1, 0.55, 1);
      food.visible = false;
      group.add(cup, food);
      group.position.set(-2.05 + index * 0.68, 1.23, 0.62);
      group.scale.setScalar(feast ? 1.35 : 1);
      this.bowls.push(group);
      this.bowlFood.push(food);
      this.bowlBorn.push(-10);
      table.add(group);
    }
    table.position.set(-4.9, 0, -3.0);
    table.rotation.y = 0.22;
    this.scene.add(table);
  }

  // ---- State -------------------------------------------------------------------------------

  setState(frame: ScalesFrame) {
    const first = !this.frame;
    const newLine = !first && this.frame!.line !== frame.line;
    this.frame = frame;
    if (frame.mode !== this.mode) {
      this.mode = frame.mode;
      this.layoutCamera();
    }
    this.balance.visible = frame.mode === 'balance';
    const jug = frame.mode === 'jug';
    this.counter.visible = frame.mode === 'dial' || jug;
    this.kitchenScale.visible = frame.mode === 'dial';
    this.potRig.visible = frame.mode === 'pour' || jug;
    this.potRig.scale.setScalar(jug ? JUG_SIZE : 1);
    this.potRig.position.set(jug ? -POT_X * JUG_SIZE : 0, jug ? COUNTER_TOP : 0, 0);
    this.fillPan(0, frame.left, newLine || first);
    this.fillPan(1, frame.right, newLine || first);
    if (frame.dial) this.paintDial(frame);
    if (frame.pot) this.setupPot(frame);
    if (newLine) {
      // A fresh line starts from the beam's resting place for what is on it.
      this.speed = 0;
      this.waterLevel = 0;
      this.needleAngle = -135;
      this.needleSpeed = 0;
      this.addAt = -10;
    }
    frame.dishes.forEach((cooked, index) => {
      if (this.dishes[index]) this.dishes[index].visible = cooked;
    });
    this.fillBowls(frame, first);
    if (this.cooks.take(frame.cooks)) this.launch(frame);
    if (this.slips.take(frame.slips)) this.slipAt = this.elapsed;
    if (this.adds.take(frame.adds)) this.placed();
    if (this.pours.take(frame.pours)) this.pourStart = this.elapsed;
    if (frame.bubbling && !this.wasBubbling) this.overAt = this.elapsed;
    this.wasBubbling = frame.bubbling;
    if (first || this.calm) this.draw();
  }

  /** A weight went on: Bramble's nearer hand carries it to the child's pan. */
  private placed() {
    this.placeSide = this.grownSide;
    this.addAt = this.elapsed;
    this.kickAt = this.elapsed + LAND;
    // Weight landing on a pan pushes that side down a little before the beam is let go.
    this.kick = this.placeSide === 0 ? 0.3 : -0.3;
  }

  /** Puts the things on one pan, dropping in only the ones the child just added. */
  private fillPan(index: number, things: readonly PanThing[], fresh: boolean) {
    const key = things.map((t) => `${t.kind}:${t.item}:${t.label}:${t.size.toFixed(2)}`).join('|');
    if (key === this.panKeys[index]) return;
    const before = fresh ? 0 : this.loads[index].children.length;
    this.panKeys[index] = key;
    if (things.length > this.loads[index].children.length) this.grownSide = index;
    const load = this.loads[index];
    load.clear();
    const placed = stackPan(things);
    things.forEach((thing, at) => {
      const spot = placed[at];
      const object = makeThing(this.kit, thing);
      const w = spot.w * PAN_UNIT;
      const h = spot.h * PAN_UNIT;
      object.scale.set(w, h, Math.min(w, 0.9));
      object.position.set(spot.x * PAN_UNIT, spot.y * PAN_UNIT, (at % 2) * 0.12 - 0.06);
      object.userData['rest'] = object.position.y;
      object.userData['born'] = thing.added && at >= before && !fresh ? this.elapsed : -10;
      load.add(object);
    });
  }

  /** This round's bowls: a bowl fills, with a pop, once its food has landed in the pot. */
  private fillBowls(frame: ScalesFrame, first: boolean) {
    const key = frame.bowls.join(',');
    if (key === this.bowlKey) return;
    const before = first ? frame.bowls.length : this.bowlKey ? this.bowlKey.split(',').length : 0;
    this.bowlKey = key;
    this.bowlFood.forEach((food, index) => {
      const item = frame.bowls[index];
      food.visible = !!item;
      if (!item) return;
      food.material = this.kit.paint(soupOf(item), { rough: 0.5 });
      this.bowlBorn[index] = index >= before ? this.elapsed + FLIGHT : -10;
    });
  }

  private paintDial(frame: ScalesFrame) {
    const view = frame.dial!;
    const key = `${view.dial.max}/${view.dial.step}/${view.dial.label}/${view.labels.join(',')}/${view.unit}/${view.item}`;
    if (key === this.dialKey) return;
    this.dialKey = key;
    this.platformLoad.clear();
    const item = makeItem(this.kit, view.item);
    item.scale.setScalar(1.5);
    this.platformLoad.add(item);
    const paint = () => {
      const canvas = this.dialCanvas;
      canvas.width = canvas.height = 512;
      const c = canvas.getContext('2d');
      if (!c) return;
      const mid = 256;
      c.fillStyle = '#fff7e6';
      c.fillRect(0, 0, 512, 512);
      c.lineCap = 'round';
      c.strokeStyle = '#3a2418';
      c.fillStyle = '#3a2418';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      let label = 0;
      for (const mark of dialMarks(view.dial)) {
        const rad = (mark.angle * Math.PI) / 180;
        const outer = 240;
        const inner = mark.labelled ? 190 : mark.half ? 204 : 214;
        c.lineWidth = mark.labelled ? 11 : 7;
        c.beginPath();
        c.moveTo(mid + Math.sin(rad) * inner, mid - Math.cos(rad) * inner);
        c.lineTo(mid + Math.sin(rad) * outer, mid - Math.cos(rad) * outer);
        c.stroke();
        if (mark.labelled) {
          const text = view.labels[label++] ?? '';
          c.font = `700 ${text.length > 3 ? 46 : 56}px Fredoka, system-ui, sans-serif`;
          c.fillText(text, mid + Math.sin(rad) * 142, mid - Math.cos(rad) * 142);
        }
      }
      c.fillStyle = '#8c1f49';
      c.font = '700 60px Fredoka, system-ui, sans-serif';
      c.fillText(view.unit, mid, mid + 110);
      this.dialTexture.needsUpdate = true;
    };
    paint();
    void document.fonts?.ready.then(() => {
      if (this.dialKey === key) {
        paint();
        this.draw();
      }
    });
  }

  private setupPot(frame: ScalesFrame) {
    const pot = frame.pot!;
    const marks = pot.marks;
    const key = `${frame.line}:${pot.capacity}:${pot.target}:${pot.line}:${pot.jugs.map((j) => j.label).join(',')}:${marks?.dial.step}/${marks?.dial.label}`;
    if (key === this.jugKey) return;
    this.jugKey = key;
    const height = ((pot.target ?? 0) / pot.capacity) * (POT_HEIGHT - 0.1) + 0.06;
    this.targetRing.position.y = height;
    this.targetRing.visible = !marks;
    this.jugLine.position.y = height;
    this.jugLine.visible = !!marks && pot.target !== null;
    this.lineTag.visible = !marks;
    this.strip.visible = this.waterMark.visible = !!marks;
    if (marks) this.paintStrip(marks);
    this.lineTag.position.set(0, height + 0.32, POT_RADIUS + 0.05);
    this.lineTag.material = this.kit.label(pot.line, '#fff7e6', '#8c1f49', '#e2467c');
    this.waterMaterial.color.set(
      pot.item === 'milk' ? '#fbfaf5' : pot.item === 'juice' ? '#c2357a' : '#5fb2e6',
    );
    this.jugs.clear();
    const biggest = Math.max(...pot.jugs.map((jug) => jug.amount));
    pot.jugs.forEach((jug, index) => {
      const scale = 0.62 + 0.55 * Math.sqrt(jug.amount / biggest);
      const group = makeJug(this.kit);
      group.scale.setScalar(scale);
      group.position.set(-2.75 + index * 0.85, 0, 0.6 - index * 0.1);
      group.userData['amount'] = jug.amount;
      group.userData['home'] = group.position.clone();
      const tag = new Mesh(
        new PlaneGeometry(1, 0.5),
        this.kit.label(jug.label, '#dff1fb', '#1f4a66', '#4d7f9e'),
      );
      tag.position.set(0, 1.42, 0.1);
      tag.scale.setScalar(0.9 / scale);
      group.add(tag);
      this.jugs.add(group);
    });
  }

  /** The marks up the measuring jug, one canvas pixel row for each bit of water. */
  private paintStrip(marks: JugMarks) {
    const [width, height] = [420, 1016];
    const canvas = this.stripCanvas;
    canvas.width = width;
    canvas.height = height;
    const paint = () => {
      const c = canvas.getContext('2d');
      if (!c) return;
      c.fillStyle = '#fff7e6';
      c.fillRect(0, 0, width, height);
      c.fillStyle = c.strokeStyle = '#3a2418';
      c.lineCap = 'butt';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      let label = 0;
      const { max } = marks.dial;
      for (const mark of dialMarks(marks.dial)) {
        // The water rises over all but the top 0.1 of the jug.
        const y = height * (1 - (mark.value / max) * (1 - 0.1 / POT_HEIGHT));
        c.lineWidth = mark.labelled ? 11 : 7;
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(mark.labelled ? 130 : mark.half ? 100 : 72, y);
        c.stroke();
        if (!mark.labelled) continue;
        const text = marks.labels[label++] ?? '';
        c.font = '700 84px Fredoka, system-ui, sans-serif';
        // The numbers at the ends stay on the strip.
        c.fillText(text, 146, Math.max(40, Math.min(height - 40, y)));
        if (mark.value === max) {
          c.font = '700 58px Fredoka, system-ui, sans-serif';
          c.fillStyle = '#8c1f49';
          c.fillText(marks.unit, 146, Math.max(40, y) + 74);
          c.fillStyle = '#3a2418';
        }
      }
      this.stripTexture.needsUpdate = true;
    };
    // A canvas of another size needs its texture sent afresh.
    this.stripTexture.dispose();
    paint();
    const key = this.jugKey;
    void document.fonts?.ready.then(() => {
      if (this.jugKey === key) {
        paint();
        this.draw();
      }
    });
  }

  /** The cooked food flies from the scale into the cauldron with a splash. */
  private launch(frame: ScalesFrame) {
    this.cookAt = this.elapsed;
    const from = new Vector3();
    if (frame.mode === 'balance') this.loads[0].getWorldPosition(from);
    else if (frame.mode === 'dial') this.platformLoad.getWorldPosition(from);
    else this.water.getWorldPosition(from).setY(this.potRig.position.y + POT_HEIGHT);
    const blob = new Mesh(
      this.kit.geometry('blob', () => new SphereGeometry(0.28, 14, 10)),
      this.kit.paint(soupOf(frame.dish)),
    );
    blob.position.copy(from);
    blob.userData['item'] = frame.dish;
    this.scene.add(blob);
    this.fliers.push({ mesh: blob, from, start: this.elapsed });
  }

  // ---- Camera ------------------------------------------------------------------------------

  protected override layout(aspect: number) {
    super.layout(aspect);
    this.views.clear();
    this.layoutCamera();
    this.snapCamera = true;
  }

  private layoutCamera() {
    const view = this.views.get(this.mode) ?? this.best(this.mode);
    this.views.set(this.mode, view);
    this.camTarget.copy(view.target);
    this.camPosition.copy(view.position);
  }

  private get tall() {
    return this.width / this.height < 1.25;
  }

  /** A tall, small board (a phone held upright) frames what must be read first. */
  private closeView(mode: ScalesFrame['mode']) {
    return this.tall && this.height < 560 && !!VIEWS[mode].close;
  }

  /** The balance has the cauldron beside it or in front of it: whichever lets the camera come closer. */
  private best(mode: ScalesFrame['mode']) {
    const usual = this.fit(mode);
    if (mode !== 'balance') return usual;
    const other = this.fit(mode, !this.tall);
    const closer = other.distance < usual.distance;
    this.cauldronInFront = this.tall !== closer;
    return closer ? other : usual;
  }

  /** Pulls the camera back until the view's points fit, then centres them on screen. */
  private fit(mode: ScalesFrame['mode'], tall = this.tall) {
    const aspect = this.width / this.height;
    const view = VIEWS[mode];
    const points = this.closeView(mode)
      ? view.close!
      : tall
        ? view.tall
        : (this.height < 320 && view.low) || view.wide;
    const pitch = tall ? view.tallPitch : view.pitch;
    const target = new Vector3();
    for (const point of points) target.add(point);
    target.multiplyScalar(1 / points.length);
    target.z = 0;
    const camera = this.camera.clone();
    let distance = 6;
    const bounds = () => {
      camera.position.set(
        target.x,
        target.y + Math.sin(pitch) * distance,
        Math.cos(pitch) * distance,
      );
      camera.lookAt(target);
      camera.updateMatrixWorld();
      const box = { left: 1, right: -1, top: -1, bottom: 1 };
      for (const point of points) {
        const { x, y } = this.probe.copy(point).project(camera);
        box.left = Math.min(box.left, x);
        box.right = Math.max(box.right, x);
        box.top = Math.max(box.top, y);
        box.bottom = Math.min(box.bottom, y);
      }
      return box;
    };
    for (let pass = 0; pass < 3; pass++) {
      distance = 4;
      let box = bounds();
      while ((box.right - box.left > 1.9 || box.top - box.bottom > 1.86) && distance < 60) {
        distance *= 1.03;
        box = bounds();
      }
      // Move the aim so the framed points sit in the middle.
      const half = distance * Math.tan((camera.fov * Math.PI) / 360);
      target.y += ((box.top + box.bottom) / 2) * half;
      target.x += ((box.left + box.right) / 2) * half * aspect;
    }
    bounds();
    return { position: camera.position.clone(), target, distance };
  }

  // ---- Frame loop --------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame) return;
    const calm = this.calm;

    // The camera glides to the scale, the dial or the pot.
    const rate = this.snapCamera || calm ? 1e6 : 3;
    this.snapCamera = false;
    this.camera.position.set(
      approach(this.camera.position.x, this.camPosition.x, rate, dt),
      approach(this.camera.position.y, this.camPosition.y, rate, dt),
      approach(this.camera.position.z, this.camPosition.z, rate, dt),
    );
    this.look.set(
      approach(this.look.x, this.camTarget.x, rate, dt),
      approach(this.look.y, this.camTarget.y, rate, dt),
      0,
    );
    this.camera.lookAt(this.look);

    // The beam: a damped spring past level and back, like real brass. A weight landing on a
    // held beam nudges it.
    if (t >= this.kickAt && this.kickAt > 0) {
      if (!calm) this.speed += this.kick;
      this.kickAt = -10;
    }
    // Under calm motion it still tips, because the tip is the answer, but settles without
    // swinging past.
    ({ angle: this.angle, speed: this.speed } = calm
      ? swing(this.angle, this.speed, frame.tilt, dt, 20, 9)
      : swing(this.angle, this.speed, frame.tilt, dt));
    this.beam.rotation.z = this.angle;
    for (const pan of this.pans) pan.rotation.z = -this.angle;
    for (const load of this.loads)
      for (const thing of load.children) {
        const born = thing.userData['born'] as number;
        const rest = thing.userData['rest'] as number;
        const age = t - born - LAND;
        // A new weight rides in Bramble's hand, then drops onto the pan with a bounce.
        thing.visible = calm || age > -0.04;
        thing.position.y = calm || age > 0.4 ? rest : rest + (1 - easeOutBack(age / 0.4)) * 0.6;
      }

    // The needle swings to its mark with a little overshoot.
    if (frame.dial) {
      const goal = dialAngle(frame.dial.dial, frame.dial.value);
      if (calm) this.needleAngle = goal;
      else
        ({ angle: this.needleAngle, speed: this.needleSpeed } = swing(
          this.needleAngle,
          this.needleSpeed,
          goal,
          dt,
          22,
          4,
        ));
      this.needle.rotation.z = (-this.needleAngle * Math.PI) / 180;
    }

    // The pot fills, and the jug that poured tips over it.
    if (frame.pot) {
      const goal = Math.min(1, frame.pot.filled / frame.pot.capacity);
      this.waterLevel = calm ? goal : approach(this.waterLevel, goal, 4, dt);
      const h = Math.max(0.001, this.waterLevel * (POT_HEIGHT - 0.1));
      this.water.scale.y = h;
      this.water.position.y = 0.06 + h / 2;
      this.waterMark.position.y = 0.06 + h;
      const age = t - this.pourStart;
      for (const jug of this.jugs.children) {
        const home = jug.userData['home'] as Vector3;
        const pouring = jug.userData['amount'] === frame.pot.lastJug && age < 1 && !calm;
        const lift = pouring ? Math.sin(Math.min(1, age) * Math.PI) : 0;
        jug.position.set(
          home.x + (POT_X - 0.9 - home.x) * lift,
          home.y + lift * (POT_HEIGHT - 0.4),
          home.z * (1 - lift),
        );
        jug.rotation.z = -lift * 1.6;
      }
    }

    // The cauldron moves aside for the counter and the pot.
    const spot =
      (frame.mode === 'dial' || frame.mode === 'jug') && this.closeView(frame.mode)
        ? CLOSE_DIAL_CAULDRON
        : frame.mode === 'balance' && this.cauldronInFront
          ? TALL_CAULDRON
          : CAULDRONS[frame.mode];
    this.cauldron.position.set(
      approach(this.cauldron.position.x, spot.x, rate, dt),
      0,
      approach(this.cauldron.position.z, spot.z, rate, dt),
    );

    this.updateBramble(frame, dt, t, calm);
    this.updateCauldron(frame, dt, t, calm);
    this.updateTable(t, calm);

    // Food flying into the pot, and the splash.
    for (let index = this.fliers.length - 1; index >= 0; index--) {
      const flier = this.fliers[index];
      const k = clamp01((t - flier.start) / (calm ? 0.01 : FLIGHT));
      const to = this.probe.copy(this.cauldron.position).setY(RIM * CAULDRON_SCALE);
      flier.mesh.position.lerpVectors(flier.from, to, k);
      flier.mesh.position.y += Math.sin(k * Math.PI) * 2.2;
      if (k >= 1) {
        this.scene.remove(flier.mesh);
        this.fliers.splice(index, 1);
        this.landed(flier.mesh.userData['item'] as ItemId, calm);
      }
    }
    this.steam.update(dt);
    this.drops.update(dt);
    this.land.update(t, calm);
  }

  /** What Bramble does: carries weights, steadies the beam, watches, worries, grins, sniffs. */
  private updateBramble(frame: ScalesFrame, dt: number, t: number, calm: boolean) {
    const place = this.placeSide;
    const steady = 1 - place;
    this.hands[0].copy(this.rest[0]);
    this.hands[1].copy(this.rest[1]);
    this.grips[0] = this.grips[1] = 0;
    const addAge = t - this.addAt;
    if (frame.mode === 'balance') {
      if (frame.held) {
        this.hands[steady].copy(this.crown);
        this.grips[steady] = 1;
      }
      if (addAge < PLACE_SECONDS && !calm) {
        // Out to the pan, set the weight down, and back.
        this.pans[place].getWorldPosition(this.temp);
        this.temp.y += -HANG + 0.95;
        this.temp.z -= 0.35;
        const reach = Math.sin((addAge / PLACE_SECONDS) * Math.PI);
        this.hands[place].lerp(this.temp, reach);
        this.grips[place] = addAge < LAND ? 0.7 : 0.1;
      }
    }
    // The soup bubbles over: his hand nearest the cauldron flaps at the steam.
    const overAge = t - this.overAt;
    const flapping = frame.bubbling && !calm && overAge < FLAP_SECONDS && addAge >= PLACE_SECONDS;
    if (flapping) {
      const near = this.cauldron.position.x > GIANT.x ? 1 : 0;
      const side = near ? 1 : -1;
      this.temp.set(
        this.cauldron.position.x - side * 0.9 + Math.sin(overAge * 11) * 0.3,
        3.4 + Math.sin(overAge * 22) * 0.2,
        Math.min(this.cauldron.position.z, -0.1),
      );
      const reach = Math.min(1, overAge / 0.35, (FLAP_SECONDS - overAge) / 0.45);
      this.hands[near].lerp(this.temp, reach);
      this.grips[near] = 0;
    }
    // A slip makes him jump a little; a level beam or a cooked line earns a grin; a bubble-over
    // gets a sheepish "oops".
    const swinging = frame.mode === 'balance' && !frame.held && Math.abs(this.speed) > 0.35;
    const face: Face =
      frame.mood === 'happy'
        ? 'happy'
        : frame.mood === 'oops' || flapping
          ? 'oops'
          : swinging || frame.bubbling
            ? 'worried'
            : 'wait';
    // He watches the pan he is filling, the food going into the pot, or the scale.
    const sniff = !calm && t - this.landedAt < 1.3;
    if (addAge < PLACE_SECONDS + 0.4) this.pans[place].getWorldPosition(this.gaze);
    else if (t - this.cookAt < FLIGHT + 1.4 || sniff || flapping)
      this.gaze.copy(this.cauldron.position);
    else if (frame.mode === 'dial' || frame.mode === 'jug')
      this.gaze.set(0, COUNTER_TOP + DIAL_Y * SCALE_SIZE, 1);
    else if (frame.mode === 'pour') this.gaze.set(POT_X, POT_HEIGHT, 1);
    else this.gaze.set(BALANCE_X, PIVOT_Y - 0.6, 1);
    const jump = !calm && t - this.slipAt < 0.5 ? Math.sin(((t - this.slipAt) / 0.5) * Math.PI) : 0;
    this.bramble.body.position.y = GIANT.y + jump * 0.25;
    this.bramble.update(
      dt,
      t,
      { hands: this.hands, grips: this.grips, face, look: this.gaze, sniff },
      calm,
    );
  }

  /** The soup: it fills a share per line, takes on each ingredient's colour, steams and bubbles
   * faster as the soup timer runs down, glows gold on a streak and bubbles over at the end. */
  private updateCauldron(frame: ScalesFrame, dt: number, t: number, calm: boolean) {
    const heat = frame.bubbling ? 1 : frame.timer === null ? 0.3 : 0.3 + 0.7 * (1 - frame.timer);
    this.heat = calm ? heat : approach(this.heat, heat, 2, dt);
    this.soupLevel = calm ? frame.soup : approach(this.soupLevel, frame.soup, 2, dt);
    this.soup.position.y = 1.16 + this.soupLevel * 0.2;
    // The broth turns toward the dish's colour line by line; each ingredient swirls in briefly.
    this.base.set(BROTH).lerp(this.mixed.set(frame.soupColor), Math.min(1, this.soupLevel * 1.15));
    this.swirl = calm ? 0 : approach(this.swirl, 0, 1.1, dt);
    this.soupMaterial.color.copy(this.base).lerp(this.swirlColor, this.swirl * 0.75);
    this.bubbles.forEach((bubble, index) => {
      this.bubblePhase[index] = (this.bubblePhase[index] + dt * (0.4 + 1.6 * this.heat)) % 1;
      const phase = this.bubblePhase[index];
      const a = index * 2.4;
      const r = 0.2 + (index % 3) * 0.2;
      bubble.position.set(
        Math.cos(a) * r,
        this.soup.position.y + (calm ? 0.02 : smooth(phase) * 0.12),
        Math.sin(a) * r,
      );
      bubble.scale.setScalar(calm ? 0.6 : (0.3 + phase * 0.9) * (0.6 + this.heat * 0.8));
    });
    this.updateFroth(frame, dt, t, calm);
    if (!calm && frame.bubbling && t - this.overAt < dt * 1.5) this.splash(30, 3.4);
    this.fire.scale.set(1, calm ? 1 : 0.85 + this.heat * 0.5 + Math.sin(t * 17) * 0.08, 1);
    this.glow.intensity = approach(this.glow.intensity, frame.golden ? 6 : 0, 3, dt);
    // Steam puffs: more and faster as the soup heats up. None under calm motion.
    if (calm) this.steam.stop();
    else if (t >= this.steamDue) {
      this.steamDue = t + 0.5 - 0.32 * this.heat;
      this.temp.copy(this.cauldron.position);
      this.temp.y = (RIM + 0.15) * CAULDRON_SCALE;
      this.temp.x += Math.sin(t * 3.1) * 0.25;
      this.steam.burst(this.temp, '#ffffff', 1 + Math.round(this.heat * 2), {
        speed: 0.5 + this.heat * 0.6,
        life: 1.5,
        spread: 0.2,
      });
    }
  }

  /**
   * The froth tells the time: it climbs out of the pot from the first second, stands high over the
   * rim just before the timer ends, runs down the outside at zero, and sinks back once the line is
   * done or the timer is off.
   */
  private updateFroth(frame: ScalesFrame, dt: number, t: number, calm: boolean) {
    const goal = frame.bubbling ? 1 : frame.timer === null ? 0 : 0.08 + 0.92 * (1 - frame.timer);
    this.risen = calm ? goal : approach(this.risen, goal, goal < this.risen ? 4 : 2.5, dt);
    const { risen, froth } = this;
    const over = frame.bubbling ? (calm ? 1 : clamp01((t - this.overAt) / 0.9)) : 0;
    froth.visible = risen > 0.02;
    this.frothMaterial.color.set(FROTH).lerp(this.soupMaterial.color, 0.18);
    if (froth.visible) {
      // It starts at the soup, fills the pot first and then stands over the rim.
      const inside = smooth(clamp01(risen / 0.18));
      const base = this.soup.position.y + (RIM_UP - 0.04 - this.soup.position.y) * inside;
      const breathing = calm ? 1 : 1 + Math.sin(t * (2 + risen * 5)) * 0.03 * (0.4 + risen);
      const high = (0.1 + (FROTH_HIGH - 0.1) * risen) * breathing * (1 - over * 0.25);
      const wide = 0.84 + 0.12 * smooth(clamp01((risen - 0.3) / 0.7)) + over * 0.08;
      froth.position.y = base;
      const [dome, ...puffs] = froth.children;
      dome.scale.set(wide, high, wide);
      puffs.forEach((puff, n) => {
        // Spread evenly over the dome, the ring at the rim first and the top last.
        const up = (n + 0.5) / PUFFS;
        const a = n * 2.39996;
        const out = Math.sqrt(1 - up * up);
        const pulse = calm ? 0 : Math.sin(t * (2.2 + risen * 4) + n * 1.9);
        const size = (0.13 + (n % 4) * 0.035) * (0.55 + 0.6 * risen) * (1 + pulse * 0.12);
        puff.position.set(
          Math.cos(a) * out * wide * 0.95,
          up * high,
          Math.sin(a) * out * wide * 0.95,
        );
        puff.scale.setScalar(size);
      });
    }
    this.tongues.forEach((tongue, n) => {
      tongue.visible = over > 0;
      if (!over) return;
      const a = (n / TONGUES) * Math.PI * 2 + 0.3;
      const run = easeOutBack(clamp01(over * 1.4 - (n % 3) * 0.13)) * (0.6 + (n % 3) * 0.24);
      tongue.position.set(Math.cos(a) * 1.02, RIM_UP - run * 0.42, Math.sin(a) * 1.02);
      tongue.scale.set(0.2, 0.12 + run * 0.42, 0.2);
    });
  }

  /** Bowls pop up full once their food is in the pot. */
  private updateTable(t: number, calm: boolean) {
    this.bowlFood.forEach((food, index) => {
      if (!food.visible) return;
      const age = t - this.bowlBorn[index];
      const grow = calm ? 1 : age < 0 ? 0 : easeOutBack(clamp01(age / 0.45));
      food.scale.set(grow, 0.55 * grow, grow);
    });
  }

  /** The food lands in the soup: a splash, a swirl of its colour, and Bramble sniffs. */
  private landed(item: ItemId, calm: boolean) {
    this.swirlColor.set(soupOf(item));
    this.swirl = 1;
    this.landedAt = this.elapsed;
    if (!calm) this.splash(16, 2.6);
  }

  private splash(count: number, speed: number) {
    this.temp.copy(this.cauldron.position);
    this.temp.y = RIM * CAULDRON_SCALE;
    this.drops.burst(this.temp, this.soupMaterial.color, count, { speed, life: 0.8, spread: 0.45 });
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
    this.land.dispose();
    this.dialTexture.dispose();
    this.stripTexture.dispose();
  }
}

/** The colour an ingredient turns the soup: its own colour, a little cooked. */
function soupOf(item: ItemId): string {
  return ITEM_LOOKS[item].color;
}
