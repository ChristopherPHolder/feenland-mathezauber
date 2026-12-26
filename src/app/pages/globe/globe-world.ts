import {
  type CanvasTexture,
  Color,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
} from 'three';
import { solids } from '../../shared/bits/bits-solid';
import { aimFarCamera } from '../../shared/three/far-camera';
import { easeOutBack, EventCounter } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { FIGURES } from './globe-figures';
import type { Lines } from './globe-borders';
import { balloonAt, type GlobeFrame, pinTall } from './globe-frame';
import { NIGHT } from './globe-looks';
import { makeBalloon } from './globe-models';
import {
  EUROPE,
  paintEarth,
  paintGlow,
  paintLamps,
  paintSky,
  type Piece,
  WORLD,
} from './globe-paint';
import type { Subject } from './globe-places';
import {
  DISTANCE,
  type GlobeLayout,
  globeLayout,
  SCALE,
  show,
  type Shown,
  type Zoom,
} from './globe-view';

export interface GlobeState {
  readonly frame: GlobeFrame;
  readonly timed: boolean;
}

const RAD = Math.PI / 180;
const NEVER = -100;
/** From the bottom of the basket to the top of the balloon, in the units of its shapes. */
const BALLOON_TALL = 5.4;
const BASKET_LOW = 0.75;
const FIGURE_TALL = 2.2;

/** The part of a ball that a piece of the map covers, so that the map fits it exactly. */
function skin({ west, east, south, north }: Piece, columns: number, rows: number) {
  return new SphereGeometry(
    1,
    columns,
    rows,
    (west + 180) * RAD,
    (east - west) * RAD,
    (90 - north) * RAD,
    (north - south) * RAD,
  );
}

/** The night creeps in from the right, and the cities put their lights on. */
function nightSkin(lamps: CanvasTexture) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { lamps: { value: lamps }, dark: { value: 0 }, night: { value: new Color(NIGHT) } },
    vertexShader: `
      varying vec3 facing;
      varying vec2 at;
      void main() {
        facing = normalize(normalMatrix * normal);
        at = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D lamps;
      uniform float dark;
      uniform vec3 night;
      varying vec3 facing;
      varying vec2 at;
      void main() {
        float edge = mix(1.35, -1.35, dark);
        float deep = smoothstep(edge - 0.22, edge + 0.22, facing.x * 0.95 + facing.y * 0.25);
        vec4 lamp = texture2D(lamps, at);
        gl_FragColor = vec4(mix(night, lamp.rgb, lamp.a), deep * mix(0.62, 1.0, lamp.a));
        #include <colorspace_fragment>
      }`,
  });
}

/**
 * Around the World: a globe that hangs in a bright sky, with the animals and the famous places
 * standing on it and a balloon that flies to wherever a finger points. The component turns the
 * globe; the world only draws it. With calm motion nothing moves but what the child does.
 */
