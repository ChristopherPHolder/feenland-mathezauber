import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { approach } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { GLASS, type GlassArt, paintArt } from './glass-frame';

/** The colour behind everything, and of the flat scene's wall. */
export const ROOM_DARK = '#4a3a78';
/** How strongly the sun falls through the high windows, before and after a window is fired. */
const DAY = 0.5;
const SHINE = 0.95;
const OWN_SIZE = 96;

/** A pane of light the sun throws: its lower left corner, how wide and tall, how far it leans. */
interface Beam {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly lean: number;
}
/** Light on the wall: both sides of the window, and further out for wide screens. */
const ON_WALL: readonly Beam[] = [
  { x: -3.4, y: 1.5, w: 1.25, h: 3.1, lean: 0.75 },
  { x: -5.7, y: 1.1, w: 1.25, h: 3.1, lean: 0.75 },
  { x: -8, y: 1.5, w: 1.25, h: 3.1, lean: 0.75 },
  { x: 1.75, y: 1.3, w: 1.25, h: 3.1, lean: 0.75 },
  { x: 4.3, y: 1.6, w: 1.25, h: 3.1, lean: 0.75 },
  { x: 6.8, y: 1.3, w: 1.25, h: 3.1, lean: 0.75 },
  { x: 9.2, y: 1.6, w: 1.25, h: 3.1, lean: 0.75 },
];
/** Light on the floor: here `y` is how far in front of the wall it starts. */
const ON_FLOOR: readonly Beam[] = [
  { x: -3.2, y: 1.6, w: 1.5, h: 3.4, lean: -1.2 },
  { x: 3.1, y: 2, w: 1.5, h: 3.4, lean: -1.2 },
  { x: -6.8, y: 2.4, w: 1.5, h: 3.4, lean: -1.2 },
  { x: 6.7, y: 1.8, w: 1.5, h: 3.4, lean: -1.2 },
];
/** Glass lamps on their cords: where, how low, and which colour of glass. */
const LAMPS = [
  [-2.05, 5.15, 2],
  [-2.62, 4.5, 1],
  [-3.25, 5.4, 3],
  [-4.3, 4.7, 5],
  [-5.2, 5.3, 4],
] as const;

export interface RoomLight {
  /** A finished window stands in the sun, so the whole room lights up with it. */
  readonly shining: boolean;
  /** 0 with a warm fire, 1 when it is out: the room dims a little. */
  readonly cold: number;
  readonly calm: boolean;
}

/**
 * The workshop itself: a plum stone wall, a wooden floor, glass lamps on their cords, and the sun
 * falling through stained glass nobody sees, in patches of colour on the wall and the floor.
 */
export class GlassRoom {
  readonly root = new Group();
  private readonly stones = stoneTexture();
  private readonly planks = plankTexture();
  private readonly pane = coloured(paintPane());
  /** The window the child has just finished, twice over in every patch of light. */
  private readonly own = canvasTexture(OWN_SIZE, OWN_SIZE, () => {});
  private readonly beams: MeshBasicMaterial;
  private readonly rays: MeshBasicMaterial;
  private readonly halos: MeshBasicMaterial;
  private readonly glow = softTexture();
  private light = DAY;

