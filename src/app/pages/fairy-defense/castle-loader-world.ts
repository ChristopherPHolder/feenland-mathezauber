import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NormalBlending,
  OctahedronGeometry,
  PlaneGeometry,
  Points,
  PointsMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { storedHeroLook } from '../../core/players/hero';
import { buildHero, type HeroModel } from '../../shared/three/hero/hero';
import { Kit } from '../../shared/three/toy-kit';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { fairyPath, LAP, twinkle } from './castle-loader-path';
import { buildGate, COLOURS, GEM_COLOURS, glowTexture, Sparks } from './castle-models';

const GATE_SCALE = 0.78;
const ISLAND_RADIUS = 2.5;
/** Seconds of trail drawn before the first frame, so the scene opens mid-flight. */
const WARM_UP = 1.2;
/**
 * What every screen shape must show: the fairy at the far ends, top and front of her lap, the
 * flags, and the island's front rim. The clouds may be cropped.
 */
const KEY_POINTS = [
  new Vector3(-3, 2.4, 0),
  new Vector3(3, 2.4, 0),
  new Vector3(0, 3.2, 2.05),
  new Vector3(0, 3.2, -2.05),
  new Vector3(-2.5, -0.32, 0),
  new Vector3(2.5, -0.32, 0),
  new Vector3(0, -0.32, ISLAND_RADIUS),
];
/**
 * The screen band the key points fit in, in pixels: clear of the top and sides, and ending just
 * above the loader's "Loading…" pill, a little below the middle of the screen.
 */
const BAND = { top: 20, side: 14, belowMiddle: 56 };
const AIM_Y = 1.4;
const PITCH = 0.24;
/** Where the fairy rests on a calm screen: front right, clear of the gate. */
const CALM_PHASE = 0.18;
/** The hero's height on her lap: the player's avatar is drawn at this share of life size. */
const FAIRY_HEIGHT = 1.2;
const HERO_SCALE = 0.85;
/** How far she turns from the way she flies toward the camera, so her face shows. */
const TO_CAMERA = 0.55;
const FIREFLIES = 36;
/** The trail's sparkles: every gem colour, and a warm cream (picked twice as often). */
const TRAIL_COLOURS = [...GEM_COLOURS, '#fff7c2'].map((hex) => new Color(hex));
/** A small random offset for a sparkle leaving the wand. */
const spread = () => (Math.random() - 0.5) * 0.35;
/** Cloud puffs by the island's edge: x, y, z, size. */
const PUFFS: readonly [number, number, number, number][] = [
  [-3.05, -0.55, 0.9, 0.8],
  [-2.7, -0.43, 0.9, 1],
  [-2.32, -0.55, 0.9, 0.75],
  [2.57, 0.15, -0.6, 0.64],
  [2.85, 0.25, -0.6, 0.8],
  [3.15, 0.15, -0.6, 0.6],
];
/** Soft banks of mist drifting far below the island: x, y, z, size. */
const MISTS: readonly [number, number, number, number][] = [
  [-2.2, -3, 1.5, 4.5],
  [1.8, -3.4, 2.2, 5],
  [-0.4, -4.4, 3.2, 6],
];

/** A four-pointed twinkle, white so each sparkle tints it with its own gem colour. */
function starTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d')!;
  const core = c.createRadialGradient(32, 32, 0, 32, 32, 14);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = core;
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#ffffff';
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 ? 6 : 30;
    c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Two rounded wing lobes, lilac fading to clear, hinged on the texture's left edge. */
function wingTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const lobe = (cx: number, cy: number, rx: number, ry: number, tilt: number) => {
    const gradient = c.createRadialGradient(8, 64, 4, 8, 64, 130);
    gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
    gradient.addColorStop(0.55, 'rgba(214,190,255,0.8)');
    gradient.addColorStop(1, 'rgba(160,210,255,0.55)');
    c.fillStyle = gradient;
    c.strokeStyle = 'rgba(255,255,255,0.95)';
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, tilt, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  };
  lobe(62, 40, 56, 32, -0.45);
  lobe(48, 90, 38, 22, 0.5);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/**
 * The loading scene for the fairy castle: the castle gate on a floating grassy island, the
 * player's avatar looping around it and leaving a trail of gem-coloured sparkles, and a gem twinkling in
 * each tower window and above the arch. Calm motion holds a posed frame with the fairy in front
 * and her trail resting behind her.
 */
