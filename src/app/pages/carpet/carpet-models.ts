import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  type MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import { knotColor, woolsOf, type DesignId } from './carpet-designs';
import type { Hole, Patch } from './carpet-tasks';

const WOOD = '#9a6338';
const DARK = '#6b4226';
const BRASS = '#f2c14e';

// ---- The wool -----------------------------------------------------------------------------------

/** Share of the picture's width that is fringe, on each side, in knots. */
export const FRINGE = 0.55;

/** A whole carpet as a picture, every knot a little pillow; fringes down both sides. */
export function carpetTexture(
  design: DesignId,
  { strips, knots }: Patch,
  { holes = [], thread = true }: { holes?: readonly Hole[]; thread?: boolean } = {},
): CanvasTexture {
  const k = Math.max(12, Math.min(40, Math.floor(1500 / strips)));
  const side = Math.round(FRINGE * k);
  const canvas = document.createElement('canvas');
  canvas.width = strips * k + side * 2;
  canvas.height = knots * k;
  const g = canvas.getContext('2d');
  if (g) {
    const { height, width } = canvas;
    g.lineCap = 'round';
    g.strokeStyle = woolsOf(design)[2]!;
    const strands = Math.max(3, Math.round(k / 7));
    g.lineWidth = (k / strands) * 0.5;
    for (let r = 0; r < knots * strands; r++) {
      const y = ((r + 0.5) * k) / strands;
      for (const [from, to] of [
        [side, k * 0.1],
        [width - side, width - k * 0.1],
      ] as const) {
        g.beginPath();
        g.moveTo(from, y);
        g.lineTo(to, y + (r % 2 ? 1 : -1) * k * 0.05);
        g.stroke();
      }
    }
    for (let c = 0; c < strips; c++)
      for (let r = 0; r < knots; r++) {
        const x = side + c * k;
        const y = r * k;
        g.fillStyle = knotColor(design, c, r, strips, knots);
        g.fillRect(x, y, k, k);
        // Light from above on every knot, and a groove round it: they can be counted.
        const shine = g.createLinearGradient(0, y, 0, y + k);
        shine.addColorStop(0, '#ffffff4d');
        shine.addColorStop(0.5, '#ffffff00');
        shine.addColorStop(1, '#1b103033');
        g.fillStyle = shine;
        g.fillRect(x, y, k, k);
        g.strokeStyle = '#1b103055';
        g.lineWidth = Math.max(1, k * 0.07);
        g.strokeRect(x, y, k, k);
      }
    // A golden thread after every tenth strip.
    for (let c = 10; thread && c < strips; c += 10) {
      g.fillStyle = '#5a3a10';
      g.fillRect(side + c * k - k * 0.13, 0, k * 0.26, height);
      g.fillStyle = '#ffe9a0';
      g.fillRect(side + c * k - k * 0.08, 0, k * 0.16, height);
    }
    // The world shows through where the wool is gone, with a few bitten threads round it.
    for (const { c, r, strips: across, knots: down } of holes) {
      const [x, y, w, h] = [side + c * k, r * k, across * k, down * k];
      g.clearRect(x, y, w, h);
      g.lineWidth = k * 0.2;
      g.strokeStyle = '#1b1030';
      g.strokeRect(x, y, w, h);
      g.lineWidth = k * 0.09;
      g.strokeStyle = woolsOf(design)[2]!;
      for (let n = 0; n < (across + down) * 6; n++) {
        const s = (n + 0.5) / 6 / (across + down);
        const over = s * (across + down) - across;
        const deep = k * (0.12 + 0.16 * Math.abs(Math.sin(n * 2.3)));
        g.beginPath();
        if (over < 0) {
          const at = x + w + over * k;
          g.moveTo(at, y);
          g.lineTo(at + k * 0.05, y + deep);
          g.moveTo(at, y + h);
          g.lineTo(at - k * 0.05, y + h - deep);
        } else {
          g.moveTo(x, y + over * k);
          g.lineTo(x + deep, y + over * k);
          g.moveTo(x + w, y + over * k);
          g.lineTo(x + w - deep, y + over * k);
        }
        g.stroke();
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const ROWS = 9;
/** Columns of a piece of cloth: enough to wave, never more than needed. */
const columnsFor = (strips: number) => Math.max(3, Math.min(22, Math.ceil(strips * 1.2)));

/**
 * Some strips of a carpet as cloth, from (0, 0) at its top left corner down to (width, -height).
 * `rest` keeps where every point hangs in calm air.
 */
export function clothGeometry(
  { c, r, strips, knots }: Readonly<Record<'c' | 'r' | 'strips' | 'knots', number>>,
  whole: { readonly strips: number; readonly knots: number },
  size: { readonly width: number; readonly height: number },
): BufferGeometry {
  const all = whole.strips + FRINGE * 2;
  const step = size.width / strips;
  const inside = columnsFor(strips);
  /** Every column: where it is, and where in the picture. */
  const columns: [x: number, u: number][] = [];
  /** Between these columns there is nothing: the fringe starts sharply at the edge of the wool. */
  const seams = new Set<number>();
  // Folded is not cut: only the ends of the whole carpet have fringes.
  if (c === 0) {
    columns.push([-FRINGE * step, 0], [0, FRINGE / all]);
    seams.add(1);
  }
  for (let n = 0; n <= inside; n++) {
    const s = (n / inside) * strips;
    columns.push([s * step, (FRINGE + c + s) / all]);
  }
  if (c + strips === whole.strips) {
    seams.add(columns.length - 1);
    columns.push([size.width, 1 - FRINGE / all], [size.width + FRINGE * step, 1]);
  }
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const wide = columns.length;
  for (let row = 0; row <= ROWS; row++)
    for (const [x, u] of columns) {
      positions.push(x, (-row / ROWS) * size.height, 0);
      uvs.push(u, 1 - (r + (row / ROWS) * knots) / whole.knots);
    }
  for (let row = 0; row < ROWS; row++)
    for (let n = 0; n < wide - 1; n++) {
      if (seams.has(n)) continue;
      const a = row * wide + n;
      indices.push(a, a + wide, a + 1, a + 1, a + wide, a + wide + 1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.userData['rest'] = new Float32Array(positions);
  return geometry;
}

export interface Weather {
  /** How strongly the wind moves the cloth, and in which moment. */
  readonly wind: number;
  readonly t: number;
  /** 0 to 1: the lower corners hang down, after a slip. */
  readonly droop: number;
  /** 0 hangs from the beam; 1 flies free, and waves from end to end. */
  readonly free: number;
}
/** Moves the cloth. `at` is where its top left corner is on the whole carpet, so pieces agree. */
export function wave(
  geometry: BufferGeometry,
  at: { readonly x: number; readonly y: number },
  whole: { readonly width: number; readonly height: number },
  { wind, t, droop, free }: Weather,
) {
  const rest = geometry.userData['rest'] as Float32Array;
  const position = geometry.getAttribute('position');
  const reach = Math.min(whole.width, whole.height);
  for (let n = 0; n < position.count; n++) {
    const x = rest[n * 3]!;
    const y = rest[n * 3 + 1]!;
    const across = (at.x + x) / whole.width;
    const down = (at.y - y) / whole.height;
    const hangs = 0.12 + 0.88 * down;
    const swing =
      Math.sin(across * 9 - t * 2.1) * 0.6 + Math.sin(across * 4 + down * 3 - t * 1.3) * 0.4;
    const flap = Math.sin(across * 7 - t * 7) * 0.75 + Math.sin(across * 3 - t * 4 + 1) * 0.25;
    const z = (swing * hangs * (1 - free) + flap * free * 1.5) * wind * reach * 0.05;
    const corner = (Math.abs(across - 0.5) * 2) ** 3 * down;
    position.setXYZ(
      n,
      x - Math.sign(across - 0.5) * corner * droop * reach * 0.12,
      y - corner * droop * reach * 0.16,
      z + corner * droop * reach * 0.3,
    );
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

// ---- The city, the frame, the lantern and Nella ------------------------------------------------------

/** One tower, 1 tall from its foot to the tip of its roof, with a half width of `half`. */
export function makeTower(kit: Kit, half: number, roof: number, special: boolean): Mesh {
  const key = `tower ${half.toFixed(3)} ${roof} ${special}`;
  return kit.bake(key, () => {
    const root = new Group();
    const stone = kit.mat(special ? '#b9a5ec' : roof ? '#a08fdc' : '#b39adf');
    const trim = kit.mat(special ? BRASS : '#dccff6');
    const tiles = kit.mat(special ? '#f0699b' : roof ? '#5a49a5' : '#7a4fa8');
    const wall = 0.74;
    const part = (mesh: Mesh) => root.add(mesh);
    part(kit.rod(stone, new Vector3(0, -0.4, 0), new Vector3(0, wall, 0), half * 1.2, half));
    for (const y of [0.24, wall]) part(kit.can(trim, half * (1.2 - y * 0.05), 0.022, 0, y, 0));
    const tip = kit.cone;
    const cap = new Mesh(tip, tiles);
    cap.scale.set(half * 1.45, 1 - wall, half * 1.45);
    cap.position.y = wall + (1 - wall) / 2;
    if (roof === 1) {
      // An onion instead of a hat.
      part(kit.blob(tiles, half * 1.15, 0.085, half * 1.15, 0, wall + 0.07, 0));
      cap.scale.set(half * 0.8, 0.17, half * 0.8);
      cap.position.y = 0.91;
    }
    part(cap);
    part(kit.blob(trim, half * 0.14, half * 0.14, half * 0.14, 0, 1, 0));
    if (roof === 2)
      for (const side of [-1, 1]) {
        const x = side * half * 1.35;
        part(
          kit.rod(stone, new Vector3(x, 0.2, 0), new Vector3(x, 0.5, 0), half * 0.4, half * 0.4),
        );
        const hat = new Mesh(tip, tiles);
        hat.scale.set(half * 0.62, 0.16, half * 0.62);
        hat.position.set(x, 0.58, 0);
        part(hat);
      }
    return root;
  });
}

/** The windows of a tower and the big one its lantern stands in, as one flat shape. */
export function windowShape(half: number): ShapeGeometry {
  const arch = (x: number, y: number, w: number, h: number) => {
    const shape = new Shape();
    shape.moveTo(x - w, y);
    shape.lineTo(x + w, y);
    shape.lineTo(x + w, y + h);
    shape.absarc(x, y + h, w, 0, Math.PI);
    shape.closePath();
    return shape;
  };
  return new ShapeGeometry(
    [
      arch(0, 0.56, half * 0.42, 0.065),
      arch(-half * 0.36, 0.33, half * 0.2, 0.05),
      arch(half * 0.36, 0.4, half * 0.2, 0.05),
      arch(-half * 0.3, 0.1, half * 0.2, 0.05),
    ],
    8,
  );
}

/** Beam, posts and a floor to stand on, in units of the world. `x` are the posts. */
export function makeFrame(
  kit: Kit,
  at: {
    readonly left: number;
    readonly right: number;
    readonly beam: number;
    readonly deck: number;
    readonly unit: number;
  },
): Mesh {
  const { left, right, beam, deck, unit } = at;
  const key = `frame ${[left, right, beam, deck, unit].map((n) => n.toFixed(2)).join(' ')}`;
  return kit.bake(key, () => {
    const root = new Group();
    const wood = kit.mat(WOOD);
    const dark = kit.mat(DARK);
    const brass = kit.mat(BRASS);
    for (const x of [left, right]) {
      root.add(
        kit.rod(dark, new Vector3(x, deck, 0), new Vector3(x, beam + unit * 0.42, 0), unit * 0.14),
        kit.can(wood, unit * 0.26, unit * 0.2, x, deck + unit * 0.1, 0),
        kit.can(wood, unit * 0.21, unit * 0.12, x, beam - unit * 0.32, 0),
        kit.blob(brass, unit * 0.17, unit * 0.17, unit * 0.17, x, beam + unit * 0.5, 0),
      );
    }
    const over = unit * 0.45;
    root.add(
      kit.rod(
        wood,
        new Vector3(left - over, beam, unit * 0.12),
        new Vector3(right + over, beam, unit * 0.12),
        unit * 0.15,
      ),
    );
    for (const x of [left - over, right + over])
      root.add(kit.blob(brass, unit * 0.12, unit * 0.2, unit * 0.2, x, beam, unit * 0.12));
    return root;
  });
}

/** The lantern: `glass` glows, `flame` stands on the candle, which burns down. */
export interface Lantern {
  readonly root: Group;
  readonly glass: Mesh;
  readonly candle: Mesh;
  readonly flame: Mesh;
}
/** About 1 tall, its foot at (0, 0). */
export function makeLantern(kit: Kit): Lantern {
  const root = new Group();
  root.add(
    kit.bake('lantern', () => {
      const parts = new Group();
      const metal = kit.mat('#5d3a7e');
      const brass = kit.mat(BRASS);
      parts.add(
        kit.can(metal, 0.34, 0.1, 0, 0.05, 0),
        kit.can(brass, 0.28, 0.05, 0, 0.12, 0),
        kit.can(brass, 0.3, 0.05, 0, 0.7, 0),
      );
      for (let n = 0; n < 4; n++) {
        const angle = (n / 4) * Math.PI * 2 + Math.PI / 4;
        const [x, z] = [Math.cos(angle) * 0.27, Math.sin(angle) * 0.27];
        parts.add(kit.rod(metal, new Vector3(x, 0.1, z), new Vector3(x, 0.7, z), 0.025));
      }
      const hat = new Mesh(kit.cone, metal);
      hat.scale.set(0.38, 0.28, 0.38);
      hat.position.y = 0.86;
      const ring = new Mesh(new TorusGeometry(0.08, 0.022, 8, 16), brass);
      ring.position.y = 1.05;
      parts.add(hat, ring);
      return parts;
    }),
  );
  const candle = kit.can(kit.mat('#fff6df', { emissive: '#7a5a20' }), 0.1, 1, 0, 0.2, 0);
  const flame = kit.blob(
    kit.mat('#ffb02e', { emissive: '#ff8a1e', emissiveIntensity: 1.6 }),
    0.06,
    0.11,
    0.06,
    0,
    0.5,
    0.02,
  );
  const glass = kit.can(
    kit.mat('#ffe9a8', {
      transparent: true,
      opacity: 0.32,
      emissive: '#ffc545',
      emissiveIntensity: 0.6,
      depthWrite: false,
    }),
    0.25,
    0.55,
    0,
    0.42,
    0,
  );
  root.add(candle, flame, glass);
  return { root, glass, candle, flame };
}

/** Nella: about 1 tall, her feet at (0, 0), looking at us. The wings flap round her back. */
export interface Moth {
  readonly root: Group;
  readonly head: Group;
  readonly wings: readonly [Group, Group];
}
export function makeMoth(kit: Kit): Moth {
  const root = new Group();
  const fur = kit.mat('#fff4e0');
  const ink = kit.mat('#2b2350', { roughness: 0.25 });
  root.add(
    kit.bake('moth-body', () => {
      const parts = new Group();
      const ring = kit.mat('#e6c79c');
      parts.add(kit.blob(fur, 0.17, 0.24, 0.16, 0, 0.25, 0));
      for (const y of [0.17, 0.27]) parts.add(kit.blob(ring, 0.172, 0.022, 0.162, 0, y, 0));
      // A ruff of fluff, and two small feet.
      for (let n = 0; n < 9; n++) {
        const angle = (n / 9) * Math.PI * 2;
        parts.add(
          kit.blob(
            kit.mat('#ffffff'),
            0.075,
            0.065,
            0.075,
            Math.cos(angle) * 0.15,
            0.44,
            Math.sin(angle) * 0.13,
          ),
        );
      }
      for (const side of [-1, 1])
        parts.add(kit.blob(kit.mat('#8a5f3a'), 0.05, 0.03, 0.07, side * 0.08, 0.02, 0.05));
      return parts;
    }),
  );
  const head = new Group();
  head.position.y = 0.6;
  head.add(
    kit.bake('moth-head', () => {
      const parts = new Group();
      parts.add(kit.blob(fur, 0.21, 0.19, 0.18));
      const horn = kit.mat('#8a5f3a');
      for (const side of [-1, 1]) {
        const bend = new Vector3(side * 0.12, 0.3, 0.02);
        const tip = new Vector3(side * 0.27, 0.34, 0.04);
        parts.add(
          kit.rod(horn, new Vector3(side * 0.07, 0.15, 0), bend, 0.016),
          kit.rod(horn, bend, tip, 0.016, 0.01),
          kit.blob(kit.mat('#f4b8d6'), 0.045, 0.045, 0.045, tip.x, tip.y, tip.z),
          kit.blob(kit.mat('#f8a9b4'), 0.04, 0.03, 0.02, side * 0.14, -0.05, 0.145),
        );
      }
      parts.add(kit.blob(kit.mat('#c9646f'), 0.035, 0.02, 0.02, 0, -0.08, 0.17));
      return parts;
    }),
  );
  for (const side of [-1, 1])
    head.add(
      kit.blob(ink, 0.058, 0.07, 0.04, side * 0.085, 0.015, 0.155),
      kit.blob(kit.mat('#ffffff'), 0.02, 0.022, 0.012, side * 0.07, 0.045, 0.192),
    );
  root.add(head);
  const wing = (side: number) => {
    const hinge = new Group();
    hinge.position.set(side * 0.05, 0.38, -0.1);
    const blade = (key: string, points: readonly (readonly [number, number])[], color: string) => {
      const mesh = new Mesh(
        kit.shape(key, () => {
          const shape = new Shape();
          shape.moveTo(0, 0);
          const [a, b, c] = points as [[number, number], [number, number], [number, number]];
          shape.bezierCurveTo(...a, ...b, ...c);
          shape.bezierCurveTo(c[0] * 1.05, c[1] - 0.3, 0.2, -0.12, 0, 0);
          return new ShapeGeometry(shape, 12);
        }),
        kit.mat(color, { side: DoubleSide }),
      );
      mesh.scale.x = side;
      return mesh;
    };
    const upper = blade(
      'moth-upper',
      [
        [0.1, 0.4],
        [0.42, 0.62],
        [0.62, 0.42],
      ],
      '#c9a4ee',
    );
    const lower = blade(
      'moth-lower',
      [
        [0.2, 0.02],
        [0.4, -0.02],
        [0.44, -0.12],
      ],
      '#f4b8d6',
    );
    lower.position.set(0, -0.05, -0.012);
    const dot = kit.can(kit.mat('#ffe9a8'), 0.075, 0.012, side * 0.42, 0.3, 0.008);
    dot.rotation.x = Math.PI / 2;
    hinge.add(upper, lower, dot);
    root.add(hinge);
    return hinge;
  };
  return { root, head, wings: [wing(-1), wing(1)] };
}

/** What is still rolled up: a thick roll standing on its end, 1 tall and 1 across. */
export function makeRoll(kit: Kit, design: DesignId): Mesh {
  return kit.bake(`roll ${design}`, () => {
    const root = new Group();
    const wool = woolsOf(design);
    const mats: MeshStandardMaterial[] = wool.map((color) => kit.mat(color));
    root.add(kit.can(mats[0]!, 0.5, 1));
    for (const [y, color, wide] of [
      [0.36, 3, 0.1],
      [0.18, 1, 0.12],
      [0, 2, 0.05],
      [-0.18, 1, 0.12],
      [-0.36, 3, 0.1],
    ] as const)
      root.add(kit.can(mats[color]!, 0.505, wide, 0, y, 0));
    root.add(kit.can(kit.mat(BRASS), 0.52, 0.035, 0, 0.28, 0));
    root.add(kit.can(kit.mat(BRASS), 0.52, 0.035, 0, -0.28, 0));
    return root;
  });
}
