import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from '../../core/random';
import { Kit } from '../../shared/three/toy-kit';
import { beadLook, DISC, TILE, type BeadId } from './weaver-beads';

export { Kit };

/*
 * The models of Tilda's weaving clearing, shared by the game's world and its loading scene:
 * Tilda the weaver bird, the beads (extruded from the same outlines the flat pictures draw),
 * the loom, her shuttle, the stamp frame and the forest dressed for the festival. All built
 * from code with the toy kit; static parts are baked into single meshes.
 */

export const TONES = {
  wood: '#b9793f',
  woodDark: '#8c5528',
  woodLight: '#dca869',
  gold: '#f7b92f',
  cream: '#fff4dc',
  bird: '#ffc928',
  birdDeep: '#f2a516',
  belly: '#fff0b8',
  mask: '#5b3423',
  wing: '#d98f1e',
  wingDark: '#8c5a1c',
  beak: '#4a4451',
  leg: '#e07b3a',
  scarf: '#d9417f',
  grass: '#8fcb63',
} as const;

// ---- Outlines ------------------------------------------------------------------------------------

/** Reads the outlines in `weaver-beads` (absolute M, L, C, Q and Z) as a shape one unit wide. */
export function shapeOf(path: string, scale = 1): Shape {
  const shape = new Shape();
  const k = scale / 100;
  for (const [, command, rest] of path.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const at = (index: number) => [n[index] * k, -n[index + 1] * k] as const;
    if (command === 'M') shape.moveTo(...at(0));
    else if (command === 'L') for (let i = 0; i < n.length; i += 2) shape.lineTo(...at(i));
    else if (command === 'Q')
      for (let i = 0; i < n.length; i += 4) shape.quadraticCurveTo(...at(i), ...at(i + 2));
    else if (command === 'C')
      for (let i = 0; i < n.length; i += 6)
        shape.bezierCurveTo(...at(i), ...at(i + 2), ...at(i + 4));
  }
  return shape;
}

const slab = (shape: Shape, depth: number, bevel: number, curveSegments = 7) =>
  new ExtrudeGeometry(shape, {
    depth,
    curveSegments,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
  });

/** Everything that lies on the loom: the beads, a number bead, a tile and a tile just added. */
export type PieceId = BeadId | 'disc' | 'tile' | 'fresh';
const FRESH = { path: TILE.path, color: TILE.fresh, shade: TILE.freshShade };
function lookOf(id: PieceId): { path: string; color: string; shade: string } {
  if (id === 'disc') return DISC;
  if (id === 'tile') return TILE;
  return id === 'fresh' ? FRESH : beadLook(id);
}

/** How far a bead's face stands out in front of its own middle, for a bead of size 1. */
export const BEAD_FRONT = 0.2;

/** A glossy bead of size 1 with a pale rim and its thread hole, its colours in its vertices. */
export function beadGeometry(kit: Kit, id: PieceId): BufferGeometry {
  return kit.bake(`bead-${id}`, () => {
    const group = new Group();
    const look = lookOf(id);
    const rim = new Mesh(slab(shapeOf(look.path), 0.1, 0.035), kit.mat(TONES.cream));
    rim.position.z = -0.1;
    const face = new Mesh(slab(shapeOf(look.path, 0.82), 0.1, 0.05), kit.mat(look.color));
    face.position.z = 0.04;
    group.add(rim, face);
    if (id !== 'disc' && id !== 'tile' && id !== 'fresh') {
      const hole = new Mesh(new CylinderGeometry(0.052, 0.052, 0.01, 14), kit.mat('#33231c'));
      hole.rotation.x = Math.PI / 2;
      hole.position.z = 0.194;
      const ring = new Mesh(new TorusGeometry(0.066, 0.018, 8, 18), kit.mat(look.shade));
      ring.position.z = 0.192;
      group.add(hole, ring);
      if (id === 'leaf' || id === 'drop') {
        hole.position.y = ring.position.y = -0.05;
      }
    }
    return group;
  }).geometry as BufferGeometry;
}

