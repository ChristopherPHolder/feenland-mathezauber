import { type Cable, flow, type Foot, runs } from './volt-circuit';
import { circuitNow, givenIn, looseFeet, planOf, turnOf, type VoltPlay } from './volt-game';
import { bowOf, cutIn, type Dot, houseOf, lampsOf, middleOf, pathOf, type RoomCount, slipped, type Spot, switchesOf, wayOf } from './volt-plans'; // prettier-ignore
import { shining, type VoltTask } from './volt-stages';
import { leads, type ThingId } from './volt-things';

export interface Wire {
  readonly key: string;
  /** One line, or two pieces of a cut one. */
  readonly pieces: readonly string[];
  /** The bare ends of a cable that is cut or hangs loose. */
  readonly ends: readonly Dot[];
  readonly color: string;
  /** The way of the current through it: along the line, against it, or none. */
  readonly runs: -1 | 0 | 1;
}
export type Mood = 'waits' | 'glad' | 'sleeps' | 'grumpy';
/** Light; sleep; a fan that turns with the clock, or against it. */
export type Wish = 'light' | 'sleep' | 'with' | 'against';
/**
 * Everything needed to draw one moment of the house. The house (in 3D or flat) and what lies over it
 * draw the same frame and decide nothing.
 */
export interface VoltFrame {
  /** A number of its own for every fresh house. */
  readonly number: number;
  readonly rooms: RoomCount;
  readonly spots: readonly Spot[];
  readonly wires: readonly Wire[];
  readonly lamps: readonly {
    readonly n: number;
    /** 0 dark, 0.5 weak, 1 bright. */
    readonly glow: number;
    readonly state: 'whole' | 'broken' | 'gone';
    /** guess: somebody thinks that it is going to shine. */
    readonly marked: boolean;
    /** guess: what was thought of it is right, now that the current is on. */
    readonly wrong: boolean;
    /** A fan instead of a lamp, and the way it turns now. */
    readonly fan: boolean;
    readonly turns: -1 | 0 | 1;
  }[];
  readonly switches: readonly {
    readonly n: number;
    readonly closed: boolean;
    /** It has two ways. */
    readonly ways: boolean;
  }[];
  readonly gap: { readonly thing: ThingId | null; readonly passes: boolean } | null;
  readonly residents: readonly {
    readonly n: number;
    readonly mood: Mood;
    readonly wish: Wish | null;
  }[];
  /** The battery gives current; it gets hot. */
  readonly on: boolean;
  readonly hot: boolean;
  /** wire: the feet are to be seen; from here a cable starts; here it cannot go on. */
  readonly feet: boolean;
  readonly picked: Foot | null;
  readonly rings: readonly Foot[];
  readonly marks: readonly {
    readonly n: number;
    readonly at: Dot;
    readonly letter: string;
    readonly struck: boolean;
    readonly right: boolean;
  }[];
  /** hidden: the cables are inside the wall here. */
  readonly covered: Dot | null;
  /** play; the current is on; everything is right; the next house comes; all of them shine. */
  readonly mood: 'play' | 'runs' | 'glad' | 'leaves' | 'party';
  readonly late: boolean;
}
export const COLOURS = ['#ff5d5d', '#4fa8ff', '#ffc93d', '#5fd17a', '#c98bff', '#ff9d4d', '#4fdcd3', '#ff8fc4', '#b7e04f'] as const; // prettier-ignore

export interface FrameMore {
  readonly number: number;
  readonly mood?: VoltFrame['mood'];
  /** The switches while the current is on; null while it is off. */
  readonly run?: readonly number[] | null;
  readonly late?: boolean;
}
/** In these the battery gives current from the start: the lamps show what is wrong. */
const ALWAYS_ON: readonly string[] = ['gap', 'fault', 'where', 'spare', 'hidden'];
/** What somebody in room `n` wishes for. */
function wishOf(task: VoltTask, n: number): Wish | null {
  if (task.kind === 'press') return task.wish.includes(n) ? 'light' : 'sleep';
  if (task.kind !== 'wire') return null;
  if (task.goal === 'night') return n === 1 ? 'light' : null;
  const turn = task.fans?.[n - 1];
  return turn ? (turn > 0 ? 'with' : 'against') : null;
}

