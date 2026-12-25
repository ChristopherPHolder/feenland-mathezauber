import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded, type Random } from '../../core/random';
import type { AnimalKind } from '../../shared/animals/animals';
import { Critter } from '../../shared/three/animals/critter';
import { disposeTree } from '../../shared/three/stage';
import { Kit } from '../../shared/three/toy-kit';
import { LANTERN_COLORS } from './bridge-frame';
import { BENCH_TOP, DECK, LOG, PIECE } from './bridge-layout';

export { Kit };

/*
 * The models of Benno's river, shared by the game's world and its loading scene: Benno the
 * beaver, the hedgehog family, the logs he cuts, the bridge's pilings, his workbench of woven
 * sticks, the lodge with its lanterns, the far bank's trees and a rain cloud. All built from
 * code with the toy kit; static parts are baked into single meshes.
 */

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Wood and fur tones. */
export const TONES = {
  bark: '#9a6a43',
  barkDark: '#7a5133',
  barkPlaced: '#c69a62',
  cut: '#f3dcae',
  heart: '#d9ad6e',
  post: '#8a6040',
  rope: '#e3cc97',
  stick: ['#a87b52', '#94683f', '#b98d61', '#84593a'],
  mud: '#6f5138',
  fur: '#93623f',
  furDark: '#6d452b',
  cream: '#efd6ae',
  nose: '#3a2924',
  tooth: '#f59a2c',
  tail: '#5b473d',
  paw: '#5d4031',
  grass: '#a5d67f',
  water: '#79c3d6',
} as const;

/**
 * A ball pulled into shape: `shape` moves each point of a unit sphere. Its seam is welded, so
 * the surface shades as one smooth skin.
 */
