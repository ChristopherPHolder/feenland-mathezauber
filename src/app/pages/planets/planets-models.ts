import {
  AdditiveBlending,
  BufferGeometry,
  type CanvasTexture,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
} from 'three';
import { seeded } from '../../core/random';
import type { Kit } from '../../shared/three/toy-kit';
import { COLD, HOT, INK, PATH, RING_FROM, RING_TO, SUN_LOOK, TILT } from './planets-looks';
import { paintGlow, paintRings, paintSkin } from './planets-paint';
import type { Body } from './planets-sky';

/** Two eyes and a mouth on the front of a ball of radius 1. They look at us while the ball turns. */
export function makeFace(kit: Kit, mood: 'happy' | 'sad'): Mesh {
  return kit.bake(`face-${mood}`, () => {
    const face = new Group();
    const [white, ink] = [kit.mat('#ffffff'), kit.mat(INK)];
    for (const side of [-1, 1]) {
      face.add(kit.blob(white, 0.2, 0.22, 0.1, side * 0.3, 0.1, 0.92));
      face.add(kit.blob(ink, 0.11, 0.125, 0.07, side * 0.3 + 0.02, 0.1, 1));
      face.add(kit.blob(white, 0.035, 0.035, 0.03, side * 0.3 + 0.06, 0.15, 1.055));
    }
    const mouth = new Mesh(new TorusGeometry(0.17, 0.038, 6, 14, Math.PI * 0.8), ink);
    mouth.position.set(0, mood === 'happy' ? -0.13 : -0.33, 0.975);
    mouth.rotation.set(0.25, 0, mood === 'happy' ? Math.PI * 1.1 : Math.PI * 0.1);
    face.add(mouth);
    return face;
  });
}

/** Everything the planets of a world share. */
export class PlanetParts {
  readonly ball = new SphereGeometry(1, 40, 26);
  readonly glow = paintGlow();
  private readonly ring = new RingGeometry(RING_FROM, RING_TO, 72, 1);
  private readonly thin = new RingGeometry(1.5, 1.56, 60, 1);
  private readonly band = paintRings();
  readonly ringMaterial = new MeshBasicMaterial({
    map: this.band,
    transparent: true,
    side: DoubleSide,
    toneMapped: false,
  });
  readonly thinMaterial = new MeshBasicMaterial({
    color: '#d2f6f5',
    transparent: true,
    opacity: 0.55,
    side: DoubleSide,
  });

  constructor() {
    // The picture of the rings runs from the inside outwards.
    const { ring } = this;
    const position = ring.getAttribute('position');
    const uv = ring.getAttribute('uv');
    for (let n = 0; n < position.count; n++) {
      const away = Math.hypot(position.getX(n), position.getY(n));
      uv.setXY(n, (away - RING_FROM) / (RING_TO - RING_FROM), 0.5);
    }
  }
  rings(body: Body): Mesh | null {
    if (body === 'saturn') return new Mesh(this.ring, this.ringMaterial);
    if (body === 'uranus') return new Mesh(this.thin, this.thinMaterial);
    return null;
  }
  dispose() {
    for (const one of [this.ball, this.glow, this.ring, this.thin, this.band]) one.dispose();
    this.ringMaterial.dispose();
    this.thinMaterial.dispose();
  }
}

/** A planet with its skin and its face; or the Sun, which shines by itself. */
export class BodyModel {
  readonly root = new Group();
  private readonly axis = new Group();
  private readonly ball: Mesh;
  private readonly happy: Mesh;
  private readonly sad: Mesh;
  private readonly skin: CanvasTexture;
  private readonly material: MeshStandardMaterial | MeshBasicMaterial;
  private readonly tint = new Color();

