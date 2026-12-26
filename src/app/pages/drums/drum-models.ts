import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  Quaternion,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TextLabel } from '../../shared/three/labels';
import { Spring, squashStretch } from '../../shared/three/motion';
import { bounceSquash, capWobble, nod, skinRipple, stickLift } from './drum-groove';

const UP = new Vector3(0, 1, 0);

// ---------------------------------------------------------------------------------------------
// Pom the hedgehog

/** Half-sizes of Pom's body: a little longer than wide, lower than wide. */
const BODY = { x: 0.46, y: 0.38, z: 0.6 };
const BODY_CENTRE = new Vector3(0, 0.44, -0.06);

/**
 * Where a direction from the body's centre meets its skin. The back half swells a little and
 * the front tapers, which gives a hedgehog's pear shape instead of an egg.
 */
function bodyPoint(direction: Vector3, target = new Vector3()) {
  const back = Math.max(0, -direction.z);
  const front = Math.max(0, direction.z);
  const widen = 1 + 0.16 * back - 0.12 * front;
  return target.set(
    direction.x * BODY.x * widen,
    direction.y * BODY.y * (1 + 0.1 * back),
    direction.z * BODY.z,
  );
}

export interface Pom {
  /** Stands on its feet at the origin, nose along +z. */
  readonly group: Group;
  /** Everything above the feet; scale it from the feet for squash and stretch. */
  readonly body: Group;
  readonly spines: InstancedMesh;
  /** The drumsticks for the finale, hidden until then. */
  readonly sticks: readonly Group[];
  /**
   * Makes a wave run through the spines from nose to tail; strength 0 lays them flat again.
   * `t` is the running clock in seconds.
   */
  ripple(strength: number, t: number): void;
}

/**
 * Pom: a round hedgehog with real hedgehog proportions. A pear-shaped body covered on the back
 * and sides with short spines that lie back toward the tail, a soft pale face and belly, a long
 * tapering snout with a shiny nose, small dark eyes, little round ears and four short legs.
 */
