import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  MeshStandardMaterialParameters,
  Object3D,
  OctahedronGeometry,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { Place } from './mine-math';
import type { TreasureKind } from './mine-levels';

/** Cart sizes in world units. A compartment is one pile: blocks, bars or gems. */
export const CART = {
  /** Width of one compartment. */
  room: 1.02,
  depth: 1.3,
  height: 0.42,
  wall: 0.07,
  wheel: 0.2,
} as const;

/** The pile colours, matching the flat scene and the controls. */
export const PILE_TINT = {
  gem: '#ff4f8b',
  bar: '#3d9cf0',
  block: '#9a68e0',
  crystal: '#ffc23d',
} as const;

/**
 * Shared geometries and materials for the mine, so a cart full of gems costs a handful of
 * GPU objects. Everything here is disposed once with the world.
 */
export class MineKit {
  readonly ball = new SphereGeometry(1, 18, 14);
  readonly cylinder = new CylinderGeometry(1, 1, 1, 16);
  readonly cone = new ConeGeometry(1, 1, 10);
  readonly box = new BoxGeometry(1, 1, 1);
  readonly gem = new OctahedronGeometry(0.105).scale(1, 1.2, 1);
  /** A bar: ten gems fused into a glowing rod, lying front to back. */
  readonly bar = new CapsuleGeometry(0.05, 0.66, 4, 8).rotateX(Math.PI / 2);
  /** A crystal block: a flat of ten bars, a hundred, standing on its edge like a book. */
  readonly slab = new BoxGeometry(0.07, 0.42, 0.7);
  /** The giant crystal: ten blocks fused into one big glowing cube, a thousand. */
  readonly giant = new BoxGeometry(0.66, 0.5, 0.66);
  readonly sparkle = new OctahedronGeometry(1);
  readonly rock = new IcosahedronGeometry(1, 1);
  private readonly materials = new Map<string, MeshStandardMaterial>();

  mat(color: string, extra: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
    const key = `${color}|${JSON.stringify(extra)}`;
    let material = this.materials.get(key);
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: 0.75, ...extra });
      this.materials.set(key, material);
    }
    return material;
  }

  /** A pile item's own material, so a shimmering pile can glow without the others. */
  pileMaterial(place: Place): MeshStandardMaterial {
    const tint = [PILE_TINT.gem, PILE_TINT.bar, PILE_TINT.block, PILE_TINT.crystal][place];
    return new MeshStandardMaterial({
      color: tint,
      emissive: tint,
      emissiveIntensity: 0.28,
      roughness: 0.18,
      metalness: place === 3 ? 0.35 : 0.15,
      flatShading: place === 0,
    });
  }

  itemGeometry(place: Place): BufferGeometry {
    return [this.gem, this.bar, this.slab, this.giant][place];
  }

  blob(material: Material, rx: number, ry: number, rz: number, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(this.ball, material);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    return mesh;
  }

  block(material: Material, sx: number, sy: number, sz: number, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(this.box, material);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    return mesh;
  }

  /** A rod from one point to another. */
  rod(material: Material, from: Vector3, to: Vector3, radius: number) {
    const direction = to.clone().sub(from);
    const mesh = new Mesh(this.cylinder, material);
    mesh.scale.set(radius, direction.length(), radius);
    mesh.position.copy(from).addScaledVector(direction, 0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize());
    return mesh;
  }

  dispose() {
    for (const geometry of [
      this.ball,
      this.cylinder,
      this.cone,
      this.box,
      this.gem,
      this.bar,
      this.slab,
      this.giant,
      this.sparkle,
      this.rock,
    ])
      geometry.dispose();
    for (const material of this.materials.values()) material.dispose();
  }
}

/**
 * One flap of the cloth: lumpy over the pile, hanging over the front rim. Its origin is the
 * middle of its back edge, so it is pulled back like a curtain. The hem is the strip along the front.
 */
