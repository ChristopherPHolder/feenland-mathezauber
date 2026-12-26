import { kilosIn, type Rider, underOf } from './tub-boards';
import { CLIMBS, FALL, goalCubes, type Goal, HOP, overGoal, SETS_OFF, SPILLS, TIPS, type TubFrame, waterIn } from './tub-frame'; // prettier-ignore
import { ridersOf } from './tub-game';
import { BANK, BOAT, cellsHigh, CUBE, DECK, deckOf, GLASS, HOLD, SEAT, type TubLayout } from './tub-layout'; // prettier-ignore
import { STUFF, swims, weightOf } from './tub-stuff';
import { Surface } from './tub-water';

export type Mood = 'waits' | 'hops' | 'glad' | 'oh';
export interface Body {
  x: number;
  y: number;
  /** Leans to the right, in radians. */
  turn: number;
  flip: boolean;
  goal: Goal;
  /** On its place; through the air; in the water; on the raft or the boat; and in the water, but not for long. */
  phase: 'rest' | 'arc' | 'water' | 'seat' | 'swims';
  readonly from: { x: number; y: number };
  readonly to: { x: number; y: number };
  lift: number;
  t: number;
  time: number;
  speed: number;
}
/** For the drops and the bubbles. */
export interface Happens {
  readonly what: 'splash' | 'thud' | 'wet';
  readonly x: number;
  readonly y: number;
  readonly power: number;
}

/** How far the raft leans when one side is heavier by one. */
export const LEAN = (2.3 * Math.PI) / 180;
const OVER = (34 * Math.PI) / 180;
const same = (a: Goal, b: Goal) => JSON.stringify(a) === JSON.stringify(b);
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/**
 * Everything that moves in the bath: what falls, floats, sinks and tips over, and the waves. The 3D
 * world, the flat scene and the films all draw what this says, so they show the same.
 */
export class Tub {
  bodies: Body[] = [];
  water = new Surface(-4, 4);
  /** How high the water stands: 0 in the bath, in the glass what the cubes push up. */
  level = 0;
  /** The raft leans to the right. */
  lean = 0;
  /** The deck of the boat over the water: every kilo pushes it down. */
  deck = 0;
  readonly hero = { x: 0, y: 0, turn: 0, mood: 'waits' as Mood, right: true };
  readonly happened: Happens[] = [];
  private leanSpeed = 0;
  private deckSpeed = 0;
  private frame?: TubFrame;
  private at?: TubLayout;
  private calm = false;
  private number = -1;
  private seen = 0;
  private solvedFor = 0;
  private sadFor = 0;
  private time = 0;
  /** The raft goes over: since when, who sat where, and to which side. */
  private tip: { t: number; done: 0 | 1; riders: readonly (number | null)[]; side: number } | null = null; // prettier-ignore
  private spill: { t: number; who: number; wet: boolean } | null = null;

  take(frame: TubFrame, at: TubLayout, calm = false) {
    const fresh = frame.number !== this.number;
    const grown = !!this.at && (this.at.half !== at.half || this.at.floor !== at.floor || this.at.glass !== at.glass); // prettier-ignore
    this.frame = frame;
    this.at = at;
    this.calm = calm;
    if (fresh || grown || !this.bodies.length) {
      this.number = frame.number;
      const { half, glass } = at;
      this.water = frame.board.kind === 'rise' ? new Surface(glass - GLASS / 2, glass + GLASS / 2, 15) : new Surface(-half, half); // prettier-ignore
      this.tip = this.spill = null;
      this.solvedFor = this.sadFor = 0;
      this.lean = this.leanSpeed = 0;
      this.bodies = frame.goals.map((goal, n) => {
        const body: Body = { x: 0, y: 0, turn: 0, flip: false, goal, phase: 'rest', from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, lift: 0, t: 0, time: 1, speed: 0 }; // prettier-ignore
        this.settle(body, n);
        return body;
      });
      this.level = this.wanted();
      this.lean = frame.lean * LEAN;
      this.deck = this.deckWanted();
      this.deckSpeed = 0;
      this.bodies.forEach((body, n) => this.settle(body, n));
      this.seen = frame.last.n;
      if (frame.solved) this.solvedFor = 99;
      this.move(0);
      return;
    }
    if (frame.last.n !== this.seen) {
      this.seen = frame.last.n;
      const { what, who, riders } = frame.last;
      if (['lost', 'over', 'low', 'tips', 'leans'].includes(what)) this.sadFor = 1.5;
      if (!calm && what === 'tips') this.tips(riders);
      if (!calm && what === 'over') {
        this.spill = { t: 0, who, wet: false };
        this.send(this.bodies[who]!, overGoal(frame)!, who);
      }
    }
    if (!this.tip)
      frame.goals.forEach((goal, n) => {
        const body = this.bodies[n]!;
        if (this.spill?.who === n || same(goal, body.goal)) return;
        if (calm) {
          body.goal = goal;
          this.settle(body, n);
        } else this.send(body, goal, n);
      });
    if (calm) {
      this.level = this.wanted();
      this.lean = frame.lean * LEAN;
      this.deck = this.deckWanted();
      this.bodies.forEach((body, n) => this.settle(body, n));
      this.water.still();
      if (frame.solved) this.solvedFor = 99;
      this.move(0);
    }
  }