export function sculpt(shape: (point: Vector3) => void, radial = 28, rings = 20): BufferGeometry {
  const ball = new SphereGeometry(1, radial, rings);
  ball.deleteAttribute('uv');
  ball.deleteAttribute('normal');
  const geometry = mergeVertices(ball, 1e-4);
  ball.dispose();
  const position = geometry.getAttribute('position');
  const point = new Vector3();
  for (let index = 0; index < position.count; index++) {
    point.fromBufferAttribute(position, index);
    shape(point);
    position.setXYZ(index, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function canvasTexture(
  width: number,
  height: number,
  paint: (c: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) paint(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** Bark grain: pale with darker streaks along the log, so a vertex colour gives the wood its hue. */
export function barkTexture(random: Random = seeded(7)): CanvasTexture {
  return canvasTexture(256, 128, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 256, 128);
    for (let streak = 0; streak < 90; streak++) {
      const y = random() * 128;
      const x = random() * 256;
      const length = 30 + random() * 110;
      c.strokeStyle = `rgba(70, 40, 20, ${0.06 + random() * 0.16})`;
      c.lineWidth = 1 + random() * 2.5;
      for (const wrap of [-256, 0, 256]) {
        c.beginPath();
        c.moveTo(x + wrap, y);
        c.bezierCurveTo(
          x + wrap + length * 0.3,
          y + (random() - 0.5) * 5,
          x + wrap + length * 0.7,
          y + (random() - 0.5) * 5,
          x + wrap + length,
          y + (random() - 0.5) * 3,
        );
        c.stroke();
      }
    }
  });
}

/** The scales of a beaver's tail: a crosshatch of diamonds. */
function tailTexture(): CanvasTexture {
  return canvasTexture(64, 64, (c) => {
    c.fillStyle = '#6a5348';
    c.fillRect(0, 0, 64, 64);
    c.strokeStyle = 'rgba(40, 28, 22, 0.75)';
    c.lineWidth = 2;
    for (let line = -64; line <= 128; line += 16) {
      c.beginPath();
      c.moveTo(line, 0);
      c.lineTo(line + 64, 64);
      c.moveTo(line, 64);
      c.lineTo(line + 64, 0);
      c.stroke();
    }
  });
}

/** Light lines on water, see-through between them; it tiles both ways. */
export function rippleTexture(random: Random = seeded(11)): CanvasTexture {
  return canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.lineCap = 'round';
    for (let ripple = 0; ripple < 26; ripple++) {
      const x = random() * 256;
      const y = random() * 256;
      const length = 26 + random() * 70;
      const bend = 3 + random() * 5;
      c.strokeStyle = `rgba(255, 255, 255, ${0.35 + random() * 0.5})`;
      c.lineWidth = 1.5 + random() * 2.5;
      for (const wx of [-256, 0, 256])
        for (const wy of [-256, 0, 256]) {
          c.beginPath();
          c.moveTo(x + wx, y + wy);
          c.quadraticCurveTo(x + wx + length / 2, y + wy - bend, x + wx + length, y + wy);
          c.stroke();
        }
    }
  });
}

// ---- Logs ----------------------------------------------------------------------------------------

const RADIAL = 20;
/** How wide the pale band at a log's cut end is. */
const BAND = 0.05;
/** The log's rims along its length, as shares set by `setLength`, with their colours. */
const LOOPS = 6;

/**
 * A log of any length lying along x, centred on its root: bark in the middle, a pale band at
 * each cut end and pale ends with a darker heart. `setLength` moves its points, so cutting a
 * log builds nothing new.
 */
export class Piece {
  readonly root = new Group();
  readonly mesh: Mesh<BufferGeometry, Material>;
  length = 1;
  private readonly position: BufferAttribute;
  private readonly uv: BufferAttribute;
  private rings?: InstancedMesh;

  constructor(
    material: Material,
    readonly radius: number,
    bark: string = TONES.bark,
  ) {
    const ring = RADIAL + 1;
    const count = LOOPS * ring + 2 * (1 + 2 * ring);
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const indices: number[] = [];
    const barkColor = new Color(bark);
    const cut = new Color(TONES.cut);
    const heart = new Color(TONES.heart);
    const put = (at: number, y: number, z: number, n: Vector3, color: Color) => {
      positions.set([0, y, z], at * 3);
      normals.set([n.x, n.y, n.z], at * 3);
      colors.set([color.r, color.g, color.b], at * 3);
    };
    const normal = new Vector3();
    // Six rims along the side: pale, pale | bark, bark | pale, pale.
    for (let loop = 0; loop < LOOPS; loop++) {
      const color = loop < 2 || loop > 3 ? cut : barkColor;
      for (let step = 0; step <= RADIAL; step++) {
        const angle = (step / RADIAL) * Math.PI * 2;
        normal.set(0, Math.cos(angle), Math.sin(angle));
        put(loop * ring + step, normal.y * radius, normal.z * radius, normal, color);
        uvs[(loop * ring + step) * 2 + 1] = step / RADIAL;
      }
    }
    for (const pair of [0, 2, 4])
      for (let step = 0; step < RADIAL; step++) {
        const a = pair * ring + step;
        const b = (pair + 1) * ring + step;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    // The two ends: a heart, a middle ring and the rim.
    let at = LOOPS * ring;
    for (const side of [-1, 1]) {
      normal.set(side, 0, 0);
      const centre = at++;
      put(centre, 0, 0, normal, heart);
      const middle = at;
      for (let step = 0; step <= RADIAL; step++) {
        const angle = (step / RADIAL) * Math.PI * 2;
        put(at++, Math.cos(angle) * radius * 0.5, Math.sin(angle) * radius * 0.5, normal, heart);
      }
      const rim = at;
      for (let step = 0; step <= RADIAL; step++) {
        const angle = (step / RADIAL) * Math.PI * 2;
        put(at++, Math.cos(angle) * radius, Math.sin(angle) * radius, normal, cut);
      }
      for (let step = 0; step < RADIAL; step++) {
        const flip = side > 0;
        const tri = (a: number, b: number, c: number) =>
          flip ? indices.push(a, b, c) : indices.push(a, c, b);
        tri(centre, middle + step, middle + step + 1);
        tri(middle + step, rim + step, rim + step + 1);
        tri(middle + step, rim + step + 1, middle + step + 1);
      }
    }
    const geometry = new BufferGeometry();
    this.position = new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage);
    this.uv = new BufferAttribute(uvs, 2).setUsage(DynamicDrawUsage);
    geometry.setAttribute('position', this.position);
    geometry.setAttribute('normal', new BufferAttribute(normals, 3));
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    geometry.setAttribute('uv', this.uv);
    geometry.setIndex(indices);
    this.mesh = new Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.root.add(this.mesh);
    this.setLength(1);
  }

  setLength(length: number) {
    this.length = Math.max(0.001, length);
    const half = this.length / 2;
    const band = Math.min(BAND, this.length * 0.2);
    const xs = [-half, -half + band, -half + band, half - band, half - band, half];
    const ring = RADIAL + 1;
    for (let loop = 0; loop < LOOPS; loop++)
      for (let step = 0; step <= RADIAL; step++) {
        const index = loop * ring + step;
        this.position.setX(index, xs[loop]);
        this.uv.setX(index, xs[loop] * 0.22);
      }
    let at = LOOPS * ring;
    for (const side of [-1, 1]) {
      for (let index = 0; index < 1 + 2 * ring; index++) this.position.setX(at++, side * half);
    }
    this.position.needsUpdate = true;
    this.uv.needsUpdate = true;
    this.mesh.geometry.computeBoundingSphere();
  }

  /**
   * Thin dark rings round the log at these places (x from the log's middle): one per step of
   * the ruler, so the log shows its units. An empty list hides them.
   */
  setRings(places: readonly number[], width: number, material: Material) {
    if (!this.rings) {
      const band = new CylinderGeometry(
        this.radius * 1.012,
        this.radius * 1.012,
        1,
        RADIAL,
        1,
        true,
      );
      band.rotateZ(Math.PI / 2);
      this.rings = new InstancedMesh(band, material, 50);
      this.rings.frustumCulled = false;
      this.root.add(this.rings);
    }
    const matrix = new Matrix4();
    const count = Math.min(50, places.length);
    for (let index = 0; index < count; index++) {
      matrix.makeScale(width, 1, 1).setPosition(places[index], 0, 0);
      this.rings.setMatrixAt(index, matrix);
    }
    this.rings.count = count;
    this.rings.instanceMatrix.needsUpdate = true;
    this.rings.visible = count > 0;
  }
}

/** The bark of every log: vertex colours give the hue, the texture the grain. */
export function barkMaterial(texture: CanvasTexture): MeshStandardMaterial {
  return new MeshStandardMaterial({ vertexColors: true, map: texture, roughness: 0.88 });
}

/** How thick the deck's boards are, and the radius of the two beams they lie on. */
export const BOARD = 0.14;
export const BEAM = (DECK.radius * 2 - BOARD) / 2;
/** Where the two beams run: right behind the deck's front face and right before its back. */
export const BEAM_Y = DECK.top - BOARD - BEAM;
export const BEAM_Z = [DECK.front - BEAM, DECK.back + BEAM] as const;

/** One beam under the deck: a bark log along x from 0 to 1, to be stretched to its length. */
export function deckSectionGeometry(): BufferGeometry {
  const log = new CylinderGeometry(BEAM, BEAM, 1, RADIAL, 1, true);
  log.rotateZ(-Math.PI / 2);
  log.translate(0.5, 0, 0);
  return log;
}

/**
 * One board of the deck: x from 0 to 1, its top at y = 0 and its front end at z = 0, reaching
 * one unit back. The top is a touch darker towards its long edges, so the boards read as boards.
 */
export function boardGeometry(): BufferGeometry {
  const board = new BoxGeometry(1, BOARD, 1, 3, 1, 1);
  board.translate(0.5, -BOARD / 2, -0.5);
  const position = board.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const edge = x < 0.01 || x > 0.99;
    const shade = (edge ? 0.8 : 1) * (position.getY(index) < -0.01 ? 0.82 : 1);
    colors.set([shade, shade, shade], index * 3);
  }
  board.setAttribute('color', new BufferAttribute(colors, 3));
  return board;
}

/**
 * A piling under the deck at x = 0: two posts standing in the water, a cross log on them that
 * the deck's beams rest on, a brace and a rope lashing on each post.
 */
