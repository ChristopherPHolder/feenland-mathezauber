import {
  type Color,
  Color as Tint,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
  SphereGeometry,
  type Texture,
  TorusGeometry,
  Vector3,
} from 'three';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import { paint } from './bakery-characters';

/** Smoke starts to leak out from this share of the time gone, and the door to rattle. */
const LEAK_FROM = 0.55;
const RATTLE_FROM = 0.72;
/** How long the bell rings, and how long the smoke rushes out. */
const RING = 2.6;
const RUSH = 1.5;
/** How far the door falls open, in radians. */
const OPEN = 1.12;
const LIGHT_SMOKE = new Tint('#a99c93');
const DARK_SMOKE = new Tint('#4b403b');
const HAZE = new Tint('#7a6c65');
const FRESH = new Tint('#fffaf2');

export interface AlarmState {
  /** The child bakes against the oven timer: the bell hangs on the oven. */
  readonly timed: boolean;
  /** The share of the time gone; at 1 the tray is burnt. */
  readonly gone: number;
}

/**
 * The oven when time runs out: smoke leaks round its rattling door, and at the end the door falls
 * open, dark smoke pours out and spreads under the ceiling and the bell rings. It stays smoky until
 * the tray is right; then the door shuts and the smoke is blown away. All of it happens behind the
 * tray, so no cookie and no number is ever covered.
 */
export class OvenAlarm {
  /** The oven's door: build it into this group, whose origin is the hinge. */
  readonly door = new Group();
  readonly fittings = new Group();
  /** When the tray burnt, or -10. */
  burntAt = -10;
  /** How smoky the bakery is, 0 to 1. */
  murk = 0;
  private readonly bell = new Group();
  private readonly dome = paint('#e0433f', { roughness: 0.35, metalness: 0.2 });
  private readonly clapper = new Group();
  private readonly soot: Mesh;
  private readonly sootInk: MeshBasicMaterial;
  private readonly at = new Vector3();
  private swing = 0;
  private due = 0;
  private haze = 0;