export function buildPom(): Pom {
  const group = new Group();
  const body = new Group();
  group.add(body);

  const skin = new MeshStandardMaterial({ color: '#7a5434', roughness: 0.9 });
  const fur = new MeshStandardMaterial({ color: '#e9d2ad', roughness: 0.95 });
  const dark = new MeshStandardMaterial({ color: '#4a3020', roughness: 0.8 });
  const gloss = new MeshStandardMaterial({ color: '#120c0a', roughness: 0.15, metalness: 0.1 });
  const shine = new MeshBasicMaterial({ color: '#ffffff' });

  // The body, bent from a sphere into the pear shape.
  const shape = new SphereGeometry(1, 36, 24);
  const position = shape.getAttribute('position');
  const direction = new Vector3();
  const point = new Vector3();
  for (let index = 0; index < position.count; index++) {
    direction.fromBufferAttribute(position, index).normalize();
    bodyPoint(direction, point);
    position.setXYZ(index, point.x, point.y, point.z);
  }
  shape.computeVertexNormals();
  const torso = new Mesh(shape, skin);
  torso.position.copy(BODY_CENTRE);
  body.add(torso);

  // The pale belly and face.
  const belly = new Mesh(new SphereGeometry(1, 24, 16), fur);
  belly.scale.set(0.36, 0.2, 0.46);
  belly.position.set(0, 0.28, 0.02);
  const face = new Mesh(new SphereGeometry(1, 24, 18), fur);
  face.scale.set(0.29, 0.27, 0.29);
  face.position.set(0, 0.42, 0.4);
  // The snout tapers to a point, slightly turned down, with a glossy nose on the end.
  const snout = new Mesh(new ConeGeometry(0.12, 0.34, 20), fur);
  snout.rotation.x = Math.PI / 2 + 0.12;
  snout.position.set(0, 0.37, 0.68);
  const nose = new Mesh(new SphereGeometry(0.052, 14, 10), gloss);
  nose.position.set(0, 0.35, 0.85);
  const mouth = new Mesh(new TorusGeometry(0.035, 0.007, 6, 12, Math.PI), dark);
  mouth.rotation.set(0, 0, Math.PI);
  mouth.position.set(0, 0.29, 0.71);
  body.add(belly, face, snout, nose, mouth);

  for (const side of [-1, 1]) {
    const eye = new Mesh(new SphereGeometry(0.054, 14, 10), gloss);
    eye.position.set(side * 0.15, 0.5, 0.6);
    const glint = new Mesh(new SphereGeometry(0.014, 8, 6), shine);
    glint.position.set(side * 0.012, 0.018, 0.036);
    eye.add(glint);
    const ear = new Mesh(new SphereGeometry(0.068, 14, 10), dark);
    ear.scale.set(1, 1, 0.55);
    ear.position.set(side * 0.22, 0.62, 0.38);
    ear.rotation.y = side * 0.5;
    body.add(eye, ear);
  }

  // Short legs with little feet, front and back.
  const legShape = new CylinderGeometry(0.055, 0.065, 0.16, 10);
  const footShape = new SphereGeometry(0.07, 12, 8);
  for (const side of [-1, 1])
    for (const end of [0.3, -0.32]) {
      const leg = new Mesh(legShape, dark);
      leg.position.set(side * 0.24, 0.1, end);
      const foot = new Mesh(footShape, dark);
      foot.scale.set(1, 0.5, 1.4);
      foot.position.set(side * 0.24, 0.035, end + 0.04);
      group.add(leg, foot);
    }

  // Spines: points spread evenly over the skin, kept on the back and sides only, each leaning
  // back toward the tail the way a calm hedgehog's do.
  const spineShape = new ConeGeometry(0.03, 0.22, 5);
  spineShape.translate(0, 0.11, 0);
  const bases: Vector3[] = [];
  const pointing: Quaternion[] = [];
  const order: number[] = [];
  const total = 560;
  for (let index = 0; index < total; index++) {
    const y = 1 - (2 * (index + 0.5)) / total;
    const ring = Math.sqrt(1 - y * y);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const d = new Vector3(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    const belly = d.y < -0.05 && Math.abs(d.x) < 0.75;
    if (d.y < -0.32 || d.z > 0.38 || belly) continue;
    const base = bodyPoint(d).multiplyScalar(0.94).add(BODY_CENTRE);
    const lean = new Vector3(d.x, d.y, d.z).add(new Vector3(0, 0.15, -0.75)).normalize();
    bases.push(base);
    pointing.push(new Quaternion().setFromUnitVectors(UP, lean));
    order.push(d.z);
  }
  const spines = new InstancedMesh(
    spineShape,
    new MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }),
    bases.length,
  );
  const shades = ['#5b3b23', '#7a5534', '#a07a52', '#d8c09a', '#6a4529'].map((c) => new Color(c));
  const matrix = new Matrix4();
  const stretch = new Vector3(1, 1, 1);
  const place = (strength: number, t: number) => {
    bases.forEach((base, index) => {
      const wave = strength ? Math.max(0, Math.sin(t * 22 - order[index] * 6)) : 0;
      stretch.set(1 - wave * strength * 0.2, 1 + wave * strength * 0.45, 1);
      spines.setMatrixAt(index, matrix.compose(base, pointing[index], stretch));
    });
    spines.instanceMatrix.needsUpdate = true;
  };
  bases.forEach((_, index) => spines.setColorAt(index, shades[(index * 7) % shades.length]));
  place(0, 0);
  body.add(spines);

  // Two drumsticks held in the front paws for the finale.
  const stickShape = new CylinderGeometry(0.016, 0.02, 0.46, 8);
  stickShape.translate(0, 0.23, 0);
  const tipShape = new SphereGeometry(0.04, 10, 8);
  const wood = new MeshStandardMaterial({ color: '#e0b46a', roughness: 0.6 });
  const sticks: Group[] = [];
  for (const side of [-1, 1]) {
    const stick = new Group();
    const shaft = new Mesh(stickShape, wood);
    const tip = new Mesh(tipShape, wood);
    tip.position.y = 0.46;
    stick.add(shaft, tip);
    stick.position.set(side * 0.2, 0.16, 0.42);
    stick.rotation.set(0.9, 0, -side * 0.25);
    stick.visible = false;
    sticks.push(stick);
    group.add(stick);
  }

  mergeStatic(body, [spines]);
  mergeStatic(group, [body, ...sticks]);

  let rippling = false;
  return {
    group,
    body,
    spines,
    sticks,
    ripple(strength: number, t: number) {
      if (!strength && !rippling) return;
      rippling = strength > 0;
      place(strength, t);
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Drum-mushrooms

/** How far above the top of the stem the drum skin sits. */
export const SKIN_Y = 0.46;
export const SKIN_RADIUS = 0.8;
export const CAP_RADIUS = 1.2;

export interface MushroomView {
  /** Stands at the stem's foot. */
  readonly group: Group;
  readonly stem: Mesh;
  /** The cap and its drum skin, pivoting at the top of the stem: squish and pulse it. */
  readonly head: Group;
  readonly cap: MeshStandardMaterial;
  readonly label: TextLabel;
  /** Height of the drum skin above the ground: where Pom's feet go. */
  readonly top: number;
  /** The little star that marks a fresh start, when there is one. */
  readonly lantern: Mesh | null;
  /** The drum skin carrying the number; its shape is swapped for a rippling one after a hit. */
  readonly skin: Mesh<BufferGeometry, MeshBasicMaterial>;
}

/** A wooden board with a big arrow that turns round and comes back. */
function signTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = '#7b4fc4';
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#fff3d6';
    c.lineWidth = 8;
    c.strokeRect(6, 6, 116, 116);
    c.lineWidth = 14;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(30, 48);
    c.lineTo(76, 48);
    c.arc(76, 69, 21, -Math.PI / 2, Math.PI / 2);
    c.lineTo(54, 90);
    c.moveTo(50, 28);
    c.lineTo(30, 48);
    c.lineTo(50, 68);
    c.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/**
 * Makes drum-mushrooms that share their shapes: a pale curved stem, a glowing cap with spots,
 * and a drum skin with a hoop on top carrying the mushroom's number. Each mushroom owns only
 * its cap material, its skin material and its number label; `release` frees those.
 */
export class MushroomKit {
  private readonly stem = new LatheGeometry(
    [
      [0.44, 0],
      [0.36, 0.2],
      [0.3, 0.5],
      [0.31, 0.8],
      [0.4, 1],
    ].map(([x, y]) => new Vector2(x, y)),
    24,
  );
  private readonly capShape = new LatheGeometry(
    [
      [0.32, 0],
      [CAP_RADIUS - 0.05, 0.02],
      [CAP_RADIUS, 0.13],
      [CAP_RADIUS - 0.08, 0.3],
      [0.95, 0.42],
      [SKIN_RADIUS + 0.02, SKIN_Y - 0.01],
      [0, SKIN_Y - 0.01],
    ].map(([x, y]) => new Vector2(x, y)),
    40,
  );
  private readonly gillShape = new CircleGeometry(CAP_RADIUS - 0.04, 40);
  private readonly skinShape = new CircleGeometry(SKIN_RADIUS, 40);
  private readonly hoopShape = new TorusGeometry(SKIN_RADIUS, 0.045, 8, 40);
  /** The six spots round the cap's rim, baked into one shape so they draw in one call. */
  private readonly spotShape = (() => {
    const spots: BufferGeometry[] = [];
    for (let index = 0; index < 6; index++) {
      const angle = (index / 6) * Math.PI * 2 + 0.4;
      const spot = new Mesh(new SphereGeometry(0.12, 10, 8));
      spot.scale.set(1, 0.55, 0.35);
      spot.position.set(Math.cos(angle) * 1.12, 0.2, Math.sin(angle) * 1.12);
      spot.lookAt(Math.cos(angle) * 3, 0.2, Math.sin(angle) * 3);
      spot.updateMatrix();
      spots.push(spot.geometry.applyMatrix4(spot.matrix));
    }
    const merged = mergeGeometries(spots)!;
    for (const spot of spots) spot.dispose();
    return merged;
  })();
  private readonly lanternShape = new OctahedronGeometry(0.15);
  private readonly signShape = new BoxGeometry(1.05, 0.95, 0.1);
  /** The sign's six sides, made when the first one is needed: the front has the arrow. */
  private signSides?: Material[];
  private readonly stemMaterial = new MeshStandardMaterial({ color: '#efe3cf', roughness: 0.85 });
  private readonly gillMaterial = new MeshStandardMaterial({
    color: '#cdb9a6',
    roughness: 0.9,
    side: DoubleSide,
  });
  private readonly hoopMaterial = new MeshStandardMaterial({
    color: '#c99a4b',
    metalness: 0.4,
    roughness: 0.4,
  });
  private readonly spotMaterial = new MeshStandardMaterial({
    color: '#fff8ec',
    emissive: '#fff1d6',
    emissiveIntensity: 0.25,
  });
  private readonly lanternMaterial = new MeshStandardMaterial({
    color: '#fff3b0',
    emissive: '#ffd23f',
    emissiveIntensity: 1.2,
  });

  /** A mushroom with its stem `height` tall, leaning a little to `lean` (radians). */
  build(color: string, height: number, fresh: boolean, lean = 0): MushroomView {
    const group = new Group();
    const stem = new Mesh(this.stem, this.stemMaterial);
    stem.scale.set(1, height, 1);
    stem.rotation.z = lean;
    group.add(stem);

    const head = new Group();
    head.position.set(-Math.sin(lean) * height, height, 0);
    // Tipped a little toward the camera so the number on the skin reads.
    head.rotation.x = 0.2;
    group.add(head);

    const cap = new MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.55,
      roughness: 0.45,
    });
    const dome = new Mesh(this.capShape, cap);
    const gills = new Mesh(this.gillShape, this.gillMaterial);
    gills.rotation.x = Math.PI / 2;
    gills.position.y = 0.01;
    head.add(dome, gills, new Mesh(this.spotShape, this.spotMaterial));

    const label = new TextLabel('', {
      fill: '#fff3d6',
      border: '#c08a3e',
      ink: '#3a2160',
      width: 160,
      height: 160,
      radius: 0.5,
    });
    const skin = new Mesh(this.skinShape, new MeshBasicMaterial({ map: label.texture }));
    skin.rotation.x = -Math.PI / 2;
    skin.position.y = SKIN_Y;
    const hoop = new Mesh(this.hoopShape, this.hoopMaterial);
    hoop.rotation.x = -Math.PI / 2;
    hoop.position.y = SKIN_Y;
    head.add(skin, hoop);

    let lantern: Mesh | null = null;
    if (fresh) {
      lantern = new Mesh(this.lanternShape, this.lanternMaterial);
      lantern.position.set(CAP_RADIUS - 0.1, SKIN_Y + 0.55, -0.2);
      head.add(lantern);
    }
    return { group, stem, head, cap, label, top: height + SKIN_Y, lantern, skin };
  }

  /**
   * The arrow sign where the numbers turn round: it stands beside the mushroom, a head taller
   * than its cap and tipped towards the camera, so it shows from a few drums away.
   */
  sign(height: number): Group {
    this.signSides ??= [0, 1, 2, 3, 4, 5].map((side) =>
      side === 4 ? new MeshBasicMaterial({ map: signTexture() }) : this.hoopMaterial,
    );
    const group = new Group();
    const post = new Mesh(this.stem, this.hoopMaterial);
    post.scale.set(0.2, height + 1.5, 0.2);
    const board = new Mesh(this.signShape, this.signSides);
    board.position.set(0, height + 1.75, 0.04);
    board.rotation.x = -0.65;
    group.add(post, board);
    group.position.set(1.42, 0, -0.35);
    return group;
  }

  /** The skin's resting shape, to put back after a ripple. */
  get skinRest(): BufferGeometry {
    return this.skinShape;
  }

  /** Frees what belongs to this mushroom alone; the shared shapes stay. */
  release(view: MushroomView) {
    view.skin.geometry = this.skinShape;
    view.group.removeFromParent();
    view.cap.dispose();
    view.label.texture.dispose();
    view.head.traverse((object) => {
      if (object instanceof Mesh && object.material instanceof MeshBasicMaterial)
        object.material.dispose();
    });
  }

  dispose() {
    for (const geometry of [
      this.stem,
      this.capShape,
      this.gillShape,
      this.skinShape,
      this.hoopShape,
      this.spotShape,
      this.lanternShape,
      this.signShape,
    ])
      geometry.dispose();
    for (const material of [
      this.stemMaterial,
      this.gillMaterial,
      this.hoopMaterial,
      this.spotMaterial,
      this.lanternMaterial,
    ])
      material.dispose();
    const front = this.signSides?.[4] as MeshBasicMaterial | undefined;
    front?.map?.dispose();
    front?.dispose();
  }
}

