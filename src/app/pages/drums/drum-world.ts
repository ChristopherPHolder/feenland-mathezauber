import {
  CanvasTexture,
  Color,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  PointLight,
  QuadraticBezierCurve3,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three';
import { TextLabel } from '../../shared/three/labels';
import { approach, clamp01, EventCounter, squashStretch } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import {
  CAP_COLORS,
  capColor,
  DrumFrame,
  HitGrade,
  MAX_LAYERS,
  stepFrom,
  stepLabel,
} from './drum-frame';
import { bandStage } from './drum-band';
import { BandExtras, buildExtras } from './drum-extras';
import { DrumForest } from './drum-forest';
import {
  beatCount,
  beatPhase,
  bounceSquash,
  capWobble,
  hitSquash,
  missSquash,
  nod,
} from './drum-groove';
import {
  Band,
  BAND_HEIGHT,
  BAND_WIDTH,
  buildBand,
  buildPom,
  Groove,
  MushroomKit,
  MushroomView,
  Pom,
  SKIN_Y,
  SkinRipple,
} from './drum-models';

/** Distance between mushrooms along the path. */
const SPACING = 2.7;
/** The drum skin is tipped toward the camera by this much (see MushroomKit). */
const HEAD_TILT = 0.2;
/** Mushrooms kept built behind and ahead of Pom. */
const BEHIND = 3;
const AHEAD = 7;
const RING_SEGMENTS = 64;
const SKY = new Color('#1d1946');
const SKY_LIT = new Color('#3a3478');
const RING_EARLY = new Color('#5ff0d8');
const RING_LATE = new Color('#ff7ab8');
/** How long the finale celebration runs before it settles, in seconds. */
const PARTY_SECONDS = 3.4;
/** How hard a drum hit squashes its mushroom, by grade. */
const HIT_STRENGTH: Record<HitGrade | 'land', number> = { perfect: 0.34, good: 0.2, land: 0.12 };
/** How far the band stands up off the bottom edge, in band units, to show the front row. */
const EXTRAS_LIFT = 0.28;
/** How far the view drops for a wide band, as a share of the camera's distance. */
const BAND_ROOM = 0.34;
/** Rings of light spreading over a drum skin, reused in turn. */
const RINGS = 5;
const NOTE_COLORS = ['#ffe27a', '#ff9ad0', '#8ff5e4', '#c9b2ff'];

/** A little white quaver for the notes that puff out of a perfect hit. */
function noteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#ffffff';
    context.shadowColor = 'rgba(255,255,255,0.9)';
    context.shadowBlur = 6;
    context.beginPath();
    context.ellipse(24, 46, 11, 8, -0.4, 0, Math.PI * 2);
    context.fill();
    context.fillRect(32, 12, 5, 34);
    context.beginPath();
    context.moveTo(37, 12);
    context.quadraticCurveTo(52, 20, 48, 34);
    context.quadraticCurveTo(46, 24, 37, 22);
    context.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Where mushroom `index` stands: a gentle S curve walking away from the camera. */
export function pathPoint(index: number) {
  return {
    x: Math.sin(index * 0.55) * 2,
    z: -index * SPACING,
    height: 1.25 + 0.3 * Math.sin(index * 1.7 + 0.6),
    lean: 0.05 * Math.sin(index * 2.1),
  };
}

/** The middle of mushroom `index`'s drum skin, where Pom's feet go. */
export function skinTop(index: number, target = new Vector3()) {
  const p = pathPoint(index);
  return target.set(
    p.x - Math.sin(p.lean) * p.height,
    p.height + SKIN_Y * Math.cos(HEAD_TILT),
    p.z + SKIN_Y * Math.sin(HEAD_TILT),
  );
}

/**
 * Where Pom stands on mushroom `index`: on the far left of the drum skin, so the number he is
 * standing on stays readable in front of him and the "?" ahead stays clear of his spines.
 */
export function standSpot(index: number, target = new Vector3()) {
  return skinTop(index, target).add(STAND_OFFSET);
}
const STAND_OFFSET = new Vector3(-0.32, 0.13, -0.5);

/** How far into the current beat we are, 0 on the beat, as a sharp hit that dies away. */
export function beatPulse(now: number, origin: number, period: number) {
  if (period <= 0) return 0;
  return Math.exp(-beatPhase(now, origin, period) * 7);
}

interface View {
  readonly mushroom: MushroomView;
  readonly index: number;
  /** Game-clock times of the last wrong tap on it and the last drum hit on it. */
  squishAt: number;
  hitAt: number;
  hitStrength: number;
  /** Its height right now as a share of its resting height, so Pom rides its bounce. */
  stretch: number;
  /** How wide its cap is: a little jump lands on a smaller one. */
  readonly size: number;
}

interface Ring {
  readonly mesh: Mesh<RingGeometry, MeshBasicMaterial>;
  born: number;
  life: number;
  grow: number;
  opacity: number;
}

interface Arc {
  readonly group: Group;
  readonly tube: Mesh<TubeGeometry, MeshBasicMaterial>;
  readonly sprite: Sprite;
  readonly label: TextLabel;
  readonly born: number;
  readonly key: string;
  readonly to: number;
}

/**
 * The mushroom drums in 3D: a twilight forest where giant drum-mushrooms wind away along an S
 * path. The whole forest grooves on the game clock: every mushroom bounces on the beat with its
 * cap wobbling after, the glowing toadstools pulse, the grass sways and the band on its log nods
 * along, layer by layer. Pom the hedgehog bounces from cap to cap; each landing rings the drum
 * skin and a perfect hit bursts gold with notes, a late one more softly. A wrong tap gives a
 * soft, kind thud. At the end the band leaps up and the forest lights up. It draws the game's
 * frame and never decides anything.
 */
export class DrumWorld extends Stage implements StateWorld<DrumFrame> {
  private frame?: DrumFrame;
  private round = -1;
  private readonly kit = new MushroomKit();
  private readonly ripple = new SkinRipple();
  private readonly forest: DrumForest;
  private readonly views = new Map<number, View>();
  private readonly pom: Pom;
  private readonly band: Band;
  /** Friends who joined the band as levels were finished; they stand with it on the log. */
  private readonly extras: BandExtras;
  private readonly bandHome = new Vector3();
  private bandScale = 1;
  private bandStage = 0;
  private readonly dizzy = new Group();
  private readonly pomLight = new PointLight('#ffd9a0', 7, 9);
  private readonly ringTrack: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly ringFill: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly ground: Mesh;
  private readonly moon: Mesh;
  private readonly sparks = new ParticleBurst({ glow: true, size: 0.34, capacity: 160 });
  private readonly notes = new ParticleBurst({
    size: 1.25,
    capacity: 48,
    gravity: 0.6,
    drag: 1.6,
  });
  private readonly puffs = new ParticleBurst({
    size: 0.5,
    capacity: 48,
    gravity: 0.5,
    drag: 2.4,
  });
  private readonly rings: Ring[] = [];
  private readonly ringShape = new RingGeometry(0.78, 0.92, 40);
  private readonly sparkShape = new OctahedronGeometry(0.08);
  private nextRing = 0;
  private arcs: Arc[] = [];
  private hintArc: Arc | null = null;
  private readonly hits = new EventCounter();
  private readonly bonks = new EventCounter();
  private pendingHit: HitGrade | null = null;
  /** The mushroom Pom last landed on, so each landing plays once. */
  private landedOn = -1;
  /** Game-clock times of Pom's last landing and last bonk. */
  private landedAt = -10;
  private bonkedAt = -10;
  /** The hop Pom is on or last took, so his landing is timed by the clock, not the frame. */
  private lastHop: { to: number; end: number } | null = null;
  /** Scene time the finale began, or −1. */
  private partyFrom = -1;
  private nextBurst = 0;
  /** How much the forest moves with the beat: eases in and out as the music grooves or holds. */
  private level = 0;
  private yaw = Math.PI / 2;
  private side = 1;
  private full = 0;
  private distance = 8;
  private readonly focus = new Vector3();
  private readonly pomSpot = new Vector3();
  private readonly scratch = new Vector3();
  private readonly scratch2 = new Vector3();
  private readonly tint = new Color();
  private readonly groove: { -readonly [K in keyof Groove]: Groove[K] } = {
    t: 0,
    dt: 0,
    phase: 0,
    count: 0,
    pulse: 0,
    level: 0,
    calm: false,
    party: -1,
  };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#1d1946', fov: 44 });
    this.scene.fog = new Fog(SKY.clone(), 13, 44);
    this.sun.color.set('#c9d4ff');
    this.sun.intensity = 1.5;
    this.fill.color.set('#8c80d8');
    this.fill.intensity = 1.35;
    this.camera.far = 120;

    this.ground = new Mesh(
      new PlaneGeometry(140, 140),
      new MeshStandardMaterial({ color: '#1f2a3c', roughness: 1 }),
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.moon = new Mesh(
      new SphereGeometry(3, 24, 16),
      new MeshBasicMaterial({ color: '#fff4cf', fog: false }),
    );
    this.scene.add(this.ground, this.moon);
    this.forest = new DrumForest(this.scene);

    this.pom = buildPom();
    this.pom.group.scale.setScalar(0.95);
    this.pom.group.add(this.pomLight);
    this.pomLight.position.set(0, 2.2, 1.2);
    const starMaterial = new MeshBasicMaterial({ color: '#ffe066' });
    for (let index = 0; index < 3; index++) {
      const star = new Mesh(this.sparkShape, starMaterial);
      this.dizzy.add(star);
    }
    this.dizzy.position.y = 0.95;
    this.dizzy.visible = false;
    this.pom.group.add(this.dizzy);
    this.scene.add(this.pom.group);

    this.ringTrack = new Mesh(
      new RingGeometry(0.86, 1.0, RING_SEGMENTS, 1, Math.PI / 2, Math.PI * 2),
      new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25 }),
    );
    this.ringFill = new Mesh(
      new RingGeometry(0.86, 1.0, RING_SEGMENTS, 1, Math.PI / 2, Math.PI * 2),
      new MeshBasicMaterial({ color: RING_EARLY.clone(), transparent: true, opacity: 0.95 }),
    );
    for (const ring of [this.ringTrack, this.ringFill]) {
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = SKIN_Y + 0.03;
      ring.visible = false;
    }

    // Rings of light for drum hits, reused in turn.
    for (let index = 0; index < RINGS; index++) {
      const mesh = new Mesh(
        this.ringShape,
        new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
      );
      mesh.rotation.x = -Math.PI / 2 + HEAD_TILT;
      mesh.visible = false;
      this.rings.push({ mesh, born: -10, life: 0.6, grow: 1, opacity: 0 });
      this.scene.add(mesh);
    }
    this.notes.material.map?.dispose();
    this.notes.material.map = noteTexture();
    this.puffs.material.opacity = 0.55;
    this.scene.add(this.sparks, this.notes, this.puffs);

    // The band rides with the camera, standing in the lower left corner of the view.
    this.band = buildBand();
    this.band.group.rotation.x = 0.22;
    this.extras = buildExtras();
    this.band.group.add(this.extras.group);
    this.camera.add(this.band.group);
    this.scene.add(this.camera);
  }

  setState(frame: DrumFrame) {
    this.frame = frame;
    if (frame.round !== this.round) this.rebuild(frame);
    if (this.hits.take(frame.hits) > 0) this.pendingHit = frame.grade;
    if (this.bonks.take(frame.bonks) > 0) this.bonk(frame);
    this.syncViews(frame);
    this.syncHint(frame);
    this.draw();
  }

  protected override layout(aspect: number) {
    // On all but wide boards Pom shrinks a little, so his spines leave his own number readable.
    this.pom.group.scale.setScalar(aspect < 1.4 ? 0.78 : 0.95);
    // Narrow boards pull back and widen the view so the path's sway and the next mushrooms fit.
    const narrow = aspect < 1.25 ? 1.25 / aspect : 1;
    this.camera.fov = 44 + Math.min(12, (narrow - 1) * 10);
    this.distance = 8.6 * narrow ** 0.7;
    super.layout(aspect);
    // Fit the band into the lower left corner at a set depth in front of the camera. On upright
    // boards it is a stage along the whole foot, so the musicians are big enough to see them play.
    const depth = 5;
    const viewHeight = 2 * Math.tan((this.camera.fov * Math.PI) / 360) * depth;
    const viewWidth = viewHeight * aspect;
    const stage = bandStage(aspect);
    this.bandStage = stage;
    const scale = Math.min(
      ((0.4 + 0.46 * stage) * viewWidth) / BAND_WIDTH,
      ((0.24 + 0.08 * stage) * viewHeight) / BAND_HEIGHT,
    );
    this.bandScale = scale;
    this.band.group.scale.setScalar(scale);
    // Lifted a little, so the extras on the moss in front of the log stay inside the board.
    this.bandHome.set(
      (-viewWidth / 2 + (BAND_WIDTH * scale) / 2 + viewWidth * 0.03) * (1 - stage),
      -viewHeight / 2 + viewHeight * 0.03 + EXTRAS_LIFT * scale,
      -depth,
    );
    this.band.group.position.copy(this.bandHome);
    // Point sizes for the fireflies and spores: device pixels per world unit at one unit away.
    const pixels = this.height * this.renderer.getPixelRatio();
    this.forest.setScale(pixels / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
  }

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame || frame.paused) return;
    const calm = this.calm;
    const now = frame.now();
    const count = frame.mushrooms.length;
    if (!count) return;

    // The beat, read from the game clock: everything that grooves moves to this.
    const grid = frame.groove;
    const phase = grid ? beatPhase(now, grid.origin, grid.period) : 0;
    const beatNo = grid ? beatCount(now, grid.origin, grid.period) : 0;
    const pulse = grid ? Math.exp(-phase * 7) : 0;
    this.level = approach(this.level, grid && !calm ? 1 : 0, 5, dt);
    const level = this.level;
    if (frame.finished && this.partyFrom < 0) this.startParty();
    const party = this.partyFrom >= 0 ? t - this.partyFrom : -1;
    const partying = party >= 0 && party < PARTY_SECONDS;

    // Where Pom is: standing, or on the way from one cap to the next.
    const hop = frame.hop;
    if (hop) this.lastHop = { to: hop.to, end: hop.end };
    const inAir = !!hop && now >= hop.start && now < hop.end;
    const standing = hop && now >= hop.end ? hop.to : hop ? hop.from : frame.at;
    if (standing !== this.landedOn) this.land(frame, standing, now);

    // The mushrooms: a bounce on every beat that ripples away from Pom down the path, the cap
    // tipping after it, plus the squash of a drum hit or a wrong tap.
    const partyWave = partying && !calm ? party * 2.2 : 0;
    for (const view of this.views.values()) {
      const ask = view.index === frame.ask;
      const mushroom = view.mushroom;
      const lag = Math.min(6, Math.abs(view.index - standing)) * 0.018;
      const side = (beatNo + view.index) % 2 === 0 ? 1 : -1;
      let stretch = 1 + bounceSquash(phase - lag) * (ask ? 0.06 : 0.045) * level;
      let wobble = capWobble(phase - lag, side) * 0.08 * level;
      const hitAge = now - view.hitAt;
      const hit = hitSquash(hitAge) * view.hitStrength * (calm ? 0.5 : 1);
      const miss = missSquash(now - view.squishAt) * (calm ? 0.1 : 0.2);
      stretch += hit + miss;
      if (partyWave) {
        const wave = partyWave - view.index * 0.12 + standing * 0.12;
        stretch += bounceSquash(wave) * 0.08;
        wobble += capWobble(wave, side) * 0.1;
      }
      view.stretch = stretch;
      squashStretch(stretch, mushroom.group.scale);
      // The cap and skin give a little more than the stem, then tip after the body.
      squashStretch(1 + (hit + miss) * 0.6, mushroom.head.scale);
      mushroom.head.scale.x *= view.size;
      mushroom.head.scale.z *= view.size;
      mushroom.stem.scale.x = mushroom.stem.scale.z = view.size;
      mushroom.head.rotation.z = wobble;
      const glow = ask ? 0.85 + pulse * 0.7 : 0.5 + pulse * 0.3;
      const flash = hitAge >= 0 && hitAge < 0.5 ? (1 - hitAge / 0.5) * view.hitStrength * 3 : 0;
      mushroom.cap.emissiveIntensity =
        glow + flash + (frame.solo ? 0.25 : 0) + this.full * 0.3 + (partying ? 0.4 : 0);
      if (mushroom.lantern) {
        mushroom.lantern.rotation.y = calm ? 0.6 : t * 1.6;
        mushroom.lantern.position.y = SKIN_Y + 0.55 + (calm ? 0 : Math.sin(t * 2.4) * 0.06);
      }
    }
    this.ripple.update(now - this.landedAt, this.pendingStrength);
    // Pom's lantern light flares with the hit, most for a perfect one.
    const flare = now - this.landedAt;
    this.pomLight.intensity =
      7 + (flare >= 0 && flare < 0.5 ? (1 - flare / 0.5) * this.pendingStrength * 14 : 0);

    let lift = 0;
    let stretch = 0;
    if (inAir && hop) {
      const p = (now - hop.start) / Math.max(0.01, hop.end - hop.start);
      const a = standSpot(hop.from, this.scratch);
      const b = standSpot(hop.to, this.scratch2);
      const height = 1 + 0.12 * a.distanceTo(b);
      this.pomSpot.lerpVectors(a, b, p);
      lift = 4 * height * p * (1 - p);
      stretch = Math.sin(p * Math.PI) * (calm ? 0.04 : 0.12);
    } else {
      standSpot(standing, this.pomSpot);
      // He rides his mushroom's bounce.
      this.pomSpot.y *= this.views.get(standing)?.stretch ?? 1;
    }

    // Which way Pom faces: sideways toward the next cap, so his snout and face show in profile.
    const next = Math.min(count - 1, standing + 1);
    const target = frame.waiting && frame.ask !== null ? frame.ask : inAir && hop ? hop.to : next;
    const dx = skinTop(target, this.scratch).x - skinTop(standing, this.scratch2).x;
    if (Math.abs(dx) > 0.3) this.side = Math.sign(dx);
    let yaw = this.side * (Math.PI / 2 + 0.45);
    if (frame.finished) yaw = 0.35;
    this.yaw = approach(this.yaw, yaw, 8, dt);

    // Waiting for a late answer: Pom creeps to the near edge, leans and drums his paws.
    let lean = 0;
    let wiggle = 0;
    if (frame.waiting && !inAir && frame.ask !== null) {
      const toward = skinTop(frame.ask, this.scratch).sub(skinTop(standing, this.scratch2));
      toward.y = 0;
      this.pomSpot.addScaledVector(toward.normalize(), 0.2);
      lean = 0.22;
      wiggle = calm ? 0 : Math.sin(t * 34) * 0.07;
    }

    // Squash on landing, a crouch just before take-off, a nod on the beat while he stands.
    const landedAge = now - this.landedAt;
    let squash =
      landedAge >= 0 && landedAge < 0.35 ? (calm ? 0.08 : 0.26) * Math.exp(-landedAge * 12) : 0;
    if (hop && now < hop.start && hop.start - now < 0.14)
      squash = Math.max(squash, (1 - (hop.start - now) / 0.14) * (calm ? 0.05 : 0.14));
    const sy = 1 - squash + stretch;
    const sxz = 1 + squash * 0.5 - stretch * 0.4;
    // A soft thud after a wrong tap: he sits back and gives a small shake, no fall.
    const bonkAge = now - this.bonkedAt;
    const dizzy = bonkAge >= 0 && bonkAge < 1.1;
    const sitBack = dizzy ? missSquash(bonkAge) * 0.5 : 0;
    this.pom.group.position.set(this.pomSpot.x, this.pomSpot.y + lift, this.pomSpot.z);
    this.pom.group.rotation.y = this.yaw;
    this.pom.body.scale.set(sxz, sy + sitBack, sxz);
    const groove = !inAir && !frame.waiting ? nod(phase) * 0.09 * level : 0;
    const wobble = dizzy && !calm ? Math.sin(bonkAge * 9) * 0.16 * (1 - bonkAge / 1.1) : 0;
    this.pom.body.rotation.set(lean + groove, 0, wobble + wiggle);
    this.dizzy.visible = dizzy;
    if (dizzy)
      this.dizzy.children.forEach((star, index) => {
        const angle = (calm ? 0 : bonkAge * 4) + (index / 3) * Math.PI * 2;
        star.position.set(
          Math.cos(angle) * 0.34,
          Math.sin(angle * 2) * 0.04,
          Math.sin(angle) * 0.34,
        );
        star.rotation.y = angle;
        star.scale.setScalar(Math.min(1, bonkAge * 6) * (1 - Math.max(0, bonkAge - 0.8) / 0.3));
      });

    // Spines ripple through after a drum hit; the drumsticks come out for the finale.
    const ripple = landedAge >= 0 && landedAge < 0.6 && !calm ? 1 - landedAge / 0.6 : 0;
    this.pom.ripple(ripple, t);
    this.pom.sticks.forEach((stick, index) => {
      stick.visible = frame.finished;
      const beat = frame.finished && !calm ? Math.max(0, Math.sin(t * 26 + index * Math.PI)) : 0;
      stick.rotation.x = 0.9 - beat * 0.7;
    });

    // The countdown ring on the "?" fills up toward the landing.
    const ringOn = frame.ring && frame.ask !== null && this.views.has(frame.ask);
    this.ringTrack.visible = frame.ask !== null && this.views.has(frame.ask);
    this.ringFill.visible = !!ringOn;
    if (ringOn && frame.ring) {
      const share = clamp01(
        (now - frame.ring.start) / Math.max(0.01, frame.ring.end - frame.ring.start),
      );
      this.ringFill.geometry.setDrawRange(0, Math.round(share * RING_SEGMENTS) * 6);
      this.ringFill.material.color.copy(RING_EARLY).lerp(RING_LATE, clamp01((share - 0.6) / 0.4));
    }

    // Arcs: landing flashes fade, the hint arc glows steadily.
    for (let index = this.arcs.length - 1; index >= 0; index--) {
      const arc = this.arcs[index]!;
      // Where the jumps are the pattern, the last few keep their arcs.
      const stays = frame.trail && arc.to > standing - 3;
      const age = stays ? Math.min(0.6, t - arc.born) : t - arc.born;
      if (age > 1.2 || (frame.trail && !stays)) {
        this.disposeArc(arc);
        this.arcs.splice(index, 1);
        continue;
      }
      const fade = 1 - clamp01((age - 0.6) / 0.6);
      arc.tube.material.opacity = 0.9 * fade;
      arc.sprite.material.opacity = fade;
      arc.sprite.scale.set(0.95, 0.63, 1).multiplyScalar(Math.min(1, 0.4 + age * 4));
    }
    if (this.hintArc) {
      const glow = calm ? 0.85 : 0.6 + Math.sin(t * 5) * 0.3;
      this.hintArc.tube.material.opacity = glow;
    }

    // The whole band lights up the forest; the finale lights it most.
    this.full = approach(this.full, frame.layers >= MAX_LAYERS || partying ? 1 : 0, 2, dt);
    (this.scene.background as Color).copy(SKY).lerp(SKY_LIT, this.full * 0.6);
    this.scene.fog?.color.copy(this.scene.background as Color);
    this.fill.intensity = 1.35 + this.full * 0.8;
    const g = this.groove;
    g.t = t;
    g.dt = dt;
    g.phase = phase;
    g.count = beatNo;
    g.pulse = pulse;
    g.level = level;
    g.calm = calm;
    g.party = partying ? party : -1;
    this.band.update(g, frame.layers);
    this.extras.update(g, frame.extras);
    // For the finale the band steps up toward the middle and a little bigger.
    const forward =
      partying && !calm ? Math.min(1, party * 2) * Math.min(1, (PARTY_SECONDS - party) * 2) : 0;
    this.band.group.position.set(
      this.bandHome.x * (1 - forward * 0.35),
      this.bandHome.y,
      this.bandHome.z,
    );
    this.band.group.scale.setScalar(this.bandScale * (1 + forward * 0.15));
    if (partying) this.celebrate(t, party, standing, calm);

    // The camera follows Pom and looks ahead to the next mushrooms.
    const ahead = skinTop(Math.min(count - 1, standing + 2), this.scratch);
    const goal = this.scratch2.copy(this.pomSpot).multiplyScalar(0.7).addScaledVector(ahead, 0.3);
    if (this.focus.lengthSq() === 0) this.focus.copy(goal);
    this.focus.set(
      approach(this.focus.x, goal.x, 3, dt),
      approach(this.focus.y, goal.y, 3, dt),
      approach(this.focus.z, goal.z, 3, dt),
    );
    this.camera.position.set(
      this.focus.x * 0.7,
      this.focus.y + this.distance * 0.86,
      this.focus.z + this.distance * 0.6,
    );
    // Over a wide band the camera looks a little lower, so Pom stands above the musicians.
    const lower = Math.min(1, this.bandStage * 1.6) * BAND_ROOM * this.distance;
    this.camera.lookAt(this.focus.x, this.focus.y - 0.3, this.focus.z - 1.3 + lower);
    this.ground.position.set(this.focus.x, 0, this.focus.z);
    this.moon.position.set(this.focus.x - 14, 26, this.focus.z - 70);

    this.forest.update(
      dt,
      this.focus,
      this.moon.position,
      pulse * (calm ? 0.4 : 1),
      this.full,
      partying ? 1 : 0,
      calm,
    );
    this.moveRings(now);
    this.sparks.update(dt);
    this.notes.update(dt);
    this.puffs.update(dt);
  }

  /** How hard the last landing rang, for the skin ripple. */
  private pendingStrength = 0;

  /** A fresh round: new path, new trees, Pom on his first mushroom, old events forgotten. */
  private rebuild(frame: DrumFrame) {
    this.round = frame.round;
    this.ripple.detach();
    for (const view of [...this.views.values()]) this.release(view);
    for (const arc of this.arcs) this.disposeArc(arc);
    this.arcs = [];
    if (this.hintArc) this.disposeArc(this.hintArc);
    this.hintArc = null;
    this.pendingHit = null;
    this.landedOn = frame.hop ? frame.hop.from : frame.at;
    this.landedAt = -10;
    this.bonkedAt = -10;
    this.lastHop = null;
    this.partyFrom = -1;
    this.focus.set(0, 0, 0);
    for (const ring of this.rings) ring.mesh.visible = false;
    this.sparks.stop();
    this.notes.stop();
    this.puffs.stop();
    this.forest.plant(frame.mushrooms.length, pathPoint);
  }

  /** Keeps mushrooms built only around Pom, with the right number on each skin. */
  private syncViews(frame: DrumFrame) {
    const count = frame.mushrooms.length;
    const around = frame.hop ? Math.max(frame.hop.to, frame.at) : frame.at;
    const first = Math.max(0, Math.min(frame.at, around) - BEHIND);
    const last = Math.min(count - 1, around + AHEAD);
    for (const view of [...this.views.values()])
      if (view.index < first || view.index > last) this.release(view);
    for (let index = first; index <= last; index++) {
      let view = this.views.get(index);
      const mushroom = frame.mushrooms[index];
      if (!view) {
        const p = pathPoint(index);
        const built = this.kit.build(capColor(index, mushroom), p.height, mushroom.fresh, p.lean);
        built.group.position.set(p.x, 0, p.z);
        this.scene.add(built.group);
        if (mushroom.turn) built.group.add(this.kit.sign(p.height));
        view = {
          mushroom: built,
          index,
          squishAt: -10,
          hitAt: -10,
          hitStrength: 0,
          stretch: 1,
          size: mushroom.small ? 0.76 : 1,
        };
        this.views.set(index, view);
      }
      view.mushroom.label.update(this.text(frame, index));
    }
    if (frame.ask !== null) {
      const ask = this.views.get(frame.ask);
      if (ask) ask.mushroom.head.add(this.ringTrack, this.ringFill);
    }
  }

  /** What mushroom `index` shows: its number once given or reached, "?" while asked, else blank. */
  private text(frame: DrumFrame, index: number) {
    const mushroom = frame.mushrooms[index];
    if (index === frame.ask) return '?';
    const reached =
      index <= frame.at ||
      (frame.hop !== null && index === frame.hop.to) ||
      (frame.ask !== null && index < frame.ask);
    return mushroom.given || reached ? mushroom.text : '';
  }

  private release(view: View) {
    if (this.ringTrack.parent === view.mushroom.head) {
      view.mushroom.head.remove(this.ringTrack, this.ringFill);
    }
    if (view.index === this.landedOn) this.ripple.detach();
    this.kit.release(view.mushroom);
    this.views.delete(view.index);
  }

  /**
   * Pom touches down on a drum at game time `now`. The skin ripples and the mushroom squashes and
   * rebounds; a right answer's hit also rings light out over the skin and puffs out sparks and
   * spores, a perfect one gold with notes, a late one smaller and paler.
   */
  private land(frame: DrumFrame, index: number, now: number) {
    const before = this.landedOn;
    this.landedOn = index;
    // The landing belongs to the beat the hop ended on, even if this frame came a little later.
    const at = this.lastHop && this.lastHop.to === index ? Math.min(now, this.lastHop.end) : now;
    this.landedAt = at;
    const grade = this.pendingHit;
    this.pendingHit = null;
    const strength = HIT_STRENGTH[grade ?? 'land'];
    this.pendingStrength = grade === 'perfect' ? 1 : grade === 'good' ? 0.65 : 0.4;
    const view = this.views.get(index);
    if (view) {
      view.hitAt = at;
      view.hitStrength = strength;
      this.ripple.attach(view.mushroom.skin, this.kit.skinRest);
    }
    const top = skinTop(index, this.scratch);
    const calm = this.calm;
    if (grade === 'perfect') {
      this.ring(top, '#ffe27a', 2.8, 0.7, 0, 0.95);
      this.ring(top, '#ffffff', 2.2, 0.6, 0.1, 0.7);
      this.sparks.burst(top, '#ffd23f', calm ? 6 : 18, { speed: 4, spread: 0.4, life: 1 });
      this.sparks.burst(top, '#fff6bf', calm ? 3 : 10, { speed: 2.6, spread: 0.5, life: 0.8 });
      for (let k = 0; k < (calm ? 2 : 5); k++)
        this.notes.burst(top, NOTE_COLORS[k % NOTE_COLORS.length]!, 1, {
          speed: 2.6,
          spread: 0.3,
          life: 1.4,
        });
    } else if (grade === 'good') {
      this.ring(top, '#e6f2ff', 1.9, 0.55, 0, 0.7);
      this.sparks.burst(top, '#d6f7c4', calm ? 3 : 6, { speed: 1.8, spread: 0.4, life: 0.6 });
    } else {
      this.ring(top, '#ffffff', 1.6, 0.5, 0, 0.45);
    }
    const mushroom = frame.mushrooms[index];
    if (mushroom && !mushroom.fresh && mushroom.step !== 0 && before >= 0 && before !== index) {
      const from = stepFrom(index, mushroom);
      const arc = this.arc(from, index, stepLabel(mushroom.step), '#ffd23f', `flash-${index}`);
      this.arcs.push(arc);
    }
  }

  /** A wrong answer: a soft thud. The "?" cap gives gently, a little dust puffs, Pom sits back. */
  private bonk(frame: DrumFrame) {
    const now = frame.now();
    this.bonkedAt = now;
    if (frame.ask === null) return;
    const view = this.views.get(frame.ask);
    if (view) view.squishAt = now;
    const top = skinTop(frame.ask, this.scratch);
    this.puffs.burst(top, '#b9b2d8', this.calm ? 4 : 9, { speed: 0.9, spread: 0.35, life: 1.1 });
  }

  /** The song is over: the band leaps up, the forest lights up and notes fly. */
  private startParty() {
    this.partyFrom = this.elapsed;
    this.nextBurst = 0;
  }

  private celebrate(t: number, party: number, standing: number, calm: boolean) {
    if (party < this.nextBurst) return;
    this.nextBurst = calm ? Infinity : this.nextBurst + 0.42;
    const top = skinTop(standing, this.scratch);
    const color = CAP_COLORS[Math.floor(party * 3) % CAP_COLORS.length]!;
    this.sparks.burst(top, color, calm ? 8 : 14, { speed: 3.6, spread: 0.4, life: 1.1 });
    this.notes.burst(top, NOTE_COLORS[Math.floor(t * 7) % NOTE_COLORS.length]!, calm ? 2 : 3, {
      speed: 2,
      spread: 0.35,
      life: 1.5,
    });
    if (!calm) this.ring(top, color, 2.6, 0.7, 0, 0.8);
  }

  /** Starts a ring of light spreading over a drum skin, `delay` seconds from now. */
  private ring(
    at: Vector3,
    color: string,
    grow: number,
    life: number,
    delay: number,
    opacity: number,
  ) {
    const ring = this.rings[this.nextRing]!;
    this.nextRing = (this.nextRing + 1) % RINGS;
    ring.born = (this.frame?.now() ?? 0) + delay;
    ring.life = life;
    ring.grow = grow;
    ring.opacity = opacity;
    ring.mesh.position.set(at.x, at.y + 0.06, at.z);
    ring.mesh.material.color.set(color);
    ring.mesh.scale.setScalar(0.6);
    ring.mesh.visible = false;
  }

  private moveRings(now: number) {
    for (const ring of this.rings) {
      const age = now - ring.born;
      if (age < 0 || age > ring.life) {
        ring.mesh.visible = false;
        continue;
      }
      const p = age / ring.life;
      ring.mesh.visible = true;
      ring.mesh.scale.setScalar(0.6 + (1 - (1 - p) ** 3) * ring.grow);
      ring.mesh.material.opacity = ring.opacity * (1 - p) * (1 - p);
    }
  }

  private syncHint(frame: DrumFrame) {
    const key =
      frame.stepHint !== null && frame.ask !== null
        ? `${frame.at}-${frame.ask}-${frame.stepHint}`
        : '';
    if ((this.hintArc?.key ?? '') === key) return;
    if (this.hintArc) this.disposeArc(this.hintArc);
    this.hintArc =
      key && frame.stepHint !== null && frame.ask !== null
        ? this.arc(
            stepFrom(frame.ask, frame.mushrooms[frame.ask]),
            frame.ask,
            frame.stepHint,
            '#7ff0ff',
            key,
          )
        : null;
  }

  /** An arc over the path from one cap to another, with the step written above it. */
  private arc(from: number, to: number, text: string, color: string, key: string): Arc {
    const a = skinTop(from, new Vector3());
    const b = skinTop(to, new Vector3());
    const middle = a.clone().lerp(b, 0.5);
    middle.y += 2;
    const curve = new QuadraticBezierCurve3(
      a.clone().setY(a.y + 0.3),
      middle,
      b.clone().setY(b.y + 0.3),
    );
    const tube = new Mesh(
      new TubeGeometry(curve, 28, 0.045, 6),
      new MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false }),
    );
    const label = new TextLabel(text, {
      fill: color === '#ffd23f' ? '#ffd23f' : '#c9fbff',
      border: '#3a2160',
      ink: '#2a1650',
      width: 192,
      height: 128,
      radius: 0.4,
    });
    const sprite = new Sprite(
      new SpriteMaterial({ map: label.texture, transparent: true, depthTest: false }),
    );
    sprite.renderOrder = 10;
    sprite.scale.set(0.95, 0.63, 1);
    sprite.position.copy(curve.getPoint(0.5)).add(new Vector3(0, 0.45, 0));
    const group = new Group();
    group.add(tube, sprite);
    this.scene.add(group);
    return { group, tube, sprite, label, born: this.elapsed, key, to };
  }

  private disposeArc(arc: Arc) {
    arc.group.removeFromParent();
    arc.tube.geometry.dispose();
    arc.tube.material.dispose();
    arc.sprite.material.dispose();
    arc.label.texture.dispose();
  }

  override dispose() {
    this.ripple.dispose();
    for (const view of [...this.views.values()]) this.release(view);
    for (const arc of this.arcs) this.disposeArc(arc);
    if (this.hintArc) this.disposeArc(this.hintArc);
    this.forest.dispose();
    this.kit.dispose();
    for (const ring of this.rings) {
      ring.mesh.removeFromParent();
      ring.mesh.material.dispose();
    }
    this.ringShape.dispose();
    this.sparks.dispose();
    this.notes.dispose();
    this.puffs.dispose();
    super.dispose();
  }
}