/** The same bead, small and flat, for the hundreds in the blanket. */
export function clothBeadGeometry(kit: Kit, id: PieceId): BufferGeometry {
  return kit.bake(`cloth-${id}`, () => {
    const group = new Group();
    const look = lookOf(id);
    const rim = new Mesh(slab(shapeOf(look.path), 0.05, 0, 4), kit.mat(TONES.cream));
    const face = new Mesh(slab(shapeOf(look.path, 0.78), 0.05, 0, 4), kit.mat(look.color));
    face.position.z = 0.05;
    group.add(rim, face);
    return group;
  }).geometry as BufferGeometry;
}

/** The glossy glaze every bead shares. */
export const glaze = () =>
  new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.02 });

/** A flat board with round corners, its front face at z = 0. */
export function plaque(width: number, height: number, radius: number, depth = 0.08) {
  const x = width / 2;
  const y = height / 2;
  const r = Math.min(radius, x, y);
  const shape = new Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  const geometry = slab(shape, depth, 0.02, 6);
  geometry.translate(0, 0, -depth - 0.02);
  return geometry;
}

// ---- Tilda ---------------------------------------------------------------------------------------

/** A ball pulled into shape, its seam welded so it shades as one skin. */
function sculpt(shape: (point: Vector3) => void, radial = 26, rings = 18): BufferGeometry {
  const ball = new SphereGeometry(1, radial, rings);
  ball.deleteAttribute('uv');
  ball.deleteAttribute('normal');
  const geometry = mergeVertices(ball, 1e-4);
  ball.dispose();
  const position = geometry.getAttribute('position');
  const point = new Vector3();
  for (let index = 0; index < position.count; index++) {
    shape(point.fromBufferAttribute(position, index));
    position.setXYZ(index, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** One feather: a long flat drop from the root (y = 0) down to its tip. */
function feather(kit: Kit, material: Material, length: number, width: number, thick = 0.03) {
  const geometry = kit.shape('feather', () =>
    sculpt(
      (p) => {
        const along = (1 - p.y) / 2;
        const wide = Math.sin(Math.min(1, along * 1.15 + 0.12) * Math.PI) ** 0.6;
        p.x *= wide;
        p.y = -along;
      },
      12,
      10,
    ),
  );
  const mesh = new Mesh(geometry, material);
  mesh.scale.set(width, length, thick);
  return mesh;
}

/**
 * Tilda the weaver bird, facing the camera (+z) with her claws on the beam at the root: a round
 * golden body, the weaver's dark mask with big bright eyes, a stout beak, a crest, layered
 * wings that fold and flap, a fanned tail and a woven scarf. About 1.15 units tall.
 */
export class Tilda {
  readonly root = new Group();
  /** Everything above the legs: leans and squashes. */
  readonly body = new Group();
  readonly head = new Group();
  readonly wings: [Group, Group] = [new Group(), new Group()];
  readonly tail = new Group();
  readonly beak = new Group();
  private readonly lids: Mesh[] = [];
  private readonly eyes: Group[] = [];

  constructor(kit: Kit) {
    const { root, body, head } = this;
    const legs = kit.bake('tilda-legs', () => {
      const group = new Group();
      const skin = kit.mat(TONES.leg);
      for (const side of [-1, 1]) {
        const x = side * 0.13;
        group.add(kit.rod(skin, new Vector3(x, 0.24, 0), new Vector3(x * 1.1, 0.03, 0.02), 0.028));
        for (const turn of [-0.5, 0, 0.5])
          group.add(
            kit.rod(
              skin,
              new Vector3(x * 1.1, 0.03, 0.02),
              new Vector3(x * 1.1 + turn * 0.13, 0, 0.16),
              0.026,
              0.016,
            ),
          );
      }
      return group;
    });
    root.add(legs, body);
    body.position.y = 0.2;

    const trunk = kit.bake('tilda-body', () => {
      const group = new Group();
      const shape = new Mesh(
        sculpt((p) => {
          // A plump pear, fuller below and drawn back to the tail.
          const low = (1 - p.y) / 2;
          p.x *= 0.36 + 0.07 * low;
          p.z = p.z * (0.33 + 0.05 * low) - 0.1 * Math.max(0, -p.z) * low;
          p.y = p.y * 0.4 + 0.38;
        }),
        kit.mat(TONES.bird),
      );
      group.add(shape, kit.blob(kit.mat(TONES.belly), 0.27, 0.29, 0.2, 0, 0.31, 0.2));
      // Two rows of soft breast feathers.
      for (const [y, count, reach] of [
        [0.34, 5, 0.19],
        [0.22, 4, 0.16],
      ])
        for (let n = 0; n < count; n++) {
          const k = n / (count - 1) - 0.5;
          const tuft = kit.blob(
            kit.mat('#ffe58c'),
            0.05,
            0.035,
            0.02,
            k * 2 * reach,
            y - Math.abs(k) * 0.05,
            0.385 - Math.abs(k) * 0.13,
          );
          group.add(tuft);
        }
      // The scarf, woven in two colours, with its ends hanging to one side.
      const scarf = new Mesh(new TorusGeometry(0.265, 0.062, 10, 28), kit.mat(TONES.scarf));
      scarf.rotation.x = Math.PI / 2 - 0.12;
      scarf.position.set(0, 0.68, 0.02);
      scarf.scale.set(1, 0.95, 1);
      group.add(scarf);
      for (let n = 0; n < 9; n++) {
        const a = (n / 9) * Math.PI * 2 + 0.2;
        group.add(
          kit.blob(
            kit.mat('#ffe9a8'),
            0.024,
            0.024,
            0.024,
            Math.cos(a) * 0.322,
            0.68 - Math.sin(a) * 0.035,
            0.02 + Math.sin(a) * 0.306,
          ),
        );
      }
      for (const [x, tone, turn] of [
        [0.13, TONES.scarf, 0.18],
        [0.2, '#b52f66', 0.42],
      ] as const) {
        const end = new Mesh(new BoxGeometry(0.085, 0.24, 0.03), kit.mat(tone));
        end.position.set(x, 0.55, 0.3);
        end.rotation.set(-0.12, 0.2, turn);
        group.add(end);
      }
      group.add(kit.blob(kit.mat('#c93673'), 0.055, 0.05, 0.05, 0.12, 0.67, 0.31));
      return group;
    });
    trunk.castShadow = true;
    body.add(trunk);

    // The tail: a fan of feathers behind her, seen past her side.
    const fan = kit.bake('tilda-tail', () => {
      const group = new Group();
      for (let n = 0; n < 5; n++) {
        const plume = feather(kit, kit.mat(n % 2 ? TONES.wing : TONES.wingDark), 0.52, 0.075);
        plume.rotation.z = (n - 2) * 0.2;
        plume.position.z = -0.01 * Math.abs(n - 2);
        group.add(plume);
      }
      return group;
    });
    fan.castShadow = true;
    this.tail.add(fan);
    this.tail.position.set(0, 0.16, -0.28);
    this.tail.rotation.set(0.75, 0, 0);
    body.add(this.tail);

    this.wings.forEach((wing, index) => {
      const side = index === 0 ? -1 : 1;
      const mesh = kit.bake(`tilda-wing${side}`, () => {
        const group = new Group();
        for (let n = 0; n < 4; n++) {
          const long = feather(kit, kit.mat(TONES.wingDark), 0.5 - n * 0.055, 0.075);
          long.position.set(side * 0.015 * n, -0.05, -0.05 + n * 0.012);
          long.rotation.z = side * (0.02 + n * 0.17);
          const cover = feather(kit, kit.mat(TONES.wing), 0.34 - n * 0.03, 0.08);
          cover.position.set(side * 0.02 * n, -0.02, 0.0 + n * 0.012);
          cover.rotation.z = side * (0.0 + n * 0.19);
          group.add(long, cover);
        }
        group.add(kit.blob(kit.mat(TONES.birdDeep), 0.1, 0.12, 0.07, side * 0.02, -0.05, 0.03));
        return group;
      });
      mesh.castShadow = true;
      wing.add(mesh);
      wing.position.set(side * 0.35, 0.6, 0.02);
      body.add(wing);
    });

    head.position.set(0, 0.86, 0.04);
    body.add(head);
    const skull = kit.bake('tilda-head', () => {
      const group = new Group();
      group.add(kit.blob(kit.mat(TONES.bird), 0.33, 0.3, 0.3));
      // The mask runs from the beak over both cheeks; the crown is a deeper gold.
      group.add(
        kit.blob(kit.mat(TONES.mask), 0.285, 0.185, 0.2, 0, -0.045, 0.135),
        kit.blob(kit.mat(TONES.birdDeep), 0.26, 0.14, 0.24, 0, 0.17, 0),
      );
      for (const [turn, long, x] of [
        [0.42, 0.2, -0.05],
        [0.05, 0.26, 0],
        [-0.34, 0.2, 0.05],
      ]) {
        const plume = feather(kit, kit.mat(turn === 0.05 ? '#ff9f2e' : TONES.birdDeep), long, 0.05);
        plume.rotation.set(0.35, 0, Math.PI + turn);
        plume.position.set(x, 0.24, -0.02);
        group.add(plume);
      }
      for (const side of [-1, 1])
        group.add(kit.blob(kit.mat('#ff9db0'), 0.05, 0.032, 0.02, side * 0.21, -0.1, 0.262));
      return group;
    });
    skull.castShadow = true;
    head.add(skull);

    const white = kit.mat('#ffffff', { roughness: 0.3 });
    const dark = kit.mat('#241612', { roughness: 0.2 });
    const glint = kit.mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.7 });
    for (const side of [-1, 1]) {
      const eye = new Group();
      eye.position.set(side * 0.125, 0.035, 0.285);
      eye.rotation.y = side * 0.28;
      eye.add(
        kit.blob(white, 0.092, 0.1, 0.05),
        kit.blob(dark, 0.058, 0.066, 0.03, -side * 0.012, -0.004, 0.034),
        kit.blob(glint, 0.02, 0.022, 0.012, 0.012, 0.026, 0.062),
      );
      const lid = kit.blob(kit.mat(TONES.mask), 0.098, 0.106, 0.056);
      lid.visible = false;
      eye.add(lid);
      this.eyes.push(eye);
      this.lids.push(lid);
      head.add(eye);
    }

    const horn = kit.mat(TONES.beak, { roughness: 0.45 });
    const upper = new Mesh(kit.cone, horn);
    upper.scale.set(0.085, 0.24, 0.075);
    upper.rotation.x = Math.PI / 2 + 0.12;
    upper.position.set(0, -0.05, 0.4);
    const lower = new Mesh(kit.cone, horn);
    lower.scale.set(0.06, 0.16, 0.045);
    lower.position.set(0, 0, 0.07);
    lower.rotation.x = Math.PI / 2;
    this.beak.add(lower);
    this.beak.position.set(0, -0.098, 0.3);
    head.add(upper, this.beak);
  }

  /** 1 is wide open, 0 shut. */
  setEyes(open: number) {
    const shut = open < 0.35;
    for (const lid of this.lids) lid.visible = shut;
    for (const eye of this.eyes) eye.scale.y = shut ? 0.5 : 0.6 + 0.4 * open;
  }

  /** 0 folds the wings against her sides, 1 spreads them wide. */
  setWings(spread: number, beat = 0) {
    this.wings.forEach((wing, index) => {
      const side = index === 0 ? -1 : 1;
      wing.rotation.set(0.12 * (1 - spread), 0, side * (0.08 + spread * 1.75 + beat));
    });
  }
}

// ---- The loom ------------------------------------------------------------------------------------

/** One post, 1 unit tall with its foot at the root: turned rings, and a ball on top. */
export function makePost(kit: Kit): Mesh {
  const post = kit.bake('loom-post', () => {
    const group = new Group();
    const wood = kit.mat(TONES.wood);
    const dark = kit.mat(TONES.woodDark);
    const light = kit.mat(TONES.woodLight);
    group.add(kit.can(wood, 0.15, 1, 0, 0.5, 0));
    for (const y of [0.1, 0.36, 0.64, 0.9]) {
      group.add(kit.can(dark, 0.175, 0.012, 0, y - 0.012, 0));
      group.add(kit.can(light, 0.185, 0.016, 0, y, 0));
      group.add(kit.can(dark, 0.175, 0.012, 0, y + 0.012, 0));
    }
    return group;
  });
  post.castShadow = post.receiveShadow = true;
  return post;
}

/** What crowns a post, and the foot it stands on. */
export function makeKnob(kit: Kit): Mesh {
  const knob = kit.bake('loom-knob', () => {
    const group = new Group();
    group.add(
      kit.can(kit.mat(TONES.woodDark), 0.2, 0.08, 0, 0.04, 0),
      kit.blob(kit.mat(TONES.gold), 0.2, 0.2, 0.2, 0, 0.24, 0),
      kit.blob(kit.mat('#ffdf83'), 0.06, 0.06, 0.03, -0.07, 0.31, 0.15),
    );
    return group;
  });
  knob.castShadow = true;
  return knob;
}
export function makeFoot(kit: Kit): Mesh {
  const foot = kit.bake('loom-foot', () => {
    const group = new Group();
    const profile = [
      [0.001, 0],
      [0.42, 0],
      [0.44, 0.08],
      [0.3, 0.16],
      [0.2, 0.26],
      [0.001, 0.28],
    ].map(([r, y]) => new Vector2(r, y));
    group.add(new Mesh(new LatheGeometry(profile, 20), kit.mat(TONES.woodDark)));
    return group;
  });
  foot.castShadow = foot.receiveShadow = true;
  return foot;
}

/** A beam along x, 1 unit long and centred, with darker ends. */
export function makeBeam(kit: Kit): Mesh {
  const beam = kit.bake('loom-beam', () => {
    const group = new Group();
    const bar = kit.can(kit.mat(TONES.woodLight), 0.15, 1);
    bar.rotation.z = Math.PI / 2;
    group.add(bar);
    for (const side of [-1, 1]) {
      const cap = kit.can(kit.mat(TONES.woodDark), 0.18, 0.03, side * 0.486);
      cap.rotation.z = Math.PI / 2;
      group.add(cap);
    }
    return group;
  });
  beam.castShadow = beam.receiveShadow = true;
  return beam;
}

/** Tilda's shuttle: a slim boat with a bobbin of thread in its middle, along x. */
export function makeShuttle(kit: Kit, golden: boolean): Mesh {
  const wood = golden ? TONES.gold : TONES.wood;
  const shuttle = kit.bake(`shuttle-${golden}`, () => {
    const group = new Group();
    const hull = new Mesh(
      sculpt((p) => {
        const slim = Math.sqrt(Math.max(0, 1 - Math.abs(p.x) ** 1.5));
        p.z *= 0.16 * (0.35 + 0.65 * slim);
        p.y *= 0.13 * (0.35 + 0.65 * slim);
        p.x *= 0.62;
      }),
      kit.mat(wood),
    );
    group.add(
      hull,
      kit.blob(kit.mat(golden ? '#c07a00' : TONES.woodDark), 0.3, 0.09, 0.05, 0, 0, 0.12),
    );
    const bobbin = kit.can(kit.mat(golden ? '#fff3c4' : '#ff86bd'), 0.07, 0.36, 0, 0, 0.13);
    bobbin.rotation.z = Math.PI / 2;
    group.add(bobbin);
    return group;
  });
  shuttle.castShadow = true;
  return shuttle;
}

/** The golden frame a piece is stamped with: four rails that keep their thickness. */
export class StampFrame {
  readonly root = new Group();
  private readonly rails: Mesh[] = [];
  private readonly corners: Mesh[] = [];

  constructor(kit: Kit, material: Material) {
    const box = kit.shape('rail', () => new BoxGeometry(1, 1, 1));
    for (let n = 0; n < 4; n++) {
      const rail = new Mesh(box, material);
      const corner = kit.blob(material, 0.085, 0.085, 0.085);
      rail.castShadow = corner.castShadow = true;
      this.rails.push(rail);
      this.corners.push(corner);
      this.root.add(rail, corner);
    }
    this.root.visible = false;
  }

  /** Sizes the frame round its own middle. */
  setSize(width: number, height: number) {
    const x = width / 2;
    const y = height / 2;
    this.rails.forEach((rail, n) => {
      const side = n % 2 ? 1 : -1;
      if (n < 2) {
        rail.position.set(0, side * y, 0);
        rail.scale.set(width, 0.1, 0.16);
      } else {
        rail.position.set(side * x, 0, 0);
        rail.scale.set(0.1, height, 0.16);
      }
    });
    this.corners.forEach((corner, n) => {
      corner.position.set(n % 2 ? x : -x, n < 2 ? -y : y, 0);
    });
  }
}

// ---- The clearing --------------------------------------------------------------------------------

/** The sky behind the trees: late sun, from peach at the horizon to a soft blue. */
export function makeSky(): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const fall = c.createLinearGradient(0, 0, 0, 256);
  fall.addColorStop(0, '#8fcdf0');
  fall.addColorStop(0.45, '#cfeaf0');
  fall.addColorStop(0.72, '#ffe9bd');
  fall.addColorStop(1, '#ffd49b');
  c.fillStyle = fall;
  c.fillRect(0, 0, 4, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const sky = new Mesh(
    new PlaneGeometry(150, 34),
    new MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  sky.position.set(0, 6, -34);
  return sky;
}

/**
 * The clearing behind the loom: round festival trees, a wall of forest, two striped tents,
 * toadstools and flowers. One baked mesh, `clear` units left free in the middle.
 */
export function makeForest(kit: Kit, clear: number): Mesh {
  const forest = kit.bake(`forest${clear}`, () => {
    const random = seeded(41);
    const group = new Group();
    const between = (a: number, b: number) => a + random() * (b - a);
    const trunk = kit.mat('#8a5f3f');
    const crowns = [
      ['#7cc35c', '#93d06c', '#69b052'],
      ['#f2b04c', '#f7c468', '#e59a3a'],
      ['#5fae74', '#74bd85', '#4f9c66'],
      ['#ef8f7c', '#f5a693', '#e17a68'],
    ].map((tones) => tones.map((tone) => kit.mat(tone)));
    const tree = (x: number, z: number, height: number, tones: readonly Material[]) => {
      const lean = between(-0.12, 0.12);
      group.add(
        kit.rod(
          trunk,
          new Vector3(x, -0.1, z),
          new Vector3(x + lean, height * 0.7, z),
          height * 0.055,
          height * 0.032,
        ),
      );
      const r = height * 0.27;
      for (const [dx, dy, dz, k] of [
        [0, 0.78, 0, 1],
        [-0.72, 0.62, 0.1, 0.72],
        [0.74, 0.64, 0, 0.76],
        [-0.3, 1.0, -0.15, 0.68],
        [0.38, 0.95, 0.1, 0.62],
        [0.05, 0.6, 0.5, 0.7],
      ])
        group.add(
          kit.blob(
            tones[Math.floor(random() * 3)],
            r * k,
            r * k * 0.88,
            r * k,
            x + lean + dx * r,
            height * dy,
            z + dz * r,
          ),
        );
    };
    // The wall of forest, darker with distance.
    const far = ['#5fa58a', '#6bb092', '#559a80'].map((tone) => kit.mat(tone));
    const farther = ['#86bfb0', '#93c9b8', '#7bb5a6'].map((tone) => kit.mat(tone));
    for (let x = -30; x < 30; x += 2.3) {
      tree(x + between(-0.6, 0.6), between(-23, -20), between(6.4, 8.4), farther);
      tree(x + between(-0.6, 0.6), between(-16, -13.5), between(4.4, 6.2), far);
    }
    // Festival trees on both sides of the loom, and smaller ones behind it.
    for (const side of [-1, 1])
      for (const [out, z, height, tone] of [
        [1.4, -2.6, 5.2, side < 0 ? 0 : 1],
        [3.9, -4.4, 6, side < 0 ? 1 : 2],
        [6.8, -3.4, 5.4, side < 0 ? 2 : 0],
        [9.8, -5, 6.2, 3],
      ])
        tree(side * (clear + out), z, height, crowns[tone]);
    for (let x = -clear + 0.6; x < clear; x += 2.5)
      tree(
        x + between(-0.5, 0.5),
        between(-10.4, -8.6),
        between(3.1, 4.3),
        crowns[Math.floor(random() * 4)],
      );
    // Tents, striped like sweets.
    for (const [x, z, a] of [
      [-clear * 0.62, -6.4, '#ef6f8d'],
      [clear * 0.55, -7.2, '#5b9fe0'],
    ] as const) {
      const cloth = kit.mat(a);
      const pale = kit.mat('#fff6e2');
      for (let n = 0; n < 12; n++) {
        const roof = new Mesh(
          new CylinderGeometry(0.02, 1.25, 1.15, 2, 1, true, (n / 12) * Math.PI * 2, Math.PI / 6),
          kit.mat(n % 2 ? a : '#fff6e2', { side: DoubleSide }),
        );
        roof.position.set(x, 1.75, z);
        group.add(roof);
        const wall = new Mesh(
          new CylinderGeometry(1.08, 1.08, 1.2, 2, 1, true, (n / 12) * Math.PI * 2, Math.PI / 6),
          kit.mat(n % 2 ? '#fff6e2' : a, { side: DoubleSide }),
        );
        wall.position.set(x, 0.6, z);
        group.add(wall);
      }
      group.add(
        kit.rod(trunk, new Vector3(x, 2.2, z), new Vector3(x, 2.75, z), 0.03),
        kit.blob(cloth, 0.2, 0.09, 0.02, x + 0.2, 2.66, z),
        kit.blob(pale, 0.07, 0.07, 0.07, x, 2.32, z),
      );
    }
    // Bushes, toadstools, stones and flowers.
    const bush = ['#86cc62', '#76bd56', '#9bd977'].map((tone) => kit.mat(tone));
    for (let n = 0; n < 26; n++) {
      const x = between(-clear - 11, clear + 11);
      const z = Math.abs(x) < clear + 0.6 ? between(-7.6, -5.4) : between(-6, -1.2);
      const r = between(0.35, 0.75);
      for (const k of [-0.8, 0, 0.8])
        group.add(
          kit.blob(
            bush[Math.floor(random() * 3)],
            r,
            r * 0.8,
            r,
            x + k * r,
            r * (k ? 0.45 : 0.68),
            z,
          ),
        );
    }
    const cap = kit.mat('#e8505b');
    const dot = kit.mat('#fff8ec');
    for (const [x, z, k] of [
      [-clear - 1.1, 0.5, 1],
      [-clear - 1.65, 0.8, 0.62],
      [clear + 1.25, 0.35, 0.85],
      [clear + 0.85, 0.85, 0.5],
    ]) {
      group.add(
        kit.can(kit.mat('#fbefd8'), 0.13 * k, 0.5 * k, x, 0.25 * k, z),
        kit.blob(cap, 0.4 * k, 0.27 * k, 0.4 * k, x, 0.52 * k, z),
      );
      for (let n = 0; n < 6; n++) {
        const turn = (n / 6) * Math.PI * 2 + 0.3;
        group.add(
          kit.blob(
            dot,
            0.055 * k,
            0.04 * k,
            0.055 * k,
            x + Math.sin(turn) * 0.27 * k,
            0.69 * k,
            z + Math.cos(turn) * 0.27 * k,
          ),
        );
      }
    }
    const blooms = ['#ffffff', '#ffd65c', '#ff8fb8', '#b98af0', '#ff7a6b'].map((tone) =>
      kit.mat(tone),
    );
    const stalk = kit.mat('#5fa845');
    for (let n = 0; n < 110; n++) {
      const x = between(-clear - 10, clear + 10);
      const z = between(-6.5, 1.8);
      const y = between(0.1, 0.22);
      group.add(
        kit.blob(stalk, 0.014, y, 0.014, x, y * 0.6, z),
        kit.blob(blooms[n % 5], 0.07, 0.05, 0.07, x, y * 1.3, z),
      );
    }
    // Tufts of grass.
    const blade = kit.mat('#7bbd52');
    for (let n = 0; n < 90; n++) {
      const x = between(-clear - 10, clear + 10);
      const z = between(-7, 2);
      for (const lean of [-0.09, 0, 0.09])
        group.add(
          kit.rod(
            blade,
            new Vector3(x, 0, z),
            new Vector3(x + lean, between(0.14, 0.3), z),
            0.02,
            0.004,
          ),
        );
    }
    return group;
  });
  forest.castShadow = forest.receiveShadow = true;
  return forest;
}

export const PENNANTS = ['#ef6f8d', '#ffc53d', '#5b9fe0', '#7cc35c', '#b07be0'] as const;
export const LANTERNS = ['#ffd257', '#ff9fc0', '#9fe0ff', '#ffb45e'] as const;

/** A point on a cord that hangs between two others; `share` runs from 0 to 1. */
export function cordPoint(from: Vector3, to: Vector3, sag: number, share: number, out: Vector3) {
  return out
    .lerpVectors(from, to, share)
    .setY(from.y + (to.y - from.y) * share - sag * 4 * share * (1 - share));
}

/** A cord of pennants between two points, one baked mesh. */
export function makeBunting(kit: Kit, key: string, from: Vector3, to: Vector3, sag: number): Mesh {
  const bunting = kit.bake(`bunting-${key}`, () => {
    const group = new Group();
    const count = Math.max(6, Math.round(from.distanceTo(to) / 0.62));
    const a = new Vector3();
    const b = new Vector3();
    const flag = new Shape();
    flag.moveTo(-0.2, 0);
    flag.lineTo(0.2, 0);
    flag.lineTo(0, -0.42);
    for (let n = 0; n < count; n++) {
      cordPoint(from, to, sag, n / count, a);
      cordPoint(from, to, sag, (n + 1) / count, b);
      group.add(kit.rod(kit.mat('#fff4dc'), a, b, 0.016));
      const pennant = new Mesh(
        new ExtrudeGeometry(flag, { depth: 0.02, bevelEnabled: false }),
        kit.mat(PENNANTS[n % PENNANTS.length]),
      );
      pennant.position.copy(a).lerp(b, 0.5);
      pennant.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      group.add(pennant);
    }
    return group;
  });
  bunting.castShadow = true;
  return bunting;
}

/** A tint between two colours, without allocating. */
export const mixInto = (out: Color, a: Color, b: Color, share: number) =>
  out.copy(a).lerp(b, share);
