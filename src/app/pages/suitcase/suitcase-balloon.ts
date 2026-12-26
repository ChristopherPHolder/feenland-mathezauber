import {
  AdditiveBlending,
  Group,
  type Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
  Mesh as SolidMesh,
  CylinderGeometry,
} from 'three';
import { approach, clamp01, smooth } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import type { Kit } from './suitcase-models';
import { buildBalloon, buildCurtain, CASE, WALL_Z, WINDOW } from './suitcase-room';
import { box } from '../../shared/three/toy-shapes';

/** What the balloon needs to know about the game right now. */
export interface BalloonState {
  /** The child plays with the balloon: it waits outside the window. */
  readonly timed: boolean;
  /** The share of the time gone, 0 to 1; at 1 it is off without them. */
  readonly gone: number;
  /** The child is packing: the wind blows. It drops while a thing is held up to remember. */
  readonly packing: boolean;
  /** They set off themselves: the balloon goes too. */
  readonly leaving: boolean;
}

/** Where the balloon hangs, and where its rope is tied. */
const HOME = new Vector3(0.5, 2.34, WALL_Z - 0.9);
/** How much lower it hangs while it is still small. */
const LOW = -0.42;
const PEG = new Vector3(0.5, WINDOW.y - WINDOW.h / 2 + 0.05, WALL_Z - 0.12);
/** The card leans against the case's front. */
const CARD = new Vector3(0.64, 0.24, CASE.d / 2 - 0.26);
/** How big the balloon is before the burner has filled it, and just before it takes off. */
const SMALL = 0.55;
const FULL = 1.34;
/** From this share of the time gone it tears at the rope. */
const TEAR = 0.72;
const LEAVES = ['#f29b38', '#e0633f', '#8fbf4a', '#f6c945'] as const;
const UP = new Vector3(0, 1, 0);

/**
 * The time as a hot-air balloon tied to the window sill: small and low at first, it fills up and
 * rises with every second until it is as big as the window and tugs hard at its rope,
 * the wind gets up in the curtains and leaves blow in, and when the time is up the rope snaps and
 * the balloon shoots off without them, in one big gust. Only a postcard is left. Once the case is
 * packed it comes back. The things on the shelf stay where they are, and nothing covers them.
 */
export class WaitingBalloon {
  readonly group = new Group();
  /** How hard the wind blows, 0 to about 1.6 in the gust. */
  wind = 0;
  /** From 0 to 1 over the last stretch. */
  fret = 0;
  /** Seconds since it took off, or a negative number while it waits. */
  since = -1;
  private readonly balloon: Mesh;
  private readonly flame: Mesh;
  private readonly rope: SolidMesh<CylinderGeometry, MeshStandardMaterial>;
  private readonly card: Mesh;
  private readonly curtains: readonly Mesh[];
  private goneAt = -1;
  private away = 1;
  private due = 0;
  private readonly at = new Vector3();
  private readonly line = new Vector3();

