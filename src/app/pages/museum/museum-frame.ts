import { choices, current, type MuseumPlay } from './museum-game';
import { KID_YEARS, type KidYear, type PersonId, type ThingId } from './museum-things';

/** What stands in a place of the hall. */
export type Who =
  | { readonly thing: ThingId }
  | { readonly person: PersonId }
  | { readonly kid: KidYear };
export interface Slot {
  /** The same thing keeps its key when it moves to another place. */
  readonly key: string;
  readonly who: Who;
  /** Its sign says when it was. */
  readonly dated: boolean;
  /** whose, first: what lies in front of this person. */
  readonly gifts: readonly ThingId[];
  readonly struck: boolean;
  readonly picked: boolean;
  /** It has just turned out to be right. */
  readonly glad: boolean;
}
/**
 * Everything needed to draw one moment of the hall. The hall (in 3D or flat) and what lies over it
 * draw the same frame and decide nothing.
 */
export interface MuseumFrame {
  /** A number of its own for every fresh hall. */
  readonly number: number;
  readonly kind: MuseumPlay['task']['kind'];
  readonly slots: readonly Slot[];
  /** gap: which ones are roped off. */
  readonly gaps: readonly { readonly n: number; readonly struck: boolean }[];
  /** sort: whether every two neighbours are in the right order. */
  readonly links: readonly boolean[] | null;
  /** The thing on the trolley, or the person of the hall. */
  readonly guest: {
    readonly key: string;
    readonly who: Who;
    readonly wrapped: boolean;
    readonly dated: boolean;
  } | null;
  /** The child thinks; it is right; one hall goes and the next one comes; the visitors are there. */
  readonly mood: 'play' | 'glad' | 'leaves' | 'party';
  readonly late: boolean;
}
export interface FrameMore {
  readonly number: number;
  readonly mood?: MuseumFrame['mood'];
  readonly late?: boolean;
}
export function frameOf(play: MuseumPlay, more: FrameMore): MuseumFrame {
  const { task, row, struck, solved, put, given, found, picked, links } = play;
  const { number, mood = 'play', late = false } = more;
  const slot = (key: string, who: Who, n: number, dated: boolean, glad = false): Slot => ({
    key: `${number} ${key}`,
    who,
    dated,
    gifts: given[n] ?? [],
    struck: task.kind !== 'gap' && struck.includes(n),
    picked: picked === n,
    glad,
  });
  const slots = (): readonly Slot[] => {
    switch (task.kind) {
      case 'gap':
        return row.map((thing, n) => slot(thing, { thing }, n, true, solved && put === n));
      case 'sort':
        return row.map((thing, n) => slot(thing, { thing }, n, solved, solved));
      case 'odd':
        return task.things.map((thing, n) =>
          slot(thing, { thing }, n, found.includes(thing), found.includes(thing)),
        );
      case 'whose':
        return task.people.map((person, n) => slot(person, { person }, n, true, solved && put === n)); // prettier-ignore
      case 'first':
        return KID_YEARS.map((kid, n) => slot(`${kid}`, { kid }, n, true, solved && put === n));
    }
  };
  const thing = current(play);
  const years = task.kind === 'gap' && task.years;
  return {
    number,
    kind: task.kind,
    slots: slots(),
    gaps:
      task.kind === 'gap' && !solved
        ? Array.from({ length: choices(play) }, (_, n) => ({ n, struck: struck.includes(n) }))
        : [],
    links,
    guest:
      task.kind === 'odd'
        ? { key: `${number} host`, who: { person: task.person }, wrapped: false, dated: true }
        : thing && !solved
          ? { key: `${number} ${thing}`, who: { thing }, wrapped: years, dated: years || task.kind === 'first' } // prettier-ignore
          : null,
    mood,
    late,
  };
}

/** A look at the thing in its place, and the time to read what it has to tell. A tap goes on. */
export const lookSeconds = (text: string): number =>
  Math.min(9, 2.2 + text.split(' ').length * 0.36);
/** One hall goes, the next one comes. */
export const LEAVES = 0.7;
/** The visitors are there: until the finish card comes. */
export const PARTY = 4;