export class CastleLoaderWorld extends Stage implements StateWorld<null> {
  private readonly glow = glowTexture();
  private readonly island = new Group();
  private readonly fairy = new Group();
  /** The player's avatar (issue #541); the little modelled fairy stands in until it is here. */
  private readonly kit = new Kit();
  private readonly hero: HeroModel;
  private readonly model = new Group();
  private readonly wings: Mesh[] = [];
  private readonly halo: Sprite;
  private readonly gems: { mesh: Mesh; light: Sprite; offset: number }[] = [];
  private readonly clouds: InstancedMesh;
  private readonly mists: Sprite[] = [];
  private readonly fireflies: Points<BufferGeometry, PointsMaterial>;
  private readonly trail: Sparks;
  private readonly scratch = new Vector3();
  private readonly wand = new Vector3();
  private readonly matrix = new Matrix4();
  /** The world's own clock: it stands still while calm. */
  private clock = 0;
  private emitted = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 35 });
    this.hero = buildHero(this.kit, storedHeroLook(this.storage(host)));
    this.hero.root.scale.setScalar(HERO_SCALE);
    // She banks about her own forward axis, after facing her way.
    this.hero.root.rotation.order = 'YXZ';
    this.scene.add(this.hero.root);
    this.sun.position.set(5, 12, 9);
    this.sun.intensity = 2.1;
    this.fill.intensity = 1.5;

    this.buildIsland();
    this.halo = this.buildFairy();
    this.buildGems();
    this.clouds = this.buildClouds();
    this.fireflies = this.buildFireflies();
    this.trail = new Sparks(220, 0.3, starTexture(), NormalBlending);
    this.scene.add(this.island, this.fairy, this.trail.points);

    // Open mid-flight: run the last stretch of the lap so the trail is already there.
    this.clock = this.calm ? CALM_PHASE * LAP : 0;
    const step = 1 / 60;
    for (let t = -WARM_UP; t < 0; t += step) this.fly(this.clock + t, step);
    this.pose(this.clock, 0);
  }

  setState(_: null) {}

  override dispose() {
    this.hero.dispose();
    super.dispose();
    this.kit.dispose();
  }

  private storage(host: HTMLElement): Storage | undefined {
    try {
      return host.ownerDocument.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }

  protected update(dt: number) {
    const calm = this.calm;
    if (!calm) {
      this.clock += dt;
      this.fly(this.clock, dt);
    }
    this.pose(this.clock, calm ? this.elapsed : 0);
  }

  /**
   * Fits the castle, the fairy's whole lap and the island's grass into the band above the
   * loader's "Loading…" pill, which sits just below the middle of the screen. The island's
   * earthy underside hangs down behind the pill.
   */
  protected override layout(aspect: number) {
    const { camera, width, height } = this;
    camera.aspect = aspect;
    camera.clearViewOffset();
    const top = BAND.top;
    const bottom = height / 2 + BAND.belowMiddle;
    const roomWidth = 2 - (4 * BAND.side) / width;
    const roomHeight = (2 * (bottom - top)) / height;
    // The closest camera that still fits every key point.
    let near = 3;
    let far = 80;
    for (let step = 0; step < 24; step++) {
      const distance = (near + far) / 2;
      this.place(distance);
      const box = this.screenBox();
      if (box.right - box.left <= roomWidth && box.top - box.bottom <= roomHeight) far = distance;
      else near = distance;
    }
    this.place(far);
    // Slide the picture so the points' box is centred across and its foot rests on the band's
    // bottom: on a narrow screen the island still sits just above the pill.
    const box = this.screenBox();
    const x = ((box.left + box.right) / 2 + 1) * (width / 2) - width / 2;
    const y = (1 - box.bottom) * (height / 2) - bottom;
    camera.setViewOffset(width, height, x, y, width, height);
  }

  private place(distance: number) {
    const camera = this.camera;
    camera.position.set(0, AIM_Y + Math.sin(PITCH) * distance, Math.cos(PITCH) * distance);
    camera.lookAt(0, AIM_Y, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** The key points' bounds on screen, in normalised device units. */
  private screenBox() {
    let left = Infinity;
    let right = -Infinity;
    let bottom = Infinity;
    let top = -Infinity;
    for (const point of KEY_POINTS) {
      const p = this.scratch.copy(point).project(this.camera);
      left = Math.min(left, p.x);
      right = Math.max(right, p.x);
      bottom = Math.min(bottom, p.y);
      top = Math.max(top, p.y);
    }
    return { left, right, bottom, top };
  }

  /** Moves the fairy along her lap and sprinkles the trail behind her, from her wand. */
  private fly(t: number, dt: number) {
    const { x, y, z } = this.wandAt(t);
    this.emitted += dt * 85;
    while (this.emitted >= 1) {
      this.emitted -= 1;
      const gem = Math.floor(Math.random() * (GEM_COLOURS.length + 2));
      this.trail.emit(
        x + spread() * 0.4,
        y + spread() * 0.4,
        z + spread() * 0.4,
        spread(),
        spread() + 0.1,
        spread(),
        TRAIL_COLOURS[Math.min(gem, GEM_COLOURS.length)]!,
        0.9 + Math.random() * 0.6,
        0.45,
        0.95,
      );
    }
    this.trail.update(dt);
  }

  /** Where her wand's star is at clock `t`: the avatar's once she is here, else the stand-in's. */
  private wandAt(t: number): Vector3 {
    const { x, y, z } = fairyPath(t / LAP);
    if (!this.hero.loaded) return this.wand.set(x + 0.2, y + 0.15, z);
    this.placeHero(t);
    return this.hero.tip(this.wand);
  }

  /** Puts the avatar at her place on the lap, turned between the way she flies and the camera. */
  private placeHero(t: number) {
    const calm = this.calm;
    const phase = t / LAP;
    const { x, y, z } = fairyPath(phase);
    const root = this.hero.root;
    root.position.set(x, y - FAIRY_HEIGHT * 0.5, z);
    // The way she flies: along the oval, anticlockwise seen from above.
    const ahead = fairyPath(phase + 0.01);
    const flying = Math.atan2(ahead.x - x, ahead.z - z);
    const camera = this.camera.position;
    const looking = Math.atan2(camera.x - x, camera.z - z);
    const turn = Math.atan2(Math.sin(looking - flying), Math.cos(looking - flying));
    // Leaning a little into her flight.
    root.rotation.set(calm ? 0 : 0.15, flying + turn * TO_CAMERA, 0);
  }

  /**
   * Places everything for the clock `t`. On a calm screen `breath` (seconds) only swells the
   * fairy's glow, very slowly; otherwise she flaps and the gems twinkle.
   */
  private pose(t: number, breath: number) {
    const calm = this.calm;
    const phase = t / LAP;
    const { x, y, z, lean } = fairyPath(phase);
    const here = this.hero.loaded;
    this.model.visible = !here;
    this.placeHero(t);
    this.hero.animate(t, calm, 0.6);
    this.fairy.position.set(x, y, z);
    this.fairy.rotation.set(0, 0, calm ? 0.12 : lean);
    const flap = calm ? 0.55 : 0.55 + Math.sin(t * Math.PI * 2 * 5) * 0.55;
    this.wings.forEach((wing, i) => (wing.rotation.y = (i % 2 ? -1 : 1) * flap));
    const swell = calm
      ? 1 + Math.sin(breath * 0.6) * 0.05
      : 1 + Math.sin(t * Math.PI * 2 * 2.5) * 0.08;
    // Behind the avatar the glow is a soft aura; round the little model it is her light.
    this.halo.scale.setScalar((here ? 1 : 1.25) * swell);
    this.halo.material.opacity = here ? 0.4 : 0.85;

    for (const gem of this.gems) {
      const shine = calm ? 0.35 : twinkle(phase * 2, gem.offset);
      gem.light.scale.setScalar(0.42 + shine * 0.5);
      gem.light.material.opacity = 0.45 + shine * 0.55;
      gem.mesh.rotation.y = calm ? 0.4 : phase * Math.PI * 2;
    }
    PUFFS.forEach(([px, py, pz, size], i) => {
      const bob = calm ? 0 : Math.sin(phase * Math.PI * 2 + (i < 3 ? 0 : 2)) * 0.08;
      this.matrix.makeScale(size * 0.4, size * 0.32, size * 0.32).setPosition(px, py + bob, pz);
      this.clouds.setMatrixAt(i, this.matrix);
    });
    this.clouds.instanceMatrix.needsUpdate = true;
    this.mists.forEach((mist, i) => {
      mist.position.x = MISTS[i]![0] + (calm ? 0 : Math.sin(phase * Math.PI * 2 + i * 2.1) * 0.3);
    });
    this.island.position.y = calm ? 0 : Math.sin(phase * Math.PI * 2) * 0.05;
    this.drift(t, calm);
  }

  /** The fireflies drift round the island and glow up and down; on a calm screen they rest. */
  private drift(t: number, calm: boolean) {
    const geometry = this.fireflies.geometry;
    const position = geometry.getAttribute('position') as BufferAttribute;
    const color = geometry.getAttribute('color') as BufferAttribute;
    const home = geometry.userData['home'] as Float32Array;
    const clock = calm ? 0 : t;
    for (let i = 0; i < FIREFLIES; i++) {
      const seed = i * 1.37;
      position.setXYZ(
        i,
        home[i * 3]! + Math.sin(clock * 0.45 + seed) * 0.4,
        home[i * 3 + 1]! + Math.sin(clock * 0.7 + seed * 1.9) * 0.3,
        home[i * 3 + 2]! + Math.cos(clock * 0.35 + seed) * 0.3,
      );
      const pulse = 0.5 + 0.5 * Math.sin(clock * 2 + seed * 2.3);
      color.setW(i, 0.25 + pulse * pulse * 0.75);
    }
    position.needsUpdate = true;
    color.needsUpdate = true;
  }

  /** A grassy disc with an earthy underside, the gate on top and a bush either side. */
  private buildIsland() {
    const grass = new Mesh(
      new CylinderGeometry(ISLAND_RADIUS, ISLAND_RADIUS * 0.94, 0.32, 18),
      new MeshLambertMaterial({ color: COLOURS.grass }),
    );
    grass.position.y = -0.16;
    const earth = new Mesh(
      new ConeGeometry(ISLAND_RADIUS * 0.94, 1.25, 9),
      new MeshLambertMaterial({ color: '#c79a63', flatShading: true }),
    );
    earth.rotation.x = Math.PI;
    earth.position.y = -0.32 - 0.62;
    const gate = buildGate();
    gate.scale.setScalar(GATE_SCALE);
    gate.position.z = -0.2;
    this.island.add(grass, earth, gate);

    const leaf = new IcosahedronGeometry(0.42, 0);
    const blossom = new IcosahedronGeometry(0.07, 0);
    const flower = new MeshLambertMaterial({ color: COLOURS.flower[0] });
    for (const [side, tone] of [
      [-1, 0],
      [1, 2],
    ]) {
      const bush = new Mesh(
        leaf,
        new MeshLambertMaterial({ color: COLOURS.leaf[tone], flatShading: true }),
      );
      bush.scale.set(1.2, 0.8, 1);
      bush.position.set(side * 1.85, 0.22, 0.75);
      const bloom = new Mesh(blossom, flower);
      bloom.position.set(side * 1.75, 0.5, 1.05);
      this.island.add(bush, bloom);
    }
  }

  /**
   * The tiny modelled fairy (a mint leaf dress, golden hair, a star wand) who stands in for the
   * player's avatar until the avatar kit has loaded, with flapping wings and a warm glow.
   */
  private buildFairy(): Sprite {
    const dress = new Mesh(
      new ConeGeometry(0.15, 0.36, 8),
      new MeshLambertMaterial({ color: '#9fe3c6' }),
    );
    const head = new Mesh(
      new SphereGeometry(0.09, 10, 8),
      new MeshLambertMaterial({ color: '#ffd9c2' }),
    );
    head.position.y = 0.25;
    const hair = new Mesh(
      new SphereGeometry(0.1, 10, 8, 0, Math.PI * 2, 0, 1.4),
      new MeshLambertMaterial({ color: COLOURS.gold }),
    );
    hair.position.y = 0.265;
    const wingGeometry = new PlaneGeometry(0.42, 0.42);
    wingGeometry.translate(0.21, 0, 0);
    const wingMaterial = new MeshBasicMaterial({
      map: wingTexture(),
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    for (const side of [1, -1]) {
      const wing = new Mesh(wingGeometry, wingMaterial);
      wing.scale.x = side;
      wing.position.set(0, 0.12, -0.05);
      this.wings.push(wing);
    }
    const halo = new Sprite(
      new SpriteMaterial({
        map: this.glow,
        color: '#fff2b0',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    halo.position.y = 0.1;
    halo.renderOrder = -1;
    const wand = new Mesh(
      new CylinderGeometry(0.008, 0.008, 0.3, 5),
      new MeshLambertMaterial({ color: '#c99a4b' }),
    );
    wand.position.set(0.16, 0.14, 0.04);
    wand.rotation.z = -0.9;
    const star = new Mesh(
      new OctahedronGeometry(0.045, 0),
      new MeshBasicMaterial({ color: COLOURS.gold }),
    );
    star.position.set(0.28, 0.23, 0.04);
    this.model.add(dress, head, hair, wand, star, ...this.wings);
    this.model.scale.setScalar(1.3);
    this.fairy.add(halo);
    this.fairy.add(this.model);
    return halo;
  }

  /** A gem in each tower window and one above the arch, each with its own glow. */
  private buildGems() {
    const shape = new OctahedronGeometry(0.11, 0);
    const spots: [number, number, number][] = [
      [-1.35, 1.95, 0.62],
      [0, 2.0, 0.36],
      [1.35, 1.95, 0.62],
    ];
    spots.forEach(([x, y, z], i) => {
      const tone = GEM_COLOURS[[0, 2, 1][i]];
      const mesh = new Mesh(shape, new MeshBasicMaterial({ color: tone }));
      mesh.scale.y = 1.4;
      const light = new Sprite(
        new SpriteMaterial({ map: this.glow, color: tone, transparent: true, depthWrite: false }),
      );
      const spot = (object: Mesh | Sprite) => {
        object.position.set(x * GATE_SCALE, y * GATE_SCALE, z * GATE_SCALE - 0.2);
        this.island.add(object);
      };
      spot(light);
      spot(mesh);
      this.gems.push({ mesh, light, offset: i / 3 });
    });
  }

  /**
   * Soft clouds as one instanced mesh: two by the island's edge and a bank drifting far below
   * it, so the night under the island is not empty.
   */
  private buildClouds(): InstancedMesh {
    const clouds = new InstancedMesh(
      new IcosahedronGeometry(1, 1),
      new MeshLambertMaterial({ color: '#ffffff', emissive: '#bcd8e8', emissiveIntensity: 0.35 }),
      PUFFS.length,
    );
    this.scene.add(clouds);
    const mist = new SpriteMaterial({
      map: this.glow,
      color: '#cfe8e0',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    for (const [x, y, z, size] of MISTS) {
      const sprite = new Sprite(mist);
      sprite.position.set(x, y, z);
      sprite.scale.set(size, size * 0.45, 1);
      this.mists.push(sprite);
      this.scene.add(sprite);
    }
    return clouds;
  }

  /** Fireflies scattered round the island, above it and below, in the night air. */
  private buildFireflies(): Points<BufferGeometry, PointsMaterial> {
    const home = new Float32Array(FIREFLIES * 3);
    const color = new Float32Array(FIREFLIES * 4);
    for (let i = 0; i < FIREFLIES; i++) {
      home[i * 3] = (((i * 0.618) % 1) * 2 - 1) * 4.2;
      home[i * 3 + 1] = -3.6 + ((i * 0.377) % 1) * 7.6;
      home[i * 3 + 2] = -2 + ((i * 0.713) % 1) * 5;
      color.set(i % 4 ? [1, 0.92, 0.6, 1] : [1, 0.75, 0.88, 1], i * 4);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      'position',
      new BufferAttribute(Float32Array.from(home), 3).setUsage(DynamicDrawUsage),
    );
    geometry.setAttribute('color', new BufferAttribute(color, 4).setUsage(DynamicDrawUsage));
    geometry.userData['home'] = home;
    const points = new Points(
      geometry,
      new PointsMaterial({
        size: 0.3,
        map: this.glow,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    points.frustumCulled = false;
    this.scene.add(points);
    return points;
  }
}
