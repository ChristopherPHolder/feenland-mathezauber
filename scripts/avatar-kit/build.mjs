// Builds public/models/avatar/kit.glb: the rigged parts the avatar is put together from.
//
// Source: KayKit Adventurers 2.0 (FREE) and KayKit Character Animations 1.1 by Kay Lousberg,
// both CC0 (see scripts/avatar-kit/README.md for where to get them). Every character in those
// packs shares one skeleton (Rig_Medium, 23 bones), so a head, a body, arms and legs from
// different characters fit together.
//
// What this does to them:
// - cuts each head into its islands (skull, hair, brows, eyes, beard …) and keeps the useful ones;
// - rebuilds the skull as a child's: subdivided round, a smaller jaw and nose;
// - replaces the per-character texture atlas (8 x 4 gradient swatches) by palette coordinates:
//   u picks a role (skin, hair, top …), v keeps the artist's light-to-dark shading. The app
//   paints one tiny palette per avatar, so any part takes any colour;
// - binds every part to one copy of the skeleton, renamed without dots;
// - copies the animation clips we use, drops their constant tracks;
// - compresses with meshopt.
//
//   node scripts/avatar-kit/build.mjs --src <folder with the two unzipped packs>

import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : fallback;
};
const SRC = resolve(flag('src', join(here, '../../.cache/avatar-kit')));
/** `--islands <part>` lists the islands a part is made of: for writing its `keep` test. */
const LIST = flag('islands', '');
const OUT = resolve(flag('out', join(here, '../../public/models/avatar/kit.glb')));

/** The palette's columns. The app reads this list from the file, so the order may change. */
const ROLES = [
  'skin',
  'hair',
  'eye',
  'top',
  'top2',
  'trim',
  'bottom',
  'shoes',
  'cape',
  'accent',
  'leather',
  'leather2',
  'metal',
  'metal2',
  'white',
  'dark',
];

/** Finds a file by name somewhere under the source folder. */
function find(name) {
  const walk = (folder) => {
    for (const entry of readdirSync(folder)) {
      const path = join(folder, entry);
      if (statSync(path).isDirectory()) {
        const found = walk(path);
        if (found) return found;
      } else if (entry === name) return path;
    }
    return null;
  };
  const found = existsSync(SRC) ? walk(SRC) : null;
  if (!found) throw new Error(`${name} not found under ${SRC}. See scripts/avatar-kit/README.md.`);
  return found;
}

const io = new NodeIO();
const sources = new Map();
async function source(name) {
  if (!sources.has(name)) sources.set(name, await io.read(find(`${name}.glb`)));
  return sources.get(name);
}

const boneName = (name) => name.replace('.', '_');

