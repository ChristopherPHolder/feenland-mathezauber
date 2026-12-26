import {
  type BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from 'three';
import { Heap, type Triple } from '../../shared/three/heap';
import { Stamps } from '../../shared/three/stamps';
import type { Kit } from '../../shared/three/toy-kit';
import type { Resident } from './awake-house';
import { BASE, chimneyAt, EAVES, type Layout, LEAN, WALL } from './awake-layout';
import {
  BAT,
  BAT_DARK,
  BAT_LIGHT,
  CAP,
  CAP_DARK,
  CREAM,
  CURTAIN,
  CURTAIN_FOLD,
  FRAME,
  furOf,
  GOLD,
  INK,
  lookOf,
  ODD_MOON,
  PYJAMA_LOOKS,
  ROOF,
  ROOF_LIGHT,
  STORIES,
  TRUE_MOON,
} from './awake-looks';

// ---- Pictures drawn on a canvas -------------------------------------------------------------------------

function picture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (c) draw(c);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
const sky = (stops: readonly (readonly [number, string])[]) =>
  picture(4, 256, (c) => {
    const down = c.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of stops) down.addColorStop(at, color);
    c.fillStyle = down;
    c.fillRect(0, 0, 4, 256);
  });
export const nightSky = () =>
  sky([
    [0, '#141840'],
    [0.5, '#2e3476'],
    [0.85, '#5a4f9a'],
    [1, '#7a62ab'],
  ]);
/** The sky just before the sun is up, laid over the night. */
export const dawnSky = () =>
  sky([
    [0, '#5b86cf'],
    [0.4, '#f2a9a0'],
    [0.7, '#ffcf8a'],
    [1, '#fff0b8'],
  ]);

