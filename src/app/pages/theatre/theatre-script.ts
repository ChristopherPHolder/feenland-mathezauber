import type { StoryNumbers, Told } from './theatre-rounds';
import { type Play, playOf, type PuppetKind, type ThingKind } from './theatre-plays';
import { type Op, sumValue } from './theatre-sums';

/*
 * What the puppets do in each play, as a list of tableaux: where every puppet, thing, number
 * board and cloth is at the end of each little move. The 3D stage and the flat one both ease
 * from tableau to tableau, so they always tell the same story, and a spec can count what a
 * child sees. Units are the stage's own: x runs from the middle (left is negative), y up from
 * the boards. The part of the story nobody knows is under a cloth or on a board with a "?".
 */

/** The visible stage reaches this far to each side and this high. */
export const STAGE = { half: 4.75, height: 4.4 } as const;
/** Where the puppets stand, left and right, and the three places things can be. */
const PUPPET_X = 4.08;
const LEFT = -2.2;
const RIGHT = 2.2;
/** One amount alone stands left of the middle, so those that come or go have room beside it. */
const MAIN = -0.55;
const SIDE = 2.32;
/** Far enough into the wings that nobody sees it. */
const WINGS = 8.6;
/** The lowest row of things on a board, and how far apart they are. */
const ROW_Y = 0.42;
const PITCH = 0.47;
/** Drawn this big in rows of five; `size` is relative to it. */
const THING = 1.12;
/** Number boards hang here; the board of the ending hangs lower and is bigger. */
const BOARD_Y = 3.52;
const END_Y = 2.62;
/** The most things the stage ever shows (equal groups, small things). */
export const MOST_THINGS = 40;
/** More than this many in one place are a full basket with its number. */
const BASKETS_FROM = 20;

export type PuppetAct = 'idle' | 'show' | 'wonder' | 'happy';

export interface PuppetSpot {
  readonly id: string;
  readonly kind: PuppetKind;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly act: PuppetAct;
}

export interface ThingSpot {
  readonly id: string;
  readonly kind: ThingKind;
  /** Its own colour where a story tells two sorts apart. */
  readonly tint: string | null;
  readonly x: number;
  readonly y: number;
  /** 0 when it is out of the story: eaten, or not there yet. */
  readonly scale: number;
}

/** A basket too full to count, for numbers past the stage's room. */
export interface BasketSpot {
  readonly id: string;
  readonly kind: ThingKind;
  readonly x: number;
  readonly scale: number;
}

/** A painted board the things stand in front of, or a dish they are put in. */
export interface TraySpot {
  readonly id: string;
  readonly kind: ThingKind | 'nest' | 'plate' | 'vase';
  readonly x: number;
  readonly width: number;
  readonly height: number;
  /** Ledges for rows of five; 0 where things lie in another order. */
  readonly rows: number;
  /** False while it is down in the trap door. */
  readonly up: boolean;
}

export interface BoardSpot {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  /** The number on it; null is the part nobody knows. */
  readonly value: number | null;
  readonly icon: ThingKind | null;
  readonly tint: string | null;
  /** These come in, or go out. */
  readonly arrow: 'in' | 'out' | null;
  /** The difference between two puppets: the thick end is at the one who has more. */
  readonly wedge: 'left' | 'right' | null;
  /** What was there before, in a thought cloud. */
  readonly before: boolean;
  readonly down: boolean;
}

export interface ClothSpot {
  readonly id: string;
  readonly x: number;
  readonly width: number;
  readonly height: number;
  readonly down: boolean;
  /** Shows the "?" (or the number the child tries). */
  readonly ask: boolean;
}

export interface Tableau {
  readonly puppets: readonly PuppetSpot[];
  readonly things: readonly ThingSpot[];
  readonly baskets: readonly BasketSpot[];
  readonly trays: readonly TraySpot[];
  readonly boards: readonly BoardSpot[];
  readonly cloths: readonly ClothSpot[];
}

/** One little move: the sentence it belongs to, where everything ends up, and how long it stays. */
export interface Beat {
  /** Index of the sentence, or the question. */
  readonly line: number | 'ask' | 'end';
  readonly tableau: Tableau;
  readonly seconds: number;
}