/** A source mesh as plain arrays, with its triangles grouped into connected islands. */
function readMesh(doc, meshName) {
  const mesh = doc
    .getRoot()
    .listMeshes()
    .find((one) => one.getName() === meshName);
  if (!mesh) throw new Error(`No mesh ${meshName}`);
  const skin = doc.getRoot().listSkins()[0];
  const jointNames = skin.listJoints().map((joint) => boneName(joint.getName()));
  const prim = mesh.listPrimitives()[0];
  const position = prim.getAttribute('POSITION').getArray();
  const normal = prim.getAttribute('NORMAL').getArray();
  const uv = prim.getAttribute('TEXCOORD_0').getArray();
  const joints = prim.getAttribute('JOINTS_0').getArray();
  const weights = prim.getAttribute('WEIGHTS_0');
  const index = prim.getIndices().getArray();
  const count = position.length / 3;
  const weight = new Float32Array(count * 4);
  for (let v = 0; v < count; v++) weight.set(weights.getElement(v, []), v * 4);

  // Weld by position, then union the corners of every triangle.
  const seen = new Map();
  const parent = new Int32Array(count);
  for (let v = 0; v < count; v++) {
    const key = `${position[v * 3].toFixed(4)},${position[v * 3 + 1].toFixed(4)},${position[v * 3 + 2].toFixed(4)}`;
    if (!seen.has(key)) seen.set(key, v);
    parent[v] = seen.get(key);
  }
  const root = (v) => {
    while (parent[v] !== v) v = parent[v] = parent[parent[v]];
    return v;
  };
  for (let t = 0; t < index.length; t += 3) {
    const a = root(index[t]);
    parent[root(index[t + 1])] = a;
    parent[root(index[t + 2])] = a;
  }
  const byRoot = new Map();
  for (let t = 0; t < index.length; t += 3) {
    const key = root(index[t]);
    let island = byRoot.get(key);
    if (!island) {
      island = { triangles: [], swatches: new Set(), min: [9, 9, 9], max: [-9, -9, -9] };
      byRoot.set(key, island);
    }
    island.triangles.push(t);
    island.swatches.add(swatchOf(uv, index, t));
    for (let corner = 0; corner < 3; corner++) {
      const v = index[t + corner];
      for (let axis = 0; axis < 3; axis++) {
        island.min[axis] = Math.min(island.min[axis], position[v * 3 + axis]);
        island.max[axis] = Math.max(island.max[axis], position[v * 3 + axis]);
      }
    }
  }
  const islands = [...byRoot.values()].map((island) => ({
    ...island,
    tris: island.triangles.length,
    only: (swatch) => island.swatches.size === 1 && island.swatches.has(swatch),
    has: (swatch) => island.swatches.has(swatch),
  }));
  return { position, normal, uv, joints, weight, index, jointNames, islands };
}

/** The atlas swatch a triangle is painted from, as column and row: '30' is column 3, row 0. */
function swatchOf(uv, index, t) {
  let u = 0;
  let v = 0;
  for (let corner = 0; corner < 3; corner++) {
    u += uv[index[t + corner] * 2] / 3;
    v += uv[index[t + corner] * 2 + 1] / 3;
  }
  return `${Math.min(7, Math.floor(u * 8))}${Math.min(3, Math.floor(v * 4))}`;
}

/**
 * One round of Loop subdivision: every triangle becomes four and the corners relax, so a
 * blocky shape turns round. `points` are [x, y, z], `shades` one number a point, `tris` point
 * numbers in threes. Open edges (a neck hole) stay where they are, only rounder.
 */
function subdivide({ points, shades, tris }) {
  const key = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a);
  const edges = new Map();
  const around = points.map(() => new Set());
  for (let t = 0; t < tris.length; t += 3)
    for (let corner = 0; corner < 3; corner++) {
      const a = tris[t + corner];
      const b = tris[t + ((corner + 1) % 3)];
      const c = tris[t + ((corner + 2) % 3)];
      let edge = edges.get(key(a, b));
      if (!edge) edges.set(key(a, b), (edge = { a, b, across: [] }));
      edge.across.push(c);
      around[a].add(b);
      around[b].add(a);
    }
  const rim = points.map(() => []);
  for (const edge of edges.values())
    if (edge.across.length === 1) {
      rim[edge.a].push(edge.b);
      rim[edge.b].push(edge.a);
    }
  const blend = (parts) => {
    const sum = [0, 0, 0];
    for (const [share, point] of parts)
      for (let axis = 0; axis < 3; axis++) sum[axis] += share * point[axis];
    return sum;
  };
  const next = points.map((point, at) => {
    if (rim[at].length >= 2)
      return blend([
        [0.75, point],
        [0.125, points[rim[at][0]]],
        [0.125, points[rim[at][1]]],
      ]);
    const count = around[at].size;
    const beta = count === 3 ? 3 / 16 : 3 / (8 * count);
    return blend([
      [1 - count * beta, point],
      ...[...around[at]].map((other) => [beta, points[other]]),
    ]);
  });
  const nextShades = [...shades];
  for (const edge of edges.values()) {
    edge.at = next.length;
    next.push(
      edge.across.length === 2
        ? blend([
            [0.375, points[edge.a]],
            [0.375, points[edge.b]],
            [0.125, points[edge.across[0]]],
            [0.125, points[edge.across[1]]],
          ])
        : blend([
            [0.5, points[edge.a]],
            [0.5, points[edge.b]],
          ]),
    );
    nextShades.push((shades[edge.a] + shades[edge.b]) / 2);
  }
  const nextTris = [];
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]];
    const ab = edges.get(key(a, b)).at;
    const bc = edges.get(key(b, c)).at;
    const ca = edges.get(key(c, a)).at;
    nextTris.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
  }
  return { points: next, shades: nextShades, tris: nextTris };
}

