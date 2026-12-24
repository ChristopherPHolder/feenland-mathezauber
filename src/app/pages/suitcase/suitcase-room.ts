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
import { box, hoop, outline, put, slab, starShape, tube, turned } from './suitcase-shapes';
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

/** Where each trip's sticker sits on the lid: x across, z from the hinge, and its lean. */
const STICKER_SPOTS: readonly (readonly [x: number, z: number, lean: number])[] = [
  [-0.68, 0.3, 0.2],
  [-0.24, 0.27, -0.12],
  [0.22, 0.31, 0.15],
  [0.67, 0.28, -0.2],
  [-0.46, 0.58, -0.16],
  [0, 0.6, 0.08],
  [0.46, 0.6, -0.06],
  [-0.68, 0.85, 0.12],
  [-0.22, 0.87, -0.1],
  [0.67, 0.86, 0.18],
];
const STICKER_SIZE = 0.4;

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

/** The wall with its window: stripes of wallpaper, a frame, open shutters and curtains. */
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
  // Curtains on a rail, tied back.
  g.add(
    kit.rod(
      kit.mat('#c98d55'),
      new Vector3(l - 0.55, t + 0.2, WALL_Z + 0.2),
      new Vector3(r + 0.55, t + 0.2, WALL_Z + 0.2),
      0.045,
    ),
  );
  const cloth = kit.mat('#7fb8d9', { roughness: 0.95 });
  const fold = kit.mat('#98cbe6', { roughness: 0.95 });
  for (const side of [-1, 1]) {
    const edge = side < 0 ? l : r;
    g.add(kit.blob(kit.mat(BRASS), 0.09, 0.09, 0.09, edge + side * 0.6, t + 0.2, WALL_Z + 0.2));
    for (let index = 0; index < 5; index++) {
      const topX = edge + side * (0.45 - index * 0.17);
      const tieX = edge + side * (0.36 - index * 0.035);
      g.add(
        tube(
          index % 2 ? fold : cloth,
          [
            [topX, t + 0.2, WALL_Z + 0.2],
            [topX + side * 0.02, t - 0.3, WALL_Z + 0.22],
            [tieX, b + 0.62, WALL_Z + 0.22],
            [edge + side * (0.42 - index * 0.07), b - 0.25, WALL_Z + 0.2],
          ],
          (share) => 0.115 - 0.055 * Math.exp(-(((share - 0.68) / 0.13) ** 2)),
        ),
      );
    }
    g.add(
      box(kit.mat('#ff9fb8'), 0.3, 0.1, 0.24, [edge + side * 0.29, b + 0.6, WALL_Z + 0.24], 0.04),
    );
  }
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

/** The balloon that drifts past while the child packs, about 1 tall, its middle at the origin. */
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