export interface Performance {
  /** From the open curtain to the question. */
  readonly story: readonly Beat[];
  /** What happens once the child found the answer. */
  readonly ending: readonly Beat[];
}

/** A spot that is still being moved, while the script is written. */
type Loose<T> = { -readonly [K in keyof T]: T[K] };

/** A stage a script moves things on; `mark` keeps a picture of it. */
class Rehearsal {
  readonly puppets: Loose<PuppetSpot>[] = [];
  readonly things: Loose<ThingSpot>[] = [];
  readonly baskets: Loose<BasketSpot>[] = [];
  readonly trays: Loose<TraySpot>[] = [];
  readonly boards: Loose<BoardSpot>[] = [];
  readonly cloths: Loose<ClothSpot>[] = [];
  readonly beats: Beat[] = [];

  mark(line: Beat['line'], seconds: number) {
    const copy = <T>(list: readonly T[]): T[] => list.map((item) => ({ ...item }));
    this.beats.push({
      line,
      seconds,
      tableau: {
        puppets: copy(this.puppets),
        things: copy(this.things),
        baskets: copy(this.baskets),
        trays: copy(this.trays),
        boards: copy(this.boards),
        cloths: copy(this.cloths),
      },
    });
  }

  puppet(kind: PuppetKind, x: number, scale = 1, y = 0) {
    const spot: Loose<PuppetSpot> = {
      id: `p${this.puppets.length}`,
      kind,
      x,
      y,
      scale,
      act: 'idle',
    };
    this.puppets.push(spot);
    return spot;
  }

  /** `count` things waiting in the right wing (or under a cloth, once they are placed there). */
  add(kind: ThingKind, count: number, tint: string | null = null) {
    const made = Array.from({ length: count }, (_, index) => {
      const spot: Loose<ThingSpot> = {
        id: `t${this.things.length + index}`,
        kind,
        tint,
        x: WINGS,
        y: ROW_Y,
        scale: 1,
      };
      return spot;
    });
    this.things.push(...made);
    return made;
  }

  tray(id: string, kind: TraySpot['kind'], x: number, count: number, up = true, size = 1) {
    const rows = Math.max(1, Math.ceil(count / 5));
    const spot: Loose<TraySpot> = {
      id,
      kind,
      x,
      width: 2.62 * size,
      height: (rows * PITCH + 0.34) * size,
      rows: size === 1 ? rows : 0,
      up,
    };
    this.trays.push(spot);
    return spot;
  }

  board(id: string, x: number, value: number | null, extra: Partial<BoardSpot> = {}) {
    const spot: Loose<BoardSpot> = {
      id,
      x,
      y: BOARD_Y,
      scale: 1,
      value,
      icon: null,
      tint: null,
      arrow: null,
      wedge: null,
      before: false,
      down: false,
      ...extra,
    };
    this.boards.push(spot);
    return spot;
  }

  cloth(id: string, x: number, width: number, height: number) {
    const spot: Loose<ClothSpot> = { id, x, width, height, down: false, ask: false };
    this.cloths.push(spot);
    return spot;
  }

  act(act: PuppetAct, ...puppets: (Loose<PuppetSpot> | undefined)[]) {
    for (const puppet of this.puppets) puppet.act = puppets.includes(puppet) ? act : 'idle';
  }
}

interface GridOptions {
  readonly columns?: number;
  readonly size?: number;
  /** The first place taken, when others are already there. */
  readonly from?: number;
  readonly pitch?: number;
  /** How far above the lowest row they start: in a dish, not on the boards. */
  readonly lift?: number;
}

/** Sets things in rows of five from the bottom up, so a full row is always five. */
function place(
  things: readonly Loose<ThingSpot>[],
  x: number,
  { columns = 5, size = THING, from = 0, pitch = PITCH, lift = 0 }: GridOptions = {},
) {
  things.forEach((thing, index) => {
    const at = from + index;
    const column = at % columns;
    thing.x = x + (column - (columns - 1) / 2) * pitch;
    thing.y = ROW_Y - PITCH / 2 + pitch / 2 + lift + Math.floor(at / columns) * pitch;
    thing.scale = size;
  });
}

function toWings(things: readonly Loose<ThingSpot>[], side: 1 | -1 = 1) {
  for (const thing of things) thing.x += side * WINGS;
}