export function pilingGeometry(kit: Kit): BufferGeometry {
  return kit.bake('piling', () => {
    const group = new Group();
    const post = kit.mat(TONES.post);
    const wet = kit.mat('#5f4530');
    const pale = kit.mat(TONES.cut);
    const capY = DECK.top - DECK.radius * 2 - 0.075;
    for (const side of [-1, 1]) {
      const z = PIECE.z + side * 0.36;
      const lean = side * 0.05;
      group.add(
        kit.rod(post, new Vector3(0, -0.5, z + lean * 3), new Vector3(0, capY, z), 0.1, 0.085),
        kit.rod(
          wet,
          new Vector3(0, -0.5, z + lean * 3.02),
          new Vector3(0, 0.14, z + lean * 2.2),
          0.108,
        ),
      );
      const rope = new Mesh(new TorusGeometry(0.095, 0.026, 8, 18), kit.mat(TONES.rope));
      rope.rotation.x = Math.PI / 2;
      rope.position.set(0, capY - 0.14, z);
      const rope2 = rope.clone();
      rope2.position.y -= 0.055;
      group.add(rope, rope2);
    }
    // The cross log the beams lie on, its pale cut end towards the camera, and a brace below.
    group.add(
      kit.rod(
        post,
        new Vector3(0, capY, DECK.back - 0.1),
        new Vector3(0, capY, DECK.front + 0.12),
        0.075,
      ),
      kit.rod(
        kit.mat(TONES.barkDark),
        new Vector3(0, 0.25, PIECE.z - 0.46),
        new Vector3(0, capY - 0.14, PIECE.z + 0.38),
        0.045,
      ),
    );
    const end = kit.can(pale, 0.066, 0.012, 0, capY, DECK.front + 0.12);
    end.rotation.x = Math.PI / 2;
    group.add(end);
    return group;
  }).geometry;
}

/**
 * Benno's workbench: the top of his dam, a long mound of woven sticks with a flat top at
 * `BENCH_TOP`, and the little cross logs the big log lies on.
 */
export function makeBench(kit: Kit, halfWidth = 24): Mesh {
  const bench = kit.bake(`bench${halfWidth}`, () => {
    const random = seeded(31);
    const group = new Group();
    const back = LOG.z - 1.05;
    const front = LOG.z + 0.95;
    const mud = new Mesh(new BoxGeometry(halfWidth * 2, 0.6, front - back), kit.mat(TONES.mud));
    mud.position.set(0, BENCH_TOP - 0.36, (front + back) / 2);
    group.add(mud);
    const sticks = TONES.stick.map((tone) => kit.mat(tone));
    // The top: rows of sticks lying along the dam.
    for (let z = back + 0.03; z < front; z += 0.12) {
      let x = -halfWidth - random() * 0.35;
      while (x < halfWidth - 0.3) {
        // No stick reaches far past the end of the dam.
        const length = Math.min(1.4 + random() * 2.8, halfWidth + random() * 0.35 - x);
        const radius = 0.05 + random() * 0.018;
        const skew = (random() - 0.5) * 0.14;
        group.add(
          kit.rod(
            sticks[Math.floor(random() * sticks.length)],
            new Vector3(x, BENCH_TOP - radius, z - skew),
            new Vector3(x + length, BENCH_TOP - radius * (0.8 + random() * 0.4), z + skew),
            radius,
            radius * (0.7 + random() * 0.3),
          ),
        );
        x += length * (0.82 + random() * 0.3);
      }
    }
    // The front and the back: sticks leaning against the mound, down into the water.
    for (const [edge, out] of [
      [front, 1],
      [back, -1],
    ] as const) {
      for (let x = -halfWidth; x < halfWidth; x += 0.2 + random() * 0.2) {
        const lean = (random() - 0.5) * 0.9;
        group.add(
          kit.rod(
            sticks[Math.floor(random() * sticks.length)],
            new Vector3(x + lean, -0.25, edge + out * (0.2 + random() * 0.12)),
            new Vector3(x, BENCH_TOP - 0.03, edge - out * 0.02),
            0.045 + random() * 0.02,
            0.035,
          ),
        );
      }
    }
    // Cross logs under the big log.
    const pale = kit.mat(TONES.cut);
    for (const x of [-4.4, -2.2, 0, 2.2, 4.4].filter((at) => Math.abs(at) < halfWidth - 0.4)) {
      const y = LOG.y - LOG.radius - 0.05;
      group.add(
        kit.rod(
          kit.mat(TONES.barkDark),
          new Vector3(x, y, LOG.z - 0.36),
          new Vector3(x, y, LOG.z + 0.3),
          0.075,
        ),
        kit.can(pale, 0.07, 0.01, x, y, LOG.z + 0.3),
      );
      const end = group.children[group.children.length - 1];
      end.rotation.x = Math.PI / 2;
    }
    return group;
  });
  bench.receiveShadow = true;
  bench.castShadow = true;
  return bench;
}

// ---- Benno ---------------------------------------------------------------------------------------

/**
 * Benno the beaver, facing the camera (+z), his feet at the root. A stout pear of a body, a
 * broad wedge of a head with a blunt muzzle, small round ears set far back, two long orange
 * incisors, short arms with dark paws, a red neckerchief, a carpenter's pencil behind one ear
 * and the flat scaly paddle of a tail held up at his side.
 */
export class Benno {
  readonly root = new Group();
  /** Leans him forward over the log; turns at his feet. */
  readonly lean = new Group();
  readonly head = new Group();
  readonly arms: [Group, Group] = [new Group(), new Group()];
  readonly tail = new Group();
  readonly ears: [Group, Group] = [new Group(), new Group()];
  readonly eyes: Mesh[] = [];
  readonly teeth: MeshStandardMaterial;
  /** Where his teeth are, in the head's space, for chips and sparkles. */
  readonly bite = new Vector3(0, -0.3, 0.4);

