import { type Board, cubesOf, drySeats, type Piece } from './tub-boards';
import { type Happening, leans, levelOf, onlyPlace, type TubPlay } from './tub-game';
import { BEFORE, cellsHigh, CUBE, deckOf, gapX, HOLD, LINE, pack, type Point, SEAT, type Target, type TubLayout } from './tub-layout'; // prettier-ignore

/** Where something is on its way to, or is already. */
export type Goal =
  /** On its shelf. */
  | { readonly at: 'rack' }
  /** Up on the water, or down on the floor. */
  | { readonly at: 'float' | 'sink'; readonly x: number }
  /** In the glass, on what is there already; or, if it is made of wood, up on the water. */
  | { readonly at: 'glass'; readonly x: number; readonly y: number; readonly flip: boolean; readonly swims?: true } // prettier-ignore
  /** On the boat, on this place. */
  | { readonly at: 'boat'; readonly place: number }
  | { readonly at: 'seat'; readonly seat: number };

/**
 * Everything needed to draw one moment. The picture (in 3D or flat) draws the frame and decides
 * nothing.
 */
export interface TubFrame {
  /** A number of its own for every fresh round. */
  readonly number: number;
  readonly board: Board;
  /** For every thing or piece; for a raft first the crew, then whoever sat there before. */
  readonly goals: readonly Goal[];
  /** So many cubes are under water, or so many kilos on the boat. */
  readonly level: number;
  /** Pieces that lie in the glass from the start. */
  readonly start: readonly Extract<Goal, { at: 'glass' }>[];
  /** How much heavier the right side of the raft is. */
  readonly lean: number;
  readonly last: Happening;
  readonly hold: number | null;
  /** Somebody asked for help. */
  readonly shown: boolean;
  readonly solved: boolean;
  /** Thinking; it worked; it goes and the next one comes; everybody celebrates. */
  readonly mood: 'play' | 'glad' | 'leaves' | 'party';
  /** The shark has been here. */
  readonly late: boolean;
}
export interface FrameMore {
  readonly number: number;
  readonly mood?: TubFrame['mood'];
  readonly late?: boolean;
}

/** Left lower corner of a piece in the glass; the glass's own middle is at 0. */
function lying(pieces: readonly Piece[]): readonly Extract<Goal, { at: 'glass' }>[] {
  const down = pieces.filter(({ made }) => made !== 'wood');
  const lies = pack(down).map(({ column, row, flip }, n) => ({
    at: 'glass' as const,
    x: (column - 1) * CUBE + (down[n]!.cubes > 1 ? CUBE : CUBE / 2),
    y: row * CUBE,
    flip,
  }));
  return pieces.map((piece) =>
    piece.made === 'wood'
      ? { at: 'glass', x: 0, y: 0, flip: false, swims: true }
      : lies[down.indexOf(piece)]!,
  );
}

export function frameOf(play: TubPlay, more: FrameMore): TubFrame {
  const { board, landed, lost, inside, seats, hold, last, shown, solved } = play;
  let goals: readonly Goal[] = [];
  let start: TubFrame['start'] = [];
  if (board.kind === 'hop')
    goals = board.things.map((_, n): Goal => {
      const gap = landed.indexOf(n);
      const [right, wrong] = board.wants === 'float' ? (['float', 'sink'] as const) : (['sink', 'float'] as const); // prettier-ignore
      if (gap >= 0) return { at: right, x: gapX(gap, board.gaps) };
      const at = lost.findIndex(({ thing }) => thing === n);
      if (at < 0) return { at: 'rack' };
      // Several in one gap lie side by side.
      const same = lost.slice(0, at).filter(({ gap: one }) => one === lost[at]!.gap).length;
      return { at: wrong, x: gapX(lost[at]!.gap, board.gaps) + [0, 0.62, -0.62, 0.3][same % 4]! };
    });
  else if (board.kind === 'load')
    goals = board.cargo.map((_, n): Goal => {
      const k = inside.indexOf(n);
      return k < 0 ? { at: 'rack' } : { at: 'boat', place: board.start.length + k };
    });
  else if (board.kind === 'rise') {
    const lies = lying([...board.start, ...inside.map((n) => board.pieces[n]!)]);
    start = lies.slice(0, board.start.length);
    goals = board.pieces.map((_, n): Goal => {
      const k = inside.indexOf(n);
      return k < 0 ? { at: 'rack' } : lies[board.start.length + k]!;
    });
  } else
    goals = [
      ...seats.map((seat): Goal => (seat === null ? { at: 'rack' } : { at: 'seat', seat })),
      ...board.aboard.map(({ seat }): Goal => ({ at: 'seat', seat })),
    ];
  return {
    number: more.number,
    board,
    goals,
    level: levelOf(play),
    start,
    lean: leans(play),
    last,
    hold,
    shown,
    solved,
    mood: more.mood ?? 'play',
    late: more.late ?? false,
  };
}

