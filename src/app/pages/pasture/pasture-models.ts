import {
  BoxGeometry,
  ConeGeometry,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Shape,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three';
import { Kit } from '../../shared/three/toy-kit';
import { brookBank, LEAN } from './pasture-layout';

export { Kit };

/** The colours of the hillside, for the 3D world and the flat scene alike. */
export const LAND = {
  hill: '#bcd382',
  hillDark: '#a3c06c',
  hillLight: '#d3e29b',
  sod: ['#55b24a', '#6cc458'],
  sodDark: ['#3f9438', '#52a844'],
  turf: '#7a4f2c',
  soil: '#93623c',
  soilDark: '#74482a',
  soilLight: '#ab7a4e',
  lawn: '#62bd52',
  lawnStripe: '#58b14a',
  wood: '#f2cf98',
  woodDark: '#c98f4e',
  woodEdge: '#8a5a2b',
  peg: '#fff4d8',
  water: '#5cc3ec',
  waterLight: '#a6e4fa',
  sand: '#ecd9a6',
  rock: '#a6afba',
  rockDark: '#87919e',
  trunk: '#8a5e3b',
  leaves: '#3f9c55',
  leavesLight: '#69bd5f',
  cloud: '#ffffff',
} as const;

/** Straight up on a slope: every standing thing leans this way. */
export const UP = new Vector3(0, Math.cos(LEAN), -Math.sin(LEAN));

/** A flat slab with round corners, its bottom on the ground. */
function slabGeometry(wide: number, deep: number, high: number, round: number): BufferGeometry {
  const x = wide / 2;
  const z = deep / 2;
  const bevel = Math.min(high * 0.45, 0.04);
  const r = Math.max(0.01, round - bevel);
  const [w, d] = [x - bevel, z - bevel];
  const shape = new Shape();
  shape.moveTo(-w + r, -d);
  shape.lineTo(w - r, -d);
  shape.quadraticCurveTo(w, -d, w, -d + r);
  shape.lineTo(w, d - r);
  shape.quadraticCurveTo(w, d, w - r, d);
  shape.lineTo(-w + r, d);
  shape.quadraticCurveTo(-w, d, -w, d - r);
  shape.lineTo(-w, -d + r);
  shape.quadraticCurveTo(-w, -d, -w + r, -d);
  const geometry = new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, high - bevel * 2),
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 5,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel, 0);
  return geometry;
}
const slab = (
  kit: Kit,
  color: string,
  [wide, deep, high]: readonly [number, number, number],
  round: number,
  y = 0,
): Mesh => {
  const mesh = new Mesh(slabGeometry(wide, deep, high, round), kit.mat(color));
  mesh.position.y = y;
  return mesh;
};

/** The same "random" number for the same place, so a tile always looks the same. */
export const noise = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A tuft of grass: three blades leaning apart, straight up on the slope. */
function tuft(kit: Kit, color: string, x: number, z: number, y: number, size: number): Object3D {
  const root = new Group();
  for (const [n, turn] of [-0.45, 0.05, 0.5].entries()) {
    const blade = new Mesh(kit.cone, kit.mat(color));
    blade.scale.set(0.028 * size, 0.17 * size * (n === 1 ? 1.2 : 1), 0.02 * size);
    blade.position.set((n - 1) * 0.035 * size, 0.07 * size, 0);
    blade.rotation.z = -turn;
    root.add(blade);
  }
  root.position.set(x, y, z);
  root.rotation.x = -LEAN;
  return root;
}
/** A petal: a few pixels wide and there are hundreds of them, so of the plain ball. */
function speck(kit: Kit, color: string, r: number, high: number, x: number, y: number, z: number) {
  const mesh = new Mesh(kit.smallBall, kit.mat(color));
  mesh.scale.set(r, high, r);
  mesh.position.set(x, y, z);
  return mesh;
}
function blossom(kit: Kit, color: string, x: number, z: number, y: number): Object3D {
  const root = new Group();
  for (let n = 0; n < 5; n++) {
    const angle = (n / 5) * Math.PI * 2;
    root.add(speck(kit, color, 0.036, 0.016, Math.cos(angle) * 0.045, 0, Math.sin(angle) * 0.045));
  }
  root.add(speck(kit, '#ffcf3f', 0.03, 0.026, 0, 0.008, 0));
  root.position.set(x, y, z);
  return root;
}