  constructor(kit: Kit) {
    const { root, lean, head } = this;
    root.add(lean);

    const body = kit.bake('benno-body', () => {
      const group = new Group();
      const profile = [
        [0.001, 0.0],
        [0.3, 0.02],
        [0.43, 0.16],
        [0.47, 0.38],
        [0.43, 0.62],
        [0.34, 0.82],
        [0.25, 0.96],
        [0.17, 1.04],
        [0.001, 1.08],
      ].map(([r, y]) => new Vector2(r, y));
      const trunk = new Mesh(new LatheGeometry(profile, 28), kit.mat(TONES.fur));
      trunk.scale.z = 0.9;
      group.add(trunk);
      // The cream belly.
      group.add(kit.blob(kit.mat(TONES.cream), 0.25, 0.3, 0.17, 0, 0.5, 0.27));
      // Big webbed feet.
      for (const side of [-1, 1])
        group.add(kit.blob(kit.mat(TONES.paw), 0.15, 0.05, 0.22, side * 0.24, 0.05, 0.28));
      // The neckerchief and its knot.
      const scarf = new Mesh(new TorusGeometry(0.235, 0.055, 10, 24), kit.mat('#e4574e'));
      scarf.rotation.x = Math.PI / 2 - 0.18;
      scarf.position.set(0, 0.95, 0.03);
      group.add(scarf);
      group.add(
        kit.blob(kit.mat('#e4574e'), 0.07, 0.11, 0.035, 0.1, 0.82, 0.27),
        kit.blob(kit.mat('#cf4a43'), 0.05, 0.09, 0.03, 0.02, 0.83, 0.28),
        kit.blob(kit.mat('#e4574e'), 0.05, 0.045, 0.045, 0.06, 0.9, 0.27),
      );
      return group;
    });
    body.castShadow = true;
    lean.add(body);

    // The tail: a paddle held up at his side, turning at its root.
    const paddle = new Mesh(
      sculpt(
        (p) => {
          // Narrow at the root, widest two thirds along, rounded at the tip.
          const along = (p.y + 1) / 2;
          const wide = 0.3 + 0.7 * Math.sin(Math.min(1, along * 1.25) * Math.PI * 0.62);
          p.x *= 0.19 * wide;
          p.z *= 0.035;
          p.y = along * 0.95;
        },
        20,
        16,
      ),
      new MeshStandardMaterial({ map: tailTexture(), roughness: 0.8 }),
    );
    // The sculpted ball has no texture coordinates of its own: lay the scales flat over it.
    const flat = paddle.geometry.getAttribute('position');
    const uv = new Float32Array(flat.count * 2);
    for (let index = 0; index < flat.count; index++) {
      uv[index * 2] = flat.getX(index) * 3.2;
      uv[index * 2 + 1] = flat.getY(index) * 3.2;
    }
    paddle.geometry.setAttribute('uv', new BufferAttribute(uv, 2));
    paddle.castShadow = true;
    this.tail.add(paddle);
    this.tail.position.set(-0.3, 0.22, -0.12);
    this.tail.rotation.z = 0.62;
    lean.add(this.tail);

    // The arms hang from the shoulders, paws forward on the log.
    this.arms.forEach((arm, index) => {
      const side = index === 0 ? -1 : 1;
      const mesh = kit.bake(`benno-arm${side}`, () => {
        const group = new Group();
        const paw = new Vector3(-side * 0.1, -0.2, 0.36);
        group.add(
          kit.rod(kit.mat(TONES.fur), new Vector3(0, 0, 0), paw, 0.105, 0.075),
          kit.blob(kit.mat(TONES.fur), 0.11, 0.11, 0.11),
          kit.blob(kit.mat(TONES.paw), 0.08, 0.06, 0.095, paw.x, paw.y - 0.01, paw.z + 0.03),
        );
        return group;
      });
      mesh.castShadow = true;
      arm.add(mesh);
      arm.position.set(side * 0.31, 0.84, 0.1);
      lean.add(arm);
    });

    // The head.
    head.position.set(0, 1.16, 0.08);
    lean.add(head);
    const skull = kit.bake('benno-head', () => {
      const group = new Group();
      const fur = kit.mat(TONES.fur);
      const shape = new Mesh(
        sculpt((p) => {
          const front = smoothstep(-0.1, 1, p.z);
          const low = smoothstep(0.5, -0.7, p.y);
          const muzzle = front * low;
          // The muzzle pushes forward and stays broad and blunt.
          p.z *= 1 + 0.5 * muzzle;
          p.x *= 1 - 0.2 * muzzle * smoothstep(0.5, 1, p.z);
          // Full cheeks low down, a flatter crown on top.
          p.x *= 1 + 0.2 * Math.exp(-(((p.y + 0.32) / 0.42) ** 2)) * (1 - 0.5 * front);
          if (p.y > 0.45) p.y = 0.45 + (p.y - 0.45) * 0.72;
          p.x *= 0.36;
          p.y *= 0.32;
          p.z *= 0.33;
        }),
        fur,
      );
      group.add(shape);
      const cream = kit.mat(TONES.cream);
      // Whisker pads, the chin and the nose.
      for (const side of [-1, 1]) {
        group.add(kit.blob(cream, 0.125, 0.1, 0.1, side * 0.09, -0.115, 0.36));
        // Whiskers.
        for (const rise of [-0.03, 0.03])
          group.add(
            kit.rod(
              kit.mat('#fff6e4'),
              new Vector3(side * 0.16, -0.11 + rise * 0.6, 0.4),
              new Vector3(side * 0.38, -0.1 + rise * 3, 0.36),
              0.008,
              0.004,
            ),
          );
        // Brows, a tuft over each eye.
        const brow = kit.blob(kit.mat(TONES.furDark), 0.065, 0.02, 0.04, side * 0.155, 0.18, 0.25);
        brow.rotation.z = -side * 0.1;
        group.add(brow);
      }
      group.add(kit.blob(cream, 0.1, 0.07, 0.09, 0, -0.235, 0.27));
      group.add(kit.blob(kit.mat(TONES.nose), 0.075, 0.055, 0.055, 0, -0.03, 0.455));
      // The pencil behind his ear.
      const from = new Vector3(0.3, 0.02, -0.06);
      const to = new Vector3(0.4, 0.33, 0.1);
      group.add(
        kit.rod(kit.mat('#f6c545'), from, to, 0.022),
        kit.rod(kit.mat('#f3dcae'), to, to.clone().lerp(from, -0.14), 0.022, 0.004),
        kit.rod(kit.mat('#ef8f9c'), from.clone().lerp(to, -0.12), from, 0.023),
      );
      return group;
    });
    skull.castShadow = true;
    head.add(skull);

    // Ears: small, round and far back, each on its own hinge so they can droop.
    this.ears.forEach((ear, index) => {
      const side = index === 0 ? -1 : 1;
      const mesh = kit.bake('benno-ear', () => {
        const group = new Group();
        group.add(
          kit.blob(kit.mat(TONES.furDark), 0.085, 0.085, 0.04, 0, 0.06, 0),
          kit.blob(kit.mat('#d99a8b'), 0.05, 0.05, 0.02, 0, 0.055, 0.03),
        );
        return group;
      });
      ear.add(mesh);
      ear.position.set(side * 0.25, 0.2, -0.04);
      ear.rotation.z = -side * 0.5;
      head.add(ear);
    });

    // Eyes: dark and shiny; they close by flattening.
    const eye = kit.mat('#1e1512', { roughness: 0.25 });
    const glint = kit.mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 });
    for (const side of [-1, 1]) {
      const ball = kit.blob(eye, 0.05, 0.056, 0.035, side * 0.155, 0.065, 0.275);
      const spark = new Mesh(kit.smallBall, glint);
      spark.scale.set(0.3, 0.27, 0.3);
      spark.position.set(0.3, 0.3, 0.75);
      ball.add(spark);
      head.add(ball);
      this.eyes.push(ball);
    }

    // The incisors: long, orange, side by side.
    this.teeth = new MeshStandardMaterial({
      color: TONES.tooth,
      roughness: 0.3,
      emissive: '#000000',
    });
    const tooth = new BoxGeometry(0.066, 0.17, 0.035, 2, 2, 1);
    for (const side of [-1, 1]) {
      const mesh = new Mesh(tooth, this.teeth);
      mesh.position.set(side * 0.037, -0.225, 0.385);
      mesh.rotation.x = 0.12;
      head.add(mesh);
    }
  }

  /** Blink: 1 is wide open, 0 shut. */
  setEyes(open: number) {
    for (const eye of this.eyes) eye.scale.y = 0.056 * Math.max(0.08, open);
  }
}

