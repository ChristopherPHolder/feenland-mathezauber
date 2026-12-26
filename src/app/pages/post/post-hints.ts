import { type Letter, swapAt } from './post-letters';
import type { PostMessageKey } from './post-messages';
import {
  type Field,
  type Flight,
  fly,
  houseAt,
  isClosing,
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

type Told = Pick<Letter, 'start' | 'pickups'> & Partial<Pick<Letter, 'rules' | 'stops' | 'pile'>>;

/**
 * After a flight that went somewhere else: what happened, and where to look. The hint knows the
 * usual slips by trying them, but never says which card it is or which one belongs there.
 */
export function flightHint(
  village: Village,
  letter: Told,
  route: readonly Token[],
  to: Field,
  flight: Flight,
): PostMessageKey[] {
  const { landing } = flight;
  if (landing === 'home') return [];
  const { stops = [] } = letter;
  if (stops.length) {
    if (landing === 'forgot') return ['sawForgotStop', 'lookStop'];
    const at = landing === 'door' ? houseAt(village, flight.end) : null;
    const served = new Set(flight.steps.flatMap(({ picked }) => picked));
    // At one of the houses, and it did get its letter.
    if (at && served.has(stops.indexOf(at.who))) return ['sawFirstOnly', 'lookStop'];
  }
  return [SAW[landing], lookAt(village, letter, route, to, flight)];
}

function lookAt(
  village: Village,
  { start, pickups, rules = {}, pile = [] }: Told,
  route: readonly Token[],
  to: Field,
  { landing, steps }: Flight,
): PostMessageKey {
  if (landing === 'forgot') return 'lookLetter';
  if (landing === 'still') return 'lookAhead';
  const arrives = (one: readonly Token[]) =>
    fly(village, start, one, to, pickups, rules).landing === 'home';
  if (pile.some((one) => one !== 'close' && isClosing(one))) return 'lookTimes';
  // One card twice, or one left out: the fields were counted wrong.
  if (rules.north !== undefined) {
    const miscounted = route.some(
      (one, at) =>
        arrives(route.filter((_, index) => index !== at)) ||
        arrives([...route.slice(0, at), one, ...route.slice(at)]),
    );
    return miscounted ? 'lookCount' : landing === 'cat' ? 'lookCat' : 'lookCompass';
  }
  const turns = route.flatMap((one, at) => (one === 'left' || one === 'right' ? [at] : []));
  const halfPile = pile.includes('ahead') && !(pile.includes('left') && pile.includes('right'));
  const facedChild = start.heading === 2 || steps.some(({ pose }) => pose.heading === 2);
  if (
    arrives(route.map(swapped)) ||
    turns.some((at) => arrives(swapAt(route, at, swapped(route[at]!))))
  )
    return halfPile ? 'lookAround' : facedChild ? 'lookTowards' : 'lookTurn';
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
  if (steps.some(({ kind }) => kind === 'slid')) return 'lookRainbow';
  if (landing === 'cat') return 'lookCat';
  if (route.includes('open')) return 'lookLoop';
  if (route.includes('pack')) return 'lookPack';
  if (halfPile) return 'lookAround';
  if (!turns.length) return 'lookCount';
  return facedChild ? 'lookTowards' : 'lookFinger';
}

/** After a wrong house: where to look, never which house it is. */
export function choiceHint(letter: Pick<Letter, 'mode' | 'turn'>, slips: number): PostMessageKey {
  if (letter.mode === 'where') return slips > 1 ? 'lookFinger' : 'lookFollow';
  if (letter.turn) return slips > 1 ? 'lookPond' : 'lookTurned';
  return slips > 1 ? 'lookOffice' : 'lookPond';
}