/** An island as welded points, so it can be subdivided and reshaped. */
function weldIsland(mesh, island, row) {
  const ids = new Map();
  const points = [];
  const shades = [];
  const counts = [];
  const tris = [];
  for (const t of island.triangles)
    for (let corner = 0; corner < 3; corner++) {
      const v = mesh.index[t + corner];
      const point = [mesh.position[v * 3], mesh.position[v * 3 + 1], mesh.position[v * 3 + 2]];
      const id = point.map((n) => n.toFixed(4)).join();
      let at = ids.get(id);
      if (at === undefined) {
        at = points.length;
        ids.set(id, at);
        points.push(point);
        shades.push(0);
        counts.push(0);
      }
      shades[at] += Math.min(1, Math.max(0, mesh.uv[v * 2 + 1] * 4 - row));
      counts[at]++;
      tris.push(at);
    }
  return { points, shades: shades.map((sum, at) => sum / counts[at]), tris };
}

/** A normal for every point: the average of its triangles', the bigger ones counting more. */
function smoothNormals({ points, tris }) {
  const normals = points.map(() => [0, 0, 0]);
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [points[tris[t]], points[tris[t + 1]], points[tris[t + 2]]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (let corner = 0; corner < 3; corner++)
      for (let axis = 0; axis < 3; axis++) normals[tris[t + corner]][axis] += cross[axis];
  }
  return normals.map((normal) => {
    const length = Math.hypot(...normal) || 1;
    return normal.map((n) => n / length);
  });
}

const smoothstep = (from, to, value) => {
  const x = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
};

/*
 * The kit's head is a grown-up adventurer's in 212 triangles: square jaw, big nose, big ears.
 * Ours is a child's: subdivided smooth, the cheeks drawn in to a chin so the face is an oval
 * and not a ball, a button nose, small ears. (`HEAD_SHAPE` in person.ts then makes the whole
 * head, hair and hats smaller and narrower.)
 */
const isNose = (island) => island.max[0] < 0.2 && island.min[0] > -0.2 && island.min[2] > 0.3;
const isEar = (island) => island.tris < 100 && (island.min[0] > 0.3 || island.max[0] < -0.3);
/** How far the jaw is drawn in at the chin, and where on the head that starts and ends. */
const JAW = { from: 1.62, to: 1.22, narrow: Number(process.env.JAW ?? 0.3), back: 0.1 };
function childHead(point, island) {
  let [x, y, z] = point;
  if (isNose(island) && island.tris < 100) {
    // Shrunk toward where it grows out of the face, and lifted a little.
    return [x * 0.62, 1.5 + (y - 1.5) * 0.5, 0.4 + (z - 0.4) * 0.62];
  }
  if (isEar(island)) {
    // Shrunk toward where it joins the head, so it no longer sticks out like a handle.
    const side = Math.sign(x);
    const root = 0.4;
    return [side * (root + (Math.abs(x) - root) * 0.62), 1.53 + (y - 1.53) * 0.72, z * 0.8];
  }
  const down = smoothstep(JAW.from, JAW.to, y);
  x *= 1 - JAW.narrow * down;
  // The chin stays forward while the jaw's corners come in, so the face ends in a point.
  if (z > 0) z *= 1 - JAW.back * down * Math.min(1, Math.abs(x) / 0.25);
  else z *= 1 - 0.12 * down;
  return [x, y, z];
}

/*
 * What each atlas swatch means, per character and (where a part differs) per part.
 * Found by listing every swatch's colour and where it is used; see README.md.
 */
