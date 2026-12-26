import {
  BoxGeometry,
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
} from 'three';
import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';
import { made } from '../../shared/bits/bits-solid';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01 } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { DARK_GOLD, GOLD } from './museum-art-old';
import { BONES } from './museum-bones';
import { fixtureOf } from './museum-fixtures';
import type { MuseumFrame, Who } from './museum-frame';
import {
  carried,
  type Carry,
  giftPlace,
  type MuseumLayout,
  museumLayout,
  type Place,
  rolls,
} from './museum-layout';
import { LOOK } from './museum-look';
import { looksOf } from './museum-looks';
import { guardBits, KID_ART, TROLLEY } from './museum-people';

export interface MuseumState {
  readonly frame: MuseumFrame;
  readonly timed: boolean;
  /** How many there will be in this hall in the end. */
  readonly most: number;
  /** The night is over by so much: 0 is midnight, at 1 the sun is up. */
  readonly dawn: number;
  /** Where the finger is that carries something, and the key of what it carries. */
  readonly drag: Carry | null;
  /** The bones that have been found, by the ids of their levels. */
  readonly bones: readonly string[];
}

const CONFETTI = ['#ffc21a', '#e7609c', '#8b5cd6', '#5fc6e8', '#8fd05a'];
const DISTANCE = 60;
const WALL = -7;
/** The box of every picture is four units high. */
const BOX = 4;

const ARCH: readonly Bit[] = [
  shape(LOOK.trim, curve([[-1.9, 0], [-1.9, -3.4], [-1.2, -5], [0, -5.6], [1.2, -5], [1.9, -3.4], [1.9, 0]], 5), { deep: 0.25 }), // prettier-ignore
];
const PANES: readonly Bit[] = [
  line(LOOK.trim, [0, -0.2], [0, -5.2], 0.16, { z: 0.3, deep: 0.16 }),
  line(LOOK.trim, [-1.6, -1.8], [1.6, -1.8], 0.16, { z: 0.3, deep: 0.16 }),
  line(LOOK.trim, [-1.6, -3.4], [1.6, -3.4], 0.16, { z: 0.3, deep: 0.16 }),
  box(LOOK.trim, 0, 0.1, 4.4, 0.4, { r: 0.1, deep: 0.7 }),
];
const SKY: readonly Bit[] = [
  shape('#ffffff', curve([[-1.62, -0.1], [-1.62, -3.35], [-1, -4.75], [0, -5.25], [1, -4.75], [1.62, -3.35], [1.62, -0.1]], 5), { z: 0.24, deep: 0.02 }), // prettier-ignore
];
const PICTURES: readonly (readonly Bit[])[] = [
  [
    box(LOOK.trim, 0, 0, 3.4, 2.6, { r: 0.1, deep: 0.25 }),
    box('#bfe4f5', 0, 0, 2.9, 2.1, { r: 0.04, z: 0.25, deep: 0.03 }),
    shape('#7fae6a', [[-1.45, 1.05], [-1.45, 0.4], [-0.5, -0.1], [0.5, 0.45], [1.45, 0.1], [1.45, 1.05]], { z: 0.28, deep: 0.03 }), // prettier-ignore
    ball('#ffe27a', 0.85, -0.5, 0.5, 0.5, { z: 0.28, deep: 0.03 }),
  ],
  [
    box(LOOK.trim, 0, 0, 2.4, 3, { r: 1.1, deep: 0.25 }),
    ball('#5b4a86', 0, 0, 1.9, 2.5, { z: 0.2, deep: 0.08 }),
    ball('#f6c9a0', 0, -0.25, 0.8, 0.95, { z: 0.27, deep: 0.05 }),
    ball(LOOK.light, 0, -0.62, 1.15, 0.6, { z: 0.26, deep: 0.05 }),
    shape(
      '#c4482f',
      [
        [-0.6, 1],
        [-0.35, 0.3],
        [0.35, 0.3],
        [0.6, 1],
      ],
      { z: 0.26, deep: 0.05 },
    ),
  ],
];
const COLUMN: readonly Bit[] = [
  box(LOOK.light, 0, -5, 1.3, 10, { r: 0.4, deep: 1.1 }),
  ...[-0.35, 0, 0.35].map((x) => line(LOOK.dark, [x, -0.8], [x, -9.3], 0.08, { z: 1.08, deep: 0.05 })), // prettier-ignore
  box(LOOK.trim, 0, -0.3, 1.9, 0.6, { r: 0.12, deep: 1.4 }),
  box(LOOK.trim, 0, -9.8, 1.9, 0.6, { r: 0.12, deep: 1.4 }),
];

