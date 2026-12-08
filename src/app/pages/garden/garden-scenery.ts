import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Quaternion,
  Scene,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { SIDE } from './garden-math';
import { GardenKit, hash, TINT } from './garden-models';

/** The most lanterns the rim holds: one per level of the game. */
const MAX_LANTERNS = 24;
/** How far out from the middle the lanterns stand, just past the pebble rim. */
const LANTERN_X = 5.72;
/** The moon's reflection lies in a little pond behind the back left corner. */
const POND = { x: -6.5, z: -6.3, r: 1.05 } as const;

const UNLIT = new Color('#6a8792');
const WARM = new Color('#ffac47');
const GOLD = new Color('#ffe672');

/** Where lantern `index` of `count` stands: left and right of the garden in turn, back to front. */
export function lanternPlace(index: number, count: number): { x: number; z: number } {
  const side = index % 2 ? 1 : -1;
  const perSide = Math.ceil(count / 2);
  const slot = Math.floor(index / 2);
  const z = perSide > 1 ? -4.3 + (slot * 8.6) / (perSide - 1) : 0;
  return { x: side * LANTERN_X, z };
}

/**
 * The lanterns along the rim, one per level: paper lanterns standing in the grass, seen from
 * above as a ribbed paper globe around a dark wooden cap. Dull and dark until the level is
 * played, glowing orange for one or two stars, bigger and gold with a wide halo for three. Also
 * holds the moon in the pond, which swells on the moon piece.
 */
export class LanternRow {
  private state = '';
  private readonly stars: number[] = [];
  private readonly matrix = new Matrix4();
  private readonly color = new Color();

  constructor(
    /** The paper globe, lit from inside. */
    private readonly papers: InstancedMesh,
    /** The wood: a foot, a cap and a knob for each lantern. */
    private readonly wood: InstancedMesh,
    /** The glow over the top of a lit lantern. */
    private readonly tops: InstancedMesh,
    /** The pool of light on the lawn. */
    private readonly glows: InstancedMesh,
    private readonly moonDisc: Mesh,
  ) {}

  show(lanterns: readonly (0 | 1 | 2 | 3)[]) {
    const key = lanterns.join('');
    if (key === this.state) return;
    this.state = key;
    const count = Math.min(MAX_LANTERNS, lanterns.length);
    const matrix = this.matrix;
    this.stars.length = 0;
    for (let index = 0; index < count; index++) {
      const { x, z } = lanternPlace(index, count);
      const stars = lanterns[index]!;
      this.stars.push(stars);
      const s = stars === 3 ? 1.14 : 1;
      const foot = 0.05;
      const globe = 0.2 * s;
      const top = foot + globe * 1.84;
      this.papers.setMatrixAt(
        index,
        matrix.makeScale(globe, globe * 0.92, globe).setPosition(x, foot + globe * 0.92, z),
      );
      this.papers.setColorAt(index, stars === 0 ? UNLIT : stars === 3 ? GOLD : WARM);
      this.wood.setMatrixAt(
        index * 3,
        matrix.makeScale(0.13 * s, foot, 0.13 * s).setPosition(x, foot / 2, z),
      );
      this.wood.setMatrixAt(
        index * 3 + 1,
        matrix.makeScale(0.1 * s, 0.05, 0.1 * s).setPosition(x, top - 0.005, z),
      );
      this.wood.setMatrixAt(
        index * 3 + 2,
        matrix.makeScale(0.034, 0.06, 0.034).setPosition(x, top + 0.04, z),
      );
      const halo = stars === 0 ? 0 : stars === 3 ? 1.15 : 0.8;
      this.tops.setMatrixAt(index, matrix.makeScale(halo, 1, halo).setPosition(x, top + 0.08, z));
      const reach = stars === 0 ? 0 : stars === 3 ? 3.6 : 2.6;
      this.glows.setMatrixAt(index, matrix.makeScale(reach, 1, reach).setPosition(x, 0.02, z));
    }
    this.wood.count = count * 3;
    this.wood.instanceMatrix.needsUpdate = true;
    for (const mesh of [this.papers, this.tops, this.glows]) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (this.papers.instanceColor) this.papers.instanceColor.needsUpdate = true;
    this.update(0);
  }

  /** The lit lanterns' light flickers a little, like candles. */
  update(t: number) {
    for (let index = 0; index < this.stars.length; index++) {
      const stars = this.stars[index]!;
      const flicker = 0.88 + 0.12 * Math.sin(t * 5.1 + index * 2.3) * Math.sin(t * 2.3 + index);
      const tint = stars === 3 ? GOLD : WARM;
      const pool = stars === 0 ? 0 : (stars === 3 ? 0.62 : 0.4) * flicker;
      this.glows.setColorAt(index, this.color.copy(tint).multiplyScalar(pool));
      const halo = stars === 0 ? 0 : (stars === 3 ? 0.6 : 0.34) * flicker;
      this.tops.setColorAt(index, this.color.copy(tint).multiplyScalar(halo));
    }
    if (this.glows.instanceColor) this.glows.instanceColor.needsUpdate = true;
    if (this.tops.instanceColor) this.tops.instanceColor.needsUpdate = true;
  }

