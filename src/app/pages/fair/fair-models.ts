import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Kit } from '../../shared/three/toy-kit';
import { SEATS } from './fair-art';
import { fieldShare } from './fair-layout';
import { partOf, type Kit as Parts } from './fair-tasks';
import {
  GUEST_LOOKS,
  GUESTS,
  ICE,
  KINDS,
  LOOKS,
  PART_COLORS,
  type Flavor,
  type Guest,
  type Kind,
  type PartId,
} from './fair-things';

/*
 * The things on Rosa's stall, round. Every model fills the same box as its flat picture: one unit
 * high, its middle at the origin, y up, facing the camera. So the world can place both with the
 * same numbers from `fair-layout`.
 */

export { Kit };
const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);

/** Path data (box -50 to 50, y down) as a shape one unit high. */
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
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    curveSegments: 6,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelOffset: -0.02,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -depth - 0.02);
  return geometry;
}

// ---- Balls and lanterns ------------------------------------------------------------------------------

/** The colour of a ball with its symbol in front and at the back, wrapped round a sphere. */
function skin(kind: Kind): CanvasTexture {
  const { color, ink, symbol } = LOOKS[kind];
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const pen = canvas.getContext('2d');
  if (pen) {
    pen.fillStyle = color;
    pen.fillRect(0, 0, 1024, 512);
    pen.fillStyle = ink;
    for (const x of [256, 768]) {
      pen.save();
      pen.translate(x, 256);
      // A symbol a little over half as wide as the ball, as in the flat picture.
      pen.scale(1.86, 1.86);
      pen.fill(new Path2D(symbol));
      pen.restore();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The materials for each colour of ball, freed together. */
export class Skins {
  private readonly maps = new Map<Kind, CanvasTexture>();
  readonly balls: Readonly<Record<Kind, MeshStandardMaterial>>;
  readonly lamps: Readonly<Record<Kind, MeshStandardMaterial>>;

  constructor() {
    const of = <M>(make: (map: CanvasTexture, kind: Kind) => M) =>
      Object.fromEntries(
        KINDS.map((kind) => {
          let map = this.maps.get(kind);
          if (!map) this.maps.set(kind, (map = skin(kind)));
          return [kind, make(map, kind)];
        }),
      ) as Record<Kind, M>;
    this.balls = of((map) => new MeshStandardMaterial({ map, roughness: 0.24, metalness: 0.02 }));
    this.lamps = of(
      (map) =>
        new MeshStandardMaterial({
          map,
          emissiveMap: map,
          emissive: '#ffffff',
          emissiveIntensity: 0.42,
          roughness: 0.7,
        }),
    );
  }

  dispose() {
    for (const map of this.maps.values()) map.dispose();
    for (const kind of KINDS) {
      this.balls[kind].dispose();
      this.lamps[kind].dispose();
    }
  }
}

export const ballGeometry = (kit: Kit) => kit.shape('ball', () => new SphereGeometry(1, 36, 26));

/** A round paper lantern, with its caps and ribs. */
export function makeLantern(kit: Kit, skins: Skins, kind: Kind): Group {
  const group = new Group();
  const paper = new Mesh(ballGeometry(kit), skins.lamps[kind]);
  paper.scale.set(0.38, 0.36, 0.34);
  const trim = kit.bake('lantern-trim', () => {
    const parts = new Group();
    const wood = kit.mat('#8a5a31');
    parts.add(kit.can(wood, 0.13, 0.08, 0, 0.38), kit.can(wood, 0.13, 0.08, 0, -0.38));
    parts.add(kit.blob(kit.mat('#ffd76a'), 0.035, 0.07, 0.035, 0, -0.46));
    for (const y of [-0.2, 0, 0.2]) {
      const rib = new Mesh(new TorusGeometry(1, 0.012, 6, 40), wood);
      const r = Math.sqrt(1 - (y / 0.36) ** 2);
      rib.scale.set(r * 0.382, r * 0.342, 0.7);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = y;
      if (y) parts.add(rib);
      else rib.geometry.dispose();
    }
    return parts;
  });
  group.add(paper, trim);
  return group;
}

// ---- The glass bag -----------------------------------------------------------------------------------

/** Clear in the middle and bright at the edge, like blown glass: a rim light without real refraction. */
export const glassMaterial = (tint = '#e6f5ff', edge = 0.85) =>
  new ShaderMaterial({
    uniforms: { tint: { value: new Color(tint) }, edge: { value: edge } },
    vertexShader: `varying vec3 vNormal; varying vec3 vView;
      void main() {
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-at.xyz);
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `uniform vec3 tint; uniform float edge; varying vec3 vNormal; varying vec3 vView;
      void main() {
        vec3 n = normalize(vNormal);
        float facing = clamp(dot(n, normalize(vView)), 0.0, 1.0);
        float rim = pow(1.0 - facing, 2.6);
        float shine = smoothstep(0.955, 0.985, dot(n, normalize(vec3(-0.52, 0.5, 0.7))));
        float low = smoothstep(0.90, 0.99, dot(n, normalize(vec3(0.5, -0.62, 0.6)))) * 0.22;
        gl_FragColor = vec4(mix(tint, vec3(1.0), shine), clamp(0.05 + rim * edge + shine * 0.8 + low, 0.0, 0.95));
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: FrontSide,
  });

/** The bag round its balls: milky behind, glass in front, tied with a bow. Radius 1. */
export function makeBag(kit: Kit, glass: ShaderMaterial, milk: MeshBasicMaterial) {
  const root = new Group();
  const back = new Mesh(ballGeometry(kit), milk);
  back.scale.set(0.985, 0.955, 0.9);
  back.renderOrder = 1;
  const front = new Mesh(ballGeometry(kit), glass);
  front.scale.set(1, 0.97, 0.95);
  front.renderOrder = 6;
  const neck = kit.bake('bag-neck', () => {
    const group = new Group();
    const cloth = kit.mat('#e8f4ff');
    // The gathered neck: folds spreading out over the knot.
    for (let n = 0; n < 11; n++) {
      const a = (n / 11) * Math.PI * 2;
      group.add(
        kit.rod(
          cloth,
          v(Math.cos(a) * 0.15, 0.98, Math.sin(a) * 0.15),
          v(Math.cos(a) * 0.46, 1.34 + (n % 2) * 0.07, Math.sin(a) * 0.4),
          0.075,
          0.13,
        ),
      );
    }
    const pink = kit.mat('#ff5f9c');
    const deep = kit.mat('#c92f70');
    const knot = new Mesh(new TorusGeometry(0.21, 0.07, 10, 26), deep);
    knot.rotation.x = Math.PI / 2;
    knot.position.y = 1.02;
    group.add(knot, kit.blob(pink, 0.12, 0.13, 0.12, 0, 1.02, 0.26));
    for (const side of [-1, 1]) {
      const loop = kit.blob(pink, 0.27, 0.17, 0.1, side * 0.3, 1.1, 0.25);
      loop.rotation.z = side * 0.35;
      const hole = kit.blob(deep, 0.13, 0.07, 0.04, side * 0.33, 1.11, 0.33);
      hole.rotation.z = side * 0.35;
      const tail = kit.blob(pink, 0.09, 0.22, 0.05, side * 0.17, 0.84, 0.3);
      tail.rotation.z = side * 0.35;
      group.add(loop, hole, tail);
    }
    return group;
  });
  neck.castShadow = true;
  root.add(back, front, neck);
  return root;
}
export const milkMaterial = () =>
  new MeshBasicMaterial({
    color: '#b9cdf0',
    transparent: true,
    opacity: 0.62,
    side: BackSide,
    depthWrite: false,
  });

// ---- Dice ---------------------------------------------------------------------------------------------

const PIPS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[0, 0]],
  2: [
    [-1, 1],
    [1, -1],
  ],
  3: [
    [-1, 1],
    [0, 0],
    [1, -1],
  ],
  4: [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ],
  5: [
    [-1, 1],
    [1, 1],
    [0, 0],
    [-1, -1],
    [1, -1],
  ],
  6: [
    [-1, 1],
    [1, 1],
    [-1, 0],
    [1, 0],
    [-1, -1],
    [1, -1],
  ],
};
/** How a die has to be turned so that this face looks at the camera. */
export const FACE_TURN: Readonly<Record<number, readonly [number, number]>> = {
  1: [0, 0],
  6: [0, Math.PI],
  2: [0, -Math.PI / 2],
  5: [0, Math.PI / 2],
  3: [Math.PI / 2, 0],
  4: [-Math.PI / 2, 0],
};
/** A rounded die of side 1. Opposite sides add up to seven, as on a real one. */
export function makeDie(kit: Kit): Mesh {
  return kit.bake('die', () => {
    const group = new Group();
    group.add(new Mesh(new RoundedBoxGeometry(1, 1, 1, 5, 0.15), kit.mat('#fff8ea')));
    const ink = kit.mat('#40285f');
    for (const face of [1, 2, 3, 4, 5, 6]) {
      const side = new Group();
      for (const [x, y] of PIPS[face])
        side.add(kit.blob(ink, 0.095, 0.095, 0.03, x * 0.25, y * 0.25, 0.492));
      const [turnX, turnY] = FACE_TURN[face];
      side.rotation.set(-turnX, -turnY, 0);
      group.add(side);
    }
    return group;
  });
}

// ---- The wheel ------------------------------------------------------------------------------------------

/** One field of a wheel, radius 1, its symbol in the middle of it. */
export class WheelField {
  readonly root = new Group();
  private readonly slice: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly symbol: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly rivets: Mesh;
  private kind?: Kind;
  private fixed = false;

  constructor(
    private readonly kit: Kit,
    index: number,
    count: number,
    at: number,
    widths?: readonly number[],
  ) {
    const { from, wide } = fieldShare(index, count, widths);
    const step = Math.PI * 2 * wide;
    const middle = Math.PI / 2 - (from + wide / 2) * Math.PI * 2;
    this.slice = new Mesh(
      kit.shape(
        `slice-${wide.toFixed(4)}`,
        () => new CircleGeometry(0.93, Math.ceil(48 * wide), -step / 2 + 0.012, step - 0.024),
      ),
      kit.mat('#ffffff'),
    );
    this.slice.rotation.z = middle;
    this.slice.position.z = 0.09;
    this.slice.receiveShadow = true;
    this.symbol = new Mesh(kit.disc, kit.mat('#ffffff'));
    this.symbol.position.set(Math.cos(middle) * at, Math.sin(middle) * at, 0.1);
    this.symbol.scale.setScalar(
      widths ? Math.min(0.42, 0.15 + wide * 0.7) : Math.min(0.42, 1.5 / count),
    );
    this.rivets = kit.bake('rivets', () => {
      const group = new Group();
      for (const share of [0.36, 0.87])
        group.add(kit.blob(kit.mat('#fff4dc'), 0.035, 0.035, 0.03, share, 0, 0.1));
      return group;
    });
    this.rivets.rotation.z = middle;
    this.root.add(this.slice, this.symbol, this.rivets);
  }

  /** Paints the field. One that has to stay as it is is darker and riveted down. */
  show(kind: Kind, fixed: boolean) {
    if (kind === this.kind && fixed === this.fixed) return;
    this.kind = kind;
    this.fixed = fixed;
    this.rivets.visible = fixed;
    const { color, ink, symbol } = LOOKS[kind];
    const shade = (tone: string) =>
      fixed ? `#${new Color(tone).lerp(new Color('#2a1a4a'), 0.34).getHexString()}` : tone;
    this.slice.material = this.kit.mat(shade(color), { roughness: 0.45 });
    this.symbol.material = this.kit.mat(shade(ink), { roughness: 0.6 });
    this.symbol.geometry = symbolGeometry(this.kit, kind, symbol);
  }
}
const symbolGeometry = (kit: Kit, kind: Kind, path: string) =>
  kit.shape(`symbol-${kind}`, () => new ShapeGeometry(shapeOf(path), 8));

/** What holds the fields: the wooden disc, the rim with its bulbs and pegs, and the hub. */
/** With `steps` the pegs count the room of wide and narrow fields: a mark leads to each. */
export function makeWheelBody(kit: Kit, count: number, steps = false): Mesh {
  return kit.bake(`wheel-${count}${steps ? '-steps' : ''}`, () => {
    const group = new Group();
    const disc = new Mesh(new CylinderGeometry(1, 1, 0.14, 56), kit.mat('#fff1cf'));
    disc.rotation.x = Math.PI / 2;
    const rim = new Mesh(new TorusGeometry(1, 0.075, 14, 64), kit.mat('#a8602c'));
    rim.position.z = 0.06;
    const lip = new Mesh(new TorusGeometry(0.93, 0.02, 8, 64), kit.mat('#ffd76a'));
    lip.position.z = 0.11;
    group.add(disc, rim, lip, kit.blob(kit.mat('#ffc83d'), 0.14, 0.14, 0.11, 0, 0, 0.1));
    for (let n = 0; n < count; n++) {
      const a = Math.PI / 2 - (n / count) * Math.PI * 2;
      const [x, y] = [Math.cos(a), Math.sin(a)];
      group.add(kit.blob(kit.mat('#fff3c4'), 0.045, 0.045, 0.06, x, y, 0.14));
      if (steps)
        group.add(
          kit.rod(
            kit.mat('#fff4dc'),
            v(x * 0.79, y * 0.79, 0.1),
            v(x * 0.92, y * 0.92, 0.1),
            0.014,
          ),
        );
    }
    return group;
  });
}
export function makePointer(kit: Kit): Mesh {
  return kit.bake('pointer', () => {
    const group = new Group();
    const tip = new Mesh(new ConeGeometry(0.1, 0.24, 16), kit.mat('#ff4f86'));
    tip.rotation.x = Math.PI;
    tip.scale.z = 0.5;
    group.add(tip, kit.blob(kit.mat('#ffd76a'), 0.075, 0.075, 0.05, 0, 0.13, 0.02));
    return group;
  });
}
/** The legs of the wheel that stands on the ground, for a wheel of radius 1. */
export function makeStand(kit: Kit): Mesh {
  return kit.bake('wheel-stand', () => {
    const group = new Group();
    const wood = kit.mat('#8a4f28');
    for (const side of [-1, 1]) {
      group.add(kit.rod(wood, v(side * 0.12, 0.1, -0.16), v(side * 0.68, -1.2, -0.1), 0.07, 0.09));
      group.add(kit.blob(kit.mat('#6a3a1c'), 0.16, 0.06, 0.16, side * 0.68, -1.2, -0.1));
    }
    group.add(kit.rod(wood, v(-0.5, -0.78, -0.12), v(0.5, -0.78, -0.12), 0.05));
    return group;
  });
}

// ---- Ice cream, disguises and rows of lanterns -----------------------------------------------------------

const isKind = (part: PartId): part is Kind => KINDS.includes(part as Kind);
const isFlavor = (part: PartId): part is Flavor => part in ICE;

/** A round surface point: x and y on an ellipsoid of these radii, z on its front. */
const front = (x: number, y: number, rx: number, ry: number, rz: number) =>
  v(x, y, rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - (y / ry) ** 2)));