  constructor(
    kit: Kit,
    parts: PlanetParts,
    readonly body: Body,
  ) {
    this.skin = paintSkin(body);
    this.material =
      body === 'sun'
        ? new MeshBasicMaterial({ map: this.skin, toneMapped: false })
        : new MeshStandardMaterial({ map: this.skin, roughness: 0.85 });
    this.ball = new Mesh(parts.ball, this.material);
    // The rings hide the lower half of a face that looks straight ahead.
    this.happy = makeFace(kit, 'happy');
    this.sad = makeFace(kit, 'sad');
    if (body === 'saturn') for (const face of [this.happy, this.sad]) face.rotation.x = -0.32;
    this.axis.add(this.ball);
    if (body !== 'sun') this.axis.rotation.z = TILT[body];
    const rings = parts.rings(body);
    if (rings) {
      // Seen from a little above.
      rings.rotation.x = body === 'saturn' ? -Math.PI / 2 + 0.32 : -Math.PI / 2 + 0.2;
      this.axis.add(rings);
    }
    if (body === 'sun') {
      const shine = makeShine(parts.glow, 3.1);
      shine.position.z = -0.4;
      this.root.add(shine);
    }
    this.root.add(this.axis, this.happy, this.sad);
    this.root.visible = false;
  }
  /** Turns the skin under the face, and shows how the place feels. */
  pose(turn: number, feels: 'fine' | 'hot' | 'cold' | 'ouch', much = 0) {
    this.ball.rotation.y = turn;
    this.happy.visible = feels === 'fine';
    this.sad.visible = !this.happy.visible;
    if (this.material instanceof MeshBasicMaterial) return;
    const color = feels === 'hot' ? HOT : feels === 'cold' ? COLD : '#000000';
    this.material.emissive.copy(this.tint.set(color)).multiplyScalar(much);
  }
  dispose() {
    this.skin.dispose();
    this.material.dispose();
  }
}