/**
 * The drum skin of the mushroom just hit, ringing: a finely divided disc whose middle bounces
 * and whose ripples run out to the hoop, and whose picture (the number) wobbles with it like a
 * real drumhead. Only one skin rings at a time, so one shape serves every mushroom: it is lent
 * to the hit skin and handed back when the ripple dies away.
 */
export class SkinRipple {
  private readonly shape = new RingGeometry(0.001, SKIN_RADIUS, 40, 10);
  private readonly rest: Float32Array;
  private readonly restUv: Float32Array;
  private skin: Mesh<BufferGeometry, MeshBasicMaterial> | null = null;
  private restShape: BufferGeometry | null = null;

  constructor() {
    this.rest = Float32Array.from(this.shape.getAttribute('position').array);
    this.restUv = Float32Array.from(this.shape.getAttribute('uv').array);
  }

  /** Lends the rippling shape to `skin`; the previous skin gets its own shape back. */
  attach(skin: Mesh<BufferGeometry, MeshBasicMaterial>, rest: BufferGeometry) {
    this.detach();
    this.skin = skin;
    this.restShape = rest;
    skin.geometry = this.shape;
  }

  detach() {
    if (this.skin && this.restShape) this.skin.geometry = this.restShape;
    this.skin = null;
  }

  /** Shapes the skin `age` seconds after the hit, `strength` 0..1; hands it back once still. */
  update(age: number, strength: number) {
    if (!this.skin) return;
    if (age > 0.8) {
      this.detach();
      return;
    }
    const position = this.shape.getAttribute('position');
    const uv = this.shape.getAttribute('uv');
    const { rest, restUv } = this;
    for (let index = 0; index < position.count; index++) {
      const x = rest[index * 3]!;
      const y = rest[index * 3 + 1]!;
      const r = Math.sqrt(x * x + y * y) / SKIN_RADIUS;
      const wave = skinRipple(r, age) * strength;
      // The skin lies in the disc's x-y plane; z is up out of the drum once it is laid flat.
      position.setZ(index, wave * 0.09);
      const push = 1 - wave * 0.06;
      uv.setXY(
        index,
        0.5 + (restUv[index * 2]! - 0.5) * push,
        0.5 + (restUv[index * 2 + 1]! - 0.5) * push,
      );
    }
    position.needsUpdate = true;
    uv.needsUpdate = true;
  }

