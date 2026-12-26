import type { HotelPlay } from './hotel-game';
import { thingsAt } from './hotel-game';
import type { Room, Spot } from './hotel-room';
import { keyOf, type Thing, type ThingKey } from './hotel-things';
import { isMoving } from './hotel-wishes';

export interface Lying {
  readonly key: ThingKey;
  readonly thing: Thing;
  /** Its place on the trolley, which stays free for it. */
  readonly n: number;
  readonly spot: Spot | null;
  /** Which one it is of those in the same place. */
  readonly k: number;
  readonly of: number;
  readonly picked: boolean;
  /** Nobody has asked for it. */
  readonly extra: boolean;
}
/** Where something stood when the letter was opened, now that it has gone from there. */
export interface Print {
  readonly key: ThingKey;
  readonly thing: Thing;
  readonly spot: Spot;
  readonly k: number;
  readonly of: number;
}
/** What the guest does. It is out of the room until the bell rings. */
export type GuestMood = 'out' | 'reads' | 'puzzled' | 'glad' | 'waits';
/**
 * Everything needed to draw one moment. The room (in 3D or flat) draws the frame and decides nothing.
 */
export interface HotelFrame {
  /** A number of its own for every fresh room. */
  readonly number: number;
  readonly room: Room;
  readonly things: readonly Lying[];
  /** Prints in the dust, for letters in which things change places. */
  readonly prints: readonly Print[];
  readonly guest: number;
  readonly guestMood: GuestMood;
  /** The share of the time that is left until midnight; null without a clock. */
  readonly light: number | null;
  /** The child does something; one room goes and the next one comes; all the guests are there. */
  readonly mood: 'play' | 'leaves' | 'party';
}
export interface FrameMore {
  readonly number: number;
  readonly guestMood?: GuestMood;
  readonly mood?: HotelFrame['mood'];
  readonly light?: number | null;
}
function printsOf({ letter, where }: HotelPlay): readonly Print[] {
  if (!isMoving(letter)) return [];
  return letter.things.flatMap((thing) => {
    const key = keyOf(thing);
    const spot = letter.start[key];
    if (!spot || where[key] === spot) return [];
    const there = thingsAt(letter, letter.start, spot);
    return [{ key, thing, spot, k: there.indexOf(key), of: there.length }];
  });
}
export function frameOf(play: HotelPlay, more: FrameMore): HotelFrame {
  const { letter, where, picked, extras } = play;
  return {
    number: more.number,
    room: letter.room,
    things: letter.things.map((thing, n) => {
      const key = keyOf(thing);
      const spot = where[key] ?? null;
      const there = spot ? thingsAt(letter, where, spot) : [];
      return { key, thing, n, spot, k: Math.max(0, there.indexOf(key)), of: Math.max(1, there.length), picked: picked === key, extra: extras.includes(key) }; // prettier-ignore
    }),
    prints: printsOf(play),
    guest: letter.guest,
    guestMood: more.guestMood ?? 'out',
    mood: more.mood ?? 'play',
    light: more.light ?? null,
  };
}

/** The guest floats in, reads line by line, and then says what it thinks. */
export const COMES = 0.8;
export const PER_LINE = 0.55;
export const readSeconds = (lines: number): number => COMES + lines * PER_LINE;
/** How long it is puzzled, and how long it is glad. */
export const PUZZLED = 2.2;
export const GLAD = 3.2;
/** One room goes, the next one comes. */
export const LEAVES = 0.7;
/** Everybody is there: until the finish card comes. */
export const PARTY = 4;
