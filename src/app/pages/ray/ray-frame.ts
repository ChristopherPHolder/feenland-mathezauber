import { hintLegs, lightOf, type RayPlay } from './ray-game';
import {
  type Board,
  type Cell,
  type Leg,
  mirrorCells,
  type Setting,
  type Trace,
  wakes,
} from './ray-optics';

/**
 * Everything needed to draw one moment. The palace (in 3D or flat) draws the frame and decides
 * nothing.
 */
export interface RayFrame extends Setting {
  /** A number of its own for every fresh hall. */
  readonly number: number;
  readonly board: Board;
  /** The way of the light. With a closed shutter only the piece that help has shown. */
  readonly legs: readonly Leg[];
  readonly open: boolean;
  /** Which of the windows are open. */
  readonly gates: readonly boolean[];
  /** Where every mirror stands now: some slide. */
  readonly at: readonly Cell[];
  /** For every animal and every bat: how far the light has come when it gets there. */
  readonly wakeAt: readonly (number | null)[];
  /** Touched by light of a colour it does not wait for. */
  readonly puzzled: readonly boolean[];
  readonly batAt: readonly (number | null)[];
  readonly shineAt: readonly (number | null)[];
  /** Tapped, and not the one. */
  readonly wrong: readonly number[];
  /** What can be tapped now. */
  readonly calls: 'mirrors' | 'statues' | 'gates' | null;
  /** The last mirror the light has met, for whoever asks where it went wrong. */
  readonly lost: { readonly x: number; readonly y: number } | null;
  /** Thinking; the hall is awake; it goes and the next one comes; everybody celebrates. */
  readonly mood: 'play' | 'glad' | 'leaves' | 'party';
  /** The sun has gone down: moonlight. */
  readonly moon: boolean;
}
export interface FrameMore {
  readonly number: number;
  readonly mood?: RayFrame['mood'];
  readonly moon?: boolean;
}
const first = (hits: Trace['statues'], n: number, good: (hit: Trace['statues'][number]) => boolean = () => true) =>
  hits.filter((hit) => hit.n === n && good(hit)).reduce<number | null>((least, { far }) => (least === null ? far : Math.min(least, far)), null); // prettier-ignore

export function frameOf(play: RayPlay, more: FrameMore): RayFrame {
  const { board, tilts, put, open, wrong, shown, solved, gate = null } = play;
  const { kind } = board;
  const light = lightOf(play);
  const mirrors = light.legs.filter(({ meets }) => meets === 'mirror');
  // In the shade there may be no mirror at all: then it is the light on the bat.
  const bat = light.legs.find(({ meets }) => meets === 'bat') ?? null;
  const last = kind === 'shade' ? bat : mirrors.reduce<Leg | null>((far, leg) => (!far || leg.start >= far.start ? leg : far), null); // prettier-ignore
  return {
    number: more.number,
    board,
    tilts,
    put,
    legs: open ? light.legs : hintLegs(play).slice(0, shown),
    open,
    gates: board.suns.map((_, n) => open && (kind !== 'gate' || n === gate)),
    at: mirrorCells(board, play),
    wakeAt: board.statues.map((statue, n) => open ? first(light.statues, n, (hit) => wakes(statue, hit.light)) : null), // prettier-ignore
    puzzled: board.statues.map((statue, n) => open && light.statues.some((hit) => hit.n === n && !wakes(statue, hit.light))), // prettier-ignore
    batAt: board.bats.map((_, n) => (open ? first(light.bats, n) : null)),
    shineAt: board.crystals.map((_, n) => (open ? first(light.crystals, n) : null)),
    wrong,
    calls: solved ? null : kind === 'guess' ? 'statues' : kind === 'gate' ? 'gates' : 'mirrors',
    lost: open && shown && !solved && last ? last.to : null,
    mood: more.mood ?? 'play',
    moon: more.moon ?? false,
  };
}

/** So many cells light goes in a second: slow enough to follow it. */
export const SPEED = 11;
/** How long light needs until it has been everywhere. */
export const lightSeconds = (legs: readonly Leg[]): number =>
  Math.max(0, ...legs.map(({ start, from, to }) => start + Math.abs(from.x - to.x) + Math.abs(from.y - to.y))) / SPEED; // prettier-ignore
/** Everybody is awake, and there is something to look at. */
export const GLAD = 3;
/** One hall goes, the next one comes. */
export const LEAVES = 0.7;
export const PARTY = 4.2;