  dispose() {
    this.detach();
    this.shape.dispose();
  }
}

// ---------------------------------------------------------------------------------------------
// The forest band

/** What the band moves to, read from the game clock by the world each frame. */
export interface Groove {
  /** Scene seconds, for wing beats and breathing that need no beat. */
  readonly t: number;
  readonly dt: number;
  /** How far into the beat the music is (0 on it), and which beat it is. */
  readonly phase: number;
  readonly count: number;
  /** 1 on the beat, fading: glows and lanterns. */
  readonly pulse: number;
  /** How much the band moves to the beat, 0..1: eases out while the beat holds or under calm. */
  readonly level: number;
  readonly calm: boolean;
  /** Seconds into the finale celebration, or −1 before it. */
  readonly party: number;
}

interface Musician {
  readonly group: Group;
  /** `playing` is whether its layer is in the song. */
  update(groove: Groove, playing: boolean): void;
}

export interface Band {
  /** About BAND_WIDTH wide, standing on its log, facing +z. */
  readonly group: Group;
  /** `layers` musicians play, in the order drums, bass, flute, bells, choir. */
  update(groove: Groove, layers: number): void;
}

export const BAND_WIDTH = 4.2;
export const BAND_HEIGHT = 1.4;

export const mat = (
  color: string,
  extra: Partial<{ emissive: string; e: number; r: number }> = {},
) =>
  new MeshStandardMaterial({
    color,
    roughness: extra.r ?? 0.7,
    emissive: extra.emissive ?? '#000000',
    emissiveIntensity: extra.e ?? 1,
  });

export function sphere(radius: number, material: MeshStandardMaterial, segments = 16) {
  return new Mesh(new SphereGeometry(radius, segments, Math.round(segments * 0.7)), material);
}

/** A pivot at `y` that a body part hangs from, so it nods or squashes about that point. */
export function pivot(parent: Group, x: number, y: number, z: number) {
  const joint = new Group();
  joint.position.set(x, y, z);
  parent.add(joint);
  return joint;
}

/** A hop for the finale: musicians leap one after another in a wave along the log. */
export function partyHop(groove: Groove, index: number) {
  if (groove.party < 0 || groove.calm) return 0;
  const x = groove.party * 2.4 - index * 0.2;
  return x < 0 ? 0 : Math.max(0, Math.sin(x * Math.PI)) * 0.22;
}

/**
 * The shared groove of every musician: the body squashes and stretches from its feet on the beat,
 * the head nods, and a musician whose layer is not playing dozes with its head down.
 */
export function groove(body: Group, head: Group, g: Groove, playing: boolean, tilt = 0) {
  const live = playing ? g.level : 0;
  squashStretch(1 + bounceSquash(g.phase) * 0.07 * live, body.scale);
  const doze = playing || g.calm ? 0 : Math.sin(g.t * 1.3) * 0.03;
  head.rotation.x = tilt + (playing ? nod(g.phase) * 0.24 * live : 0.38 + doze);
}