const SOD_HIGH = 0.13;
const FLOWERS = ['#ffffff', '#ff9cc0', '#ffe066', '#b9a2f5'];
export const SOD_LOOKS = 5;
/** One tile of grass on its turf. Two greens in turn, so tiles can be told apart and counted. */
export function makeSod(kit: Kit, shade: 0 | 1, look: number): Mesh {
  return kit.bake(`sod-${shade}-${look}`, () => {
    const group = new Group();
    group.add(
      slab(kit, LAND.turf, [0.9, 0.9, 0.08], 0.13),
      slab(kit, LAND.sodDark[shade], [0.95, 0.95, 0.055], 0.16, 0.045),
      slab(kit, LAND.sod[shade], [0.9, 0.9, 0.05], 0.15, SOD_HIGH - 0.05),
    );
    const blade = shade ? '#8bd76c' : '#74c95f';
    for (let n = 0; n < 5; n++) {
      const seed = look * 17 + n * 5 + shade * 3;
      group.add(
        tuft(
          kit,
          n % 2 ? blade : LAND.sodDark[shade],
          (noise(seed) - 0.5) * 0.72,
          (noise(seed + 1) - 0.5) * 0.7,
          SOD_HIGH,
          0.75 + noise(seed + 2) * 0.5,
        ),
      );
    }
    if (look % 5 !== 4)
      for (let n = 0; n < (look % 2 ? 2 : 1); n++)
        group.add(
          blossom(
            kit,
            FLOWERS[(look + n) % FLOWERS.length],
            (noise(look * 7 + n + 90) - 0.5) * 0.6,
            (noise(look * 5 + n + 70) - 0.5) * 0.6,
            SOD_HIGH + 0.015,
          ),
        );
    return group;
  });
}
export const SOD_TOP = SOD_HIGH;

/** A slab with three corners: the half of a tile whose back left corner is missing. */
function wedgeGeometry(size: number, high: number): BufferGeometry {
  const half = size / 2;
  const bevel = Math.min(high * 0.45, 0.03);
  // The long side runs exactly through the middle, so it is plain that this is half a tile.
  const near = half - bevel;
  const gap = bevel * 1.42;
  const shape = new Shape();
  shape.moveTo(near, near - gap);
  shape.lineTo(near, -near);
  shape.lineTo(-near + gap, -near);
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, high - bevel * 2),
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel, 0);
  return geometry;
}
/** Half a tile of grass; `corner` is the one that is missing, clockwise from the back left. */
export function makeHalfSod(kit: Kit, shade: 0 | 1, corner: 0 | 1 | 2 | 3): Mesh {
  return kit.bake(`half-${shade}-${corner}`, () => {
    const group = new Group();
    const turf = new Group();
    turf.rotation.y = -corner * (Math.PI / 2);
    for (const [color, size, high, y] of [
      [LAND.turf, 0.9, 0.08, 0],
      [LAND.sodDark[shade], 0.95, 0.055, 0.045],
      [LAND.sod[shade], 0.9, 0.05, SOD_HIGH - 0.05],
    ] as const) {
      const mesh = new Mesh(wedgeGeometry(size, high), kit.mat(color));
      mesh.position.y = y;
      turf.add(mesh);
    }
    group.add(turf);
    // Its blades stand up straight, whichever way the tile is turned.
    const [x, z] = [[1, 1] as const, [-1, 1] as const, [-1, -1] as const, [1, -1] as const][corner];
    for (const [dx, dz] of [
      [0.3, 0.02],
      [0.02, 0.3],
      [0.28, 0.3],
    ])
      group.add(tuft(kit, shade ? '#8bd76c' : '#74c95f', x * dx, z * dz, SOD_HIGH, 0.9));
    return group;
  });
}

export const LAWN_LOOKS = 6;
/**
 * A tile of a mown lawn: it joins the next one without a seam, so nothing is left to count. The
 * odd blade and daisy lies anywhere on it, more here and none there.
 */
export function makeLawn(kit: Kit, look: number): Mesh {
  return kit.bake(`lawn-${look}`, () => {
    const group = new Group();
    const top = new Mesh(kit.plane, kit.mat(LAND.lawn));
    top.rotation.x = -Math.PI / 2;
    top.position.y = SOD_HIGH;
    top.scale.setScalar(1.002);
    const edge = new Mesh(
      new BoxGeometry(1.002, SOD_HIGH - 0.004, 1.002),
      kit.mat(LAND.sodDark[0]),
    );
    edge.position.y = (SOD_HIGH - 0.004) / 2;
    group.add(edge, top);
    for (let n = 0; n < look; n++) {
      const x = (noise(look * 31 + n * 3) - 0.5) * 0.86;
      const z = (noise(look * 23 + n * 7) - 0.5) * 0.8;
      group.add(
        n === 2
          ? blossom(kit, '#ffffff', x, z, SOD_HIGH + 0.012)
          : tuft(kit, n % 2 ? LAND.sodDark[0] : '#74c95f', x, z, SOD_HIGH, 0.7),
      );
    }
    return group;
  });
}