  // ---- Where things go ----------------------------------------------------------------------------------

  /** Puts it where it belongs, at once. */
  private settle(body: Body, n: number) {
    const { x, y } = this.end(body.goal, n);
    body.x = x;
    body.y = y;
    body.turn = 0;
    body.speed = 0;
    body.flip = body.goal.at === 'glass' && body.goal.flip;
    const { at } = body.goal;
    body.phase = at === 'rack' ? 'rest' : at === 'seat' || at === 'boat' ? 'seat' : 'water';
  }
  private end(goal: Goal, n: number): { x: number; y: number } {
    const { rack, floor, glass } = this.at!;
    if (goal.at === 'rack') return rack[n] ?? { x: 0, y: 0 };
    if (goal.at === 'seat') return this.onRaft(goal.seat);
    if (goal.at === 'boat') return this.onBoat(goal.place);
    if (goal.at === 'glass') return { x: glass + goal.x, y: goal.swims ? this.level - this.half(n) : goal.y }; // prettier-ignore
    return { x: goal.x, y: goal.at === 'sink' ? floor : -this.draft(n) };
  }
  private draft(n: number): number {
    const { board } = this.frame!;
    return board.kind === 'hop' ? swims(board.things[n]!).draft : 0;
  }
  /** Half as high as the piece is: so deep a wooden one lies in the water. */
  private half(n: number): number {
    const { board } = this.frame!;
    return board.kind === 'rise' ? (cellsHigh(board.pieces[n]!.cubes) * CUBE) / 2 : 0;
  }
  private onBoat(place: number) {
    return { x: HOLD[place]!, y: this.deck + this.water.at(0, this.calm) * 0.5 };
  }
  /** Every kilo that stands on the boat pushes it down; if it is far too much, water runs over the deck. */
  private deckWanted(): number {
    const { board } = this.frame!;
    if (board.kind !== 'load') return 0;
    const there = this.bodies.flatMap(({ goal, phase }, n) => (goal.at === 'boat' && phase !== 'arc' ? [board.cargo[n]!] : [])); // prettier-ignore
    return Math.max(-0.22, deckOf(kilosIn([...board.start, ...there])));
  }
  private onRaft(seat: number) {
    const x = seat * SEAT;
    return { x: x * Math.cos(this.lean), y: DECK + this.water.at(0, this.calm) * 0.7 - x * Math.sin(this.lean) }; // prettier-ignore
  }
  private send(body: Body, goal: Goal, n: number) {
    body.goal = goal;
    body.phase = 'arc';
    body.t = 0;
    body.time = FALL;
    Object.assign(body.from, { x: body.x, y: body.y });
    const end = this.end(goal, n);
    // Into the water it goes over the place where it wants to be.
    if (goal.at === 'float' || goal.at === 'sink') end.y = 0;
    if (goal.at === 'glass') end.y = Math.max(end.y, this.level - 0.2);
    Object.assign(body.to, end);
    const over = goal.at === 'glass' ? this.at!.ledge + 0.9 : 0;
    body.lift = Math.max(goal.at === 'seat' || goal.at === 'boat' || goal.at === 'rack' ? 0.6 : 0.35, over - Math.max(body.y, end.y)); // prettier-ignore
  }
  private tips(riders: readonly (number | null)[]) {
    const board = this.frame!.board;
    const lean = ridersOf(board, riders).reduce((sum, { who, seat }: Rider) => sum + weightOf(who) * seat, 0); // prettier-ignore
    this.tip = { t: 0, done: 0, riders, side: Math.sign(lean) };
    riders.forEach((seat, n) => {
      const body = this.bodies[n]!;
      if (seat !== null && !same(body.goal, { at: 'seat', seat })) this.send(body, { at: 'seat', seat }, n); // prettier-ignore
    });
  }

  // ---- Every moment ------------------------------------------------------------------------------------------