/** A shiny stag-beetle drummer: domed wing cases, a broad head with antennae, sticks in hand. */
function beetle(): Musician {
  const group = new Group();
  const shell = mat('#1f6d6a', { r: 0.25 });
  shell.metalness = 0.3;
  const black = mat('#1b1a24');
  const body = pivot(group, 0, 0, 0);
  // Two wing cases meeting at a seam, over a darker underside.
  for (const side of [-1, 1]) {
    const wing = new Mesh(
      new SphereGeometry(0.24, 18, 12, side < 0 ? Math.PI : 0, Math.PI, 0, Math.PI),
      shell,
    );
    wing.rotation.y = Math.PI / 2;
    wing.scale.set(1.2, 0.95, 0.52);
    wing.position.set(side * 0.005, 0.28, -0.02);
    body.add(wing);
  }
  const under = sphere(0.2, black);
  under.scale.set(1.05, 0.7, 1.15);
  under.position.set(0, 0.22, 0);
  const thorax = sphere(0.14, shell);
  thorax.scale.set(1.25, 0.8, 0.8);
  thorax.position.set(0, 0.33, 0.22);
  body.add(under, thorax);
  for (const side of [-1, 1])
    for (const z of [-0.12, 0.04, 0.18]) {
      const leg = new Mesh(new CylinderGeometry(0.013, 0.01, 0.24, 5), black);
      leg.position.set(side * 0.22, 0.12, z);
      leg.rotation.set(0, 0, side * 0.7);
      body.add(leg);
    }
  const head = pivot(body, 0, 0.36, 0.3);
  const skull = sphere(0.11, black);
  skull.scale.set(1.15, 0.85, 1);
  skull.position.set(0, 0.02, 0.06);
  head.add(skull);
  for (const side of [-1, 1]) {
    const antenna = new Mesh(new CylinderGeometry(0.008, 0.006, 0.24, 5), black);
    antenna.position.set(side * 0.06, 0.13, 0.08);
    antenna.rotation.set(0.5, 0, -side * 0.45);
    const tip = sphere(0.022, black, 8);
    tip.position.set(side * 0.11, 0.24, 0.14);
    const eye = sphere(0.026, mat('#ffffff', { r: 0.2 }), 8);
    eye.position.set(side * 0.07, 0.05, 0.14);
    const pupil = sphere(0.013, mat('#0d0c12', { r: 0.1 }), 6);
    pupil.position.set(side * 0.074, 0.05, 0.162);
    head.add(antenna, tip, eye, pupil);
  }
  const drum = new Mesh(new CylinderGeometry(0.2, 0.18, 0.2, 20), mat('#d94b4b'));
  drum.position.set(0, 0.1, 0.5);
  const top = new Mesh(new CylinderGeometry(0.19, 0.19, 0.01, 20), mat('#fff3dc'));
  top.position.set(0, 0.205, 0.5);
  group.add(drum, top);
  const sticks: Group[] = [];
  for (const side of [-1, 1]) {
    const stick = pivot(body, side * 0.12, 0.3, 0.3);
    const shaft = new Mesh(new CylinderGeometry(0.01, 0.012, 0.28, 6), mat('#e0b46a'));
    shaft.position.y = 0.14;
    const knob = sphere(0.02, mat('#f2d9a6'), 8);
    knob.position.y = 0.28;
    stick.add(shaft, knob);
    sticks.push(stick);
  }
  mergeStatic(body, [head, ...sticks]);
  mergeStatic(head);
  mergeStatic(group, [body]);
  return {
    group,
    update(g, playing) {
      groove(body, head, g, playing);
      const party = g.party >= 0;
      sticks.forEach((stick, index) => {
        // One hand strikes each beat, the other waits, raised: left, right, left, right.
        const turn = (g.count + index) % 2 === 0;
        let lift = playing ? (turn ? stickLift(g.phase) : 0.35) * g.level : -0.3;
        if (party && !g.calm) lift = Math.max(0, Math.sin(g.t * 26 + index * Math.PI));
        if (playing && g.calm) lift = 0.3;
        stick.rotation.set(1.25 - lift * 0.9, 0, -index * 0.3 + 0.15);
      });
      group.position.y = 0.52 + partyHop(g, 0);
    },
  };
}

