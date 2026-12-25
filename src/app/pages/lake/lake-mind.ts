import type { Random } from '../../core/random';
import { type Lake, linesOf, type Move, movesOf, other, play, type Side } from './lake-board';

/** Who sits on the far shore. The frog plays along, the otter thinks, the owl plans ahead. */
export const RIVALS = ['frog', 'otter', 'owl'] as const;
export type Rival = (typeof RIVALS)[number];

/** How well somebody sees what is going on, each a chance from 0 to 1. */
export interface Mind {
  /** Sees a row of its own that one lantern finishes. */
  readonly win: number;
  /** Notices that the other side could finish a row next. */
  readonly guard: number;
  /** Chooses the pad that is worth most, and not just any. */
  readonly plan: number;
  /** Thinks about what its number leaves for the other side. */
  readonly ahead: number;
}

export const MINDS: Readonly<Record<Rival, Mind>> = {
  frog: { win: 0.6, guard: 0.15, plan: 0.4, ahead: 0 },
  otter: { win: 0.9, guard: 0.5, plan: 0.75, ahead: 0.2 },
  owl: { win: 1, guard: 0.7, plan: 0.95, ahead: 0.45 },
};

/** What a row is worth with so many lanterns of one side and none of the other. */
const WORTH = [1, 5, 24, 120];

/** What setting a lantern here is worth: rows of its own, and rows taken from the other side. */
function worth(lake: Lake, side: Side, pad: number): number {
  let sum = 0;
  for (const line of linesOf(lake.stage)) {
    if (!line.includes(pad)) continue;
    let own = 0;
    let theirs = 0;
    for (const at of line) {
      if (lake.owners[at] === side) own++;
      else if (lake.owners[at] !== null) theirs++;
    }
    if (!theirs) sum += WORTH[own];
    else if (!own) sum += WORTH[theirs] * 0.8;
  }
  return sum;
}
/** Whether this move finishes a row. */
export function finishes(lake: Lake, side: Side, pad: number): boolean {
  return linesOf(lake.stage).some(
    (line) => line.includes(pad) && line.every((at) => at === pad || lake.owners[at] === side),
  );
}
/** Whether the other side could finish a row right after this move. */
export function leavesWin(lake: Lake, move: Move): boolean {
  const next = play(lake, move);
  return movesOf(next).some(({ pad }) => finishes(next, next.turn, pad));
}

/** The move somebody with this mind makes. There has to be one: see `wind`. */
export function think(lake: Lake, mind: Mind, random: Random = Math.random): Move {
  const side = lake.turn;
  let moves = movesOf(lake);
  const wins = moves.filter(({ pad }) => finishes(lake, side, pad));
  if (wins.length && random() < mind.win) return wins[Math.floor(random() * wins.length)];
  if (random() < mind.guard) {
    const safe = moves.filter((move) => !leavesWin(lake, move));
    if (safe.length) moves = safe;
  }
  const plans = random() < mind.plan;
  const ahead = random() < mind.ahead;
  let best = moves[0];
  let most = -Infinity;
  for (const move of moves) {
    let value = random() * (plans ? 2 : 60);
    if (plans) value += worth(lake, side, move.pad);
    if (ahead) {
      const next = play(lake, move);
      const replies = movesOf(next).map(({ pad }) => worth(next, other(side), pad));
      value -= 0.7 * Math.max(0, ...replies);
    }
    if (value > most) [best, most] = [move, value];
  }
  return best;
}
