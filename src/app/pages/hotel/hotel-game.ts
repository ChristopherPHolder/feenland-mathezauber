import type { Spot } from './hotel-room';
import { MOST } from './hotel-room';
import type { ThingKey } from './hotel-things';
import { extrasOf, isChat, isDone, type Letter, wantsOf, type Where } from './hotel-wishes';

/** The rules of The Ghost Hotel, without a page: one letter, and the room it is about. */
export interface HotelPlay {
  readonly letter: Letter;
  readonly where: Where;
  /** What has been picked up. */
  readonly picked: ThingKey | null;
  /** After the bell: whether every line is fulfilled. Null as long as nobody has looked. */
  readonly marks: readonly (boolean | null)[];
  /** After the bell: what is in the room without having been asked for. */
  readonly extras: readonly ThingKey[];
  readonly misses: number;
  /** The words that matter are underlined. */
  readonly helped: boolean;
  readonly solved: boolean;
}
export const startPlay = (letter: Letter): HotelPlay => ({
  letter,
  where: letter.start,
  picked: null,
  marks: letter.lines.map(() => null),
  extras: [],
  misses: 0,
  helped: false,
  solved: false,
});

/** What lies in this place, in the order of the letter's things. */
export const thingsAt = (letter: Letter, where: Where, spot: Spot): readonly ThingKey[] =>
  Object.keys(letter.start).filter((key) => where[key] === spot);

export const pick = (play: HotelPlay, key: ThingKey): HotelPlay =>
  play.solved || !(key in play.where)
    ? play
    : { ...play, picked: play.picked === key ? null : key };

/** Puts a thing into the room, or back on the trolley (null). The same play: it cannot go there. */
export function put(play: HotelPlay, key: ThingKey, spot: Spot | null): HotelPlay {
  const { letter, where, marks } = play;
  if (play.solved || !(key in where)) return play;
  if (where[key] === spot) return { ...play, picked: null };
  if (spot && thingsAt(letter, where, spot).length >= MOST) return play;
  return {
    ...play,
    picked: null,
    where: { ...where, [key]: spot },
    extras: play.extras.filter((one) => one !== key),
    // Nobody knows yet whether the line is right now: the guest looks again when the bell rings.
    marks: letter.lines.map((say, n) =>
      say.t === 'empty' || wantsOf(letter, say).some((want) => want.key === key)
        ? null
        : (marks[n] ?? null),
    ),
  };
}

export interface Outcome {
  readonly play: HotelPlay;
  readonly result: 'right' | 'wrong' | 'none';
}
/** The guest comes and goes through the letter. */
export function ring(play: HotelPlay): Outcome {
  const { letter, where } = play;
  if (play.solved) return { play, result: 'none' };
  const marks = letter.lines.map((say) => isDone(letter, where, say));
  const extras = extrasOf(letter, where);
  const looked = { ...play, marks, extras, picked: null };
  return marks.every(Boolean) && !extras.length
    ? { play: { ...looked, solved: true }, result: 'right' }
    : { play: { ...looked, misses: play.misses + 1 }, result: 'wrong' };
}
/** Something has been done since the last look; an untouched room need not be looked at again. */
export const hasMoved = ({ where, letter }: HotelPlay): boolean =>
  Object.keys(where).some((key) => where[key] !== letter.start[key]);

/** Something to go on with: the words that matter. Never the place, never the thing. */
export const helpFor = (play: HotelPlay): HotelPlay => ({ ...play, helped: true });

// ---- Points, stars and the clock -------------------------------------------------------------------------

export const LETTER_POINTS = 20;
export const CLEAN_POINTS = 10;
export const NIGHT_POINTS = 15;
/** Right at the first ring and without help. */
export const isClean = ({ misses, helped }: HotelPlay): boolean => !misses && !helped;
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export type HotelPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is until midnight. */
export const HOTEL_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const satisfies readonly { id: HotelPace; label: string; share: number }[];
export const parseHotelPace = (value: unknown): HotelPace =>
  HOTEL_PACES.find(({ id }) => id === value)?.id ?? 'off';

/**
 * The seconds a letter needs at the normal pace. A child in the second year reads about a word a
 * second, reads a wish twice, and needs a few seconds to carry each thing.
 */
const usual = ({ lines }: Letter): number =>
  12 + lines.reduce((sum, say) => sum + (isChat(say) ? 6 : say.t === 'if' || say.t === 'pair' ? 26 : 18), 0); // prettier-ignore
export const letterSeconds = (pace: HotelPace, letter: Letter): number =>
  Math.round((HOTEL_PACES.find(({ id }) => id === pace)!.share * usual(letter)) / 5) * 5;