  constructor(kit: Kit) {
    const wall = new Mesh(
      shadedWall(),
      new MeshStandardMaterial({ map: this.stones, vertexColors: true, roughness: 0.95 }),
    );
    wall.position.set(0, 7, 0);
    const floor = new Mesh(
      new PlaneGeometry(40, 20),
      new MeshStandardMaterial({ map: this.planks, roughness: 0.8 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 10);

    this.own.wrapT = RepeatWrapping;
    this.own.repeat.y = 2;
    this.beams = additive({ map: this.pane });
    const patches = new Mesh(
      mergeGeometries([
        ...ON_WALL.map((beam) => leaning(beam, (x, y) => [x, y, 0.012])),
        ...ON_FLOOR.map((beam) => leaning(beam, (x, y) => [x, 0.014, y])),
      ]),
      this.beams,
    );
    this.rays = additive({ vertexColors: true });
    const rays = new Mesh(mergeGeometries(ON_WALL.map(ray)), this.rays);
    // The lamps light the wall behind them.
    this.halos = additive({ map: this.glow, vertexColors: true });
    const halos = new Mesh(
      mergeGeometries(LAMPS.map(([x, y, colour]) => haloGeometry(x, y, GLASS[colour]))),
      this.halos,
    );
    patches.renderOrder = rays.renderOrder = halos.renderOrder = 1;
    this.root.add(wall, floor, trim(kit), lamps(kit), patches, rays, halos);
  }

  /** From now on the sun throws this window, or the workshop's own again with null. */
  throwLight(art: GlassArt | null, rainbow = false) {
    if (art) {
      const c = this.own.image.getContext('2d');
      if (c) paintArt(c, art, OWN_SIZE, OWN_SIZE, rainbow, true);
      this.own.needsUpdate = true;
    }
    this.beams.map = art ? this.own : this.pane;
  }

  update({ shining, cold, calm }: RoomLight, dt: number, t: number) {
    const goal = (shining ? SHINE : DAY) * (1 - cold * 0.45);
    this.light = calm ? goal : approach(this.light, goal, 2.4, dt);
    // Now and then a small cloud passes.
    const cloud = calm ? 1 : 0.92 + Math.sin(t * 0.6) * 0.08;
    this.beams.opacity = this.light * cloud;
    this.rays.opacity = this.light * cloud * 0.32;
    this.halos.opacity = 0.42 + (calm ? 0 : Math.sin(t * 1.7) * 0.03);
  }

  dispose() {
    for (const texture of [this.stones, this.planks, this.pane, this.own, this.glow])
      texture.dispose();
  }
}

const additive = (extra: ConstructorParameters<typeof MeshBasicMaterial>[0]) =>
  new MeshBasicMaterial({
    ...extra,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });

/** The wall, lighter where the window hangs and darker towards the ceiling and the corners. */
function shadedWall(): BufferGeometry {
  const geometry = new PlaneGeometry(40, 14, 40, 14);
  const at = geometry.getAttribute('position');
  const colours: number[] = [];
  const colour = new Color();
  const light = new Color('#fff0f4');
  const dark = new Color('#8f7fc4');
  for (let i = 0; i < at.count; i++) {
    const far = Math.hypot(at.getX(i) / 9, (at.getY(i) + 4.2) / 5.5);
    colour.copy(light).lerp(dark, Math.min(1, far));
    colours.push(colour.r, colour.g, colour.b);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geometry;
}

/** A leaning pane of light on a surface; `on` says where a point of that surface is. */
function leaning(
  { x, y, w, h, lean }: Beam,
  on: (x: number, y: number) => [number, number, number],
): BufferGeometry {
  const corners = [on(x, y), on(x + w, y), on(x + w + lean, y + h), on(x + lean, y + h)];
  return quad(corners, [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]);
}

/** The way the light comes: from high up on the left, fading before it gets there. */
function ray({ x, y, w, h, lean }: Beam): BufferGeometry {
  const from = 2.6;
  const geometry = quad(
    [
      [x, y, 0.05],
      [x + w, y, 0.05],
      [x + w + lean + from * 0.5, y + h + from, 1.8],
      [x + lean + from * 0.5, y + h + from, 1.8],
    ],
    [],
  );
  const warm = new Color('#ffe2a8');
  const colours = [0, 0, 1, 0, 1, 1].flatMap((n) => [warm.r * n, warm.g * n, warm.b * n]);
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geometry;
}

function haloGeometry(x: number, y: number, colour: string): BufferGeometry {
  const r = 0.95;
  const geometry = quad(
    [
      [x - r, y - r, 0.02],
      [x + r, y - r, 0.02],
      [x + r, y + r, 0.02],
      [x - r, y + r, 0.02],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  );
  const { r: red, g, b } = new Color(colour);
  geometry.setAttribute(
    'color',
    new Float32BufferAttribute(Array.from({ length: 6 }, () => [red, g, b]).flat(), 3),
  );
  return geometry;
}

/** Two triangles between four corners, with a texture's corners if there is one. */
function quad(
  corners: readonly (readonly number[])[],
  texture: readonly (readonly number[])[],
): BufferGeometry {
  const order = [0, 1, 2, 0, 2, 3];
  const geometry = new BufferGeometry();
  const spread = (points: readonly (readonly number[])[]) => order.flatMap((n) => points[n]);
  geometry.setAttribute('position', new Float32BufferAttribute(spread(corners), 3));
  if (texture.length) geometry.setAttribute('uv', new Float32BufferAttribute(spread(texture), 2));
  return geometry;
}

/** A skirting board, and a rail of coloured tiles along the whole wall just above it. */
function trim(kit: Kit): Mesh {
  return kit.bake('glass-trim', () => {
    const group = new Group();
    const add = (w: number, h: number, d: number, x: number, y: number, colour: string) => {
      const board = new Mesh(new BoxGeometry(w, h, d), kit.mat(colour));
      board.position.set(x, y, d / 2);
      group.add(board);
    };
    add(40, 0.26, 0.14, 0, 0.13, '#6b4630');
    add(40, 0.07, 0.17, 0, 0.29, '#c99a4e');
    for (let n = 0; n < 60; n++)
      add(0.3, 0.3, 0.05, -11.8 + n * 0.4, 0.55, GLASS[1 + ((n * 2) % 5)]);
    add(40, 0.05, 0.08, 0, 0.75, '#c99a4e');
    return group;
  });
}

function lamps(kit: Kit): Mesh {
  return kit.bake('glass-lamps', () => {
    const group = new Group();
    const cord = kit.mat('#2f2450');
    const brass = kit.mat('#e0b04c');
    for (const [x, y, colour] of LAMPS) {
      const z = 0.55;
      group.add(
        kit.rod(cord, new Vector3(x, y + 0.3, z), new Vector3(x, 14, z), 0.018, 0.018),
        kit.rod(brass, new Vector3(x, y + 0.2, z), new Vector3(x, y + 0.36, z), 0.12, 0.05),
        kit.blob(
          kit.mat(GLASS[colour], { emissive: GLASS[colour], emissiveIntensity: 0.9 }),
          0.24,
          0.27,
          0.24,
          x,
          y,
          z,
        ),
        kit.blob(kit.mat('#fff6d8', { emissive: '#ffe9b0' }), 0.09, 0.11, 0.05, x, y, z + 0.2),
      );
    }
    return group;
  });
}

function canvasTexture(
  width: number,
  height: number,
  paint: (c: CanvasRenderingContext2D) => void,
): CanvasTexture<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (c) paint(c);
  return coloured(canvas);
}

function coloured(canvas: HTMLCanvasElement): CanvasTexture<HTMLCanvasElement> {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Big plum stones, each a shade of its own. */
function stoneTexture(): CanvasTexture {
  const texture = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#54438a';
    c.fillRect(0, 0, 512, 512);
    const shades = ['#6b58a6', '#6550a0', '#7160ad', '#67549f', '#6f5aa8'];
    const row = 64;
    for (let r = 0; r < 8; r++) {
      const shift = r % 2 ? 64 : 0;
      for (let n = -1; n < 5; n++) {
        c.fillStyle = shades[(r * 3 + ((n + 5) % 5) * 2 + (r % 3)) % shades.length];
        c.beginPath();
        c.roundRect(n * 128 + shift + 2, r * row + 2, 124, row - 4, 7);
        c.fill();
        c.fillStyle = '#ffffff12';
        c.fillRect(n * 128 + shift + 8, r * row + 4, 112, 3);
      }
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(8, 2.8);
  return texture;
}

function plankTexture(): CanvasTexture {
  const texture = canvasTexture(256, 256, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ['#a8713f', '#9d6838', '#b07a47'][i % 3];
      c.fillRect(0, i * 32, 256, 32);
      c.fillStyle = '#73482a';
      c.fillRect(0, i * 32 + 30, 256, 2);
      c.fillRect(((i * 97) % 200) + 20, i * 32, 2, 30);
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(10, 5);
  return texture;
}

/**
 * The light of a tall pointed window: few pixels on purpose, so whoever draws it bigger gets
 * colours running softly into each other, as light does by the time it gets to a wall.
 */
export function paintPane(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 20;
  canvas.height = 48;
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  c.fillStyle = '#000';
  c.fillRect(0, 0, 20, 48);
  c.globalAlpha = 0.75;
  const order = [1, 3, 2, 5, 4, 2, 3, 1, 5];
  for (let r = 0; r < 9; r++)
    for (let n = 0; n < 3; n++) {
      // Only the middle column goes all the way up, so the window comes to a point.
      if (r === 0 && n !== 1) continue;
      c.fillStyle = GLASS[order[(r * 2 + n * 4) % order.length]];
      c.fillRect(2 + n * 5.6, 2 + r * 4.9, 4.4, 4);
    }
  return canvas;
}

function softTexture(): CanvasTexture {
  return canvasTexture(64, 64, (c) => {
    const fade = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    fade.addColorStop(0, '#ffffff');
    fade.addColorStop(0.35, '#777777');
    fade.addColorStop(1, '#000000');
    c.fillStyle = fade;
    c.fillRect(0, 0, 64, 64);
  });
}