export function frameOf(play: VoltPlay, more: FrameMore): VoltFrame {
  const { task, solved, struck } = play;
  const { mood = 'play', run = null, late = false, number } = more;
  const plan = planOf(task);
  const on = run !== null || ALWAYS_ON.includes(task.kind);
  const circuit = circuitNow(play, run ?? undefined);
  const { glow, short, turns } = flow(circuit);
  const fans = task.kind === 'wire' ? task.fans : undefined;
  const right = task.kind === 'guess' ? shining(task) : [];
  const party = mood === 'party';
  const shines = (n: number) => (party ? 1 : on ? glow[n]! : 0);

  /** Laid by somebody by hand: they hang from foot to foot. */
  const loose = task.kind === 'wire' || task.kind === 'spare';
  // What is inside the wall is to be seen once it is found out.
  const whole: readonly Cable[] =
    task.kind === 'wire' ? play.cables : task.kind === 'spare' ? task.cables : task.kind === 'hidden' && !solved ? [] : plan.cables; // prettier-ignore
  const broken = (n: number): 'cut' | 'loose' | null => {
    if (solved) return task.kind === 'guess' && task.cut === n ? 'cut' : null;
    if (task.kind === 'guess') return task.cut === n ? 'cut' : null;
    return task.kind === 'fault' && task.fault.on === 'cable' && task.fault.n === n
      ? task.fault.how
      : null;
  };
  // The current is worked out for the cables that carry; the others are still.
  const flowing = on ? runs(circuit) : [];
  const given = givenIn(play);
  const wires = whole.flatMap((cable, n): readonly Wire[] => {
    if (n === play.away) return [];
    const way = loose ? bowOf(plan, cable.a, cable.b) : wayOf(plan, plan.cables[n]!);
    const how = broken(n);
    const at = circuit.cables.findIndex(({ a, b }) => a === cable.a && b === cable.b);
    const round = loose ? 0 : 3;
    const pieces = how === 'cut' ? cutIn(way) : [how === 'loose' ? slipped(way) : way];
    return [
      {
        key: `${number} ${cable.a} ${cable.b}`,
        pieces: pieces.map((one) => pathOf(one, round)),
        ends:
          how === 'cut' ? [pieces[0]!.at(-1)!, pieces[1]![0]!] : how ? [pieces[0]!.at(-1)!] : [],
        color: COLOURS[(task.kind === 'wire' && n >= given ? n + 2 : n) % COLOURS.length]!,
        runs: at < 0 || how ? 0 : (flowing[at] ?? 0),
      },
    ];
  });

  return {
    number,
    rooms: plan.rooms,
    spots: plan.spots,
    wires,
    lamps: lampsOf(plan).map((n) => ({
      n,
      glow: shines(n),
      state: circuit.out?.includes(n) ? (task.kind === 'fault' ? 'broken' : 'gone') : 'whole',
      marked: play.marked.includes(n),
      wrong: play.marked.includes(n) !== right.includes(n),
      fan: !!fans?.[n - 1],
      turns: on && fans?.[n - 1] ? turnOf(turns[n]!) : 0,
    })),
    switches: switchesOf(plan).map((n) => ({
      n,
      closed: (task.kind === 'wire' && !run ? [] : circuit.closed).includes(n),
      ways: !!plan.ways?.includes(n),
    })),
    gap: plan.gap ? { thing: play.inGap, passes: !!play.inGap && leads(play.inGap) } : null,
    residents: lampsOf(plan).map((n) => {
      const wish = wishOf(task, n);
      // Whoever has a fan is only glad when it turns the right way.
      const turn = fans?.[n - 1];
      const shine = shines(n) > 0 && (party || !turn || turnOf(turns[n]!) === turn);
      const asleep = wish === 'sleep' && !party;
      const shown = mood === 'play' || (mood === 'runs' && !!turn);
      return { n, wish: shown ? wish : null, mood: asleep ? (shine ? 'grumpy' : 'sleeps') : shine ? 'glad' : 'waits' }; // prettier-ignore
    }),
    on: on && !party ? true : party,
    hot: on && short,
    feet: task.kind === 'wire' && mood === 'play',
    picked: play.picked,
    rings: play.helped && mood === 'play' ? looseFeet(play) : [],
    marks:
      task.kind === 'where'
        ? task.marks.map((n, at) => ({
            n,
            at: middleOf(wayOf(plan, plan.cables[n]!)),
            letter: 'ABCD'[at]!,
            struck: struck.includes(n),
            right: solved && n === task.at,
          }))
        : [],
    covered: task.kind === 'hidden' && !solved ? [houseOf(plan.rooms).width / 2, 16] : null,
    mood,
    late,
  };
}

/** How long every position of the switches is to be seen while the current is on. */
export const SHOWS = 1.15;
/** What went wrong stays a little longer: that is what there is to learn. */
export const LOOKS_WRONG = 2.6;
/** A look at the house that shines again. */
export const LOOKS_AT = 1.9;
/** One goes, the next one comes. */
export const LEAVES = 0.6;
/** All the houses shine: until the finish card comes. */
export const PARTY = 3.6;