const SWATCHES = {
  Knight: {
    '*': { '00': 'skin', 10: 'hair', 20: 'eye', 60: 'leather', 21: 'metal', 11: 'white' },
    Body: { 30: 'top', 70: 'top', 71: 'top2', '01': 'accent' },
    Arm: { 30: 'top', 70: 'top', 40: 'top2' },
    Leg: { 30: 'shoes', 70: 'shoes', 71: 'bottom' },
    Helmet: { 30: 'metal', 70: 'metal' },
    HelmetVisor: { 30: 'metal' },
    Cape: { '01': 'cape' },
  },
  Mage: {
    '*': { '00': 'skin', 10: 'hair', 20: 'eye', 72: 'skin', 30: 'metal', '02': 'white' },
    Body: { '01': 'top', 71: 'top2', 40: 'trim', 50: 'leather', 22: 'accent' },
    Arm: { '01': 'top', 40: 'trim' },
    Leg: { 32: 'shoes', 71: 'bottom' },
    Hat: { 11: 'top', 50: 'accent' },
  },
  Ranger: {
    '*': { '00': 'skin', 10: 'hair', 20: 'eye', 30: 'metal' },
    Body: { '01': 'cape', 50: 'top', 60: 'top', 70: 'leather', 71: 'bottom' },
    Arm: { 60: 'top', 11: 'leather2', 70: 'leather', 72: 'leather' },
    Quiver: { '01': 'cape', 51: 'leather2', 61: 'leather' },
  },
  Rogue: {
    '*': { '00': 'skin', 10: 'hair', 20: 'eye', 30: 'metal' },
    Body: { '01': 'top', 11: 'cape', 50: 'leather2', 60: 'leather', 71: 'bottom' },
    Arm: { '01': 'top', 11: 'trim', 50: 'leather2', 72: 'leather' },
  },
  Rogue_Hooded: {
    '*': { '00': 'skin', 10: 'hair', 20: 'eye', 30: 'metal', 11: 'cape' },
    Body: { '01': 'top', 50: 'leather2', 60: 'leather', 71: 'bottom' },
  },
  Barbarian: {
    '*': { 21: 'white', 13: 'white', 20: 'dark' },
    Leg: { 32: 'shoes', 31: 'metal', 61: 'leather', 71: 'bottom' },
    BearHat: { 70: 'leather2', '01': 'leather' },
  },
};

const MESH_PREFIX = { Rogue_Hooded: 'RogueHooded' };

// Head islands, told apart by what they are painted with, where they sit and how big they are.
const SKIN = '00';
const HAIR = '10';
const EYE = '20';
const isBrow = (island) =>
  island.only(HAIR) &&
  island.tris <= 120 &&
  island.min[1] > 1.6 &&
  island.max[1] < 1.9 &&
  island.min[2] > 0.2;
const isEye = (island) => island.only(EYE);
const isFace = (island) => island.has(SKIN);
// The Ranger's moustache and goatee, the Barbarian's beard: below the nose, in front.
const isBeard = (island) => island.only(HAIR) && island.max[1] < 1.56 && island.min[2] > 0.3;
const isHairShell = (island) => island.only(HAIR) && !isBrow(island) && !isBeard(island);
const hasHair = (island) => island.has(HAIR) && !isBrow(island) && !isBeard(island);

