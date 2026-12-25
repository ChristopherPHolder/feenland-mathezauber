import type { Random } from '../../core/random';
import {
  coveredBy,
  gainOf,
  hasWish,
  lay,
  placesOn,
  regionsOf,
  type Place,
  type Shell,
  type Tile,
  type Wish,
  WISH_PRIZE,
  worthOf,
} from './turtle-land';

/** How somebody lays tiles. */
export interface Mind {
  /** Compares the places and tiles and takes the best, instead of any that will do. */
  readonly look: number;
  /** Also thinks of what can still grow: open edges, and single spots that would stay empty. */
  readonly ahead: number;
}
/** The neighbour's turtles, from playful to clever. */
export const MINDS = {
  playful: { look: 0.45, ahead: 0 },
  careful: { look: 0.65, ahead: 0.1 },
  clever: { look: 0.85, ahead: 0.35 },
} as const satisfies Record<string, Mind>;

export interface Choice {
  readonly tile: number;
  readonly place: Place;
}

/** What a land promises: room beside landscapes with houses is worth something already. */
function promise(shell: Shell): number {
  let sum = 0;
  const free = (at: number) =>
    [1, -1, shell.cols, -shell.cols].filter((step) => {
      const next = at + step;
      if (Math.abs(step) === 1 && Math.floor(next / shell.cols) !== Math.floor(at / shell.cols))
        return false;
      return next >= 0 && next < shell.spots.length && shell.spots[next] === null;
    });
  for (const { houses, fields } of regionsOf(shell)) {
    const room = new Set(fields.flatMap((at) => free(at).map((step) => at + step))).size;
    sum += Math.min(room, 3) * (houses * 0.55 + 0.12);
  }
  // A single free spot with nothing free beside it stays empty for good.
  shell.spots.forEach((spot, at) => {
    if (spot === null && !free(at).length) sum -= 1.6;
  });
  return sum;
}

/** The tile and the place somebody with this mind takes; null when nothing fits any more. */
export function think(
  shell: Shell,
  offer: readonly Tile[],
  wishes: readonly Wish[],
  mind: Mind,
  random: Random = Math.random,
): Choice | null {
  const places = placesOn(shell);
  if (!places.length || !offer.length) return null;
  const looks = random() < mind.look;
  const ahead = random() < mind.ahead;
  const regions = regionsOf(shell);
  const granted = wishes.filter((wish) => hasWish(shell, wish)).length;
  let best: Choice | null = null;
  let most = -Infinity;
  offer.forEach((tile, index) => {
    for (const place of places) {
      let value = random() * (looks ? 0.4 : 40);
      if (looks) {
        value += gainOf(shell, regions, tile, coveredBy(shell, place)!);
        if (wishes.length || ahead) {
          const next = lay(shell, tile, place);
          const now = wishes.filter((wish) => hasWish(next, wish)).length;
          value += (now - granted) * WISH_PRIZE + (ahead ? promise(next) : 0);
        }
      }
      if (value > most) [best, most] = [{ tile: index, place }, value];
    }
  });
  return best;
}

/** Plays a land to its end with tiles from this sea, and says what it is worth. */
export function playOut(
  start: Shell,
  sea: readonly Tile[],
  size: number,
  wishes: readonly Wish[],
  mind: Mind,
  random: Random,
): number {
  let shell = start;
  const offer = sea.slice(0, size);
  for (let next = size; ; next++) {
    const choice = think(shell, offer, wishes, mind, random);
    if (!choice) return worthOf(shell, wishes);
    shell = lay(shell, offer[choice.tile]!, choice.place);
    offer.splice(choice.tile, 1, ...sea.slice(next, next + 1));
  }
}
