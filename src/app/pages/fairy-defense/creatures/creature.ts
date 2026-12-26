import {
  Color,
  Group,
  type Material,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three';
import { approach, clamp01, smooth, Spring } from '../../../shared/three/motion';
import type { Kit } from '../../../shared/three/toy-kit';
import { tube } from '../../../shared/three/toy-shapes';

/** What a creature is doing right now. The battle works it out; the creature acts it. */
export interface Mood {
  /** The battle's clock, in seconds; it stands still while the game is paused. */
  readonly t: number;
  readonly dt: number;
  readonly calm: boolean;
  /** Steps taken so far, in radians: every multiple of π a foot comes down. */
  readonly stride: number;
  /** 0 standing still, 1 walking. */
  readonly walk: number;
  /** 0 plenty of time, 1 time is up: it grows eager. */
  readonly eager: number;
  /** 0 to 1 while it giggles about a spell that did nothing. */
  readonly tease: number;
  /** 0 to 1 while a right spell hits it. */
  readonly hit: number;
  /** 0 to 1 while it is thrown through the air. */
  readonly tumble: number;
  /** It won and dances: 0 or 1. */
  readonly dance: number;
  /** Where it looks: 0 ahead at the castle, 1 at the child. */
  readonly atChild: number;
}

/** A creature at rest, for the start screen and for pictures. */
export const RESTING: Mood = {
  t: 0,
  dt: 0,
  calm: true,
  stride: 0,
  walk: 0,
  eager: 0,
  tease: 0,
  hit: 0,
  tumble: 0,
  dance: 0,
  atChild: 0.5,
};

const UP = new Vector3(0, 1, 0);
const WHITE = new Color('#ffffff');

/**
 * One of the castle's attackers, modelled in 3D: about 1 tall, feet on the ground at the origin,
 * looking along +z. Each kind has a body, a face and a way of moving of its own; what they share
 * is here: eyes that look, blink and squint, a mouth that opens, and a flash of white light when
 * a spell hits.
 */
export abstract class Creature {
  readonly root = new Group();
  /** Everything above the feet: squashes, leans and turns. */
  protected readonly body = new Group();
  /** The head or, for round ones, the face: turns a little to look. */
  protected readonly head = new Group();
  protected readonly mouth = new Group();
  protected readonly eyes: { ball: Group; iris: Object3D; lid: Object3D }[] = [];
  /** Where a creature that comes back wears its plaster: on its head, facing out. */
  readonly bandage = new Group();
  /** Its own copy of the painted material, so a hit lights up this one alone. */
  private readonly skin: MeshStandardMaterial;
  private readonly gape = new Spring(0.2, { frequency: 3.4, damping: 0.45 });
  private readonly gaze = new Spring(0, { frequency: 2.2, damping: 0.7 });
  /** How far the mouth stands open right now, 0 to about 1. */
  protected open = 0;
  private nextBlink = 1.5;
  private lidded = 0;

  constructor(protected readonly kit: Kit) {
    this.skin = kit.painted.clone();
    this.skin.emissive.copy(WHITE);
    this.skin.emissiveIntensity = 0;
    this.root.add(this.body);
    this.body.add(this.head);
  }

  /** Poses it for this moment. */
  act(mood: Mood) {
    this.skin.emissiveIntensity = mood.hit * 0.85;
    this.face(mood);
    this.move(mood);
  }

  /** Its own way of standing, walking, teasing and dancing. */
  protected abstract move(mood: Mood): void;

  dispose() {
    this.skin.dispose();
  }

  // ---- Building ----

  /** Parts that never move apart, baked into one mesh in its own material. */
  protected part(key: string, build: (add: (...parts: Object3D[]) => void) => void): Mesh {
    const mesh = this.kit.bake(key, () => {
      const group = new Group();
      build((...parts) => group.add(...parts));
      return group;
    });
    mesh.material = this.skin;
    mesh.castShadow = true;
    return mesh;
  }

  /** A big round eye with a lid of the creature's own colour, looking along +z. */
  protected eye(
    kind: string,
    at: readonly [number, number, number],
    r: number,
    iris: string,
    lid: string,
    turn = 0,
  ): Group {
    const { kit } = this;
    const ball = new Group();
    ball.position.set(...at);
    ball.rotation.y = turn;
    ball.add(
      this.part(`${kind}-eye`, (add) => add(kit.blob(kit.mat('#fffdf4'), r, r * 1.08, r * 0.8))),
    );
    const look = new Group();
    look.add(
      this.part(`${kind}-iris`, (add) =>
        add(
          kit.blob(kit.mat(iris), r * 0.62, r * 0.68, r * 0.2, 0, 0, r * 0.7),
          kit.blob(kit.mat('#1d1630'), r * 0.38, r * 0.46, r * 0.16, 0, 0, r * 0.8),
          kit.blob(kit.mat('#ffffff'), r * 0.15, r * 0.17, r * 0.08, r * 0.2, r * 0.26, r * 0.93),
          kit.blob(kit.mat('#ffffff'), r * 0.07, r * 0.08, r * 0.05, r * -0.2, r * -0.22, r * 0.93),
        ),
      ),
    );
    ball.add(look);
    // The lid is half a shell that rolls down over the ball from behind.
    const cap = new Group();
    cap.add(
      this.part(`${kind}-lid`, (add) => {
        const shell = new Mesh(kit.hemisphere, kit.mat(lid));
        shell.scale.set(r * 1.1, r * 1.18, r * 0.98);
        add(shell);
      }),
    );
    ball.add(cap);
    this.eyes.push({ ball, iris: look, lid: cap });
    return ball;
  }

  /** The dark of a grinning mouth: straight along the top, round below, its top edge at y 0. */
  protected grin(colour: string, wide: number, deep: number): Mesh {
    const mesh = new Mesh(this.kit.hemisphere, this.kit.mat(colour));
    mesh.scale.set(wide, deep, 0.035);
    mesh.rotation.z = Math.PI;
    return mesh;
  }

  /** A curled horn with darker rings, from `from` out over `to` to `tip`. */
  protected horn(
    add: (...parts: Object3D[]) => void,
    points: readonly (readonly [number, number, number])[],
    r: number,
    colour = '#fff0cf',
    ring = '#dcbf8c',
  ) {
    const { kit } = this;
    add(tube(kit.mat(colour), points, (share) => r * (1 - share * 0.92)));
    const [a, b] = points;
    for (const share of [0.25, 0.7]) {
      const band = kit.blob(
        kit.mat(ring),
        r * (1.04 - share * 0.3),
        r * 0.16,
        r * (1.04 - share * 0.3),
      );
      const from = new Vector3(...a!);
      const along = new Vector3(...b!).sub(from);
      band.position.copy(from).addScaledVector(along, share);
      band.quaternion.setFromUnitVectors(UP, along.normalize());
      add(band);
    }
  }

  /**
   * Thick tufts of fur in rows over an egg shape, each one lying over the row below like
   * shingles. `bare` leaves a spot free, for the face or a tummy.
   */
  protected fur(
    add: (...parts: Object3D[]) => void,
    colours: readonly Material[],
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    {
      rows = 7,
      around = 16,
      long = 0.16,
      wide = 0.06,
      from = 0.12,
      to = 0.86,
      droop = 0.8,
      bare = (_: Vector3) => false,
    }: {
      rows?: number;
      around?: number;
      long?: number;
      wide?: number;
      from?: number;
      to?: number;
      droop?: number;
      bare?: (normal: Vector3) => boolean;
    } = {},
  ) {
    const normal = new Vector3();
    const down = new Vector3();
    const spin = new Quaternion();
    for (let row = 0; row < rows; row++) {
      const tilt = Math.PI * (from + ((to - from) * row) / (rows - 1));
      const count = Math.max(4, Math.round(around * Math.sin(tilt)));
      for (let n = 0; n < count; n++) {
        const a = ((n + (row % 2) * 0.5) / count) * Math.PI * 2;
        normal.set(Math.sin(tilt) * Math.sin(a), Math.cos(tilt), Math.sin(tilt) * Math.cos(a));
        if (bare(normal)) continue;
        // Out from the skin and down with the weight, with a little disorder.
        const mess = Math.sin(row * 12.9 + n * 78.2);
        down.set(normal.x, 0, normal.z).normalize().multiplyScalar(0.35);
        down.y = -1;
        const way = down
          .multiplyScalar(droop)
          .addScaledVector(normal, 1 - droop * 0.45)
          .normalize();
        const length = long * (1 + mess * 0.22);
        const tuft = new Mesh(this.kit.cone, colours[(row + n * 3) % colours.length]);
        tuft.scale.set(wide * (1 + mess * 0.12), length, wide * 0.62);
        spin.setFromUnitVectors(UP, way);
        tuft.quaternion.copy(spin);
        tuft.position
          .set(at[0] + normal.x * size[0], at[1] + normal.y * size[1], at[2] + normal.z * size[2])
          .addScaledVector(way, length * 0.3);
        add(tuft);
      }
    }
  }

  // ---- Face ----

  /** How wide the mouth stands open, 0 to 1, on top of what the mood asks for. */
  protected speak(_: Mood): number {
    return 0;
  }

  private face(mood: Mood) {
    const { t, dt, calm, tease, hit, eager, tumble, dance } = mood;
    // It looks at the castle, and over at the child now and then.
    const glance = calm ? mood.atChild : Math.max(mood.atChild, smooth(Math.sin(t * 0.55) * 3 - 2));
    const yaw = this.gaze.step(dt, glance);
    const dart = calm ? 0 : Math.sin(t * 2.3) * Math.sin(t * 0.9) * 0.08;
    if (t > this.nextBlink) this.nextBlink = t + 1.8 + ((t * 7.31) % 2.6);
    const blink = !calm && this.nextBlink - t < 0.12 ? 1 : 0;
    // Laughing squeezes the eyes, a hit opens them wide, an eager one narrows them.
    const want = clamp01(0.12 + eager * 0.26 + tease * 0.4 + dance * 0.3 - (hit + tumble) * 0.6);
    this.lidded = dt > 0 ? approach(this.lidded, want, 14, dt) : want;
    const shut = Math.max(blink, this.lidded);
    for (const { iris, lid } of this.eyes) {
      iris.rotation.set((tease + dance) * -0.12, yaw * 0.62 + dart, 0);
      lid.rotation.x = -0.62 + shut * 1.75;
      lid.visible = shut > 0.03;
    }
    const open = Math.max(this.speak(mood), tease * 0.9, hit, tumble, dance * 0.8, eager * 0.35);
    // A laugh chatters.
    const chatter = calm ? 0 : (tease + dance) * Math.sin(t * 24) * 0.16;
    const gape = dt > 0 ? this.gape.step(dt, open) : open;
    this.open = Math.max(0, gape + chatter);
    this.mouth.scale.y = 0.42 + this.open * 0.68;
    this.head.rotation.y = yaw * 0.22;
  }
}