/** Where a piece that is one too many would come to lie. */
export function overGoal(frame: TubFrame): Extract<Goal, { at: 'glass' | 'boat' }> | null {
  const { board, last, goals } = frame;
  if (board.kind === 'load') return { at: 'boat', place: board.start.length + goals.filter(({ at }) => at === 'boat').length }; // prettier-ignore
  if (board.kind !== 'rise') return null;
  const inside = goals.flatMap((goal, n) => (goal.at === 'glass' ? [{ n, y: goal.y }] : [])).sort((a, b) => a.y - b.y); // prettier-ignore
  return lying([...board.start, ...inside.map(({ n }) => board.pieces[n]!), board.pieces[last.who]!]).at(-1)!; // prettier-ignore
}
/** How high the water stands with so many cubes in it. */
export const waterIn = (cubes: number): number => BEFORE + cubes * LINE;
export const goalCubes = (frame: TubFrame): number =>
  frame.board.kind === 'rise' ? cubesOf(frame.board.start) : 0;

/** What a child can tap in this moment. */
export function targetsOf(play: TubPlay, at: TubLayout): readonly Target[] {
  const { board, landed, lost, inside, seats, hold } = play;
  const up = (point: Point, by: number) => ({ x: point.x, y: point.y + by });
  if (board.kind === 'raft') {
    const taken = [...board.aboard.map(({ seat }) => seat), ...seats];
    const places = onlyPlace(board) === null ? drySeats(board) : [];
    return [
      ...seats.flatMap((seat, n): Target[] => (seat === null ? [{ kind: 'rack', n, ...up(at.rack[n]!, 0.65) }] : [{ kind: 'rider', n, x: seat * SEAT, y: 1 }])), // prettier-ignore
      ...(hold === null ? [] : places.flatMap((seat): Target[] => (taken.includes(seat) ? [] : [{ kind: 'seat', n: seat, x: seat * SEAT, y: 0.75 }]))), // prettier-ignore
    ];
  }
  const gone = [...landed, ...inside, ...lost.map(({ thing }) => thing)];
  const rack = at.rack.flatMap((point, n): Target[] => (gone.includes(n) ? [] : [{ kind: 'rack', n, ...up(point, 0.65) }])); // prettier-ignore
  if (board.kind === 'hop') return rack;
  if (board.kind === 'load') {
    const deck = deckOf(levelOf(play));
    return [...rack, ...inside.map((n, k): Target => ({ kind: 'inside', n, x: HOLD[board.start.length + k]!, y: deck + 0.45 }))]; // prettier-ignore
  }
  const { goals } = frameOf(play, { number: 0 });
  return [
    ...rack,
    ...goals.flatMap((goal, n): Target[] => (goal.at === 'glass' ? [{ kind: 'inside', n, x: at.glass + goal.x, y: goal.swims ? waterIn(levelOf(play)) : goal.y + (cellsHigh(board.pieces[n]!.cubes) * CUBE) / 2 }] : [])), // prettier-ignore
  ];
}

// ---- How long everything takes ----------------------------------------------------------------------------

/** From the shelf into the water. */
export const FALL = 0.5;
/** From one stone to the next. */
export const HOP = 0.4;
/** So long after the last thing fell the mouse sets off. */
export const SETS_OFF = FALL + 0.75;
/** A raft that tips over: until it goes, and until everybody has climbed out again. */
export const TIPS = FALL + 0.35;
export const CLIMBS = TIPS + 1.5;
/** A piece that is one too many: until it comes out again. */
export const SPILLS = FALL + 1.1;
/** How long there is something to see before it is clear that it worked. */
export function watchSeconds(board: Board): number {
  if (board.kind === 'hop') return board.wants === 'float' ? SETS_OFF + (board.gaps + 1) * HOP + 0.15 : 2.6; // prettier-ignore
  return board.kind === 'rise' ? 2.3 : board.kind === 'load' ? 2.1 : 1.7;
}
/** Nobody can tap while something goes wrong that has to be seen. */
export const pauseSeconds = (what: Happening['what']): number =>
  what === 'tips' ? CLIMBS + 0.2 : what === 'over' ? SPILLS + 0.3 : 0;
export const GLAD = 2.4;
export const LEAVES = 0.7;
export const PARTY = 4.2;