/** A patch of bare, crumbly earth, a little lower than the hill. */
export function makeSoil(kit: Kit, of: number): Mesh {
  const look = Math.abs(Math.round(of)) % 4;
  return kit.bake(`soil-${look}`, () => {
    const group = new Group();
    group.add(
      slab(kit, LAND.soilDark, [0.97, 0.97, 0.035], 0.13),
      slab(kit, LAND.soil, [0.9, 0.9, 0.03], 0.12, 0.018),
    );
    // Crumbs and clods, no two patches alike.
    for (let n = 0; n < 11; n++) {
      const size = 0.022 + noise(look * 13 + n) * 0.034;
      const tone = [LAND.soilLight, LAND.soilDark, LAND.soilLight, '#d6b088'][n % 4];
      group.add(
        kit.blob(
          kit.mat(tone),
          size * 1.25,
          size * 0.6,
          size,
          (noise(look * 7 + n * 3) - 0.5) * 0.74,
          0.047,
          (noise(look * 5 + n * 11 + 2) - 0.5) * 0.74,
        ),
      );
    }
    return group;
  });
}

export const FENCE_HIGH = 0.36;
/**
 * One piece of fence, as long as one side of a tile: four pickets on two rails. It ends short of
 * the corners, so the pieces stay apart and can be counted. Runs along x, stands along y.
 */
export function makePanel(kit: Kit): Mesh {
  return kit.bake('panel', () => {
    const group = new Group();
    const box = (color: string, w: number, h: number, d: number, x: number, y: number, z = 0) => {
      const mesh = kit.can(kit.mat(color), 0.5, 1, x, y, z);
      mesh.scale.set(w / 2, h, d / 2);
      return mesh;
    };
    for (const y of [0.11, 0.24]) {
      const rail = kit.rod(
        kit.mat(LAND.woodDark),
        new Vector3(-0.42, y, -0.012),
        new Vector3(0.42, y, -0.012),
        0.024,
      );
      group.add(rail);
    }
    for (let n = 0; n < 4; n++) {
      const x = (n - 1.5) * 0.225;
      const high = FENCE_HIGH - (n % 3 === 0 ? 0 : 0.03);
      group.add(box(LAND.wood, 0.115, high - 0.06, 0.055, x, (high - 0.06) / 2, 0.016));
      const tip = new Mesh(kit.cone, kit.mat(LAND.wood));
      tip.scale.set(0.0575, 0.07, 0.0275);
      tip.position.set(x, high - 0.025, 0.016);
      group.add(tip);
    }
    return group;
  });
}
/** Turns a piece along its side, standing straight up on the slope. */
export function placePanel(mesh: Mesh, x: number, y: number, z: number, across: boolean, size = 1) {
  const along = across ? new Vector3(1, 0, 0) : new Vector3(0, 0, -1);
  const face = across ? new Vector3(0, Math.sin(LEAN), Math.cos(LEAN)) : new Vector3(1, 0, 0);
  mesh.matrixAutoUpdate = false;
  mesh.matrix
    .makeBasis(along, UP, face)
    .scale(new Vector3(1, size, 1))
    .setPosition(x, y, z);
  mesh.matrixWorldNeedsUpdate = true;
}
/** A piece of fence from corner to corner of a tile, a little longer than the others. */
export function placeSlant(mesh: Mesh, x: number, y: number, z: number, corner: number) {
  const along = new Vector3(1, 0, corner % 2 ? 1 : -1).normalize();
  mesh.matrixAutoUpdate = false;
  mesh.matrix
    .makeBasis(along, UP, new Vector3().crossVectors(along, UP).normalize())
    .scale(new Vector3(1.32, 1, 1))
    .setPosition(x, y, z);
  mesh.matrixWorldNeedsUpdate = true;
}
/** Sets the height of a piece that is already placed, 0 to 1 and a little over. */
export const growPanel = (() => {
  const grown = new Matrix4();
  return (mesh: Mesh, at: Matrix4, size: number) => {
    mesh.matrix.copy(at).multiply(grown.makeScale(0.6 + 0.4 * Math.min(1, size), size, 1));
    mesh.matrixWorldNeedsUpdate = true;
  };
})();

