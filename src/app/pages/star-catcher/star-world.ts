import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PlaneGeometry,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Texture,
  Vector3,
} from 'three';
import { TextLabel } from '../../shared/three/labels';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  shake,
  smooth,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import { StateWorld } from '../../shared/three/three-stage';
import type { ConstellationId } from './star-constellations';
import { dazedStar, SEATED, StarCrash } from './star-crash';
import { StarProps } from './star-props';
import { BRIDGE, FrameTick, StarFrame } from './star-frame';
import {
  buildNova,
  glowTexture,
  GlowKind,
  HOOP_RADIUS,
  HOOP_Y,
  Nova,
  NOVA_HEIGHT,
} from './star-nova';
import { NightSky } from './star-sky';
import { beamTexture, PictureTextures, SkyPicture, softTexture } from './star-sky-picture';

const DEG = Math.PI / 180;
/** The bridge is always this long in the world; the camera moves so it spans BRIDGE on screen. */
const LENGTH = 10;
const PITCH = 6 * DEG;
/** Falling stars fly a little in front of the bridge, so they drop into Nova's net. */
const STAR_Z = 0.35;
/** The small net's hoop next to the big one's. Smaller than this it hides behind the lantern. */
const SMALL_HOOP = 0.62;
/** A caught star swoops into the net, rests, then arcs up into its constellation. */
const SWOOP = 0.5;
const REST = 0.3;
const ARC = 0.9;
/** A bounced star dips to the rim, then floats back up. */
const BOUNCE_IN = 0.4;
const BOUNCE_OUT = 0.8;
/** The two stars of a "which is further?" pair drop onto the bridge in this long. */
const DROP = 0.5;
/** Hovering stars (No rush, and pairs) hang this far down their fall. */
const HOVER = 0.35;
/** The most finished constellations drawn faintly around the sky. */
const COLLECTION_SLOTS: readonly (readonly [number, number])[] = [
  [-0.78, 0.74],
  [-0.78, 0.26],
  [0.79, 0.3],
];

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A star with its stardust trail and, when it carries one, its number label above it. */
interface StarView {
  readonly group: Group;
  readonly sprite: Sprite;
  readonly trail: Mesh;
  readonly label: TextLabel;
  readonly tag: Sprite;
}

interface Flyer {
  readonly sprite: Sprite;
  readonly start: number;
  readonly from: Vector3;
  readonly golden: boolean;
  /** Landed stars rise straight up from the bridge: no swoop into the net. */
  readonly swoop: boolean;
  readonly gain: number;
  /** The constellation point it lights when it arrives. */
  readonly point: number;
  burst: boolean;
  started: boolean;
  readonly onStart?: () => void;
}

interface Particle {
  readonly object: Sprite | Mesh;
  readonly material: SpriteMaterial | MeshBasicMaterial;
  readonly born: number;
  readonly life: number;
  readonly velocity: Vector3;
  readonly grow: number;
  readonly fall: number;
  readonly size: number;
  readonly opacity: number;
  /** Labels own their texture and free it when they go. */
  readonly texture?: Texture;
}

/** Colours of the sparks a normal catch, a golden one and a flight up into the sky throw. */
const CATCH_SPARKS = ['#fff6c8', '#9fe6ff', '#ffffff', '#ffd6f1'] as const;
const GOLD_SPARKS = ['#ffd23f', '#fff3a0', '#ffffff'] as const;
const TRAIL_SPARKS = ['#fff3c4', '#bfefff', '#ffd6f1', '#ffffff'] as const;

/**
 * The Star Catcher's night sky in 3D: a glowing bridge that is the number line, Nova the
 * star-keeper fairy with her lantern net on it, a falling star with its number, and the
 * level's constellation filling up in the sky. The bridge's end posts and walkway land exactly
 * on BRIDGE's spots on screen, so the game's DOM slider lines up with it. It never decides.
 */
export class StarWorld extends Stage implements StateWorld<StarFrame> {
  private frame?: StarFrame;
  private item = -1;
  /** Sizes in world units, worked out from pixels on every resize. */
  /** How far the bridge's front edge is from the camera. */
  private depth = 10;
  private ppu = 50;
  private tickH = 0.4;
  private labelH = 0.6;
  private starD = 0.9;
  private thick = 0.25;
  private postH = 0.5;
  private novaScale = 1;
  private yTop = 4;
  /** On a short board with a timer the falling star wears its number beside it, not above. */
  private beside = false;
  private yBottom = 2.5;
  private readonly tex: Record<GlowKind, CanvasTexture>;
  private readonly sky: CanvasTexture;
  private readonly backdrop = new Group();
  private readonly night: NightSky;
  /** How far behind the camera the star field hangs. */
  private skyDepth = 55;
  /** Every spark of the night sky in one draw call. */
  private readonly sparks = new ParticleSystem({
    capacity: 384,
    blending: 'additive',
    renderOrder: 19,
  });
  private readonly pictureTex: PictureTextures;
  private readonly ringGeometry = new RingGeometry(0.8, 1, 48);
  private readonly moon: Sprite;
  private readonly hills: Mesh;
  private readonly meadow: Mesh;
  private readonly fireflies: Sprite[] = [];
  private readonly bridge = new Group();
  private readonly walkway: Mesh;
  private readonly glass: Mesh;
  /** The end of a fall: the heat, the thud and the dizzy star. */
  private readonly crash: StarCrash;
  /** Fog, ice and the frog: what a special bridge has. */
  private readonly props: StarProps;
  private readonly face = dazedStar();
  private readonly spots: Vector3[] = [];
  private readonly line: Mesh;
  private readonly abutments: Mesh[] = [];
  private readonly posts = new Group();
  private postLabels: TextLabel[] = [];
  private ticksKey = '';
  private readonly postGeometry = new CylinderGeometry(0.05, 0.06, 1, 10);
  private readonly endGeometry = new BoxGeometry(0.2, 1, 0.2);
  private readonly lampGeometry = new SphereGeometry(0.08, 12, 8);
  private readonly notchGeometry = new BoxGeometry(0.035, 1, 0.02);
  private readonly stone = new MeshStandardMaterial({ color: '#6d6fa8', roughness: 0.85 });
  private readonly postMaterial = new MeshStandardMaterial({
    color: '#cfc6ff',
    roughness: 0.5,
    emissive: '#4b3d9c',
    emissiveIntensity: 0.5,
  });
  private readonly ghostMaterial = new MeshBasicMaterial({
    color: '#9fe6ff',
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  private readonly lampMaterial = new MeshStandardMaterial({
    color: '#fff3c4',
    emissive: '#ffc845',
    emissiveIntensity: 1.6,
  });
  private readonly notchMaterial = new MeshBasicMaterial({ color: '#fff1b8' });
  private readonly nova: Nova;
  private readonly marker: Mesh;
  private readonly comet: Mesh;
  private novaX = 0;
  private lastNovaX = 0;
  private readonly star: StarView;
  private readonly pair: readonly [StarView, StarView];
  private readonly landed: Sprite;
  private readonly queued: Sprite[] = [];
  private starX = 0;
  private fallShown = 0;
  private bornAt = -10;
  private bounceAt = -10;
  private puffed = true;
  private dropAt = -10;
  private hidden = new Set<'star' | 'landed' | 0 | 1>();
  private readonly flyers: Flyer[] = [];
  private readonly particles: Particle[] = [];
  private main?: SkyPicture;
  /** The main picture was just built: show what it already has without replaying it. */
  private mainFresh = true;
  /** The size of a lit star in the main picture, in world units. */
  private mainDot = 0.5;
  private collection: SkyPicture[] = [];
  private collectionKey = '';
  private completePending = false;
  private readonly catches = new EventCounter();
  private readonly goldens = new EventCounter();
  private readonly bounces = new EventCounter();
  private readonly completes = new EventCounter();
  private goldenAt = -10;
  private shrugAt = -10;
  private cheerAt = -10;
  private flareAt = -10;
  private dimAt = -10;
  private shakeAt = -10;
  private cometSparkAt = 0;
  private catchAt = -10;
  private revealSparkle = -10;
  private revealSparkAt = 0;
  private readonly sparkColor = new Color();
  private readonly starWhite = new Color('#ffffff');
  private readonly missBlue = new Color('#8f9bd6');
  private readonly hoopPosition = new Vector3();
  private readonly scratch = new Vector3();
  private readonly scratch2 = new Vector3();
  private readonly tint = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 40 });
    this.sun.color.set('#bcc8ff');
    this.sun.intensity = 1.3;
    this.sun.position.set(-4, 8, 6);
    this.fill.color.set('#8590dc');
    this.fill.intensity = 1.1;