interface Actor {
  readonly group: Group;
  look: string;
  mesh: Mesh | null;
  /** Where it is, and where it wants to be, in pixels; `near` says how far in front it stands. */
  x: number;
  y: number;
  size: number;
  near: number;
  born: number;
}
interface Goal extends Place {
  readonly near: number;
  readonly who: Who;
  readonly wrapped: boolean;
  readonly dim?: boolean;
  readonly up?: number;
  readonly glad?: boolean;
  readonly held?: boolean;
  /** It turns a little on its plinth, so that one sees it from the side as well. */
  readonly turns?: boolean;
}

/**
 * The hall of The Time Museum: plinths on a red carpet, tall windows with the night behind them, and
 * the dodo who guards it all. Everything stands where `museumLayout` says; the camera looks straight
 * at the plinths, so the signs that are drawn over the picture fit.
 */
export class MuseumWorld extends Stage implements StateWorld<MuseumState> {
  private readonly kit = new Kit();
  private readonly scenery = new Group();
  private readonly cast = new Group();
  private readonly plinths = new Group();
  /** The ground behind glass, or the time rope. */
  private readonly fixture = new Group();
  private readonly show = new Group();
  private readonly lamp = new HemisphereLight('#cfd8ff', '#6b5a58', 1.7);
  private readonly sky = new MeshBasicMaterial({ color: LOOK.night, toneMapped: false });
  private readonly star = new MeshBasicMaterial({ color: '#fff6cf', toneMapped: false, transparent: true }); // prettier-ignore
  private readonly dim: MeshStandardMaterial;
  private readonly spray = new ParticleSystem({ capacity: 260 });
  private readonly trolley: Mesh;
  private readonly guard: Readonly<Record<'glad' | 'worried', Mesh>>;
  private readonly keeper = new Group();
  private readonly visitor = new Group();
  private readonly actors = new Map<string, Actor>();
  private goals: ReadonlyMap<string, Goal> = new Map();
  private moons: readonly Mesh[] = [];
  private suns: readonly Mesh[] = [];
  private at?: MuseumLayout;
  private state?: MuseumState;
  private sized = false;
  private aimed = '';
  private shown = '';
  private dawn = 0;
  private nextBits = 0;
  private clock = 0;
  /** Pixels per unit, how high the eye is, and how much bigger the front edge shows. */
  private px = 20;
  private eye = 100;
  private zoom = 1.4;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: LOOK.wall, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-9, 14, 24);
    sun.intensity = 1.5;
    fill.intensity = 0.7;
    this.dim = kit.painted.clone();
    this.dim.color.set('#a3b0ba');
    this.trolley = made(kit, 'trolley', () => TROLLEY);
    this.guard = {
      glad: made(kit, 'guard glad', () => guardBits('glad')),
      worried: made(kit, 'guard worried', () => guardBits('worried')),
    };
    this.keeper.add(this.guard.glad, this.guard.worried);
    this.visitor.add(made(kit, 'kid 2020', () => KID_ART[2020]));
    this.visitor.visible = false;
    this.show.visible = false;
    scene.add(this.lamp, this.scenery, this.plinths, this.fixture, this.cast, this.trolley, this.keeper, this.visitor, this.show, this.spray); // prettier-ignore
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.setState(this.state);
  }
  setState(state: MuseumState) {
    this.state = state;
    if (!this.sized) return;
    const { width, height } = this;
    const { frame, timed, drag } = state;
    const at = museumLayout(width, height, {
      kind: frame.kind,
      slots: frame.slots.length,
      most: state.most,
      timed,
    });
    this.at = at;
    this.arrange(at);
    this.stand(at);
    this.furnish(at);

    const goals = new Map<string, Goal>();
    const turns = !['whose', 'first', 'chest'].includes(frame.kind);
    frame.slots.forEach((slot, n) => {
      const place = at.slots[n]!;
      const up = slot.picked ? 0.16 : 0;
      if (!('free' in slot.who)) goals.set(slot.key, { ...place, near: 1, who: slot.who, wrapped: false, dim: slot.struck, up, glad: slot.glad, turns }); // prettier-ignore
      slot.gifts.forEach((thing, k) => {
        const there = giftPlace(at, n, k, slot.gifts.length);
        goals.set(`${frame.number} ${thing}`, { ...there, near: 1.03, who: { thing }, wrapped: false, glad: slot.glad && at.fields.length > 0 && k === slot.gifts.length - 1 }); // prettier-ignore
      });
    });
    const { guest } = frame;
    if (guest && frame.mood !== 'party')
      goals.set(guest.key, { ...at.guest, near: 2, who: guest.who, wrapped: guest.wrapped });
    const held = drag && goals.get(drag.key);
    if (held)
      goals.set(drag.key, { ...carried(held, drag, 'chest' in held.who), near: 2, held: true });
    this.goals = goals;
    this.guard.worried.visible = state.frame.late && frame.mood === 'play';
    this.guard.glad.visible = !this.guard.worried.visible;
    this.trolley.visible = rolls(frame.kind) && frame.mood !== 'party';
    this.parade(state);
  }

  /** From pixels to the world: `near` 1 is the front of the plinths, 2 the front edge of the floor. */
  private put(group: Group | Mesh, { x, y, size }: Place, near: number, z = 0) {
    const f = 1 + (this.zoom - 1) * (near - 1);
    const s = this.px * f;
    group.position.set((x - this.width / 2) / s, (this.eye - y) / s, DISTANCE * (1 - 1 / f) + z);
    group.scale.setScalar(size / BOX / s);
  }

  /** The camera, the wall, the floor and the windows: new for every size of the picture. */
  private arrange(at: MuseumLayout) {
    const { width, height, kit, scenery, around } = this;
    const [first] = at.slots;
    this.px = Math.min(width, height) / 21;
    this.eye = Math.min(at.floor - at.plinth * 1.5, first!.y - first!.size * 0.55);
    this.zoom = (at.front - this.eye) / (at.floor - this.eye);
    aimFarCamera(this.camera, { width, height, scale: this.px, cx: width / 2, cy: this.eye }, { pitch: 0, distance: DISTANCE }); // prettier-ignore
    const key = [width, height, around.top, around.bottom, Math.round(at.floor), Math.round(this.eye)].join(' '); // prettier-ignore
    if (this.aimed === key) return;
    this.aimed = key;
    const { px } = this;
    const floor = (this.eye - at.floor) / px;
    const wide = ((width + around.left + around.right) / px) * 1.3 + 8;
    const tall = ((height + around.top + around.bottom) / px) * 1.4 + 10;
    scenery.clear();
    const pane = (color: string, w: number, h: number, x: number, y: number, z: number) => {
      const mesh = new Mesh(kit.plane, kit.mat(color));
      mesh.scale.set(w, h, 1);
      mesh.position.set(x, y, z);
      scenery.add(mesh);
      return mesh;
    };
    pane(LOOK.wall, wide, tall, 0, floor + tall / 2, WALL);
    pane(LOOK.panel, wide, 3, 0, floor + 1.5, WALL + 0.02);
    pane(LOOK.trim, wide, 0.18, 0, floor + 3, WALL + 0.05);
    // The floor in a pattern of light and dark squares, and a red carpet along the plinths.
    const tile = 3;
    const deep = DISTANCE - 8;
    const tiles = new Group();
    const [across, back] = [Math.ceil(wide / tile / 2) + 1, Math.ceil((deep - WALL) / tile / 1.6)];
    for (let i = -across; i <= across; i++)
      for (let k = 0; k < back; k++) {
        const one = new Mesh(kit.plane, kit.mat((i + k) % 2 ? LOOK.light : LOOK.dark));
        one.rotation.x = -Math.PI / 2;
        one.scale.set(tile, tile * 1.6, 1);
        one.position.set(i * tile, floor - 0.02, WALL + (k + 0.5) * tile * 1.6);
        tiles.add(one);
      }
    const flat = kit.bake(`tiles ${across} ${back} ${floor.toFixed(2)}`, () => tiles);
    scenery.add(flat);
    for (const [color, z, d, up] of [
      [LOOK.hem, 1.4, 5.6, 0],
      [LOOK.carpet, 1.4, 5, 0.01],
    ] as const) {
      // prettier-ignore
      const strip = pane(color, wide, d, 0, floor + up, z);
      strip.rotation.x = -Math.PI / 2;
    }

    // Windows, pictures and columns as far as there is wall.
    const half = width / 2 / px / 0.9;
    const above = (this.eye - at.top) / px;
    const size = Math.min(1.5, Math.max(0.55, (above - floor) / 10.5));
    const low = Math.max(floor + 3.6, above * 1.1 - 6.4 * size);
    const moons: Mesh[] = [];
    const suns: Mesh[] = [];
    const step = 5.4 * size;
    const count = Math.max(1, Math.floor(half / step));
    for (let n = -count; n <= count; n++) {
      const x = n * step;
      if (n % 2 === 0) {
        const window = new Group();
        const sky = made(kit, 'sky', () => SKY);
        sky.material = this.sky;
        window.add(
          made(kit, 'arch', () => ARCH),
          sky,
          made(kit, 'panes', () => PANES),
        );
        for (const [sx, sy, r] of [
          [-0.9, 1.1, 0.07],
          [0.8, 2.6, 0.09],
          [-0.6, 3.9, 0.08],
          [1.1, 1, 0.06],
        ] as const) {
          // prettier-ignore
          const dot = new Mesh(kit.disc, this.star);
          dot.scale.setScalar(r);
          dot.position.set(sx, sy, 0.28);
          window.add(dot);
        }
        const moon = new Mesh(kit.disc, this.star);
        moon.scale.setScalar(0.5);
        const sun = new Mesh(kit.disc, kit.mat('#ffd23e', { emissive: '#ffb400', emissiveIntensity: 0.7 })); // prettier-ignore
        sun.scale.setScalar(0.62);
        moon.position.set(0.55, 4, 0.28);
        sun.position.set(-0.4, -1, 0.27);
        window.add(moon, sun);
        moons.push(moon);
        suns.push(sun);
        window.position.set(x, low, WALL + 0.05);
        window.scale.setScalar(size);
        scenery.add(window);
      } else {
        const which = Math.abs((n - 1) / 2) % 2;
        const picture = made(kit, `picture ${which}`, () => PICTURES[which]!);
        picture.position.set(x, low + 2.9 * size, WALL + 0.05);
        picture.scale.setScalar(size * 0.92);
        scenery.add(picture);
      }
    }
    this.moons = moons;
    this.suns = suns;
    if (half > 12)
      for (const side of [-1, 1]) {
        const column = made(kit, 'column', () => COLUMN);
        column.position.set(side * half * 0.97, floor, WALL + 0.8);
        // Wide and high, but never so deep that it stands in front of the plinths.
        const big = Math.max(1, (tall / 10) * 0.75);
        column.scale.set(big, big, 1);
        scenery.add(column);
      }
  }

  /** The plinths, or a shelf on the wall. */
  private stand(at: MuseumLayout) {
    const { kit, plinths } = this;
    while (plinths.children.length < at.slots.length) {
      const group = new Group();
      const block = kit.shape('block', () => new BoxGeometry(1, 1, 1));
      const body = new Mesh(block, kit.mat(LOOK.plinth));
      const cap = new Mesh(block, kit.mat(LOOK.cap));
      group.add(body, cap);
      plinths.add(group);
    }
    plinths.children.forEach((group, n) => {
      const place = at.slots[n];
      group.visible = !!place && at.broad > 0;
      if (!place || !at.broad) return;
      const shelf = at.shelved[n]!;
      const wide = (place.size * at.broad * (shelf ? 1.06 : 0.98)) / this.px;
      const high = (shelf ? 7 : at.plinth) / this.px;
      const [body, cap] = group.children as [Mesh, Mesh];
      const deep = 2.6;
      body.scale.set(wide * 0.92, high, deep);
      body.position.set(0, -high / 2, -deep / 2);
      cap.scale.set(wide, Math.min(0.32, high * 0.4), deep * 1.08);
      cap.position.set(0, -Math.min(0.32, high * 0.4) / 2, -deep / 2);
      group.userData['x'] = (place.x - this.width / 2) / this.px;
      group.userData['y'] = (this.eye - place.y) / this.px;
      if (group.userData['on'] !== true) {
        group.position.set(group.userData['x'] as number, group.userData['y'] as number, 0);
        group.userData['on'] = true;
      }
    });
  }

  /** What belongs to the hall itself. It stands a little behind the things. */
  private furnish(at: MuseumLayout) {
    const { fixture, kit } = this;
    const one = fixtureOf(at);
    fixture.visible = !!one;
    if (!one) return;
    if (fixture.userData['key'] !== one.key) {
      fixture.userData['key'] = one.key;
      fixture.clear();
      fixture.add(made(kit, one.key, one.bits));
    }
    this.put(fixture, one.place, 1, -0.7);
    fixture.userData['x'] = fixture.position.x;
  }

  /** In the morning the skeleton dances, with every bone that has been found. */
  private parade({ frame, bones }: MuseumState) {
    const { show, kit, at } = this;
    show.visible = frame.mood === 'party';
    if (!show.visible || !at) return;
    const key = bones.join(' ');
    if (this.shown !== key) {
      this.shown = key;
      show.clear();
      const body = new Group();
      BONES.forEach((bits, n) => {
        const mine = bones.includes(`museum-${n + 1}`);
        const bone = made(kit, `bone ${n} ${mine}`, () => mine ? bits : bits.map((bit) => ({ ...bit, color: '#6f7f96' }))); // prettier-ignore
        body.add(bone);
      });
      show.add(body);
    }
  }

  private actor(key: string, goal: Goal): Actor {
    const there = this.actors.get(key);
    if (there) return there;
    const group = new Group();
    this.cast.add(group);
    const { x, y, size, near } = goal;
    const actor: Actor = { group, look: '', mesh: null, x, y, size, near, born: this.clock };
    this.actors.set(key, actor);
    return actor;
  }

  protected update(dt: number, t: number) {
    const { state, at, calm, kit, spray } = this;
    if (!state || !at) return;
    this.clock = t;
    const { frame } = state;
    const { mood } = frame;
    const party = mood === 'party';
    const move = (from: number, to: number, speed: number) => (calm ? to : approach(from, to, speed, dt)); // prettier-ignore

    // The night ends outside, and the hall grows warm.
    this.dawn = move(this.dawn, party || frame.late ? 1 : state.dawn, 2.5);
    const { dawn } = this;
    this.sky.color.set(LOOK.night).lerp(TWILIGHT, clamp01(dawn * 1.8)).lerp(DAY, clamp01(dawn * 2 - 1)); // prettier-ignore
    this.star.opacity = clamp01(1.3 - dawn * 1.6);
    this.lamp.intensity = 1.6 + dawn * 0.7;
    this.lamp.color.set('#cfd8ff').lerp(WARM, dawn);
    for (const moon of this.moons) moon.position.y = 4 - dawn * 2.6;
    for (const sun of this.suns) {
      sun.position.y = 0.2 + dawn * 3.4;
      sun.visible = dawn > 0.25;
    }

    // Everybody goes where the frame wants them.
    const { goals } = this;
    let order = 0;
    for (const [key, goal] of goals) {
      const actor = this.actor(key, goal);
      const { key: name, bits } = looksOf(goal.who, goal.wrapped);
      if (actor.look !== name) {
        actor.look = name;
        actor.mesh?.removeFromParent();
        actor.mesh = made(kit, name, () => bits);
        actor.group.add(actor.mesh);
        if (goal.near === 1 && !goal.wrapped && t - actor.born > 0.5) this.puff(goal);
      }
      const speed = goal.held ? 30 : 8;
      actor.x = move(actor.x, goal.x, speed);
      actor.y = move(actor.y, goal.y, speed);
      actor.size = move(actor.size, goal.size, speed);
      actor.near = move(actor.near, goal.near, speed);
      // On its way to its place it flies in a small bow.
      const way = Math.abs(actor.near - goal.near);
      const age = calm ? 1 : clamp01((t - actor.born - order * 0.07) / 0.35);
      const pop = age < 1 ? age * (1 + 0.5 * Math.sin(age * Math.PI)) : 1;
      const beat = Math.sin(t * 6 + order);
      const hop = calm ? 0 : goal.glad || party ? Math.abs(beat) * 0.1 : 0;
      const lift = (goal.up ?? 0) + hop + (goal.held ? 0 : Math.sin(Math.PI * clamp01(way)) * 0.25);
      this.put(actor.group, { x: actor.x, y: actor.y - lift * actor.size, size: Math.max(0.01, actor.size * pop) }, actor.near); // prettier-ignore
      const { mesh } = actor;
      if (mesh) {
        mesh.material = goal.dim ? this.dim : kit.painted;
        mesh.rotation.y = calm ? 0 : goal.glad ? Math.sin(t * 2.2) * 0.55 : Math.sin(t * 0.7 + order * 1.7) * (goal.turns ? 0.3 : 0.1); // prettier-ignore
        mesh.rotation.z = calm ? 0 : goal.up ? Math.sin(t * 9) * 0.05 : party ? beat * 0.06 : 0;
      }
      order++;
    }
    for (const [key, actor] of this.actors)
      if (!goals.has(key)) {
        actor.group.removeFromParent();
        this.actors.delete(key);
      }
    if (mood === 'leaves' && !calm) {
      // One hall goes to the left, and the next one comes.
      this.cast.position.x -= dt * 60;
      this.plinths.position.x -= dt * 60;
      this.fixture.position.x -= dt * 60;
    } else {
      this.fixture.position.x = (this.fixture.userData['x'] as number | undefined) ?? 0;
      this.cast.position.x = this.plinths.position.x = 0;
    }
    for (const group of this.plinths.children) {
      group.position.x = move(group.position.x, group.userData['x'] as number, 8);
      group.position.y = move(group.position.y, group.userData['y'] as number, 8);
    }

    // The trolley, the guard and an early visitor
    if (this.trolley.visible) {
      this.put(this.trolley, at.guest, 2, -0.6);
    }
    const glad = mood === 'glad' || party;
    const jump = calm || !glad ? 0 : Math.abs(Math.sin(t * 7)) * 0.12;
    const { guard } = at;
    const x = party ? Math.max(guard.size * 0.4, at.width * 0.12) : guard.x;
    const size = party ? Math.min(guard.size, at.width * 0.24) : guard.size;
    this.put(this.keeper, { x, y: guard.y - jump * size, size }, 2);
    this.keeper.visible = size > 0;
    this.keeper.rotation.z = calm ? 0 : Math.sin(t * (glad ? 7 : 1.4)) * (glad ? 0.07 : 0.025);
    this.visitor.visible = (frame.late || party) && at.width - at.guest.x > size * 0.4;
    if (this.visitor.visible) {
      const vs = size * 0.86;
      const vx = at.width - vs * (party ? 0.42 : 0.16);
      this.put(this.visitor, { x: vx, y: guard.y - (party ? jump * vs : 0), size: vs }, 2, 0.4);
      this.visitor.rotation.z = calm ? 0 : Math.sin(t * 3) * 0.05;
    }
    if (this.show.visible) {
      const high = Math.min((at.front - at.top) * 0.74, (at.width * 0.62 * 7.4) / 10.4);
      this.put(
        this.show,
        { x: at.width * 0.51, y: at.front - 4, size: (high / 7.4) * BOX },
        2,
        0.8,
      );
      const body = this.show.children[0]!;
      body.position.y = calm ? 0 : Math.abs(Math.sin(t * 5)) * 0.35;
      body.rotation.z = calm ? 0 : Math.sin(t * 2.5) * 0.06;
      body.rotation.y = calm ? 0 : Math.sin(t * 1.6) * 0.3;
    }
    if (party && !calm && t > this.nextBits) {
      this.nextBits = t + 0.05;
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Crumb;
      spec.cover = 1;
      spec.life = 3.4;
      spec.size = 0.34;
      spec.fall = 1.1;
      spec.drag = 0.6;
      spec.curl = 0.8;
      spec.curlRate = 1.3;
      spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
      const across = (Math.random() - 0.5) * (this.width / this.px);
      spray.emit(across, this.eye / this.px + 0.6, 4, (Math.random() - 0.5) * 0.6, -1.8, 0.3);
    }
    spray.update(dt);
  }

  /** Something is unwrapped: a small cloud of gold. */
  private puff({ x, y, size }: Place) {
    if (this.calm) return;
    const { spray } = this;
    for (let n = 0; n < 22; n++) {
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Crumb;
      spec.cover = 1;
      spec.life = 1.1;
      spec.size = 0.3;
      spec.fall = 3;
      spec.drag = 1;
      spec.color.set(n % 2 ? GOLD : DARK_GOLD);
      const a = (n / 22) * Math.PI * 2;
      spray.emit((x - this.width / 2) / this.px, (this.eye - y + size / 2) / this.px, 2, Math.cos(a) * 4, Math.sin(a) * 4 + 1.5, 1); // prettier-ignore
    }
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.sky.dispose();
    this.star.dispose();
    this.dim.dispose();
    this.kit.dispose();
  }
}
const TWILIGHT = new Color('#e58a7a');
const DAY = new Color(LOOK.day);
const WARM = new Color('#fff1d6');