// ---- Hedgehogs -----------------------------------------------------------------------------------

/** A big leaf for an umbrella. */
function leafUmbrella(kit: Kit): Mesh {
  return kit.bake('leaf-umbrella', () => {
    const group = new Group();
    const green = kit.mat('#6fbf5a');
    group.add(kit.rod(kit.mat('#5c9a48'), new Vector3(0, 0, 0), new Vector3(0.02, 0.62, 0), 0.02));
    const blade = new Mesh(
      sculpt(
        (p) => {
          // A broad leaf with a point, drooping at its rim.
          const rim = p.x * p.x + p.z * p.z;
          p.y = 0.62 - rim * 0.16 + p.y * 0.02;
          p.x *= 0.52 * (1 + 0.15 * Math.max(0, p.x));
          p.z *= 0.42;
        },
        16,
        10,
      ),
      green,
    );
    group.add(
      blade,
      kit.rod(kit.mat('#8fd37a'), new Vector3(-0.45, 0.5, 0), new Vector3(0.52, 0.49, 0), 0.012),
    );
    return group;
  });
}

/** Somebody who walks over the bridge. */
export interface Walker {
  readonly root: Group;
  readonly size: number;
  readonly umbrella: Group;
  /** Its walk cycle, in radians. */
  phase: number;
  /** Legs and body for this frame: `walk` 0 (standing) to 1, `hop` in its own units. */
  pose(walk: number, hop: number, sway: number): void;
}

/**
 * A hedgehog walking to the right (+x), its feet at the root: a pointed snout with a black
 * nose, a soft pale face and belly, and a coat of spines swept back. The feet are their own
 * meshes so it can patter.
 */
export class Hedgehog implements Walker {
  readonly root = new Group();
  readonly body: Mesh;
  readonly feet: Mesh[] = [];
  readonly umbrella = new Group();
  /** Its walk cycle, in radians. */
  phase = 0;

  constructor(
    kit: Kit,
    readonly size: number,
    scarf: string,
    pack: boolean,
  ) {
    this.body = kit.bake(`hedgehog-${scarf}-${pack}`, () => {
      const group = new Group();
      const skin = kit.mat('#e6c39a');
      const under = new Mesh(
        sculpt((p) => {
          const snout = smoothstep(0.05, 1, p.x);
          p.x *= 1 + 0.42 * snout;
          p.y *= 1 - 0.5 * snout;
          p.z *= 1 - 0.62 * snout;
          p.y -= 0.12 * snout;
          p.x *= 0.5;
          p.y *= 0.3;
          p.z *= 0.33;
        }),
        skin,
      );
      under.position.y = 0.31;
      group.add(under);
      // The coat: a dome over the back, bristling with spines.
      const centre = new Vector3(-0.1, 0.4, 0);
      const radii = new Vector3(0.45, 0.33, 0.38);
      const coat = new Mesh(
        sculpt(
          (p) => {
            p.multiply(radii);
          },
          20,
          14,
        ),
        kit.mat('#70503a'),
      );
      coat.position.copy(centre);
      group.add(coat);
      const tones = ['#5e4230', '#7d5c45', '#a9896a'].map((tone) => kit.mat(tone));
      const direction = new Vector3();
      const sweep = new Vector3();
      for (let index = 0; index < 150; index++) {
        // Even points on a ball, keeping those on the back and the sides.
        const y = 1 - (index / 149) * 2;
        const ring = Math.sqrt(1 - y * y);
        const turn = index * 2.399963;
        direction.set(Math.cos(turn) * ring, y, Math.sin(turn) * ring);
        if (direction.y < -0.3 || direction.x > 0.62) continue;
        const from = direction.clone().multiply(radii).multiplyScalar(0.94).add(centre);
        sweep
          .copy(direction)
          .add(new Vector3(-0.55, 0.2, 0))
          .normalize();
        group.add(
          kit.rod(tones[index % 3], from, from.clone().addScaledVector(sweep, 0.15), 0.034, 0.004),
        );
      }
      // The face.
      const black = kit.mat('#231815', { roughness: 0.3 });
      group.add(kit.blob(black, 0.045, 0.04, 0.04, 0.7, 0.275, 0));
      for (const side of [-1, 1]) {
        group.add(
          kit.blob(black, 0.035, 0.04, 0.025, 0.4, 0.39, side * 0.165),
          kit.blob(kit.mat('#c99b78'), 0.065, 0.08, 0.035, 0.24, 0.55, side * 0.22),
          kit.blob(kit.mat('#f2a9a0'), 0.05, 0.035, 0.02, 0.46, 0.3, side * 0.15),
        );
      }
      // A scarf round the neck, its end hanging at the side.
      const band = new Mesh(new TorusGeometry(0.235, 0.05, 8, 20), kit.mat(scarf));
      band.rotation.y = Math.PI / 2;
      band.rotation.x = 0.2;
      band.scale.set(1, 0.92, 1);
      band.position.set(0.31, 0.32, 0);
      group.add(band, kit.blob(kit.mat(scarf), 0.045, 0.11, 0.03, 0.3, 0.2, 0.24));
      if (pack) {
        // A little pack on its back.
        group.add(
          kit.blob(kit.mat('#5aa7a0'), 0.17, 0.14, 0.15, -0.16, 0.8, 0),
          kit.blob(kit.mat('#f1d58a'), 0.11, 0.05, 0.16, -0.12, 0.9, 0),
          kit.blob(kit.mat('#8a6040'), 0.03, 0.03, 0.03, -0.02, 0.86, 0),
        );
      }
      return group;
    });
    this.body.castShadow = true;
    this.root.add(this.body);
    const foot = kit.mat('#b98f6c');
    for (const [x, z] of [
      [0.2, 0.16],
      [-0.24, 0.16],
      [0.2, -0.16],
      [-0.24, -0.16],
    ]) {
      const mesh = kit.blob(foot, 0.085, 0.05, 0.06, x, 0.045, z);
      this.root.add(mesh);
      this.feet.push(mesh);
    }
    // A leaf for an umbrella, held up when it rains.
    const leaf = leafUmbrella(kit);
    this.umbrella.add(leaf);
    this.umbrella.position.set(0.12, 0.5, 0);
    this.umbrella.scale.setScalar(0.001);
    this.umbrella.visible = false;
    this.root.add(this.umbrella);
    this.root.scale.setScalar(size);
  }