/** The parts of the kit: which character and mesh each comes from and which islands it keeps. */
const PARTS = [
  // A whole skull with nose and ears, to wear any hair or hat on. The app draws the face on it.
  { name: 'skull', from: 'Mage', mesh: 'Head', keep: isFace, smooth: 2, shape: childHead },
  { name: 'hair_long', from: 'Mage', mesh: 'Head', keep: isHairShell },
  { name: 'hair_wavy', from: 'Rogue', mesh: 'Head', keep: isHairShell },
  // The men's heads have their hair grown on: cut along the hairline, it fits the same skull.
  { name: 'hair_short', from: 'Knight', mesh: 'Head', keep: hasHair, roles: ['hair'] },
  { name: 'hair_swept', from: 'Ranger', mesh: 'Head', keep: hasHair, roles: ['hair'] },
  // Hats that come with the pack.
  {
    name: 'hood',
    from: 'Rogue_Hooded',
    mesh: 'Head',
    keep: (island) => !isFace(island) && !isEye(island) && !isBrow(island),
  },
  { name: 'hat_wizard', from: 'Mage', mesh: 'Hat' },
  { name: 'hat_helmet', from: 'Knight', mesh: 'Helmet' },
  { name: 'hat_visor', from: 'Knight', mesh: 'HelmetVisor' },
  { name: 'hat_bear', from: 'Barbarian', mesh: 'BearHat' },
  // Tops, each with its arms.
  { name: 'body_coat', from: 'Mage', mesh: 'Body' },
  { name: 'arms_coat', from: 'Mage', mesh: ['ArmLeft', 'ArmRight'] },
  { name: 'body_vest', from: 'Ranger', mesh: 'Body' },
  { name: 'arms_vest', from: 'Ranger', mesh: ['ArmLeft', 'ArmRight'] },
  { name: 'body_tunic', from: 'Rogue', mesh: 'Body' },
  { name: 'arms_tunic', from: 'Rogue', mesh: ['ArmLeft', 'ArmRight'] },
  { name: 'body_hoodie', from: 'Rogue_Hooded', mesh: 'Body' },
  { name: 'body_armour', from: 'Knight', mesh: 'Body' },
  { name: 'arms_armour', from: 'Knight', mesh: ['ArmLeft', 'ArmRight'] },
  // Legs with their boots.
  { name: 'legs_boots', from: 'Mage', mesh: ['LegLeft', 'LegRight'] },
  { name: 'legs_armour', from: 'Knight', mesh: ['LegLeft', 'LegRight'] },
  { name: 'legs_fur', from: 'Barbarian', mesh: ['LegLeft', 'LegRight'] },
  { name: 'cape', from: 'Knight', mesh: 'Cape' },
  { name: 'quiver', from: 'Ranger', mesh: 'Quiver' },
];

/** The clips we use, by the file they are in: our name for each, then its name in the pack. */
const CLIPS = {
  Rig_Medium_General: {
    idle: 'Idle_A',
    idle2: 'Idle_B',
    reach: 'Interact',
    pick: 'PickUp',
    use: 'Use_Item',
    oops: 'Hit_A',
    land: 'Spawn_Air',
  },
  Rig_Medium_MovementBasic: {
    walk: 'Walking_A',
    run: 'Running_A',
    fly: 'Jump_Idle',
    jump: 'Jump_Full_Short',
  },
  Rig_Medium_Simulation: {
    wave: 'Waving',
    cheer: 'Cheering',
    sit: 'Sit_Chair_Idle',
    floor: 'Sit_Floor_Idle',
  },
  Rig_Medium_Tools: { carry: 'Holding_A' },
  Rig_Medium_CombatRanged: { spell: 'Ranged_Magic_Spellcasting', raise: 'Ranged_Magic_Raise' },
};

const out = new Document();
const buffer = out.createBuffer();
const scene = out.createScene('AvatarKit');
const rig = out.createNode('Rig');
scene.addChild(rig);
const material = out.createMaterial('Palette').setRoughnessFactor(0.75).setMetallicFactor(0);

// The skeleton, from the Knight; every other file has the same one.
const knight = await source('Knight');
const knightSkin = knight.getRoot().listSkins()[0];
const bones = new Map();
const skin = out.createSkin('Rig');
for (const joint of knightSkin.listJoints()) {
  const bone = out
    .createNode(boneName(joint.getName()))
    .setTranslation(joint.getTranslation())
    .setRotation(joint.getRotation())
    .setScale(joint.getScale());
  bones.set(bone.getName(), bone);
  skin.addJoint(bone);
}
for (const joint of knightSkin.listJoints()) {
  const parent = joint.getParentNode();
  const bone = bones.get(boneName(joint.getName()));
  (bones.get(boneName(parent?.getName() ?? '')) ?? rig).addChild(bone);
}
skin.setSkeleton(bones.get('root'));
skin.setInverseBindMatrices(
  out
    .createAccessor('inverseBind')
    .setType('MAT4')
    .setArray(new Float32Array(knightSkin.getInverseBindMatrices().getArray()))
    .setBuffer(buffer),
);
const boneOrder = [...bones.keys()];