export class GlobeWorld extends Stage implements StateWorld<GlobeState> {
  private readonly kit = new Kit();
  private readonly fx = new ParticleSystem({ capacity: 220 });
  private readonly backdrop = paintSky();
  private readonly glow = paintGlow();
  private readonly lamps = paintLamps();
  /** Leans north towards us; inside it the globe turns. */
  private readonly lean = new Group();
  private readonly turn = new Group();
  private readonly earthMaterial = new MeshStandardMaterial({ roughness: 0.82 });
  private readonly closeMaterial = new MeshStandardMaterial({ roughness: 0.82 });
  private readonly nightMaterial = nightSkin(this.lamps);
  private readonly earth = new Mesh(skin(WORLD, 96, 64), this.earthMaterial);
  private close: Mesh | null = null;
  private readonly night = new Mesh(this.earth.geometry, this.nightMaterial);
  private readonly rim = new Sprite(
    new SpriteMaterial({ map: this.glow, color: '#f4fdff', transparent: true, depthWrite: false }),
  );
  private readonly shade = new Mesh(
    this.kit.disc,
    new MeshBasicMaterial({ color: '#0b2a4a', transparent: true, opacity: 0.3, depthTest: false }),
  );
  private readonly figures = new Map<Subject, Mesh>();
  private readonly model = makeBalloon(this.kit);
  private readonly balloon = this.model.root;
  private readonly snap = this.model.lens;
  /** Those who have been in the basket so far. */
  private readonly riders = new Map<Subject, Mesh>();
  private readonly clouds: readonly Group[];
  private state?: GlobeState;
  private sized = false;
  private at!: GlobeLayout;
  private painted: { readonly lines: Lines; readonly zoom: Zoom } | null = null;
  private readonly photos = new EventCounter();
  private readonly seenAt = new Map<Subject, number>();
  private clickAt = NEVER;
  private game = Number.NaN;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#8fd4f5', toneMapping: 'neutral' });
    const { scene, sun, fill } = this;
    scene.background = this.backdrop;
    sun.intensity = 2.1;
    sun.color.set('#fff4dc');
    sun.position.set(-9, 9, 16);
    fill.intensity = 0.9;
    scene.add(new HemisphereLight('#ffffff', '#bfe6ff', 1.35));
    this.night.scale.setScalar(1.004);
    this.night.renderOrder = 2;
    this.turn.add(this.earth, this.night);
    this.lean.add(this.turn);
    this.shade.renderOrder = 3;
    this.clouds = [0, 1, 2, 3, 4].map((n) => this.makeCloud(n));
    scene.add(this.rim, this.lean, this.shade, this.balloon, ...this.clouds, this.fx);
  }

  private makeCloud(n: number): Group {
    const cloud = new Group();
    const white = this.kit.mat('#ffffff', { roughness: 1 });
    const parts = [
      [0, 0, 1, 0.42],
      [-0.55, 0.16, 0.6, 0.42],
      [0.35, 0.28, 0.66, 0.5],
      [0.85, -0.02, 0.5, 0.32],
    ] as const;
    for (const [x, y, w, h] of parts.slice(n % 2))
      cloud.add(this.kit.blob(white, w * 0.7, h * 0.8, 0.3, x, y, 0));
    return cloud;
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.build(this.state);
  }
  setState(state: GlobeState) {
    const before = this.state;
    this.state = state;
    if (!this.sized) return;
    if (!before || before.timed !== state.timed || before.frame.zoom !== state.frame.zoom)
      this.build(state);
    this.sync(state.frame);
  }

  private build({ frame, timed }: GlobeState) {
    const { width, height } = this;
    this.at = globeLayout(width, height, { zoom: frame.zoom, timed });
    const { cx, cy, r } = this.at;
    aimFarCamera(
      this.camera,
      { width, height, scale: SCALE, cx, cy },
      { pitch: 0, distance: DISTANCE },
    );
    this.lean.scale.setScalar(r / SCALE);
    this.rim.scale.setScalar((r / SCALE) * 2.72);
    this.rim.position.z = -r / SCALE;
  }

  private sync(frame: GlobeFrame) {
    const now = this.elapsed;
    const { painted } = this;
    if (painted?.lines !== frame.lines || painted.zoom !== frame.zoom) this.paint(frame);
    if (frame.game !== this.game) {
      this.game = frame.game;
      this.photos.take(0);
      this.clickAt = NEVER;
    }
    if (this.photos.take(frame.photos)) {
      this.clickAt = now;
      if (!this.calm) this.sparkle(frame.hit);
    }
    const { rider } = frame;
    if (rider && !this.riders.has(rider)) {
      const figure = this.kit.bake(rider, () => solids(this.kit, FIGURES[rider]));
      figure.position.set(0.56, -0.1, 0.16);
      figure.scale.setScalar(0.62);
      this.riders.set(rider, figure);
      this.balloon.add(figure);
    }
    for (const { subject } of frame.pins) {
      if (this.figures.has(subject)) continue;
      const figure = this.kit.bake(subject, () => solids(this.kit, FIGURES[subject]));
      this.figures.set(subject, figure);
      this.seenAt.set(subject, now);
      this.scene.add(figure);
    }
  }
  private paint({ lines, zoom }: GlobeFrame) {
    this.painted = { lines, zoom };
    this.earthMaterial.map?.dispose();
    this.earthMaterial.map = paintEarth(zoom === 'world' ? 3072 : 2048, WORLD, lines);
    this.earthMaterial.needsUpdate = true;
    this.closeMaterial.map?.dispose();
    this.closeMaterial.map = null;
    if (zoom === 'europe') {
      this.closeMaterial.map = paintEarth(2560, EUROPE, lines);
      this.closeMaterial.needsUpdate = true;
      if (!this.close) {
        this.close = new Mesh(skin(EUROPE, 64, 40), this.closeMaterial);
        this.close.scale.setScalar(1.0016);
        this.close.renderOrder = 1;
        this.turn.add(this.close);
      }
    }
    if (this.close) this.close.visible = zoom === 'europe';
  }

  /** Puts something in front of the globe so that it shows at a place in the picture. */
  private put(object: Group | Mesh, { x, y }: Pick<Shown, 'x' | 'y'>, size: number, above = 0) {
    const z = this.at.r / SCALE + 1 + above;
    const near = (DISTANCE - z) / DISTANCE / SCALE;
    object.position.set((x - this.at.cx) * near, (this.at.cy - y) * near, z);
    object.scale.setScalar(Math.max(0.0001, size * near));
  }

  protected update(dt: number, t: number) {
    const { state, at, calm } = this;
    if (!state || !at) return;
    const { frame } = state;
    const { view } = frame;
    this.lean.rotation.x = view.lat * RAD;
    this.turn.rotation.y = -view.lon * RAD - Math.PI / 2;
    this.nightMaterial.uniforms['dark']!.value = frame.dark;
    this.night.visible = frame.dark > 0.001;
    this.scene.backgroundIntensity = MathUtils.lerp(1, 0.42, frame.dark);
    this.rim.material.opacity = MathUtils.lerp(0.9, 0.35, frame.dark);

    const standing = new Set<Subject>();
    frame.pins.forEach(({ subject, at: place, done }, n) => {
      const figure = this.figures.get(subject)!;
      const shown = show(place, view, at);
      standing.add(subject);
      const grown = calm ? 1 : easeOutBack((t - this.seenAt.get(subject)! - n * 0.05) / 0.5);
      const tall = pinTall(at, shown.front) * (done ? 0.8 : 1) * Math.max(0, grown);
      figure.visible = tall > 1;
      const hop = calm || done ? 0 : Math.max(0, Math.sin(t * 2.6 + n * 1.9)) * tall * 0.05;
      // Those further down stand in front of those further up.
      this.put(figure, { x: shown.x, y: shown.y - hop }, tall / FIGURE_TALL, shown.y / at.height);
      if (!calm) figure.rotation.y = Math.sin(t * 1.1 + n * 2) * 0.22;
    });
    for (const [subject, figure] of this.figures)
      if (!standing.has(subject)) figure.visible = false;

    this.fly(frame, dt, t);
    this.drift(t);
    this.fx.update(dt);
  }

  private fly(frame: GlobeFrame, dt: number, t: number) {
    const { at, calm, balloon, shade } = this;
    const flight = balloonAt(frame, at);
    const bob = calm ? 0 : Math.sin(t * 1.5) * flight.tall * 0.018;
    // Behind the globe it cannot be seen.
    const seen = Math.max(0, Math.min(1, 1 + flight.front * 6));
    const unit = (flight.tall / BALLOON_TALL) * seen;
    balloon.visible = seen > 0.02;
    this.put(balloon, { x: flight.x, y: flight.y - BASKET_LOW * unit + bob }, unit, 2);
    for (const [subject, rider] of this.riders) rider.visible = subject === frame.rider;
    balloon.rotation.z = flight.lean + (calm ? 0 : Math.sin(t * 0.9) * 0.025);
    if (!calm) balloon.rotation.y = Math.sin(t * 0.7) * 0.16;
    // The camera goes up to the eye for a photo.
    const since = t - this.clickAt;
    const raised = frame.mood === 'photo' || since < 0.6;
    this.snap.position.y = MathUtils.damp(this.snap.position.y, raised ? 0.5 : 0, 12, dt);
    this.snap.position.x = MathUtils.damp(this.snap.position.x, raised ? -0.28 : 0, 12, dt);
    const { ground } = flight;
    shade.visible = !!ground && ground.front > 0;
    if (ground) {
      this.put(shade, ground, flight.tall * 0.12, 0.5);
      shade.scale.y *= 0.5;
    }
  }
  private drift(t: number) {
    const { at, calm } = this;
    const { left, right, top, bottom } = this.around;
    const wide = this.width + left + right + 240;
    const high = this.height + top + bottom;
    const size = Math.max(26, Math.min(64, at.r * 0.2));
    this.clouds.forEach((cloud, n) => {
      const along = (n * 0.23 + 0.06 + (calm ? 0 : t * 0.004 * (1 + (n % 3) * 0.4))) % 1;
      // Behind the globe, in the sky.
      const z = -at.r / SCALE - 2;
      const near = (DISTANCE - z) / DISTANCE / SCALE;
      const x = along * wide - left - 120 - at.cx;
      const y = at.cy + top - high * ((n * 0.37 + 0.09) % 1);
      cloud.position.set(x * near, y * near, z);
      cloud.scale.setScalar(size * near * (0.8 + (n % 3) * 0.25));
    });
  }

  private sparkle(hit: boolean) {
    const { x, y, z } = this.balloon.position;
    const spec = this.fx.spec.reset();
    spec.shape = hit ? ParticleShape.Sparkle : ParticleShape.Puff;
    spec.life = 0.8;
    spec.size = hit ? 0.34 : 0.3;
    spec.cover = 0.2;
    const count = hit ? 16 : 8;
    for (let n = 0; n < count; n++) {
      const a = (n / count) * Math.PI * 2;
      const speed = 1.6 + (n % 3) * 0.7;
      spec.color.set(hit ? (n % 2 ? '#fff6c8' : '#ffcf4a') : '#ffffff');
      this.fx.emit(x, y, z + 1, Math.cos(a) * speed, Math.sin(a) * speed, 0);
    }
  }

  override dispose() {
    super.dispose();
    this.earthMaterial.map?.dispose();
    this.closeMaterial.map?.dispose();
    for (const one of [this.backdrop, this.glow, this.lamps]) one.dispose();
    this.kit.dispose();
  }
}