  /**
   * Moves the legs and the body for this frame: `walk` from 0 (standing) to 1 (walking), `hop`
   * how far off the ground in its own units.
   */
  pose(walk: number, hop: number, sway: number) {
    const cycle = Math.sin(this.phase);
    this.body.position.y = hop + Math.abs(Math.cos(this.phase)) * 0.035 * walk;
    this.body.rotation.z = cycle * 0.05 * walk + sway;
    this.feet.forEach((foot, index) => {
      // Diagonal pairs step together.
      const swing = Math.sin(this.phase + (index === 0 || index === 3 ? 0 : Math.PI));
      foot.position.x = (index % 2 === 0 ? 0.2 : -0.24) + swing * 0.09 * walk;
      foot.position.y =
        0.045 +
        hop +
        Math.max(0, -Math.cos(this.phase + (index === 0 || index === 3 ? 0 : Math.PI))) *
          0.06 *
          walk;
    });
    this.umbrella.position.y = 0.5 + hop;
  }
}

/**
 * The friend who leads the way on a level: one of the toy animals of the picnic, turned half to
 * the far bank and half to the child. It waddles, blinks, and hops with the others.
 */
export class Guest implements Walker {
  readonly root = new Group();
  readonly size = 0.62;
  readonly umbrella = new Group();
  phase = 0;
  private readonly body = new Group();
  private readonly critter: Critter;

  constructor(
    kit: Kit,
    readonly kind: AnimalKind,
  ) {
    this.critter = new Critter(kind);
    this.critter.root.rotation.y = 0.85;
    this.body.add(this.critter.root);
    this.umbrella.add(leafUmbrella(kit));
    this.umbrella.position.set(0.3, 0.95, 0);
    this.umbrella.scale.setScalar(0.001);
    this.umbrella.visible = false;
    this.root.add(this.body, this.umbrella);
  }

  pose(walk: number, hop: number, sway: number) {
    this.body.position.y = hop + Math.abs(Math.cos(this.phase * 0.5)) * 0.1 * walk;
    this.body.rotation.z = Math.sin(this.phase * 0.5) * 0.11 * walk + sway;
    this.umbrella.position.y = 0.95 + hop;
  }

  /** Frees what is its own; the leaf belongs to the kit. */
  dispose() {
    this.root.removeFromParent();
    disposeTree(this.critter.root);
  }

  /** Blinks and looks about; with calm motion it only blinks. */
  live(t: number, calm: boolean) {
    this.critter.update(t, { calm, munchAt: -10, frownAt: -10, dancing: false });
  }
}

// ---- The lodge -----------------------------------------------------------------------------------

/** Where the lodge stands on its bank, from the bank's own root. */
const LODGE_AT = new Vector3(2.45, DECK.top, -2.0);

/**
 * The far bank at the end of the bridge with Benno's lodge on it: a grassy knoll level with the
 * deck, a dome of sticks with a round door and a lit window, and a string of lanterns between
 * two poles, one for every level. Its root is where the deck meets the bank.
 */
export class Lodge {
  readonly root = new Group();
  readonly lanterns: Mesh<BufferGeometry, MeshStandardMaterial>[] = [];
  /** Where the friends gather, from the root. */
  readonly door = new Vector3(LODGE_AT.x - 1.0, DECK.top, LODGE_AT.z + 1.3);