  constructor(
    private readonly fx: ParticleSystem,
    blur: Texture,
  ) {
    const brass = paint('#f1d48a', { metalness: 0.7, roughness: 0.3 });
    const dome = new Mesh(new SphereGeometry(0.27, 24, 14), this.dome);
    dome.scale.z = 0.55;
    const rim = new Mesh(new TorusGeometry(0.27, 0.03, 8, 28), brass);
    const hub = new Mesh(new SphereGeometry(0.06, 12, 8), brass);
    hub.position.z = 0.16;
    const rod = new Mesh(new CylinderGeometry(0.018, 0.018, 0.34, 8), brass);
    rod.position.y = -0.2;
    const ball = new Mesh(new SphereGeometry(0.06, 12, 8), brass);
    ball.position.y = -0.37;
    this.clapper.add(rod, ball);
    this.clapper.position.z = 0.06;
    this.bell.add(this.clapper, dome, rim, hub);
    this.bell.position.set(0, 1, 0.84);
    this.sootInk = new MeshBasicMaterial({
      map: blur,
      color: '#1d120d',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.soot = new Mesh(new PlaneGeometry(2.7, 2.1), this.sootInk);
    this.soot.position.set(0, 0.62, 0.735);
    // What is behind the door: a black mouth, seen only when it falls open.
    const mouth = new Mesh(
      new PlaneGeometry(1.75, 1.15),
      new MeshBasicMaterial({ color: '#150a06' }),
    );
    mouth.position.set(0, -0.25, 0.712);
    this.fittings.add(mouth, this.soot, this.bell);
  }

  /** `ceiling` gives a random spot under the ceiling, and `unit` its size in the world. */
  update(
    state: AlarmState,
    oven: Object3D,
    ceiling: (out: Vector3) => number,
    dt: number,
    t: number,
    calm: boolean,
  ) {
    const over = state.timed && state.gone >= 1;
    if (over !== this.burntAt > -10) {
      this.burntAt = over ? t : -10;
      if (!over && !calm && this.murk > 0.2) this.blowAway(oven, ceiling);
    }
    const age = over ? t - this.burntAt : 100;
    this.murk = calm ? +over : approach(this.murk, +over, over ? 2 : 3.5, dt);
    const fret =
      calm || over || !state.timed ? 0 : clamp01((state.gone - RATTLE_FROM) / (1 - RATTLE_FROM));

    // The door rattles, falls open with a bounce, and shuts again.
    const open = over ? (calm ? 1 : easeOutBack(clamp01(age / 0.45))) : 0;
    this.swing = over ? open * OPEN : approach(this.swing, 0, 14, dt);
    this.door.rotation.x = this.swing + fret * (0.03 + 0.09 * Math.abs(Math.sin(t * 26)));

    this.bell.visible = state.timed;
    const ringing = calm || !over ? fret * 0.25 : age < RING ? 1 : t % 5 < 0.5 ? 0.45 : 0;
    this.bell.rotation.z = Math.sin(t * 41) * 0.3 * ringing;
    this.clapper.rotation.z = Math.sin(t * 41 + 1.4) * 0.8 * ringing;
    this.bell.scale.setScalar(1 + 0.14 * ringing);
    this.dome.emissive.set('#ff2a1a');
    // One soft swell of light every second, never a flash.
    this.dome.emissiveIntensity = over
      ? calm
        ? 0.35
        : 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(t * 5))
      : 0;
    this.sootInk.opacity = 0.75 * this.murk + 0.25 * clamp01((state.gone - 0.5) * 2);
    this.soot.visible = this.sootInk.opacity > 0.01;
    if (calm || !state.timed) return;

    const rate = over
      ? age < RUSH
        ? 34
        : 5
      : state.gone > LEAK_FROM
        ? 2 + 11 * (state.gone - LEAK_FROM)
        : 0;
    this.due += dt * rate;
    while (this.due >= 1) {
      this.due -= 1;
      if (over) this.pour(oven, age < RUSH);
      else this.leak(oven, state.gone);
    }
    if (!over || age < 0.5) return;
    this.haze += dt * 8;
    while (this.haze >= 1) {
      this.haze -= 1;
      const unit = ceiling(this.at);
      this.puff(HAZE, 0.42, 3.4, unit * 1.5, 0.5, (Math.random() - 0.5) * unit * 0.5, 0, 0);
    }
  }

  /** A thread of smoke out of the gap round the door. */
  private leak(oven: Object3D, gone: number) {
    const s = oven.scale.x;
    const side = Math.random();
    this.at.set(
      (side - 0.5) * 1.9,
      side < 0.2 || side > 0.8 ? Math.random() * 0.8 - 0.4 : 0.42,
      0.9,
    );
    oven.localToWorld(this.at);
    const dark = smooth((gone - LEAK_FROM) / (1 - LEAK_FROM));
    this.puff(
      LIGHT_SMOKE,
      0.45 + 0.35 * dark,
      1.3,
      s * (0.45 + 0.35 * dark),
      1.3,
      (Math.random() - 0.5) * s * 0.4,
      s * (0.9 + 0.5 * dark),
      0.2 * s,
      dark * 0.7,
    );
  }

  /** Dark clouds roll out of the open oven and up. */
  private pour(oven: Object3D, rush: boolean) {
    const s = oven.scale.x;
    this.at.set((Math.random() - 0.5) * 1.5, -0.4 + Math.random() * 0.7, 0.95);
    oven.localToWorld(this.at);
    const push = rush ? 1 : 0.35;
    this.puff(
      DARK_SMOKE,
      0.85,
      1.5 + Math.random() * 0.6,
      s * (0.8 + Math.random() * 0.5),
      1.5,
      (Math.random() - 0.5) * s * 3.2 * push,
      s * (0.8 + Math.random() * 1.1),
      s * 1.1 * push,
      Math.random() * 0.25,
    );
  }

  /** Fresh air: the last clouds fly up and out. */
  private blowAway(oven: Object3D, ceiling: (out: Vector3) => number) {
    this.fx.stop();
    for (let n = 0; n < 26; n++) {
      const unit = ceiling(this.at);
      this.puff(
        n % 3 ? HAZE : FRESH,
        0.5,
        0.8,
        unit * 1.3,
        0.9,
        (Math.random() - 0.3) * unit * 5,
        unit * 2.2,
        0,
      );
    }
    for (let n = 0; n < 8; n++) this.leak(oven, LEAK_FROM);
  }

  private puff(
    color: Color,
    alpha: number,
    life: number,
    size: number,
    grow: number,
    vx: number,
    vy: number,
    vz: number,
    blend = 0,
  ) {
    const { spec } = this.fx;
    spec.reset();
    spec.shape = ParticleShape.Smoke;
    spec.color.copy(color);
    if (blend) spec.color.lerp(color === DARK_SMOKE ? HAZE : DARK_SMOKE, blend);
    spec.alpha = alpha;
    spec.life = life;
    spec.size = size;
    spec.grow = grow;
    spec.drag = 0.8;
    spec.fadeIn = life * 0.2;
    spec.hold = 0.35;
    this.fx.emit(this.at.x, this.at.y, this.at.z, vx, vy, vz);
  }
}