/** How things leave a story: with the other puppet, into a tummy, or by themselves. */
type Leaving = 'carry' | 'eat' | 'self';
const leaving = (play: Play): Leaving =>
  play.thing === 'cookie' ? 'eat' : play.cast.length > 1 ? 'carry' : 'self';
const FLYING = new Set<ThingKind>(['ladybird']);

function leave(things: readonly Loose<ThingSpot>[], how: Leaving) {
  if (how === 'carry') {
    place(things, SIDE);
    return;
  }
  if (how === 'eat') {
    place(things, SIDE + 0.5);
    for (const thing of things) thing.scale = 0;
    return;
  }
  things.forEach((thing, index) => {
    if (FLYING.has(thing.kind)) thing.y += 3.4 + (index % 3) * 0.4;
    thing.x = WINGS + (index % 5) * PITCH;
  });
}

/** A cloth over the middle hides four rows, so its size tells nothing. */
const COVER = { width: 2.86, height: 2.4 } as const;

/** The plays with one amount in the middle, to which some come or from which some go. */
function middlePlay(stage: Rehearsal, play: Play, numbers: StoryNumbers, answer: number) {
  const { a, b, c, x } = numbers;
  const steps: readonly Op[] =
    play.steps ??
    (play.shape === 'extra'
      ? [play.base === 'join' ? '+' : '−']
      : [play.shape === 'join' ? '+' : '−']);
  const amounts = [b, c].slice(0, steps.length) as number[];
  const big = Math.max(a, answer) > BASKETS_FROM;

  // A spare amount stands on the left, so the rest moves over.
  const [main, aside] = x === undefined ? [MAIN, SIDE] : [0, 2.6];
  const owner = stage.puppet(play.cast[0], -PUPPET_X);
  const others = play.cast.slice(1).map((kind) => stage.puppet(kind, WINGS + 1.7));
  stage.tray('main', play.thing, main, big ? 5 : Math.max(a, 15));
  const side = stage.tray('side', play.thing, aside, big ? 5 : Math.max(10, ...amounts), false);
  const first = stage.board('a', x === undefined ? -2.75 : main, a, { icon: play.thing });
  let here = big ? [] : stage.add(play.thing, a);
  place(here, main);
  const heap: Loose<BasketSpot> = { id: 'b0', kind: play.thing, x: main, scale: basketSize(a) };
  if (big) stage.baskets.push(heap);
  first.down = true;
  stage.act('show', owner);
  stage.mark(0, 2.3);

  let line = 1;
  if (x !== undefined) {
    const spare = stage.add(play.spare!, x);
    const spareTray = stage.tray('spare', play.spare!, -2.4, 9, true, 0.62);
    place(spare, spareTray.x, { size: 0.92, pitch: 0.4, columns: 3 });
    stage.board('x', -2.45, x, { icon: play.spare, down: true });
    stage.mark(line++, 2.2);
  }

  const cover = stage.cloth('main', main, COVER.width, COVER.height);
  let taken: readonly Loose<ThingSpot>[] = [];
  steps.forEach((op, index) => {
    const amount = amounts[index]!;
    // With one helper for two moves, what goes in the second one goes by itself.
    const alone = index > 0 && others.length === 1;
    const how = alone && play.thing !== 'cookie' ? 'self' : leaving(play);
    const actor = others[index] ?? (alone ? others[0] : undefined);
    if (index) {
      // The one before makes room, with what it took.
      for (const other of others) if (other !== actor && other.x < WINGS) other.x = WINGS + 1.7;
      toWings(taken);
      side.up = false;
    }
    const boardX = steps.length === 1 ? aside : index === 0 ? 1.55 : 3.15;
    const told = stage.board(`s${index}`, boardX, amount, {
      icon: play.thing,
      arrow: op === '+' ? 'in' : 'out',
    });
    if (op === '+') {
      // They come in at the side, in full view, and join the others under the cloth.
      const come = big ? [] : stage.add(play.thing, amount);
      const basket: Loose<BasketSpot> = {
        id: `b${index + 1}`,
        kind: play.thing,
        x: WINGS,
        scale: basketSize(amount),
      };
      if (big) stage.baskets.push(basket);
      // Have them waiting in the wing from the first picture on.
      rewind(stage, come, big ? basket : null);
      place(come, aside);
      basket.x = aside;
      side.up = true;
      if (actor) actor.x = PUPPET_X;
      told.down = true;
      stage.act('show', actor ?? owner);
      stage.mark(line, 2.4);
      cover.down = true;
      stage.mark(line, 0.8);
      place(come, main, { from: here.length });
      basket.x = main + 0.6;
      heap.x = main - 0.6;
      side.up = false;
      here = [...here, ...come];
      stage.mark(line, 1.1);
    } else {
      // The cloth comes first: how many go is in plain view, how many stay is the question.
      const go = here.slice(here.length - amount);
      const basket: Loose<BasketSpot> = {
        id: `b${index + 1}`,
        kind: play.thing,
        x: main + 0.3,
        scale: 0,
      };
      if (big) stage.baskets.push(basket);
      if (actor) actor.x = PUPPET_X;
      cover.down = true;
      stage.act('show', actor ?? owner);
      stage.mark(line, 1);
      if (big) {
        heap.scale = basketSize(a - amount);
        basket.scale = basketSize(amount);
        basket.x = aside;
        side.up = true;
      } else if (how === 'self') leave(go, how);
      else {
        side.up = true;
        place(go, aside);
        taken = go;
      }
      told.down = true;
      stage.mark(line, how === 'eat' ? 1.5 : 2.4);
      if (how === 'eat' && !big) {
        leave(go, how);
        side.up = false;
        stage.mark(line, 1);
      }
      here = here.slice(0, here.length - amount);
    }
    line++;
  });

  cover.ask = true;
  stage.act('wonder', ...stage.puppets);
  stage.mark('ask', 1);
  finish(stage, () => {
    cover.down = false;
    // Whoever is left closes ranks.
    place(here, main);
    stage.board('n', main, answer, endBoard(play));
  });
}