  constructor(kit: Kit) {
    const scenery = kit.bake('lodge', () => {
      const random = seeded(5);
      const group = new Group();
      // The knoll: a flat-topped mound.
      const knoll = new Mesh(
        sculpt(
          (p) => {
            const flat = p.y > 0 ? 0.2 : 1;
            p.y = p.y > 0 ? p.y * flat * 0.5 : p.y;
            p.x *= 3.5;
            p.z *= 1.7;
            p.y = DECK.top - 0.1 + p.y * (p.y > 0 ? 1 : 2.4);
          },
          30,
          18,
        ),
        kit.mat(TONES.grass),
      );
      knoll.position.set(2.9, 0, PIECE.z - 0.35);
      group.add(knoll);
      const earth = new Mesh(new CylinderGeometry(3.3, 3.6, 1.6, 28), kit.mat('#b58d62'));
      earth.scale.z = 0.5;
      earth.position.set(2.9, 0.75, PIECE.z - 0.35);
      group.add(earth);
      // The dome and its sticks.
      const dome = new Mesh(
        sculpt(
          (p) => {
            p.y = Math.max(-0.08, p.y);
            p.x *= 1.25;
            p.y *= 1.05;
            p.z *= 1.1;
          },
          24,
          16,
        ),
        kit.mat('#7b5a3e'),
      );
      dome.position.copy(LODGE_AT);
      group.add(dome);
      const sticks = TONES.stick.map((tone) => kit.mat(tone));
      for (let index = 0; index < 120; index++) {
        const turn = random() * Math.PI * 2;
        const rise = random() * 1.2;
        const top = new Vector3(Math.cos(turn) * 0.22, 1.02, Math.sin(turn) * 0.2);
        const foot = new Vector3(Math.cos(turn + 0.25) * 1.28, -0.02, Math.sin(turn + 0.25) * 1.13);
        const a = foot.clone().lerp(top, Math.max(0, rise - 0.75));
        const b = foot.clone().lerp(top, Math.min(1, rise));
        // Follow the dome's curve: push the stick out to the surface.
        for (const point of [a, b]) {
          const scale = 1.03 / Math.hypot(point.x / 1.25, point.y / 1.05, point.z / 1.1);
          point.multiplyScalar(Math.max(1, scale));
        }
        group.add(
          kit.rod(sticks[index % sticks.length], a.add(LODGE_AT), b.add(LODGE_AT), 0.05, 0.03),
        );
      }
      // The door, facing the bridge and the camera, and a window with a warm light.
      const face = new Vector3(-0.62, 0, 0.78).normalize();
      const door = kit.blob(kit.mat('#3b2a22'), 0.34, 0.44, 0.1);
      door.position.copy(LODGE_AT).add(new Vector3(face.x * 1.16, 0.3, face.z * 1.02));
      door.rotation.y = Math.atan2(face.x, face.z);
      group.add(door);
      const frame = new Mesh(new TorusGeometry(0.36, 0.05, 8, 20, Math.PI), kit.mat(TONES.cut));
      frame.scale.y = 1.25;
      frame.position.copy(door.position).add(new Vector3(face.x * 0.05, 0.02, face.z * 0.05));
      frame.rotation.y = door.rotation.y;
      group.add(frame);
      const window = kit.blob(
        kit.mat('#ffd98a', { emissive: '#ffb53d', emissiveIntensity: 0.9 }),
        0.17,
        0.17,
        0.06,
      );
      window.position.copy(LODGE_AT).add(new Vector3(0.55, 0.55, 0.92));
      window.rotation.y = 0.5;
      group.add(window);
      // The two poles the lantern string hangs from.
      for (const x of [LODGE_AT.x - 1.75, LODGE_AT.x + 1.75])
        group.add(
          kit.rod(
            kit.mat(TONES.post),
            new Vector3(x, DECK.top - 0.2, LODGE_AT.z + 1.35),
            new Vector3(x, DECK.top + 1.45, LODGE_AT.z + 1.35),
            0.055,
            0.04,
          ),
        );
      for (let index = 0; index < LANTERN_COLORS.length - 1; index++) {
        group.add(
          kit.rod(
            kit.mat('#6b5645'),
            lanternPlace(index).setY(lanternPlace(index).y + 0.16),
            lanternPlace(index + 1).setY(lanternPlace(index + 1).y + 0.16),
            0.012,
          ),
        );
      }
      // Flowers on the knoll.
      for (let index = 0; index < 14; index++) {
        const x = 0.4 + random() * 5;
        const z = PIECE.z - 0.35 + (random() - 0.2) * 1.9;
        if (Math.hypot(x - LODGE_AT.x, (z - LODGE_AT.z) * 1.1) < 1.5) continue;
        group.add(
          kit.blob(
            kit.mat(['#ffffff', '#ffd166', '#f78fb3'][index % 3]),
            0.06,
            0.04,
            0.06,
            x,
            DECK.top - 0.05,
            z,
          ),
        );
      }
      return group;
    });
    scenery.castShadow = true;
    scenery.receiveShadow = true;
    this.root.add(scenery);
    LANTERN_COLORS.forEach((color, index) => {
      const material = new MeshStandardMaterial({ color, roughness: 0.5, emissive: color });
      const lantern = new Mesh(kit.ball, material);
      lantern.scale.set(0.11, 0.135, 0.11);
      lantern.position.copy(lanternPlace(index));
      this.root.add(lantern);
      this.lanterns.push(lantern);
    });
  }
}

/** Where lantern `index` hangs on its sagging string, from the lodge's root. */
export function lanternPlace(index: number): Vector3 {
  const share = index / (LANTERN_COLORS.length - 1);
  return new Vector3(
    LODGE_AT.x - 1.75 + share * 3.5,
    DECK.top + 1.25 - Math.sin(share * Math.PI) * 0.28,
    LODGE_AT.z + 1.35,
  );
}

// ---- The far bank --------------------------------------------------------------------------------

/**
 * One stretch of the far bank, `width` wide and centred on x = 0: reeds and cattails at the
 * water's edge, lily pads, bushes, flowers, rocks, birches, pines and a wall of forest behind.
 * Stretches laid side by side make an endless bank.
 */