const report = [];
for (const part of PARTS) {
  const doc = await source(part.from);
  const prefix = MESH_PREFIX[part.from] ?? part.from;
  const positions = [];
  const normals = [];
  const uvs = [];
  const joints = [];
  const weights = [];
  const indices = [];
  let triangles = 0;
  for (const meshName of [part.mesh].flat()) {
    const mesh = readMesh(doc, `${prefix}_${meshName}`);
    const roleKey = meshName.replace(/Left|Right/, '');
    const roles = { ...SWATCHES[part.from]['*'], ...SWATCHES[part.from][roleKey] };
    const remap = new Map();
    for (const island of mesh.islands) {
      if (part.keep && !part.keep(island)) continue;
      if (LIST === part.name)
        console.log(
          `  ${meshName} island: ${island.tris} triangles, swatches ${[...island.swatches].join(' ')}, ` +
            `from ${island.min.map((n) => n.toFixed(2)).join(' ')} ` +
            `to ${island.max.map((n) => n.toFixed(2)).join(' ')}`,
        );
      if (part.smooth) {
        // Rebuilt round: these islands are one colour and ride on one bone.
        const swatch = [...island.swatches][0];
        const column = ROLES.indexOf(roles[swatch]);
        let welded = weldIsland(mesh, island, Number(swatch[1]));
        for (let round = 0; round < part.smooth; round++) welded = subdivide(welded);
        if (part.shape) welded.points = welded.points.map((point) => part.shape(point, island));
        const smooth = smoothNormals(welded);
        const base = positions.length / 3;
        const first = mesh.index[island.triangles[0]];
        let bone = 0;
        for (let slot = 1; slot < 4; slot++)
          if (mesh.weight[first * 4 + slot] > mesh.weight[first * 4 + bone]) bone = slot;
        const joint = boneOrder.indexOf(mesh.jointNames[mesh.joints[first * 4 + bone]]);
        welded.points.forEach((point, at) => {
          positions.push(...point);
          normals.push(...smooth[at]);
          uvs.push((column + 0.5) / ROLES.length, 0.25 + welded.shades[at] * 0.5);
          weights.push(1, 0, 0, 0);
          joints.push(joint, 0, 0, 0);
        });
        for (const at of welded.tris) indices.push(base + at);
        triangles += welded.tris.length / 3;
        continue;
      }
      for (const t of island.triangles) {
        const swatch = swatchOf(mesh.uv, mesh.index, t);
        const role = roles[swatch];
        if (part.roles && !part.roles.includes(role)) continue;
        if (!role)
          throw new Error(`${part.name}: swatch ${swatch} of ${part.from} ${meshName} has no role`);
        const column = ROLES.indexOf(role);
        const row = Number(swatch[1]);
        for (let corner = 0; corner < 3; corner++) {
          const v = mesh.index[t + corner];
          // The same corner painted from two swatches becomes two corners.
          const key = `${v}|${column}|${row}`;
          let at = remap.get(key);
          if (at === undefined) {
            at = positions.length / 3;
            remap.set(key, at);
            positions.push(
              mesh.position[v * 3],
              mesh.position[v * 3 + 1],
              mesh.position[v * 3 + 2],
            );
            normals.push(mesh.normal[v * 3], mesh.normal[v * 3 + 1], mesh.normal[v * 3 + 2]);
            const shade = Math.min(1, Math.max(0, mesh.uv[v * 2 + 1] * 4 - row));
            // The palette has a light and a dark texel per role: 0.25 and 0.75 are their centres.
            uvs.push((column + 0.5) / ROLES.length, 0.25 + shade * 0.5);
            for (let slot = 0; slot < 4; slot++) {
              const w = mesh.weight[v * 4 + slot];
              weights.push(w);
              joints.push(
                w > 0 ? boneOrder.indexOf(mesh.jointNames[mesh.joints[v * 4 + slot]]) : 0,
              );
            }
          }
          indices.push(at);
        }
        triangles++;
      }
    }
  }
  if (!triangles) throw new Error(`${part.name} is empty`);
  const accessor = (name, type, array) =>
    out.createAccessor(`${part.name}.${name}`).setType(type).setArray(array).setBuffer(buffer);
  const primitive = out
    .createPrimitive()
    .setMaterial(material)
    .setAttribute('POSITION', accessor('position', 'VEC3', new Float32Array(positions)))
    .setAttribute('NORMAL', accessor('normal', 'VEC3', new Float32Array(normals)))
    .setAttribute('TEXCOORD_0', accessor('uv', 'VEC2', new Float32Array(uvs)))
    .setAttribute('JOINTS_0', accessor('joints', 'VEC4', new Uint8Array(joints)))
    .setAttribute('WEIGHTS_0', accessor('weights', 'VEC4', new Float32Array(weights)))
    .setIndices(accessor('index', 'SCALAR', new Uint16Array(indices)));
  const mesh = out.createMesh(part.name).addPrimitive(primitive);
  rig.addChild(out.createNode(part.name).setMesh(mesh).setSkin(skin));
  report.push(`${part.name} ${triangles}`);
}