/** Puts late-comers into the wing of every picture so far, so they walk in from there. */
function rewind(
  stage: Rehearsal,
  things: readonly Loose<ThingSpot>[],
  basket: Loose<BasketSpot> | null,
) {
  place(things, SIDE);
  toWings(things);
  if (basket) basket.x = WINGS;
  for (const beat of stage.beats) {
    (beat.tableau.things as ThingSpot[]).push(...things.map((thing) => ({ ...thing })));
    if (basket) (beat.tableau.baskets as BasketSpot[]).push({ ...basket });
  }
}

const endBoard = (play: Play, tint: string | null = null): Partial<BoardSpot> => ({
  icon: play.thing,
  tint,
  y: END_Y,
  scale: 1.25,
  down: true,
});

const basketSize = (count: number) => 0.78 + Math.min(100, count) / 250;

/** The last picture: the question is answered, and everybody is glad. */
function finish(stage: Rehearsal, change: () => void) {
  change();
  stage.act('happy', ...stage.puppets);
  stage.mark('end', 2.6);
}

/** Two sorts, side by side from the start. */
function partsPlay(stage: Rehearsal, play: Play, { a, b }: StoryNumbers, answer: number) {
  const [first, second] = play.tints!;
  const owner = stage.puppet(play.cast[0], -PUPPET_X);
  const other = stage.puppet(play.cast[1], WINGS + 1.7);
  stage.tray('main', play.thing, LEFT, Math.max(a, 10));
  const side = stage.tray('side', play.thing, RIGHT, Math.max(b, 10), false);
  const left = stage.add(play.thing, a, first);
  const right = stage.add(play.thing, b, second);
  place(left, LEFT);
  place(right, RIGHT);
  toWings(right);
  stage.board('a', LEFT, a, { icon: play.thing, tint: first, down: true });
  const told = stage.board('b', RIGHT, b, { icon: play.thing, tint: second });
  stage.act('show', owner);
  stage.mark(0, 2.3);
  place(right, RIGHT);
  side.up = true;
  other.x = PUPPET_X;
  told.down = true;
  stage.act('show', other);
  stage.mark(1, 2.6);
  const cover = stage.cloth('main', 0, 7.2, COVER.height);
  cover.down = true;
  cover.ask = true;
  stage.act('wonder', owner, other);
  stage.mark('ask', 1.2);
  finish(stage, () => {
    cover.down = false;
    stage.board('n', 0, answer, endBoard(play));
  });
}

