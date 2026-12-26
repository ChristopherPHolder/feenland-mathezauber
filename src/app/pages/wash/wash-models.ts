import {
  type BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  type Material,
  type Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
} from 'three';
import { Heap } from '../../shared/three/heap';
import { Stamps } from '../../shared/three/stamps';
import type { Kit } from '../../shared/three/toy-kit';
import { BOARD } from './wash-layout';
import { HUES, type Sock } from './wash-lines';
import {
  BANG,
  CHECK,
  DOT,
  ICE,
  ICE_BOX,
  INK,
  NUMBER_AT,
  FEET,
  type Patch,
  patternPatches,
  POST,
  ROPE,
  SCARF,
  SOCK,
  SOCK_BOX,
  sockPatches,
  WILMA,
  wildPatches,
} from './wash-looks';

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
const SHARP = 2.6;
const sockTexture = (patches: readonly Patch[], box: typeof SOCK_BOX | typeof ICE_BOX = SOCK_BOX) =>
  picture(box.width * SHARP, box.height * SHARP, (c) => {
    c.scale(SHARP, SHARP);
    c.translate(-box.x, -box.y);
    for (const { d, fill, opacity = 1 } of patches) {
      c.globalAlpha = opacity;
      c.fillStyle = fill;
      c.fill(new Path2D(d));
    }
  });