  constructor(
    kit: Kit,
    private readonly fx: ParticleSystem,
  ) {
    this.balloon = buildBalloon(kit);
    this.flame = kit.blob(
      new MeshBasicMaterial({
        color: '#ffb52e',
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
      0.06,
      0.16,
      0.06,
    );
    this.balloon.add(this.flame);
    this.rope = new SolidMesh(
      new CylinderGeometry(0.018, 0.018, 1, 6).translate(0, 0.5, 0),
      new MeshStandardMaterial({ color: '#c89a5c', roughness: 1 }),
    );
    this.card = kit.bake('postcard', () => {
      const card = new Group();
      card.add(
        box(kit.mat('#fffaf0'), 0.52, 0.36, 0.02, [0, 0, 0], 0.01),
        box(kit.mat('#8fd0f2'), 0.44, 0.28, 0.022, [0, 0, 0.003], 0.008),
        kit.blob(kit.mat('#ff6f91'), 0.075, 0.085, 0.012, 0.03, 0.035, 0.012),
        box(kit.mat('#b9783f'), 0.035, 0.03, 0.02, [0.03, -0.085, 0.01], 0.006),
        kit.blob(kit.mat('#6fbf5f'), 0.2, 0.05, 0.008, -0.02, -0.125, 0.01),
      );
      return card;
    });
    this.card.visible = false;
    this.curtains = [-1, 1].map((side) => {
      const curtain = kit.bake(`curtain-${side}`, () => buildCurtain(kit, side));
      curtain.position.set(0, WINDOW.y + WINDOW.h / 2 + 0.2, WALL_Z + 0.2);
      return curtain;
    });
    this.group.add(this.balloon, this.rope, this.card, ...this.curtains);
  }

  update(state: BalloonState, dt: number, t: number, calm: boolean) {
    const { gone } = state;
    const over = state.timed && gone === 1;
    if (over !== this.goneAt >= 0) {
      this.goneAt = over ? t : -1;
      if (over && !calm) this.gust();
    }
    this.since = over ? t - this.goneAt : -1;
    this.fret =
      calm || over || !state.packing ? 0 : clamp01((gone - TEAR) / (1 - TEAR)) * (gone > 0 ? 1 : 0);
    const blows = !state.timed || state.leaving ? 0 : over ? 0.35 : 0.1 + 0.9 * gone * gone;
    const gust = over && !calm ? 1.5 * Math.max(0, 1 - this.since / 1.5) : 0;
    const wind = (state.packing ? blows : 0) + gust;
    this.wind = calm ? wind * 0.6 : approach(this.wind, wind, 7, dt);
    this.fly(state, over, dt, t, calm);
    this.billow(t, calm);
    this.post(over, t, calm);
    if (!calm && state.packing && !over && gone > 0.25) this.drift(dt, gone);
  }

  private fly(state: BalloonState, over: boolean, dt: number, t: number, calm: boolean) {
    const leaves = over || state.leaving || !state.timed;
    if (calm) this.away = leaves ? 1 : 0;
    else if (over) this.away = clamp01((this.since - 0.08) / 1.5) ** 2;
    else this.away = approach(this.away, leaves ? 1 : 0, 2.6, dt);
    const { away, balloon, flame, rope, at, line, fret } = this;
    const pull = state.gone;
    balloon.visible = away < 0.97;
    const size = SMALL + (FULL - SMALL) * pull;
    // Half empty it is slack: a little slimmer than it will be.
    balloon.scale.set(size * (0.86 + 0.14 * pull), size, size * (0.86 + 0.14 * pull));
    const beat = calm ? 0 : t;
    const swing = 0.04 + 0.13 * pull;
    at.set(
      HOME.x + Math.sin(beat * (1.1 + pull * 1.6)) * swing + Math.sin(beat * 23) * 0.035 * fret,
      HOME.y +
        LOW * (1 - pull) +
        0.2 * pull +
        Math.sin(beat * (1.3 + pull * 2.5)) * 0.05 +
        Math.abs(Math.sin(beat * 11)) * 0.07 * fret,
      HOME.z,
    );
    if (calm) at.set(HOME.x, HOME.y + LOW * (1 - pull) + 0.2 * pull, HOME.z);
    at.x += away * 1.1;
    at.y += away * 3.1;
    at.z -= away * 0.8;
    balloon.position.copy(at);
    balloon.rotation.z = calm
      ? 0
      : Math.sin(beat * (1.1 + pull * 1.6)) * -(0.05 + 0.16 * pull) - away * 0.25;
    // The burner roars more and more.
    const roar = calm ? pull : pull * (0.75 + 0.35 * Math.sin(beat * 19)) + away;
    flame.position.y = -0.24;
    flame.scale.set(0.06 * (0.5 + roar), 0.13 * (0.2 + 1.3 * roar), 0.06 * (0.5 + roar));
    flame.visible = roar > 0.08;

    // The rope: tight while it waits, hanging down once it has snapped.
    rope.visible = state.timed && !state.leaving && (over || away < 0.2);
    if (!rope.visible) return;
    if (over) line.set(0.12 + (calm ? 0 : Math.sin(t * 3) * 0.05), 0.24, 0.02);
    else line.set(at.x, at.y - 0.45 * size, at.z).sub(PEG);
    rope.position.copy(PEG);
    const length = line.length();
    rope.scale.set(1, length, 1);
    rope.quaternion.setFromUnitVectors(UP, line.divideScalar(length));
  }

  /** The curtains swing into the room, the harder it blows. */
  private billow(t: number, calm: boolean) {
    const { wind } = this;
    this.curtains.forEach((curtain, n) => {
      const side = n ? 1 : -1;
      const wave = calm ? 0 : Math.sin(t * (3 + wind * 5) + n * 1.4) * 0.14 * wind;
      curtain.rotation.x = -(0.3 * wind + wave);
      curtain.rotation.z = side * (0.12 * wind + wave * 0.6);
      curtain.scale.x = 1 + 0.1 * wind;
    });
  }

  /** The postcard flutters in after the balloon has gone, and leans on the case. */
  private post(over: boolean, t: number, calm: boolean) {
    const { card } = this;
    const fall = calm ? 1 : clamp01((this.since - 0.55) / 1.7);
    card.visible = over && fall > 0;
    if (!card.visible) return;
    const drop = smooth(fall);
    const flutter = (1 - drop) * (calm ? 0 : 1);
    card.position.set(
      0.2 + (CARD.x - 0.2) * drop + Math.sin(t * 5) * 0.3 * flutter,
      3 + (CARD.y - 3) * drop,
      WALL_Z + 0.5 + (CARD.z - WALL_Z - 0.5) * smooth(fall * 1.3),
    );
    card.rotation.set(-0.3 + flutter * Math.sin(t * 7), flutter * t * 3, -0.13 + flutter * 0.6);
  }

  /** Leaves blow in at the window, a few at first. They fall on the bed, never on the shelf. */
  private drift(dt: number, gone: number) {
    this.due += dt * (1 + 13 * gone * gone * gone);
    while (this.due >= 1) {
      this.due -= 1;
      this.leaf(1.1 + 1.4 * gone);
    }
  }
  private gust() {
    for (let n = 0; n < 46; n++) this.leaf(2.6 + Math.random() * 1.6);
    const spec = this.fx.spec;
    for (let n = 0; n < 16; n++) {
      spec.reset();
      spec.shape = ParticleShape.Puff;
      spec.life = 0.7 + Math.random() * 0.4;
      spec.size = 0.5;
      spec.grow = 1.4;
      spec.drag = 1.2;
      spec.alpha = 0.4;
      spec.cover = 0.8;
      spec.color.set('#ffffff');
      this.fx.emit(
        (Math.random() - 0.5) * 2.2,
        1.7 + Math.random() * 1.2,
        WALL_Z + 0.35,
        (Math.random() - 0.6) * 1.6,
        -0.2,
        2.6 + Math.random(),
      );
    }
  }
  private leaf(speed: number) {
    const spec = this.fx.spec;
    spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.life = 1 + Math.random() * 0.4;
    spec.size = 0.12 + Math.random() * 0.08;
    spec.fall = 1.3;
    spec.curl = 0.8;
    spec.curlRate = 6;
    spec.hold = 0.7;
    spec.cover = 1;
    spec.color.set(LEAVES[Math.floor(Math.random() * LEAVES.length)]!);
    this.fx.emit(
      (Math.random() - 0.5) * 2,
      1.9 + Math.random() * 1.1,
      WALL_Z + 0.3,
      (Math.random() - 0.62) * speed * 0.9,
      0.2,
      speed * 0.8,
    );
  }

  dispose() {
    this.rope.geometry.dispose();
    this.rope.material.dispose();
    (this.flame.material as MeshBasicMaterial).dispose();
  }
}