function clothGeometry(place: number, hem: boolean): BufferGeometry {
  const depth = CART.depth + 0.2;
  const drop = 0.24;
  const geometry = new PlaneGeometry(1, 1, 14, hem ? 2 : 18);
  const at = geometry.attributes['position'];
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i);
    // Along the cloth from the back rim (0) over the pile to the front rim (1) and down it.
    const run = hem ? 1.14 + (at.getY(i) + 0.5) * 0.05 : (at.getY(i) + 0.5) * 1.14;
    const over = Math.min(1, run);
    const v = over * 2 - 1;
    const dome = (1 - Math.abs(u * 2) ** 5) * (1 - Math.abs(v) ** 5);
    const folds = Math.sin(u * 17 + place * 2) * 0.018 + Math.sin(v * 6 + u * 5 + place) * 0.03;
    const hang = ((run - over) / 0.14) * drop;
    at.setXYZ(
      i,
      u * CART.room,
      dome * (0.52 + folds) - hang,
      over * depth + (hang ? 0.03 + Math.sin(u * 19 + place) * 0.025 : 0),
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A wooden mine cart with iron bands, open on top, with one compartment per pile: blocks on
 * the left, bars in the middle, gems on the right, like the digits of a number. `items` is
 * where pile items sit; its origin is the floor of the cart's middle.
 */
export class Cart {
  readonly root = new Group();
  /** Rocks with the cart's body; pile items live inside it. */
  readonly body = new Group();
  readonly items = new Group();
  readonly wheels: Mesh[] = [];
  /** Glowing frames on top of each compartment: the pile being poured or paid. */
  readonly frames: Mesh[] = [];
  /** On paper: one flap of cloth over each compartment, ones first, hinged at the back rim. */
  readonly cloths: Group[] = [];
  readonly width: number;

  constructor(
    kit: MineKit,
    readonly places: 2 | 3 | 4,
  ) {
    const width = (this.width = CART.room * places);
    const { depth, height, wall } = CART;
    const wood = kit.mat('#8a5a36', { roughness: 0.85 });
    const dark = kit.mat('#5e3b22', { roughness: 0.9 });
    const iron = kit.mat('#4b4f58', { metalness: 0.6, roughness: 0.45 });
    const lift = CART.wheel * 1.3;
    this.body.position.y = lift;
    this.body.add(
      kit.block(dark, width + 0.1, wall, depth + 0.1, 0, wall / 2, 0),
      kit.block(wood, width + 0.14, height, wall, 0, height / 2, depth / 2 + 0.02),
      kit.block(wood, width + 0.14, height, wall, 0, height / 2, -depth / 2 - 0.02),
      kit.block(wood, wall, height, depth + 0.1, width / 2 + 0.04, height / 2, 0),
      kit.block(wood, wall, height, depth + 0.1, -width / 2 - 0.04, height / 2, 0),
    );
    // Iron bands round the top and bottom, and corner caps.
    for (const y of [0.08, height - 0.03]) {
      this.body.add(
        kit.block(iron, width + 0.2, 0.06, 0.03, 0, y, depth / 2 + 0.07),
        kit.block(iron, width + 0.2, 0.06, 0.03, 0, y, -depth / 2 - 0.07),
      );
    }
    for (let column = 1; column < places; column++) {
      const x = -width / 2 + column * CART.room;
      this.body.add(kit.block(dark, 0.035, height * 0.78, depth, x, height * 0.39, 0));
    }
    const glow = kit.mat('#ffd76a', {
      emissive: '#ffcf40',
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.85,
    });
    for (let column = 0; column < places; column++) {
      const frame = new Group();
      const x = -width / 2 + (column + 0.5) * CART.room;
      const w = CART.room - 0.12;
      const d = depth - 0.1;
      frame.add(
        kit.block(glow, w, 0.04, 0.04, 0, 0, d / 2),
        kit.block(glow, w, 0.04, 0.04, 0, 0, -d / 2),
        kit.block(glow, 0.04, 0.04, d, w / 2, 0, 0),
        kit.block(glow, 0.04, 0.04, d, -w / 2, 0, 0),
      );
      frame.position.set(x, height + 0.03, 0);
      frame.visible = false;
      this.body.add(frame);
      this.frames.push(frame as unknown as Mesh);
    }
    // A sign under each compartment shows its piece, so the piles match the pads below the scene.
    const board = kit.mat('#fff0cf', { roughness: 0.9 });
    for (const place of [0, 1, 2, 3].slice(0, places) as Place[]) {
      const sign = new Group();
      const tint = [PILE_TINT.gem, PILE_TINT.bar, PILE_TINT.block, '#c46f00'][place];
      const glow = { emissive: tint, emissiveIntensity: 0.28, roughness: 0.3 };
      const piece = new Mesh(kit.itemGeometry(place), kit.mat(tint, glow));
      piece.scale.setScalar([0.95, 0.3, 0.3, 0.3][place]);
      if (place === 1) piece.rotation.y = Math.PI / 2;
      if (place === 2) piece.rotation.z = Math.PI / 2;
      piece.position.y = 0.04;
      sign.add(kit.block(board, 0.46, 0.04, 0.24), piece);
      // Leaning out from the rim, so the camera above reads it.
      sign.position.set(this.columnX(place), height * 0.62, depth / 2 + 0.17);
      sign.rotation.x = 0.75;
      this.body.add(sign);
    }
    // A raised inner floor: the piles heap at the rim, where the camera can count them.
    this.items.position.y = height - 0.16;
    this.body.add(kit.block(dark, width, 0.04, depth, 0, height - 0.18, 0));
    this.body.add(this.items);
    this.root.add(this.body);
    const tyre = kit.mat('#2c2f36', { metalness: 0.4, roughness: 0.5 });
    const hub = kit.mat('#c9a24a', { metalness: 0.7, roughness: 0.35 });
    for (const x of [-width / 2 + 0.38, width / 2 - 0.38]) {
      for (const z of [depth / 2 + 0.02, -depth / 2 - 0.02]) {
        const wheel = new Group();
        const rim = new Mesh(kit.cylinder, tyre);
        rim.scale.set(CART.wheel, 0.09, CART.wheel);
        rim.rotation.x = Math.PI / 2;
        const cap = new Mesh(kit.cylinder, hub);
        cap.scale.set(CART.wheel * 0.4, 0.11, CART.wheel * 0.4);
        cap.rotation.x = Math.PI / 2;
        const spoke = kit.block(hub, CART.wheel * 1.7, 0.04, 0.1);
        wheel.add(rim, cap, spoke);
        wheel.position.set(x, CART.wheel, z);
        this.wheels.push(wheel as unknown as Mesh);
        this.root.add(wheel);
      }
    }
  }

  /** Lays the cloth over the cart, made the first time it is needed. */
  addCloth(kit: MineKit) {
    if (this.cloths.length) return;
    const material = kit.mat('#4aa39a', { roughness: 0.95, side: DoubleSide });
    const hem = kit.mat('#ffe9b8', { roughness: 0.95, side: DoubleSide });
    for (let place = 0; place < this.places; place++) {
      const flap = new Group();
      flap.position.set(this.columnX(place as Place), CART.height + 0.03, -CART.depth / 2 - 0.09);
      for (const mesh of [
        new Mesh(clothGeometry(place, false), material),
        new Mesh(clothGeometry(place, true), hem),
      ]) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        flap.add(mesh);
      }
      this.cloths.push(flap);
      this.body.add(flap);
    }
  }

  /** The centre of a pile's compartment along the cart, from its place. */
  columnX(place: Place) {
    const column = this.places - 1 - place;
    return -this.width / 2 + (column + 0.5) * CART.room;
  }

  /**
   * Where item `index` of a pile rests inside the cart (in `items` space). Gems fill a ten
   * frame (two rows of five) at the front, and a second ten frame behind; bars lie side by
   * side with a gap after five; blocks stack up like flats.
   */
  slot(place: Place, index: number): Vector3 {
    const x = this.columnX(place);
    if (place === 0) {
      const ten = Math.floor(index / 10);
      const within = index % 10;
      const row = Math.floor(within / 5);
      const at = within % 5;
      return new Vector3(x + (at - 2) * 0.18, 0.1 + ten * 0.12, 0.34 - row * 0.26 - ten * 0.56);
    }
    if (place === 1) {
      const layer = Math.floor(index / 10);
      const at = index % 10;
      return new Vector3(
        x + (at - 4.5) * 0.088 + (at >= 5 ? 0.02 : -0.02),
        0.06 + layer * 0.1,
        layer * 0.04,
      );
    }
    if (place === 3) return new Vector3(x, 0.25 + index * 0.52, 0);
    const at = index % 10;
    return new Vector3(
      x + (at - 4.5) * 0.088 + (at >= 5 ? 0.02 : -0.02),
      0.21 + Math.floor(index / 10) * 0.44,
      0,
    );
  }

  spin(angle: number) {
    for (const wheel of this.wheels) wheel.rotation.z = -angle;
  }
}