  /** How full the moon in the pond is, 0 an ordinary night to 1 the moon piece. */
  moon(strength: number) {
    const size = 0.34 + strength * 0.14;
    this.moonDisc.scale.set(size, 1, size);
  }
}

function canvasTexture(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { texture, context: canvas.getContext('2d') };
}

/**
 * A rounded square with a soft edge: the mossy bed the stones lie in. The edge is worked out
 * pixel by pixel, since Safari ignores a canvas `filter` blur.
 */
function bedTexture() {
  const size = 256;
  const { texture, context: c } = canvasTexture(size, size);
  if (c) {
    const image = c.createImageData(size, size);
    const inset = 14;
    const radius = 26;
    const soft = 9;
    const straight = size / 2 - inset - radius;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        // How far the pixel is outside the rounded square (negative inside it).
        const qx = Math.abs(x + 0.5 - size / 2) - straight;
        const qy = Math.abs(y + 0.5 - size / 2) - straight;
        const out =
          Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
        const edge = Math.max(0, Math.min(1, 0.5 - out / (2 * soft)));
        const at = (y * size + x) * 4;
        image.data[at] = image.data[at + 1] = image.data[at + 2] = 255;
        image.data[at + 3] = Math.round(edge * edge * (3 - 2 * edge) * 255);
      }
    c.putImageData(image, 0, 0);
  }
  return texture;
}

/**
 * A paper lantern's skin, white so each lantern's colour tints it: brightest round the middle
 * where the light sits, with the darker rings of its ribs from top to bottom.
 */
function paperTexture() {
  const { texture, context: c } = canvasTexture(32, 128);
  if (c) {
    const shade = c.createLinearGradient(0, 0, 0, 128);
    shade.addColorStop(0, '#b9a38c');
    shade.addColorStop(0.3, '#fff6e6');
    shade.addColorStop(0.62, '#ffffff');
    shade.addColorStop(1, '#a48a70');
    c.fillStyle = shade;
    c.fillRect(0, 0, 32, 128);
    c.fillStyle = 'rgba(96, 58, 30, 0.34)';
    for (let rib = 1; rib < 9; rib++) c.fillRect(0, Math.round((rib * 128) / 9) - 1, 32, 3);
  }
  return texture;
}

/**
 * Everything in the garden that never changes: the lawn, the bed the stones lie in with its
 * pebble rim, little flowers where four stones meet, and flowers, grass tufts, mushrooms and
 * bushes around it. Returns the lanterns, which the game lights.
 */
