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
const LANTERN_X = 5.74;
/** The moon's reflection lies in a little pond behind the back left corner. */
const POND = { x: -6.5, z: -6.3, r: 1.05 } as const;

const UNLIT = new Color('#4d6670');
const WARM = new Color(TINT.lantern);
const GOLD = new Color('#ffe27a');

/** Where lantern `index` of `count` stands: left and right of the garden in turn, back to front. */
export function lanternPlace(index: number, count: number): { x: number; z: number } {
  const side = index % 2 ? 1 : -1;
  const perSide = Math.ceil(count / 2);
  const slot = Math.floor(index / 2);
  const z = perSide > 1 ? -4.3 + (slot * 8.6) / (perSide - 1) : 0;
  return { x: side * LANTERN_X, z };
}

/**
 * The lanterns along the rim, one per level: dark until the level is played, warm for one or
 * two stars, gold for three. Also holds the moon in the pond, which swells on the moon piece.
 */
export class LanternRow {
  private state = '';
  private readonly stars: number[] = [];
  private readonly matrix = new Matrix4();
  private readonly color = new Color();

  constructor(
    private readonly posts: InstancedMesh,
    private readonly orbs: InstancedMesh,
    private readonly glows: InstancedMesh,
    private readonly moonDisc: Mesh,
  ) {}

  show(lanterns: readonly (0 | 1 | 2 | 3)[]) {
    const key = lanterns.join('');
    if (key === this.state) return;
    this.state = key;
    const count = Math.min(MAX_LANTERNS, lanterns.length);
    this.stars.length = 0;
    for (let index = 0; index < count; index++) {
      const { x, z } = lanternPlace(index, count);
      const stars = lanterns[index]!;
      this.stars.push(stars);
      this.posts.setMatrixAt(
        index,
        this.matrix.makeScale(0.035, 0.62, 0.035).setPosition(x, 0.31, z),
      );
      const size = stars === 3 ? 0.2 : 0.17;
      this.orbs.setMatrixAt(
        index,
        this.matrix.makeScale(size, size * 1.12, size).setPosition(x, 0.74, z),
      );
      this.orbs.setColorAt(index, stars === 0 ? UNLIT : stars === 3 ? GOLD : WARM);
      const reach = stars === 0 ? 0 : stars === 3 ? 3.4 : 2.6;
      this.glows.setMatrixAt(index, this.matrix.makeScale(reach, 1, reach).setPosition(x, 0.02, z));
    }
    for (const mesh of [this.posts, this.orbs, this.glows]) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (this.orbs.instanceColor) this.orbs.instanceColor.needsUpdate = true;
    this.update(0);
  }

  /** The lit lanterns' pools of light flicker a little, like candles. */
  update(t: number) {
    for (let index = 0; index < this.stars.length; index++) {
      const stars = this.stars[index]!;
      const flicker = 0.88 + 0.12 * Math.sin(t * 5.1 + index * 2.3) * Math.sin(t * 2.3 + index);
      const strength = stars === 0 ? 0 : (stars === 3 ? 0.62 : 0.42) * flicker;
      this.color.copy(stars === 3 ? GOLD : WARM).multiplyScalar(strength);
      this.glows.setColorAt(index, this.color);
    }
    if (this.glows.instanceColor) this.glows.instanceColor.needsUpdate = true;
  }

  /** How full the moon in the pond is, 0 an ordinary night to 1 the moon piece. */
  moon(strength: number) {
    const size = 0.34 + strength * 0.14;
    this.moonDisc.scale.set(size, 1, size);
  }
}

/** A rounded square with a soft edge: the mossy bed the stones lie in. */
function bedTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (c) {
    c.filter = 'blur(5px)';
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.roundRect(14, 14, size - 28, size - 28, 26);
    c.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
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

  // The lanterns: a post, a paper globe, and a pool of light on the lawn.
  const posts = new InstancedMesh(
    kit.cylinder,
    kit.mat('#3b3350', { roughness: 0.7 }),
    MAX_LANTERNS,
  );
  const orbs = new InstancedMesh(
    kit.ball,
    new MeshBasicMaterial({ color: '#ffffff' }),
    MAX_LANTERNS,
  );
  const glows = new InstancedMesh(
    kit.flat,
    new MeshBasicMaterial({
      map: kit.glowMap,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    MAX_LANTERNS,
  );
  glows.renderOrder = 1;
  for (const mesh of [posts, orbs, glows]) {
    mesh.count = 0;
    mesh.frustumCulled = false;
    add(mesh);
  }
  orbs.setColorAt(0, UNLIT);
  glows.setColorAt(0, color.setRGB(0, 0, 0));
  const row = new LanternRow(posts, orbs, glows, moonDisc);
  row.moon(0);
  return row;
}