export function makeBackdrop(
  kit: Kit,
  width: number,
): { land: Mesh; reeds: readonly Mesh[]; lilies: Mesh } {
  // The reeds bend in the wind and the lilies ride on the water, so they are meshes of their own.
  const reeds = [new Group(), new Group()] as const;
  const lilies = new Group();
  const tile = kit.bake(`backdrop${width}`, () => {
    const random = seeded(23);
    const group = new Group();
    const half = width / 2 - 0.5;
    const spread = () => (random() * 2 - 1) * half;
    const shore = -4.1;
    const greens = ['#8fc96d', '#7dbb62', '#9ad277'].map((tone) => kit.mat(tone));
    // The water's edge: low mounds that break the straight line.
    for (let x = -half; x < half; x += 1.5) {
      group.add(
        kit.blob(
          greens[Math.floor(random() * 3)],
          1.1 + random() * 0.9,
          0.2 + random() * 0.06,
          0.5 + random() * 0.5,
          x + random(),
          0.06,
          shore - 0.15 - random() * 0.2,
        ),
      );
    }
    // Reeds and cattails.
    const reed = kit.mat('#6aa24c');
    const reedLight = kit.mat('#86b95e');
    const cattail = kit.mat('#6b4a32');
    for (let cluster = 0; cluster < 11; cluster++) {
      const cx = spread();
      const cz = shore + 0.25 + random() * 0.35;
      for (let blade = 0; blade < 7; blade++) {
        const x = cx + (random() - 0.5) * 0.7;
        const z = cz + (random() - 0.5) * 0.3;
        const height = 0.7 + random() * 0.75;
        const tip = new Vector3(x + (random() - 0.5) * 0.3, height, z + (random() - 0.5) * 0.15);
        reeds[cluster % 2].add(
          kit.rod(blade % 2 ? reed : reedLight, new Vector3(x, -0.05, z), tip, 0.024, 0.008),
        );
        if (blade % 3 === 0)
          reeds[cluster % 2].add(kit.blob(cattail, 0.045, 0.13, 0.045, tip.x, tip.y - 0.1, tip.z));
      }
    }
    // Lily pads, a few in flower.
    const pad = kit.mat('#62b06a');
    const padLight = kit.mat('#7cc47c');
    for (let index = 0; index < 9; index++) {
      const x = spread();
      const z = index % 3 === 0 ? -0.2 - random() * 0.5 : -3.4 + random() * 0.7;
      const size = 0.22 + random() * 0.16;
      const leaf = new Mesh(kit.disc, index % 2 ? pad : padLight);
      leaf.rotation.x = -Math.PI / 2;
      leaf.scale.set(size, size * 0.9, 1);
      leaf.position.set(x, 0.02, z);
      lilies.add(leaf);
      if (index % 4 === 0) {
        lilies.add(
          kit.blob(kit.mat('#f6a5c0'), size * 0.42, size * 0.24, size * 0.42, x, 0.07, z),
          kit.blob(kit.mat('#ffe08a'), size * 0.16, size * 0.16, size * 0.16, x, 0.13, z),
        );
      }
    }
    // Bushes, rocks and flowers on the meadow.
    for (let index = 0; index < 8; index++) {
      const x = spread();
      const z = -5 - random() * 3.5;
      for (let puff = 0; puff < 3; puff++) {
        const size = 0.45 + random() * 0.35;
        group.add(
          kit.blob(
            greens[(index + puff) % 3],
            size,
            size * 0.8,
            size,
            x + (puff - 1) * 0.5,
            0.2 + size * 0.55,
            z + (random() - 0.5) * 0.3,
          ),
        );
      }
    }
    for (let index = 0; index < 5; index++) {
      const size = 0.25 + random() * 0.25;
      group.add(
        kit.blob(
          kit.mat('#b9b6ae'),
          size * 1.3,
          size * 0.8,
          size,
          spread(),
          0.2 + size * 0.3,
          -4.5 - random() * 4,
        ),
      );
    }
    const blooms = ['#ffffff', '#ffd166', '#f78fb3', '#c792ea'].map((tone) => kit.mat(tone));
    for (let index = 0; index < 60; index++) {
      const x = spread();
      const z = -4.5 - random() * 6;
      group.add(kit.blob(blooms[index % 4], 0.07, 0.05, 0.07, x, 0.25, z));
    }
    // Birches: white trunks with dark marks and light leaves.
    const birch = kit.mat('#f4efe4');
    const mark = kit.mat('#4a4038');
    for (let index = 0; index < 4; index++) {
      const x = spread();
      const z = -5.6 - random() * 3;
      const height = 2.8 + random() * 1.2;
      group.add(
        kit.rod(birch, new Vector3(x, 0.1, z), new Vector3(x + 0.12, height, z), 0.12, 0.07),
      );
      for (let band = 0; band < 5; band++)
        group.add(
          kit.blob(
            mark,
            0.06,
            0.025,
            0.02,
            x + (band % 2 ? 0.05 : -0.03),
            0.5 + band * 0.45,
            z + 0.1,
          ),
        );
      for (let puff = 0; puff < 5; puff++) {
        const size = 0.55 + random() * 0.35;
        group.add(
          kit.blob(
            kit.mat(puff % 2 ? '#b3dd74' : '#9fd163'),
            size,
            size * 0.85,
            size,
            x + (random() - 0.5) * 1.1,
            height - 0.2 + random() * 0.9,
            z + (random() - 0.5) * 0.7,
          ),
        );
      }
    }
    // Pines: tiers of boughs on a short trunk. Nearer ones first, then the wall of forest.
    const pines = ['#3f8160', '#4a8f68', '#57a071'].map((tone) => kit.mat(tone));
    const dark = ['#35705a', '#2f6652', '#3b7a5f'].map((tone) => kit.mat(tone));
    const trunk = kit.mat('#7a5638');
    const pine = (x: number, z: number, height: number, tones: Material[]) => {
      group.add(
        kit.rod(trunk, new Vector3(x, 0.1, z), new Vector3(x, height * 0.35, z), 0.16, 0.1),
      );
      const tiers = 4;
      for (let tier = 0; tier < tiers; tier++) {
        const share = tier / tiers;
        const bough = new Mesh(kit.cone, tones[tier % tones.length]);
        const radius = height * 0.3 * (1 - share * 0.62);
        const tall = height * 0.38;
        bough.scale.set(radius, tall, radius);
        bough.position.set(x, height * 0.22 + share * height * 0.62 + tall / 2, z);
        group.add(bough);
      }
    };
    for (let index = 0; index < 7; index++)
      pine(spread(), -7 - random() * 5.5, 3.6 + random() * 2, pines);
    for (let x = -half; x < half; x += 1.9)
      pine(x + random() * 1.2, -13.5 - random() * 4, 6 + random() * 2.5, dark);
    return group;
  });
  const parts = {
    land: tile,
    reeds: reeds.map((bunch, nr) => kit.bake(`reeds${nr}-${width}`, () => bunch)),
    lilies: kit.bake(`lilies${width}`, () => lilies),
  };
  for (const mesh of [tile, parts.lilies, ...parts.reeds]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  return parts;
}

/** A rain cloud: one mesh of white puffs; tint its material to darken it. */
export function makeCloud(kit: Kit): Mesh<BufferGeometry, MeshStandardMaterial> {
  const puffs = kit.bake('cloud', () => {
    const group = new Group();
    const white = kit.mat('#ffffff');
    for (const [x, y, z, r] of [
      [0, 0, 0, 0.62],
      [-0.6, -0.08, 0.05, 0.46],
      [0.62, -0.06, 0, 0.5],
      [-1.05, -0.16, 0, 0.32],
      [1.1, -0.16, 0.05, 0.34],
      [0.25, 0.3, -0.1, 0.42],
      [-0.3, 0.22, 0.1, 0.36],
    ])
      group.add(kit.blob(white, r, r * 0.78, r * 0.8, x, y, z));
    return group;
  });
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide });
  return new Mesh(puffs.geometry, material);
}