/** Some went, and nobody counted them: a lots, b are left. */
function gonePlay(stage: Rehearsal, play: Play, { a, b }: StoryNumbers, answer: number) {
  const owner = stage.puppet(play.cast[0], -PUPPET_X);
  const other = play.cast[1] ? stage.puppet(play.cast[1], WINGS + 1.7) : undefined;
  stage.tray('main', play.thing, MAIN, Math.max(a, 15));
  const side = stage.tray('side', play.thing, SIDE, Math.max(10, answer), false);
  const things = stage.add(play.thing, a);
  place(things, MAIN);
  const gone = things.slice(b);
  stage.board('a', -2.85, a, { icon: play.thing, down: true });
  const missing = stage.board('q', SIDE, null, { icon: play.thing, arrow: 'out' });
  const left = stage.board('b', MAIN, b, { icon: play.thing });
  const cover = stage.cloth('main', MAIN, COVER.width, COVER.height);
  stage.act('show', owner);
  stage.mark(0, 2.3);
  cover.down = true;
  if (other) other.x = 1.9;
  stage.act('show', other ?? owner);
  stage.mark(1, 1.1);
  // They slip out behind the cloth: how many is just what nobody saw.
  for (const thing of gone) thing.scale = 0;
  if (other) other.x = PUPPET_X;
  missing.down = true;
  stage.mark(1, 1.3);
  cover.down = false;
  left.down = true;
  stage.mark(1, 2);
  stage.act('wonder', ...stage.puppets);
  stage.mark('ask', 1);
  finish(stage, () => {
    place(gone, SIDE);
    side.up = true;
    missing.value = answer;
  });
}

/** Before some went, or before some came: what was there at first? */
function beforePlay(stage: Rehearsal, play: Play, { a, b }: StoryNumbers, answer: number) {
  const joining = play.shape === 'beforeJoin';
  const how = leaving(play);
  const owner = stage.puppet(play.cast[0], -PUPPET_X);
  const other = play.cast[1] ? stage.puppet(play.cast[1], WINGS + 1.7) : undefined;
  // Always the same size: a board that grew with the answer would give it away.
  stage.tray('main', play.thing, MAIN, 20);
  const side = stage.tray('side', play.thing, SIDE, Math.max(10, b), false);
  const stay = stage.add(play.thing, joining ? answer : a);
  const move = stage.add(play.thing, b);
  place(stay, MAIN);
  if (joining) {
    place(move, SIDE);
    toWings(move);
  } else place(move, MAIN, { from: stay.length });
  const cover = stage.cloth('main', MAIN, COVER.width, COVER.height);
  cover.down = true;
  const told = stage.board('b', SIDE, b, { icon: play.thing, arrow: joining ? 'in' : 'out' });
  const now = stage.board('a', MAIN, a, { icon: play.thing });
  const before = stage.board('q', -2.85, null, { icon: play.thing, before: true });
  stage.act('show', owner);
  stage.mark(0, 1.4);
  if (other) other.x = PUPPET_X;
  stage.act('show', other ?? owner);
  side.up = joining || how !== 'self';
  if (joining || how !== 'self') place(move, SIDE);
  else leave(move, how);
  told.down = true;
  stage.mark(0, 2.4);
  if (joining) {
    place(move, MAIN, { from: stay.length });
    side.up = false;
    stage.mark(0, 1.1);
  } else if (how === 'eat') {
    leave(move, how);
    side.up = false;
    stage.mark(0, 1);
  }
  cover.down = false;
  now.down = true;
  stage.act('show', owner);
  stage.mark(1, 2.2);
  before.down = true;
  stage.act('wonder', ...stage.puppets);
  stage.mark('ask', 1.2);
  finish(stage, () => {
    // Time runs back: those who came step aside, those who went are here again.
    if (joining) {
      place(move, SIDE);
      side.up = true;
    } else {
      place(move, MAIN, { from: stay.length });
      side.up = false;
    }
    before.value = answer;
  });
}