function scoop(kit: Kit, flavor: Flavor): Group {
  const group = new Group();
  const { color, swirl, speck } = ICE[flavor];
  const ice = kit.mat(color);
  const [rx, ry, rz] = [0.26, 0.26, 0.25];
  group.add(kit.blob(ice, rx, ry, rz));
  // The melted edge round the cone.
  for (let n = 0; n < 11; n++) {
    const a = (n / 11) * Math.PI * 2;
    group.add(
      kit.blob(
        ice,
        0.085,
        0.07 + (n % 3) * 0.012,
        0.08,
        Math.cos(a) * 0.205,
        -0.16 - (n % 2) * 0.02,
        Math.sin(a) * 0.2,
      ),
    );
  }
  const line = (points: readonly (readonly [number, number])[], tone: string, r: number) => {
    const at = points.map(([x, y]) => front(x, y, rx, ry, rz));
    at.slice(1).forEach((to, n) => group.add(kit.rod(kit.mat(tone), at[n], to, r)));
    at.forEach((point) => group.add(kit.blob(kit.mat(tone), r, r, r, point.x, point.y, point.z)));
  };
  const dots = (spots: readonly (readonly [number, number])[], r: number, tall = r) => {
    for (const [x, y] of spots) {
      const at = front(x, y, rx, ry, rz);
      group.add(kit.blob(kit.mat(speck), r, tall, 0.018, at.x, at.y, at.z));
    }
  };
  switch (flavor) {
    case 'vanilla':
      for (const [y, tilt] of [
        [0.14, 0.16],
        [0.02, 0.2],
        [-0.1, 0.22],
      ]) {
        const r = Math.sqrt(1 - (y / ry) ** 2) * 0.99;
        const ring = new Mesh(new TorusGeometry(1, 0.075, 8, 40), kit.mat(swirl));
        ring.scale.set(rx * r, rz * r, 0.26);
        ring.rotation.set(Math.PI / 2, tilt, 0);
        ring.position.y = y;
        group.add(ring);
      }
      break;
    case 'berry':
      dots(
        [
          [-0.13, 0.11],
          [0.03, 0.18],
          [0.14, 0.07],
          [-0.02, 0.03],
          [-0.17, -0.02],
          [0.1, -0.05],
        ],
        0.021,
        0.034,
      );
      break;
    case 'choco':
      line(
        [
          [-0.21, 0.07],
          [-0.12, 0.17],
          [-0.05, 0.03],
          [0.04, 0.18],
          [0.11, 0.03],
          [0.2, 0.11],
        ],
        speck,
        0.02,
      );
      break;
    case 'mint':
      for (const [x, y, turn] of [
        [-0.14, 0.09, 0.4],
        [0.02, 0.18, -0.5],
        [0.14, 0.09, 0.9],
        [-0.02, 0.03, 0.1],
        [-0.14, -0.04, -0.7],
        [0.11, -0.04, 0.3],
      ]) {
        const at = front(x, y, rx, ry, rz);
        const chip = new Mesh(new BoxGeometry(0.062, 0.05, 0.03), kit.mat(speck));
        chip.position.copy(at);
        chip.rotation.z = turn;
        group.add(chip);
      }
      break;
    case 'plum':
      dots(
        [
          [-0.13, 0.1],
          [0.02, 0.17],
          [0.14, 0.05],
          [-0.01, 0.03],
          [-0.17, -0.03],
          [0.1, -0.07],
        ],
        0.036,
      );
      break;
  }
  return group;
}

