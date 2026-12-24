import {
  CanvasTexture,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import type { Kit } from '../../shared/three/toy-kit';
import type { Art } from './calendar-art';
import type { Season } from './calendar-dates';
import { WHEEL } from './calendar-layout';

const HALF_TURN = Math.PI / 2;

/** The drawings of `calendar-art` as pictures for the 3D world, each printed once. */
export class Prints {
  private readonly made = new Map<string, MeshBasicMaterial>();

  /** A sticker has a white rim; a picture is printed on a lit wall, `aspect` times as wide. */
  of(
    key: string,
    art: Art,
    kind: 'sticker' | 'picture' = 'sticker',
    aspect = 1,
  ): MeshBasicMaterial {
    const wide = Math.max(0.5, Math.min(2.5, Math.round(aspect * 10) / 10));
    const name = `${kind}-${key}-${wide}`;
    let material = this.made.get(name);
    if (!material) {
      material = new MeshBasicMaterial({
        map: print(art, kind, wide),
        transparent: kind === 'sticker',
        toneMapped: false,
        alphaTest: kind === 'sticker' ? 0.02 : 0,
      });
      this.made.set(name, material);
    }
    return material;
  }

  dispose() {
    for (const material of this.made.values()) {
      material.map?.dispose();
      material.dispose();
    }
    this.made.clear();
  }
}

function print(art: Art, kind: 'sticker' | 'picture', aspect: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(256 * aspect);
  canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.lineCap = c.lineJoin = 'round';
  if (kind === 'picture') {
    const glow = c.createRadialGradient(
      canvas.width / 2,
      120,
      10,
      canvas.width / 2,
      128,
      180 * Math.max(1, aspect),
    );
    glow.addColorStop(0, '#fff3c4');
    glow.addColorStop(1, '#f0b35a');
    c.fillStyle = glow;
    c.fillRect(0, 0, canvas.width, 256);
  }
  // The drawings are 64 units wide and high.
  const scale = (kind === 'picture' ? 3.1 : 3.4) * Math.min(1, aspect);
  c.setTransform(scale, 0, 0, scale, canvas.width / 2 - 32 * scale, 128 - 32 * scale);
  const paths = art.map((part) => ({ ...part, path: new Path2D(part.d) }));
  if (kind === 'sticker') {
    c.strokeStyle = c.fillStyle = '#ffffff';
    for (const { path, line, width = 0 } of paths) {
      c.lineWidth = (line ? width : 0) + 6;
      c.stroke(path);
    }
  }
  for (const { path, fill, line, width = 1, hole } of paths) {
    if (fill) {
      c.fillStyle = fill;
      c.fill(path, hole ? 'evenodd' : 'nonzero');
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = width;
      c.stroke(path);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}

/** A block with soft edges, stretched to its size: walls, beams, signs. */
export function block(
  kit: Kit,
  color: string,
  [x, y, z]: readonly [number, number, number],
  [w, h, d]: readonly [number, number, number],
): Mesh {
  const shape = kit.shape('calendar-block', () => new RoundedBoxGeometry(1, 1, 1, 2, 0.045));
  const mesh = new Mesh(shape, kit.mat(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const baked = (kit: Kit, key: string, build: (p: SoftParts) => void): Mesh => {
  const mesh = kit.bake(key, () => {
    const p = new SoftParts(kit);
    build(p);
    return p.group;
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

const tint = (color: string, by: number): string => {
  const mix = (at: number) => {
    const value = parseInt(color.slice(at, at + 2), 16);
    const to = by > 0 ? 255 : 0;
    return Math.round(value + (to - value) * Math.abs(by))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${mix(1)}${mix(3)}${mix(5)}`;
};

/** A little wooden door, one unit square, hinged at x = 0 and closed over z = 0. */
export function buildDoor(kit: Kit, color: string): Mesh {
  return baked(kit, `door-${color}`, (p) => {
    p.block(color, [0.5, 0, 0.05], [1, 1, 0.1], undefined, 0.045);
    p.block(tint(color, 0.62), [0.5, 0, 0.095], [0.8, 0.8, 0.035], undefined, 0.017);
    p.ball('#ffc93c', [0.915, -0.1, 0.13], [0.045, 0.045, 0.045]);
    for (const y of [-0.3, 0.3]) p.block('#c9a24a', [0.03, y, 0.1], [0.1, 0.09, 0.04]);
  });
}

/** One shutter of a window: half a unit wide, hinged at x = 0; `side` says where it opens to. */
export function buildShutter(kit: Kit, color: string, side: -1 | 1): Mesh {
  return baked(kit, `shutter-${color}-${side}`, (p) => {
    const x = -side * 0.25;
    p.block(color, [x, 0, 0.04], [0.49, 0.98, 0.08], undefined, 0.03);
    p.block(tint(color, 0.35), [x, 0.24, 0.08], [0.35, 0.36, 0.03], undefined, 0.015);
    p.block(tint(color, 0.35), [x, -0.24, 0.08], [0.35, 0.36, 0.03], undefined, 0.015);
    for (const y of [0.12, 0.24, 0.36, -0.12, -0.24, -0.36])
      p.block(tint(color, -0.12), [x, y, 0.097], [0.3, 0.025, 0.012]);
    p.ball('#ffc93c', [-side * 0.45, 0, 0.1], [0.028, 0.045, 0.028]);
  });
}

/** What frames a window, one unit square: a trim round it and a sill with flowers. */
export function buildCasing(kit: Kit): Mesh {
  return baked(kit, 'casing', (p) => {
    p.block('#fffaf0', [0, 0, -0.01], [1.09, 1.12, 0.07], undefined, 0.03);
    p.block('#5b3b26', [0, 0, 0.02], [0.99, 0.99, 0.03], undefined, 0.01);
    p.block('#a8703c', [0, -0.56, 0.1], [1.14, 0.09, 0.24], undefined, 0.03);
  });
}

/** A golden frame round a door of one unit: here is today, here is the window that is asked. */
export function buildGoldFrame(kit: Kit): Mesh {
  return baked(kit, 'gold-frame', (p) => {
    for (const side of [-1, 1]) {
      p.block('#ffc21a', [side * 0.55, 0, 0.09], [0.1, 1.2, 0.16], undefined, 0.04);
      p.block('#ffc21a', [0, side * 0.55, 0.09], [1.2, 0.1, 0.16], undefined, 0.04);
      for (const up of [-1, 1]) p.ball('#ffe27a', [side * 0.55, up * 0.55, 0.13], 0.085);
    }
  });
}

/** Snow, petals or leaves over a number that nobody can read any more. */
export function buildPuff(kit: Kit, color: string): Mesh {
  return baked(kit, `puff-${color}`, (p) => {
    p.ball(color, [0, 0.04, 0], [0.24, 0.19, 0.07]);
    p.ball(color, [-0.2, -0.05, 0], [0.18, 0.13, 0.06]);
    p.ball(color, [0.2, -0.05, 0], [0.18, 0.13, 0.06]);
    p.ball(color, [0.02, -0.1, 0.01], [0.2, 0.11, 0.06]);
  });
}

/** A chalk cross in the corner of a door that has been tried. */
export function buildCross(kit: Kit): Mesh {
  const mesh = baked(kit, 'cross', (p) => {
    for (const side of [-1, 1])
      p.block('#a3293d', [0, 0, 0], [0.3, 0.06, 0.03], [0, 0, (side * Math.PI) / 4], 0.014);
  });
  mesh.castShadow = false;
  return mesh;
}

// ---- The wheel of the week, radius 1, its face at z = 0 --------------------------------------------

export function buildWheel(kit: Kit): Mesh {
  return baked(kit, 'wheel', (p) => {
    p.can('#fff1d2', [0, 0, -0.06], 0.93, 0.1, [HALF_TURN, 0, 0]);
    p.ring('#b0703c', [0, 0, -0.03], 0.935, 0.05);
    p.ring('#e0a866', [0, 0, 0.005], 0.935, 0.022);
    p.ring('#e9c78e', [0, 0, -0.005], WHEEL.ring, 0.028);
    for (let nr = 0; nr < 7; nr++) {
      const turn = ((nr + 0.5) / 7) * Math.PI * 2;
      const [x, y] = [Math.sin(turn), Math.cos(turn)];
      p.rod('#c98d4e', [x * 0.34, y * 0.34, -0.005], [x * 0.9, y * 0.9, -0.005], 0.02);
      // An arrow at the rim: the week goes round this way.
      const far = 0.815;
      const [tx, ty] = [Math.cos(turn), -Math.sin(turn)];
      for (const side of [-1, 1])
        p.rod(
          '#e2436b',
          [x * far + tx * 0.045, y * far + ty * 0.045, 0.03],
          [x * (far + side * 0.05) - tx * 0.03, y * (far + side * 0.05) - ty * 0.03, 0.03],
          0.013,
        );
    }
    p.can('#ffd98a', [0, 0, 0], WHEEL.hub, 0.05, [HALF_TURN, 0, 0]);
    p.ring('#c98d4e', [0, 0, 0.02], WHEEL.hub, 0.03);
  });
}
/** The lamps round the rim; they shine while the golden key works. */
export function buildBulbs(kit: Kit, lit: boolean): Mesh {
  const mesh = baked(kit, `bulbs-${lit}`, (p) => {
    for (let nr = 0; nr < 21; nr++) {
      const turn = ((nr + 0.5) / 21) * Math.PI * 2;
      p.ball(
        lit ? '#fff2a0' : ['#f28aa0', '#8fc3ea', '#a9d59a'][nr % 3]!,
        [Math.sin(turn) * 0.935, Math.cos(turn) * 0.935, 0.035],
        0.024,
      );
    }
  });
  mesh.castShadow = false;
  return mesh;
}
/** Two legs in the shape of an A, `height` radii high, standing behind the wheel. */
export function buildLegs(kit: Kit, height: number): Mesh {
  return baked(kit, `legs-${height.toFixed(2)}`, (p) => {
    for (const side of [-1, 1]) {
      p.rod('#a8703c', [0, 0, -0.2], [side * 0.62, -height, -0.16], 0.06, 0.07);
      p.block('#8f5a30', [side * 0.62, -height + 0.03, -0.1], [0.26, 0.08, 0.36]);
    }
    p.rod('#a8703c', [-0.42, -height * 0.7, -0.17], [0.42, -height * 0.7, -0.17], 0.035);
  });
}
/** A cushion in the hub for Tilo, one unit wide. */
export function buildCushion(kit: Kit): Mesh {
  return baked(kit, 'cushion', (p) => {
    p.ball('#e2557c', [0, 0, 0], [0.5, 0.11, 0.3]);
    for (const side of [-1, 1]) p.ball('#ffcb3d', [side * 0.49, 0, 0.02], 0.05);
  });
}

// ---- The house --------------------------------------------------------------------------------------

export interface HouseSize {
  readonly x: number;
  readonly bottom: number;
  readonly top: number;
  readonly width: number;
  readonly roof: number;
  /** The heights of the beams between the rows of windows. */
  readonly beams: readonly number[];
}

/** The tall house: a timbered wall, a roof of round tiles, two dormers and a chimney. */
export function buildHouse(kit: Kit, { x, bottom, top, width, roof, beams }: HouseSize): Group {
  const root = new Group();
  const high = top - bottom;
  const middle = (top + bottom) / 2;
  root.add(block(kit, '#fdf0d5', [x, middle, -0.6], [width, high, 1.1]));
  const wood = '#a8703c';
  for (const side of [-1, 1])
    root.add(block(kit, wood, [x + side * (width / 2 - 0.05), middle, -0.06], [0.2, high, 0.2]));
  for (const y of [bottom + 0.06, ...beams, top - 0.02])
    root.add(block(kit, wood, [x, y, -0.05], [width + 0.05, 0.1, 0.16]));
  root.add(block(kit, '#b9b2a6', [x, bottom + 0.02, -0.3], [width + 0.3, 0.16, 1]));

  const rows = Math.max(3, Math.round(roof / 0.3));
  const out = Math.min(0.32, width * 0.05);
  const tile = kit.shape('calendar-tile', () => new RoundedBoxGeometry(1, 1, 1, 2, 0.2));
  const reds = ['#d1543f', '#c24835', '#db6a4c'] as const;
  for (let row = 0; row < rows; row++) {
    const share = row / rows;
    const half = (width / 2 + out) * (1 - share * 0.3);
    const count = Math.round((half * 2) / 0.42);
    const step = (half * 2) / count;
    for (let nr = 0; nr < count; nr++) {
      const mesh = new Mesh(tile, kit.mat(reds[(nr * 2 + row) % 3]!));
      mesh.position.set(
        x - half + (nr + 0.5) * step,
        top + (row + 0.42) * (roof / rows),
        0.16 - share * 0.75,
      );
      mesh.scale.set(step * 1.02, (roof / rows) * 1.45, 0.1);
      mesh.rotation.x = -0.42;
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
  root.add(
    block(
      kit,
      '#8f3b2c',
      [x, top + roof * 0.98, -0.62],
      [(width + out * 2) * 0.71, roof * 0.12, 0.24],
    ),
  );

  const chimney = baked(kit, 'chimney', (p) => {
    p.block('#b5654a', [0, 0.35, 0], [0.5, 0.9, 0.42], undefined, 0.04);
    p.block('#e8d9c0', [0, 0.82, 0], [0.62, 0.12, 0.54], undefined, 0.04);
    for (const [bx, by] of [
      [-0.12, 0.5],
      [0.14, 0.3],
      [-0.1, 0.1],
    ] as const)
      p.block('#cf8264', [bx, by, 0.21], [0.2, 0.08, 0.02]);
  });
  chimney.scale.setScalar(Math.min(1, roof * 0.72));
  chimney.position.set(x + width * 0.29, top + roof * 0.5, -0.55);
  root.add(chimney);

  const dormer = () =>
    baked(kit, 'dormer', (p) => {
      p.block('#fdf0d5', [0, 0.3, 0], [0.8, 0.62, 0.5], undefined, 0.04);
      p.can('#5b3b26', [0, 0.34, 0.25], 0.23, 0.04, [HALF_TURN, 0, 0]);
      p.can('#ffe08a', [0, 0.34, 0.262], 0.19, 0.03, [HALF_TURN, 0, 0]);
      p.block('#a8703c', [0, 0.34, 0.285], [0.38, 0.03, 0.02]);
      p.block('#a8703c', [0, 0.34, 0.285], [0.03, 0.38, 0.02]);
      p.block('#c24835', [-0.24, 0.72, 0.03], [0.64, 0.1, 0.66], [0, 0, 0.62], 0.04);
      p.block('#c24835', [0.24, 0.72, 0.03], [0.64, 0.1, 0.66], [0, 0, -0.62], 0.04);
    });
  const size = Math.min(1.1, roof * 0.78);
  for (const side of width > 6 ? [-1, 1] : [-0.4]) {
    const one = dormer();
    one.scale.setScalar(size);
    one.position.set(x + side * width * 0.16, top + roof * 0.12, 0.1);
    root.add(one);
  }
  return root;
}

// ---- Round the house ------------------------------------------------------------------------------

/** What grows or lies in front, by season; about one unit wide. */
export function buildTuft(kit: Kit, season: Season): Mesh {
  return baked(kit, `tuft-${season}`, (p) => {
    if (season === 'winter') {
      p.ball('#ffffff', [0, 0.04, 0], [0.42, 0.13, 0.26]);
      p.ball('#ffffff', [0.3, 0.02, 0.08], [0.26, 0.09, 0.18]);
      p.ball('#e6f0fa', [-0.3, 0.02, 0.06], [0.22, 0.08, 0.16]);
      return;
    }
    if (season === 'autumn') {
      const leaves = ['#e0762c', '#f0b04a', '#c94f2a', '#d99a2e'] as const;
      for (let nr = 0; nr < 13; nr++)
        p.ball(
          leaves[nr % 4]!,
          [
            Math.sin(nr * 2.4) * (0.08 + nr * 0.026),
            0.05 + (nr % 3) * 0.035,
            Math.cos(nr * 2.4) * 0.16,
          ],
          [0.1, 0.03, 0.075],
          [0.3, nr, 0.25],
        );
      p.ball('#e8752a', [0.34, 0.13, 0.05], [0.16, 0.13, 0.15]);
      p.rod('#5c8a35', [0.34, 0.24, 0.05], [0.37, 0.32, 0.05], 0.022);
      return;
    }
    const heads =
      season === 'spring' ? ['#f58ab0', '#ffffff', '#ffd447'] : ['#ffb81f', '#e8472c', '#7f9cf0'];
    for (let nr = 0; nr < 6; nr++) {
      const x = -0.4 + nr * 0.16;
      const y = 0.22 + (nr % 3) * 0.07;
      const z = (nr % 2) * 0.14 - 0.06;
      p.rod('#4f9d3f', [x, 0, z], [x + 0.02, y, z], 0.016);
      p.ball('#4f9d3f', [x + 0.05, y * 0.4, z], [0.06, 0.022, 0.03], [0, 0, 0.7]);
      p.ball(heads[nr % 3]!, [x + 0.02, y + 0.02, z], [0.075, 0.07, 0.06]);
      p.ball(season === 'spring' ? '#fff4b8' : '#7a4a26', [x + 0.02, y + 0.03, z + 0.05], 0.028);
    }
  });
}

/** What lies along the top of a month's frame: snow, blossom, sunflowers or leaves. */
export function buildGarland(kit: Kit, season: Season): Mesh {
  return baked(kit, `garland-${season}`, (p) => {
    for (let nr = 0; nr < 15; nr++) {
      const x = -0.5 + (nr + 0.5) / 15;
      const up = (nr % 2) * 0.006;
      if (season === 'winter') {
        p.ball('#ffffff', [x, up, 0], [0.05, 0.02 + (nr % 3) * 0.004, 0.034]);
        if (nr % 3 === 1) p.cone('#d9ecfb', [x, -0.034, 0.03], 0.007, 0.04, [Math.PI, 0, 0]);
        continue;
      }
      const leaf = season === 'autumn' ? ['#d9612a', '#f0b04a', '#b8452a'][nr % 3]! : '#5aa648';
      p.ball(leaf, [x, up, 0], [0.034, 0.015, 0.022], [0, 0, nr % 2 ? 0.5 : -0.5]);
      if (nr % 2 || season === 'autumn') {
        if (season === 'autumn' && nr % 4 === 1) p.ball('#a3293d', [x, up + 0.008, 0.02], 0.011);
        continue;
      }
      const petal = season === 'spring' ? '#fbb5cf' : '#ffbe2e';
      for (let one = 0; one < 5; one++) {
        const turn = (one / 5) * Math.PI * 2;
        p.ball(
          petal,
          [x + Math.sin(turn) * 0.013, up + 0.006 + Math.cos(turn) * 0.013, 0.022],
          [0.0105, 0.0105, 0.006],
        );
      }
      p.ball(season === 'spring' ? '#ffe27a' : '#7a4a26', [x, up + 0.006, 0.03], 0.0085);
    }
  });
}