/** More came, and nobody counted them: b first, a now. */
function camePlay(stage: Rehearsal, play: Play, { a, b }: StoryNumbers, answer: number) {
  const owner = stage.puppet(play.cast[0], -PUPPET_X);
  const other = stage.puppet(play.cast[1], WINGS + 1.7);
  stage.tray('main', play.thing, MAIN, Math.max(a, 15));
  const side = stage.tray('side', play.thing, SIDE, Math.max(10, answer), false);
  const first = stage.add(play.thing, b);
  place(first, MAIN);
  const come = stage.add(play.thing, answer);
  place(come, MAIN, { from: b });
  for (const thing of come) thing.scale = 0;
  stage.board('b', -2.85, b, { icon: play.thing, down: true });
  const missing = stage.board('q', SIDE, null, { icon: play.thing, arrow: 'in' });
  const now = stage.board('a', MAIN, a, { icon: play.thing });
  const cover = stage.cloth('main', MAIN, COVER.width, COVER.height);
  stage.act('show', owner);
  stage.mark(0, 2.3);
  cover.down = true;
  other.x = 1.9;
  missing.down = true;
  stage.act('show', other);
  stage.mark(1, 1.4);
  place(come, MAIN, { from: b });
  other.x = PUPPET_X;
  stage.mark(1, 0.8);
  cover.down = false;
  now.down = true;
  stage.mark(1, 2);
  stage.act('wonder', owner, other);
  stage.mark('ask', 1);
  finish(stage, () => {
    place(come, SIDE);
    side.up = true;
    missing.value = answer;
  });
}

/** Two puppets, two amounts. */
function comparePlay(stage: Rehearsal, play: Play, { a, b }: StoryNumbers, answer: number) {
  const known = play.shape === 'diff';
  const most = Math.max(a, b, answer);
  const big = most > BASKETS_FROM;
  const leftCount = known ? (play.smallFirst ? b : a) : a;
  const rightCount = known ? (play.smallFirst ? a : b) : answer;
  const owner = stage.puppet(play.cast[0], -PUPPET_X);
  const other = stage.puppet(play.cast[1], WINGS + 1.7);
  // Both boards are the same size, so an empty board tells nothing.
  stage.tray('main', play.thing, LEFT, big ? 5 : Math.max(most, 15));
  const side = stage.tray('side', play.thing, RIGHT, big ? 5 : Math.max(most, 15), false);
  const left = big ? [] : stage.add(play.thing, leftCount);
  const right = big ? [] : stage.add(play.thing, rightCount);
  place(left, LEFT);
  place(right, RIGHT);
  toWings(right);
  const baskets: Loose<BasketSpot>[] = big
    ? [
        { id: 'b0', kind: play.thing, x: LEFT, scale: known ? basketSize(leftCount) : 1 },
        { id: 'b1', kind: play.thing, x: WINGS, scale: known ? basketSize(rightCount) : 1 },
      ]
    : [];
  stage.baskets.push(...baskets);
  stage.board('a', -2.45, leftCount, { icon: play.thing, down: true });
  stage.act('show', owner);
  stage.mark(0, 2.3);

  other.x = PUPPET_X;
  side.up = true;
  stage.act('show', other);
  if (known) {
    place(right, RIGHT);
    if (big) baskets[1].x = RIGHT;
    stage.board('b', 2.45, rightCount, { icon: play.thing, down: true });
    stage.mark(1, 2.4);
    const gap = stage.board('q', 0, null, {
      wedge: leftCount > rightCount ? 'left' : 'right',
      down: true,
    });
    stage.act('wonder', owner, other);
    stage.mark('ask', 1.2);
    finish(stage, () => {
      gap.value = answer;
      // The ones that are more step into the middle.
      const more = leftCount > rightCount ? left : right;
      place(more.slice(Math.min(leftCount, rightCount)), 0, { columns: 4 });
    });
    return;
  }
  const cover = stage.cloth('main', RIGHT, 2.8, big ? 2.1 : COVER.height);
  cover.down = true;
  stage.mark(1, 1);
  place(right, RIGHT);
  if (big) baskets[1].x = RIGHT;
  stage.board('b', 0, b, { wedge: play.shape === 'more' ? 'right' : 'left', down: true });
  stage.act('show', owner);
  stage.mark(1, 2.2);
  cover.ask = true;
  stage.act('wonder', owner, other);
  stage.mark('ask', 1);
  finish(stage, () => {
    cover.down = false;
    stage.board('n', 2.45, answer, { icon: play.thing, down: true, scale: 1.2 });
  });
}