function topping(kit: Kit, part: 'cherry' | 'wafer' | 'parasol'): Group {
  const group = new Group();
  if (part === 'cherry') {
    group.add(
      kit.blob(kit.mat(PART_COLORS.cherry, { roughness: 0.2 }), 0.105, 0.1, 0.1, 0, -0.04),
      kit.blob(kit.mat('#ffd7de'), 0.026, 0.018, 0.01, -0.035, -0.005, 0.095),
      kit.rod(kit.mat('#4c9a40'), v(0, 0.04), v(0.05, 0.15), 0.014),
      kit.rod(kit.mat('#4c9a40'), v(0.05, 0.15), v(0.13, 0.21), 0.014),
    );
  } else if (part === 'wafer') {
    group.add(kit.can(kit.mat(PART_COLORS.wafer), 0.062, 0.38, 0, 0.02));
    for (const y of [-0.1, -0.01, 0.08, 0.17])
      group.add(kit.can(kit.mat('#b8752f'), 0.066, 0.02, 0, y));
  } else {
    group.add(kit.rod(kit.mat('#b98a56'), v(0, -0.16), v(0, 0.24), 0.014));
    for (let n = 0; n < 8; n++) {
      const slice = new Mesh(
        new ConeGeometry(0.21, 0.17, 4, 1, true, (n / 8) * Math.PI * 2, Math.PI / 4),
        kit.mat(n % 2 ? '#fff4c9' : PART_COLORS.parasol),
      );
      slice.position.y = 0.15;
      group.add(slice);
    }
  }
  return group;
}