  step(dt: number) {
    if (!this.frame || !this.at || this.calm) return;
    this.time += dt;
    this.sadFor = Math.max(0, this.sadFor - dt);
    if (this.frame.solved) this.solvedFor += dt;
    this.water.step(dt);
    this.goOver(dt);
    this.goOut(dt);
    this.move(dt);
  }
  /** The raft tips over, everybody swims, and climbs out again. */
  private goOver(dt: number) {
    const { tip, bodies } = this;
    if (!tip) return;
    tip.t += dt;
    if (!tip.done && tip.t >= TIPS) {
      tip.done = 1;
      for (const body of bodies) {
        if (body.goal.at !== 'seat') continue;
        body.phase = 'arc';
        body.t = 0;
        body.time = 0.34;
        Object.assign(body.from, { x: body.x, y: body.y });
        const half = this.at!.half - 0.6;
        const far = body.x + tip.side * (0.7 + Math.abs(body.goal.seat) * 0.12);
        Object.assign(body.to, { x: Math.max(-half, Math.min(half, far)), y: -0.3 });
        body.lift = 0.3;
        body.goal = { at: 'float', x: body.to.x };
      }
    }
    if (tip.t >= CLIMBS) {
      this.tip = null;
      this.frame!.goals.forEach((goal, n) => {
        if (!same(goal, bodies[n]!.goal)) this.send(bodies[n]!, goal, n);
      });
    }
  }
  /** The piece that was one too many comes out again. */
  private goOut(dt: number) {
    const { spill, bodies } = this;
    if (!spill) return;
    spill.t += dt;
    const { ledge, glass } = this.at!;
    const boat = this.frame!.board.kind === 'load';
    if (boat && !spill.wet && this.deck < 0.05) {
      spill.wet = true;
      this.water.splash(0, 1.6, 1.4);
      for (const side of [-1, 1]) this.happened.push({ what: 'wet', x: side * BOAT, y: 0, power: 1 }); // prettier-ignore
    }
    if (!boat && !spill.wet && this.level > ledge + 0.12) {
      spill.wet = true;
      this.happened.push({ what: 'wet', x: glass + GLASS / 2 + 0.3, y: ledge, power: 1 });
    }
    if (spill.t < SPILLS) return;
    this.spill = null;
    this.send(bodies[spill.who]!, { at: 'rack' }, spill.who);
  }
  private splash(x: number, y: number, power: number) {
    this.water.splash(x, power * 3.4, this.frame!.board.kind === 'rise' ? 0.6 : 0.45);
    this.happened.push({ what: 'splash', x, y, power });
  }