/** Even places for `count` across a stretch of the stage. */
const spread = (count: number, from: number, to: number): number[] => {
  const width = (to - from) / count;
  return Array.from({ length: count }, (_, index) => from + width * (index + 0.5));
};

/** Small things in front of a small puppet: at most five in a row. */
const LITTLE = { size: 0.8, pitch: 0.33 } as const;

/** Everybody brings the same. */
function groupsPlay(stage: Rehearsal, play: Play, { a, b }: StoryNumbers, answer: number) {
  const spots = spread(a, -4.55, 4.55);
  const troupe = spots.map((x) => stage.puppet(play.crowd!, x + WINGS * 1.3, 0.74, 0.86));
  const lots = spots.map(() => stage.add(play.thing, b));
  const spotLot = (lot: Loose<ThingSpot>[], x: number) =>
    place(lot, x, { ...LITTLE, columns: Math.min(5, b) });
  lots.forEach((lot, index) => {
    spotLot(lot, spots[index]);
    // Twice as far: the lot of the first puppet must be out of sight too.
    toWings(lot);
    toWings(lot);
  });
  stage.trays.push({
    id: 'main',
    kind: play.thing,
    x: 0,
    width: 9.3,
    height: 0.92,
    rows: 0,
    up: true,
  });
  stage.mark(0, 0.5);
  troupe.forEach((puppet, index) => (puppet.x = spots[index]));
  stage.act('show', ...troupe);
  stage.mark(0, 2.2);
  lots.forEach((lot, index) => spotLot(lot, spots[index]));
  const boards = spots.map((x, index) =>
    stage.board(`g${index}`, x, b, { icon: play.thing, scale: 0.86, down: true }),
  );
  stage.mark(1, 2.8);
  const cover = stage.cloth('main', 0, 9.3, 0.98);
  cover.down = true;
  cover.ask = true;
  stage.act('wonder', ...troupe);
  stage.mark('ask', 1.2);
  finish(stage, () => {
    cover.down = false;
    for (const board of boards) board.down = false;
    stage.board('n', 0, answer, { icon: play.thing, y: BOARD_Y - 0.12, scale: 1.25, down: true });
  });
}

/** Where the sharers stand or the dishes are, beside the first puppet and its pile. */
const TABLE = { from: -0.95, to: 4.6 } as const;

/** Shared out fairly between b. */
function sharingPlay(stage: Rehearsal, play: Play, { a, b }: StoryNumbers, answer: number) {
  const owner = stage.puppet(play.cast[0], -PUPPET_X);
  const spots = spread(b, TABLE.from, TABLE.to);
  const troupe = spots.map((x) => stage.puppet(play.crowd!, x + WINGS * 1.2, 0.68, 0.92));
  const pile = stage.tray('main', play.thing, LEFT, 20);
  const things = stage.add(play.thing, a);
  if (a > 20) pile.rows = 0;
  place(things, LEFT, a > 20 ? { size: 0.84, pitch: 0.34 } : {});
  const table = stage.tray('side', play.thing, (TABLE.from + TABLE.to) / 2, 5, false);
  table.width = TABLE.to - TABLE.from + 0.05;
  table.height = 0.92;
  table.rows = 0;
  stage.board('a', -2.45, a, { icon: play.thing, down: true });
  const width = Math.min(1.3, (TABLE.to - TABLE.from) / b - 0.1);
  const cloths = spots.map((x, index) => stage.cloth(`c${index}`, x, width, 0.98));
  stage.act('show', owner);
  stage.mark(0, 2.3);
  troupe.forEach((puppet, index) => (puppet.x = spots[index]));
  table.up = true;
  stage.act('show', ...troupe);
  stage.mark(1, 1.6);
  for (const cloth of cloths) cloth.down = true;
  stage.mark(1, 0.7);
  // One for you, one for you: round after round, behind the cloths.
  const shares = spots.map((_, index) => things.filter((_, at) => at % b === index));
  shares.forEach((share, index) =>
    place(share, spots[index], { columns: 4, size: 0.6, pitch: 0.25 }),
  );
  stage.mark(1, 1.6);
  for (const cloth of cloths) cloth.ask = true;
  stage.act('wonder', owner, ...troupe);
  stage.mark('ask', 1);
  finish(stage, () => {
    for (const cloth of cloths) cloth.down = false;
    const middle = (TABLE.from + TABLE.to) / 2;
    stage.board('n', middle, answer, { icon: play.thing, scale: 1.2, down: true });
  });
}