/** The raccoon's face, as Rosa wears it and as the disguises are tried on. */
export function raccoonHead(kit: Kit): Group {
  const group = new Group();
  const fur = kit.mat('#a3a5b4');
  const dark = kit.mat('#4a4757');
  const pale = kit.mat('#f3f1f6');
  const [rx, ry, rz] = [0.32, 0.28, 0.27];
  group.add(kit.blob(fur, rx, ry, rz, 0, -0.04));
  for (const side of [-1, 1]) {
    const ear = kit.blob(fur, 0.105, 0.125, 0.06, side * 0.22, 0.2, -0.02);
    ear.rotation.z = -side * 0.35;
    const inner = kit.blob(dark, 0.06, 0.075, 0.03, side * 0.22, 0.195, 0.03);
    inner.rotation.z = -side * 0.35;
    // The mask: a dark patch round each eye, running down to the cheeks.
    const mask = kit.blob(dark, 0.155, 0.095, 0.12, side * 0.145, -0.035, 0.145);
    mask.rotation.set(0, side * 0.35, -side * 0.42);
    const brow = kit.blob(pale, 0.12, 0.034, 0.06, side * 0.14, 0.075, 0.2);
    brow.rotation.set(0, side * 0.35, -side * 0.1);
    const cheek = kit.blob(pale, 0.09, 0.07, 0.08, side * 0.2, -0.15, 0.13);
    group.add(ear, inner, mask, brow, cheek);
    group.add(
      kit.blob(kit.mat('#ffffff'), 0.057, 0.06, 0.03, side * 0.125, -0.028, 0.248),
      kit.blob(
        kit.mat('#201a28', { roughness: 0.2 }),
        0.034,
        0.038,
        0.022,
        side * 0.12,
        -0.033,
        0.27,
      ),
      kit.blob(kit.mat('#ffffff'), 0.012, 0.012, 0.01, side * 0.12 + 0.013, -0.018, 0.291),
    );
  }
  group.add(
    kit.blob(pale, 0.145, 0.105, 0.14, 0, -0.165, 0.2),
    kit.blob(kit.mat('#201a28', { roughness: 0.25 }), 0.052, 0.038, 0.035, 0, -0.115, 0.335),
    kit.rod(kit.mat('#3d3547'), v(-0.075, -0.18, 0.305), v(-0.035, -0.212, 0.325), 0.012),
    kit.rod(kit.mat('#3d3547'), v(-0.035, -0.212, 0.325), v(0.035, -0.212, 0.325), 0.012),
    kit.rod(kit.mat('#3d3547'), v(0.035, -0.212, 0.325), v(0.075, -0.18, 0.305), 0.012),
  );
  return group;
}

function wear(kit: Kit, part: PartId): Group {
  const group = new Group();
  switch (part) {
    case 'tophat':
      group.add(
        kit.can(kit.mat(PART_COLORS.tophat), 0.26, 0.05, 0, 0.23),
        kit.can(kit.mat(PART_COLORS.tophat), 0.155, 0.27, 0, 0.37),
        kit.can(kit.mat('#ff7fa8'), 0.16, 0.06, 0, 0.285),
      );
      break;
    case 'beanie': {
      const dome = new Mesh(kit.hemisphere, kit.mat(PART_COLORS.beanie));
      dome.scale.set(0.27, 0.27, 0.25);
      dome.position.y = 0.17;
      group.add(dome);
      for (let n = 0; n < 16; n++) {
        const a = (n / 16) * Math.PI * 2;
        group.add(
          kit.blob(
            kit.mat('#fff1d6'),
            0.06,
            0.05,
            0.05,
            Math.cos(a) * 0.265,
            0.18,
            Math.sin(a) * 0.24,
          ),
        );
      }
      group.add(kit.blob(kit.mat('#fff1d6'), 0.075, 0.075, 0.075, 0, 0.46));
      break;
    }
    case 'crown': {
      const gold = kit.mat(PART_COLORS.crown, { metalness: 0.35, roughness: 0.3 });
      const band = new Mesh(new TorusGeometry(0.2, 0.035, 10, 32), gold);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.22;
      group.add(band);
      for (let n = 0; n < 8; n++) {
        const a = (n / 8) * Math.PI * 2 + Math.PI / 2;
        const spike = new Mesh(new ConeGeometry(0.07, 0.22, 8), gold);
        spike.position.set(Math.cos(a) * 0.205, 0.33, Math.sin(a) * 0.205);
        group.add(
          spike,
          kit.blob(
            kit.mat(n % 2 ? '#58b6f0' : '#d9417f'),
            0.03,
            0.03,
            0.03,
            Math.cos(a) * 0.205,
            0.455,
            Math.sin(a) * 0.205,
          ),
        );
      }
      break;
    }
    case 'roundGlasses':
    case 'starGlasses': {
      const star = part === 'starGlasses';
      const tone = kit.mat(star ? '#ff4f97' : '#2f6fe0', { roughness: 0.3 });
      for (const side of [-1, 1]) {
        if (star) {
          const frame = shapeOf(LOOKS.red.symbol, 0.36);
          const hole = shapeOf(LOOKS.red.symbol, 0.2);
          frame.holes.push(hole);
          const glass = new Mesh(
            new ExtrudeGeometry(frame, { depth: 0.035, bevelEnabled: false }),
            tone,
          );
          glass.position.set(side * 0.135, -0.03, 0.29);
          group.add(glass);
        } else {
          const ring = new Mesh(new TorusGeometry(0.1, 0.022, 10, 32), tone);
          ring.position.set(side * 0.13, -0.03, 0.29);
          group.add(ring);
        }
        group.add(
          kit.rod(
            tone,
            v(side * (star ? 0.27 : 0.23), -0.01, 0.29),
            v(side * 0.31, 0.02, 0.06),
            0.016,
          ),
        );
      }
      group.add(kit.rod(tone, v(-0.04, -0.03, 0.31), v(0.04, -0.03, 0.31), 0.02));
      break;
    }
    case 'scarf': {
      const wool = kit.mat(PART_COLORS.scarf);
      const stripe = kit.mat('#d8f7cf');
      for (let n = 0; n < 18; n++) {
        const a = (n / 18) * Math.PI * 2;
        group.add(
          kit.blob(
            n % 3 ? wool : stripe,
            0.075,
            0.075,
            0.07,
            Math.cos(a) * 0.24,
            -0.35,
            Math.sin(a) * 0.2,
          ),
        );
      }
      group.add(
        kit.blob(wool, 0.075, 0.075, 0.06, 0.13, -0.37, 0.23),
        kit.blob(wool, 0.065, 0.12, 0.045, 0.17, -0.44, 0.24),
        kit.blob(stripe, 0.067, 0.028, 0.047, 0.17, -0.46, 0.242),
      );
      break;
    }
    case 'bowtie': {
      const silk = kit.mat(PART_COLORS.bowtie);
      for (const side of [-1, 1]) {
        const loop = new Mesh(new ConeGeometry(0.115, 0.2, 14), silk);
        loop.scale.z = 0.5;
        loop.rotation.z = side * (Math.PI / 2);
        loop.position.set(side * 0.1, -0.385, 0.22);
        group.add(
          loop,
          kit.blob(kit.mat('#ffd0d8'), 0.02, 0.02, 0.015, side * 0.11, -0.36, 0.275),
          kit.blob(kit.mat('#ffd0d8'), 0.02, 0.02, 0.015, side * 0.13, -0.42, 0.27),
        );
      }
      group.add(kit.blob(kit.mat('#ff8ba0'), 0.05, 0.05, 0.05, 0, -0.385, 0.25));
      break;
    }
  }
  return group;
}

