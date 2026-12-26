import {
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
} from 'three';
import { ball, type Bit, box, shape } from '../../shared/bits/bits';
import { made, solid } from '../../shared/bits/bits-solid';
import { BurningCandle } from '../../shared/three/burning-candle';
import { aimFarCamera } from '../../shared/three/far-camera';
import { roundRect } from '../../shared/three/heap';
import { approach } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { followGone } from '../../shared/three/time-gone';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { candleSpot, lightReach, nightLight } from './volt-candle';
import type { VoltFrame } from './volt-frame';
import { ATTIC, type Face, LOOK, residentBits, ROOMS, wattiBits } from './volt-house';
import {
  DEEP,
  DISTANCE,
  EAVES,
  eyeLevel,
  RESIDENT_Z,
  ROOF,
  UNIT,
  type VoltLayout,
  voltLayout,
} from './volt-layout';
import { CELLAR, CELLAR_HIGH, houseOf, type RoomCount, roomBox } from './volt-plans';
import { faceOf, veilOf } from './volt-scene';

/** What the house has to know: battery, cables and lamps are drawn over it, sharp to the pixel. */
export type VoltState = Pick<VoltFrame, 'rooms' | 'mood' | 'late' | 'number'> & {
  readonly lamps: readonly { readonly n: number; readonly glow: number }[];
  readonly residents: readonly { readonly n: number; readonly mood: string }[];
  readonly timed: boolean;
  /** 0: the candle beside the house is new, at 1 it goes out. */
  readonly evening: number;
};

const CONFETTI = ['#ffc21a', '#e7609c', '#8b5cd6', '#5fc6e8', '#8fd05a'];
const WALL = -11;

/** Behind the house: a child's room at night, with the moon in the window. */
const windowBits: readonly Bit[] = [
  box('#6b66b8', 0, 0, 7.4, 8, { r: 0.4, deep: 0.3 }),
  box('#141a4d', 0, 0, 6.5, 7.1, { r: 0.2, z: 0.24, deep: 0.05 }),
  ball('#fff1b8', 1.3, -1.7, 2, 2, { z: 0.28, deep: 0.05 }),
  ball('#141a4d', 0.8, -1.95, 1.7, 1.7, { z: 0.31, deep: 0.05 }),
  ...[[-2, -2.4, 0.26], [-1.1, -0.6, 0.18], [-2.3, 0.9, 0.2], [0.4, 0.6, 0.16], [2.2, 0.8, 0.22]].map(([x, y, r]) => ball('#fff8dc', x!, y!, r!, r!, { z: 0.28, deep: 0.05 })), // prettier-ignore
  shape('#0d1138', [[-3.2, 3.5], [-3.2, 2.2], [-1.6, 1.7], [0.4, 2.5], [2, 1.9], [3.2, 2.4], [3.2, 3.5]], { z: 0.3, deep: 0.05 }), // prettier-ignore
  box('#6b66b8', 0, 0, 0.3, 7.2, { z: 0.36, deep: 0.16 }),
  box('#6b66b8', 0, 0.2, 6.6, 0.3, { z: 0.36, deep: 0.16 }),
  box('#7f79cc', 0, 4.1, 8, 0.5, { z: 0.05, deep: 0.8 }),
];
/** Building blocks and a ball on the table. */
const blockBits: readonly Bit[] = [
  box('#e2574c', -0.9, -0.75, 1.5, 1.5, { r: 0.14, deep: 1.4 }),
  box('#4aa7d8', 0.8, -0.75, 1.5, 1.5, { r: 0.14, deep: 1.4 }),
  box('#ffc93d', 0, -2.2, 1.5, 1.5, { r: 0.14, deep: 1.4, turn: 6 }),
];

interface Room {
  readonly n: number;
  readonly veil: MeshBasicMaterial;
  readonly lamp: PointLight;
  readonly who: Group;
  readonly faces: Readonly<Record<Face, Mesh>>;
  readonly floor: number;
  glow: number;
}

/**
 * The doll's house, cut open, on a table at night. Its front is where `voltLayout` says; the camera
 * looks straight at it, so everything on the front fits the cables that are drawn over it.
 */
