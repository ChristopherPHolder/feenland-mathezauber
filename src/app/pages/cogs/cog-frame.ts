import { aboutSpeed, type CogPlay, nowOf, tellers } from './cog-game';
import { type Board, fits, type Size, type Spot, spotsOf, type Trouble, troubleOf, type Way } from './cog-gears'; // prettier-ignore

/**
 * Everything needed to draw one moment. The box (in 3D or flat) draws the frame and decides
 * nothing.
 */
export interface CogFrame {
  /** A number of its own for every fresh machine. */
  readonly number: number;
  readonly board: Board;
  /** Every cog on the table; after the fixed ones come the pegs. */
  readonly spots: readonly Spot[];
  /** The cog that lies beside the table now. */
  readonly out: number | null;
  /** The hamster runs. */
  readonly runs: boolean;
  /** Turns for one turn of the hamster's cog, 1 is clockwise. */
  readonly turns: readonly (number | null)[];
  /** How many cogs are before it. */
  readonly steps: readonly (number | null)[];
  readonly stuck: readonly [number, number] | null;
  /** For every dancer: dances, or what is wrong. Null while nothing runs. */
  readonly moods: readonly (Trouble | 'dances' | null)[];
  /** The way round, for the cogs that tell. The hamster's always does. */
  readonly tells: readonly (Way | null)[];
  /** Cogs show how many teeth they have. */
  readonly teeth: boolean;
  /** Pegs with room for the cog in the hand. */
  readonly open: readonly number[];
  readonly hold: Size | null;
  /** Tapped, and not the one. */
  readonly wrong: readonly number[];
  readonly calls: 'pegs' | 'cogs' | 'dancers' | null;
  /** Thinking; it plays; it goes and the next one comes; everybody celebrates. */
  readonly mood: 'play' | 'glad' | 'leaves' | 'party';
  /** The box has wound down: it plays by candlelight. */
  readonly late: boolean;
  /** The hamster stops after so many turns of its cog; 0: it goes on. */
  readonly rounds: number;
}
export interface FrameMore {
  readonly number: number;
  readonly mood?: CogFrame['mood'];
  readonly late?: boolean;
}

export function frameOf(play: CogPlay, more: FrameMore): CogFrame {
  const { board, put, out, hold, runs, wrong, shown, solved } = play;
  const now = nowOf(play);
  const { turns, steps, stuck } = now;
  // Help goes along the row, from the hamster on.
  const row = tellers(play).slice(0, shown);
  const speed = aboutSpeed(board);
  return {
    number: more.number,
    board,
    spots: spotsOf(board, put, out),
    out,
    runs,
    turns,
    steps,
    stuck,
    moods: board.dancers.map((dancer) => (runs ? (troubleOf(dancer, now) ?? 'dances') : null)),
    tells: turns.map((turn, n) => (turn && (!n || (!speed && row.includes(n))) ? (Math.sign(turn) as Way) : null)), // prettier-ignore
    teeth: speed && (shown > 0 || board.kind === 'count'),
    open: board.pegs.flatMap((_, n) => (hold && !put[n] && fits(board, put, n, hold) ? [n] : [])),
    hold,
    wrong,
    calls: solved ? null : board.kind === 'set' ? 'pegs' : board.kind === 'take' ? 'cogs' : board.kind === 'pick' ? 'dancers' : null, // prettier-ignore
    mood: more.mood ?? 'play',
    late: more.late ?? false,
    rounds: board.kind === 'count' ? board.rounds : 0,
  };
}

/** The hamster's cog goes round once in so many seconds. */
export const TURN = 2.6;
/** How long the machine is to be watched before it is clear that it plays. */
export const watchSeconds = ({ kind, rounds }: Board): number =>
  kind === 'count' ? Math.min(6.5, rounds * roundTime(rounds) + 0.4) : 1.5;
/** Many rounds go faster, so nobody waits long. */
export const roundTime = (rounds: number): number => (rounds ? Math.min(TURN, 6 / rounds) : TURN);
/** Everybody dances, and there is something to look at. */
export const GLAD = 3;
/** One machine goes, the next one comes. */
export const LEAVES = 0.7;
export const PARTY = 4.2;