const waffle = (kit: Kit): Group => {
  const group = new Group();
  const cone = new Mesh(new ConeGeometry(0.2, 0.43, 28), kit.mat('#e9ad5c'));
  cone.rotation.x = Math.PI;
  cone.position.y = -0.25;
  const lip = new Mesh(new TorusGeometry(0.2, 0.025, 8, 30), kit.mat('#f3c47f'));
  lip.rotation.x = Math.PI / 2;
  lip.position.y = -0.045;
  group.add(cone, lip);
  // The baked pattern: grooves winding down both ways.
  const groove = kit.mat('#b8752f');
  const on = (a: number, down: number) => {
    const r = 0.2 * (1 - down) + 0.002;
    return v(Math.cos(a) * r, -0.045 - down * 0.42, Math.sin(a) * r);
  };
  for (const way of [-1, 1])
    for (let n = 0; n < 7; n++) {
      const a = (n / 7) * Math.PI * 2;
      for (let s = 0; s < 4; s++)
        group.add(
          kit.rod(
            groove,
            on(a + way * s * 0.32, s * 0.2),
            on(a + way * (s + 1) * 0.32, (s + 1) * 0.2),
            0.009,
          ),
        );
    }
  return group;
};

const isGuest = (part: PartId | null): part is Guest => GUESTS.includes(part as Guest);

/** Two guests in a swan boat, as wide as the flat one; an empty seat is a ring. */
function makeBoat(kit: Kit, guests: readonly (PartId | null)[]): Group {
  const boat = new Group();
  const hull = kit.bake('swan-boat', () => {
    const group = new Group();
    const white = kit.mat('#ffffff', { roughness: 0.4 });
    const deck = kit.blob(white, 0.66, 0.25, 0.3, -0.02, -0.29, 0.1);
    group.add(deck, kit.blob(kit.mat('#ffd3e4'), 0.3, 0.13, 0.06, 0.02, -0.29, 0.38));
    const neck: [number, number][] = [
      [-0.54, -0.26],
      [-0.64, -0.08],
      [-0.66, 0.08],
      [-0.6, 0.2],
      [-0.52, 0.22],
    ];
    for (let n = 1; n < neck.length; n++)
      group.add(kit.rod(white, v(...neck[n - 1], 0.16), v(...neck[n], 0.16), 0.07));
    group.add(kit.blob(white, 0.1, 0.09, 0.09, -0.51, 0.22, 0.17));
    const beak = new Mesh(new ConeGeometry(0.05, 0.16, 12), kit.mat('#ff9a4a'));
    beak.position.set(-0.37, 0.2, 0.17);
    beak.rotation.z = -Math.PI / 2;
    group.add(beak);
    group.add(kit.blob(kit.mat('#241a30'), 0.02, 0.02, 0.015, -0.49, 0.25, 0.255));
    return group;
  });
  hull.castShadow = true;
  boat.add(hull);
  guests.forEach((guest, n) => {
    const x = SEATS[n] / 100;
    if (isGuest(guest)) {
      const figure = makeGuest(kit, guest);
      figure.scale.setScalar(0.62);
      figure.position.set(x, 0.07, 0);
      boat.add(figure);
      return;
    }
    const seat = new Mesh(
      kit.shape('seat', () => new TorusGeometry(0.17, 0.016, 8, 30)),
      kit.mat('#b9a8e6'),
    );
    seat.position.set(x, 0.09, 0.05);
    boat.add(seat);
  });
  return boat;
}

/** A thing put together from parts, or one that still misses some (null). One mesh per look. */
export function makeCombo(
  kit: Kit,
  skins: Skins,
  parts: Parts,
  combo: readonly (number | null)[],
): Object3D {
  const ids = combo.map((choice, place) => (choice === null ? null : partOf(parts, place, choice)));
  if (parts.what === 'boats') return makeBoat(kit, ids);
  if (parts.what === 'lanterns') {
    // The same pole and spacing as the flat row (`ROW_WIDE`).
    const group = new Group();
    const wide = 1.5;
    group.add(
      kit.bake(`pole-${ids.length}`, () => {
        const pole = new Group();
        const wood = kit.mat('#c98a4a');
        pole.add(kit.rod(wood, v(-wide / 2, 0.34), v(wide / 2, 0.34), 0.032));
        for (const side of [-1, 1])
          pole.add(kit.blob(kit.mat('#ffd76a'), 0.06, 0.06, 0.06, (side * wide) / 2, 0.34));
        const step = (wide - 0.16) / ids.length;
        ids.forEach((_, n) => {
          const x = (n - (ids.length - 1) / 2) * step;
          pole.add(kit.rod(wood, v(x, 0.34), v(x, 0.24), 0.014));
        });
        return pole;
      }),
    );
    const step = (wide - 0.16) / ids.length;
    const size = Math.min(1, step / 0.88);
    ids.forEach((part, n) => {
      if (!part || !isKind(part)) return;
      const lamp = makeLantern(kit, skins, part);
      lamp.scale.setScalar(size);
      lamp.position.set((n - (ids.length - 1) / 2) * step, 0.32 - 0.46 * size, 0);
      group.add(lamp);
    });
    return group;
  }
  const mesh = kit.bake(`${parts.what}-${ids.join('-')}`, () => {
    const group = new Group();
    if (parts.what === 'cones') {
      const [flavor, top] = ids;
      const inner = new Group();
      inner.add(waffle(kit));
      if (flavor && isFlavor(flavor)) inner.add(scoop(kit, flavor));
      if (top === 'cherry' || top === 'wafer' || top === 'parasol') {
        const crown = topping(kit, top);
        crown.position.y = 0.33;
        inner.add(crown);
      }
      inner.position.y = -0.06;
      inner.scale.setScalar(0.88);
      group.add(inner);
    } else {
      group.add(raccoonHead(kit));
      for (const part of ids) if (part) group.add(wear(kit, part));
    }
    return group;
  });
  mesh.castShadow = true;
  return mesh;
}

