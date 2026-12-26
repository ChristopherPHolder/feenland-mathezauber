import {
  Color,
  Euler,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { DRY, SPIN, type WashFrame } from './wash-frame';
import {
  barePegs,
  boardAt,
  DISTANCE,
  type Layout,
  layoutFor,
  lineAt,
  partyAt,
  PITCH,
  type Place,
  placesOf,
  sagAt,
  signAt,
  SOCK_HIGH,
  spiderAt,
} from './wash-layout';
import { HUES, type Sock } from './wash-lines';
import { CLASH, dotsOf, GOOD, INK, PATTERNS } from './wash-looks';
import {
  BANG_GLYPH,
  CHECK_GLYPH,
  FRONT,
  glyphsOf,
  makeBasket,
  makeBoard,
  makeCloud,
  makeLand,
  makePost,
  makeSpider,
  makeSun,
  makeTree,
  makeTuft,
  makeUmbrella,
  NUMBER,
  skyTexture,
  stepGlyphs,
  WashStamps,
} from './wash-models';

import { behind, cloudColor, stormAt, sunAt } from './wash-storm';

export interface WashState {
  readonly frame: WashFrame;
  readonly timed: boolean;
}

const NEVER = -100;
/** The pieces a line is drawn with. */
const PIECES = 14;
const DROPS = 90;
/** The rain clouds come over the hills and behind the trees. */
const STORM_Z = -8;

/** A sock in motion. */
interface Body {
  readonly sock: Sock;
  x: number;
  y: number;
  /** Not before this moment does it come flying. */
  readonly from: number;
  readonly phase: number;
  line: number;
  held: boolean;
  lit: boolean;
  settled: boolean;
  /** Taken down: it falls into the basket. */
  goneAt: number;
}

/**
 * Washing Day: Wilma's lines in the garden, full of numbered socks that swing in the wind. A sock
 * that is hung glides to its peg and makes its line bounce; a line that is right gets green pegs.
 * The rain cloud drifts nearer with the time, and at the end of a wash the dry socks dance. With
 * calm motion everything keeps still but what the child does.
 */
export class WashWorld extends Stage implements StateWorld<WashState> {
  private readonly kit = new Kit();
  private readonly stamps = new WashStamps(this.kit);
  private readonly fx = new ParticleSystem({ capacity: 260 });
  private readonly sky = skyTexture();
  private readonly posts = new Group();
  private readonly garden = new Group();
  private readonly board = makeBoard(this.kit);
  private readonly sun3d = makeSun(this.kit);
  private readonly clouds: Mesh[] = [];
  private readonly trees: Mesh[] = [];
  private readonly tufts: Mesh[] = [];
  private readonly basket = makeBasket(this.kit);
  private readonly wilma = makeSpider(this.kit);
  private readonly umbrella = makeUmbrella(this.kit);
  private readonly bodies = new Map<number, Body>();
  private state?: WashState;
  private at: Layout = layoutFor(0, 0, 3);
  private sized = false;
  private shape = '';
  private around0 = '';
  private game = -1;
  private bornAt = NEVER;
  private dryAt = NEVER;
  private partyAt0 = NEVER;
  private readonly bumps = new EventCounter();
  private bumpAt = NEVER;
  /** When something last landed on each line, or when it became right. */
  private kicks: number[] = [];
  private goodAt: number[] = [];
  /** How much of the time is gone, as the sky shows it. */
  private gone = 0;
  private wet = 0;
  private gust = 0;
  private readonly m = new Matrix4();
  private readonly n = new Matrix4();
  private readonly root = new Matrix4();
  private readonly q = new Quaternion();
  private readonly e = new Euler();
  private readonly v = new Vector3();
  private readonly s = new Vector3();
  private readonly tint = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#8fd3ff', toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    scene.background = this.sky;
    sun.color.set('#fff3cf');
    sun.intensity = 1.7;
    sun.position.set(5, 9, 12);
    fill.color.set('#ffffff');
    fill.intensity = 1.5;
    scene.add(new HemisphereLight('#ffffff', '#bfe8a8', 0.9));
    this.garden.add(makeLand(kit));
    const grass = new Mesh(new PlaneGeometry(160, 26), kit.mat('#7cc466'));
    grass.rotation.x = -Math.PI / 2;
    grass.position.z = -2;
    this.garden.add(grass);
    for (let n = 0; n < 4; n++) {
      const cloud = makeCloud(kit);
      this.clouds.push(cloud);
      scene.add(cloud);
    }
    for (let n = 0; n < 2; n++) {
      const tree = makeTree(kit, n);
      this.trees.push(tree);
      this.garden.add(tree);
    }
    for (let n = 0; n < 9; n++) {
      const tuft = makeTuft(kit, n);
      this.tufts.push(tuft);
      this.garden.add(tuft);
    }
    this.garden.add(this.basket);
    scene.add(this.garden, this.posts, this.board, this.sun3d, this.wilma.root);
    this.umbrella.position.y = 0.36;
    this.wilma.root.add(this.umbrella);
    scene.add(this.stamps.root, this.fx);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.shape = '';
    this.sync(this.state);
  }
  setState(state: WashState) {
    this.state = state;
    if (this.sized) this.sync(state);
  }

  // ---- Bringing the scene in line with the frame ------------------------------------------------

  private sync(state: WashState) {
    const { frame } = state;
    const now = this.elapsed;
    const shape = `${frame.lines.length} ${state.timed}`;
    if (shape !== this.shape) {
      this.shape = shape;
      this.build(frame, state.timed);
    }
    if (frame.game !== this.game) {
      this.game = frame.game;
      this.bornAt = now;
      this.bodies.clear();
      this.kicks = frame.lines.map(() => NEVER);
      this.goodAt = frame.states.map((one) => (one === 'good' ? now : NEVER));
      this.dryAt = NEVER;
      this.partyAt0 = NEVER;
    }
    this.meet(frame, placesOf(this.at, frame));
    frame.states.forEach((one, line) => {
      if (one !== 'good') this.goodAt[line] = NEVER;
      else if (this.goodAt[line] === NEVER) {
        this.goodAt[line] = now;
        if (!this.calm) this.cheer(line);
      }
    });
    if (this.bumps.take(frame.bumps)) this.bumpAt = now;
    if (frame.mood === 'dry' && this.dryAt === NEVER) this.dryAt = now;
    if (frame.mood === 'party' && this.partyAt0 === NEVER) {
      this.partyAt0 = now;
      this.stamps.wear(frame.pattern);
    }
  }

  /** Posts, camera and garden for so many lines and this size of the screen. */
  private build(frame: WashFrame, timed: boolean) {
    const at = (this.at = layoutFor(this.width, this.height, frame.lines.length, { timed }));
    aimFarCamera(this.camera, at, { pitch: PITCH, distance: DISTANCE });
    this.around0 = '';
    this.posts.clear();
    const high = at.top - at.ground + 0.22;
    for (let col = 0; col < at.cols; col++) {
      const { left, right } = lineAt(at, col * at.rows);
      for (const x of [left + 0.12, right - 0.08]) {
        const post = makePost(this.kit, high);
        post.position.set(x, at.ground, -0.04);
        this.posts.add(post);
      }
    }
    this.garden.position.y = at.ground;
    const sign = signAt(at);
    this.board.position.set(sign.x, sign.y, 0.02);
    // Everybody jumps to the new places: the window has changed, nobody has hung anything.
    if (frame.game === this.game)
      for (const place of placesOf(at, frame)) {
        const body = this.bodies.get(place.sock.id);
        if (body) [body.x, body.y] = [place.x, place.y];
      }
  }
  /** Which socks are there now, and where they come from. */
  private meet(frame: WashFrame, places: readonly Place[]) {
    const now = this.elapsed;
    const opening = this.bodies.size === 0 && now === this.bornAt;
    const seen = new Set<number>();
    places.forEach((place, order) => {
      const { sock, line, held, lit } = place;
      seen.add(sock.id);
      const old = this.bodies.get(sock.id);
      if (old && old.goneAt === NEVER) {
        if (old.line !== line) old.settled = false;
        Object.assign(old, { line, held, lit });
        return;
      }
      const came = frame.came?.id === sock.id ? frame.came : null;
      const start = opening
        ? { x: place.x - 9 - order * 0.3, y: place.y + 2.5 }
        : (came ?? { x: 0, y: this.at.ground - 1.6 });
      this.bodies.set(sock.id, {
        sock,
        x: this.calm ? place.x : start.x,
        y: this.calm ? place.y : start.y,
        from: opening && !this.calm ? now + SPIN * 0.6 + order * 0.05 : now,
        phase: (sock.id * 2.4) % 6.3,
        line,
        held,
        lit,
        settled: opening,
        goneAt: NEVER,
      });
    });
    for (const [id, body] of this.bodies)
      if (!seen.has(id) && body.goneAt === NEVER) body.goneAt = now;
  }

  // ---- Every frame ----------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, stamps } = this;
    if (!state) return;
    const { frame } = state;
    this.gone = followGone(this.gone, frame.cloud, dt, this.calm);
    // The wind comes in gusts.
    this.gust = this.calm ? 0 : 0.5 + 0.5 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1);
    stamps.begin();
    this.ropes(frame, t);
    this.wanted(frame, t);
    this.lineBoards(frame, t);
    const places = new Map(placesOf(this.at, frame).map((place) => [place.sock.id, place]));
    let order = 0;
    for (const body of this.bodies.values()) this.hang(body, places, frame, dt, t, order++);
    this.weather(frame, dt, t);
    this.sign(frame);
    this.spider(frame, dt, t);
    stamps.end();
    this.edges(t);
    this.fx.update(dt);
  }

  private turned(x: number, y: number, z: number, turn: number, size: number, lean = 0) {
    this.q.setFromEuler(this.e.set(lean, 0, turn));
    return this.m.compose(this.v.set(x, y, z), this.q, this.s.setScalar(size));
  }

  /** How far a line is pulled down here, by what has just landed on it and by the wind. */
  private dip(line: number, x: number, t: number): number {
    const at = this.at;
    const { left, right } = lineAt(at, line);
    const share = clamp01((x - left) / (right - left));
    const middle = 4 * share * (1 - share);
    const sag = sagAt(at, line, x);
    if (this.calm) return sag;
    const since = t - (this.kicks[line] ?? NEVER);
    const bounce = since < 1.4 ? Math.sin(since * 15) * Math.exp(-since * 3.4) * 0.1 : 0;
    return (
      sag +
      middle * (bounce + Math.sin(t * 1.7 + line * 1.3) * 0.014 * (0.4 + this.gust + this.gone * 2))
    );
  }

  private ropes({ lines, states, held, over, calls, bump }: WashFrame, t: number) {
    const { stamps, at, calm, none } = this;
    // Wilma spins them, one after the other.
    lines.forEach((_, line) => {
      const { left, right, y } = lineAt(at, line);
      const spun = calm ? 1 : smooth((t - this.bornAt - line * 0.07) / SPIN);
      const [from, to] = [left + 0.12, left + 0.12 + (right - left - 0.2) * spun];
      const shiver =
        !calm && bump === line && t - this.bumpAt < 0.4
          ? Math.sin((t - this.bumpAt) * 60) * 0.05
          : 0;
      const wave = !calm && calls.includes(line) ? Math.max(0, Math.sin(t * 5)) * 0.05 : 0;
      const glow = held && (over === line || (over === null && !held.at));
      let [px, py] = [from, y - this.dip(line, from, t) + shiver];
      for (let n = 1; n <= PIECES; n++) {
        const x = from + ((to - from) * n) / PIECES;
        const ny = y - this.dip(line, x, t) + shiver + wave;
        const long = Math.hypot(x - px, ny - py);
        this.q.setFromEuler(this.e.set(0, 0, Math.atan2(ny - py, x - px)));
        this.v.set((x + px) / 2, (ny + py) / 2, 0);
        stamps.ropes.put(
          none,
          this.m.compose(this.v, this.q, this.s.set(long * 1.04, 0.026, 0.026)),
        );
        if (glow) {
          const thick = over === line ? 0.11 : 0.055 + (calm ? 0 : Math.sin(t * 5) * 0.012);
          this.v.z = -0.03;
          stamps.shines.put(none, this.m.compose(this.v, this.q, this.s.set(long, thick, 0.01)));
        }
        [px, py] = [x, ny];
      }
      const state = states[line];
      if (state !== 'good' && state !== 'clash') return;
      const since = t - (this.goodAt[line] ?? NEVER);
      const born = calm || state === 'clash' ? 1 : easeOutBack(clamp01(since / 0.35));
      const [bx, by] = [left + 0.42, y - this.dip(line, left + 0.42, t)];
      const disc = this.tint.set('#ffffff');
      stamps.discs.put(none, this.turned(bx, by, 0.06, 0, 0.235 * born), disc);
      disc.set(state === 'good' ? GOOD : CLASH);
      stamps.discs.put(none, this.turned(bx, by, 0.07, 0, 0.2 * born), disc);
      stamps.glyphs[state === 'good' ? CHECK_GLYPH : BANG_GLYPH]!.put(
        none,
        this.turned(bx, by, 0.09, 0, 0.42 * born),
        disc.set('#ffffff'),
      );
    });
  }
  private readonly none = new Matrix4();

  /** Counted pegs without a sock: a pale one shows that somebody is wanted here. */
  private wanted(frame: WashFrame, t: number) {
    if (!frame.pegs || frame.mood !== 'play') return;
    const { stamps, calm } = this;
    const born = calm ? 1 : smooth((t - this.bornAt - SPIN * 0.6) / 0.4);
    if (born < 0.02) return;
    for (const { x, y, line } of barePegs(this.at, frame)) {
      this.root.copy(this.turned(x, y + this.sway(line, x, t), 0, 0, born));
      stamps.ghosts.put(this.root, this.m.identity());
      stamps.pegs.put(this.root, this.m.makeTranslation(-0.03, 0.01, 0), this.tint.set('#f0c07a'));
    }
  }
  /** What the wind and a landing sock add to where a peg hangs. */
  private sway = (line: number, x: number, t: number) =>
    sagAt(this.at, line, x) - this.dip(line, x, t);
  /** The step of every line, on a board of its own. */
  private lineBoards({ steps }: WashFrame, t: number) {
    const { stamps, none } = this;
    steps?.forEach((step, line) => {
      const { x, y: high } = boardAt(this.at, line);
      const y = high + this.sway(line, x, t);
      this.m.makeScale(1.09, 1.14, 1).setPosition(x, y, 0.09);
      stamps.boards.put(none, this.m, this.tint.set('#8a5a36'));
      this.m.makeScale(0.96, 0.94, 1).setPosition(x, y, 0.1);
      stamps.boards.put(none, this.m, this.tint.set('#fff3d6'));
      this.tint.set(INK);
      for (const [glyph, dx, size] of stepGlyphs(step)) {
        this.m.makeScale(size, size, 1).setPosition(x + dx, y, 0.12);
        stamps.glyphs[glyph]!.put(none, this.m, this.tint);
      }
    });
  }

  /** One sock: flying to its peg, swinging there, in the hand, dancing, or on its way down. */
  private hang(
    body: Body,
    places: ReadonlyMap<number, Place>,
    { states, mood, wet, held: inHand }: WashFrame,
    dt: number,
    t: number,
    order: number,
  ) {
    const { stamps, calm } = this;
    if (t < body.from) return;
    const place = places.get(body.sock.id);
    const fall = t - body.goneAt;
    const falls = body.goneAt !== NEVER;
    if (falls && (fall > 0.45 || calm)) {
      this.bodies.delete(body.sock.id);
      return;
    }
    const [bx, by] = [body.x, body.y];
    if (place) {
      const pulled = place.held && !!inHand?.at;
      const rate = pulled ? 30 : 11;
      const wave = place.held ? 0 : this.sway(body.line, place.x, t);
      body.x = calm ? place.x : approach(body.x, place.x, rate, dt);
      body.y = calm ? place.y : approach(body.y, place.y + wave, rate, dt);
      if (!body.settled && Math.hypot(place.x - body.x, place.y - body.y) < 0.12) {
        body.settled = true;
        this.kicks[body.line] = t;
      }
    } else if (falls) {
      body.x = approach(body.x, 0, 4, dt);
      body.y -= dt * (3 + fall * 22);
    }
    const speed = (body.x - bx) / Math.max(dt, 1e-3);
    const far = Math.hypot(speed, (body.y - by) / Math.max(dt, 1e-3));
    let turn = Math.max(-0.7, Math.min(0.7, -speed * 0.05));
    let up = 0;
    let size = body.held ? 1.1 : 1;
    let z = body.held || far > 1.2 ? 0.35 : 0;
    // A block of ice does not swing.
    const stiff = calm || (!!body.sock.ice && mood === 'play');
    const swing = stiff
      ? 0
      : Math.sin(t * 1.9 + body.phase + body.x * 0.5) * (0.03 + this.gust * 0.05);
    turn += swing;
    let lean = stiff ? 0 : Math.sin(t * 2.3 + body.phase) * (0.05 + this.gust * 0.09);
    // The closer the rain, the more the wind blows them to the right, and the harder they flap.
    if (!stiff && mood === 'play' && !body.held) {
      turn += this.gone * (0.13 + Math.sin(t * 5.3 + body.phase + body.x) * 0.075);
      lean += this.gone * Math.sin(t * 6.7 + body.phase) * 0.12;
    }
    if (body.held && !calm) turn += Math.sin(t * 7) * 0.05;
    if (body.lit && !calm) up += Math.abs(Math.sin(t * 5)) * 0.06;
    if (mood === 'dry' && !calm) {
      const since = t - this.dryAt;
      const beat = since * 7 - order * 0.35;
      const joy = smooth(since / 0.3) * (1 - smooth((since - DRY + 1) / 0.3));
      up += Math.abs(Math.sin(beat)) * 0.16 * joy;
      turn += Math.sin(beat) * 0.2 * joy;
      // Off the line, one after the other, and folded away.
      const off = smooth((since - DRY + 0.95 - order * 0.018) / 0.4);
      up -= off * off * 1.4;
      size *= 1 - off;
      lean -= off;
    }
    if (falls) size *= 1 - smooth(fall / 0.45);
    if (size < 0.02) return;
    const [x, y] = [body.x, body.y + up];
    this.root.copy(this.turned(x, y, z, turn, size, lean));
    const { hue, n, wild, face, ice } = body.sock;
    if (body.lit || body.held) {
      this.m.makeScale(1.17, 1.13, 0.4).setPosition(0, 0.07, -0.06);
      stamps.glows.put(this.root, this.m);
    }
    this.m.identity();
    stamps.socks[wild ? HUES.length : hue]!.put(this.root, this.m);
    this.tint.set(INK);
    for (const [digit, dx, high] of glyphsOf(body.sock)) {
      this.m.makeScale(high, high, 1).setPosition(NUMBER.x + dx, NUMBER.y, FRONT);
      stamps.glyphs[digit]!.put(this.root, this.m, this.tint);
    }
    if (face === 'dots')
      for (const [dx, dy] of dotsOf(n)) {
        this.m.makeTranslation(NUMBER.x + dx / 100, NUMBER.y - dy / 100, FRONT);
        stamps.dots.put(this.root, this.m, this.tint);
      }
    // The sun melts the ice when everything hangs.
    const cold = !ice ? 0 : mood === 'play' ? 1 : calm ? 0 : 1 - smooth((t - this.dryAt) / 0.5);
    if (cold > 0.02) {
      this.m.makeScale(cold, cold, 1);
      stamps.ices.put(this.root, this.m);
    }
    if (!falls && !(mood === 'dry' && size < 0.9)) {
      this.tint.set(states[body.line] === 'good' ? '#4fd07c' : '#f0c07a');
      this.m.makeTranslation(-0.03, 0.01, 0);
      stamps.pegs.put(this.root, this.m, this.tint);
    }
    if (wet && !calm) {
      const drip = (t * 1.3 + body.phase) % 1;
      this.m.makeScale(0.035, 0.05, 0.035).setPosition(x + 0.05, y - SOCK_HIGH - drip * 0.7, 0.05);
      stamps.drops.put(this.none, this.m);
    }
  }

  /** White clouds far away, and the dark ones that bring the rain. */
  private weather({ wet }: WashFrame, dt: number, t: number) {
    const { at, calm, stamps, clouds, gone } = this;
    this.wet = approach(this.wet, wet ? 1 : 0, 2.5, dt);
    this.scene.backgroundIntensity = 1 - gone * 0.14 - this.wet * 0.14;
    this.sun.intensity = 1.7 - gone * 0.4 - this.wet * 0.3;
    const wide = this.width / at.scale;
    clouds.forEach((one, n) => {
      const drift = calm ? n * 0.27 : (t * 0.006 + n * 0.27) % 1;
      const size = 2 + (n % 3) * 0.5;
      one.position.set((drift - 0.5) * (wide + 24) * 1.6, at.top + 2.4 + (n % 2) * 1.8, -22);
      one.scale.setScalar(size);
    });
    if (gone > 0) {
      this.tint.set(cloudColor(gone));
      stormAt(at, gone, Math.max(this.around.left, this.around.right)).forEach((puff, n) => {
        const z = STORM_Z - (n % 3) * 0.7;
        const { x, y } = behind(puff, z);
        const bob = calm ? 0 : Math.sin(t * 0.9 + n * 1.7) * 0.06;
        this.m.makeScale(puff.size, puff.size, 1).setPosition(x + bob, y + bob * 0.5, z);
        stamps.storm.put(this.none, this.m, this.tint);
      });
    }
    if (this.wet < 0.05) return;
    const high = at.top + 1 - at.ground;
    const across = Math.min(wide * 1.3, 26);
    for (let n = 0; n < DROPS * this.wet; n++) {
      const lane = ((n * 0.618) % 1) - 0.5;
      const way = calm ? (n * 0.37) % 1 : (t * 1.5 + n * 0.377) % 1;
      this.m
        .makeScale(0.014, 0.13, 0.014)
        .setPosition(lane * across - way * 0.4, at.top + 1 - way * high, n % 3 ? -0.8 : 0.5);
      stamps.drops.put(this.none, this.m);
    }
  }

  /** "+ 7" on the board. A plus is a one across and a one down: it needs no glyph of its own. */
  private sign({ step }: WashFrame) {
    const { board, stamps, none } = this;
    board.visible = step > 1;
    if (!board.visible) return;
    const { x, y } = board.position;
    const ink = this.tint.set(INK);
    const digits = [...String(step)].map(Number);
    const start = x - (digits.length - 1) * 0.1;
    this.m.makeScale(0.2, 0.05, 0.02).setPosition(start - 0.17, y, 0.16);
    stamps.bars.put(none, this.m, ink);
    this.m.makeScale(0.05, 0.2, 0.02).setPosition(start - 0.17, y, 0.16);
    stamps.bars.put(none, this.m, ink);
    digits.forEach((digit, n) => {
      this.m.makeScale(0.42, 0.42, 1).setPosition(start + 0.12 + n * 0.23, y, 0.17);
      stamps.glyphs[digit]!.put(none, this.m, ink);
    });
  }

  /** On top of the post she looks on; at the end she comes to the front in her new socks. */
  private spider({ mood, pattern, states }: WashFrame, dt: number, t: number) {
    const { wilma, at, calm, stamps } = this;
    const { root, body, legs } = wilma;
    const party = mood === 'party';
    const since = t - this.partyAt0;
    const home = spiderAt(at);
    const show = partyAt(at);
    const came = party ? (calm ? 1 : smooth(since / 0.7)) : 0;
    const joy = calm ? 0 : mood === 'dry' || party ? 1 : 0;
    const good = Math.max(NEVER, ...this.goodAt);
    const nod = calm ? 0 : Math.max(0, 1 - (t - good) / 0.6);
    const hop = joy ? Math.abs(Math.sin(t * 6)) * 0.1 : Math.abs(Math.sin(nod * 6)) * nod * 0.2;
    const size = (1.15 + (show.size - 1.15) * came) / 2.08;
    const breath = calm ? 0 : Math.sin(t * 2.1) * 0.012;
    root.position.set(
      home.x + (show.x - home.x) * came,
      home.y + (show.y - home.y) * came + (hop + breath) * (1 + came),
      0.3 + came * 1.4,
    );
    root.scale.setScalar(size);
    const look = calm ? 0 : Math.sin(t * 0.8) * 0.25 * (1 - came * 0.6);
    root.rotation.set(0, look, joy ? Math.sin(t * 6) * 0.05 : 0);
    // She worries a little about a line that does not go together.
    body.rotation.z = !calm && states.includes('clash') ? Math.sin(t * 3) * 0.08 : 0;
    this.umbrella.visible = this.wet > 0.02 && !party;
    this.umbrella.scale.setScalar(calm ? 1 : easeOutBack(clamp01(this.wet)));
    legs.forEach(({ pivot }, n) => {
      const tap = joy
        ? Math.max(0, Math.sin(t * 6 + n * 0.8)) * 0.16
        : Math.sin(t * 1.6 + n) * 0.02;
      pivot.rotation.z = calm ? 0 : tap * (n < legs.length / 2 ? -1 : 1);
    });
    if (!party) return;
    root.updateMatrixWorld(true);
    legs.forEach(({ pivot, foot }, n) => {
      // One foot after the other.
      const on = calm ? 1 : easeOutBack(clamp01((since - 0.7 - n * 0.18) / 0.35));
      if (on <= 0.01) return;
      const side = n < legs.length / 2 ? -1 : 1;
      this.m.makeScale(side * 0.3 * on, 0.3 * on, 0.4).setPosition(foot[0], foot[1] + 0.06, 0.1);
      stamps.wear(pattern).put(pivot.matrixWorld, this.m);
      if (!calm && since - dt < 0.7 + n * 0.18 && since >= 0.7 + n * 0.18) {
        const { x, y } = this.v.set(foot[0], foot[1], 0.1).applyMatrix4(pivot.matrixWorld);
        this.burst(x, y, PATTERNS[pattern - 1]!.mark, 7);
      }
    });
  }

  /** What stands at the edges of the picture follows its size. */
  private edges(t: number) {
    const { trees, tufts, at, calm, sun3d, basket } = this;
    const { top, right, bottom, left } = this.around;
    const key = `${top} ${right} ${bottom} ${left} ${this.width} ${this.height} ${at.count}`;
    const near = 1 / at.scale;
    if (key !== this.around0) {
      this.around0 = key;
      const wide = (this.width / 2) * near;
      const [from, to] = [-wide - left * near, wide + right * near];
      trees[0]!.position.set(from * 1.13 + 0.9, 0, -5.5);
      trees[1]!.position.set(to * 1.13 - 0.7, 0, -6.5);
      const size = 0.8 + Math.min(1, (at.top - at.ground) / 7);
      for (const one of trees) one.scale.setScalar(size);
      const shine = behind(sunAt(at), -18);
      sun3d.position.set(shine.x, shine.y, -18);
      sun3d.scale.setScalar(1.05);
      basket.position.set(at.cols > 1 ? 0.9 : wide * 0.62, 0, -1.6);
      tufts.forEach((one, n) => {
        const share = (n + 0.5) / tufts.length;
        one.position.set(from + (to - from) * share, 0, n % 2 ? 0.7 : -2.4 - (n % 3));
        one.scale.setScalar(0.9 + (n % 3) * 0.2);
      });
    }
    sun3d.rotation.z = calm ? 0 : t * 0.05;
    tufts.forEach((one, n) => {
      one.rotation.z = calm
        ? 0
        : Math.sin(t * 1.7 + n) * (0.05 + this.gust * 0.12) - this.gone * 0.2;
    });
  }

  // ---- Sparkles --------------------------------------------------------------------------------------------

  private cheer(line: number) {
    const { left, right, y } = lineAt(this.at, line);
    const middle = (left + right) / 2;
    for (let n = -2; n <= 2; n++) this.burst(middle + n * 1.3, y - 0.4, '#8ff0a8', 3);
  }
  private burst(x: number, y: number, color: string, count: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.size = 0.28;
    spec.alpha = 1;
    spec.cover = 0.3;
    for (let n = 0; n < count; n++) {
      const a = (n / count) * Math.PI * 2 + x;
      spec.color.set(n % 2 ? '#fff6c8' : color);
      this.fx.emit(x, y, 1.9, Math.cos(a) * 1.1, Math.sin(a) * 1.1 + 0.4, 0.3);
    }
  }

  override dispose() {
    super.dispose();
    this.stamps.dispose();
    this.sky.dispose();
    this.kit.dispose();
  }
}