export function makeShine(glow: CanvasTexture, size: number, color: string = SUN_LOOK.edge) {
  const shine = new Sprite(
    new SpriteMaterial({
      map: glow,
      color,
      blending: AdditiveBlending,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
  );
  shine.scale.setScalar(size);
  return shine;
}

/** A thin path round the Sun whose line keeps its width at every radius. */
export class PathLine extends Mesh<BufferGeometry, MeshBasicMaterial> {
  private static readonly STEPS = 180;
  private radius = -1;

  constructor(opacity = 0.6) {
    const { STEPS } = PathLine;
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      'position',
      new Float32BufferAttribute(new Float32Array((STEPS + 1) * 6), 3).setUsage(DynamicDrawUsage),
    );
    const index: number[] = [];
    for (let n = 0; n < STEPS; n++) {
      const a = n * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geometry.setIndex(index);
    super(
      geometry,
      new MeshBasicMaterial({
        color: PATH,
        transparent: true,
        opacity,
        side: DoubleSide,
        depthWrite: false,
      }),
    );
    this.frustumCulled = false;
  }
  draw(radius: number, wide: number) {
    if (Math.abs(radius - this.radius) < 0.001) return;
    this.radius = radius;
    const position = this.geometry.getAttribute('position');
    const { STEPS } = PathLine;
    for (let n = 0; n <= STEPS; n++) {
      const a = (n / STEPS) * Math.PI * 2;
      const [x, y] = [Math.cos(a), Math.sin(a)];
      position.setXYZ(n * 2, x * (radius - wide / 2), y * (radius - wide / 2), 0);
      position.setXYZ(n * 2 + 1, x * (radius + wide / 2), y * (radius + wide / 2), 0);
    }
    position.needsUpdate = true;
  }
}

/** A dashed ring of radius 1: an empty place on a path. */
export function dashedRing(dashes = 14, wide = 0.14): BufferGeometry {
  const position: number[] = [];
  const index: number[] = [];
  const [from, to] = [1.04 - wide, 1.04];
  for (let n = 0; n < dashes; n++) {
    const start = (n / dashes) * Math.PI * 2;
    const long = (Math.PI * 2 * 0.58) / dashes;
    for (let k = 0; k <= 4; k++) {
      const a = start + (long * k) / 4;
      const at = position.length / 3;
      position.push(Math.cos(a) * from, Math.sin(a) * from, 0);
      position.push(Math.cos(a) * to, Math.sin(a) * to, 0);
      if (k) index.push(at - 2, at - 1, at, at - 1, at + 1, at);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Far stars, spread over a picture that is one unit wide and high. */
export function makeStars(glow: CanvasTexture, count: number, size: number, seed: number) {
  const random = seeded(seed);
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const tone = new Color();
  for (let n = 0; n < count; n++) {
    position.set([random() - 0.5, random() - 0.5, 0], n * 3);
    tone
      .set(['#ffffff', '#ffe9b8', '#bcd4ff', '#ffffff'][n % 4]!)
      .multiplyScalar(0.55 + random() * 0.45);
    color.set([tone.r, tone.g, tone.b], n * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(color, 3));
  const stars = new Points(
    geometry,
    new PointsMaterial({
      map: glow,
      size,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  stars.frustumCulled = false;
  return stars;
}

/** The belt of rocks between Mars and Jupiter. */
export function makeBelt(kit: Kit, count: number) {
  const rock = kit.shape('rock', () => {
    const geometry = new IcosahedronGeometry(1, 0);
    geometry.scale(1, 0.75, 0.85);
    return geometry;
  });
  const belt = new InstancedMesh(rock, kit.mat('#a3968c', { flatShading: true }), count);
  belt.frustumCulled = false;
  return belt;
}

/** A rocket one unit high, its nose pointing upwards and its middle at the origin. */
export function makeRocket(kit: Kit) {
  const root = new Group();
  const body = kit.bake('rocket', () => {
    const parts = new Group();
    const hull = new LatheGeometry(
      [
        [0, 0.5],
        [0.06, 0.45],
        [0.13, 0.32],
        [0.17, 0.14],
        [0.175, -0.05],
        [0.14, -0.27],
        [0.1, -0.33],
        [0, -0.33],
      ].map(([x, y]) => new Vector2(x, y)),
      22,
    );
    const nose = new LatheGeometry(
      [
        [0, 0.512],
        [0.066, 0.455],
        [0.137, 0.32],
        [0.158, 0.23],
        [0, 0.23],
      ].map(([x, y]) => new Vector2(x, y)),
      22,
    );
    parts.add(new Mesh(hull, kit.mat('#f7f4ff')), new Mesh(nose, kit.mat('#ec3f6c')));
    parts.add(kit.blob(kit.mat('#46407a'), 0.085, 0.085, 0.05, 0, 0.09, 0.155));
    parts.add(kit.blob(kit.mat('#7cc7ff'), 0.062, 0.062, 0.05, 0, 0.09, 0.172));
    parts.add(kit.can(kit.mat('#46407a'), 0.1, 0.07, 0, -0.35, 0));
    for (let n = 0; n < 3; n++) {
      const a = Math.PI / 2 + (n / 3) * Math.PI * 2;
      const fin = kit.blob(kit.mat('#ec3f6c'), 0.13, 0.13, 0.03);
      fin.position.set(Math.cos(a) * 0.17, -0.27, -Math.sin(a) * 0.17);
      fin.rotation.y = a;
      parts.add(fin);
    }
    return parts;
  });
  const fire = new Group();
  const flame = (color: string, size: number) => {
    const mesh = new Mesh(kit.cone, new MeshBasicMaterial({ color, toneMapped: false }));
    mesh.scale.set(0.09 * size, 0.36 * size, 0.09 * size);
    mesh.rotation.x = Math.PI;
    mesh.position.y = -0.18 * size;
    return mesh;
  };
  fire.add(flame('#ff8f1f', 1), flame('#fff2a8', 0.6));
  fire.position.y = -0.38;
  root.add(body, fire);
  return { root, fire };
}

/** A pump with a drop on it. Its middle is the origin, and it is 1 high. */
export function makePump(kit: Kit): Mesh {
  return kit.bake('pump', () => {
    const parts = new Group();
    const [green, ink, white, gold] = ['#2f9e6b', '#46407a', '#ffffff', '#ff9a1f'].map((color) =>
      kit.mat(color),
    ) as [MeshStandardMaterial, MeshStandardMaterial, MeshStandardMaterial, MeshStandardMaterial];
    parts.add(
      kit.can(green, 0.3, 0.78, -0.06, 0.05, 0),
      kit.blob(green, 0.3, 0.1, 0.3, -0.06, 0.44, 0),
    );
    parts.add(kit.can(ink, 0.36, 0.1, -0.06, -0.39, 0));
    parts.add(kit.blob(white, 0.23, 0.23, 0.05, -0.06, 0.08, 0.3));
    parts.add(kit.blob(gold, 0.115, 0.115, 0.05, -0.06, 0.03, 0.35));
    const tip = new Mesh(kit.cone, gold);
    tip.scale.set(0.1, 0.2, 0.05);
    tip.position.set(-0.06, 0.15, 0.35);
    parts.add(tip);
    const hose = new Mesh(new TorusGeometry(0.17, 0.035, 6, 16, Math.PI * 1.1), ink);
    hose.position.set(0.3, -0.02, 0);
    hose.rotation.z = -Math.PI * 0.55;
    parts.add(hose, kit.blob(ink, 0.06, 0.12, 0.06, 0.34, 0.2, 0));
    return parts;
  });
}
/** The cloud round somebody who does not say who it is. */
export function makeVeil(kit: Kit): Mesh {
  return kit.bake('veil', () => {
    const parts = new Group();
    const [mist, light] = [kit.mat('#b9b1ea'), kit.mat('#dcd7f6')];
    for (const [x, y, r] of [
      [-0.78, -0.22, 0.46],
      [-0.42, 0.34, 0.54],
      [0.24, 0.52, 0.6],
      [0.8, 0.04, 0.5],
      [0.5, -0.46, 0.44],
      [-0.12, -0.5, 0.5],
    ] as const)
      parts.add(kit.blob(mist, r, r, r, x, y, 0));
    parts.add(kit.blob(light, 0.76, 0.66, 0.62, 0, 0, 0.3));
    return parts;
  });
}

/** Zip the comet: a cheeky ball of ice that flies towards +x, with its tail behind it. */
export function makeZip(kit: Kit, glow: CanvasTexture) {
  const root = new Group();
  const head = kit.bake('zip', () => {
    const parts = new Group();
    const ice = kit.mat('#e3f8ff');
    parts.add(kit.blob(ice, 0.5, 0.47, 0.46));
    for (let n = 0; n < 7; n++) {
      const a = (n / 7) * Math.PI * 2;
      const lump = kit.blob(kit.mat(n % 2 ? '#c4ecfb' : '#f6fdff'), 0.17, 0.15, 0.16);
      lump.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.36, 0.04 - (n % 3) * 0.1);
      parts.add(lump);
    }
    const ink = kit.mat(INK);
    for (const side of [-1, 1]) {
      parts.add(kit.blob(ink, 0.07, 0.09, 0.05, side * 0.16 + 0.08, 0.08, 0.45));
      parts.add(kit.blob(kit.mat('#ffffff'), 0.024, 0.024, 0.02, side * 0.16 + 0.1, 0.12, 0.495));
      parts.add(kit.blob(kit.mat('#ffb0c8'), 0.07, 0.045, 0.03, side * 0.27 + 0.08, -0.04, 0.42));
    }
    const smile = new Mesh(new TorusGeometry(0.1, 0.028, 6, 14, Math.PI), kit.mat('#d92f5c'));
    smile.position.set(0.08, -0.06, 0.45);
    smile.rotation.z = Math.PI;
    parts.add(smile);
    // A quiff of ice, because it is such a cheeky one.
    for (let n = 0; n < 3; n++) {
      const spike = new Mesh(kit.cone, ice);
      spike.scale.set(0.09, 0.3, 0.09);
      spike.position.set(-0.08 - n * 0.13, 0.5 - n * 0.05, 0);
      spike.rotation.z = 0.5 + n * 0.3;
      parts.add(spike);
    }
    return parts;
  });
  const tail = new Group();
  for (const [size, long, color, opacity] of [
    [1.05, 3.4, '#4fb4ff', 0.5],
    [0.7, 2.4, '#d6f6ff', 0.65],
  ] as const) {
    // Not a sprite: it has to turn with the way it flies.
    const veil = new Mesh(
      kit.plane,
      new MeshBasicMaterial({
        map: glow,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
      }),
    );
    veil.scale.set(long, size, 1);
    veil.position.set(-long * 0.36, 0, -0.3);
    tail.add(veil);
  }
  root.add(tail, head);
  return root;
}