/** One part on its own, for the menu of "how many ways?". */
export function makePart(kit: Kit, skins: Skins, part: PartId): Object3D {
  if (isKind(part)) return makeLantern(kit, skins, part);
  if (isGuest(part)) return makeGuest(kit, part);
  const mesh = kit.bake(`part-${part}`, () => {
    const group = new Group();
    let inner: Group;
    if (isFlavor(part)) {
      inner = scoop(kit, part);
      inner.scale.setScalar(1.5);
    } else if (part === 'cherry' || part === 'wafer' || part === 'parasol') {
      inner = topping(kit, part);
      inner.scale.setScalar(1.9);
      inner.position.y = -0.06;
    } else {
      inner = wear(kit, part);
      inner.scale.setScalar(1.5);
      const lift =
        part === 'scarf' || part === 'bowtie' ? 0.56 : part.endsWith('lasses') ? 0.04 : -0.48;
      inner.position.y = lift;
    }
    group.add(inner);
    return group;
  });
  mesh.castShadow = true;
  return mesh;
}

// ---- Rosa and her guests ----------------------------------------------------------------------------------

/** A guest's bust: head and shoulders, with ears, muzzle and a neckerchief of its own. */
export function makeGuest(kit: Kit, guest: Guest): Mesh {
  const mesh = kit.bake(`guest-${guest}`, () => {
    const look = GUEST_LOOKS[guest];
    const fur = kit.mat(look.fur);
    const pale = kit.mat(look.pale);
    const dark = kit.mat(look.dark);
    const nose = kit.mat(look.nose, { roughness: 0.3 });
    const group = new Group();
    const [rx, ry, rz] = [0.32, 0.29, 0.28];
    group.add(kit.blob(kit.mat(look.shirt), 0.29, 0.24, 0.21, 0, -0.42, -0.03));
    group.add(kit.blob(fur, rx, ry, rz));
    for (const side of [-1, 1]) {
      const ear = (x: number, y: number, r: [number, number, number], lean = 0, lining = true) => {
        const outer = kit.blob(
          look.ears === 'tufts' || look.ears === 'floppy' ? dark : fur,
          ...r,
          side * x,
          y,
          -0.02,
        );
        outer.rotation.z = -side * lean;
        group.add(outer);
        if (!lining) return;
        const inner = kit.blob(
          dark,
          r[0] * 0.58,
          r[1] * 0.68,
          r[2] * 0.6,
          side * x,
          y - r[1] * 0.06,
          r[2] * 0.62 - 0.02,
        );
        inner.rotation.z = -side * lean;
        group.add(inner);
      };
      switch (look.ears) {
        case 'pointed': {
          const cone = new Mesh(new ConeGeometry(0.125, 0.26, 18), fur);
          cone.position.set(side * 0.2, 0.31, -0.02);
          cone.rotation.z = -side * 0.28;
          cone.scale.z = 0.55;
          const inner = new Mesh(new ConeGeometry(0.075, 0.17, 14), dark);
          inner.position.set(side * 0.197, 0.29, 0.035);
          inner.rotation.z = -side * 0.28;
          inner.scale.z = 0.45;
          group.add(cone, inner);
          break;
        }
        case 'long':
          ear(0.13, 0.37, [0.075, 0.21, 0.055], 0.12);
          break;
        case 'round':
          ear(0.235, 0.24, [0.1, 0.1, 0.06]);
          break;
        case 'big':
          ear(0.27, 0.23, [0.16, 0.16, 0.06]);
          break;
        case 'eyes':
          ear(0.16, 0.26, [0.13, 0.13, 0.12], 0, false);
          break;
        case 'tufts': {
          const tuft = new Mesh(new ConeGeometry(0.1, 0.26, 14), dark);
          tuft.position.set(side * 0.24, 0.28, 0);
          tuft.rotation.z = -side * 0.4;
          group.add(tuft);
          break;
        }
        case 'floppy':
          ear(0.27, 0.19, [0.11, 0.15, 0.05], 0.75, false);
          break;
      }
    }
    const onTop = look.ears === 'eyes';
    const round = onTop || look.mark === 'beak';
    for (const side of [-1, 1]) {
      const x = side * (onTop ? 0.16 : 0.12);
      const y = onTop ? 0.28 : 0.07;
      const z = onTop ? 0.09 : front(x, y, rx, ry, rz).z;
      if (round) group.add(kit.blob(kit.mat('#ffffff'), 0.09, 0.09, 0.04, x, y, z - 0.005));
      const ink = z + (round ? 0.028 : -0.006);
      group.add(
        kit.blob(kit.mat('#241a30', { roughness: 0.2 }), 0.045, 0.05, 0.025, x, y, ink),
        kit.blob(kit.mat('#ffffff'), 0.015, 0.015, 0.01, x + 0.016, y + 0.018, ink + 0.022),
      );
      if (look.mark !== 'beak')
        group.add(
          kit.blob(
            kit.mat('#ff9fae'),
            0.045,
            0.028,
            0.015,
            side * 0.215,
            -0.05,
            front(0.215, -0.05, rx, ry, rz).z,
          ),
        );
    }
    switch (look.mark) {
      case 'muzzle':
      case 'spikes':
        group.add(
          kit.blob(pale, 0.155, 0.115, 0.13, 0, -0.09, 0.19),
          kit.blob(nose, 0.056, 0.042, 0.035, 0, -0.03, 0.315),
        );
        break;
      case 'whiskers':
        group.add(
          kit.blob(pale, 0.13, 0.09, 0.09, 0, -0.09, 0.22),
          kit.blob(nose, 0.042, 0.032, 0.03, 0, -0.035, 0.305),
        );
        for (const side of [-1, 1])
          for (const y of [-0.05, -0.1])
            group.add(
              kit.rod(
                kit.mat('#e9e4f2'),
                v(side * 0.13, y - 0.02, 0.26),
                v(side * 0.34, y * 1.4 + 0.02, 0.22),
                0.007,
              ),
            );
        break;
      case 'snout': {
        const snout = kit.can(pale, 0.13, 0.1, 0, -0.06, 0.28);
        snout.rotation.x = Math.PI / 2;
        snout.scale.set(0.135, 0.1, 0.1);
        group.add(snout);
        for (const side of [-1, 1])
          group.add(kit.blob(nose, 0.023, 0.035, 0.012, side * 0.048, -0.06, 0.332));
        break;
      }
      case 'beak': {
        const beak = new Mesh(new ConeGeometry(0.075, 0.17, 14), nose);
        beak.position.set(0, -0.06, 0.29);
        beak.rotation.x = Math.PI * 0.82;
        group.add(beak);
        for (const [x, y] of [
          [-0.1, -0.2],
          [0, -0.23],
          [0.1, -0.2],
        ])
          group.add(kit.blob(pale, 0.05, 0.03, 0.02, x, y, front(x, y, rx, ry, rz).z));
        break;
      }
      case 'mouth': {
        const smile = new Mesh(new TorusGeometry(0.17, 0.014, 8, 24, Math.PI * 0.8), nose);
        smile.position.set(0, 0.03, 0.235);
        smile.rotation.set(0.25, 0, Math.PI * 1.1);
        group.add(smile, kit.blob(pale, 0.2, 0.08, 0.1, 0, -0.2, 0.13));
        break;
      }
    }
    if (look.mark === 'spikes')
      for (let row = 0; row < 3; row++)
        for (let n = 0; n < 11; n++) {
          const a = Math.PI * (-0.12 + (1.24 * n) / 10);
          const spike = new Mesh(new ConeGeometry(0.055, 0.2, 7), dark);
          const r = 0.36 - row * 0.03;
          spike.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.94, -0.02 - row * 0.1);
          spike.rotation.z = a - Math.PI / 2;
          group.add(spike);
        }
    if (look.mark !== 'mouth' && look.mark !== 'beak')
      group.add(
        kit.rod(kit.mat('#3a2a40'), v(-0.04, -0.12, 0.315), v(0, -0.14, 0.32), 0.009),
        kit.rod(kit.mat('#3a2a40'), v(0, -0.14, 0.32), v(0.04, -0.12, 0.315), 0.009),
      );
    return group;
  });
  mesh.castShadow = true;
  return mesh;
}