/** The digits and a small z, all white: every copy brings its colour. */
const GLYPHS = 11;
export const Z_GLYPH = 10;
const CELL = { width: 96, height: 128 } as const;
const glyphTexture = () =>
  picture(CELL.width * GLYPHS, CELL.height, (c) => {
    c.fillStyle = '#ffffff';
    c.font = `600 ${CELL.height * 0.98}px Fredoka, system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let n = 0; n < GLYPHS; n++)
      c.fillText(n === Z_GLYPH ? 'z' : String(n), (n + 0.5) * CELL.width, CELL.height * 0.53);
  });
/** A quad of one unit's height that shows the nth glyph. */
function glyphShape(n: number): BufferGeometry {
  const plane = new PlaneGeometry(CELL.width / CELL.height, 1);
  const uv = plane.getAttribute('uv');
  for (let at = 0; at < uv.count; at++) uv.setX(at, (n + uv.getX(at)) / GLYPHS);
  return plane;
}

/** Everything there is many of, each in one draw. */
export class AwakeStamps {
  readonly root = new Group();
  readonly panes: Stamps;
  readonly curtains: Stamps;
  readonly glyphs: readonly Stamps[];
  readonly stars: Stamps;
  readonly glows: Stamps;
  private readonly all: Stamps[] = [];
  private readonly kept: number;
  /** What depends on the house: its window frames and everybody who lives there. */
  private frame?: Stamps;
  private readonly faces = new Map<string, Stamps>();

  constructor(private readonly kit: Kit) {
    const paint = (color: string, opacity = 1) =>
      new MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
      });
    this.panes = this.add(new Stamps(new PlaneGeometry(1, 1), paint('#ffffff'), 100));
    this.curtains = this.add(new Stamps(curtainShape(kit), kit.painted, 200));
    const map = glyphTexture();
    this.glyphs = Array.from({ length: GLYPHS }, (_, n) =>
      this.add(
        new Stamps(
          glyphShape(n),
          new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
          40,
        ),
        3,
      ),
    );
    this.stars = this.add(new Stamps(new CircleGeometry(1, 6), paint('#fff6c8'), 80));
    this.glows = this.add(new Stamps(new PlaneGeometry(1, 1), paint('#fff3b0', 0.85), 100), 0);
    this.kept = this.all.length;
  }
  private add(one: Stamps, order = 0) {
    one.mesh.renderOrder = order;
    this.all.push(one);
    this.root.add(one.mesh);
    return one;
  }
  /** Another house: the old frames and faces go. */
  clear() {
    for (const { mesh } of this.all.splice(this.kept)) {
      this.root.remove(mesh);
      // Their shapes and the paint belong to the kit, which keeps them for the next house.
      mesh.dispose();
    }
    this.frame = undefined;
    this.faces.clear();
  }
  frames(wide: number, high: number, plate: number): Stamps {
    return (this.frame ??= this.add(
      new Stamps(frameShape(this.kit, wide, high, plate), this.kit.painted, 100),
    ));
  }
  face(resident: Resident): Stamps {
    const key = lookOf(resident);
    let one = this.faces.get(key);
    if (!one) {
      one = this.add(new Stamps(residentShape(this.kit, resident), this.kit.painted, 20));
      this.faces.set(key, one);
    }
    return one;
  }
  begin() {
    for (const one of this.all) one.begin();
  }
  end() {
    for (const one of this.all) one.end();
  }
  dispose() {
    this.clear();
    for (const { mesh } of this.all) {
      const material = mesh.material as Material & { map?: CanvasTexture | null };
      material.map?.dispose();
      material.dispose();
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}

/** Half a curtain, one unit high and wide, its outer edge at x = 0. */
const curtainShape = (kit: Kit): BufferGeometry =>
  kit.bake('curtain', () => {
    const h = new Heap(kit);
    for (let n = 0; n < 5; n++)
      h.ball(n % 2 ? CURTAIN_FOLD : CURTAIN, [0.1 + n * 0.2, 0, 0], [0.14, 0.62, 0.05]);
    return h.root;
  }).geometry;

const bar = (h: Heap, kit: Kit, color: string, at: Triple, size: Triple) => {
  const mesh = new Mesh(
    kit.shape('unit box', () => new PlaneGeometry(1, 1)),
    kit.mat(color),
  );
  mesh.position.set(...at);
  mesh.scale.set(...size);
  h.root.add(mesh);
};
/** The wooden frame of a window, its sill, and the plate for the number under it. */
function frameShape(kit: Kit, wide: number, high: number, plate: number): BufferGeometry {
  return kit.bake(`frame ${wide.toFixed(2)} ${high.toFixed(2)} ${plate}`, () => {
    const h = new Heap(kit);
    const [x, y, r] = [wide / 2, high / 2, high < 0.8 ? 0.028 : 0.038];
    for (const side of [-1, 1]) {
      h.rod(FRAME, [side * x, -y, 0.03], [side * x, y, 0.03], r);
      h.rod(FRAME, [-x, side * y, 0.03], [x, side * y, 0.03], r);
      for (const end of [-1, 1]) h.speck(FRAME, [side * x, end * y, 0.03], r);
    }
    if (high < 0.8 && !plate) return h.root;
    h.rod(CREAM, [-x - 0.05, -y - 0.02, 0.2], [x + 0.05, -y - 0.02, 0.2], 0.05);
    if (plate) {
      const low = -y - 0.05 - plate / 2;
      bar(h, kit, INK, [0, low, 0.03], [wide * 0.78, plate * 1.02, 1]);
      bar(h, kit, '#fffaf0', [0, low, 0.036], [wide * 0.72, plate * 0.84, 1]);
    }
    return h.root;
  }).geometry;
}

// ---- Somebody at a window ------------------------------------------------------------------------------

const SILL = -0.49;
/** One unit wide like the flat picture: the chin at about -0.28, the chest below the sill. */
function residentShape(
  kit: Kit,
  { animal, hat, glasses, pyjamas, thing }: Resident,
): BufferGeometry {
  const shape = kit.bake(`resident ${[animal, hat, glasses, pyjamas, thing].join(' ')}`, () => {
    const h = new Heap(kit);
    const fur = furOf(animal);
    const cloth = PYJAMA_LOOKS[pyjamas];
    h.round(cloth.base, [0, -0.47, 0], [0.38, 0.25, 0.2]);
    if (pyjamas === 'stripes')
      for (const [y, w] of [
        [-0.29, 0.29],
        [-0.41, 0.385],
      ] as const)
        h.round(cloth.mark, [0, y, 0.005], [w, 0.03, 0.205]);
    else
      for (const [x, y] of [
        [-0.24, -0.34],
        [-0.1, -0.31],
        [-0.17, -0.45],
        [-0.03, -0.43],
        [0.09, -0.33],
      ] as const) {
        const z = 0.2 * Math.sqrt(Math.max(0.05, 1 - (x / 0.38) ** 2 - ((y + 0.47) / 0.25) ** 2));
        if (pyjamas === 'dots') h.speck(cloth.mark, [x, y, z + 0.008], [0.042, 0.042, 0.03]);
        else
          for (const turn of [0, Math.PI / 2]) {
            const ray = new Mesh(kit.sparkle, kit.mat(cloth.mark));
            ray.position.set(x, y, z + 0.015);
            ray.rotation.z = turn;
            ray.scale.set(0.024, 0.075, 0.03);
            h.root.add(ray);
          }
      }
    h.round(fur.fur, [0, 0.03, 0.03], [0.3, 0.25, 0.22]);
    ears(h, animal);
    const front = 0.24;
    if (animal === 'frog') {
      for (const side of [-1, 1]) {
        h.ball(fur.fur, [side * 0.15, 0.24, 0.06], 0.105);
        h.ball('#ffffff', [side * 0.15, 0.245, 0.13], [0.066, 0.066, 0.05]);
        h.speck(INK, [side * 0.148, 0.245, 0.178], [0.036, 0.04, 0.02]);
      }
      for (let n = -4; n <= 4; n++)
        h.speck('#1f3a1a', [n * 0.036, -0.09 + n * n * 0.0035, 0.235 - n * n * 0.0035], 0.018);
    } else {
      if (animal === 'fox')
        for (const side of [-1, 1])
          h.ball(fur.light, [side * 0.17, -0.07, 0.13], [0.12, 0.11, 0.1]);
      h.ball(fur.light, [0, -0.08, 0.2], [0.13, 0.1, 0.09]);
      h.ball(animal === 'bunny' ? '#e0708c' : INK, [0, -0.035, 0.285], [0.045, 0.033, 0.025]);
      if (animal === 'cat')
        for (const side of [-1, 1])
          for (const up of [-1, 1])
            h.rod(
              INK,
              [side * 0.12, -0.08 + up * 0.016, 0.26],
              [side * 0.33, -0.075 + up * 0.04, 0.2],
              0.008,
            );
      for (const side of [-1, 1]) {
        h.speck(INK, [side * 0.13, 0.065, front - 0.012], [0.043, 0.048, 0.025]);
        h.speck('#ffffff', [side * 0.13 + 0.014, 0.082, front + 0.012], 0.014);
      }
    }
    if (glasses) {
      const y = animal === 'frog' ? 0.245 : 0.065;
      const x = animal === 'frog' ? 0.15 : 0.13;
      const ring = kit.shape('glasses', () => new TorusGeometry(0.098, 0.017, 6, 18));
      for (const side of [-1, 1]) {
        const one = new Mesh(ring, kit.mat(INK));
        one.position.set(side * x, y, front + 0.03);
        h.root.add(one);
        h.rod(INK, [side * (x + 0.09), y, front + 0.02], [side * 0.29, y + 0.02, 0.08], 0.013);
      }
      h.rod(INK, [-x + 0.09, y, front + 0.03], [x - 0.09, y, front + 0.03], 0.015);
    }
    if (hat === 'crown') {
      const y = 0.25;
      h.rod(GOLD, [0, y, 0.03], [0, y + 0.1, 0.03], 0.17, 0.18);
      for (let n = 0; n < 7; n++) {
        const a = (n / 7) * Math.PI * 2 + Math.PI / 2;
        const [x, z] = [Math.cos(a) * 0.15, 0.03 + Math.sin(a) * 0.15];
        h.cone(GOLD, [x, y + 0.16, z], 0.06, 0.15);
        h.speck('#fff3b0', [x * 1.05, y + 0.24, z], 0.024);
      }
      h.speck(CAP, [0, y + 0.05, 0.21], 0.032);
      for (const side of [-1, 1]) h.speck('#4a90d9', [side * 0.12, y + 0.05, 0.165], 0.026);
    } else if (hat === 'cap') {
      h.round(CAP, [0, 0.26, 0.02], [0.2, 0.17, 0.18]);
      h.rod(CAP, [0.03, 0.38, 0.02], [0.24, 0.36, 0.05], 0.13, 0.07);
      h.rod(CAP_DARK, [0.24, 0.36, 0.05], [0.35, 0.22, 0.08], 0.07, 0.035);
      h.ball('#ffffff', [0.36, 0.19, 0.09], 0.062);
      h.round('#ffffff', [0, 0.225, 0.03], [0.225, 0.052, 0.21]);
    }
    held(h, kit, thing);
    return h.root;
  }).geometry;
  // Nothing of them hangs out below the sill.
  const position = shape.getAttribute('position');
  for (let n = 0; n < position.count; n++) if (position.getY(n) < SILL) position.setY(n, SILL);
  return shape;
}
function ears(h: Heap, animal: Resident['animal']) {
  const fur = furOf(animal);
  for (const side of [-1, 1])
    if (fur.ears === 'long') {
      h.round(fur.fur, [side * 0.17, 0.36, 0], [0.08, 0.2, 0.05], [0, 0, side * -0.24]);
      h.ball(fur.dark, [side * 0.17, 0.36, 0.035], [0.038, 0.14, 0.025], [0, 0, side * -0.24]);
    } else if (fur.ears === 'round') {
      h.ball(fur.fur, [side * 0.23, 0.21, 0], [0.1, 0.1, 0.06]);
      h.ball(fur.dark, [side * 0.23, 0.21, 0.045], [0.055, 0.055, 0.03]);
    } else if (fur.ears === 'pointy') {
      h.cone(fur.fur, [side * 0.21, 0.25, 0], 0.11, 0.26, [0, 0, side * -0.32]);
      h.cone(fur.dark, [side * 0.212, 0.235, 0.05], 0.065, 0.17, [0, 0, side * -0.32]);
    }
}
/** What somebody holds, in the hand on the right of the picture. */
function held(h: Heap, kit: Kit, thing: Resident['thing']) {
  const [x, y, z] = [0.27, -0.29, 0.24];
  if (thing === 'teddy') {
    const bear = '#b9763f';
    h.ball(bear, [x, y + 0.02, z], [0.12, 0.115, 0.08]);
    h.ball(bear, [x, y - 0.14, z - 0.02], [0.1, 0.09, 0.07]);
    for (const side of [-1, 1]) {
      h.ball(bear, [x + side * 0.09, y + 0.115, z], 0.05);
      h.speck(INK, [x + side * 0.045, y + 0.05, z + 0.075], 0.017);
    }
    h.ball('#f2d3a8', [x, y - 0.02, z + 0.06], [0.05, 0.04, 0.035]);
    h.speck(INK, [x, y - 0.005, z + 0.098], 0.015);
  } else if (thing === 'mug') {
    h.rod('#ffffff', [x - 0.02, y - 0.14, z], [x - 0.02, y + 0.1, z], 0.1, 0.12);
    h.rod('#4a90d9', [x - 0.02, y - 0.04, z], [x - 0.02, y + 0.03, z], 0.112, 0.118);
    h.rod('#5a3220', [x - 0.02, y + 0.09, z], [x - 0.02, y + 0.105, z], 0.1);
    const handle = new Mesh(
      kit.shape('mug handle', () => new TorusGeometry(0.06, 0.02, 6, 14)),
      kit.mat('#ffffff'),
    );
    handle.position.set(x + 0.11, y - 0.01, z);
    h.root.add(handle);
  } else {
    for (const side of [-1, 1]) {
      const page = (color: string, w: number, high: number, out: number) => {
        const mesh = new Mesh(
          kit.shape('unit box', () => new PlaneGeometry(1, 1)),
          kit.mat(color),
        );
        mesh.position.set(x + (side * w) / 2, y + 0.02, z + out + 0.02);
        mesh.rotation.set(0, side * -0.35, side * 0.16);
        mesh.scale.set(w, high, 1);
        h.root.add(mesh);
      };
      page('#d1345b', 0.23, 0.27, 0);
      page('#ffffff', 0.195, 0.215, 0.012);
    }
    h.rod('#a3123a', [x, y - 0.13, z + 0.02], [x, y + 0.12, z + 0.02], 0.016);
  }
}

// ---- The house -------------------------------------------------------------------------------------------

/** The house for so many windows: a wall with floors, a crooked roof with shingles, a chimney. */
export const makeHouse = (kit: Kit, at: Layout, wall: string): Mesh =>
  kit.bake(
    `house ${at.cols} ${at.floors} ${at.floor.toFixed(3)} ${at.ridge.toFixed(3)} ${wall}`,
    () => {
      const h = new Heap(kit);
      const half = at.cols / 2 + WALL;
      const box = (color: string, x: number, y: number, z: number, w: number, high: number) =>
        h.slab(color, w, high, { top: 0, thick: 0.6, radius: 0.05, bevel: 0.02 }) &&
        stand(h, x, y, z);
      box(wall, 0, (at.top + at.ground) / 2, -0.72, half * 2, at.top - at.ground);
      // The stone foot, and a beam between two floors.
      box('#9a93a8', 0, at.ground + BASE * 0.3, -0.66, half * 2 + 0.12, BASE * 0.6);
      if (!at.tiny)
        for (let n = 1; n < at.floors; n++)
          h.rod(
            '#7a4d3a',
            [-half, -at.top + n * at.floor, 0],
            [half, -at.top + n * at.floor, 0],
            0.03,
          );
      for (const side of [-1, 1])
        h.rod('#7a4d3a', [side * half, at.ground, -0.02], [side * half, at.top, -0.02], 0.06);
      roof(h, at, half);
      const { x } = chimneyAt(at);
      h.slab('#a85a4a', 0.4, 0.62, { top: 0, thick: 0.35, radius: 0.03, bevel: 0.01 });
      stand(h, x, at.ridge, -0.75);
      h.slab('#c67a62', 0.5, 0.12, { top: 0, thick: 0.42, radius: 0.03, bevel: 0.01 });
      stand(h, x, at.ridge + 0.3, -0.78);
      return h.root;
    },
  );
/** Slabs lie flat; the last one stands up here, its back at `z`. */
function stand(h: Heap, x: number, y: number, z: number) {
  const mesh = h.root.children.at(-1)!;
  mesh.rotation.set(0, 0, 0);
  mesh.position.set(x, y, z);
}
/** Rows of round shingles, each a little shorter than the one below and lying over it. */
function roof(h: Heap, at: Layout, half: number) {
  const high = at.ridge - at.top;
  const rows = Math.max(3, Math.round(high / 0.2));
  const step = (high - 0.14) / rows;
  const wide = 0.33;
  for (let row = 0; row <= rows; row++) {
    const share = row / rows;
    const reach = half + EAVES + (at.cols * 0.3 - half - EAVES) * share;
    const middle = LEAN * share * share;
    // The lowest row ends above the windows of the top floor.
    const y = at.top + 0.14 + row * step;
    const z = 0.16 - share * 0.14;
    const count = Math.max(2, Math.round((reach * 2) / wide));
    const each = (reach * 2) / count;
    for (let n = 0; n < count; n++)
      h.ball(
        (n * 2 + row) % 5 > 1 ? ROOF : ROOF_LIGHT,
        [middle - reach + (n + 0.5) * each, y, z],
        [each * 0.53, step * 0.95, 0.05],
        [-0.5, 0, 0],
      );
    // What is behind them, so no gap shows the sky.
    h.rod(
      ROOF,
      [middle - reach + 0.1, y, z - 0.18],
      [middle + reach - 0.1, y, z - 0.18],
      step * 0.7,
    );
  }
  const [end, y] = [at.cols * 0.3, at.ridge];
  h.rod(ROOF_LIGHT, [LEAN - end, y, 0], [LEAN + end, y, 0], 0.075);
}

export const makeMoon = (kit: Kit): Mesh =>
  kit.bake('moon', () => {
    const h = new Heap(kit);
    h.round('#fff3c0', [0, 0, 0], [1, 1, 0.3]);
    for (const [x, y, r] of [
      [-0.35, 0.3, 0.2],
      [0.3, -0.2, 0.26],
      [-0.2, -0.45, 0.13],
      [0.42, 0.4, 0.1],
    ] as const)
      h.round('#efdc9c', [x, y, 0.2], [r, r, 0.1]);
    return h.root;
  });
/** The moon of an upside-down night has a face, so everybody sees which way up it is. */
export const makeFaceMoon = (kit: Kit, odd: boolean): Mesh =>
  kit.bake(`face moon ${odd}`, () => {
    const h = new Heap(kit);
    h.round(odd ? ODD_MOON : TRUE_MOON, [0, 0, 0], [1, 1, 0.4]);
    for (const side of [-1, 1]) {
      h.speck(INK, [side * 0.36, 0.2, 0.36], [0.12, 0.17, 0.06]);
      h.speck('#ffffff', [side * 0.36 + 0.04, 0.27, 0.42], 0.045);
      h.ball(odd ? '#e0508c' : '#ffc27a', [side * 0.6, -0.12, 0.28], [0.15, 0.11, 0.06]);
    }
    for (let n = -4; n <= 4; n++) h.speck(INK, [n * 0.085, -0.42 + n * n * 0.014, 0.35], 0.055);
    return h.root;
  });
export const makeSun = (kit: Kit): Mesh =>
  kit.bake('sun', () => {
    const h = new Heap(kit);
    h.round('#ffd84a', [0, 0, 0], [1, 1, 0.3]);
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      h.cone('#ffb938', [Math.cos(a) * 1.34, Math.sin(a) * 1.34, 0], 0.17, 0.42, [
        0,
        0,
        a - Math.PI / 2,
      ]);
    }
    return h.root;
  });
/** Hills with sleeping cottages and fir trees behind the house. */
export const makeLand = (kit: Kit): Mesh =>
  kit.bake('night land', () => {
    const h = new Heap(kit);
    for (const [color, x, y, z, w, up] of [
      ['#33456f', -13, -2.4, -19, 11, 5],
      ['#3a4c78', 4, -3, -20, 12, 4.8],
      ['#33456f', 17, -2.6, -19, 11, 5.4],
      ['#2c5364', -7, -2.6, -13, 9, 3.5],
      ['#294d5e', 9, -2.9, -13, 10, 3.8],
      ['#2c5364', -22, -2.6, -13, 9, 4],
      ['#294d5e', 25, -2.6, -13, 9, 3.5],
    ] as const)
      h.round(color, [x, y, z], [w, up, 3]);
    for (const [x, y, s] of [
      [-10.5, 0.7, 1],
      [-9.4, 0.8, 1.3],
      [-4.4, 0.6, 1.1],
      [6.3, 0.6, 1.2],
      [12.4, 0.7, 1.3],
      [13.5, 0.4, 1],
    ] as const)
      for (const n of [0, 1, 2])
        h.cone(
          n % 2 ? '#24505a' : '#1f4650',
          [x, y + n * 0.55 * s, -10.5],
          (0.72 - n * 0.17) * s,
          0.95 * s,
        );
    return h.root;
  });
export const makeBush = (kit: Kit, n: number): Mesh =>
  kit.bake(`night bush ${n % 2}`, () => {
    const h = new Heap(kit);
    const [dark, light] = n % 2 ? ['#2a6a52', '#35805f'] : ['#2f7358', '#3d8a66'];
    h.ball(dark!, [-0.26, 0.17, 0], [0.3, 0.26, 0.24]);
    h.ball(light!, [0.06, 0.27, 0.05], [0.34, 0.33, 0.27]);
    h.ball(dark!, [0.36, 0.15, 0], [0.26, 0.23, 0.22]);
    for (const [x, y] of [
      [-0.3, 0.3],
      [0, 0.44],
      [0.2, 0.26],
      [0.4, 0.25],
    ] as const)
      h.speck(n % 2 ? '#ffd1e6' : '#fff3c0', [x, y, 0.26], 0.04);
    return h.root;
  });

// ---- Flora and the magpie --------------------------------------------------------------------------------

/** Flora the bat, one unit from wing to wing; the wings turn round her shoulders. */
export interface Bat {
  readonly root: Group;
  readonly wings: readonly Group[];
  readonly book: Group;
}
export function makeFlora(kit: Kit): Bat {
  const root = new Group();
  root.add(
    kit.bake('flora', () => {
      const h = new Heap(kit);
      h.round(BAT, [0, 0, 0], [0.19, 0.19, 0.15]);
      h.ball(BAT_LIGHT, [0, -0.07, 0.07], [0.12, 0.11, 0.09]);
      for (const side of [-1, 1]) {
        h.cone(BAT, [side * 0.11, 0.22, 0], 0.065, 0.2, [0, 0, side * -0.25]);
        h.cone(BAT_LIGHT, [side * 0.112, 0.205, 0.03], 0.036, 0.12, [0, 0, side * -0.25]);
        h.ball('#ffffff', [side * 0.068, 0.04, 0.12], [0.055, 0.058, 0.035]);
        h.speck(INK, [side * 0.058, 0.04, 0.152], [0.029, 0.032, 0.014]);
        h.speck('#ffffff', [side * 0.025, -0.06, 0.152], [0.011, 0.02, 0.01]);
        h.ball(BAT_DARK, [side * 0.07, -0.2, 0.03], [0.035, 0.03, 0.05]);
      }
      for (let n = -2; n <= 2; n++) h.speck(INK, [n * 0.018, -0.045 + n * n * 0.004, 0.158], 0.009);
      return h.root;
    }),
  );
  const wings = [-1, 1].map((side) => {
    const pivot = new Group();
    pivot.position.set(side * 0.14, 0.03, -0.02);
    pivot.add(
      kit.bake(`bat wing ${side}`, () => {
        const h = new Heap(kit);
        for (const [x, y, w, high] of [
          [0.09, 0, 0.11, 0.13],
          [0.21, 0.02, 0.1, 0.14],
          [0.32, 0.03, 0.07, 0.12],
        ] as const)
          h.ball(BAT_DARK, [side * x, y, 0], [w, high, 0.018]);
        h.rod(BAT, [0, 0.05, 0.01], [side * 0.18, 0.15, 0.01], 0.022, 0.018);
        h.rod(BAT, [side * 0.18, 0.15, 0.01], [side * 0.37, 0.12, 0.01], 0.018, 0.008);
        return h.root;
      }),
    );
    root.add(pivot);
    return pivot;
  });
  const book = new Group();
  book.position.set(0, -0.16, 0.2);
  root.add(book);
  return { root, wings, book };
}
/** Her open book, in the colour of its cover. */
export const makeBook = (kit: Kit, story: number): Mesh =>
  kit.bake(`book ${story}`, () => {
    const h = new Heap(kit);
    const { cover } = STORIES[story - 1]!;
    for (const side of [-1, 1])
      for (const [color, w, high, z] of [
        [cover, 0.19, 0.25, 0],
        [CREAM, 0.17, 0.215, 0.012],
      ] as const) {
        const mesh = new Mesh(
          kit.shape('unit box', () => new PlaneGeometry(1, 1)),
          kit.mat(color),
        );
        mesh.position.set((side * w) / 2, 0, z);
        mesh.rotation.y = side * -0.3;
        mesh.scale.set(w, high, 1);
        h.root.add(mesh);
      }
    h.rod(cover, [0, -0.12, -0.01], [0, 0.12, -0.01], 0.014);
    return h.root;
  });
/** The magpie, sitting sideways with its long tail. */
export const makeMagpie = (kit: Kit): Mesh =>
  kit.bake('magpie', () => {
    const h = new Heap(kit);
    const black = '#23264a';
    h.round(black, [0, 0.24, 0], [0.2, 0.17, 0.15], [0, 0, 0.4]);
    h.ball('#ffffff', [-0.05, 0.19, 0.05], [0.14, 0.11, 0.12], [0, 0, 0.4]);
    h.round(black, [-0.13, 0.43, 0.02], [0.125, 0.12, 0.115]);
    h.cone('#5b6072', [-0.29, 0.42, 0.03], 0.038, 0.14, [0, 0, Math.PI / 2 + 0.1]);
    for (const z of [-0.06, 0.1]) {
      h.ball('#ffffff', [-0.17, 0.46, z + 0.02], [0.036, 0.04, 0.03]);
      h.speck(INK, [-0.186, 0.46, z + 0.044], [0.018, 0.022, 0.014]);
    }
    h.ball('#3d6fd0', [0.09, 0.27, 0.11], [0.15, 0.085, 0.05], [0, 0, -0.5]);
    h.rod(black, [0.14, 0.2, 0], [0.48, 0.02, 0], 0.055, 0.025);
    for (const x of [-0.05, 0.05]) h.rod('#5b6072', [x, 0.1, 0.03], [x, 0, 0.05], 0.014);
    return h.root;
  });