/** A piece of the old stone wall, as long as a tile: big stones in two rows, moss on top. */
export const WALL_LOOKS = 3;
export function makeWall(kit: Kit, look: number): Mesh {
  return kit.bake(`wall-${look % WALL_LOOKS}`, () => {
    const group = new Group();
    const tones = [LAND.rock, LAND.rockDark, '#bcc4ce', '#98a2ae'];
    const back = new Mesh(new BoxGeometry(1.02, 0.36, 0.1), kit.mat('#6f7884'));
    back.position.set(0, 0.18, -0.04);
    group.add(back);
    let n = look * 5;
    for (const [y, high, cuts] of [
      [0.1, 0.12, [-0.5, -0.12, 0.2, 0.5]],
      [0.29, 0.11, [-0.5, -0.27, 0.06, 0.5]],
    ] as const)
      for (let at = 1; at < cuts.length; at++) {
        const [a, b] = [cuts[at - 1], cuts[at]];
        n++;
        group.add(
          kit.blob(
            kit.mat(tones[n % tones.length]),
            (b - a) * 0.52,
            high * (0.92 + noise(n) * 0.16),
            0.13,
            (a + b) / 2,
            y,
            0,
          ),
        );
      }
    for (const [x, wide] of [
      [-0.28 + noise(look) * 0.2, 0.16],
      [0.26 - noise(look + 4) * 0.2, 0.12],
    ])
      group.add(kit.blob(kit.mat('#7cb65a'), wide, 0.045, 0.1, x, 0.4, 0.01));
    return group;
  });
}
/** Puts a piece of wall on its side, straight up on the slope like the fence. */
export function placeWall(mesh: Mesh, x: number, z: number) {
  placePanel(mesh, x, 0, z, true);
}

/** The brook through the middle of a plot: a channel of water with a sandy edge, `long` in tiles. */
export function makeBrook(kit: Kit, long: number, line: 'up' | 'across'): Group {
  const root = new Group();
  const band = (name: string, half: number, more: number, high: number) =>
    kit.shape(`${name}-${line}-${long}`, () => {
      const points = brookBank(long, half, more).map(([side, along]) =>
        line === 'up' ? new Vector2(side, -along) : new Vector2(along, -side),
      );
      return new ExtrudeGeometry(new Shape(points), {
        depth: high,
        bevelEnabled: false,
      }).rotateX(-Math.PI / 2);
    });
  const shore = new Mesh(band('shore', 0.17, 0.21, SOD_HIGH + 0.02), kit.mat(LAND.sand));
  shore.receiveShadow = true;
  const water = new Mesh(
    band('brook', 0.115, 0.15, 0.02),
    kit.mat(LAND.water, { roughness: 0.12, metalness: 0.05 }),
  );
  water.position.y = SOD_HIGH + 0.015;
  const shine = new Mesh(band('shine', 0.022, 0.02, 0.01), kit.mat(LAND.waterLight));
  shine.position.set(line === 'up' ? -0.035 : 0, SOD_HIGH + 0.03, line === 'up' ? 0 : -0.035);
  root.add(shore, water, shine);
  return root;
}

/** A peg with a bright head: the fence turns or goes on here. */
export function makePeg(kit: Kit): Mesh {
  return kit.bake('peg', () => {
    const group = new Group();
    group.add(
      kit.can(kit.mat(LAND.woodEdge), 0.03, 0.16, 0, 0.08, 0),
      kit.blob(kit.mat(LAND.peg), 0.062, 0.062, 0.062, 0, 0.18, 0),
    );
    group.rotation.x = -LEAN;
    return group;
  });
}