export function buildScenery(kit: GardenKit, scene: Scene): LanternRow {
  const matrix = new Matrix4();
  const quaternion = new Quaternion();
  const position = new Vector3();
  const scale = new Vector3();
  const up = new Vector3(0, 1, 0);
  const color = new Color();
  const place = (
    mesh: InstancedMesh,
    index: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    turn = 0,
  ) => {
    quaternion.setFromAxisAngle(up, turn);
    matrix.compose(position.set(x, y, z), quaternion, scale.set(sx, sy, sz));
    mesh.setMatrixAt(index, matrix);
  };
  const add = <T extends Object3D>(object: T) => {
    scene.add(object);
    return object;
  };

  // The lawn, far past anything the camera can see.
  const grass = kit.mat(TINT.grass, { map: kit.grassMap, roughness: 1 });
  kit.grassMap.repeat.set(26, 26);
  const lawn = new Mesh(kit.flat, grass);
  lawn.scale.set(90, 1, 90);
  add(lawn);
  const bed = new Mesh(
    kit.flat,
    new MeshBasicMaterial({
      map: bedTexture(),
      color: '#123f3c',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  bed.scale.set(SIDE + 1.5, 1, SIDE + 1.5);
  bed.position.y = 0.006;
  add(bed);

  // Pebbles along the bed's rim.
  const rim = SIDE / 2 + 0.36;
  const perSide = 26;
  const pebbles = new InstancedMesh(
    kit.lowBall,
    kit.mat('#ffffff', { roughness: 0.9 }),
    perSide * 4,
  );
  for (let index = 0; index < perSide * 4; index++) {
    const along = -rim + ((index % perSide) + 0.5) * ((2 * rim) / perSide);
    const edge = Math.floor(index / perSide);
    const wobble = (hash(index, 41) - 0.5) * 0.12;
    const x = edge === 0 ? along : edge === 1 ? along : edge === 2 ? -rim + wobble : rim + wobble;
    const z = edge === 0 ? -rim + wobble : edge === 1 ? rim + wobble : along;
    const size = 0.085 + hash(index, 42) * 0.06;
    place(pebbles, index, x, 0.03, z, size, size * 0.6, size * 0.85, hash(index, 43) * 3);
    color
      .set(hash(index, 44) < 0.5 ? '#aebbd2' : '#c9cfdf')
      .multiplyScalar(0.8 + hash(index, 45) * 0.3);
    pebbles.setColorAt(index, color);
  }
  add(pebbles);

  // Flowers: tiny ones where four stones meet, bigger ones in the lawn around the garden.
  interface Flower {
    x: number;
    z: number;
    size: number;
    tint: string;
  }
  const petalTints = ['#ffffff', '#ffc1d8', '#d9c4ff', '#fff0a8', '#bfe4ff'];
  const flowers: Flower[] = [];
  for (let row = 0; row < SIDE - 1; row++)
    for (let col = 0; col < SIDE - 1; col++) {
      const n = row * 9 + col;
      if (hash(n, 46) > 0.22) continue;
      flowers.push({
        x: col - (SIDE - 2) / 2,
        z: row - (SIDE - 2) / 2,
        size: 0.5,
        tint: petalTints[Math.floor(hash(n, 47) * petalTints.length)]!,
      });
    }
  /** A spot in the lawn around the garden, clear of the bed, the lanterns' line and the pond. */
  const around = (n: number, salt: number, near: number, far: number) => {
    for (let attempt = 0; attempt < 8; attempt++) {
      const turn = hash(n + attempt * 97, salt) * Math.PI * 2;
      const reach = near + hash(n + attempt * 97, salt + 1) * (far - near);
      // Square rings, like the garden itself.
      const stretch = 1 / Math.max(Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn)));
      const x = Math.cos(turn) * reach * stretch;
      const z = Math.sin(turn) * reach * stretch;
      const onLanterns = Math.abs(Math.abs(x) - LANTERN_X) < 0.3 && Math.abs(z) < 4.8;
      const inPond = Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.25;
      if (!onLanterns && !inPond) return { x, z };
    }
    return { x: 0, z: far + 2 };
  };
  for (let n = 0; n < 70; n++) {
    const { x, z } = around(n, 48, 5.75, 9.5);
    flowers.push({
      x,
      z,
      size: 0.8 + hash(n, 50) * 0.7,
      tint: petalTints[Math.floor(hash(n, 51) * petalTints.length)]!,
    });
  }
  const petals = new InstancedMesh(
    kit.lowBall,
    kit.mat('#ffffff', { roughness: 0.8 }),
    flowers.length * 5,
  );
  const hearts = new InstancedMesh(
    kit.lowBall,
    kit.mat('#ffcf4a', { roughness: 0.7 }),
    flowers.length,
  );
  flowers.forEach((flower, index) => {
    const s = flower.size;
    const spin = hash(index, 52) * 6;
    for (let petal = 0; petal < 5; petal++) {
      const turn = spin + (petal / 5) * Math.PI * 2;
      const at = index * 5 + petal;
      place(
        petals,
        at,
        flower.x + Math.cos(turn) * 0.062 * s,
        0.03 * s + 0.012,
        flower.z + Math.sin(turn) * 0.062 * s,
        0.055 * s,
        0.022 * s,
        0.04 * s,
        -turn,
      );
      petals.setColorAt(at, color.set(flower.tint));
    }
    place(hearts, index, flower.x, 0.04 * s + 0.012, flower.z, 0.034 * s, 0.03 * s, 0.034 * s);
  });
  add(petals);
  add(hearts);

  // Grass tufts: three blades each.
  const tufts = 90;
  const blades = new InstancedMesh(kit.cone, kit.mat('#ffffff', { roughness: 1 }), tufts * 3);
  for (let n = 0; n < tufts; n++) {
    const { x, z } = around(n, 53, 5.7, 10.5);
    const tall = 0.16 + hash(n, 55) * 0.16;
    color.set(hash(n, 56) < 0.5 ? '#3f9a70' : '#5cb37c');
    for (let blade = 0; blade < 3; blade++) {
      const at = n * 3 + blade;
      const lean = (blade - 1) * 0.07;
      place(blades, at, x + lean, tall / 2, z + (blade === 1 ? -0.04 : 0.03), 0.035, tall, 0.035);
      blades.setColorAt(at, color);
    }
  }
  add(blades);

  // Mushrooms: red and violet caps with white dots.
  const mushrooms = 16;
  const stems = new InstancedMesh(kit.cylinder, kit.mat('#fff4e6'), mushrooms);
  const caps = new InstancedMesh(kit.ball, kit.mat('#ffffff', { roughness: 0.6 }), mushrooms);
  const dots = new InstancedMesh(
    kit.lowBall,
    kit.mat('#ffffff', { roughness: 0.6 }),
    mushrooms * 4,
  );
  for (let n = 0; n < mushrooms; n++) {
    const { x, z } = around(n, 57, 5.95, 8.6);
    const s = 0.8 + hash(n, 59) * 0.9;
    place(stems, n, x, 0.07 * s, z, 0.04 * s, 0.14 * s, 0.04 * s);
    place(caps, n, x, 0.15 * s, z, 0.13 * s, 0.085 * s, 0.13 * s);
    caps.setColorAt(n, color.set(hash(n, 60) < 0.6 ? '#f0506e' : '#9a6fe0'));
    for (let dot = 0; dot < 4; dot++) {
      const turn = hash(n * 4 + dot, 61) * 6.28;
      const out = dot === 0 ? 0 : 0.075 * s;
      place(
        dots,
        n * 4 + dot,
        x + Math.cos(turn) * out,
        (dot === 0 ? 0.232 : 0.208) * s,
        z + Math.sin(turn) * out,
        0.026 * s,
        0.014 * s,
        0.026 * s,
      );
    }
  }
  add(stems);
  add(caps);
  add(dots);

  // Bushes further out: soft clumps of leaves.
  const bushes = 22;
  const leaves = new InstancedMesh(
    kit.leaf,
    kit.mat('#ffffff', { roughness: 1, flatShading: true }),
    bushes * 3,
  );
  for (let n = 0; n < bushes; n++) {
    const { x, z } = around(n, 62, 7.1, 11.5);
    const s = 0.4 + hash(n, 64) * 0.4;
    color.set(hash(n, 65) < 0.5 ? '#2b7f63' : '#3c9273').multiplyScalar(0.85 + hash(n, 66) * 0.3);
    for (let clump = 0; clump < 3; clump++) {
      const at = n * 3 + clump;
      const turn = hash(at, 67) * 6.28;
      const size = s * (clump === 0 ? 1 : 0.7);
      place(
        leaves,
        at,
        x + (clump === 0 ? 0 : Math.cos(turn) * s * 0.7),
        size * 0.6,
        z + (clump === 0 ? 0 : Math.sin(turn) * s * 0.7),
        size,
        size * 0.8,
        size,
        turn,
      );
      leaves.setColorAt(at, color);
    }
  }
  add(leaves);

  // The pond with the moon in it.
  const water = new Mesh(kit.disc, kit.mat('#1d3f7a', { roughness: 0.25, metalness: 0.2 }));
  water.scale.set(POND.r, 1, POND.r * 0.86);
  water.position.set(POND.x, 0.012, POND.z);
  add(water);
  const moonDisc = new Mesh(kit.disc, new MeshBasicMaterial({ color: TINT.moon }));
  moonDisc.position.set(POND.x + 0.18, 0.02, POND.z - 0.1);
  add(moonDisc);
  const pondStones = new InstancedMesh(kit.lowBall, kit.mat('#b6c1d8', { roughness: 0.9 }), 18);
  for (let n = 0; n < 18; n++) {
    const turn = (n / 18) * Math.PI * 2;
    const size = 0.1 + hash(n, 68) * 0.06;
    place(
      pondStones,
      n,
      POND.x + Math.cos(turn) * (POND.r + 0.04),
      0.035,
      POND.z + Math.sin(turn) * (POND.r * 0.86 + 0.04),
      size,
      size * 0.6,
      size,
    );
  }
  add(pondStones);

  // The lanterns: a paper globe on a wooden foot with a cap, a glow over its top and a pool of
  // light on the lawn.
  const papers = new InstancedMesh(
    kit.ball,
    new MeshBasicMaterial({ color: '#ffffff', map: paperTexture() }),
    MAX_LANTERNS,
  );
  const wood = new InstancedMesh(
    kit.cylinder,
    kit.mat('#35294a', { roughness: 0.7 }),
    MAX_LANTERNS * 3,
  );
  const light = () =>
    new InstancedMesh(
      kit.flat,
      new MeshBasicMaterial({
        map: kit.glowMap,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      MAX_LANTERNS,
    );
  const tops = light();
  const glows = light();
  glows.renderOrder = 1;
  tops.renderOrder = 2;
  for (const mesh of [papers, wood, tops, glows]) {
    mesh.count = 0;
    mesh.frustumCulled = false;
    add(mesh);
  }
  papers.setColorAt(0, UNLIT);
  tops.setColorAt(0, color.setRGB(0, 0, 0));
  glows.setColorAt(0, color.setRGB(0, 0, 0));
  const row = new LanternRow(papers, wood, tops, glows, moonDisc);
  row.moon(0);
  return row;
}