/** The digits, then a check, an exclamation mark and a plus, all white: every copy has its colour. */
const GLYPHS = 13;
export const CHECK_GLYPH = 10;
export const BANG_GLYPH = 11;
export const PLUS_GLYPH = 12;
const CELL = { width: 96, height: 128 } as const;
const glyphTexture = () =>
  picture(CELL.width * GLYPHS, CELL.height, (c) => {
    c.fillStyle = c.strokeStyle = '#ffffff';
    c.font = `600 ${CELL.height * 0.98}px Fredoka, system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let n = 0; n < 10; n++)
      c.fillText(String(n), (n + 0.5) * CELL.width, CELL.height * 0.53, CELL.width);
    c.fillText('+', (PLUS_GLYPH + 0.5) * CELL.width, CELL.height * 0.5, CELL.width);
    c.lineWidth = 6;
    c.lineCap = c.lineJoin = 'round';
    for (const [n, d] of [
      [CHECK_GLYPH, CHECK],
      [BANG_GLYPH, BANG],
    ] as const) {
      c.save();
      c.translate((n + 0.5) * CELL.width, CELL.height / 2);
      c.scale(3.4, 3.4);
      c.stroke(new Path2D(d));
      c.restore();
    }
  });
/** A quad of one unit's height that shows the nth glyph. */
function glyphShape(n: number): BufferGeometry {
  const plane = new PlaneGeometry(CELL.width / CELL.height, 1);
  const uv = plane.getAttribute('uv');
  for (let at = 0; at < uv.count; at++) uv.setX(at, (n + uv.getX(at)) / GLYPHS);
  return plane;
}
/** The sky from the top of the screen to the hills. */
export const skyTexture = () =>
  picture(4, 256, (c) => {
    const down = c.createLinearGradient(0, 0, 0, 256);
    down.addColorStop(0, '#6cc0f7');
    down.addColorStop(0.45, '#b4e3ff');
    down.addColorStop(0.75, '#f1fbff');
    down.addColorStop(1, '#fff6dd');
    c.fillStyle = down;
    c.fillRect(0, 0, 4, 256);
  });

// ---- A sock ----------------------------------------------------------------------------------------------

/** Half as thick as this it sticks out on both sides of its line. */
const THICK = 0.09;
const EDGE = 0.045;
/** What is written on a sock lies this far in front of its line. */
export const FRONT = THICK / 2 + EDGE + 0.012;
/** It hangs down from its peg at 0/0, and its picture covers it from the front. */
function sockShape(): BufferGeometry {
  const line = new Shape();
  // The bevel makes it bigger again.
  const k = 0.01;
  const inset = (x: number, y: number) =>
    [(x - 3) * k * 0.92 + 0.03, -((y - 58) * k * 0.94 + 0.58)] as const;
  for (const [kind, a, b, c, d] of SOCK) {
    if (kind === 'M') line.moveTo(...inset(a, b));
    else if (kind === 'L') line.lineTo(...inset(a, b));
    else line.quadraticCurveTo(...inset(a, b), ...inset(c!, d!));
  }
  const body = new ExtrudeGeometry(line, {
    depth: THICK,
    bevelEnabled: true,
    bevelSize: EDGE,
    bevelThickness: EDGE,
    bevelSegments: 3,
    curveSegments: 6,
  });
  body.translate(0, 0, -THICK / 2);
  const place = body.getAttribute('position');
  const uv: number[] = [];
  for (let n = 0; n < place.count; n++)
    uv.push(
      (place.getX(n) * 100 - SOCK_BOX.x) / SOCK_BOX.width,
      1 - (-place.getY(n) * 100 - SOCK_BOX.y) / SOCK_BOX.height,
    );
  body.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return body;
}
const wool = (patches: readonly Patch[], side?: typeof DoubleSide) =>
  new MeshStandardMaterial({
    map: sockTexture(patches),
    roughness: 0.9,
    ...(side === undefined ? {} : { side }),
  });

type Glyph = readonly [glyph: number, x: number, high: number];
/** What is written on a sock: which glyphs, how far from the middle, and how high. */
export function glyphsOf({ n, face, wild }: Sock): readonly Glyph[] {
  if (wild || face === 'dots') return [];
  if (!face) return digitsOf(n);
  return [face[0], PLUS_GLYPH, face[1]].map((glyph, at) => [glyph, (at - 1) * 0.175, 0.32]);
}
/** The digits of a number. */
function digitsOf(n: number): readonly Glyph[] {
  const digits = [...String(n)].map(Number);
  const high = digits.length > 2 ? 0.29 : digits.length > 1 ? 0.39 : 0.42;
  const wide = high * (digits.length > 1 ? 0.57 : 0);
  return digits.map((digit, at) => [digit, (at - (digits.length - 1) / 2) * wide, high]);
}
/** "+10" on the board of a line. */
export function stepGlyphs(step: number): readonly Glyph[] {
  const glyphs = [PLUS_GLYPH, ...[...String(step)].map(Number)];
  const wide = glyphs.length > 2 ? 0.165 : 0.2;
  return glyphs.map((glyph, at) => [glyph, (at - (glyphs.length - 1) / 2) * wide, 0.33]);
}
function boardShape(): BufferGeometry {
  const { width, height } = BOARD;
  const [w, h, r] = [width / 2, height / 2, 0.09];
  const shape = new Shape();
  shape.moveTo(-w + r, -h);
  for (const [x, y] of [
    [w, -h],
    [w, h],
    [-w, h],
    [-w, -h],
  ] as const) {
    const [dx, dy] = [Math.sign(x) * r, Math.sign(y) * r];
    const across = x * y < 0;
    shape.lineTo(across ? x - dx : x, across ? y : y - dy);
    shape.quadraticCurveTo(x, y, across ? x : x - dx, across ? y - dy : y);
  }
  return new ShapeGeometry(shape, 5);
}
export const NUMBER = { x: NUMBER_AT.x / 100, y: -NUMBER_AT.y / 100 } as const;

/** Everything there is many of, each in one draw. */
export class WashStamps {
  readonly root = new Group();
  readonly socks: readonly Stamps[];
  readonly glows: Stamps;
  readonly glyphs: readonly Stamps[];
  readonly discs: Stamps;
  readonly pegs: Stamps;
  readonly ropes: Stamps;
  readonly shines: Stamps;
  readonly drops: Stamps;
  /** The rain clouds; their colour comes with every copy. */
  readonly storm: Stamps;
  /** The dots on a sock. */
  readonly dots: Stamps;
  readonly ices: Stamps;
  /** Where a sock is still wanted. */
  readonly ghosts: Stamps;
  /** The boards of the lines: a frame and its face. */
  readonly boards: Stamps;
  /** Two of them make a plus. */
  readonly bars: Stamps;
  private readonly all: Stamps[] = [];
  private readonly shape = sockShape();
  private worn?: Stamps;

  constructor(kit: Kit) {
    const paint = (color: string, opacity = 1) =>
      new MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
      });
    // The four colours, and the magic sock.
    this.socks = [...HUES.map(sockPatches), wildPatches()].map((patches, n) =>
      this.add(new Stamps(this.shape, wool(patches), n < HUES.length ? 30 : 2)),
    );
    this.glows = this.add(new Stamps(this.shape, paint('#fff27a', 0.95), 24), 1);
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
    this.discs = this.add(new Stamps(new CircleGeometry(1, 24), paint('#ffffff'), 16), 1);
    this.dots = this.add(new Stamps(new CircleGeometry(DOT / 100, 16), paint('#ffffff'), 220), 3);
    this.ghosts = this.add(new Stamps(this.shape, paint('#ffffff', 0.55), 30), 1);
    this.boards = this.add(new Stamps(boardShape(), paint('#ffffff'), 14), 1);
    this.ices = this.add(
      new Stamps(
        new PlaneGeometry(ICE_BOX.width / 100, ICE_BOX.height / 100).translate(
          (ICE_BOX.x + ICE_BOX.width / 2) / 100,
          -(ICE_BOX.y + ICE_BOX.height / 2) / 100,
          FRONT + 0.03,
        ),
        new MeshBasicMaterial({
          map: sockTexture(ICE, ICE_BOX),
          transparent: true,
          depthWrite: false,
        }),
        8,
      ),
      4,
    );
    this.pegs = this.add(new Stamps(pegShape(kit), kit.painted, 60));
    const rope = new CylinderGeometry(1, 1, 1, 6, 1, true).rotateZ(Math.PI / 2);
    this.ropes = this.add(new Stamps(rope, kit.mat(ROPE), 150));
    this.shines = this.add(new Stamps(rope.clone(), paint('#fff27a', 0.85), 150), 1);
    this.bars = this.add(new Stamps(new PlaneGeometry(1, 1), paint('#ffffff'), 2), 3);
    this.drops = this.add(new Stamps(new SphereGeometry(1, 6, 5), paint('#4aa3e8', 0.85), 190), 2);
    this.storm = this.add(new Stamps(makeCloud(kit).geometry, kit.painted, 12));
  }
  private add(one: Stamps, order = 0) {
    one.mesh.renderOrder = order;
    this.all.push(one);
    this.root.add(one.mesh);
    return one;
  }
  /** Wilma's own socks, in the pattern of a level. */
  wear(pattern: number): Stamps {
    return (this.worn ??= this.add(
      new Stamps(this.shape, wool(patternPatches(pattern), DoubleSide), 8),
    ));
  }
  begin() {
    for (const one of this.all) one.begin();
  }
  end() {
    for (const one of this.all) one.end();
  }
  dispose() {
    for (const { mesh } of this.all) {
      const material = mesh.material as Material & { map?: CanvasTexture | null };
      material.map?.dispose();
      material.dispose();
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}
/** A wooden peg; its colour comes with every copy. */
const pegShape = (kit: Kit): BufferGeometry =>
  kit.bake('peg', () => {
    const h = new Heap(kit);
    for (const side of [-1, 1]) {
      h.rod('#ffffff', [side * 0.034, 0.11, 0.1], [side * 0.022, -0.16, 0.12], 0.026);
      h.speck('#ffffff', [side * 0.034, 0.12, 0.1], 0.032);
    }
    h.ball('#8a8f99', [0, 0.01, 0.12], [0.06, 0.02, 0.03]);
    return h.root;
  }).geometry;

// ---- Wilma -----------------------------------------------------------------------------------------------

/** Wilma, about two units wide: her body, and eight legs that move on their own. */
export interface Spider {
  readonly root: Group;
  readonly body: Mesh;
  /** Each leg turns round its hip; `foot` is where its sock goes, from there. */
  readonly legs: readonly { readonly pivot: Group; readonly foot: readonly [number, number] }[];
}
const LEG = '#4e3478';
export function makeSpider(kit: Kit): Spider {
  const root = new Group();
  const body = kit.bake('wilma', () => {
    const h = new Heap(kit);
    h.round(WILMA, [0, -0.03, 0], [0.36, 0.33, 0.32]);
    // Her headscarf with white dots, and its knot.
    h.round(SCARF, [0, 0.09, -0.02], [0.375, 0.29, 0.335]);
    h.round(WILMA, [0, -0.07, 0.07], [0.33, 0.27, 0.285]);
    for (const [x, y, z] of [
      [-0.2, 0.26, 0.2],
      [0, 0.31, 0.2],
      [0.2, 0.26, 0.2],
      [-0.3, 0.12, 0.17],
      [0.3, 0.12, 0.17],
    ] as const)
      h.ball('#ffffff', [x, y, z], 0.034);
    for (const side of [-1, 1]) {
      h.round(SCARF, [side * 0.13, 0.42, 0], [0.13, 0.08, 0.06], [0, 0, side * 0.45]);
      h.round('#ffffff', [side * 0.125, -0.02, 0.32], [0.108, 0.112, 0.06]);
      h.ball(INK, [side * 0.108, -0.03, 0.37], [0.058, 0.064, 0.03]);
      h.speck('#ffffff', [side * 0.108 + 0.02, 0, 0.398], 0.02);
      h.ball('#ff9dbd', [side * 0.24, -0.16, 0.25], [0.05, 0.035, 0.03]);
    }
    h.ball(SCARF, [0, 0.4, 0.02], 0.07);
    for (let n = -3; n <= 3; n++)
      h.speck(INK, [n * 0.031, -0.19 + n * n * 0.0045, 0.34 - Math.abs(n) * 0.006], 0.018);
    return h.root;
  });
  root.add(body);
  const legs = FEET.map(([fx, fy], n) => {
    const side = Math.sign(fx);
    const far = Math.abs(fx) / 100;
    const hip = [side * (0.2 + far * 0.1), 0.02 - (0.54 - far * 0.5) * 0.2] as const;
    const foot = [fx / 100 - hip[0], -fy / 100 - hip[1]] as const;
    const knee = [
      side * (far * 0.72 + 0.12) - hip[0],
      (34 - fy) / 100 + far * 0.18 - hip[1],
    ] as const;
    const pivot = new Group();
    pivot.position.set(hip[0], hip[1], n % 2 ? 0.06 : -0.06);
    pivot.add(
      kit.bake(`leg ${n}`, () => {
        const h = new Heap(kit);
        h.rod(LEG, [0, 0, 0], [knee[0], knee[1], 0.05], 0.042, 0.034);
        h.ball(LEG, [knee[0], knee[1], 0.05], 0.045);
        h.rod(LEG, [knee[0], knee[1], 0.05], [foot[0], foot[1], 0.05], 0.034, 0.026);
        h.ball(LEG, [foot[0], foot[1], 0.05], 0.05);
        return h.root;
      }),
    );
    root.add(pivot);
    return { pivot, foot };
  });
  return { root, body, legs };
}

// ---- The garden ------------------------------------------------------------------------------------------

/** A post as high as this, with a little roof. */
export const makePost = (kit: Kit, high: number): Mesh =>
  kit.bake(`post ${high.toFixed(2)}`, () => {
    const h = new Heap(kit);
    h.rod(POST, [0, -0.3, 0], [0, high, 0], 0.1, 0.075);
    h.round('#7a4d2c', [0, high + 0.02, 0], [0.13, 0.07, 0.13]);
    h.rod('#7a4d2c', [0, 0, 0], [0.02, 0.12, 0.05], 0.15, 0.09);
    return h.root;
  });
/** The board that says how a row goes on. The number is written on it with glyphs. */
export const makeBoard = (kit: Kit): Mesh =>
  kit.bake('board', () => {
    const h = new Heap(kit);
    for (const x of [-0.28, 0.28]) h.rod('#7a4d2c', [x, -0.75, -0.02], [x, 0, -0.02], 0.035);
    h.slab('#8a5a36', 1.16, 0.62, { top: 0, thick: 0.05, radius: 0.12 });
    h.slab('#fff3d6', 1.02, 0.48, { top: 0.05, thick: 0.04, radius: 0.09 });
    // Slabs lie flat; this one stands.
    const [back, front] = h.root.children.slice(-2);
    for (const one of [back!, front!]) one.rotation.set(0, 0, 0);
    back!.position.set(0, 0, 0);
    front!.position.set(0, 0, 0.05);
    return h.root;
  });
export const makeCloud = (kit: Kit): Mesh =>
  kit.bake('cloud', () => {
    const h = new Heap(kit);
    for (const [x, y, r] of [
      [-0.52, 0, 0.32],
      [-0.12, 0.16, 0.44],
      [0.36, 0.06, 0.36],
      [0.7, -0.04, 0.24],
    ] as const)
      h.round('#ffffff', [x, y, 0], [r, r * 0.86, r * 0.7]);
    h.round('#eaf6ff', [0.05, -0.16, 0.05], [0.82, 0.16, 0.36]);
    return h.root;
  });
/** Wilma's umbrella, as big as she is; it stands on 0/0. */
export const makeUmbrella = (kit: Kit): Mesh =>
  kit.bake('umbrella', () => {
    const h = new Heap(kit);
    h.rod('#8a5a36', [0, 0, 0], [0, 0.66, 0], 0.03);
    h.cone('#ffd23f', [0, 0.62, 0], 0.86, 0.5);
    h.cone(SCARF, [0, 0.72, 0], 0.56, 0.34);
    h.cone('#ffd23f', [0, 0.84, 0], 0.27, 0.17);
    h.ball(SCARF, [0, 0.95, 0], 0.05);
    return h.root;
  });
export const makeSun = (kit: Kit): Mesh =>
  kit.bake('sun', () => {
    const h = new Heap(kit);
    h.round('#ffe066', [0, 0, 0], [1, 1, 0.3]);
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      h.cone('#ffd23f', [Math.cos(a) * 1.34, Math.sin(a) * 1.34, 0], 0.17, 0.42, [
        0,
        0,
        a - Math.PI / 2,
      ]);
    }
    return h.root;
  });
/** The hills behind the garden, with a cottage and a fence on them. */
export const makeLand = (kit: Kit): Mesh =>
  kit.bake('land', () => {
    const h = new Heap(kit);
    for (const [color, x, y, z, w, up] of [
      ['#a7dd9a', -13, -2.4, -17, 11, 5.4],
      ['#b4e4a4', 3, -3, -18, 12, 5.2],
      ['#a7dd9a', 17, -2.6, -17, 11, 6],
      ['#8fd07c', -6, -2.6, -12, 9, 3.7],
      ['#86c973', 9, -2.9, -12, 10, 4],
      ['#8fd07c', -21, -2.6, -12, 9, 4.2],
      ['#8fd07c', 24, -2.6, -12, 9, 3.6],
    ] as const)
      h.round(color, [x, y, z], [w, up, 3]);
    // Wilma's cottage, seen over the hill.
    h.slab('#fff3d6', 2.4, 1.7, { top: 1.9, thick: 1.4, radius: 0.1, x: 9.5, z: -11.4 });
    h.cone('#e5735f', [9.5, 2.75, -11.6], 2, 1.7);
    h.rod('#c65a48', [10.4, 2.4, -11.4], [10.4, 3.6, -11.4], 0.2);
    h.slab('#8a5a36', 0.7, 0.1, { top: 1.4, thick: 0.95, radius: 0.04, x: 9.2, z: -10.5 });
    h.round('#9fdcff', [10, 1.15, -10.5], [0.26, 0.28, 0.06]);
    return h.root;
  });
export const makeTree = (kit: Kit, n: number): Mesh =>
  kit.bake(`tree ${n}`, () => {
    const h = new Heap(kit);
    h.rod('#8a5a36', [0, -0.2, 0], [0.1, 1.9, 0], 0.26, 0.17);
    const greens = n % 2 ? ['#6fbf5f', '#7fcc6c'] : ['#5fb45c', '#74c667'];
    for (const [x, y, z, r] of [
      [0, 2.7, 0, 1.05],
      [-0.85, 2.3, 0.1, 0.78],
      [0.95, 2.35, 0.1, 0.82],
      [0.25, 3.35, -0.1, 0.8],
    ] as const)
      h.round(greens[x < 0 ? 1 : 0]!, [x, y, z], [r, r * 0.9, r * 0.8]);
    for (const [x, y] of [
      [-0.9, 2.15],
      [-0.25, 2.75],
      [0.55, 2.35],
      [1.15, 2.6],
      [0.3, 3.5],
    ] as const)
      h.ball('#ef5350', [x, y, 0.88 - Math.abs(x) * 0.12], 0.13);
    return h.root;
  });
/** A basket full of socks on the grass. */
export const makeBasket = (kit: Kit): Mesh =>
  kit.bake('wash basket', () => {
    const h = new Heap(kit);
    h.rod('#d9a35a', [0, 0, 0], [0, 0.5, 0], 0.42, 0.56);
    h.rod('#b9813f', [0, 0.46, 0], [0, 0.56, 0], 0.6);
    for (const [x, z, color] of [
      [-0.28, 0.1, '#e8557a'],
      [0.05, 0.22, '#4a9cf0'],
      [0.3, 0.02, '#f8c433'],
      [-0.02, -0.15, '#4fb868'],
    ] as const)
      h.round(color, [x, 0.62, z], [0.22, 0.13, 0.18], [0, x * 3, 0.2]);
    return h.root;
  });
export const makeTuft = (kit: Kit, n: number): Mesh =>
  kit.bake(`tuft ${n % 3}`, () => {
    const h = new Heap(kit);
    for (let k = 0; k < 6; k++) {
      const x = (k - 2.5) * 0.09;
      h.rod('#58a94c', [x, 0, 0], [x * 1.7, 0.26 + (k % 3) * 0.06, 0], 0.03, 0.006);
    }
    const color = ['#ffffff', '#ff9dbd', '#ffe066'][n % 3]!;
    for (const [x, y] of [
      [-0.16, 0.42],
      [0.18, 0.34],
    ] as const) {
      h.rod('#58a94c', [x * 0.5, 0, 0.02], [x, y, 0.02], 0.014);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        h.speck(color, [x + Math.cos(a) * 0.06, y + Math.sin(a) * 0.06, 0.04], 0.042);
      }
      h.speck(n % 3 === 2 ? '#c98a12' : '#ffd23f', [x, y, 0.07], 0.035);
    }
    return h.root;
  });