export class VoltWorld extends Stage implements StateWorld<VoltState> {
  private readonly kit = new Kit();
  private readonly scenery = new Group();
  private readonly house = new Group();
  private readonly sky = new HemisphereLight('#dcd8ff', '#6b5a78', 1.5);
  private readonly spray = new ParticleSystem({ capacity: 220 });
  private readonly attic = new MeshStandardMaterial({ color: LOOK.low, roughness: 0.8 });
  private readonly atticGoal = new Color();
  private readonly watti: Readonly<Record<'glad' | 'shut', Mesh>>;
  /** The time: a candle on the table that burns down, and its light on the front of the house. */
  private candle?: BurningCandle;
  private readonly candlelight = new PointLight('#ffb35c', 0, 20, 1);
  private reach = 20;
  private gone = 0;
  private rooms: readonly Room[] = [];
  private state?: VoltState;
  private sized = false;
  private built = '';
  private aimed = '';
  private high = 10;
  private half = 10;
  private nextBits = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: LOOK.night, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-8, 14, 26);
    sun.intensity = 1.5;
    sun.color.set('#f2edff');
    fill.intensity = 0.7;
    this.watti = {
      glad: made(kit, 'watti glad', () => wattiBits('glad')),
      shut: made(kit, 'watti shut', () => wattiBits('shut')),
    };
    scene.add(this.sky, this.scenery, this.house, this.spray, this.candlelight);
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.arrange(this.state);
  }
  setState(state: VoltState) {
    this.state = state;
    if (this.sized) this.arrange(state);
    for (const room of this.rooms) {
      const mood = state.residents[room.n - 1]?.mood ?? 'waits';
      const which = faceOf(mood);
      for (const face of ['glad', 'shut', 'cross'] as const) room.faces[face].visible = face === which; // prettier-ignore
    }
    this.watti.shut.visible = state.late;
    this.watti.glad.visible = !state.late;
  }

  private arrange(state: VoltState) {
    const { width, height, kit, scenery, around } = this;
    const key = `${width} ${height} ${state.rooms} ${state.timed} ${around.top} ${around.bottom}`;
    if (this.aimed === key) return;
    this.aimed = key;
    const at = voltLayout(width, height, state);
    const plan = houseOf(state.rooms);
    const scale = at.scale * UNIT;
    // The world's middle is on the front, in the middle of the house and as high as the eye.
    const [cx, cy] = [width / 2, at.top + eyeLevel(state.rooms) * at.scale];
    aimFarCamera(this.camera, { width, height, scale, cx, cy }, { pitch: 0, distance: DISTANCE });
    this.half = width / 2 / scale;
    this.high = cy / scale;
    this.raise(state.rooms);

    const table = (eyeLevel(state.rooms) - plan.bottom) / UNIT;
    const wide = ((width + around.left + around.right) / scale) * 1.4 + 10;
    const tall = ((height + around.top + around.bottom) / scale) * 1.6 + 20;
    scenery.clear();
    const wall = new Mesh(kit.plane, kit.mat(LOOK.night));
    wall.scale.set(wide, tall * 2, 1);
    wall.position.z = WALL;
    const low = new Mesh(kit.plane, kit.mat(LOOK.low));
    low.scale.set(wide, 7, 1);
    low.position.set(0, table + 2, WALL + 0.02);
    const rail = new Mesh(solid(roundRect(1, 0.4, 0.05), 0.3, 0.04), kit.mat('#4d479a'));
    rail.scale.x = wide;
    rail.position.set(0, table + 5.5, WALL);
    const top = new Mesh(kit.plane, kit.mat(LOOK.table));
    top.rotation.x = -Math.PI / 2;
    top.scale.set(wide, 46, 1);
    top.position.set(0, table - 0.25, WALL + 23);
    // Under the edge of the table, behind the controls, it goes on in the same colour.
    const edge = new Mesh(kit.plane, kit.mat('#70452b'));
    edge.scale.set(wide, tall, 1);
    edge.position.set(0, table - 2.2 - tall / 2, 3);
    scenery.add(wall, low, rail, top, edge);
    const roof = (plan.width / 2 + EAVES) / UNIT;
    const window = made(kit, 'window', () => windowBits);
    const side = Math.max(roof + 4.2, Math.min(this.half - 2, roof + 9));
    window.position.set(this.half > roof + 3 ? -side : 0, this.half > roof + 3 ? 1 : this.high + 3.6, WALL); // prettier-ignore
    scenery.add(window);
    this.light(state.rooms, at, cx, table - 0.25);
    if (this.half > roof + 2.6) {
      const blocks = made(kit, 'blocks', () => blockBits);
      blocks.position.set(roof + 2.4, table - 0.25, 0);
      scenery.add(blocks);
    }
  }

  /** Puts the candle on the table: a new one for every size. */
  private light(rooms: RoomCount, at: VoltLayout, cx: number, table: number) {
    const { kit, scenery } = this;
    const scale = at.scale * UNIT;
    const spot = candleSpot(at, rooms);
    const radius = spot.radius / scale;
    this.candle?.dispose();
    const candle = new BurningCandle(kit, { radius, tall: spot.tall / scale });
    const dish = kit.can(kit.mat('#c98a2e'), radius * 1.6, radius * 0.3, 0, radius * 0.1, 0);
    candle.position.set((spot.x - cx) / scale, table, 1.4);
    candle.add(dish);
    scenery.add(candle);
    this.candle = candle;
    this.reach = (at.width / 2 / scale) * 1.4 + 12;
  }
  /** The candle burns down, its light gets smaller and the night darker. */
  private burn(state: VoltState, dt: number, t: number) {
    const { candle, candlelight, calm } = this;
    this.gone = followGone(this.gone, state.evening, dt, calm);
    const { gone } = this;
    const night = nightLight(gone);
    this.sky.intensity = 1.5 * night;
    this.sun.intensity = 1.5 * night;
    this.fill.intensity = 0.7 * night;
    if (!candle) return;
    const out = state.late && state.evening >= 1;
    candle.update(gone, out, t, calm);
    if (!calm) candle.smoke(this.spray, t);
    const flick = calm ? 1 : 1 + Math.sin(t * 11) * 0.03 + Math.sin(t * 7.3) * 0.03;
    const { x, y, z } = candle.position;
    candlelight.position.set(x + 1, y + candle.flameAt, z + 3);
    candlelight.distance = Math.max(0.01, this.reach * lightReach(gone) * flick);
    candlelight.intensity = out ? 0 : 16;
  }

  /** Builds the house itself: once for each number of rooms. */
  private raise(rooms: RoomCount) {
    if (this.built === `${rooms}`) return;
    this.built = `${rooms}`;
    const { kit, house } = this;
    for (const { lamp, veil } of this.rooms) {
      lamp.dispose();
      veil.dispose();
    }
    house.clear();
    const plan = houseOf(rooms);
    const [middle, eye] = [plan.width / 2, eyeLevel(rooms)];
    const X = (x: number) => (x - middle) / UNIT;
    const Y = (y: number) => (eye - y) / UNIT;
    /** A flat piece of a room: its middle, its size and which way it looks. */
    const pane = (
      color: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      turn: 'back' | 'floor' | 'left' | 'right' = 'back',
    ) => {
      // prettier-ignore
      const mesh = new Mesh(kit.plane, kit.mat(color));
      mesh.scale.set(w, h, 1);
      mesh.position.set(x, y, z);
      if (turn === 'floor') mesh.rotation.x = -Math.PI / 2;
      if (turn === 'left') mesh.rotation.y = Math.PI / 2;
      if (turn === 'right') mesh.rotation.y = -Math.PI / 2;
      return mesh;
    };
    const bar = (
      color: string,
      x: number,
      y: number,
      w: number,
      h: number,
      z: number,
      deep: number,
    ) => {
      // prettier-ignore
      const mesh = made(kit, `bar ${color} ${w} ${h} ${deep}`, () => [box(color, 0, 0, w, h, { r: 0.1, deep })]); // prettier-ignore
      mesh.position.set(x, y, z);
      return mesh;
    };

    this.rooms = Array.from({ length: rooms }, (_, k): Room => {
      const n = k + 1;
      const look = ROOMS[k % ROOMS.length]!;
      const { x, y, w, h } = roomBox(plan, n);
      const [cx, wide, tall] = [X(x + w / 2), w / UNIT, h / UNIT];
      const [floor, ceiling] = [Y(y + h), Y(y)];
      const mid = (floor + ceiling) / 2;
      house.add(
        pane(look.wall, cx, mid, -DEEP, wide, tall),
        pane(look.floor, cx, floor + 0.01, -DEEP / 2, wide, DEEP, 'floor'),
        pane(look.stripe, cx - wide / 2, mid, -DEEP / 2, DEEP, tall, 'left'),
        pane(look.stripe, cx + wide / 2, mid, -DEEP / 2, DEEP, tall, 'right'),
      );
      for (let at = -wide / 2 + 0.9; at < wide / 2 - 0.4; at += 1.75)
        house.add(pane(look.stripe, cx + at, mid, -DEEP + 0.02, 0.6, tall));
      const by = wide / 2 - 5.5;
      const left = made(kit, `left ${n}`, () => look.left);
      left.position.set(cx - by, floor, -DEEP + 0.05);
      const right = made(kit, `right ${n}`, () => look.right);
      right.position.set(cx + by, floor, -DEEP + 0.05);
      const who = new Group();
      who.position.set(cx, floor, RESIDENT_Z - 0.9);
      const faces = {
        glad: made(kit, `who ${n} glad`, () => residentBits(n, 'glad')),
        shut: made(kit, `who ${n} shut`, () => residentBits(n, 'shut')),
        cross: made(kit, `who ${n} cross`, () => residentBits(n, 'cross')),
      };
      who.add(faces.glad, faces.shut, faces.cross);
      const veil = new MeshBasicMaterial({ color: LOOK.veil, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }); // prettier-ignore
      const dark = new Mesh(kit.plane, veil);
      dark.scale.set(wide, tall, 1);
      dark.position.set(cx, mid, -0.02);
      dark.renderOrder = 5;
      const lamp = new PointLight('#ffdf9a', 0, 15, 1.6);
      lamp.position.set(cx, ceiling - 2.6, -0.6);
      house.add(left, right, who, dark, lamp);
      return { n, veil, lamp, who, faces, floor, glow: 0 };
    });

    // The cellar of stone.
    const [bottom, ground] = [Y(plan.bottom), Y(CELLAR)];
    const wide = plan.width / UNIT;
    const low = CELLAR_HIGH / UNIT;
    house.add(
      pane(LOOK.cellar, 0, (bottom + ground) / 2, -DEEP, wide, low),
      pane(LOOK.cellarFloor, 0, bottom + 0.01, -DEEP / 2, wide, DEEP, 'floor'),
      pane(LOOK.stone, -wide / 2, (bottom + ground) / 2, -DEEP / 2, DEEP, low, 'left'),
      pane(LOOK.stone, wide / 2, (bottom + ground) / 2, -DEEP / 2, DEEP, low, 'right'),
    );
    for (let row = 0; row < 5; row++)
      for (let at = 0; at < 4; at++) {
        if ((row * 3 + at * 5) % 4 > 1) continue;
        const stone = bar(LOOK.stone, (at - 1.5) * (wide / 4) + (row % 2 ? 0.8 : -0.8), ground - 1.1 - row * 1.35, 2.3, 1, -DEEP, 0.14); // prettier-ignore
        house.add(stone);
      }

    // The frame: floors, walls, the roof and its round window.
    const roomsTop = Y(plan.top);
    const all = roomsTop - bottom;
    for (const x of [-wide / 2 - 0.16, wide / 2 + 0.16])
      house.add(bar(LOOK.frame, x, (roomsTop + bottom) / 2, 0.5, all + 0.4, -DEEP, DEEP + 0.1));
    for (let y = plan.top - 2; y <= CELLAR; y += 36)
      house.add(bar(LOOK.frame, 0, Y(y), wide + 0.8, 1, -DEEP, DEEP + 0.06));
    house.add(bar(LOOK.frame, 0, bottom - 0.1, wide + 0.8, 0.4, -DEEP, DEEP + 0.2));
    if (rooms > 1)
      house.add(bar(LOOK.frame, 0, (roomsTop + ground) / 2, 0.4, roomsTop - ground, -DEEP, DEEP)); // prettier-ignore
    const eaves = wide / 2 + EAVES / UNIT;
    const peak = ROOF / UNIT;
    const gable = made(kit, `gable ${rooms}`, () => [
      shape(
        LOOK.roof,
        [
          [-eaves + 0.5, 0.5],
          [0, 0.4 - peak],
          [eaves - 0.5, 0.5],
        ],
        { deep: DEEP },
      ),
      // The two slopes, a little further out than the wall under them.
      shape(LOOK.tile, [[-eaves, 0.5], [0, -peak], [0, 0.75 - peak], [-eaves + 1.7, 0.5]], { z: 0.02, deep: DEEP + 0.5 }), // prettier-ignore
      shape(LOOK.tile, [[eaves, 0.5], [0, -peak], [0, 0.75 - peak], [eaves - 1.7, 0.5]], { z: 0.02, deep: DEEP + 0.5 }), // prettier-ignore
      box(LOOK.frameEdge, eaves * 0.45, -peak * 0.72, 1.1, 1.7, { r: 0.1, z: 1.4, deep: 1.1 }),
    ]);
    gable.position.set(0, roomsTop + 0.5, -DEEP - 0.1);
    const [ax, ay] = [0, roomsTop - ATTIC.y];
    const rim = new Mesh(kit.shape('rim', () => solid(roundRect(ATTIC.r * 2 + 0.5, ATTIC.r * 2 + 0.5, ATTIC.r + 0.25), 0.3, 0.05)), kit.mat(LOOK.frame)); // prettier-ignore
    rim.position.set(ax, ay, 0);
    const pit = new Mesh(kit.disc, this.attic);
    pit.scale.setScalar(ATTIC.r);
    pit.position.set(ax, ay, 0.36);
    for (const one of [this.watti.glad, this.watti.shut]) {
      one.scale.setScalar(0.72);
      one.position.set(ax, roomsTop - 0.25, 0.4);
    }
    house.add(gable, rim, pit, this.watti.glad, this.watti.shut);
  }

  protected update(dt: number, t: number) {
    const { state, calm, rooms, spray } = this;
    if (!state) return;
    const party = state.mood === 'party';
    this.burn(state, dt, t);
    for (const room of rooms) {
      const goal = state.lamps[room.n - 1]?.glow ?? 0;
      room.glow = calm ? goal : approach(room.glow, goal, 14, dt);
      room.lamp.intensity = room.glow * 26;
      const dark = veilOf(goal);
      room.veil.opacity = calm ? dark : approach(room.veil.opacity, dark, 12, dt);
      const glad = goal > 0.8 && (state.mood === 'glad' || party);
      const hop = calm || !glad ? 0 : Math.abs(Math.sin(t * 5 + room.n)) * 0.5;
      room.who.position.y = room.floor + hop;
      room.who.rotation.z = calm ? 0 : Math.sin(t * 1.3 + room.n * 2) * 0.025;
    }
    const bright = state.mood === 'glad' || party;
    this.atticGoal.set(bright ? LOOK.glow : LOOK.low);
    this.attic.color.lerp(this.atticGoal, calm ? 1 : Math.min(1, dt * 8));
    this.attic.emissive.copy(this.attic.color).multiplyScalar(bright ? 0.6 : 0.1);
    if (!calm) {
      const sway = Math.sin(t * (bright ? 6 : 1.1)) * (bright ? 0.12 : 0.05);
      this.watti.glad.rotation.z = sway;
      this.watti.shut.rotation.z = Math.sin(t * 0.8) * 0.04;
    }
    if (party && !calm && t > this.nextBits) {
      this.nextBits = t + 0.06;
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Crumb;
      spec.cover = 1;
      spec.life = 3.4;
      spec.size = 0.32;
      spec.fall = 1.1;
      spec.drag = 0.6;
      spec.curl = 0.8;
      spec.curlRate = 1.3;
      spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
      const x = (Math.random() - 0.5) * Math.min(30, this.half * 2);
      spray.emit(x, this.high + 0.6, 1.5, (Math.random() - 0.5) * 0.6, -1.6, 0.3);
    }
    spray.update(dt);
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.attic.dispose();
    this.candle?.dispose();
    this.candlelight.dispose();
    for (const { veil } of this.rooms) veil.dispose();
    this.kit.dispose();
  }
}