/** Moss the mole: velvety grey-brown, a pink star nose, big digging paws and a miner’s hat. */
export class Moss {
  readonly root = new Group();
  readonly body = new Group();
  readonly head = new Group();
  readonly paws: Group[] = [];
  readonly lamp: Mesh;

  constructor(kit: MineKit) {
    const fur = kit.mat('#6d5a52', { roughness: 0.95 });
    const belly = kit.mat('#a89184', { roughness: 0.95 });
    const pink = kit.mat('#ff8fb8', { roughness: 0.6 });
    const ink = kit.mat('#16182a', { roughness: 0.3 });
    const hat = kit.mat('#ffcf40', { roughness: 0.4, metalness: 0.1 });
    const shine = kit.mat('#fff4c2', { emissive: '#fff1a8', emissiveIntensity: 1.4 });
    this.body.add(
      kit.blob(fur, 0.52, 0.6, 0.46, 0, 0.62, 0),
      kit.blob(belly, 0.36, 0.44, 0.2, 0, 0.6, 0.32),
      kit.blob(fur, 0.17, 0.1, 0.24, -0.22, 0.06, 0.12),
      kit.blob(fur, 0.17, 0.1, 0.24, 0.22, 0.06, 0.12),
    );
    this.head.position.set(0, 1.22, 0.04);
    this.head.add(
      kit.blob(fur, 0.36, 0.33, 0.34),
      kit.blob(fur, 0.14, 0.13, 0.22, 0, -0.06, 0.32),
      kit.blob(pink, 0.085, 0.07, 0.06, 0, -0.04, 0.53),
      kit.blob(ink, 0.04, 0.04, 0.03, -0.13, 0.08, 0.3),
      kit.blob(ink, 0.04, 0.04, 0.03, 0.13, 0.08, 0.3),
      kit.blob(fur, 0.08, 0.07, 0.04, -0.28, 0.16, 0),
      kit.blob(fur, 0.08, 0.07, 0.04, 0.28, 0.16, 0),
      kit.blob(pink, 0.06, 0.03, 0.03, -0.2, -0.04, 0.29),
      kit.blob(pink, 0.06, 0.03, 0.03, 0.2, -0.04, 0.29),
    );
    const helmet = new Group();
    const dome = kit.blob(hat, 0.37, 0.25, 0.37, 0, 0, 0);
    const brim = new Mesh(kit.cylinder, hat);
    brim.scale.set(0.44, 0.03, 0.44);
    brim.position.y = -0.02;
    this.lamp = new Mesh(kit.cylinder, shine);
    this.lamp.scale.set(0.07, 0.06, 0.07);
    this.lamp.rotation.x = Math.PI / 2;
    this.lamp.position.set(0, 0.1, 0.34);
    helmet.add(dome, brim, this.lamp);
    helmet.position.y = 0.18;
    this.head.add(helmet);
    for (const side of [-1, 1]) {
      const paw = new Group();
      paw.add(
        kit.blob(fur, 0.11, 0.24, 0.11, 0, -0.18, 0),
        kit.blob(pink, 0.17, 0.08, 0.15, 0, -0.42, 0.04),
      );
      for (const claw of [-1, 0, 1]) {
        const tip = new Mesh(kit.cone, kit.mat('#f4ecdf'));
        tip.scale.set(0.025, 0.08, 0.025);
        tip.rotation.x = Math.PI / 2;
        tip.position.set(claw * 0.07, -0.43, 0.2);
        paw.add(tip);
      }
      paw.position.set(side * 0.46, 0.92, 0.12);
      paw.rotation.z = side * 0.5;
      this.paws.push(paw);
      this.body.add(paw);
    }
    this.body.add(this.head);
    this.root.add(this.body);
  }
}