/** Rosa: she leans on her counter, throws up her arms for a served guest, tilts her head at a slip. */
export class Rosa {
  readonly root = new Group();
  readonly head = new Group();
  private readonly arms: Group[] = [];
  private readonly lids: Mesh[] = [];

  constructor(kit: Kit) {
    const body = kit.bake('rosa-body', () => {
      const group = new Group();
      const fur = kit.mat('#a3a5b4');
      group.add(kit.blob(fur, 0.3, 0.42, 0.24, 0, -0.42, -0.02));
      // Her apron, white with pink stripes, wrapped round the front.
      for (let n = 0; n < 9; n++) {
        const a = Math.PI * (0.2 + (0.6 * n) / 8);
        const stripe = kit.blob(
          kit.mat(n % 2 ? '#e8588a' : '#fff3ea'),
          0.045,
          0.27,
          0.03,
          -Math.cos(a) * 0.275,
          -0.44,
          Math.sin(a) * 0.235,
        );
        stripe.rotation.y = Math.PI / 2 - a;
        group.add(stripe);
      }
      const bib = kit.can(kit.mat('#ffd76a'), 0.235, 0.035, 0, -0.2, -0.01);
      bib.scale.z = 0.2;
      group.add(bib);
      return group;
    });
    body.castShadow = true;
    const face = kit.bake('rosa-head', () => {
      const group = new Group();
      const head = raccoonHead(kit);
      head.scale.setScalar(0.92);
      group.add(head);
      const straw = kit.mat('#f2c766');
      const brim = kit.blob(straw, 0.4, 0.03, 0.36, 0, 0.19, -0.03);
      const top = kit.blob(kit.mat('#f7d582'), 0.2, 0.19, 0.19, 0, 0.22, -0.03);
      const band = kit.can(kit.mat('#d9417f'), 0.2, 0.05, 0, 0.235, -0.03);
      group.add(
        brim,
        top,
        band,
        kit.blob(kit.mat('#fff3ea'), 0.045, 0.045, 0.03, 0.12, 0.24, 0.14),
      );
      for (let n = 0; n < 5; n++) {
        const a = (n / 5) * Math.PI * 2;
        group.add(
          kit.blob(
            kit.mat('#ff8fbf'),
            0.03,
            0.03,
            0.02,
            0.12 + Math.cos(a) * 0.045,
            0.24 + Math.sin(a) * 0.045,
            0.15,
          ),
        );
      }
      const hat = new Group();
      hat.add(...group.children.slice(1));
      hat.rotation.x = 0.12;
      group.add(hat);
      return group;
    });
    face.castShadow = true;
    this.head.add(face);
    for (const side of [-1, 1]) {
      const lid = new Mesh(kit.ball, kit.mat('#4a4757'));
      lid.scale.set(0.058, 0.062, 0.034);
      lid.position.set(side * 0.115, -0.026, 0.232);
      lid.visible = false;
      this.lids.push(lid);
      this.head.add(lid);
      const arm = kit.bake('rosa-arm', () => {
        const group = new Group();
        const fur = kit.mat('#a3a5b4');
        group.add(kit.rod(fur, v(0, 0), v(0, -0.27), 0.075, 0.062));
        group.add(kit.blob(fur, 0.078, 0.078, 0.078));
        group.add(kit.blob(kit.mat('#4a4757'), 0.075, 0.08, 0.07, 0, -0.3));
        return group;
      });
      arm.castShadow = true;
      const joint = new Group();
      joint.add(arm);
      joint.position.set(side * 0.25, -0.24, 0.05);
      this.arms.push(joint);
      this.root.add(joint);
    }
    this.head.position.y = 0.14;
    this.root.add(body, this.head);
  }

  /** `up` 0 to 1 raises the arms; `blink` closes the eyes. */
  pose(up: number, wave: number, blink: boolean) {
    this.arms.forEach((arm, n) => {
      const side = n ? 1 : -1;
      arm.rotation.z = side * (0.35 + up * 2.3 + wave * 0.22);
      arm.rotation.x = -0.7 * (1 - up);
    });
    for (const lid of this.lids) lid.visible = blink;
  }
}

