import { type Letter, swapAt } from './post-letters';
import type { PostMessageKey } from './post-messages';
import {
  type Field,
  type Flight,
  fly,
  type Landing,
  type Token,
  type Village,
} from './post-village';

/** What the child just saw happen, in a short line. */
const SAW: Readonly<Record<Exclude<Landing, 'home'>, PostMessageKey>> = {
  forgot: 'sawForgot',
  door: 'sawDoor',
  pond: 'sawPond',
  meadow: 'sawMeadow',
  office: 'sawOffice',
  cat: 'sawCat',
  edge: 'sawEdge',
  still: 'sawStill',
};
const swapped = (one: Token): Token => (one === 'left' ? 'right' : one === 'right' ? 'left' : one);

/**
 * After a flight that went somewhere else: what happened, and where to look. The hint knows the
 * usual slips by trying them, but never says which card it is or which one belongs there.
 */
export function flightHint(
  village: Village,
  letter: Pick<Letter, 'start' | 'pickups'>,
  route: readonly Token[],
  to: Field,
  flight: Flight,
): PostMessageKey[] {
  const { landing } = flight;
  if (landing === 'home') return [];
  return [SAW[landing], lookAt(village, letter, route, to, flight)];
}

function lookAt(
  village: Village,
  { start, pickups }: Pick<Letter, 'start' | 'pickups'>,
  route: readonly Token[],
  to: Field,
  { landing, steps }: Flight,
): PostMessageKey {
  if (landing === 'forgot') return 'lookLetter';
  if (landing === 'still') return 'lookAhead';
  const arrives = (one: readonly Token[]) =>
    fly(village, start, one, to, pickups).landing === 'home';
  const turns = route.flatMap((one, at) => (one === 'left' || one === 'right' ? [at] : []));
  const facedChild = start.heading === 2 || steps.some(({ pose }) => pose.heading === 2);
  if (
    arrives(route.map(swapped)) ||
    turns.some((at) => arrives(swapAt(route, at, swapped(route[at]!))))
  )
    return facedChild ? 'lookTowards' : 'lookTurn';
  // One field too many, or one too few anywhere along the way, the last one after a turn too.
  const places = [...route.keys(), route.length];
  if (
    places.some(
      (at) =>
        (route[at] === 'ahead' && arrives(route.filter((_, index) => index !== at))) ||
        arrives([...route.slice(0, at), 'ahead', ...route.slice(at)]),
    )
  )
    return 'lookCount';
  if (steps.some(({ kind }) => kind === 'blown')) return 'lookWind';
  if (landing === 'cat') return 'lookCat';
  if (route.includes('open')) return 'lookLoop';
  if (!turns.length) return 'lookCount';
  return facedChild ? 'lookTowards' : 'lookFinger';
}

/** After a wrong house: where to look, never which house it is. */
export function choiceHint(letter: Pick<Letter, 'mode' | 'turn'>, slips: number): PostMessageKey {
  if (letter.mode === 'where') return slips > 1 ? 'lookFinger' : 'lookFollow';
  if (letter.turn) return slips > 1 ? 'lookPond' : 'lookTurned';
  return slips > 1 ? 'lookOffice' : 'lookPond';
}