  private move(dt: number) {
    const { frame, at, calm, bodies } = this;
    if (!frame || !at) return;
    const { board } = frame;
    if (board.kind === 'rise') {
      const wants = this.wanted();
      this.level += calm ? wants - this.level : (wants - this.level) * Math.min(1, dt * 9);
    }
    if (board.kind === 'load') {
      const wants = this.deckWanted();
      if (calm) this.deck = wants;
      else {
        this.deckSpeed += ((wants - this.deck) * 34 - this.deckSpeed * 6) * dt;
        this.deck += this.deckSpeed * dt;
      }
    }
    // The raft leans to the heavier side, once whoever makes it heavy sits there.
    if (board.kind === 'raft' && !calm) {
      let lean = 0;
      bodies.forEach((body, n) => {
        if (body.phase === 'seat' && body.goal.at === 'seat') lean += weightOf(board.crew[n] ?? board.aboard[n - board.crew.length]!.who) * body.goal.seat; // prettier-ignore
      });
      const goes = this.tip && this.tip.t >= TIPS - 0.25 && this.tip.t < TIPS + 0.45;
      const to = goes ? this.tip!.side * OVER : lean * LEAN;
      this.leanSpeed += ((to - this.lean) * (goes ? 60 : 26) - this.leanSpeed * 4.5) * dt;
      this.lean += this.leanSpeed * dt;
    }
    bodies.forEach((body, n) => this.go(body, n, dt));
    this.walk(dt);
  }
  /** So high the cubes in the glass push the water up, as far as they are under it. */
  private wanted(): number {
    const frame = this.frame!;
    const { board } = frame;
    if (board.kind !== 'rise') return 0;
    let cubes = goalCubes(frame);
    this.bodies.forEach((body, n) => {
      if (body.goal.at !== 'glass') return;
      const piece = board.pieces[n]!;
      if (!this.calm && body.phase === 'arc') return;
      // Wood pushes away what it weighs, however it bobs.
      if (this.calm || body.goal.swims) return void (cubes += underOf(piece));
      cubes += piece.cubes * clamp01((this.level - body.y) / (cellsHigh(piece.cubes) * CUBE));
    });
    return waterIn(cubes);
  }
  private go(body: Body, n: number, dt: number) {
    const { at, water, calm, time } = this;
    const { goal } = body;
    if (body.phase === 'arc') {
      body.t += dt;
      const p = clamp01(body.t / body.time);
      if (goal.at === 'seat') Object.assign(body.to, this.onRaft(goal.seat));
      if (goal.at === 'boat') Object.assign(body.to, this.onBoat(goal.place));
      const falls = goal.at !== 'rack' && goal.at !== 'seat' && goal.at !== 'boat';
      const down = falls ? p * p : p;
      body.x = body.from.x + (body.to.x - body.from.x) * (falls ? 1 - (1 - p) ** 1.6 : p);
      body.y = body.from.y + (body.to.y - body.from.y) * down + body.lift * 4 * p * (1 - p);
      body.turn *= Math.max(0, 1 - dt * 12);
      if (goal.at === 'glass' && p > 0.4) body.flip = goal.flip;
      if (goal.at === 'rack') body.flip = false;
      if (p < 1) return;
      if (goal.at === 'rack') return void Object.assign(body, body.to, { phase: 'rest' });
      if (goal.at === 'seat') return void (body.phase = 'seat');
      if (goal.at === 'boat') {
        body.phase = 'seat';
        for (const side of [-1, 1]) this.water.splash(side * BOAT, this.powerOf(n) * 1.3, 0.5);
        for (const side of [-1, 1]) this.happened.push({ what: 'splash', x: side * BOAT, y: 0, power: 0.1 }); // prettier-ignore
        return;
      }
      body.phase = 'water';
      body.speed = goal.at === 'glass' ? -2.4 : -4.2;
      this.splash(body.x, goal.at === 'glass' ? this.level : 0, this.powerOf(n));
      return;
    }
    if (body.phase === 'seat' && goal.at === 'seat') {
      Object.assign(body, this.onRaft(goal.seat));
      body.turn = this.lean;
      return;
    }
    if (body.phase === 'seat' && goal.at === 'boat') return void Object.assign(body, this.onBoat(goal.place), { turn: 0 }); // prettier-ignore
    if (body.phase !== 'water' || calm) return;
    if (goal.at === 'glass' && goal.swims) {
      // Wood comes up again, and half of it looks out. It makes way for what falls in, as the duck does.
      body.speed += ((this.level + water.at(at!.glass) * 0.5 - this.half(n) + this.jump * 1.3 - body.y) * 60 - body.speed * 6) * dt; // prettier-ignore
      body.y += body.speed * dt;
      body.x += (at!.glass + goal.x - body.x) * Math.min(1, dt * 8);
      return;
    }
    if (goal.at === 'float') {
      const swims = this.frame!.board.kind === 'raft';
      const draft = swims ? 0.45 : this.draft(n);
      body.speed += ((water.at(body.x) - draft - body.y) * 60 - body.speed * 5) * dt;
      body.y += body.speed * dt;
      const slope = (water.at(body.x + 0.3) - water.at(body.x - 0.3)) / 0.6;
      const turn = -Math.atan(slope) * 0.8 + (swims ? Math.sin(time * 9 + n) * 0.14 : 0);
      body.turn += (turn - body.turn) * Math.min(1, dt * 10);
      return;
    }
    const floor = goal.at === 'glass' ? goal.y : at!.floor;
    if (body.y <= floor) return;
    const before = body.y;
    body.speed += (-(goal.at === 'glass' ? 3.1 : 2.6) - body.speed) * Math.min(1, dt * 5);
    body.y = Math.max(floor, body.y + body.speed * dt);
    const x = goal.at === 'glass' ? at!.glass + goal.x : goal.at === 'sink' ? goal.x : body.x;
    const left = clamp01((body.y - floor) / 1.4);
    body.x += (x + (goal.at === 'sink' ? Math.sin(time * 5.5 + n) * 0.13 * left : 0) - body.x) * Math.min(1, dt * 8); // prettier-ignore
    body.turn = goal.at === 'sink' ? Math.sin(time * 5.5 + n + 1) * 0.22 * left : 0;
    if (before > floor && body.y <= floor) {
      body.x = x;
      body.turn = 0;
      this.happened.push({ what: 'thud', x: body.x, y: floor, power: this.powerOf(n) });
    }
  }
  private powerOf(n: number): number {
    const { board } = this.frame!;
    if (board.kind === 'hop') return 0.35 + STUFF[board.things[n]!].size * 0.24;
    if (board.kind === 'rise') return 0.3 + (board.pieces[n]?.cubes ?? 1) * 0.13;
    if (board.kind === 'load') return 0.3 + (board.cargo[n]?.kilos ?? 1) * 0.08;
    return 0.75;
  }