export function makeBalloon(kit: Kit, color: string): Mesh {
  const mesh = kit.bake(`balloon-${color}`, () => {
    const group = new Group();
    const skinned = kit.mat(color);
    group.add(kit.blob(skinned, 0.2, 0.24, 0.2, 0, 0.12));
    const knot = new Mesh(new ConeGeometry(0.035, 0.06, 10), skinned);
    knot.position.y = -0.135;
    group.add(knot, kit.blob(kit.mat('#ffffff'), 0.03, 0.055, 0.02, -0.08, 0.2, 0.172));
    group.add(kit.rod(kit.mat('#f4ecff'), v(0, -0.15), v(0.01, -0.5), 0.008));
    return group;
  });
  mesh.castShadow = true;
  return mesh;
}

/** The lantern that sets the pace, and the small ones the served guests carry. */
export function makeLamp(kit: Kit): Mesh {
  return kit.bake('lamp', () => {
    const group = new Group();
    const brass = kit.mat('#b9803a');
    group.add(kit.rod(brass, v(0, 0.19), v(0, 0.32), 0.012));
    const ring = new Mesh(new TorusGeometry(0.035, 0.01, 6, 16), brass);
    ring.position.y = 0.34;
    const cap = new Mesh(new ConeGeometry(0.15, 0.11, 6), brass);
    cap.position.y = 0.21;
    group.add(ring, cap, kit.can(brass, 0.145, 0.045, 0, -0.17));
    for (let n = 0; n < 6; n++) {
      const a = (n / 6) * Math.PI * 2;
      group.add(
        kit.rod(
          brass,
          v(Math.cos(a) * 0.12, -0.16, Math.sin(a) * 0.12),
          v(Math.cos(a) * 0.1, 0.17, Math.sin(a) * 0.1),
          0.011,
        ),
      );
    }
    return group;
  });
}

// ---- The stall ---------------------------------------------------------------------------------------------

/** The striped front of the counter, one unit wide and high, standing on y = 0. */
export function makeCounter(kit: Kit): Mesh {
  const mesh = kit.bake('counter', () => {
    const group = new Group();
    const bars = 23;
    for (let n = 0; n < bars; n++) {
      const plank = new Mesh(
        new CylinderGeometry(0.5 / bars, 0.5 / bars, 1, 10),
        kit.mat(n % 2 ? '#8a5fc4' : '#5f3b94'),
      );
      plank.position.set((n + 0.5) / bars - 0.5, 0.5, 0);
      plank.scale.set(1.12, 1, 0.5 * bars * 0.06);
      group.add(plank);
    }
    return group;
  });
  mesh.receiveShadow = true;
  return mesh;
}

/** The awning, scallop by scallop: from the back up high down to the eave at y = 0, z = 0. */
export function makeAwning(
  kit: Kit,
  count: number,
  width: number,
  rise: number,
  deep: number,
): Mesh {
  const mesh = kit.bake(`awning-${count}-${width.toFixed(2)}-${rise.toFixed(2)}`, () => {
    const group = new Group();
    const long = Math.hypot(rise, deep);
    const tilt = Math.atan2(rise, deep);
    for (let n = 0; n < count; n++) {
      const cloth = kit.mat(n % 2 ? '#fff3ea' : '#e2486f');
      const x = (n - (count - 1) / 2) * width;
      const strip = new Mesh(new CylinderGeometry(1, 1, long, 14, 1, true, 0, Math.PI), cloth);
      // A shallow arch per strip, so light runs along the folds.
      strip.scale.set(width / 2, 1, width * 0.16);
      const lay = new Group();
      strip.rotation.y = -Math.PI / 2;
      strip.scale.set(width * 0.16, 1, width / 2);
      lay.add(strip);
      lay.rotation.x = Math.PI / 2 + tilt - Math.PI;
      lay.position.set(x, rise / 2, -deep / 2);
      group.add(lay);
      const flap = new Mesh(new CylinderGeometry(width / 2, width / 2, 0.07, 26), cloth);
      flap.rotation.x = Math.PI / 2;
      flap.scale.z = 0.86;
      flap.position.set(x, 0, 0.02);
      group.add(flap);
      const drop = new Mesh(new BoxGeometry(width, 0.16, 0.07), cloth);
      drop.position.set(x, 0.07, 0.02);
      group.add(drop);
    }
    return group;
  });
  mesh.castShadow = true;
  return mesh;
}

/** A post wound with a ribbon, one unit high, standing on y = 0. */
export function makePost(kit: Kit): Mesh {
  const mesh = kit.bake('post', () => {
    const group = new Group();
    const rounds = 14;
    for (let n = 0; n < rounds; n++)
      group.add(
        kit.can(
          kit.mat(n % 2 ? '#ff9cc4' : '#fff3ea'),
          0.11,
          1 / rounds + 0.001,
          0,
          (n + 0.5) / rounds,
        ),
      );
    return group;
  });
  mesh.castShadow = true;
  return mesh;
}

/** The dark board the bars stand on, with a golden edge. */
export function makeBoard(kit: Kit, width: number, height: number): Mesh {
  const mesh = kit.bake(`board-${width.toFixed(2)}-${height.toFixed(2)}`, () => {
    const group = new Group();
    const edge = new Mesh(plaque(width + 0.1, height + 0.1, 0.2, 0.1), kit.mat('#ffd76a'));
    const face = new Mesh(plaque(width, height, 0.16, 0.1), kit.mat('#2a1d52'));
    face.position.z = 0.03;
    group.add(edge, face);
    return group;
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** A shelf board on two brackets. */
export function makeShelfBoard(kit: Kit, width: number): Mesh {
  const mesh = kit.bake(`shelf-${width.toFixed(2)}`, () => {
    const group = new Group();
    const wood = new Mesh(new RoundedBoxGeometry(width, 0.11, 0.62, 2, 0.04), kit.mat('#c98a4a'));
    wood.position.set(0, -0.055, 0);
    group.add(wood);
    for (const side of [-1, 1])
      group.add(
        kit.rod(
          kit.mat('#8a5a2b'),
          v(side * width * 0.36, -0.1, 0.2),
          v(side * width * 0.36, -0.36, -0.24),
          0.035,
        ),
      );
    return group;
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** The ring that marks an empty place on the shelf: twelve little dashes. */
export const makeEmpty = (kit: Kit): Mesh =>
  kit.bake('empty', () => {
    const group = new Group();
    const dash = kit.mat('#d9cffa');
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      const b = a + 0.3;
      group.add(
        kit.rod(
          dash,
          v(Math.cos(a) * 0.27, Math.sin(a) * 0.27),
          v(Math.cos(b) * 0.27, Math.sin(b) * 0.27),
          0.017,
        ),
      );
    }
    return group;
  });