    const kinds: GlowKind[] = [
      'star',
      'gold',
      'pink',
      'spark',
      'puff',
      'rays',
      'moon',
      'trail',
      'rainbow',
    ];
    this.tex = Object.fromEntries(kinds.map((kind) => [kind, glowTexture(kind)])) as Record<
      GlowKind,
      CanvasTexture
    >;

    // The night: a gradient behind everything, and a backdrop that rides with the camera.
    this.sky = skyGradient();
    this.scene.background = this.sky;
    this.scene.add(this.camera);
    this.camera.add(this.backdrop);
    this.night = new NightSky(this.backdrop, this.tex.spark, this.tex.trail);
    this.pictureTex = { star: this.tex.star, beam: beamTexture(), soft: softTexture() };
    this.scene.add(this.sparks);
    this.moon = new Sprite(
      new SpriteMaterial({ map: this.tex.moon, transparent: true, depthWrite: false }),
    );
    this.hills = new Mesh(
      hillGeometry(),
      new MeshBasicMaterial({ color: '#1a2156', side: DoubleSide }),
    );
    this.meadow = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({ map: meadowGradient(), depthWrite: false }),
    );
    this.backdrop.add(this.moon, this.hills, this.meadow);
    const bugColors = ['#fff59a', '#b8ffcf', '#ffd1f3', '#fff59a', '#b8f4ff', '#fff59a'];
    for (const color of bugColors) {
      const bug = new Sprite(
        new SpriteMaterial({
          map: this.tex.spark,
          color,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      this.fireflies.push(bug);
      this.backdrop.add(bug);
    }

    // The bridge: a stone walkway with a glass top, a bright number line along its front edge,
    // and stone towers just past each end.
    this.walkway = new Mesh(new BoxGeometry(LENGTH + 1, 1, 0.8), this.stone);
    this.walkway.position.z = -0.39;
    const glass = new MeshStandardMaterial({
      color: '#bdeaff',
      emissive: '#5fc8ff',
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.8,
      roughness: 0.1,
    });
    this.glass = new Mesh(new BoxGeometry(LENGTH + 0.9, 0.03, 0.72), glass);
    this.crash = new StarCrash(
      this.scene,
      { lamps: this.lampMaterial, glass, posts: this.postMaterial },
      this.pictureTex.soft,
      this.tex.gold,
      this.face,
    );
    this.scene.add(this.crash.root);
    this.line = new Mesh(
      new BoxGeometry(LENGTH, 0.05, 0.02),
      new MeshBasicMaterial({ color: '#ffe9a8' }),
    );
    for (const side of [-1, 1]) {
      const tower = new Mesh(new BoxGeometry(0.42, 1, 0.7), this.stone);
      tower.position.z = -0.38;
      tower.position.x = side * (LENGTH / 2 + 0.55);
      this.abutments.push(tower);
    }
    this.bridge.add(this.walkway, this.glass, this.line, ...this.abutments, this.posts);
    this.props = new StarProps(this.pictureTex.soft, this.stone);
    this.bridge.add(this.props.root);
    this.scene.add(this.bridge);

    // Nova, with a soft glow on the walkway under her lantern and a comet tail for a streak.
    this.nova = buildNova();
    this.marker = new Mesh(
      new RingGeometry(0.16, 0.26, 32),
      new MeshBasicMaterial({
        color: '#ffe38a',
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.position.set(0, 0.03, 0.02);
    const tailGeometry = new PlaneGeometry(1, 1);
    tailGeometry.translate(0, 0.5, 0);
    this.comet = new Mesh(
      tailGeometry,
      new MeshBasicMaterial({
        map: this.tex.rainbow,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    this.comet.position.set(0, HOOP_Y - 0.22, 0.05);
    this.comet.scale.set(0.4, 1.6, 1);
    this.comet.rotation.z = 0.95;
    this.comet.visible = false;
    this.nova.body.add(this.comet);
    this.nova.group.add(this.marker);
    this.scene.add(this.nova.group);

    // The falling star, the "which is further?" pair, a landed star, and waiting shooting stars.
    this.star = this.buildStar();
    this.pair = [this.buildStar(), this.buildStar()];
    this.landed = new Sprite(
      new SpriteMaterial({ map: this.tex.star, transparent: true, depthWrite: false }),
    );
    this.scene.add(this.star.group, this.pair[0].group, this.pair[1].group, this.landed);
    for (let index = 0; index < 3; index++) {
      const waiting = new Sprite(
        new SpriteMaterial({ map: this.tex.pink, transparent: true, depthWrite: false }),
      );
      waiting.visible = false;
      this.queued.push(waiting);
      this.backdrop.add(waiting);
    }
  }

  setState(frame: StarFrame) {
    const first = !this.frame;
    const moved = !!frame.timed !== !!this.frame?.timed;
    this.frame = frame;
    if (moved && this.height) this.layout(this.width / this.height);
    if (first) {
      this.novaX = this.lastNovaX = this.starX = this.atX(frame.net);
    }
    this.props.setFrame(frame, first);
    for (const tower of this.abutments) tower.visible = !this.props.goesOn;
    this.syncTicks(frame.ticks);
    this.syncSkies(frame);
    if (frame.item !== this.item) this.startItem(frame);
    this.star.label.update(frame.label);
    if (frame.pair) {
      this.pair[0].label.update(frame.pair[0]);
      this.pair[1].label.update(frame.pair[1]);
    }
    if (frame.kind === 'compare' && frame.landed.length === 2 && this.dropAt < this.bornAt)
      this.dropAt = this.elapsed;

    const caught = this.catches.take(frame.catches);
    const golden = this.goldens.take(frame.goldens);
    if (caught || golden) this.startCatch(frame, golden > 0 || frame.golden);
    if (this.bounces.take(frame.bounces)) this.startBounce(frame);
    if (this.completes.take(frame.completes)) this.completePending = true;
    this.draw();
  }

  /* ---------------------------------------------------------------------------------------- */
  /* Layout                                                                                    */
  /* ---------------------------------------------------------------------------------------- */

  protected override layout(aspect: number) {
    super.layout(aspect);
    const camera = this.camera;
    const tan = Math.tan((camera.fov * DEG) / 2);
    const span = BRIDGE.right - BRIDGE.left;
    // At the bridge's depth `depth`, the half-length (5) spans `span` in ndc.
    const depth = LENGTH / 2 / (span * tan * aspect);
    const cx = BRIDGE.left + BRIDGE.right - 1;
    const cy = 1 - 2 * BRIDGE.y;
    const lift = -cy * depth * tan;
    const sin = Math.sin(PITCH);
    const cos = Math.cos(PITCH);
    const x = -cx * depth * tan * aspect;
    camera.position.set(x, depth * sin + lift * cos, depth * cos - lift * sin);
    camera.lookAt(x, camera.position.y - sin, camera.position.z - cos);
    camera.updateMatrixWorld();
    this.depth = depth;

    const { width: w, height: h } = this;
    this.ppu = (w * span) / LENGTH;
    const px = (n: number) => n / this.ppu;
    this.tickH = px(clamp(h * 0.048, 18, 30));
    this.labelH = px(clamp(h * 0.08, 30, 52));
    // The time track takes this much of the sky; on a short board everybody shrinks a little.
    const track = this.frame?.timed ? (w < 440 || h < 330 ? 38 : 48) : 0;
    const tight = track > 0 && h < 330;
    this.starD = px(clamp(h * 0.11, tight ? 32 : 40, 76));
    this.thick = px(clamp(h * 0.03, 10, 20));
    this.postH = px(clamp(h * 0.07, 22, 44));
    this.novaScale = clamp(px(clamp(h * 0.19, tight ? 60 : 78, 150)) / NOVA_HEIGHT, 0.4, 3);

    // The walkway's top is y = 0; its body hangs below.
    this.walkway.scale.y = this.thick;
    this.walkway.position.y = -this.thick / 2;
    this.glass.position.y = 0.0;
    this.line.position.set(0, -this.thick * 0.18, 0.02);
    this.glass.position.z = -0.37;
    for (const tower of this.abutments) {
      const tall = this.thick + 6;
      tower.scale.y = tall;
      tower.position.y = this.postH * 0.6 - tall / 2;
    }
    this.nova.group.scale.setScalar(this.novaScale);
    this.props.layout({
      length: LENGTH,
      thick: this.thick,
      postH: this.postH,
      nova: this.novaScale * NOVA_HEIGHT,
      alignX: (x, y, z) => this.alignX(x, y, z),
    });
    this.ticksKey = '';
    if (this.frame) this.syncTicks(this.frame.ticks);

    // The star falls from just under the top (its label still showing) to just above the hoop.
    const topPx = track + 8 + this.labelH * this.ppu + 6 + (this.starD * this.ppu) / 2;
    this.yTop = this.rayY(1 - (2 * topPx) / h, STAR_Z);
    this.yBottom = HOOP_Y * this.novaScale + this.starD * 0.45;
    // On a short board (a sideways phone) the fall gets shorter rather than pushing the label
    // off the top; the hoop end never moves.
    const least = this.yBottom + this.starD * 0.25;
    // Under the time track there is no room left above it: the number goes beside the star.
    this.beside = track > 0 && this.yTop < least;
    if (this.beside)
      this.yTop = this.rayY(1 - (2 * (track + 10 + (this.starD * this.ppu) / 2)) / h, STAR_Z);
    if (this.yTop < least) this.yTop = least;
    for (const view of [this.star, ...this.pair]) this.sizeStar(view);
    this.landed.scale.setScalar(this.starD * 0.85);

    // The backdrop: scaled so ndc-like coordinates fill the view at each depth.
    const at = (group: { position: Vector3; scale: Vector3 }, d: number) => {
      group.position.set(0, 0, -d);
      group.scale.set(d * tan * aspect, d * tan, 1);
    };
    this.skyDepth = depth + 45;
    this.night.layout(this.skyDepth, tan, aspect, h);
    at(this.hills, depth + 14);
    this.hills.position.y += cy * (depth + 14) * tan;
    const meadowDepth = depth + 12;
    this.meadow.position.set(0, ((cy - 1) / 2) * meadowDepth * tan, -meadowDepth);
    this.meadow.scale.set(2.3 * meadowDepth * tan * aspect, (cy + 1.05) * meadowDepth * tan, 1);
    const moonDepth = depth + 40;
    this.place(this.moon, 0.78, 0.78, moonDepth);
    this.moon.scale.setScalar(this.pxAt(moonDepth, clamp(h * 0.18, 56, 110)));
    this.queued.forEach((sprite, index) => {
      const d = depth + 8;
      this.place(sprite, 0.36 + index * 0.12, 0.86 - (index % 2) * 0.05, d);
      sprite.scale.setScalar(this.pxAt(d, clamp(h * 0.05, 18, 30)));
    });
    this.layoutSkies();
  }

  /** World y where the ray through screen height `ndcY` (centre column) meets the plane z. */
  private rayY(ndcY: number, z: number) {
    const camera = this.camera;
    const tan = Math.tan((camera.fov * DEG) / 2);
    const sin = Math.sin(PITCH);
    const cos = Math.cos(PITCH);
    const dy = -sin + ndcY * tan * cos;
    const dz = -cos - ndcY * tan * sin;
    const t = (z - camera.position.z) / dz;
    return camera.position.y + t * dy;
  }

  /** Camera units per screen pixel at `depth` in front of the camera. */
  private pxAt(depth: number, px: number) {
    return (px * 2 * depth * Math.tan((this.camera.fov * DEG) / 2)) / this.height;
  }

  /** Puts a backdrop object at ndc-like (x, y) on screen, `depth` in front of the camera. */
  private place(object: { position: Vector3 }, x: number, y: number, depth: number) {
    const tan = Math.tan((this.camera.fov * DEG) / 2);
    object.position.set(x * depth * tan * this.camera.aspect, y * depth * tan, -depth);
  }

  /**
   * The x to give something at (y, z) so it shows straight above or below bridge point x: in
   * perspective, things behind the front edge drift toward the middle, things in front away.
   */
  private alignX(x: number, y: number, z: number) {
    const depth = this.depth - y * Math.sin(PITCH) - z * Math.cos(PITCH);
    return (x * depth) / this.depth;
  }

  private atX(at: number) {
    return (at - 0.5) * LENGTH;
  }

  /* ---------------------------------------------------------------------------------------- */
  /* Bridge posts                                                                              */
  /* ---------------------------------------------------------------------------------------- */

  private syncTicks(ticks: readonly FrameTick[]) {
    const key = ticks
      .map((tick) => `${tick.at}:${tick.label ?? ''}:${tick.hint ? 1 : 0}`)
      .join('|');
    if (key === this.ticksKey) return;
    this.ticksKey = key;
    for (const child of [...this.posts.children]) {
      child.removeFromParent();
      if (child instanceof Sprite) child.material.dispose();
    }
    for (const label of this.postLabels) label.texture.dispose();
    this.postLabels = [];
    for (const tick of ticks) {
      const x = this.atX(tick.at);
      const end = (tick.at === 0 || tick.at === 1) && !this.props.goesOn;
      const labelled = tick.label !== null;
      if (tick.hint) {
        const ghost = new Mesh(this.postGeometry, this.ghostMaterial);
        ghost.scale.set(0.8, this.postH * 0.55, 0.8);
        ghost.position.set(this.alignX(x, this.postH * 0.3, -0.5), (this.postH * 0.55) / 2, -0.5);
        const notch = new Mesh(this.notchGeometry, this.ghostMaterial);
        notch.scale.y = this.thick * 0.7;
        notch.position.set(this.alignX(x, -this.thick * 0.5, 0.03), -this.thick * 0.5, 0.03);
        this.posts.add(ghost, notch);
        continue;
      }
      const tall = this.postH * (end ? 1.15 : labelled ? 1 : 0.6);
      const post = new Mesh(
        end ? this.endGeometry : this.postGeometry,
        end ? this.stone : this.postMaterial,
      );
      post.scale.set(1, tall, 1);
      post.position.set(this.alignX(x, tall / 2, -0.5), tall / 2, -0.5);
      const notch = new Mesh(this.notchGeometry, this.notchMaterial);
      notch.scale.set(labelled ? 1.6 : 1, this.thick * (labelled ? 0.95 : 0.6), 1);
      notch.position.set(
        this.alignX(x, -this.thick * 0.4, 0.03),
        -this.thick * (labelled ? 0.48 : 0.3),
        0.03,
      );
      this.posts.add(post, notch);
      if (labelled || end) {
        const lamp = new Mesh(this.lampGeometry, this.lampMaterial);
        lamp.scale.setScalar(end ? 1.4 : 1);
        lamp.position.set(this.alignX(x, tall, -0.5), tall + 0.05, -0.5);
        this.posts.add(lamp);
      }
      if (labelled) {
        const label = new TextLabel(tick.label!, {
          fill: '#16183dee',
          border: '#ffd86b',
          ink: '#fff6d6',
          width: 200,
          height: 120,
          radius: 0.4,
          stacked: true,
        });
        this.postLabels.push(label);
        const sprite = new Sprite(
          new SpriteMaterial({ map: label.texture, depthTest: false, transparent: true }),
        );
        sprite.renderOrder = 15;
        sprite.scale.set(this.tickH * (200 / 120), this.tickH, 1);
        const y = -this.thick - 0.08 - this.tickH / 2;
        sprite.position.set(this.alignX(x, y, 0.05), y, 0.05);
        this.posts.add(sprite);
      }
    }
  }

  /* ---------------------------------------------------------------------------------------- */
  /* Constellations                                                                            */
  /* ---------------------------------------------------------------------------------------- */

  private syncSkies(frame: StarFrame) {
    if (this.main?.id !== frame.constellation) {
      this.main?.dispose();
      for (let index = this.flyers.length - 1; index >= 0; index--)
        this.removeFlyer(this.flyers[index]);
      this.main = this.buildSky(frame.constellation, false);
      this.mainFresh = true;
      this.layoutSkies();
    }
    const others = frame.collection
      .filter((id) => id !== frame.constellation)
      .slice(0, COLLECTION_SLOTS.length);
    const key = others.join(',');
    if (key !== this.collectionKey) {
      this.collectionKey = key;
      for (const sky of this.collection) sky.dispose();
      this.collection = others.map((id) => this.buildSky(id, true));
      this.layoutSkies();
    }
  }

  private buildSky(id: ConstellationId, faint: boolean) {
    const picture = new SkyPicture(id, faint, this.pictureTex);
    this.backdrop.add(picture.group);
    return picture;
  }

  private layoutSkies() {
    const { width: w, height: h } = this;
    if (w <= 1) return;
    const depth = this.skyDepth - 20;
    if (this.main) {
      const size = Math.min(h * 0.38, w * 0.55);
      this.place(this.main.group, 0, 0.54, depth);
      this.mainDot = this.pxAt(depth, clamp(h * 0.04, 14, 26));
      this.main.layout(this.pxAt(depth, size), this.mainDot);
    }
    this.collection.forEach((sky, index) => {
      const [x, y] = COLLECTION_SLOTS[index];
      const size = Math.min(h * 0.17, w * 0.18);
      this.place(sky.group, x, y, depth + 2);
      sky.layout(this.pxAt(depth + 2, size), this.pxAt(depth + 2, clamp(h * 0.022, 8, 14)));
    });
  }

  /* ---------------------------------------------------------------------------------------- */
  /* Stars                                                                                     */
  /* ---------------------------------------------------------------------------------------- */

  private buildStar(): StarView {
    const group = new Group();
    const sprite = new Sprite(
      new SpriteMaterial({ map: this.tex.star, transparent: true, depthWrite: false }),
    );
    sprite.renderOrder = 12;
    const trailGeometry = new PlaneGeometry(1, 1);
    trailGeometry.translate(0, 0.5, 0);
    const trail = new Mesh(
      trailGeometry,
      new MeshBasicMaterial({
        map: this.tex.trail,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    trail.renderOrder = 11;
    const label = new TextLabel('', {
      fill: '#fff6d6',
      border: '#ffc23d',
      ink: '#1b1f4a',
      width: 320,
      height: 144,
      radius: 0.45,
      stacked: true,
    });
    const tag = new Sprite(
      new SpriteMaterial({ map: label.texture, depthTest: false, transparent: true }),
    );
    tag.renderOrder = 25;
    group.add(trail, sprite, tag);
    return { group, sprite, trail, label, tag };
  }

  private sizeStar(view: StarView) {
    view.sprite.scale.setScalar(this.starD);
    view.tag.scale.set(this.labelH * (320 / 144), this.labelH, 1);
    view.tag.position.set(0, this.starD * 0.42 + this.labelH * 0.55, 0.05);
  }

  private startItem(frame: StarFrame) {
    this.item = frame.item;
    this.bornAt = this.elapsed;
    this.bounceAt = -10;
    this.dropAt = -10;
    this.puffed = true;
    this.fallShown = frame.hover ? HOVER : frame.fall;
    this.starX = this.novaX;
    this.hidden.clear();
    const finale = frame.finale;
    this.star.sprite.material.map = finale ? this.tex.pink : this.tex.star;
    (this.star.trail.material as MeshBasicMaterial).map = finale
      ? this.tex.rainbow
      : this.tex.trail;
    for (const view of [this.star, ...this.pair]) {
      view.sprite.material.needsUpdate = true;
      (view.trail.material as MeshBasicMaterial).needsUpdate = true;
    }
  }

  /** Where the falling star is now, before any bounce. */
  private restPosition(target: Vector3) {
    return target.set(this.starX, lerp(this.yBottom, this.yTop, 1 - this.fallShown), STAR_Z);
  }

  private starPosition(target: Vector3) {
    return target.copy(this.star.group.position);
  }

  private hoop(target: Vector3) {
    this.nova.group.updateMatrixWorld();
    return this.nova.hoop.getWorldPosition(target);
  }

  private startCatch(frame: StarFrame, golden: boolean) {
    const point = Math.max(0, frame.lit - 1);
    const make = (map: Texture) =>
      new Sprite(new SpriteMaterial({ map, transparent: true, depthWrite: false }));
    const map = golden ? this.tex.gold : frame.finale ? this.tex.pink : this.tex.star;
    if (frame.kind === 'place') {
      const sprite = make(map);
      sprite.renderOrder = 12;
      sprite.scale.setScalar(this.starD);
      const from = this.starPosition(new Vector3());
      sprite.position.copy(from);
      this.scene.add(sprite);
      this.hidden.add('star');
      this.flyers.push({
        sprite,
        start: this.elapsed,
        from,
        golden,
        swoop: true,
        gain: frame.gain,
        point,
        burst: false,
        started: true,
      });
    } else if (frame.kind === 'landed') {
      const sprite = make(map);
      sprite.scale.setScalar(this.starD * 0.85);
      const from = this.landed.position.clone();
      sprite.position.copy(from);
      this.scene.add(sprite);
      this.hidden.add('landed');
      this.flyers.push({
        sprite,
        start: this.elapsed,
        from,
        golden,
        swoop: false,
        gain: frame.gain,
        point,
        burst: false,
        started: true,
      });
    } else {
      // The pair drops onto the bridge first; then the one further along rises.
      const further = (frame.landed[1] ?? 0) > (frame.landed[0] ?? 0) ? 1 : 0;
      const sprite = make(map);
      sprite.scale.setScalar(this.starD);
      sprite.visible = false;
      this.scene.add(sprite);
      const flyer: Flyer = {
        sprite,
        start: this.elapsed + DROP + 0.2,
        from: new Vector3(),
        golden,
        swoop: false,
        gain: frame.gain,
        point,
        burst: false,
        started: false,
        onStart: () => {
          flyer.from.copy(this.pair[further].group.position);
          sprite.position.copy(flyer.from);
          sprite.visible = true;
          this.hidden.add(further);
        },
      };
      this.flyers.push(flyer);
    }
  }

  private startBounce(frame: StarFrame) {
    this.shrugAt = this.elapsed;
    this.dimAt = this.elapsed;
    this.shakeAt = this.elapsed;
    if (frame.kind === 'place') {
      this.bounceAt = this.elapsed;
      this.puffed = false;
    } else if (frame.kind === 'landed') {
      this.puff(this.landed.position, 6);
      this.ring(this.landed.position, '#c9c6f2', this.starD * 0.4, 1.6, 0.5, 0.55, false);
    } else {
      this.bounceAt = this.elapsed;
      this.puffed = true;
    }
  }

  /* ---------------------------------------------------------------------------------------- */
  /* Effects                                                                                   */
  /* ---------------------------------------------------------------------------------------- */

  private sprite(map: Texture, color: string, additive: boolean) {
    const material = new SpriteMaterial({
      map,
      color,
      transparent: true,
      depthWrite: false,
      blending: additive ? AdditiveBlending : NormalBlending,
    });
    const sprite = new Sprite(material);
    sprite.renderOrder = 18;
    return { sprite, material };
  }

  /**
   * Starts a spark at (x, y, z) flying at (vx, vy, vz) for `life` seconds. It grows by `grow`
   * times its size over its life (negative shrinks), falls with `fall` and slows with `drag`.
   */
  private spark(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    color: Color,
    alpha = 1,
    grow = -0.6,
    fall = 0,
    drag = 0,
  ) {
    const spec = this.sparks.spec;
    // The soft dot has the narrow bright heart that keeps sparks crisp rather than round.
    spec.shape = ParticleShape.Puff;
    spec.life = life;
    spec.size = size;
    spec.color.copy(color);
    spec.alpha = alpha;
    spec.grow = grow;
    spec.fall = fall;
    spec.drag = drag;
    this.sparks.emit(x, y, z, vx, vy, vz);
  }

  /** A burst of light where a star is caught: a flash, a ring of light and a spray of sparks. */
  private burst(at: Vector3, golden: boolean) {
    const t = this.elapsed;
    const size = this.starD;
    this.flash(at, golden ? '#ffe9a0' : '#bfe6ff', size * (golden ? 2.6 : 2), 0.32);
    this.ring(at, golden ? '#ffd23f' : '#bfeaff', size * 0.55, golden ? 5 : 3.6, 0.7, 0.85);
    const colors = golden ? GOLD_SPARKS : CATCH_SPARKS;
    const count = golden ? 34 : 22;
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * Math.PI * 2 + (index % 2) * 0.13;
      const speed = size * (golden ? 3.4 : 2.5) * (0.65 + (index % 3) * 0.22);
      this.sparkColor.set(colors[index % colors.length]);
      this.spark(
        at.x,
        at.y,
        at.z + 0.1,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed + size * 0.8,
        0.3,
        golden ? 1.1 : 0.85,
        size * (golden ? 0.5 : 0.4),
        this.sparkColor,
        1,
        -0.7,
        size * 3,
        1.8,
      );
    }
    // A little glitter that drifts down after the burst.
    for (let index = 0; index < (golden ? 14 : 8); index++) {
      const angle = index * 2.39996;
      this.sparkColor.set(colors[(index + 1) % colors.length]);
      this.spark(
        at.x + Math.cos(angle) * size * 0.3,
        at.y + Math.sin(angle) * size * 0.3,
        at.z + 0.15,
        Math.cos(angle) * size * 0.6,
        size * (0.6 + (index % 3) * 0.3),
        0,
        1.6,
        size * 0.22,
        this.sparkColor,
        0.9,
        -0.3,
        size * 0.9,
        1.2,
      );
    }
    if (golden) {
      const rays = this.sprite(this.tex.rays, '#ffe066', true);
      rays.sprite.position.copy(at);
      this.particles.push({
        object: rays.sprite,
        material: rays.material,
        born: t,
        life: 1.2,
        velocity: new Vector3(),
        grow: 2.2,
        fall: 0,
        size: size * 1.6,
        opacity: 1,
      });
      this.scene.add(rays.sprite);
    }
  }

  /** A soft flash of light that swells and fades. */
  private flash(at: Vector3, color: string, size: number, life: number) {
    const { sprite, material } = this.sprite(this.pictureTex.soft, color, true);
    sprite.position.set(at.x, at.y, at.z + 0.12);
    sprite.renderOrder = 20;
    this.particles.push({
      object: sprite,
      material,
      born: this.elapsed,
      life,
      velocity: new Vector3(),
      grow: 0.5,
      fall: 0,
      size,
      opacity: 0.6,
    });
    this.scene.add(sprite);
  }

  /** A ring of light that spreads out from `at`. */
  private ring(
    at: Vector3,
    color: string,
    size: number,
    grow: number,
    life: number,
    opacity: number,
    additive = true,
  ) {
    const material = new MeshBasicMaterial({
      color,
      transparent: true,
      blending: additive ? AdditiveBlending : NormalBlending,
      depthWrite: false,
      side: DoubleSide,
    });
    const ring = new Mesh(this.ringGeometry, material);
    ring.position.copy(at);
    ring.renderOrder = 17;
    this.particles.push({
      object: ring,
      material,
      born: this.elapsed,
      life,
      velocity: new Vector3(),
      grow,
      fall: 0,
      size,
      opacity,
    });
    this.scene.add(ring);
  }

  private puff(at: Vector3, count: number) {
    for (let index = 0; index < count; index++) {
      const { sprite, material } = this.sprite(this.tex.puff, '#d6d4e4', false);
      const angle = (index / count) * Math.PI * 2;
      sprite.position.set(
        at.x + Math.cos(angle) * this.starD * 0.3,
        at.y + Math.sin(angle) * this.starD * 0.2,
        at.z + 0.05,
      );
      this.particles.push({
        object: sprite,
        material,
        born: this.elapsed,
        life: 0.9,
        velocity: new Vector3(Math.cos(angle) * this.starD * 0.8, this.starD * 0.6, 0),
        grow: 1.4,
        fall: 0,
        size: this.starD * 0.5,
        opacity: 0.85,
      });
      this.scene.add(sprite);
    }
  }

  private pointsLabel(at: Vector3, gain: number) {
    const label = new TextLabel(`+${gain}`, {
      fill: '#1b1f4ae6',
      border: '#ffd23f',
      ink: '#ffe680',
      width: 224,
      height: 112,
      radius: 0.45,
    });
    const material = new SpriteMaterial({
      map: label.texture,
      depthTest: false,
      transparent: true,
    });
    const sprite = new Sprite(material);
    sprite.renderOrder = 30;
    sprite.position.set(at.x, at.y + this.starD * 0.4, at.z + 0.1);
    this.particles.push({
      object: sprite,
      material,
      born: this.elapsed,
      life: 1.4,
      velocity: new Vector3(0, this.labelH * 1.3, 0),
      grow: 0,
      fall: 0,
      size: this.labelH * 0.9,
      opacity: 1,
      texture: label.texture,
    });
    this.scene.add(sprite);
  }

  /* ---------------------------------------------------------------------------------------- */
  /* The frame loop                                                                            */
  /* ---------------------------------------------------------------------------------------- */

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame) return;
    const calm = this.calm;

    // Twinkling sky and drifting fireflies; both hold still under calm motion.
    this.night.update(t, dt, calm, this.novaX / (LENGTH / 2));
    const cy = 1 - 2 * BRIDGE.y;
    this.fireflies.forEach((bug, index) => {
      const d = this.skyDepth - 35;
      const phase = calm ? index * 1.7 : t * (0.25 + index * 0.05) + index * 1.7;
      const x = Math.sin(phase) * 0.85 + (index % 2 ? 0.08 : -0.08);
      const y =
        index < 3
          ? cy - 0.18 - 0.14 * Math.abs(Math.sin(phase * 1.3))
          : cy + 0.05 + 0.12 * Math.abs(Math.cos(phase));
      this.place(bug, x, y, d);
      bug.scale.setScalar(
        this.pxAt(d, 14) * (calm ? 1 : 0.8 + 0.4 * Math.abs(Math.sin(t * 3 + index))),
      );
    });

    this.crash.update(dt, t, calm, {
      fall: frame.fall,
      hover: frame.hover,
      open: frame.phase === 'falling' || frame.phase === 'bounced',
      item: frame.item,
    });
    // The bridge shakes a little when a star bounces off, and jumps when one thuds onto it.
    this.bridge.position.x = calm ? 0 : shake(t, this.shakeAt, 0.5, 0.06);
    this.bridge.position.y = calm ? 0 : shake(t, this.crash.hitAt, 0.7, 0.09);

    this.props.update(t, calm);

    // Nova glides to the net's spot.
    const target = this.atX(frame.net);
    this.lastNovaX = this.novaX;
    this.novaX = approach(this.novaX, target, 12, dt);
    const speed = Math.abs(this.novaX - this.lastNovaX) / Math.max(dt, 1e-3);
    const nova = this.nova;
    nova.group.position.set(this.alignX(this.novaX, 0, -0.12), 0, -0.12);
    this.animateNova(frame, t, dt, speed, calm);

    // The falling star, a landed star, or a pair.
    this.updateStars(frame, t, dt, calm);

    // Queued shooting stars wait in the sky during the finale.
    this.queued.forEach((sprite, index) => {
      sprite.visible = frame.finale && index < frame.queued;
      sprite.material.opacity = calm ? 0.9 : 0.6 + 0.4 * Math.sin(t * 4 + index * 2);
    });

    this.updateFlyers(t, calm);
    this.updateSky(frame, t, calm);
    this.updateParticles(t, dt);
    this.sparks.update(dt);
  }

  private animateNova(frame: StarFrame, t: number, dt: number, speed: number, calm: boolean) {
    const nova = this.nova;
    const moving = speed > 0.3;
    nova.wings.forEach((wing, index) => {
      const side = index < 2 ? -1 : 1;
      const lower = index % 2;
      const flap = calm
        ? 0
        : Math.sin(t * (moving ? 26 : 7) + lower * 0.6) * (moving ? 0.55 : 0.18);
      wing.rotation.y = side * (0.5 + flap);
    });
    nova.body.position.y = calm ? 0 : Math.sin(t * 2.1) * 0.02;
    nova.body.rotation.z = calm ? 0 : clamp((this.novaX - this.lastNovaX) * -1.5, -0.12, 0.12);

    // A golden spin, a shrug at a bounce, a cheer for a finished constellation.
    const spin = t - this.goldenAt;
    nova.body.rotation.y = !calm && spin < 0.8 ? Math.PI * 2 * easeOut(spin / 0.8) : 0;
    // A catch: Nova dips under the star's weight and springs back up.
    const caught = t - this.catchAt;
    const give = !calm && caught < 0.7 ? Math.exp(-caught * 6) * Math.sin(caught * 16) * 0.09 : 0;
    nova.body.scale.set(1 + give, 1 - give, 1 + give);
    // The thud throws her up; then she bends over the dizzy star.
    const thud = t - this.crash.hitAt;
    const startled = !calm && thud < 0.6 ? Math.sin((thud / 0.6) * Math.PI) : 0;
    nova.body.position.y += startled * 0.2;
    const shrug = t - this.shrugAt;
    const shrugging = shrug < 0.8 ? Math.sin((shrug / 0.8) * Math.PI) : 0;
    nova.head.rotation.z = shrugging * 0.25 + this.crash.dark * 0.16;
    nova.head.rotation.x = this.crash.dark * 0.28;
    nova.body.rotation.x = shrugging * -0.08;
    const cheer = t - this.cheerAt;
    const cheering = cheer < 1.4;
    if (cheering && !calm)
      nova.body.position.y += Math.abs(Math.sin((cheer / 1.4) * Math.PI * 3)) * 0.18;
    nova.arms[0].rotation.z = cheering ? -2.7 : -0.25 - Math.max(shrugging * 1.1, startled * 2);

    // The lantern glows brighter as the star comes down, flares at a catch, dims at a bounce.
    const near = frame.kind === 'place' && frame.phase === 'falling' ? this.fallShown : 0.4;
    const flare = Math.max(0, 1 - (t - this.flareAt) / 0.7);
    const dim = t - this.dimAt < 0.7 ? 0.25 + 0.75 * ((t - this.dimAt) / 0.7) : 1;
    const glow = (1.1 + 1.6 * near + 4 * flare) * dim;
    nova.lantern.emissiveIntensity = glow;
    // The small net is a smaller hoop; it swaps with a quick shrink.
    const net = calm
      ? frame.small
        ? SMALL_HOOP
        : 1
      : approach(nova.net.scale.x, frame.small ? SMALL_HOOP : 1, 9, dt);
    nova.net.scale.setScalar(net);
    // It keeps to the pole on its right.
    nova.net.position.x = HOOP_RADIUS * (1 - net);
    nova.hoopMaterial.emissiveIntensity = 0.5 + 1.2 * flare + (frame.comet ? 0.4 : 0);
    nova.light.intensity = glow * 1.6;
    (this.marker.material as MeshBasicMaterial).opacity = 0.45 + 0.25 * near * dim;

    // The comet tail streams from the lantern while the streak lasts.
    this.comet.visible = frame.comet;
    if (frame.comet) {
      const material = this.comet.material as MeshBasicMaterial;
      material.opacity = calm ? 0.85 : 0.7 + 0.3 * Math.sin(t * 6);
      const lean = clamp((this.novaX - this.lastNovaX) * 8, -0.5, 0.5);
      this.comet.rotation.z = 0.95 + lean;
      if (!calm && t - this.cometSparkAt > 0.07) {
        this.cometSparkAt = t;
        this.hoop(this.hoopPosition);
        this.tint.setHSL((t * 0.6) % 1, 0.9, 0.7);
        this.spark(
          this.hoopPosition.x,
          this.hoopPosition.y - 0.2 * this.novaScale,
          this.hoopPosition.z + 0.05,
          -0.9 * this.novaScale - lean,
          0.5 * this.novaScale,
          0,
          0.8,
          this.starD * 0.28,
          this.tint,
        );
      }
    }
  }

  private updateStars(frame: StarFrame, t: number, dt: number, calm: boolean) {
    const placing = frame.kind === 'place' && frame.phase !== 'complete';
    const star = this.star;
    star.group.visible = placing && !this.hidden.has('star');
    if (placing) {
      const goal = frame.hover ? HOVER : frame.fall;
      this.fallShown = approach(this.fallShown, goal, 3, dt);
      this.starX = approach(this.starX, this.novaX, 1.6, dt);
      const rest = this.restPosition(this.scratch);
      if (frame.hover && !calm) rest.y += Math.sin(t * 1.8) * this.starD * 0.12;
      const { down, late } = this.crash;
      const tagY = rest.y;
      rest.x += Math.sin(t * 47) * this.starD * 0.05 * late;
      rest.y += Math.sin(t * 39) * this.starD * 0.04 * late;
      if (down) this.sitDown(rest, down, t, calm);
      const age = t - this.bounceAt;
      if (age < BOUNCE_IN + BOUNCE_OUT) {
        const rim = this.hoop(this.scratch2);
        rim.y += this.starD * 0.35;
        rim.z = STAR_Z;
        let w: number;
        let lift = 0;
        if (age < BOUNCE_IN) {
          const p = age / BOUNCE_IN;
          w = p * p;
        } else {
          const p = (age - BOUNCE_IN) / BOUNCE_OUT;
          w = 1 - easeOut(p);
          lift = Math.sin(p * Math.PI) * this.starD * 1.2;
          if (!this.puffed) {
            this.puffed = true;
            this.puff(rim, 6);
            this.ring(rim, '#c9c6f2', this.starD * 0.45, 1.6, 0.5, 0.55, false);
          }
        }
        rest.lerp(rim, w);
        rest.y += lift;
      }
      star.group.position.copy(rest);
      // A miss greys the star a little and squashes it on the rim; it brightens as it rises.
      const missed = t - this.bounceAt;
      const grey =
        missed < 0
          ? 0
          : missed < BOUNCE_IN
            ? missed / BOUNCE_IN
            : Math.max(0, 1 - (missed - BOUNCE_IN) / (BOUNCE_OUT + 0.4));
      star.sprite.material.color.lerpColors(
        this.starWhite,
        this.missBlue,
        Math.max(grey * 0.8, down * 0.45),
      );
      const hit = t - this.crash.hitAt;
      const squash = calm
        ? 0
        : Math.exp(-(((missed - BOUNCE_IN) / 0.1) ** 2)) * 0.26 + Math.exp(-hit * 7) * 0.42;
      const wide = this.starD * lerp(1, SEATED, down);
      star.sprite.scale.set(wide * (1 + squash), wide * (1 - squash), 1);
      // Keep the number fully on screen when Nova stands near either end of the bridge.
      const half = this.width / 2 / this.ppu;
      const room = half - (this.labelH * (320 / 144)) / 2 - 28 / this.ppu;
      if (this.beside) {
        const off = this.starD * 0.55 + (this.labelH * (320 / 144)) / 2;
        star.tag.position.set(rest.x + off > room ? -off : off, 0, 0.05);
      } else star.tag.position.x = Math.max(-room - rest.x, Math.min(room - rest.x, 0));
      // Its number stays up over the net: on the bridge it would cover posts.
      const above = this.beside ? 0 : this.starD * 0.42 + this.labelH * 0.55;
      star.tag.position.y = above + (tagY - rest.y) * down;
      const pop = t - this.bornAt;
      star.group.scale.setScalar(pop < 0.45 ? Math.max(0.001, easeOutBack(pop / 0.45)) : 1);
      star.sprite.material.rotation = calm ? 0 : down ? Math.sin(t * 2.4) * 0.2 : t * 0.6;
      if (!frame.hover)
        this.crash.glow(star.group.position, this.starD, this.fallShown, dt, t, calm);
      this.shapeTrail(star, frame.stardust, frame.finale, calm, t, frame.low);
    }

    // A landed star glows on the walkway, waiting for its number.
    this.landed.visible =
      frame.kind === 'landed' && !this.hidden.has('landed') && frame.landed.length > 0;
    if (this.landed.visible) {
      this.landed.position.set(
        this.alignX(this.atX(frame.landed[0]), this.starD * 0.32, 0.2),
        this.starD * 0.32,
        0.2,
      );
      this.landed.scale.setScalar(this.starD * 0.85 * (calm ? 1 : 1 + Math.sin(t * 3) * 0.08));
      const { late, down } = this.crash;
      const hop = t - this.crash.hitAt;
      this.landed.position.x += Math.sin(t * 47) * this.starD * 0.05 * late;
      if (!calm && hop < 0.7)
        this.landed.position.y += Math.abs(Math.sin(hop * 9)) * Math.exp(-hop * 4) * this.starD;
      this.landed.material.color.lerpColors(this.starWhite, this.missBlue, down * 0.45);
    }

    // A pair hovers side by side over the middle, then drops onto its two spots.
    const comparing = frame.kind === 'compare';
    const gap = Math.max(this.labelH * (320 / 144) * 1.25, this.starD * 1.8);
    const wobble = calm ? 0 : shake(t, this.bounceAt, 0.6, this.starD * 0.25);
    this.pair.forEach((view, index) => {
      view.group.visible = comparing && !this.hidden.has(index as 0 | 1);
      if (!comparing) return;
      const hoverY =
        lerp(this.yBottom, this.yTop, 1 - HOVER) +
        (calm ? 0 : Math.sin(t * 1.8 + index) * this.starD * 0.1);
      const x = (index ? 1 : -1) * (gap / 2);
      const drop = this.dropAt > this.bornAt ? (t - this.dropAt) / DROP : 0;
      if (drop > 0 && frame.landed.length === 2) {
        const p = Math.min(1, drop);
        view.group.position.set(
          lerp(x, this.alignX(this.atX(frame.landed[index]), 0, STAR_Z), smooth(p)),
          lerp(hoverY, this.starD * 0.35, p * p),
          STAR_Z,
        );
      } else {
        // Out of dust, both sag a little where they hang, dizzy.
        const { late, down } = this.crash;
        const jolt = Math.sin(t * 47 + index) * this.starD * 0.05 * late;
        view.group.position.set(
          x + wobble * (index ? 1 : -1) + jolt,
          hoverY - down * this.starD * 0.4,
          STAR_Z,
        );
      }
      view.group.scale.setScalar(
        Math.min(1, Math.max(0.001, easeOutBack((t - this.bornAt) / 0.45))),
      );
      view.sprite.material.map = this.tex.star;
      view.sprite.material.color.lerpColors(
        this.starWhite,
        this.missBlue,
        this.crash.down * (this.dropAt > this.bornAt ? 0 : 0.45),
      );
      view.sprite.material.rotation = calm || this.crash.down ? 0 : t * 0.5 + index;
      this.shapeTrail(view, frame.stardust, false, calm, t);
    });
    this.dizzySpots(frame, t, calm);
  }

  /** On the walkway at Nova's feet: it bounces, sits, and hops along when she walks on. */
  private sitDown(rest: Vector3, down: number, t: number, calm: boolean) {
    const floor = this.starD * 0.58;
    rest.y = lerp(rest.y, floor, down);
    rest.z = lerp(rest.z, STAR_Z + 0.1, down);
    if (down < 1 || calm) return;
    const since = t - this.crash.hitAt;
    if (since < 1) rest.y += Math.abs(Math.sin(since * 8)) * Math.exp(-since * 4) * this.starD;
    const behind = clamp01(Math.abs(this.novaX - this.starX) * 1.5);
    rest.y += Math.abs(Math.sin(t * 9)) * behind * this.starD * 0.4;
  }

  /** The thud itself, once per star, and the little stars circling over whoever fell. */
  private dizzySpots(frame: StarFrame, t: number, calm: boolean) {
    const { spots, crash } = this;
    spots.length = 0;
    if (frame.kind === 'place') spots.push(this.star.group.position);
    else if (frame.kind === 'landed') spots.push(this.landed.position);
    else for (const view of this.pair) spots.push(view.group.position);
    if (crash.lands(t) && !calm) {
      if (frame.kind === 'compare') for (const at of spots) this.puff(at, 6);
      else crash.thud(spots[0]!, this.starD);
    }
    const size = this.starD * (frame.kind === 'place' ? SEATED : 1);
    crash.settle(spots, frame.kind !== 'compare', size, t, calm);
  }

  private shapeTrail(
    view: StarView,
    stardust: number,
    finale: boolean,
    calm: boolean,
    t: number,
    low = false,
  ) {
    const share = clamp(stardust, 0, 1);
    view.trail.visible = share > 0.01;
    const longest = this.starD * (finale ? 5 : 3.2);
    view.trail.scale.set(this.starD * (finale ? 0.7 : 0.55), Math.max(0.001, longest * share), 1);
    view.trail.rotation.z = finale ? 0.55 : 0.12;
    // Nearly spent, the trail sputters: two slow waves out of step, never a hard blink.
    const flicker = calm
      ? 1
      : low
        ? 0.65 + 0.2 * Math.sin(t * 8) + 0.15 * Math.sin(t * 5.3)
        : 0.9 + 0.1 * Math.sin(t * 9);
    (view.trail.material as MeshBasicMaterial).opacity = (0.25 + 0.75 * share) * flicker;
  }

  private updateFlyers(t: number, calm: boolean) {
    const hoop = this.hoop(this.hoopPosition);
    for (let index = this.flyers.length - 1; index >= 0; index--) {
      const flyer = this.flyers[index];
      const age = t - flyer.start;
      if (age < 0) continue;
      if (!flyer.started) {
        flyer.started = true;
        flyer.onStart?.();
      }
      const swoop = flyer.swoop ? SWOOP : 0;
      const sprite = flyer.sprite;
      if (age < swoop) {
        const p = smooth(age / swoop);
        sprite.position.lerpVectors(flyer.from, hoop, p);
        continue;
      }
      if (!flyer.burst) {
        flyer.burst = true;
        const at = flyer.swoop ? hoop : flyer.from;
        this.burst(at, flyer.golden);
        this.pointsLabel(at, flyer.gain);
        this.flareAt = t;
        this.catchAt = t;
        if (flyer.golden) this.goldenAt = t;
        if (flyer.swoop) sprite.position.copy(hoop);
      }
      const rest = age - swoop;
      if (rest < REST) {
        // Anticipation: the star sits in the net and gathers itself before it leaps.
        const k = rest / REST;
        sprite.scale.set(
          this.starD * (1 + 0.18 * Math.sin(k * Math.PI)),
          this.starD * (1 + 0.18 * Math.sin(k * Math.PI) - 0.14 * k * k),
          1,
        );
        continue;
      }
      const sky = this.main;
      if (!sky) {
        this.removeFlyer(flyer);
        continue;
      }
      const p = Math.min(1, (rest - REST) / ARC);
      sky.pointWorld(flyer.point, this.scratch2);
      const start = flyer.swoop ? hoop : flyer.from;
      const eased = smooth(p);
      this.scratch.copy(sprite.position);
      sprite.position.lerpVectors(start, this.scratch2, eased);
      sprite.position.y += Math.sin(p * Math.PI) * this.starD * 1.5;
      // Stretched along its flight at the start, round again as it arrives.
      const size = lerp(this.starD, this.mainDot * 1.4, eased);
      const stretch = p < 0.5 ? 1 + 0.35 * Math.sin(p * 2 * Math.PI) : 1;
      sprite.scale.set(size / Math.sqrt(stretch), size * stretch, 1);
      sprite.material.rotation = calm ? 0 : p * Math.PI * 2;
      // A trail of glitter behind it, fewer sparks under calm motion.
      const moved = sprite.position.distanceTo(this.scratch);
      const spawns = p < 1 ? (calm ? 1 : 3) : 0;
      for (let n = 0; n < spawns && moved > 0; n++) {
        const f = n / spawns;
        const wobble = Math.sin(t * 40 + n * 2.1);
        this.sparkColor.set(TRAIL_SPARKS[(flyer.point + n + Math.floor(t * 20)) % 4]);
        this.spark(
          lerp(this.scratch.x, sprite.position.x, f) + wobble * size * 0.12,
          lerp(this.scratch.y, sprite.position.y, f) - wobble * size * 0.08,
          lerp(this.scratch.z, sprite.position.z, f),
          wobble * size * 0.4,
          -size * 0.3,
          0,
          0.55 + 0.25 * f,
          size * (0.42 - 0.1 * f),
          this.sparkColor,
          0.95,
          -0.8,
        );
      }
      if (p >= 1) {
        this.removeFlyer(flyer);
        this.landPop(this.scratch2, flyer.golden);
      }
    }
  }

  private removeFlyer(flyer: Flyer) {
    this.flyers.splice(this.flyers.indexOf(flyer), 1);
    flyer.sprite.removeFromParent();
    flyer.sprite.material.dispose();
  }

  /** A little pop where a star clicks into its constellation: a flash and a ring of glints. */
  private landPop(at: Vector3, golden: boolean) {
    const dot = this.mainDot;
    this.flash(at, golden ? '#ffe680' : '#ffffff', dot * 3.2, 0.5);
    const colors = golden ? GOLD_SPARKS : TRAIL_SPARKS;
    for (let index = 0; index < 10; index++) {
      const angle = (index / 10) * Math.PI * 2;
      this.sparkColor.set(colors[index % colors.length]);
      this.spark(
        at.x,
        at.y,
        at.z + 0.05,
        Math.cos(angle) * dot * 3.2,
        Math.sin(angle) * dot * 3.2,
        0,
        0.55,
        dot * 0.7,
        this.sparkColor,
        1,
        -0.7,
        0,
        3,
      );
    }
  }

  private updateSky(frame: StarFrame, t: number, calm: boolean) {
    const sky = this.main;
    if (!sky) return;
    const pending = this.flyers.length;
    const lit = Math.max(0, frame.lit - pending);
    const complete = frame.complete && pending === 0;
    if (this.completePending && pending === 0) {
      this.completePending = false;
      this.cheerAt = t;
      this.revealSparkle = t;
    }
    sky.sync(lit, complete, t, !this.mainFresh);
    this.mainFresh = false;
    sky.update(t, calm);
    for (const other of this.collection) other.update(t, calm);
    // Stardust drifts up from the finished picture for a moment, unless motion is calm.
    const age = t - this.revealSparkle;
    if (!calm && age > 0.6 && age < 2.4 && t - this.revealSparkAt > 0.05) {
      this.revealSparkAt = t;
      const index = Math.floor(t * 37) % CATCH_SPARKS.length;
      sky.pointWorld(Math.floor(t * 53) % sky.count, this.scratch2);
      this.sparkColor.set(CATCH_SPARKS[index]);
      this.spark(
        this.scratch2.x,
        this.scratch2.y,
        this.scratch2.z + 0.05,
        0,
        this.mainDot * 1.5,
        0,
        1.1,
        this.mainDot * 0.8,
        this.sparkColor,
        0.9,
        -0.6,
      );
    }
  }

  private updateParticles(t: number, dt: number) {
    const particles = this.particles;
    for (let index = particles.length - 1; index >= 0; index--) {
      const particle = particles[index];
      const age = t - particle.born;
      if (age > particle.life) {
        this.freeParticle(particle);
        particles.splice(index, 1);
        continue;
      }
      const p = age / particle.life;
      particle.velocity.y -= particle.fall * dt;
      particle.object.position.addScaledVector(particle.velocity, dt);
      const scale = particle.size * Math.max(0.05, 1 + particle.grow * p);
      if (particle.texture) particle.object.scale.set(scale * 2, scale, 1);
      else particle.object.scale.setScalar(scale);
      if (
        particle.material instanceof SpriteMaterial &&
        particle.texture === undefined &&
        particle.grow > 2
      )
        particle.material.rotation = age * 1.5;
      particle.material.opacity = particle.opacity * (p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4);
    }
  }

  /** Rings share one geometry; everything else a particle owns goes with it. */
  private freeParticle(particle: Particle) {
    particle.object.removeFromParent();
    particle.material.dispose();
    particle.texture?.dispose();
  }

  override dispose() {
    for (let index = this.flyers.length - 1; index >= 0; index--)
      this.removeFlyer(this.flyers[index]);
    for (const particle of this.particles) this.freeParticle(particle);
    this.particles.length = 0;
    this.main?.dispose();
    for (const sky of this.collection) sky.dispose();
    this.night.dispose();
    this.crash.dispose();
    this.props.dispose();
    this.face.dispose();
    this.sparks.dispose();
    for (const label of this.postLabels) label.texture.dispose();
    for (const view of [this.star, ...this.pair]) view.label.texture.dispose();
    for (const geometry of [
      this.postGeometry,
      this.endGeometry,
      this.lampGeometry,
      this.notchGeometry,
      this.ringGeometry,
    ])
      geometry.dispose();
    for (const material of [
      this.stone,
      this.postMaterial,
      this.ghostMaterial,
      this.lampMaterial,
      this.notchMaterial,
    ])
      material.dispose();
    for (const texture of Object.values(this.tex)) texture.dispose();
    this.pictureTex.beam.dispose();
    this.pictureTex.soft.dispose();
    this.sky.dispose();
    super.dispose();
  }
}

/** The night sky, darkest at the top and a deep violet blue near the hills. */
function skyGradient(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#060a24');
  g.addColorStop(0.45, '#141d55');
  g.addColorStop(0.78, '#2b2c7a');
  g.addColorStop(1, '#1a1c4e');
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The meadow below the bridge: dark blue-green, a touch lighter where it meets the hills. */
function meadowGradient(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#24456a');
  g.addColorStop(0.3, '#1b3656');
  g.addColorStop(1, '#0f1e38');
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 128);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Rolling hills in ndc-like units, their tops a little above the bridge's walkway (y = 0). */
function hillGeometry(): ShapeGeometry {
  const shape = new Shape();
  shape.moveTo(-1.2, -0.3);
  const tops = [0.1, 0.2, 0.12, 0.26, 0.08, 0.18, 0.24, 0.1, 0.16];
  tops.forEach((top, index) => {
    const x = -1.2 + (2.4 * (index + 0.5)) / tops.length;
    const prev = -1.2 + (2.4 * index) / tops.length;
    shape.quadraticCurveTo((prev + x) / 2, top + 0.04, x, top);
  });
  shape.lineTo(1.2, -0.3);
  shape.closePath();
  return new ShapeGeometry(shape, 12);
}
