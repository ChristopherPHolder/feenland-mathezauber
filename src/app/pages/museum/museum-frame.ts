import { choices, current, type MuseumPlay } from './museum-game';
import { type JobId, JOBS, KID_YEARS, type KidYear, type LayerId, type PersonId, type Rope, type ThingId } from './museum-things'; // prettier-ignore

/** What stands in a place of the hall. */
export type Who =
  | { readonly thing: ThingId }
  | { readonly person: PersonId }
  | { readonly kid: KidYear }
  /** Three things in a chest. */
  | { readonly chest: readonly ThingId[] }
  /** A board with something missing between these two. */
  | { readonly pair: readonly [ThingId, ThingId] }
  /** Nothing yet: a layer of the ground, a piece of the rope. */
  | { readonly free: true };
export interface Slot {
  /** The same thing keeps its key when it moves to another place. */
  readonly key: string;
  readonly who: Who;
  /** Its sign says when it was. */
  readonly dated: boolean;
  /** What lies in front of this person, or in this layer. */
  readonly gifts: readonly ThingId[];
  readonly struck: boolean;
  readonly picked: boolean;
  /** It has just turned out to be right. */
  readonly glad: boolean;
  /** job: what this one is for. */
  readonly job?: JobId;
  /** dig: the time that is written on this layer; null: nobody knows it yet. */
  readonly layer?: LayerId | null;
  /** parade: it was the first one, the second one … */
  readonly rank?: number;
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
  /** rope: what is written on its knots. */
  readonly rope: Rope;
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
  const slot = (
    key: string,
    who: Who,
    n: number,
    dated: boolean,
    glad = false,
    more: Partial<Slot> = {},
  ): Slot => ({
    key: `${number} ${key}`,
    who,
    dated,
    gifts: given[n] ?? [],
    struck: task.kind !== 'gap' && struck.includes(n),
    picked: picked === n,
    glad,
    ...more,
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
      case 'chest':
        return KID_YEARS.map((kid, n) => slot(`${kid}`, { kid }, n, true, solved && put === n));
      case 'job':
        return task.jobs.map((job, n) =>
          slot(job, { thing: JOBS[job].now }, n, false, solved && put === n, { job }),
        );
      case 'dig':
        return task.layers.map((layer, n) => {
          const lead = task.leads[n];
          const known = !task.blank.includes(n) || !!given[n]!.length;
          return slot(layer, lead ? { thing: lead } : { free: true }, n, false, solved && put === n, { layer: known ? layer : null }); // prettier-ignore
        });
      case 'rope':
        return task.rope
          .slice(1)
          .map((_, n) => slot(`piece ${n}`, { free: true }, n, false, solved && put === n));
      case 'parade': {
        const over = solved && found.length === task.things.length - 1;
        return task.things.map((thing, n) => {
          const at = found.indexOf(thing);
          const rank = at >= 0 ? at + 1 : over ? task.things.length : 0;
          return slot(thing, { thing }, n, rank > 0, solved && put === n, { rank });
        });
      }
      case 'between':
        return task.things.map((thing, n) =>
          slot(thing, { thing }, n, solved, solved && put === n),
        );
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
    rope: task.kind === 'rope' ? task.rope : [],
    guest:
      task.kind === 'odd'
        ? { key: `${number} host`, who: { person: task.person }, wrapped: false, dated: true }
        : task.kind === 'between'
          ? { key: `${number} board`, who: { pair: [task.after, task.before] }, wrapped: false, dated: solved } // prettier-ignore
          : thing && !solved
            ? {
                key: `${number} ${thing}`,
                who: task.kind === 'chest' ? { chest: task.chests[play.at]! } : { thing },
                wrapped: years,
                dated: years || ['first', 'chest', 'rope'].includes(task.kind),
              }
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
