import {
  CanvasTexture,
  type BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Path,
  PlaneGeometry,
  Shape,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from 'three';
import { TRIPS, type TripId } from './suitcase-levels';
import type { Kit } from './suitcase-models';
import {
  box,
  hoop,
  outline,
  put,
  slab,
  starShape,
  tube,
  turned,
} from '../../shared/three/toy-shapes';
import { stickerUrl } from './suitcase-stickers';

/** The wall stands this far behind the bed's front edge. */
export const WALL_Z = -2.7;
/** The hole in the wall: its middle and its size. */
export const WINDOW = { x: 0, y: 2.25, w: 2.5, h: 1.75 } as const;
/** The bed reaches from the wall to just in front of the case. */
export const BED_FRONT = 0.92;

type Place = readonly [number, number, number];

// ---- The suitcase --------------------------------------------------------------------------------

export const CASE = { w: 1.9, d: 1.12, base: 0.46, lid: 0.3 } as const;
/** The lid leans back this far while the case is open. */
export const LID_OPEN = -1.92;

const LEATHER = '#93502f';
const LEATHER_DARK = '#5b2c17';
const BRASS = '#ffc94a';
const LINING = '#ffd9e4';

/** Half a case: a tray open towards +y (or −y for the lid), its back edge at z = 0. */
function shell(kit: Kit, height: number, up: 1 | -1): Group {
  const g = new Group();
  const { w, d } = CASE;
  const skin = kit.mat(LEATHER, { roughness: 0.55 });
  const trim = kit.mat(LEATHER_DARK, { roughness: 0.6 });
  const lining = kit.mat(LINING, { roughness: 0.95 });
  const wall = 0.07;
  const middle = (up * height) / 2;
  const at = (x: number, y: number, z: number): Place => [x, y, z];
  g.add(
    box(skin, w, wall, d, at(0, up * (wall / 2), d / 2), 0.035),
    box(skin, w, height, wall, at(0, middle, wall / 2), 0.035),
    box(skin, w, height, wall, at(0, middle, d - wall / 2), 0.035),
    box(skin, wall, height, d, at(-w / 2 + wall / 2, middle, d / 2), 0.035),
    box(skin, wall, height, d, at(w / 2 - wall / 2, middle, d / 2), 0.035),
    // The lining: a pale tray inside.
    box(lining, w - wall * 2, 0.03, d - wall * 2, at(0, up * (wall + 0.01), d / 2), 0.01),
    box(lining, w - wall * 2, height * 0.8, 0.02, at(0, middle + up * 0.02, wall + 0.005), 0.008),
    box(
      lining,
      w - wall * 2,
      height * 0.8,
      0.02,
      at(0, middle + up * 0.02, d - wall - 0.005),
      0.008,
    ),
  );
  for (const side of [-1, 1]) {
    g.add(
      box(
        lining,
        0.02,
        height * 0.8,
        d - wall * 2,
        at(side * (w / 2 - wall - 0.005), middle + up * 0.02, d / 2),
        0.008,
      ),
      // Two leather belts round the outside.
      box(trim, 0.16, height + 0.01, 0.03, at(side * 0.52, middle, -0.005), 0.012),
      box(trim, 0.16, height + 0.01, 0.03, at(side * 0.52, middle, d + 0.005), 0.012),
      box(trim, 0.16, 0.03, d + 0.02, at(side * 0.52, up * 0.005, d / 2), 0.012),
    );
    for (const z of [0.045, d - 0.045])
      g.add(box(trim, 0.13, height + 0.03, 0.13, at(side * (w / 2 - 0.045), middle, z), 0.05));
  }
  return g;
}

/** Everything about the case that moves: stand `root` on the bed, turn `lid` to open it. */
export interface CaseModel {
  readonly root: Group;
  /** Turned and lifted as one for the finale: its origin is the middle of the closed case. */
  readonly body: Group;
  readonly lid: Group;
  /** One sticker per trip on the outside of the lid, hidden until earned. */
  readonly stickers: readonly Mesh[];
  dispose(): void;
}

/** Where each trip's sticker sits on the lid (seven, six, seven): x across, z from the hinge, lean. */
const STICKER_SPOTS: readonly (readonly [x: number, z: number, lean: number])[] = [
  [-0.8, 0.25, 0.2],
  [-0.54, 0.22, -0.12],
  [-0.27, 0.25, 0.15],
  [0.0, 0.22, -0.2],
  [0.27, 0.25, 0.1],
  [0.54, 0.22, -0.14],
  [0.8, 0.25, 0.17],
  [-0.71, 0.57, 0.15],
  [-0.43, 0.54, -0.2],
  [-0.14, 0.57, 0.1],
  [0.14, 0.54, -0.14],
  [0.43, 0.57, 0.17],
  [0.71, 0.54, 0.2],
  [-0.8, 0.89, 0.1],
  [-0.54, 0.86, -0.14],
  [-0.27, 0.89, 0.17],
  [0.0, 0.86, 0.2],
  [0.27, 0.89, -0.12],
  [0.54, 0.86, 0.15],
  [0.8, 0.89, -0.2],
];
const STICKER_SIZE = 0.28;

export function buildCase(kit: Kit): CaseModel {
  const { d, base, lid: lidHeight } = CASE;
  const total = base + lidHeight;
  const root = new Group();
  const body = new Group();
  body.position.set(0, total / 2, 0);
  root.add(body);
  const bottom = new Group();
  bottom.position.set(0, -total / 2, -d / 2);
  const tray = kit.bake('case-base', () => {
    const g = shell(kit, base, 1);
    const brass = kit.mat(BRASS, { roughness: 0.3 });
    g.add(
      tube(
        kit.mat(LEATHER_DARK, { roughness: 0.5 }),
        [
          [-0.24, 0.3, d + 0.01],
          [-0.2, 0.31, d + 0.13],
          [0, 0.31, d + 0.17],
          [0.2, 0.31, d + 0.13],
          [0.24, 0.3, d + 0.01],
        ],
        0.04,
      ),
    );
    for (const side of [-1, 1])
      g.add(
        box(brass, 0.13, 0.13, 0.05, [side * 0.52, base - 0.1, d + 0.03], 0.025),
        kit.blob(brass, 0.05, 0.05, 0.03, side * 0.24, 0.3, d + 0.01),
      );
    return g;
  });
  bottom.add(tray);
  const lid = new Group();
  lid.position.set(0, base - total / 2, -d / 2);
  // Built upside down from its top: the shell hangs from y = lid height.
  const cover = kit.bake('case-lid', () => {
    const g = new Group();
    const top = shell(kit, lidHeight, -1);
    top.position.y = lidHeight;
    const brass = kit.mat(BRASS, { roughness: 0.3 });
    g.add(top);
    for (const side of [-1, 1])
      g.add(box(brass, 0.1, 0.12, 0.04, [side * 0.52, 0.07, d + 0.03], 0.02));
    return g;
  });
  lid.add(cover);
  for (const mesh of [tray, cover]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  const loader = new TextureLoader();
  const textures: Texture[] = [];
  const paper = new PlaneGeometry(STICKER_SIZE, STICKER_SIZE);
  const stickers = TRIPS.map((trip, index) => {
    const map = loader.load(stickerUrl(trip));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    textures.push(map);
    const sticker = new Mesh(
      paper,
      new MeshBasicMaterial({
        map,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    const [x, z, lean] = STICKER_SPOTS[index];
    sticker.position.set(x, lidHeight + 0.022 + index * 0.0012, z);
    // Lies on the lid with its head towards the handle, which is up once the case stands.
    sticker.rotation.set(-Math.PI / 2, 0, Math.PI + lean);
    sticker.visible = false;
    lid.add(sticker);
    return sticker;
  });
  body.add(bottom, lid);
  return {
    root,
    body,
    lid,
    stickers,
    dispose() {
      paper.dispose();
      for (const texture of textures) texture.dispose();
      for (const sticker of stickers) sticker.material.dispose();
    },
  };
}

// ---- The room ------------------------------------------------------------------------------------

const QUILT = ['#f7a9bd', '#ffe1a3', '#a7dcc9', '#b9c8f7', '#fff3df'] as const;

/** Wider than any screen shows. */
export const BED_WIDTH = 0.62 * 40;
const WALL_WIDTH = 30;

/** The bed with its patchwork quilt, its middle at x = 0. */
export function buildBed(kit: Kit): Object3D {
  const g = new Group();
  const size = 0.62;
  const left = -BED_WIDTH / 2;
  const right = BED_WIDTH / 2;
  const from = Math.floor(left / size);
  const to = Math.ceil(right / size);
  const back = WALL_Z + 0.1;
  const rows = Math.ceil((BED_FRONT - back) / size);
  g.add(
    box(
      kit.mat('#f1d9c4'),
      right - left,
      0.5,
      BED_FRONT - back - 0.06,
      [(left + right) / 2, -0.29, (BED_FRONT + back) / 2 - 0.03],
      0.04,
    ),
  );
  const patch = (column: number, row: number) =>
    kit.mat(QUILT[(((column * 2 + row * 3) % 5) + 5) % 5], { roughness: 0.95 });
  for (let column = from; column < to; column++) {
    const x = (column + 0.5) * size;
    if (x < left || x > right) continue;
    for (let row = 0; row < rows; row++)
      g.add(
        box(
          patch(column, row),
          size * 0.985,
          0.1,
          size * 0.985,
          [x, -0.045, BED_FRONT - (row + 0.5) * size],
          0.045,
        ),
      );
    // It hangs down over the front.
    g.add(box(patch(column, -1), size * 0.985, 0.3, 0.09, [x, -0.18, BED_FRONT + 0.02], 0.04));
  }
  return g;
}

/** Two cushions against the wall, their left edge near x = 0. */
export function buildPillows(kit: Kit): Object3D {
  const g = new Group();
  const pillow = box(
    kit.mat('#fffaf2', { roughness: 0.95 }),
    1.1,
    0.72,
    0.3,
    [0.25, 0.36, -2.3],
    0.15,
  );
  pillow.rotation.set(-0.28, 0.12, 0.05);
  const cushion = box(
    kit.mat('#ff9fb8', { roughness: 0.95 }),
    0.62,
    0.52,
    0.24,
    [0.9, 0.25, -2.0],
    0.12,
  );
  cushion.rotation.set(-0.3, -0.2, -0.12);
  g.add(pillow, cushion);
  return g;
}

/** The wall with its window: stripes of wallpaper, a frame and the rail for the curtains. */
export function buildWall(kit: Kit): Object3D {
  const g = new Group();
  const left = -WALL_WIDTH / 2;
  const right = WALL_WIDTH / 2;
  const top = 6.4;
  const bottom = -9;
  const { x, y, w, h } = WINDOW;
  const face = new Shape();
  face.moveTo(left, bottom);
  face.lineTo(right, bottom);
  face.lineTo(right, top);
  face.lineTo(left, top);
  face.closePath();
  const hole = new Path();
  const l = x - w / 2;
  const r = x + w / 2;
  const b = y - h / 2;
  const t = y + h / 2;
  hole.moveTo(l, b);
  hole.lineTo(l, t - 0.45);
  hole.quadraticCurveTo(l, t, x, t);
  hole.quadraticCurveTo(r, t, r, t - 0.45);
  hole.lineTo(r, b);
  hole.closePath();
  face.holes.push(hole);
  g.add(slab(kit.mat('#f9dfe6', { roughness: 0.95 }), face, 0.12, 0.004, [0, 0, WALL_Z - 0.06]));
  const stripe = kit.mat('#fbe9ea', { roughness: 0.95 });
  const dot = kit.mat('#f2b9c8', { roughness: 0.95 });
  const pitch = 0.72;
  for (let index = Math.ceil(left / pitch); index * pitch < right; index++) {
    const at = index * pitch;
    const under = Math.abs(at - x) < w / 2 + 0.3;
    // Under the window the stripes stop at the sill; the bit above it is out of sight.
    const high = under ? b - 0.12 : top;
    g.add(put(kit.plane, stripe, [at, (high - 0.4) / 2, WALL_Z + 0.006]));
    g.children.at(-1)!.scale.set(0.3, high + 0.4, 1);
    if (!under)
      for (let up = 0; up < 5; up++)
        g.add(
          kit.blob(
            dot,
            0.045,
            0.045,
            0.012,
            at + pitch / 2,
            0.35 + up * 0.75 + (index % 2) * 0.36,
            WALL_Z,
          ),
        );
  }
  // The frame follows the arch.
  const wood = kit.mat('#fffaf0', { roughness: 0.6 });
  g.add(
    tube(
      wood,
      [
        [l, b, WALL_Z + 0.05],
        [l, b + 0.5, WALL_Z + 0.05],
        [l, t - 0.5, WALL_Z + 0.05],
        [l + 0.3, t - 0.13, WALL_Z + 0.05],
        [x, t + 0.02, WALL_Z + 0.05],
        [r - 0.3, t - 0.13, WALL_Z + 0.05],
        [r, t - 0.5, WALL_Z + 0.05],
        [r, b + 0.5, WALL_Z + 0.05],
        [r, b, WALL_Z + 0.05],
      ],
      0.085,
    ),
    box(wood, w + 0.5, 0.13, 0.42, [x, b - 0.03, WALL_Z + 0.16], 0.05),
  );
  // The rail; the curtains hang on it (`buildCurtain`).
  g.add(
    kit.rod(
      kit.mat('#c98d55'),
      new Vector3(l - 0.55, t + 0.2, WALL_Z + 0.2),
      new Vector3(r + 0.55, t + 0.2, WALL_Z + 0.2),
      0.045,
    ),
  );
  for (const side of [-1, 1]) {
    const edge = side < 0 ? l : r;
    g.add(kit.blob(kit.mat(BRASS), 0.09, 0.09, 0.09, edge + side * 0.6, t + 0.2, WALL_Z + 0.2));
  }
  return g;
}

/** One curtain, tied back, hanging from its rail at the origin's height: the wind swings it. */
export function buildCurtain(kit: Kit, side: number): Object3D {
  const g = new Group();
  const { x, w, h } = WINDOW;
  const edge = x + (side * w) / 2;
  const cloth = kit.mat('#7fb8d9', { roughness: 0.95 });
  const fold = kit.mat('#98cbe6', { roughness: 0.95 });
  for (let index = 0; index < 5; index++) {
    const topX = edge + side * (0.45 - index * 0.17);
    const tieX = edge + side * (0.36 - index * 0.035);
    g.add(
      tube(
        index % 2 ? fold : cloth,
        [
          [topX, 0, 0],
          [topX + side * 0.02, -0.5, 0.02],
          [tieX, 0.42 - h, 0.02],
          [edge + side * (0.42 - index * 0.07), -h - 0.45, 0],
        ],
        (share) => 0.115 - 0.055 * Math.exp(-(((share - 0.68) / 0.13) ** 2)),
      ),
    );
  }
  g.add(box(kit.mat('#ff9fb8'), 0.3, 0.1, 0.24, [edge + side * 0.29, 0.4 - h, 0.04], 0.04));
  return g;
}

/** One board of the shelf, and what is behind its things. All in world units. */
export interface ShelfPlan {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  /** The heights the things stand at. */
  readonly planks: readonly number[];
  /** How thick a plank's front is: the names stand on it. */
  readonly lip: number;
  /** The depth the things stand at. */
  readonly z: number;
  /** A side board on the left: the shelf stands free beside the bed. */
  readonly free: boolean;
}

export function buildShelf(kit: Kit, plan: ShelfPlan): Object3D {
  const g = new Group();
  const { left, right, top, bottom, planks, lip, z, free } = plan;
  const back = z - 0.8;
  const front = z + 0.32;
  const width = right - left;
  const x = (left + right) / 2;
  const wood = kit.mat('#bd8650', { roughness: 0.7 });
  const edge = kit.mat('#cc9a66', { roughness: 0.65 });
  g.add(
    box(
      kit.mat('#fbeacd', { roughness: 0.95 }),
      width,
      top - bottom,
      0.08,
      [x, (top + bottom) / 2, back],
      0.01,
    ),
  );
  // Boards on the back panel, so it does not look like paper.
  for (let at = Math.ceil(left / 0.7) * 0.7; at < right; at += 0.7)
    g.add(
      box(
        kit.mat('#f1dab4', { roughness: 0.95 }),
        0.02,
        top - bottom,
        0.02,
        [at, (top + bottom) / 2, back + 0.04],
        0.004,
      ),
    );
  for (const y of planks) {
    g.add(
      box(
        wood,
        width,
        Math.min(0.12, lip),
        front - back - 0.04,
        [x, y - 0.06, (front + back) / 2 - 0.02],
        0.02,
      ),
      box(edge, width, lip, 0.09, [x, y - lip / 2, front - 0.045], 0.03),
    );
  }
  if (free)
    g.add(
      box(
        wood,
        0.16,
        top - bottom,
        front - back + 0.06,
        [left - 0.05, (top + bottom) / 2, (front + back) / 2 + 0.03],
        0.05,
      ),
      box(edge, width + 0.3, 0.16, front - back + 0.14, [x, top, (front + back) / 2 + 0.05], 0.05),
    );
  return g;
}

// ---- What is outside the window ------------------------------------------------------------------

interface View {
  /** Sky colours, top to bottom. */
  readonly sky: readonly [string, string];
  build(kit: Kit, g: Group): void;
}

const hill = (
  kit: Kit,
  g: Group,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) => g.add(kit.blob(kit.mat(color, { roughness: 0.95 }), w, h, w * 0.4, x, y, z));

function puff(
  kit: Kit,
  g: Group,
  x: number,
  y: number,
  z: number,
  size: number,
  color = '#fffdf8',
) {
  const white = kit.mat(color, { roughness: 1 });
  g.add(
    kit.blob(white, size, size * 0.5, size * 0.5, x, y, z),
    kit.blob(white, size * 0.6, size * 0.62, size * 0.5, x - size * 0.35, y + size * 0.22, z),
    kit.blob(white, size * 0.5, size * 0.46, size * 0.5, x + size * 0.5, y + size * 0.14, z),
  );
}

function fir(kit: Kit, g: Group, x: number, y: number, z: number, size: number, color = '#3f8f57') {
  g.add(kit.can(kit.mat('#7a4a2b'), size * 0.09, size * 0.3, x, y + size * 0.1, z));
  [0.42, 0.33, 0.22].forEach((radius, index) => {
    const cone = put(kit.cone, kit.mat(color, { roughness: 0.95 }), [
      x,
      y + size * (0.42 + index * 0.28),
      z,
    ]);
    cone.scale.set(radius * size, size * 0.46, radius * size);
    g.add(cone);
  });
}

function palm(kit: Kit, g: Group, x: number, y: number, z: number, size: number) {
  g.add(
    tube(
      kit.mat('#a8713f'),
      [
        [x, y, z],
        [x + 0.05 * size, y + 0.5 * size, z],
        [x + 0.2 * size, y + 1.05 * size, z],
      ],
      (share) => (0.075 - share * 0.03) * size,
    ),
  );
  const leaf = kit.mat('#3f9d5a', { roughness: 0.9 });
  for (let index = 0; index < 7; index++) {
    const a = (index / 7) * Math.PI * 2;
    const frond = kit.blob(leaf, 0.36 * size, 0.045 * size, 0.1 * size);
    frond.position.set(
      x + 0.2 * size + Math.cos(a) * 0.3 * size,
      y + 1.02 * size,
      z + Math.sin(a) * 0.3 * size,
    );
    frond.rotation.set(0, -a, -0.42);
    g.add(frond);
  }
}

function sun(kit: Kit, g: Group, x: number, y: number, z: number, size = 0.42, color = '#ffd34d') {
  g.add(
    kit.blob(kit.mat(color, { emissive: color, emissiveIntensity: 0.4 }), size, size, 0.1, x, y, z),
  );
}

function stars(kit: Kit, g: Group, z: number, seed: number, color = '#fff3c4') {
  for (let index = 0; index < 22; index++) {
    const u = (Math.sin(index * 127.1 + seed) * 43758.5) % 1;
    const v = (Math.sin(index * 311.7 + seed) * 24634.6) % 1;
    g.add(
      kit.blob(
        kit.mat(color, { emissive: color, emissiveIntensity: 0.8 }),
        0.03 + (index % 3) * 0.014,
        0.03 + (index % 3) * 0.014,
        0.01,
        u * 2.7,
        1.7 + Math.abs(v) * 2.4,
        z,
      ),
    );
  }
}

/** A part of a view built full size and shrunk towards a point, to fit under the window's arch. */
function smaller(g: Group, share: number, [x, y, z]: Place): Group {
  const part = new Group();
  part.scale.setScalar(share);
  part.position.set(x * (1 - share), y * (1 - share), z * (1 - share));
  g.add(part);
  return part;
}

const facing = (mesh: Mesh) => {
  mesh.rotation.x = Math.PI / 2;
  return mesh;
};

const VIEWS: Readonly<Record<TripId, View>> = {
  cottage: {
    sky: ['#8fd3f4', '#e8f8ff'],
    build(kit, g) {
      sun(kit, g, -1.35, 3.35, -8.4);
      puff(kit, g, 1.1, 3.3, -8, 0.42);
      hill(kit, g, '#8fd07a', -1.6, 0.5, -7.6, 2.6, 1.1);
      hill(kit, g, '#7cc46b', 1.8, 0.3, -6.8, 2.8, 1.25);
      g.add(
        box(kit.mat('#fff1d6'), 1.0, 0.75, 0.7, [0.1, 1.85, -5.8], 0.04),
        slab(
          kit.mat('#d9534a'),
          outline([
            [-0.75, 0],
            [0.75, 0],
            [0, 0.65],
          ]),
          0.86,
          0.03,
          [0.1, 2.2, -5.8],
        ),
        box(kit.mat('#8a5a34'), 0.24, 0.42, 0.06, [0.1, 1.68, -5.42], 0.03),
        box(kit.mat('#ffe08a'), 0.2, 0.2, 0.05, [-0.24, 1.92, -5.42], 0.03),
        box(kit.mat('#ffe08a'), 0.2, 0.2, 0.05, [0.44, 1.92, -5.42], 0.03),
        box(kit.mat('#b3453d'), 0.16, 0.46, 0.16, [0.42, 2.72, -5.8], 0.02),
      );
      fir(kit, g, -1.15, 1.4, -6, 1);
      hill(kit, g, '#a4d977', 0, 0.75, -5, 3.4, 0.75);
    },
  },
  beach: {
    sky: ['#58c4ee', '#d3f4ff'],
    build(kit, g) {
      sun(kit, g, 1.2, 3.3, -8.6, 0.5);
      puff(kit, g, -1.2, 3.25, -8.4, 0.4);
      g.add(
        box(kit.mat('#2fa3d4', { roughness: 0.4 }), 9, 1.1, 0.5, [0, 1.55, -8], 0.02),
        box(kit.mat('#7fd6ee', { roughness: 0.4 }), 9, 0.12, 0.5, [0, 1.72, -7.7], 0.05),
      );
      hill(kit, g, '#ffe3a6', 0.4, 0.7, -5.4, 4, 0.95);
      const top = put(kit.hemisphere, kit.mat('#ff6f6f'), [0.5, 2.35, -5.2]);
      top.scale.set(0.72, 0.36, 0.72);
      top.rotation.z = -0.16;
      g.add(
        kit.rod(
          kit.mat('#fffaf0'),
          new Vector3(0.42, 1.4, -5.2),
          new Vector3(0.56, 2.72, -5.2),
          0.035,
        ),
        top,
      );
      palm(kit, g, -1.0, 1.4, -5.4, 1.25);
      g.add(
        slab(
          kit.mat('#fffaf0'),
          outline([
            [0, 0],
            [0.42, 0],
            [0.04, 0.7],
          ]),
          0.04,
          0.01,
          [-0.2, 2.15, -7.6],
        ),
        box(kit.mat('#e2483f'), 0.62, 0.12, 0.2, [-0.1, 2.08, -7.6], 0.05),
      );
    },
  },
  forest: {
    sky: ['#a5dcd0', '#f3fbdd'],
    build(kit, g) {
      for (const [x, z, size] of [
        [-1.9, -8, 1.8],
        [-0.8, -8.4, 2],
        [0.3, -8.2, 1.7],
        [1.3, -8.4, 2.1],
        [2.2, -8, 1.8],
      ])
        fir(kit, g, x, 1, z, size, '#5da877');
      hill(kit, g, '#7cc46b', 0, 0.6, -6, 4, 0.9);
      fir(kit, g, -1.3, 1.3, -5.6, 1.4);
      fir(kit, g, 1.35, 1.25, -5.4, 1.25);
      g.add(
        slab(
          kit.mat('#ff9d47'),
          outline([
            [-0.62, 0],
            [0.62, 0],
            [0, 0.85],
          ]),
          0.7,
          0.03,
          [0, 1.45, -5.2],
        ),
        slab(
          kit.mat('#7a4a1e'),
          outline([
            [-0.2, 0],
            [0.2, 0],
            [0, 0.56],
          ]),
          0.05,
          0.01,
          [0, 1.47, -4.8],
        ),
      );
    },
  },
  snow: {
    sky: ['#8ec1ee', '#eef7ff'],
    build(kit, g) {
      for (const [x, z, w, h] of [
        [-1.1, -8.4, 1.5, 1.8],
        [0.75, -8.8, 1.8, 2.2],
        [2.2, -8.2, 1.2, 1.5],
      ]) {
        const rock = put(kit.cone, kit.mat('#7a97c9', { roughness: 0.95 }), [x, 0.9 + h / 2, z]);
        rock.scale.set(w, h, w);
        const cap = put(kit.cone, kit.mat('#fffdf8'), [x, 0.93 + h * 0.8, z]);
        cap.scale.set(w * 0.43, h * 0.41, w * 0.43);
        g.add(rock, cap);
      }
      hill(kit, g, '#f4faff', -0.6, 0.5, -6, 3.6, 1.05);
      hill(kit, g, '#fffdf8', 1.4, 0.4, -5.2, 2.8, 1.0);
      fir(kit, g, -1.25, 1.35, -5.6, 1, '#5b9a84');
      const snow = kit.mat('#fffdf8');
      g.add(
        kit.blob(snow, 0.3, 0.28, 0.28, 0.6, 1.62, -4.8),
        kit.blob(snow, 0.22, 0.21, 0.2, 0.6, 2.0, -4.8),
        kit.blob(kit.mat('#ff8a2b'), 0.04, 0.03, 0.09, 0.6, 2.0, -4.56),
        kit.blob(kit.mat('#3b3247'), 0.025, 0.025, 0.02, 0.52, 2.06, -4.61),
        kit.blob(kit.mat('#3b3247'), 0.025, 0.025, 0.02, 0.68, 2.06, -4.61),
        kit.can(kit.mat('#e2483f'), 0.2, 0.08, 0.6, 1.84, -4.8),
      );
    },
  },
  castle: {
    sky: ['#f7b8d4', '#fff0dc'],
    build(kit, g) {
      puff(kit, g, -1.2, 3.2, -8.4, 0.42, '#fff3f7');
      hill(kit, g, '#a8d68a', 0, 0.45, -6.6, 4, 1.1);
      const stone = kit.mat('#d9cdf5');
      const roof = kit.mat('#8a5fc7');
      g.add(box(stone, 1.3, 0.9, 0.6, [0, 1.66, -6.2], 0.03));
      for (let index = -2; index <= 2; index++)
        g.add(box(stone, 0.17, 0.17, 0.6, [index * 0.27, 2.16, -6.2], 0.02));
      for (const [x, high] of [
        [-0.75, 1.02],
        [0.75, 1.02],
        [0, 1.3],
      ]) {
        const top = put(kit.cone, roof, [x, 1.35 + high + 0.22, -6.2]);
        top.scale.set(0.36, 0.5, 0.36);
        g.add(kit.can(stone, 0.27, high, x, 1.4 + high / 2, -6.2), top);
      }
      g.add(
        box(kit.mat('#5b3b8f'), 0.32, 0.5, 0.06, [0, 1.6, -5.88], 0.03),
        slab(
          kit.mat('#ff5f8f'),
          outline([
            [0, 0],
            [0.36, 0.11],
            [0, 0.22],
          ]),
          0.03,
          0.01,
          [0, 3.0, -6.2],
        ),
      );
      hill(kit, g, '#8fc974', -1.6, 0.4, -5, 2.2, 0.95);
    },
  },
  island: {
    sky: ['#ff9f7a', '#ffe7b8'],
    build(kit, g) {
      sun(kit, g, 0.6, 2.15, -9.2, 0.75, '#ffcf5a');
      g.add(box(kit.mat('#3aa7c9', { roughness: 0.35 }), 9, 1.1, 0.5, [0, 1.5, -8.6], 0.02));
      hill(kit, g, '#ffe3a6', -0.3, 1.3, -6.4, 1.7, 0.42);
      palm(kit, g, -0.7, 1.55, -6.3, 1.5);
      palm(kit, g, 0.1, 1.5, -6.6, 1.1);
      g.add(box(kit.mat('#2f93b8', { roughness: 0.35 }), 9, 0.9, 0.5, [0, 0.95, -5], 0.05));
    },
  },
  city: {
    sky: ['#2b3570', '#8b7bc4'],
    build(kit, g) {
      stars(kit, g, -9.2, 3);
      sun(kit, g, 0.15, 2.95, -9, 0.24, '#fff3c4');
      const towers: readonly [number, number, number, string][] = [
        [-1.6, 1.35, -7.6, '#5a68b0'],
        [-0.85, 1.85, -7.9, '#6c7ac4'],
        [-0.1, 1.2, -7.2, '#7d6fc0'],
        [0.65, 1.6, -7.7, '#5a68b0'],
        [1.45, 1.15, -7.3, '#6c7ac4'],
      ];
      const lit = kit.mat('#ffd97a', { emissive: '#ffd97a', emissiveIntensity: 0.7 });
      for (const [x, high, z, color] of towers) {
        g.add(box(kit.mat(color), 0.62, high, 0.5, [x, 0.9 + high / 2, z], 0.03));
        for (let row = 0; row < 5; row++)
          for (const side of [-0.16, 0, 0.16])
            if ((row * 3 + Math.round(side * 10) + Math.round(x * 7)) % 4)
              g.add(
                box(lit, 0.09, 0.12, 0.02, [x + side, 0.75 + high - row * 0.27, z + 0.26], 0.01),
              );
      }
    },
  },
  world: {
    sky: ['#6fc6f0', '#fff3cf'],
    build(kit, g) {
      puff(kit, g, -1.35, 3.2, -8.8, 0.45);
      puff(kit, g, 1.5, 2.0, -8.6, 0.5);
      const land = kit.mat('#6cc067');
      g.add(kit.blob(kit.mat('#3f9fdc', { roughness: 0.4 }), 1.15, 1.15, 1.15, 0, 1.85, -7.6));
      for (const [x, y, w, h] of [
        [-0.5, 2.3, 0.4, 0.34],
        [-0.3, 1.7, 0.24, 0.42],
        [0.5, 2.15, 0.36, 0.42],
        [0.45, 1.5, 0.26, 0.24],
      ]) {
        const depth = Math.sqrt(Math.max(0, 1.15 ** 2 - x ** 2 - (y - 1.85) ** 2));
        g.add(kit.blob(land, w, h, 0.14, x, y, -7.6 + depth - 0.06));
      }
      const ring = hoop(kit.mat('#fffaf0'), 1.5, 0.018, [0, 1.95, -7.4], 4.6);
      ring.rotation.set(1.15, 0.3, 0.6);
      g.add(ring);
    },
  },
  moon: {
    sky: ['#14183f', '#3b3277'],
    build(kit, g) {
      stars(kit, g, -9.2, 11);
      const grey = kit.mat('#d5d3e8', { roughness: 0.95 });
      g.add(kit.blob(grey, 4, 1.3, 1.4, 0, 0.55, -6));
      for (const [x, y, size] of [
        [-0.9, 1.68, 0.28],
        [0.1, 1.78, 0.18],
        [1.1, 1.62, 0.32],
      ])
        g.add(kit.blob(kit.mat('#a9a6c9'), size, size * 0.3, 0.1, x, y, -4.75));
      g.add(
        kit.blob(kit.mat('#4aa8e6'), 0.5, 0.5, 0.3, -1.1, 3.2, -8.6),
        kit.blob(kit.mat('#6cc067'), 0.24, 0.2, 0.1, -1.22, 3.3, -8.3),
        kit.blob(kit.mat('#6cc067'), 0.16, 0.2, 0.1, -0.88, 3.08, -8.33),
      );
      g.add(
        turned(kit.mat('#fffaf2'), [
          [0.16, 0],
          [0.26, 0.3],
          [0.22, 0.75],
          [0, 1.15],
        ]),
      );
      g.children.at(-1)!.position.set(0.75, 1.85, -5.6);
      g.add(facing(kit.can(kit.mat('#4a86d8'), 0.12, 0.05, 0.75, 2.4, -5.36)));
      for (const side of [-1, 1])
        g.add(
          slab(
            kit.mat('#e2483f'),
            outline([
              [side * 0.18, 0.4],
              [side * 0.45, 0.02],
              [side * 0.18, 0.08],
            ]),
            0.06,
            0.015,
            [0.75, 1.85, -5.6],
          ),
        );
    },
  },
  rainbow: {
    sky: ['#9fd6f7', '#fdeaf5'],
    build(kit, g) {
      ['#ff6f91', '#ffb347', '#ffe066', '#7ddf9b', '#7cc7ff', '#b79bff'].forEach((color, index) =>
        g.add(hoop(kit.mat(color), 1.72 - index * 0.17, 0.087, [0, 1.55, -8.2], Math.PI)),
      );
      puff(kit, g, -1.5, 1.6, -7.6, 0.62);
      puff(kit, g, 1.5, 1.6, -7.6, 0.62);
      puff(kit, g, 0, 1.35, -7, 0.75);
      g.add(slab(kit.mat('#ffd34d'), starShape(0.3), 0.1, 0.03, [0, 2.2, -7.8]));
    },
  },
  train: {
    sky: ['#232c66', '#7d6fb8'],
    build(kit, g) {
      stars(kit, g, -9.2, 5);
      sun(kit, g, -0.75, 2.78, -9, 0.22, '#fff3c4');
      hill(kit, g, '#3f6f6a', -1.7, 0.7, -8, 2.6, 1.35);
      hill(kit, g, '#35615f', 1.5, 0.6, -7.8, 2.8, 1.25);
      const y = 1.72;
      g.add(
        box(kit.mat('#8d7a66'), 9, 0.12, 0.6, [0, y - 0.32, -5.6], 0.03),
        box(kit.mat('#d8dbe6', { metalness: 0.4 }), 9, 0.05, 0.05, [0, y - 0.24, -5.35], 0.02),
      );
      const lit = kit.mat('#ffd97a', { emissive: '#ffd97a', emissiveIntensity: 0.8 });
      const dark = kit.mat('#2a2440');
      const wheel = (x: number, size: number) =>
        g.add(facing(kit.can(dark, size, 0.1, x, y - 0.24 + size, -5.22)));
      // Two carriages with lit windows, then the engine.
      for (const [x, color] of [
        [-1.75, '#5aa7e0'],
        [-0.72, '#7ddf9b'],
      ] as const) {
        g.add(
          box(kit.mat(color), 0.94, 0.56, 0.5, [x, y + 0.2, -5.6], 0.06),
          box(kit.mat('#fffaf0'), 1.0, 0.1, 0.56, [x, y + 0.5, -5.6], 0.04),
        );
        for (const side of [-0.28, 0, 0.28])
          g.add(box(lit, 0.2, 0.22, 0.03, [x + side, y + 0.26, -5.34], 0.02));
        wheel(x - 0.27, 0.11);
        wheel(x + 0.27, 0.11);
      }
      const red = kit.mat('#e2483f');
      const boiler = kit.can(red, 0.26, 0.8, 0.82, y + 0.14, -5.6);
      boiler.rotation.z = Math.PI / 2;
      g.add(
        box(red, 0.5, 0.74, 0.52, [0.2, y + 0.28, -5.6], 0.05),
        box(kit.mat('#ffc94a'), 0.6, 0.1, 0.6, [0.2, y + 0.68, -5.6], 0.04),
        box(lit, 0.26, 0.24, 0.03, [0.2, y + 0.38, -5.33], 0.02),
        boiler,
        kit.can(kit.mat('#ffc94a'), 0.09, 0.34, 1.0, y + 0.52, -5.6),
        kit.blob(lit, 0.08, 0.1, 0.1, 1.24, y + 0.14, -5.6),
      );
      wheel(0.2, 0.17);
      wheel(0.68, 0.12);
      wheel(1.0, 0.12);
      puff(kit, g, 0.85, y + 0.98, -5.7, 0.2, '#e9e4f5');
      puff(kit, g, 0.45, y + 1.3, -5.8, 0.28, '#d9d3ec');
      hill(kit, g, '#4b8a63', 0, 0.55, -4.9, 4, 0.8);
    },
  },
  harbour: {
    sky: ['#7fd0f2', '#eafaff'],
    build(kit, g) {
      puff(kit, g, 1.3, 3.35, -8.8, 0.42);
      puff(kit, g, -0.2, 2.95, -9, 0.3);
      g.add(box(kit.mat('#2f8fc4', { roughness: 0.4 }), 9, 1.1, 0.5, [0, 1.45, -8], 0.02));
      const light = smaller(g, 0.74, [-0.6, 1.5, -6.4]);
      const rock = kit.mat('#8f8aa6', { roughness: 0.95 });
      light.add(
        kit.blob(rock, 0.85, 0.36, 0.5, -0.95, 1.52, -6.4),
        kit.blob(rock, 0.4, 0.26, 0.4, -1.55, 1.62, -6.2),
      );
      // The lighthouse: red and white rings, a lamp under a red cap.
      const high = [1.62, 1.94, 2.26, 2.58];
      high.forEach((y, index) => {
        const wide = 0.3 - index * 0.032;
        const ring = turned(kit.mat(index % 2 ? '#e2483f' : '#fffaf0'), [
          [wide, 0],
          [wide - 0.032, 0.32],
        ]);
        ring.position.set(-0.95, y, -6.4);
        light.add(ring);
      });
      const cap = put(kit.cone, kit.mat('#e2483f'), [-0.95, 3.3, -6.4]);
      cap.scale.set(0.25, 0.26, 0.25);
      light.add(
        kit.can(kit.mat('#4a4560'), 0.26, 0.06, -0.95, 2.92, -6.4),
        kit.can(
          kit.mat('#ffe27a', { emissive: '#ffd34d', emissiveIntensity: 0.9 }),
          0.15,
          0.26,
          -0.95,
          3.06,
          -6.4,
        ),
        cap,
      );
      // A little sailing boat.
      g.add(
        slab(
          kit.mat('#d9534a'),
          outline([
            [-0.5, 0.26],
            [0.55, 0.26],
            [0.36, 0],
            [-0.34, 0],
          ]),
          0.3,
          0.04,
          [0.72, 1.62, -5.8],
        ),
        kit.rod(
          kit.mat('#7a4a2b'),
          new Vector3(0.72, 1.8, -5.8),
          new Vector3(0.72, 3.0, -5.8),
          0.03,
        ),
        slab(
          kit.mat('#fffaf0'),
          outline([
            [0, 0],
            [0.52, 0],
            [0, 0.95],
          ]),
          0.04,
          0.01,
          [0.77, 1.98, -5.8],
        ),
        slab(
          kit.mat('#ffd76a'),
          outline([
            [0, 0],
            [-0.36, 0],
            [0, 0.72],
          ]),
          0.04,
          0.01,
          [0.67, 1.98, -5.8],
        ),
      );
      g.add(box(kit.mat('#46a9d6', { roughness: 0.35 }), 9, 0.9, 0.5, [0, 1.28, -5.4], 0.05));
    },
  },
  jungle: {
    sky: ['#9fe0c0', '#effbd9'],
    build(kit, g) {
      hill(kit, g, '#4c9c62', -1.7, 1.5, -8.6, 1.5, 1.9);
      hill(kit, g, '#4c9c62', 1.7, 1.5, -8.6, 1.5, 1.9);
      // A waterfall between the hills, foaming into its pool.
      g.add(box(kit.mat('#6fcdf0', { roughness: 0.3 }), 0.95, 2.1, 0.2, [0, 2.35, -8.3], 0.08));
      for (const x of [-0.26, 0.02, 0.28])
        g.add(box(kit.mat('#e9fbff'), 0.09, 2.0, 0.06, [x, 2.35, -8.16], 0.03));
      g.add(kit.blob(kit.mat('#8fdcf2', { roughness: 0.3 }), 1.3, 0.2, 0.7, 0, 1.52, -7.4));
      puff(kit, g, 0, 1.62, -7.9, 0.4);
      palm(kit, g, -1.25, 1.35, -5.8, 1.5);
      palm(kit, g, 1.0, 1.3, -6, 1.3);
      hill(kit, g, '#5fb563', 0, 0.55, -5.4, 4, 0.9);
      const leaf = kit.mat('#2f8a50', { roughness: 0.9 });
      for (const [x, lean] of [
        [-1.35, 0.7],
        [-1.05, 0.2],
        [-0.75, -0.4],
        [0.75, 0.5],
        [1.05, -0.1],
        [1.35, -0.7],
      ]) {
        const blade = kit.blob(leaf, 0.13, 0.42, 0.05, x, 1.55, -4.9);
        blade.rotation.z = lean;
        g.add(blade);
      }
      // A parrot on its branch.
      const red = kit.mat('#e2483f');
      const wing = kit.blob(kit.mat('#3a7fd0'), 0.07, 0.17, 0.05, 0.4, 1.95, -4.55);
      wing.rotation.z = 0.25;
      const tail = kit.blob(kit.mat('#ffc94a'), 0.045, 0.2, 0.03, 0.46, 1.68, -4.75);
      tail.rotation.z = 0.2;
      g.add(
        kit.rod(
          kit.mat('#8a5a34'),
          new Vector3(-0.05, 1.72, -4.7),
          new Vector3(1.5, 1.84, -4.7),
          0.035,
        ),
        kit.blob(red, 0.14, 0.22, 0.13, 0.38, 1.96, -4.7),
        kit.blob(red, 0.12, 0.12, 0.12, 0.33, 2.2, -4.68),
        wing,
        tail,
        kit.blob(kit.mat('#ffc94a'), 0.07, 0.05, 0.05, 0.2, 2.18, -4.66),
        kit.blob(kit.mat('#2a2440'), 0.022, 0.022, 0.02, 0.29, 2.23, -4.57),
      );
    },
  },
  volcano: {
    sky: ['#ff9d6f', '#ffe3b8'],
    build(kit, g) {
      const peak = smaller(g, 0.74, [0, 1.1, -7.6]);
      const rock = turned(kit.mat('#7a4a50', { roughness: 0.95 }), [
        [1.75, 0],
        [1.05, 0.85],
        [0.6, 1.6],
        [0.44, 1.95],
        [0.34, 1.9],
        [0, 1.8],
      ]);
      rock.position.set(0, 1.0, -7.6);
      const lava = kit.mat('#ff7a2f', { emissive: '#ff5a1f', emissiveIntensity: 0.8 });
      peak.add(rock, kit.can(lava, 0.4, 0.06, 0, 2.88, -7.6));
      for (const [x, low, wide] of [
        [-0.2, 1.9, 0.09],
        [0.08, 1.55, 0.12],
        [0.28, 2.25, 0.08],
      ])
        peak.add(
          tube(
            lava,
            [
              [x, 2.96, -7.18],
              [x * 1.3, 2.55, -6.98],
              [x * 1.9 + 0.05, (2.4 + low) / 2, -6.72],
              [x * 2.1, low, -6.45],
            ],
            wide,
          ),
        );
      puff(kit, peak, 0.05, 3.25, -7.8, 0.4, '#d9c5cf');
      puff(kit, peak, 0.6, 3.62, -8, 0.5, '#e6d5dc');
      hill(kit, g, '#6fb06a', -1.5, 0.6, -6, 2.4, 1.05);
      hill(kit, g, '#5fa05a', 1.4, 0.5, -5.6, 2.6, 1.0);
      palm(kit, g, -1.3, 1.5, -5.6, 1.05);
    },
  },
  desert: {
    sky: ['#ffc37a', '#fff2cf'],
    build(kit, g) {
      sun(kit, g, -0.55, 2.72, -9, 0.26, '#ff9d47');
      hill(kit, g, '#f0bd6c', 1.8, 0.9, -8.6, 3, 0.9);
      // Two pyramids, a corner to the front so one side lies in the shade.
      for (const [x, y, z, size] of [
        [0.35, 1.45, -7.6, 1.05],
        [1.35, 1.45, -8, 0.7],
      ]) {
        const sides = [
          [-1, '#ecc076'],
          [1, '#c78f45'],
        ] as const;
        for (const [side, color] of sides) {
          const face = slab(
            kit.mat(color, { roughness: 0.95 }),
            outline([
              [0, 0],
              [side * size, 0.16 * size],
              [0, 1.5 * size],
            ]),
            0.05,
            0.01,
            [x, y, z],
          );
          g.add(face);
        }
      }
      hill(kit, g, '#f7cd82', -1.2, 0.7, -6.4, 2.8, 0.95);
      hill(kit, g, '#fbdb9b', 1.1, 0.45, -5.6, 3.2, 1.0);
      const green = kit.mat('#3f9d5a', { roughness: 0.9 });
      const arm = (points: readonly Place[], thick: number) => tube(green, points, thick);
      g.add(
        arm(
          [
            [-0.95, 1.4, -5],
            [-0.95, 2.0, -5],
            [-0.95, 2.62, -5],
          ],
          0.14,
        ),
        kit.blob(green, 0.14, 0.14, 0.14, -0.95, 2.62, -5),
        arm(
          [
            [-0.95, 1.9, -5],
            [-1.27, 1.93, -5],
            [-1.33, 2.32, -5],
          ],
          0.085,
        ),
        kit.blob(green, 0.085, 0.085, 0.085, -1.33, 2.32, -5),
        arm(
          [
            [-0.95, 2.05, -5],
            [-0.63, 2.08, -5],
            [-0.57, 2.42, -5],
          ],
          0.085,
        ),
        kit.blob(green, 0.085, 0.085, 0.085, -0.57, 2.42, -5),
        kit.blob(kit.mat('#ff6f91'), 0.09, 0.07, 0.09, -0.95, 2.78, -5),
      );
    },
  },
  reef: {
    sky: ['#1f86c0', '#8fe3ee'],
    build(kit, g) {
      hill(kit, g, '#3f9fc4', -1.4, 1.1, -9, 1.6, 1.0);
      hill(kit, g, '#3f9fc4', 1.5, 1.0, -9, 1.8, 1.25);
      hill(kit, g, '#ffe0a0', 0, 0.55, -6, 4, 0.95);
      const branch = (color: string, x: number, size: number) => {
        const coral = kit.mat(color, { roughness: 0.85 });
        for (const lean of [-0.55, 0, 0.5])
          g.add(
            tube(
              coral,
              [
                [x, 1.35, -5.4],
                [x + lean * 0.4 * size, 1.35 + 0.4 * size, -5.4],
                [x + lean * size, 1.35 + (0.85 - Math.abs(lean) * 0.3) * size, -5.4],
              ],
              (share) => 0.08 - share * 0.02,
            ),
            kit.blob(
              coral,
              0.07,
              0.07,
              0.07,
              x + lean * size,
              1.35 + (0.85 - Math.abs(lean) * 0.3) * size,
              -5.4,
            ),
          );
      };
      branch('#ff6f91', -1.05, 1.1);
      branch('#ffb347', 0.35, 0.7);
      const weed = kit.mat('#4fbf7a', { roughness: 0.9 });
      for (const [x, high] of [
        [1.0, 1.35],
        [1.22, 1.0],
        [-0.45, 0.75],
      ])
        g.add(
          tube(
            weed,
            [
              [x, 1.3, -5.6],
              [x - 0.12, 1.3 + high * 0.33, -5.6],
              [x + 0.1, 1.3 + high * 0.66, -5.6],
              [x - 0.05, 1.3 + high, -5.6],
            ],
            (share) => 0.07 - share * 0.045,
          ),
        );
      const fish = (x: number, y: number, z: number, size: number, color: string, way: 1 | -1) => {
        const skin = kit.mat(color, { roughness: 0.6 });
        g.add(
          kit.blob(skin, 0.3 * size, 0.19 * size, 0.1 * size, x, y, z),
          slab(
            skin,
            outline([
              [-way * 0.22 * size, 0],
              [-way * 0.46 * size, 0.2 * size],
              [-way * 0.46 * size, -0.2 * size],
            ]),
            0.05,
            0.01,
            [x, y, z],
          ),
          kit.blob(kit.mat('#fffaf0'), 0.045 * size, 0.165 * size, 0.09 * size, x, y, z + 0.03),
          kit.blob(
            kit.mat('#2a2440'),
            0.032 * size,
            0.032 * size,
            0.03,
            x + way * 0.17 * size,
            y + 0.04 * size,
            z + 0.09 * size,
          ),
        );
      };
      fish(-0.2, 2.25, -5.8, 1.25, '#ff9d2f', 1);
      fish(0.6, 2.62, -7, 0.9, '#ffd34d', -1);
      fish(-0.85, 2.72, -7.4, 0.7, '#b79bff', 1);
      const bubble = kit.mat('#dff8ff', { roughness: 0.15 });
      for (const [x, y, size] of [
        [0.5, 2.5, 0.055],
        [0.6, 2.75, 0.04],
        [0.52, 2.95, 0.065],
        [-0.8, 2.6, 0.045],
      ])
        g.add(kit.blob(bubble, size, size, size, x, y, -5.7));
    },
  },
  clouds: {
    sky: ['#6fb7f2', '#ffe9f3'],
    build(kit, g) {
      puff(kit, g, -1.15, 2.6, -9, 0.3);
      puff(kit, g, 1.2, 2.45, -9, 0.34);
      const castle = smaller(g, 0.68, [0, 1.75, -7]);
      const stone = kit.mat('#fff0c9');
      const roof = kit.mat('#ff8fb0');
      castle.add(box(stone, 1.25, 0.9, 0.5, [0, 2.1, -7], 0.04));
      for (const [x, high, wide] of [
        [-0.72, 1.15, 0.23],
        [0.72, 1.15, 0.23],
        [-0.27, 1.45, 0.19],
        [0.3, 1.65, 0.21],
      ]) {
        const top = put(kit.cone, roof, [x, 1.7 + high + 0.24, -7]);
        top.scale.set(wide * 1.35, 0.52, wide * 1.35);
        castle.add(kit.can(kit.mat('#ffe3a6'), wide, high, x, 1.7 + high / 2, -6.95), top);
      }
      castle.add(
        box(kit.mat('#b5703a'), 0.32, 0.46, 0.08, [0, 1.98, -6.68], 0.06),
        slab(kit.mat('#ffd34d'), starShape(0.13), 0.05, 0.015, [0, 2.42, -6.7]),
      );
      // It floats on a bank of cloud.
      puff(kit, g, -0.85, 1.55, -6.3, 0.52);
      puff(kit, g, 0.85, 1.53, -6.3, 0.54);
      puff(kit, g, 0.05, 1.32, -6, 0.6, '#f6fbff');
    },
  },
  stars: {
    sky: ['#0f1036', '#4a2f86'],
    build(kit, g) {
      stars(kit, g, -9.4, 21);
      stars(kit, g, -9.2, 47, '#c9dcff');
      const planet = kit.mat('#ffb347', { roughness: 0.8 });
      g.add(kit.blob(planet, 0.72, 0.72, 0.72, 0.25, 2.35, -7.4));
      for (const [y, wide] of [
        [2.6, 0.7],
        [2.18, 0.725],
      ])
        g.add(kit.can(kit.mat('#f08a3c'), wide, 0.1, 0.25, y, -7.4));
      const ring = hoop(kit.mat('#e9d9ff'), 1.12, 0.055, [0.25, 2.35, -7.4]);
      ring.rotation.set(1.28, 0.28, 0);
      g.add(ring);
      g.add(
        kit.blob(kit.mat('#7ddf9b'), 0.26, 0.26, 0.26, -0.95, 2.72, -8),
        kit.blob(kit.mat('#57bd79'), 0.1, 0.08, 0.05, -1.0, 2.8, -7.77),
        kit.blob(kit.mat('#ff8fb0'), 0.2, 0.2, 0.2, 1.3, 1.75, -7),
      );
      // A shooting star with its tail.
      const glow = kit.mat('#ffe27a', { emissive: '#ffd34d', emissiveIntensity: 0.7 });
      g.add(
        slab(glow, starShape(0.2), 0.06, 0.02, [-0.95, 1.95, -6.6]),
        tube(
          glow,
          [
            [-1.0, 2.02, -6.65],
            [-1.3, 2.25, -6.7],
            [-1.65, 2.42, -6.75],
          ],
          (share) => 0.07 * (1 - share) + 0.005,
        ),
      );
    },
  },
  mill: {
    sky: ['#86ccf2', '#fff3d6'],
    build(kit, g) {
      sun(kit, g, 1.25, 3.15, -9, 0.32);
      puff(kit, g, -1.35, 3.0, -8.8, 0.36);
      hill(kit, g, '#a4d987', -1.7, 0.7, -8.4, 2.6, 1.15);
      hill(kit, g, '#8fd07a', 1.6, 0.6, -8, 2.8, 1.15);
      // The windmill: a white tower, a brown cap and four sails.
      const mill = smaller(g, 0.86, [-0.25, 1.5, -6.6]);
      const tower = turned(kit.mat('#fff4de'), [
        [0.42, 0],
        [0.3, 0.7],
        [0.24, 1.1],
        [0, 1.1],
      ]);
      tower.position.set(-0.25, 1.4, -6.6);
      const brown = kit.mat('#9a5f38');
      const cap = put(kit.hemisphere, brown, [-0.25, 2.48, -6.6]);
      cap.scale.set(0.3, 0.27, 0.3);
      mill.add(
        tower,
        cap,
        box(brown, 0.2, 0.34, 0.06, [-0.25, 1.62, -6.2], 0.03),
        kit.blob(kit.mat('#7fc4e8'), 0.08, 0.08, 0.04, -0.25, 2.12, -6.31),
        facing(kit.can(brown, 0.06, 0.3, -0.25, 2.5, -6.25)),
      );
      const sails = new Group();
      sails.position.set(-0.25, 2.5, -6.1);
      for (let index = 0; index < 4; index++) {
        const sail = new Group();
        sail.rotation.z = (index * Math.PI) / 2 + 0.38;
        sail.add(
          box(brown, 0.045, 0.86, 0.04, [0, 0.43, 0], 0.012),
          box(kit.mat('#fffdf8'), 0.2, 0.62, 0.03, [0.115, 0.53, 0], 0.012),
          box(brown, 0.2, 0.025, 0.045, [0.115, 0.42, 0], 0.008),
          box(brown, 0.2, 0.025, 0.045, [0.115, 0.64, 0], 0.008),
        );
        sails.add(sail);
      }
      mill.add(sails, kit.blob(kit.mat('#ffc94a'), 0.07, 0.07, 0.06, -0.25, 2.5, -6.04));
      // Rows of tulips, one colour each.
      hill(kit, g, '#7cc46b', 0, 0.6, -5.6, 4, 0.92);
      const leaf = kit.mat('#4f9d58', { roughness: 0.9 });
      const rows: readonly [string, number, number][] = [
        ['#ffc94a', 1.56, -5.3],
        ['#e2483f', 1.48, -5],
        ['#ff8fb0', 1.4, -4.7],
      ];
      rows.forEach(([color, y, z], row) => {
        for (let index = -5; index <= 5; index++) {
          const x = index * 0.27 + (row % 2) * 0.13;
          g.add(
            kit.blob(leaf, 0.045, 0.12, 0.04, x, y - 0.08, z),
            kit.blob(kit.mat(color), 0.07, 0.09, 0.07, x, y + 0.07, z),
          );
        }
      });
    },
  },
  circus: {
    sky: ['#4c469c', '#ffbf9f'],
    build(kit, g) {
      stars(kit, g, -9.2, 31);
      hill(kit, g, '#5a9a68', -1.7, 0.6, -8.4, 2.8, 1.1);
      hill(kit, g, '#5a9a68', 1.7, 0.6, -8.4, 2.8, 1.1);
      // The big top, striped in red and white.
      const red = kit.mat('#e2483f');
      const white = kit.mat('#fffaf0');
      const stripes = 9;
      const wide = 2.1 / stripes;
      for (let index = 0; index < stripes; index++) {
        const x = (index - (stripes - 1) / 2) * wide;
        const skin = index % 2 ? white : red;
        // The middle stands further to the front, as a round tent does.
        const z = -6.6 + 0.5 * Math.cos((x / 1.05) * (Math.PI / 2));
        g.add(
          box(skin, wide, 0.72, 0.12, [x, 1.72, z], 0.02),
          slab(
            skin,
            outline([
              [x * 1.16 - wide * 0.58, 0],
              [x * 1.16 + wide * 0.58, 0],
              [0.03, 0.84],
              [-0.03, 0.84],
            ]),
            0.1,
            0.015,
            [0, 2.06, z],
          ),
          kit.blob(skin, wide * 0.52, 0.09, 0.07, x * 1.16, 2.06, z + 0.05),
        );
      }
      const door = kit.mat('#4a2f6b');
      const glow = kit.mat('#ffd97a', { emissive: '#ffd97a', emissiveIntensity: 0.8 });
      g.add(
        kit.blob(door, 0.23, 0.42, 0.06, 0, 1.6, -6),
        kit.rod(kit.mat('#b5703a'), new Vector3(0, 2.86, -6.2), new Vector3(0, 3.3, -6.2), 0.025),
        slab(
          kit.mat('#ffc94a'),
          outline([
            [0, 0],
            [0.34, 0.1],
            [0, 0.2],
          ]),
          0.03,
          0.01,
          [0.02, 3.08, -6.2],
        ),
      );
      // A string of lamps from pole to pole.
      const wood = kit.mat('#8a5a34');
      for (const side of [-1, 1])
        g.add(
          kit.rod(
            wood,
            new Vector3(side * 1.3, 1.3, -5.3),
            new Vector3(side * 1.3, 2.55, -5.3),
            0.03,
          ),
        );
      for (let index = 1; index < 10; index++) {
        const share = index / 10;
        g.add(
          kit.blob(
            glow,
            0.05,
            0.06,
            0.05,
            -1.3 + share * 2.6,
            2.5 - 1.0 * share * (1 - share),
            -5.3,
          ),
        );
      }
      hill(kit, g, '#7cc46b', 0, 0.5, -5, 4, 0.9);
      // The striped ball from the ring.
      g.add(
        kit.blob(kit.mat('#4aa8e6'), 0.2, 0.2, 0.2, 0.85, 1.58, -4.8),
        kit.blob(kit.mat('#ffc94a'), 0.205, 0.06, 0.205, 0.85, 1.58, -4.8),
      );
    },
  },
};

/** The sky as a soft wash of colour. */
function skyTexture([top, bottom]: readonly [string, string]): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const paper = canvas.getContext('2d');
  if (paper) {
    const wash = paper.createLinearGradient(0, 0, 0, 128);
    wash.addColorStop(0, top);
    wash.addColorStop(1, bottom);
    paper.fillStyle = wash;
    paper.fillRect(0, 0, 4, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** What the trip looks like through the window, with its own sky. */
export function buildView(kit: Kit, trip: TripId): Group {
  const view = VIEWS[trip];
  const g = new Group();
  const sky = new Mesh<BufferGeometry, MeshBasicMaterial>(
    new PlaneGeometry(8, 4.2),
    new MeshBasicMaterial({ map: skyTexture(view.sky), toneMapped: false }),
  );
  sky.position.set(0, 2.35, -9.8);
  g.add(
    sky,
    kit.bake(`view-${trip}`, () => {
      const parts = new Group();
      view.build(kit, parts);
      return parts;
    }),
  );
  return g;
}

/** The balloon that waits while the child packs, about 1 tall, its middle at the origin. */
export function buildBalloon(kit: Kit): Mesh {
  return kit.bake('balloon', () => {
    const g = new Group();
    const colors = ['#ff6f91', '#fff6e6'];
    g.add(
      turned(
        kit.mat(colors[0]),
        [
          [0.07, -0.18],
          [0.2, 0.02],
          [0.31, 0.24],
          [0.26, 0.44],
          [0.1, 0.55],
          [0, 0.56],
        ],
        true,
      ),
      turned(
        kit.mat(colors[1]),
        [
          [0.285, 0.12],
          [0.32, 0.22],
          [0.322, 0.28],
          [0.29, 0.38],
        ],
        true,
      ),
      box(kit.mat('#b9783f'), 0.17, 0.14, 0.15, [0, -0.4, 0], 0.03),
    );
    for (const side of [-1, 1])
      g.add(
        kit.rod(
          kit.mat('#7a4a2b'),
          new Vector3(side * 0.07, -0.34, 0.05),
          new Vector3(side * 0.09, -0.14, 0.05),
          0.01,
        ),
      );
    return g;
  });
}
