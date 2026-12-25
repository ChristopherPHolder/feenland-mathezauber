import {
  type AmbientLight,
  Color,
  type DirectionalLight,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  type Scene,
  Vector3,
  Euler,
} from 'three';
import { approach, clamp01, easeOut, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import type { Kit } from '../../shared/three/toy-kit';

/** The leaves that come loose when Tilo snores. Blank: a number on one could be taken for a hint. */
export const LEAVES = 12;
const FLIGHT = 2.6;
const STARS = 26;
/** From one breath in to the next, in seconds. */
export const BREATH = 3.4;
/** The sky seen through the evening, multiplied onto the picture's own. */
const DUSK = new Color('#ffb6a0');
const NIGHT = new Color('#46539a');

const scatter = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** How big the bubble at Tilo's nose is, 0 to 1: it swells as he breathes out. */
export const bubbleAt = (since: number): number => {
  const k = (since % BREATH) / BREATH;
  return k < 0.62 ? smooth(k / 0.62) : 1 - 0.82 * smooth((k - 0.62) / 0.38);
};

export interface NightState {
  /** 0 is wide awake, 1 sound asleep. */
  readonly doze: number;
  readonly asleep: boolean;
  /** Half the width of the picture, and where the ground is, in the world. */
  readonly wide: number;
  readonly ground: number;
}

/**
 * Bedtime at the Calendar House: while Tilo's eyes close the sky turns to evening, and once he
 * sleeps it is night, with a moon, stars, a bubble at his nose that grows with every snore, and
 * loose calendar leaves that flutter down to the ground. When he is woken the bubble bursts, the
 * leaves whirl away and it is day again.
 */
export class CalendarNight {
  readonly root = new Group();
  /** Hangs on Tilo's head. */
  readonly bubble: Mesh<Mesh['geometry'], MeshStandardMaterial>;
  private readonly moon: Mesh;
  private readonly moonPaint = new MeshBasicMaterial({
    color: '#fff3c4',
    transparent: true,
    toneMapped: false,
  });
  private readonly starPaint = new MeshBasicMaterial({
    color: '#fff8dc',
    transparent: true,
    toneMapped: false,
  });
  private readonly stars: InstancedMesh;
  private readonly sheet = new PlaneGeometry(0.62, 0.72);
  private readonly paper = new MeshStandardMaterial({
    color: '#fffdf6',
    side: DoubleSide,
    roughness: 0.9,
  });
  private readonly leaves: InstancedMesh;
  private night = 0;
  private dusk = 0;
  private sleptAt = -100;
  private wokeAt = -100;
  private asleep = false;
  private readonly day: { sun: number; fill: number; world: number; color: Color };
  private readonly moonlight = new Color('#a9b8ff');
  private readonly evening = new Color('#ffc48a');
  private readonly matrix = new Matrix4();
  private readonly at = new Vector3();
  private readonly turn = new Quaternion();
  private readonly angles = new Euler();
  private readonly size = new Vector3();

  constructor(
    kit: Kit,
    private readonly scene: Scene,
    private readonly sun: DirectionalLight,
    private readonly fill: AmbientLight,
    private readonly sky: MeshBasicMaterial,
    private readonly fx: ParticleSystem,
  ) {
    this.day = {
      sun: sun.intensity,
      fill: fill.intensity,
      world: scene.environmentIntensity,
      color: sun.color.clone(),
    };
    this.bubble = new Mesh(
      kit.ball,
      new MeshStandardMaterial({
        color: '#cfe8ff',
        transparent: true,
        opacity: 0.5,
        roughness: 0.08,
        depthWrite: false,
      }),
    );
    this.bubble.visible = false;
    this.bubble.renderOrder = 3;
    this.moon = new Mesh(kit.ball, this.moonPaint);
    this.stars = new InstancedMesh(kit.smallBall, this.starPaint, STARS);
    this.leaves = new InstancedMesh(this.sheet, this.paper, LEAVES);
    this.leaves.castShadow = true;
    for (const mesh of [this.stars, this.leaves]) {
      mesh.frustumCulled = false;
      mesh.visible = false;
    }
    this.root.add(this.moon, this.stars, this.leaves);
  }

  /** A new question: nothing of the last night is left. */
  settle() {
    this.asleep = false;
    this.sleptAt = this.wokeAt = -100;
  }

  update(dt: number, t: number, calm: boolean, state: NightState) {
    const { doze, asleep, wide, ground } = state;
    if (asleep && !this.asleep) this.sleptAt = t;
    if (!asleep && this.asleep) {
      this.wokeAt = t;
      if (!calm) this.burst();
    }
    this.asleep = asleep;
    const ease = (from: number, to: number, speed: number) =>
      calm ? to : approach(from, to, speed, dt);
    this.dusk = ease(this.dusk, asleep ? 1 : smooth(clamp01((doze - 0.35) / 0.6)), 2.4);
    this.night = ease(this.night, asleep ? 1 : 0, asleep ? 2 : 4);
    this.light();

    const { night, moon, stars, moonPaint, starPaint } = this;
    moon.visible = stars.visible = night > 0.02;
    moonPaint.opacity = starPaint.opacity = night;
    moon.position.set(wide * 1.05, 7.6 + night * 1.4, -9);
    moon.scale.set(0.85, 0.85, 0.05);
    if (stars.visible) this.twinkle(t, calm, wide);
    this.blow(t, calm);
    this.flutter(t, calm, wide, ground);
  }

  /** The board keeps enough light to be read as well as by day. */
  private light() {
    const { dusk, night, day } = this;
    this.sky.color.set('#ffffff').lerp(DUSK, dusk).lerp(NIGHT, night);
    this.sun.color.copy(day.color).lerp(this.evening, dusk).lerp(this.moonlight, night);
    this.sun.intensity = day.sun * (1 - 0.14 * dusk - 0.34 * night);
    this.fill.intensity = day.fill * (1 - 0.16 * night);
    this.scene.environmentIntensity = day.world * (1 - 0.32 * night);
  }

  private twinkle(t: number, calm: boolean, wide: number) {
    for (let nr = 0; nr < STARS; nr++) {
      const glow = calm ? 1 : 0.7 + 0.3 * Math.sin(t * 2 + nr * 1.7);
      const size = (0.05 + scatter(nr + 9) * 0.06) * glow;
      this.at.set((scatter(nr) * 2 - 1) * wide * 1.9, 6 + scatter(nr + 40) * 7, -14);
      this.stars.setMatrixAt(
        nr,
        this.matrix.compose(this.at, this.turn.identity(), this.size.set(size, size, 0.02)),
      );
    }
    this.stars.instanceMatrix.needsUpdate = true;
  }

  private blow(t: number, calm: boolean) {
    const { bubble, asleep } = this;
    bubble.visible = asleep;
    if (!asleep) return;
    const since = t - this.sleptAt;
    const grown = calm ? 0.7 : bubbleAt(since) * smooth(clamp01(since / 0.8));
    const size = 0.03 + grown * 0.155;
    const wobble = calm ? 0 : Math.sin(t * 11) * 0.03;
    bubble.scale.set(size * (1 + wobble), size * (1 - wobble), size);
    bubble.position.set(0.035 + size * 0.55, 0.115 - size * 0.25, 0.25 + size * 0.75);
  }

  /** The leaves come over the top of the board, swing down and lie on the ground until he wakes. */
  private flutter(t: number, calm: boolean, wide: number, ground: number) {
    const since = t - this.sleptAt;
    const gone = t - this.wokeAt;
    const { leaves, asleep } = this;
    leaves.visible = asleep || (!calm && gone >= 0 && gone < 1.3);
    if (!leaves.visible) return;
    for (let nr = 0; nr < LEAVES; nr++) {
      const start = nr * 0.14;
      const k = calm ? 1 : clamp01((since - start) / FLIGHT);
      const side = nr % 2 ? 1 : -1;
      // Behind the board on their way down; only at the front edge of the meadow do they lie.
      const x = side * wide * (0.3 + 0.66 * scatter(nr + 3));
      const swing = Math.sin(k * 9 + nr) * 0.8 * (1 - k);
      const rest = ground + 0.04 + nr * 0.004;
      const high = 9.4 + scatter(nr + 21);
      const down = k * k * (1.6 - 0.6 * k);
      const z = -1.5 - scatter(nr + 8) * 2.4;
      this.at.set(x + swing, high + (rest - high) * down, z);
      const flat = smooth((k - 0.86) / 0.14);
      const flap =
        calm || !asleep || k < 1 ? 0 : 0.16 * bubbleAt(since) * Math.abs(Math.sin(t * 9 + nr));
      this.angles.set(
        (-Math.PI / 2 + 0.05) * flat + (Math.sin(k * 11 + nr) * 0.9 + 0.3) * (1 - flat) + flap,
        (1 - flat) * Math.sin(k * 7 + nr * 2) * 0.9,
        scatter(nr + 5) * 2.4 - 1.2,
      );
      let size = calm ? 1 : easeOutBack(clamp01((since - start) / 0.25));
      if (!asleep) {
        // Up and away with a whirl.
        const up = easeOut(clamp01((gone - nr * 0.03) / 0.9));
        this.at.y += up * 7;
        this.at.x += Math.sin(up * 6 + nr) * 0.9 + side * up * 1.6;
        this.angles.x += up * 7;
        size = 1 - smooth(up);
      }
      size = Math.max(0.001, size);
      leaves.setMatrixAt(
        nr,
        this.matrix.compose(
          this.at,
          this.turn.setFromEuler(this.angles),
          this.size.setScalar(size),
        ),
      );
    }
    leaves.instanceMatrix.needsUpdate = true;
  }

  /** Woken: the bubble bursts. */
  private burst() {
    this.bubble.getWorldPosition(this.at);
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.life = 0.55;
    spec.size = 0.12;
    spec.fall = 5;
    spec.cover = 0.9;
    spec.color.set('#d8edff');
    const { x, y, z } = this.at;
    for (let drop = 0; drop < 14; drop++) {
      const turn = (drop / 14) * Math.PI * 2;
      this.fx.emit(x, y, z + 0.1, Math.cos(turn) * 2.2, Math.sin(turn) * 2.2 + 0.8, 0.4);
    }
  }

  dispose() {
    this.bubble.material.dispose();
    this.moonPaint.dispose();
    this.starPaint.dispose();
    this.stars.dispose();
    this.leaves.dispose();
    this.sheet.dispose();
    this.paper.dispose();
  }
}