/** The pond: water in a rim of sand, over one tile or two. `wide` and `deep` in tiles. */
export function makePond(kit: Kit, wide: number, deep: number): Group {
  const root = new Group();
  const shore = kit.bake(`pond-${wide}-${deep}`, () => {
    const group = new Group();
    group.add(slab(kit, LAND.sand, [wide - 0.04, deep - 0.04, 0.08], 0.34));
    const reeds = [
      [-wide / 2 + 0.2, -deep / 2 + 0.2],
      [-wide / 2 + 0.29, -deep / 2 + 0.16],
      [wide / 2 - 0.2, -deep / 2 + 0.24],
    ];
    for (const [n, [x, z]] of reeds.entries()) {
      const reed = new Group();
      const high = 0.34 + (n % 2) * 0.1;
      reed.add(
        kit.can(kit.mat('#5d9a48'), 0.012, high, 0, high / 2, 0),
        kit.blob(kit.mat('#7a4b26'), 0.026, 0.075, 0.026, 0, high, 0),
      );
      reed.position.set(x, 0.05, z);
      reed.rotation.x = -LEAN;
      group.add(reed);
    }
    return group;
  });
  shore.castShadow = shore.receiveShadow = true;
  const water = new Mesh(
    kit.shape(`water-${wide}-${deep}`, () => slabGeometry(wide - 0.2, deep - 0.2, 0.03, 0.28)),
    kit.mat(LAND.water, { roughness: 0.12, metalness: 0.05 }),
  );
  water.position.y = 0.065;
  water.receiveShadow = true;
  const leaf = kit.bake('lily', () => {
    const group = new Group();
    group.add(
      kit.blob(kit.mat('#4fae57'), 0.13, 0.014, 0.11, 0, 0, 0),
      kit.blob(kit.mat('#ffb3cf'), 0.05, 0.04, 0.05, 0.02, 0.03, 0),
      kit.blob(kit.mat('#fff2b0'), 0.022, 0.03, 0.022, 0.02, 0.06, 0),
    );
    return group;
  });
  leaf.position.set(wide * 0.18, 0.105, deep * 0.14);
  root.add(shore, water, leaf);
  return root;
}
/** A ring of light on the water, for a dragon that drinks. */
export const ringGeometry = (kit: Kit): BufferGeometry =>
  kit.shape('ripple', () => new TorusGeometry(1, 0.05, 5, 28).rotateX(Math.PI / 2));

/** A mossy rock, in the middle of its patch. */
export function makeRock(kit: Kit): Mesh {
  return kit.bake('rock', () => {
    const group = new Group();
    const stone = (
      color: string,
      size: readonly [number, number, number],
      x: number,
      y: number,
      z: number,
      turn: number,
    ) => {
      const mesh = new Mesh(
        new IcosahedronGeometry(1, 1).toNonIndexed(),
        kit.mat(color, { flatShading: true }),
      );
      mesh.geometry.computeVertexNormals();
      mesh.scale.set(...size);
      mesh.position.set(x, y, z);
      mesh.rotation.set(0.2, turn, 0.1);
      return mesh;
    };
    group.add(
      stone(LAND.rock, [0.34, 0.33, 0.28], -0.04, 0.2, 0, 0.4),
      stone(LAND.rockDark, [0.2, 0.17, 0.18], 0.24, 0.1, 0.12, 1.3),
      stone('#bcc4ce', [0.13, 0.11, 0.12], -0.3, 0.07, 0.18, 2.2),
      kit.blob(kit.mat('#7cb65a'), 0.2, 0.07, 0.17, -0.06, 0.48, -0.02),
      kit.blob(kit.mat('#8ec968'), 0.1, 0.05, 0.09, 0.26, 0.24, 0.1),
    );
    group.rotation.x = -LEAN * 0.8;
    return group;
  });
}
/** An old round tree. `size` 1 stands on a patch; bigger ones along the ridge. */
export function makeTree(kit: Kit, look = 0): Mesh {
  return kit.bake(`tree-${look % 3}`, () => {
    const group = new Group();
    const bark = kit.mat(LAND.trunk);
    group.add(
      kit.rod(bark, new Vector3(0, -0.05, 0), new Vector3(0.02, 0.5, 0), 0.1, 0.065),
      kit.rod(bark, new Vector3(0.01, 0.34, 0), new Vector3(0.2, 0.6, 0.02), 0.04, 0.03),
      kit.rod(bark, new Vector3(0.01, 0.38, 0), new Vector3(-0.2, 0.62, 0), 0.04, 0.03),
    );
    const crown = [
      [LAND.leaves, 0.3, -0.18, 0.72, -0.02],
      [LAND.leaves, 0.3, 0.2, 0.7, -0.02],
      [LAND.leavesLight, 0.33, 0, 0.88, 0.02],
      [LAND.leavesLight, 0.19, -0.24, 0.86, 0.12],
      ['#7ecb6c', 0.17, 0.14, 0.98, 0.14],
    ] as const;
    for (const [color, r, x, y, z] of crown)
      group.add(kit.blob(kit.mat(color), r, r * 0.88, r * 0.9, x, y, z));
    if (look % 3 !== 1)
      for (let n = 0; n < 5; n++)
        group.add(
          kit.blob(
            kit.mat(look % 3 ? '#ffb3c8' : '#f0503c'),
            0.042,
            0.042,
            0.042,
            (noise(n + look * 9) - 0.5) * 0.6,
            0.66 + noise(n + 40) * 0.34,
            0.27 - noise(n + 3) * 0.05,
          ),
        );
    group.rotation.x = -LEAN;
    return group;
  });
}
export function makeBush(kit: Kit, look = 0): Mesh {
  return kit.bake(`bush-${look % 3}`, () => {
    const group = new Group();
    const colors = look % 3 === 1 ? ['#5fae5a', '#7cc46a'] : ['#4c9f5a', '#6bb860'];
    group.add(
      kit.blob(kit.mat(colors[0]), 0.3, 0.24, 0.24, -0.12, 0.16, 0),
      kit.blob(kit.mat(colors[1]), 0.27, 0.27, 0.24, 0.13, 0.19, 0.02),
      kit.blob(kit.mat(colors[1]), 0.18, 0.16, 0.17, -0.3, 0.1, 0.08),
    );
    for (let n = 0; n < 4; n++)
      group.add(
        kit.blob(
          kit.mat(look % 3 ? '#fff3f7' : '#ffcf4d'),
          0.032,
          0.032,
          0.03,
          (noise(n + look * 5) - 0.5) * 0.55,
          0.16 + noise(n + 21) * 0.2,
          0.23,
        ),
      );
    group.rotation.x = -LEAN;
    return group;
  });
}
/** How many different clumps there are. */
export const CLUMP_LOOKS = 4;
/** Grass and flowers for the hill round the plot. */
export function makeClump(kit: Kit, look: number): Mesh {
  return kit.bake(`clump-${look % CLUMP_LOOKS}`, () => {
    const group = new Group();
    for (let n = 0; n < 4; n++)
      group.add(
        tuft(
          kit,
          n % 2 ? '#8fb553' : '#cfe08a',
          (noise(look + n) - 0.5) * 0.5,
          (noise(look * 3 + n) - 0.5) * 0.4,
          0,
          1.2,
        ),
      );
    if (look % 2)
      for (let n = 0; n < 3; n++)
        group.add(
          blossom(
            kit,
            FLOWERS[(look + n) % 4],
            (noise(look + n * 9) - 0.5) * 0.6,
            noise(n + look) * 0.3,
            0.05,
          ),
        );
    return group;
  });
}