/** A badger puffing a golden tuba, its cheeks swelling with each note. */
function badger(): Musician {
  const group = new Group();
  const grey = mat('#8b8a94');
  const black = mat('#25242c');
  const white = mat('#f4f1ea');
  const body = pivot(group, 0, 0, 0);
  const torso = sphere(0.3, grey);
  torso.scale.set(1, 0.95, 1.1);
  torso.position.y = 0.32;
  const belly = sphere(0.22, mat('#b9b6bf'));
  belly.scale.set(1, 1, 0.6);
  belly.position.set(0, 0.28, 0.17);
  body.add(torso, belly);
  for (const side of [-1, 1]) {
    const paw = sphere(0.07, black, 10);
    paw.scale.set(1, 0.7, 1.4);
    paw.position.set(side * 0.18, 0.04, 0.16);
    body.add(paw);
  }
  const head = pivot(body, 0, 0.55, 0.08);
  const skull = sphere(0.18, white);
  skull.scale.set(0.95, 0.88, 1.2);
  skull.position.set(0, 0.07, 0.04);
  const muzzle = sphere(0.09, white, 12);
  muzzle.scale.set(0.9, 0.75, 1.2);
  muzzle.position.set(0, 0.02, 0.21);
  head.add(skull, muzzle);
  const cheeks: Mesh[] = [];
  for (const side of [-1, 1]) {
    const stripe = sphere(0.1, black);
    stripe.scale.set(0.42, 0.72, 1.55);
    stripe.position.set(side * 0.09, 0.11, 0.06);
    const ear = sphere(0.05, black, 10);
    ear.scale.set(1, 1, 0.6);
    ear.position.set(side * 0.13, 0.22, -0.04);
    const eye = sphere(0.022, mat('#0f0e12', { r: 0.2 }), 8);
    eye.position.set(side * 0.075, 0.1, 0.19);
    head.add(stripe, ear, eye);
    const cheek = sphere(0.055, mat('#e9dcd8'), 10);
    cheek.position.set(side * 0.09, -0.02, 0.2);
    head.add(cheek);
    cheeks.push(cheek);
  }
  const nose = sphere(0.035, black, 10);
  nose.position.set(0, 0.04, 0.31);
  head.add(nose);
  const brass = mat('#e7b53c', { r: 0.3, emissive: '#5a3c00', e: 0.4 });
  brass.metalness = 0.7;
  const tuba = pivot(body, 0, 0.36, 0.3);
  const coil = new Mesh(new TorusGeometry(0.16, 0.05, 10, 24), brass);
  const bell = new Mesh(new ConeGeometry(0.17, 0.3, 20, 1, true), brass);
  bell.rotation.z = Math.PI;
  bell.position.set(0.12, 0.25, 0);
  const pipe = new Mesh(new CylinderGeometry(0.02, 0.02, 0.2, 8), brass);
  pipe.position.set(-0.06, 0.18, -0.02);
  pipe.rotation.z = 0.5;
  tuba.add(coil, bell, pipe);
  mergeStatic(body, [head, tuba]);
  mergeStatic(head, cheeks);
  mergeStatic(tuba);
  return {
    group,
    update(g, playing) {
      groove(body, head, g, playing, -0.05);
      const live = playing ? g.level : 0;
      // The tuba lifts on the beat and leans to a different side every bar half.
      const sway = Math.sin(Math.PI * ((g.count + g.phase) / 2)) * 0.12 * live;
      tuba.position.y = 0.36 + (playing ? nod(g.phase) * 0.05 * live : -0.08);
      tuba.rotation.z = sway;
      const puff = playing ? 1 + (g.calm ? 0.25 : nod(g.phase) * 0.55 * g.level) : 0.8;
      for (const cheek of cheeks) cheek.scale.setScalar(puff);
      group.position.y = 0.52 + partyHop(g, 1);
    },
  };
}

/** A mouse with big round ears and a silver flute, swaying side to side over two beats. */
function mouse(): Musician {
  const group = new Group();
  const fur = mat('#b49b86');
  const pale = mat('#ecdccb');
  const pink = mat('#f2a9b5');
  const body = pivot(group, 0, 0, 0);
  const torso = sphere(0.2, fur);
  torso.scale.set(0.9, 1.15, 0.95);
  torso.position.y = 0.24;
  const belly = sphere(0.15, pale);
  belly.scale.set(0.9, 1.1, 0.6);
  belly.position.set(0, 0.22, 0.1);
  body.add(torso, belly);
  for (const side of [-1, 1]) {
    const foot = sphere(0.05, pink, 8);
    foot.scale.set(0.8, 0.5, 1.6);
    foot.position.set(side * 0.08, 0.02, 0.1);
    body.add(foot);
  }
  const head = pivot(body, 0, 0.44, 0.04);
  const skull = sphere(0.14, fur);
  skull.scale.set(1, 0.95, 1.1);
  skull.position.set(0, 0.06, 0.02);
  const snout = new Mesh(new ConeGeometry(0.075, 0.16, 14), fur);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.03, 0.17);
  head.add(skull, snout);
  for (const side of [-1, 1]) {
    const ear = sphere(0.1, fur);
    ear.scale.set(1, 1, 0.3);
    ear.position.set(side * 0.13, 0.2, -0.02);
    const inner = sphere(0.075, pink);
    inner.scale.set(1, 1, 0.2);
    inner.position.set(side * 0.13, 0.2, 0.005);
    const eye = sphere(0.02, mat('#120c0a', { r: 0.2 }), 8);
    eye.position.set(side * 0.06, 0.09, 0.14);
    head.add(ear, inner, eye);
    for (const tilt of [-0.15, 0.15]) {
      const whisker = new Mesh(new CylinderGeometry(0.003, 0.003, 0.14, 4), pale);
      whisker.rotation.z = Math.PI / 2 + tilt * side;
      whisker.position.set(side * 0.07, 0.02 + tilt * 0.1, 0.2);
      head.add(whisker);
    }
  }
  const nose = sphere(0.025, pink, 8);
  nose.position.set(0, 0.04, 0.25);
  head.add(nose);
  const tail = pivot(body, 0, 0.1, -0.18);
  const tailMesh = new Mesh(new TorusGeometry(0.16, 0.014, 6, 16, Math.PI * 1.2), pink);
  tailMesh.rotation.y = Math.PI / 2;
  tailMesh.position.set(0, 0.02, -0.06);
  tail.add(tailMesh);
  const silver = mat('#dfe6ef', { r: 0.2 });
  silver.metalness = 0.8;
  const flute = new Mesh(new CylinderGeometry(0.018, 0.018, 0.5, 8), silver);
  flute.rotation.z = Math.PI / 2;
  flute.position.set(0.18, 0.02, 0.2);
  head.add(flute);
  mergeStatic(body, [head, tail]);
  mergeStatic(head, [flute]);
  const wag = new Spring(0, { frequency: 2.2, damping: 0.35 });
  return {
    group,
    update(g, playing) {
      groove(body, head, g, playing, -0.08);
      const live = playing ? g.level : 0;
      const sway = Math.sin(Math.PI * (g.count + g.phase)) * 0.13 * live;
      group.rotation.z = sway;
      // The tail trails the sway and whips back past it.
      tail.rotation.z = wag.step(g.dt, -sway * 2.2);
      flute.visible = playing;
      group.position.y = 0.52 + partyHop(g, 2);
    },
  };
}