  // ---- The one it is all about ----------------------------------------------------------------------------------

  /** The mouse hops across, the crab dances, and the duck gets out. */
  private walk(dt: number) {
    const { hero, frame, at, water, calm, time, bodies, solvedFor } = this;
    if (!frame || !at) return;
    const { board, solved, mood } = frame;
    const { half } = at;
    const glad = solved && (mood === 'glad' || mood === 'party');
    const joy = glad && !calm ? Math.abs(Math.sin(time * 7)) * 0.32 : 0;
    hero.turn = 0;
    hero.right = true;
    hero.mood = glad ? 'glad' : this.sadFor > 0 ? 'oh' : 'waits';
    if (board.kind === 'rise') {
      const { glass, ledge } = at;
      const p = solved ? clamp01((solvedFor - 1.35) / 0.55) : 0;
      // On a block of wood it sits on top.
      const block = bodies.find(({ goal, phase }) => goal.at === 'glass' && goal.swims && phase === 'water'); // prettier-ignore
      const top = block ? block.y + this.half(bodies.indexOf(block)) * 2 - 0.04 : -9;
      const swims = { x: glass, y: Math.max(this.level + water.at(glass, calm) - 0.16, top) };
      // It jumps up a little when something falls in under it.
      const comes = bodies.some(({ phase, goal, t }) => phase === 'arc' && goal.at === 'glass' && t > 0.12); // prettier-ignore
      const up = comes ? 1 : 0;
      this.jump += calm ? -this.jump : (up - this.jump) * Math.min(1, dt * (up ? 11 : 6));
      const ashore = { x: glass + GLASS / 2 + 0.75, y: ledge };
      hero.x = swims.x + (ashore.x - swims.x) * p;
      hero.y = swims.y + (ashore.y - swims.y) * p + 4 * p * (1 - p) * 0.5 + this.jump * 1.15 + (p >= 1 ? joy : 0); // prettier-ignore
      hero.turn = p || calm ? 0 : Math.sin(time * 2) * 0.06;
      if (p > 0 && p < 1) hero.mood = 'hops';
      return;
    }
    if (board.kind === 'raft') {
      // The captain at the mast.
      const deck = this.onRaft(0);
      Object.assign(hero, { x: deck.x, y: deck.y + joy, turn: this.lean });
      return;
    }
    if (board.kind === 'load') {
      // The captain at the back of the boat.
      Object.assign(hero, { x: -BOAT + 0.62, y: this.deck + water.at(0, calm) * 0.5 + joy });
      return;
    }
    if (board.wants === 'sink') {
      hero.x = -half + 0.95 + (glad && !calm ? (1 - Math.cos(time * 4)) * 0.3 : 0);
      hero.y = at.floor + joy * 0.6;
      return;
    }
    const stones = [
      { x: -half + 0.7, y: BANK },
      ...at.gaps.map((x, gap) => {
        const body = bodies.find(({ goal }) => goal.at === 'float' && Math.abs(goal.x - at.gaps[gap]!) < 0.01); // prettier-ignore
        const n = body ? bodies.indexOf(body) : -1;
        const stuff = n < 0 ? null : swims(board.things[n]!);
        return { x, y: body && stuff ? body.y + stuff.draft + stuff.top : 0, body };
      }),
      { x: half - 0.7, y: BANK },
    ];
    const walked = solved ? Math.max(0, (solvedFor - SETS_OFF) / HOP) : 0;
    const step = Math.min(stones.length - 1, Math.floor(walked));
    const here = stones[step]!;
    const next = stones[step + 1];
    const p = next ? walked - step : 0;
    if (step !== this.stone && step > 0) {
      const { body } = here as { body?: Body };
      if (body && !calm) {
        // It dips a little under the paws.
        body.speed -= 1.6;
        this.water.splash(here.x, 0.7, 0.4);
      }
    }
    this.stone = step;
    hero.x = here.x + (next ? (next.x - here.x) * p : 0);
    hero.y = here.y + (next ? (next.y - here.y) * p + 4 * p * (1 - p) * 0.75 : joy);
    if (next && walked > 0) hero.mood = 'hops';
  }
  private jump = 0;
  private stone = 0;
}
