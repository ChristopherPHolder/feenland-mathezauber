import type { Random } from '../../core/random';
import {
  easiestWay,
  inOrder,
  kindOf,
  type Line,
  type LineState,
  lookAt,
  roomOn,
  type Ropes,
  stepOn,
  type Sock,
  type Way,
} from './wash-lines';
import { openWash, type Wash, type WashStage } from './wash-stages';

/** The washes of a round, easy ones first. */
export const openRound = ({ washes }: WashStage, random: Random = Math.random): readonly Wash[] =>
  washes.map((rules) => openWash(rules, random));

// ---- Playing one wash --------------------------------------------------------------------------------

/** What hangs, what is in the basket, and how it was before each move. */
export interface Play extends Ropes {
  readonly lines: readonly Line[];
  readonly basket: readonly Sock[];
  readonly before: Play | null;
}
export const startOf = ({ lift: _, ...wash }: Wash): Play => ({ ...wash, before: null });

/** Which line a sock hangs on, or -1 while it is in the basket. */
export const lineOf = ({ lines }: Play, id: number): number =>
  lines.findIndex((line) => line.some((sock) => sock.id === id));
export const sockOf = ({ lines, basket }: Play, id: number): Sock | undefined =>
  [...basket, ...lines.flat()].find((sock) => sock.id === id);
export const isFull = (play: Play, line: number): boolean =>
  (play.lines[line]?.length ?? Infinity) >= roomOn(play, line);
/** Frozen to its line. */
export const isFrozen = (play: Play, id: number): boolean =>
  !!sockOf(play, id)?.ice && lineOf(play, id) >= 0;

const without = (line: Line, id: number): Line =>
  line.some((sock) => sock.id === id) ? line.filter((sock) => sock.id !== id) : line;

/** Hangs a sock on a line, wherever it was; the line sorts itself. Null when it cannot go there. */
export function hang(play: Play, id: number, to: number): Play | null {
  const sock = sockOf(play, id);
  if (!sock || !play.lines[to] || isFull(play, to) || lineOf(play, id) === to) return null;
  if (isFrozen(play, id)) return null;
  return {
    ...play,
    basket: without(play.basket, id),
    lines: play.lines.map((line, n) =>
      n === to ? inOrder([...line, sock], stepOn(play, to)) : without(line, id),
    ),
    before: play,
  };
}
/** Takes a sock down, back into the basket. */
export function takeDown(play: Play, id: number): Play | null {
  const sock = sockOf(play, id);
  if (!sock || lineOf(play, id) < 0 || sock.ice) return null;
  return {
    ...play,
    basket: [...play.basket, sock],
    lines: play.lines.map((line) => without(line, id)),
    before: play,
  };
}

export const statesOf = (play: Play): readonly LineState[] => lookAt(play.lines, play);
/** Everything hangs, and every line is a row or a set. */
export const isHung = (play: Play): boolean =>
  !play.basket.length && statesOf(play).every((state) => state === 'good' || state === 'empty');

// ---- Help --------------------------------------------------------------------------------------------

export interface Hint {
  /** A sock that hangs already and has to come down, or one from the basket. */
  readonly kind: 'down' | 'up';
  /** The lamp shines on these. */
  readonly socks: readonly number[];
}
/** Socks that hang on a line of the plan, by their place in the plan: those that stay come first. */
function mates(play: Play, way: Way, at: number): readonly Sock[] {
  const stays = play.lines.flatMap((line, n) => (way.becomes[n] === at ? line : []));
  const rest = [...play.basket, ...play.lines.flat()];
  return way.plan[at]!.flatMap(
    (kind) =>
      stays.find((sock) => kindOf(sock) === kind) ??
      rest.find((sock) => kindOf(sock) === kind) ??
      [],
  );
}
/**
 * First the lamp shows one sock to think about; asked again, all those that hang on one line with
 * it in the end. It follows the way for which the fewest socks have to come down from here.
 */
export function lampOn(play: Play, strong: boolean): Hint | null {
  const way = easiestWay(play.lines, play.basket, play);
  if (!way) return null;
  /** Hangs where it will not stay. */
  const wrong = play.lines.flatMap((line, n) => {
    const to = way.becomes[n];
    if (to === undefined || to === null) return line;
    const left = [...way.plan[to]!];
    // A frozen sock takes its own place before another of its kind does.
    const first = [...line].sort((a, b) => +!!b.ice - +!!a.ice);
    return first.filter((sock) => {
      const at = left.indexOf(kindOf(sock));
      if (at >= 0) left.splice(at, 1);
      return at < 0;
    });
  });
  const grows = (kind: number) =>
    way.plan.findIndex(
      (line, n) => !!play.lines[way.becomes.indexOf(n)]?.length && line.includes(kind),
    );
  // Those in the basket who go to a line that hangs already are the easiest to see.
  const next = wrong[0] ?? play.basket.find((sock) => grows(kindOf(sock)) >= 0) ?? play.basket[0];
  if (!next) return null;
  const kind = wrong.length ? 'down' : 'up';
  if (!strong) return { kind, socks: [next.id] };
  const grown = grows(kindOf(next));
  const at = grown >= 0 ? grown : way.plan.findIndex((line) => line.includes(kindOf(next)));
  const all = mates(play, way, at).map(({ id }) => id);
  return { kind, socks: all.length ? all : [next.id] };
}

// ---- Stars, points and time ----------------------------------------------------------------------

export const DRY_POINTS = 30;
/** Without being shown a whole line. */
export const CLEAN_POINTS = 20;
/** Without the lamp at all. */
export const ALONE_POINTS = 10;
export const RAIN_POINTS = 15;

/** Three stars when no wash needed the strong light, two when at least half of them did not. */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type WashPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** Seconds for a wash: to look around, for every sock in the basket, for every one to rehang. */
export const WASH_PACES = [
  { id: 'off', label: 'paceOff', look: 0, sock: 0, lift: 0 },
  { id: 'relaxed', label: 'paceRelaxed', look: 25, sock: 11, lift: 24 },
  { id: 'normal', label: 'paceNormal', look: 17, sock: 8, lift: 16 },
  { id: 'fast', label: 'paceFast', look: 11, sock: 5, lift: 10 },
] as const satisfies readonly {
  id: WashPace;
  label: string;
  look: number;
  sock: number;
  lift: number;
}[];
export const parseWashPace = (value: unknown): WashPace =>
  WASH_PACES.find(({ id }) => id === value)?.id ?? 'off';
export function rainSeconds(pace: WashPace, socks: number, lifts: number): number {
  const { look, sock, lift } = WASH_PACES.find(({ id }) => id === pace)!;
  return look + sock * socks + lift * lifts;
}