/** Two glow-moths ringing little bells: they dip on each beat and their bells swing after. */
function moths(): Musician {
  const group = new Group();
  const glow = mat('#fff6c8', { emissive: '#ffe58a', e: 0.9 });
  const wing = new MeshStandardMaterial({
    color: '#f9e7ff',
    emissive: '#c9a6ff',
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.9,
    side: DoubleSide,
  });
  const gold = mat('#ffcf33', { r: 0.3, emissive: '#7a5200', e: 0.6 });
  const fuzz = mat('#f1e3c4', { r: 1 });
  const flyers: { root: Group; wings: Mesh[]; bell: Group; home: Vector3 }[] = [];
  const wingShape = new CircleGeometry(0.16, 16);
  for (const side of [-1, 1]) {
    const root = new Group();
    const body = sphere(0.07, glow, 10);
    body.scale.set(1, 1, 2);
    const ruff = sphere(0.06, fuzz, 10);
    ruff.position.set(0, 0.01, 0.1);
    root.add(body, ruff);
    for (const a of [-1, 1]) {
      const feeler = new Mesh(new CylinderGeometry(0.005, 0.005, 0.12, 4), fuzz);
      feeler.position.set(a * 0.03, 0.06, 0.17);
      feeler.rotation.set(0.7, 0, -a * 0.5);
      root.add(feeler);
    }
    const wings: Mesh[] = [];
    for (const w of [-1, 1]) {
      const pane = new Mesh(wingShape, wing);
      pane.scale.set(1, 0.75, 1);
      pane.position.set(w * 0.14, 0.02, 0);
      pane.rotation.x = -Math.PI / 2;
      wings.push(pane);
      root.add(pane);
    }
    const bell = pivot(root, 0, -0.04, 0.04);
    const cup = new Mesh(new ConeGeometry(0.06, 0.09, 12, 1, true), gold);
    cup.position.y = -0.08;
    const clapper = sphere(0.018, gold, 6);
    clapper.position.y = -0.12;
    bell.add(cup, clapper);
    mergeStatic(bell);
    const home = new Vector3(side * 0.18, 0.18, 0);
    root.position.copy(home);
    flyers.push({ root, wings, bell, home });
    group.add(root);
  }
  return {
    group,
    update(g, playing) {
      const live = playing ? g.level : 0;
      flyers.forEach((flyer, index) => {
        const flap = playing ? (g.calm ? 0.5 : Math.sin(g.t * 24 + index) * 0.7) : 0.05;
        flyer.wings.forEach((pane, w) => (pane.rotation.y = (w ? -1 : 1) * flap));
        // Each moth takes its own beat of two, dipping on it.
        const mine = (g.count + index) % 2 === 0;
        const dip = mine ? nod(g.phase) * 0.06 * live : 0;
        const hover = playing ? 0.45 : 0;
        const loop = g.party >= 0 && !g.calm ? g.party * 3 + index * Math.PI : 0;
        flyer.root.position.set(
          flyer.home.x + (loop ? Math.cos(loop) * 0.25 : 0),
          flyer.home.y + hover - dip + (loop ? Math.sin(loop) * 0.2 + 0.2 : 0),
          flyer.home.z,
        );
        flyer.bell.rotation.z = capWobble(g.phase, mine ? 1 : -1) * 0.5 * live;
      });
      glow.emissiveIntensity = playing ? 0.9 + g.pulse * 0.6 : 0.15;
    },
  };
}

/** Three frogs singing: they hop in turn on the beat, throats swelling as they sing. */
function frogs(): Musician {
  const group = new Group();
  const green = mat('#4f9d4a');
  const pale = mat('#d9edb0');
  const dark = mat('#2f6a33');
  const singers: { throat: Mesh; mouth: Mesh; root: Group; body: Group; head: Group }[] = [];
  [-0.26, 0, 0.26].forEach((x, index) => {
    const root = new Group();
    const body = pivot(root, 0, 0, 0);
    const scale = index === 1 ? 1.1 : 0.9;
    const torso = sphere(0.16, green);
    torso.scale.set(1.1, 0.75, 1.05);
    torso.position.y = 0.11;
    body.add(torso);
    for (const side of [-1, 1]) {
      // Folded back legs at the sides and small front feet.
      const thigh = sphere(0.07, green, 10);
      thigh.scale.set(0.8, 0.6, 1.5);
      thigh.position.set(side * 0.14, 0.05, -0.03);
      const foot = sphere(0.04, dark, 8);
      foot.scale.set(1.3, 0.4, 1.4);
      foot.position.set(side * 0.08, 0.01, 0.12);
      const spot = sphere(0.03, dark, 6);
      spot.scale.set(1, 0.4, 1);
      spot.position.set(side * 0.06, 0.2, -0.04);
      body.add(thigh, foot, spot);
    }
    const head = pivot(body, 0, 0.15, 0.05);
    const throat = sphere(0.09, pale);
    throat.position.set(0, -0.05, 0.07);
    const mouth = new Mesh(new BoxGeometry(0.16, 0.012, 0.02), mat('#2a3d22'));
    mouth.position.set(0, 0.02, 0.105);
    head.add(throat, mouth);
    for (const side of [-1, 1]) {
      const eye = sphere(0.055, green, 10);
      eye.position.set(side * 0.08, 0.11, 0.01);
      const pupil = sphere(0.025, mat('#14100c', { r: 0.2 }), 8);
      pupil.position.set(side * 0.08, 0.12, 0.055);
      head.add(eye, pupil);
    }
    mergeStatic(body, [head]);
    mergeStatic(head, [throat, mouth]);
    root.position.x = x;
    root.scale.setScalar(scale);
    singers.push({ throat, mouth, root, body, head });
    group.add(root);
  });
  return {
    group,
    update(g, playing) {
      const live = playing ? g.level : 0;
      singers.forEach((singer, index) => {
        groove(singer.body, singer.head, g, playing, -0.1);
        // Frog 1, 2, 3 hop on beats 1, 2, 3; all three on beat 4.
        const beat = ((g.count % 4) + 4) % 4;
        const mine = beat === index || beat === 3;
        const hop = mine && g.phase < 0.45 ? Math.sin((g.phase / 0.45) * Math.PI) * 0.06 : 0;
        const swell = playing ? 1 + (g.calm ? 0.25 : 0.15 + nod(g.phase) * 0.35 * g.level) : 0.85;
        singer.throat.scale.setScalar(swell);
        singer.mouth.scale.y = playing ? 3 + nod(g.phase) * 3 * live : 1;
        singer.root.position.y = hop * live + partyHop(g, 4 + index * 0.4);
      });
    },
  };
}