// Animations: only the tracks that move something.
const rest = new Map(
  [...bones].map(([name, bone]) => [
    name,
    { translation: bone.getTranslation(), rotation: bone.getRotation(), scale: bone.getScale() },
  ]),
);
const clipReport = [];
for (const [file, clips] of Object.entries(CLIPS)) {
  const doc = await source(file);
  for (const [name, sourceName] of Object.entries(clips)) {
    const from = doc
      .getRoot()
      .listAnimations()
      .find((one) => one.getName() === sourceName);
    if (!from) throw new Error(`No clip ${sourceName} in ${file}`);
    const animation = out.createAnimation(name);
    let duration = 0;
    for (const channel of from.listChannels()) {
      const bone = bones.get(boneName(channel.getTargetNode()?.getName() ?? ''));
      if (!bone) continue;
      const path = channel.getTargetPath();
      const sampler = channel.getSampler();
      const input = sampler.getInput().getArray();
      const output = sampler.getOutput().getArray();
      const size = path === 'rotation' ? 4 : 3;
      const still = rest.get(bone.getName())[path];
      let moves = false;
      for (let at = 0; at < output.length && !moves; at++)
        moves = Math.abs(output[at] - still[at % size]) > (path === 'scale' ? 0.002 : 0.0005);
      duration = Math.max(duration, input[input.length - 1]);
      if (!moves) continue;
      const copy = out
        .createAnimationSampler()
        .setInterpolation(sampler.getInterpolation())
        .setInput(
          out
            .createAccessor()
            .setType('SCALAR')
            .setArray(new Float32Array(input))
            .setBuffer(buffer),
        )
        .setOutput(
          out
            .createAccessor()
            .setType(size === 4 ? 'VEC4' : 'VEC3')
            .setArray(new Float32Array(output))
            .setBuffer(buffer),
        );
      animation
        .addSampler(copy)
        .addChannel(
          out.createAnimationChannel().setTargetNode(bone).setTargetPath(path).setSampler(copy),
        );
    }
    clipReport.push(`${name} ${duration.toFixed(2)}s/${animation.listChannels().length}`);
  }
}

scene.setExtras({
  roles: ROLES,
  source:
    'KayKit Adventurers 2.0 and KayKit Character Animations 1.1 by Kay Lousberg (kaylousberg.com), CC0',
});

await MeshoptEncoder.ready;
await out.transform(
  resample(),
  dedup(),
  prune({ keepAttributes: true }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
);
mkdirSync(dirname(OUT), { recursive: true });
const writer = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await writer.write(OUT, out);
console.log(`parts (triangles): ${report.join(', ')}`);
console.log(`clips: ${clipReport.join(', ')}`);
console.log(`${OUT}: ${(statSync(OUT).size / 1024).toFixed(0)} kB`);