/** One puff of the cloud that lies over a tile. */
export function makePuff(kit: Kit, look: number): Mesh {
  const mesh = kit.bake(`puff-${look % 3}`, () => {
    const group = new Group();
    const white = kit.mat(LAND.cloud);
    const parts = [
      [0.42, 0, 0, 0],
      [0.34, -0.3, -0.02, 0.12],
      [0.36, 0.28, 0.02, 0.1],
      [0.3, 0.04, 0.02, 0.34],
      [0.28, -0.08, 0.06, -0.3],
    ];
    for (const [r, x, y, z] of parts)
      group.add(
        kit.blob(
          white,
          r + noise(look + r) * 0.05,
          r * 0.72,
          r * 0.9,
          x,
          y + noise(look * 3 + x) * 0.06,
          z,
        ),
      );
    return group;
  });
  mesh.material = cloudMaterial(kit);
  return mesh;
}
const cloudMaterial = (kit: Kit): MeshStandardMaterial =>
  kit.mat('#ffffff', { roughness: 1, emissive: '#cfe0f5', emissiveIntensity: 0.35 });

/** A pole with a small flag for the gate of the big order. */
export function makePennant(kit: Kit): Mesh {
  return kit.bake('pennant', () => {
    const group = new Group();
    const cloth = new Mesh(new ConeGeometry(0.11, 0.3, 3), kit.mat('#ff6f9c'));
    cloth.rotation.z = -Math.PI / 2;
    cloth.scale.z = 0.25;
    cloth.position.set(0.16, 0.72, 0);
    group.add(
      kit.can(kit.mat(LAND.woodEdge), 0.022, 0.84, 0, 0.42, 0),
      kit.blob(kit.mat('#ffd34d'), 0.04, 0.04, 0.04, 0, 0.86, 0),
      cloth,
    );
    group.rotation.x = -LEAN;
    return group;
  });
}