/**
 * The forest band on a mossy log: a beetle drummer, a badger with a tuba, a mouse with a
 * flute, two glow-moths with bells and a frog choir. Each one dozes until its layer joins the
 * song, then plays on the beat; a little lantern at its feet lights up so the change reads at a
 * glance. At the end of the song they all leap up in a wave.
 */
export function buildBand(): Band {
  const group = new Group();
  const bark = mat('#6b4a2f', { r: 0.95 });
  const log = new Mesh(new CylinderGeometry(0.28, 0.32, BAND_WIDTH, 18), bark);
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.26;
  const moss = mat('#4e8a3c', { r: 1 });
  for (let index = 0; index < 5; index++) {
    const patch = sphere(0.3, moss, 12);
    patch.scale.set(1.4, 0.3, 0.8);
    patch.position.set(-1.7 + index * 0.85, 0.5, 0.02);
    group.add(patch);
  }
  const ring = mat('#c69c6d');
  for (const side of [-1, 1]) {
    const end = new Mesh(new CircleGeometry(0.3, 18), ring);
    end.position.set(side * (BAND_WIDTH / 2 + 0.001), 0.26, 0);
    end.rotation.y = side * (Math.PI / 2);
    group.add(end);
  }
  group.add(log);
  mergeStatic(group);
  const players = [beetle(), badger(), mouse(), moths(), frogs()];
  const lanterns: MeshStandardMaterial[] = [];
  const lampShape = new SphereGeometry(0.05, 10, 7);
  players.forEach((player, index) => {
    player.group.position.set(-1.68 + index * 0.84, 0.52, 0);
    const light = mat('#fff1c2', { emissive: '#ffcf5a', e: 0 });
    const lamp = new Mesh(lampShape, light);
    lamp.position.set(-1.68 + index * 0.84, 0.28, 0.32);
    lanterns.push(light);
    group.add(player.group, lamp);
  });
  return {
    group,
    update(g, layers) {
      const party = g.party >= 0;
      players.forEach((player, index) => {
        const playing = party || index < layers;
        player.update(g, playing);
        lanterns[index]!.emissiveIntensity = playing ? 1.4 + g.pulse + (party ? 1 : 0) : 0.05;
      });
    },
  };
}

/**
 * Merges the plain meshes under `parent` (not those in `keep`, nor anything under them) into one
 * mesh per material, so a figure built from many small shapes draws in a few calls. Only for
 * parts that never move on their own.
 */
export function mergeStatic(parent: Object3D, keep: readonly Object3D[] = []) {
  parent.updateMatrixWorld(true);
  const inverse = new Matrix4().copy(parent.matrixWorld).invert();
  const relative = new Matrix4();
  const byMaterial = new Map<Material, BufferGeometry[]>();
  const merged: Mesh[] = [];
  const kept = new Set<BufferGeometry>();
  const visit = (object: Object3D) => {
    for (const child of object.children) {
      if (keep.includes(child)) {
        child.traverse((inner) => {
          if (inner instanceof Mesh) kept.add(inner.geometry);
        });
        continue;
      }
      if (!(child instanceof Mesh) || Array.isArray(child.material) || child.type !== 'Mesh')
        continue;
      {
        relative.multiplyMatrices(inverse, child.matrixWorld);
        const geometry = (child.geometry as BufferGeometry).clone().applyMatrix4(relative);
        const list = byMaterial.get(child.material) ?? [];
        list.push(geometry.index ? geometry.toNonIndexed() : geometry);
        if (geometry.index) geometry.dispose();
        byMaterial.set(child.material, list);
        merged.push(child);
      }
      visit(child);
    }
  };
  visit(parent);
  if (merged.length < 2) {
    for (const list of byMaterial.values()) for (const geometry of list) geometry.dispose();
    return;
  }
  for (const mesh of merged) {
    mesh.removeFromParent();
    if (!kept.has(mesh.geometry)) mesh.geometry.dispose();
  }
  for (const [material, list] of byMaterial) {
    const geometry = mergeGeometries(list);
    for (const part of list) part.dispose();
    if (geometry) parent.add(new Mesh(geometry, material));
  }
}