const DISHES: Partial<Record<ThingKind, TraySpot['kind']>> = {
  egg: 'nest',
  cookie: 'plate',
  flower: 'vase',
};
/** Flowers stand on their stems; eggs and cookies look over the rim. */
const LIFT: Partial<Record<TraySpot['kind'], number>> = { vase: 0.42, nest: 0.06, plate: 0.05 };
/** Never more dishes than there is room for. */
export const MOST_DISHES = 5;

/** Always b in one dish. */
function packPlay(stage: Rehearsal, play: Play, { a, b }: StoryNumbers, answer: number) {
  const owner = stage.puppet(play.cast[0], -PUPPET_X);
  const spots = spread(MOST_DISHES, TABLE.from, TABLE.to);
  stage.tray('main', play.thing, LEFT, 20);
  const things = stage.add(play.thing, a);
  place(things, LEFT);
  const dish = DISHES[play.thing] ?? 'plate';
  const dishes = Array.from({ length: answer }, (_, index) => {
    const spot = stage.tray(`d${index}`, dish, spots[index], 5, false);
    spot.width = 1.02;
    spot.height = 0.5;
    return spot;
  });
  stage.board('a', -2.45, a, { icon: play.thing, down: true });
  const each = stage.board('b', spots[0], b, { icon: play.thing, scale: 0.86 });
  const share = (index: number) => things.slice(a - (index + 1) * b, a - index * b);
  const pack = (index: number) =>
    place(share(index), spots[index], {
      columns: 3,
      size: 0.86,
      pitch: 0.33,
      lift: LIFT[dish] ?? 0,
    });
  stage.act('show', owner);
  stage.mark(0, 2.3);
  dishes[0].up = true;
  stage.mark(1, 0.6);
  pack(0);
  each.down = true;
  stage.mark(1, 2.2);
  const cover = stage.cloth(
    'main',
    (spots[1] + spots[MOST_DISHES - 1]) / 2,
    spots[MOST_DISHES - 1] - spots[1] + 1.1,
    1.5,
  );
  cover.down = true;
  stage.mark(1, 0.8);
  dishes.forEach((spot, index) => {
    spot.up = true;
    pack(index);
  });
  stage.mark(1, 1.2);
  cover.ask = true;
  stage.act('wonder', owner);
  stage.mark('ask', 1);
  finish(stage, () => {
    cover.down = false;
    each.down = false;
    stage.board('n', (TABLE.from + TABLE.to) / 2, answer, {
      scale: 1.2,
      down: true,
    });
  });
}

const cache = new WeakMap<Told, Performance>();

/** How the puppets act a story, and how it ends. The same story always gives the same object. */
export function performanceOf(story: Told): Performance {
  const known = cache.get(story);
  if (known) return known;
  const play = playOf(story.play);
  const answer = sumValue(story.sum);
  const stage = new Rehearsal();
  const { numbers } = story;
  switch (play.shape) {
    case 'join':
    case 'away':
    case 'two':
    case 'extra':
      middlePlay(stage, play, numbers, answer);
      break;
    case 'parts':
      partsPlay(stage, play, numbers, answer);
      break;
    case 'gone':
      gonePlay(stage, play, numbers, answer);
      break;
    case 'beforeAway':
    case 'beforeJoin':
      beforePlay(stage, play, numbers, answer);
      break;
    case 'came':
      camePlay(stage, play, numbers, answer);
      break;
    case 'diff':
    case 'more':
    case 'less':
      comparePlay(stage, play, numbers, answer);
      break;
    case 'groups':
      groupsPlay(stage, play, numbers, answer);
      break;
    case 'sharing':
      sharingPlay(stage, play, numbers, answer);
      break;
    case 'pack':
      packPlay(stage, play, numbers, answer);
      break;
  }
  const performance: Performance = {
    story: stage.beats.filter((beat) => beat.line !== 'end'),
    ending: stage.beats.filter((beat) => beat.line === 'end'),
  };
  cache.set(story, performance);
  return performance;
}

/** The picture of the question: what the stage shows while the child thinks. */
export const questionTableau = (story: Told): Tableau => performanceOf(story).story.at(-1)!.tableau;