/** The treasure the order makes, in gold with a gem, about 0.6 units tall. */
export function treasureModel(kit: MineKit, kind: TreasureKind): Group {
  const gold = kit.mat('#ffcf40', { metalness: 0.75, roughness: 0.25, emissive: '#6b4a00' });
  const gem = kit.mat('#ff4f8b', { emissive: '#ff4f8b', emissiveIntensity: 0.4, roughness: 0.15 });
  const blue = kit.mat('#3d9cf0', { emissive: '#3d9cf0', emissiveIntensity: 0.4, roughness: 0.15 });
  const group = new Group();
  const add = (mesh: Object3D) => group.add(mesh);
  switch (kind) {
    case 'crown':
    case 'tiara': {
      const band = new Mesh(
        new CylinderGeometry(0.28, 0.3, 0.16, 24, 1, true),
        kit.mat('#ffcf40', { metalness: 0.75, roughness: 0.25, emissive: '#6b4a00', side: 2 }),
      );
      add(band);
      const points = kind === 'crown' ? 6 : 3;
      for (let i = 0; i < points; i++) {
        const angle =
          (i / points) * Math.PI * (kind === 'crown' ? 2 : 0.8) -
          (kind === 'crown' ? 0 : 0.4 * Math.PI) +
          Math.PI / 2;
        const spike = new Mesh(kit.cone, gold);
        spike.scale.set(0.07, 0.2, 0.07);
        spike.position.set(Math.cos(angle) * 0.28, 0.17, Math.sin(angle) * 0.28);
        add(spike);
        const jewel = kit.blob(i % 2 ? blue : gem, 0.04, 0.04, 0.04);
        jewel.position.set(Math.cos(angle) * 0.29, 0.28, Math.sin(angle) * 0.29);
        add(jewel);
      }
      break;
    }
    case 'ring':
    case 'necklace': {
      const ring = new Mesh(new TorusGeometry(kind === 'ring' ? 0.2 : 0.28, 0.04, 10, 30), gold);
      add(ring);
      const stone = new Mesh(kit.sparkle, kind === 'ring' ? blue : gem);
      stone.scale.setScalar(0.09);
      stone.position.y = kind === 'ring' ? 0.25 : -0.32;
      add(stone);
      break;
    }
    case 'wand': {
      add(kit.rod(kit.mat('#6b3f1d'), new Vector3(0, -0.3, 0), new Vector3(0, 0.2, 0), 0.03));
      const star = new Mesh(kit.sparkle, gold);
      star.scale.set(0.16, 0.16, 0.06);
      star.position.y = 0.3;
      add(star);
      break;
    }
    case 'goblet':
    case 'lantern':
    case 'mirror':
    case 'harp':
    case 'compass': {
      const profile = [
        [0.16, -0.3],
        [0.05, -0.26],
        [0.04, -0.05],
        [0.2, 0.05],
        [0.24, 0.3],
      ].map(([x, y]) => new Vector2(x, y));
      add(new Mesh(new LatheGeometry(profile, 20), gold));
      const stone = kit.blob(kind === 'goblet' ? gem : blue, 0.06, 0.06, 0.04);
      stone.position.set(0, 0.14, 0.2);
      add(stone);
      break;
    }
    default: {
      // Key and shield: a flat gold piece with a gem.
      const plate = kit.block(gold, 0.42, 0.5, 0.06);
      add(plate);
      const stone = kit.blob(gem, 0.08, 0.08, 0.05, 0, 0.04, 0.05);
      add(stone);
    }
  }
  return group;
}
