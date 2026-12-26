import type { Locale } from '../../core/messages';
import { DRUM_TEMPOS, type DrumTempo } from './drum-levels';
import {
  type DrumStage,
  type DrumTwist,
  int,
  pick,
  type Random,
  SOLO_LENGTH,
  VERSES,
  type VerseSpec,
} from './drum-stages';

/** The help card a level shows after a second miss: its rule, told with other numbers. */
export type DrumRule =
  | 'tens'
  | 'tensBack'
  | 'fives'
  | 'fivesBack'
  | 'twos'
  | 'twosBack'
  | 'odd'
  | 'ones'
  | 'onesBack'
  | 'threes'
  | 'fours'
  | 'newTen'
  | 'backTen'
  | 'hundred'
  | 'pastHundred'
  | 'nines'
  | 'ninesBack'
  | 'twenties'
  | 'fifties'
  | 'hundreds'
  | 'turn'
  | 'middle'
  | 'cycle'
  | 'cycleDown'
  | 'cycleBack'
  | 'grow'
  | 'shrink'
  | 'lanes';

/** One mushroom of a round. */
export interface Mushroom {
  readonly value: number;
  /** Pom hops it by himself: a demo hop or a called number. */
  readonly given: boolean;
  /** The first mushroom of a run: a verse, a call or the solo starts here. */
  readonly fresh: boolean;
  /** Signed step from the mushroom before it; 0 when fresh. */
  readonly step: number;
  /** 0, 1, 2 for the verses, 3 for the drum solo. */
  readonly verse: number;
  /** A pattern break: the call asks for the number before. */
  readonly before?: boolean;
  /** Part of the call-and-response verse, which is never skipped. */
  readonly call?: boolean;
  readonly twist?: DrumTwist;
  /** How many mushrooms back the step counts from, when it is not the one before: two songs. */
  readonly from?: 2;
  /** The numbers turn round on this mushroom: it has the arrow sign. */
  readonly turn?: boolean;
  /** Which of two things that take turns this is: the first song or jump, or the second. */
  readonly tone?: 0 | 1;
  /** The wrong answer the twist asks for: the old jump, or the other song's next number. */
  readonly trap?: number;
  /** Seeds the order of the answer buttons, so they keep still while the child thinks. */
  readonly seed: number;
}

/** A run of numbers from `start` by `step`, `count` long, or null if it leaves the range. */
function run(start: number, step: number, count: number, min: number, max: number) {
  const values = Array.from({ length: count }, (_, index) => start + index * step);
  return values.every((value) => value >= min && value <= max) ? values : null;
}

/** Hops Pom shows by himself: enough to see the pattern. */
const leadOf = ({ demo, twist }: VerseSpec) =>
  !demo ? 1 : twist === 'lanes' || twist === 'grow' || twist === 'shrink' ? 4 : 3;

/** The signed step of hop `index` (from 0) of a path. */
function jump({ twist, every = 1, other = 0 }: VerseSpec, step: number, index: number) {
  switch (twist) {
    case 'turn':
      return Math.floor(index / every) % 2 ? -step : step;
    case 'cycle':
      return index % 2 ? other : step;
    case 'grow':
    case 'shrink':
      return step + index;
    default:
      return step;
  }
}

type Path = readonly Omit<Mushroom, 'given' | 'fresh' | 'verse' | 'seed'>[];

/** `count` mushrooms of a path that starts on `start`. */
function pathOf(spec: VerseSpec, step: number, start: number, count: number): Path {
  const { twist } = spec;
  const list: Path[number][] = [
    {
      value: start,
      step: 0,
      ...(twist && { twist }),
      ...(twist === 'cycle' && { tone: 1 as const }),
    },
  ];
  for (let index = 1; index < count; index++) {
    const now = jump(spec, step, index - 1);
    const previous = list[index - 1];
    const last = index > 1 ? previous.step : now;
    list.push({
      value: previous.value + now,
      step: now,
      ...(twist && { twist }),
      ...(twist === 'cycle' && { tone: ((index + 1) % 2) as 0 | 1 }),
      // What a child says who has not seen the turn, or who jumps as before.
      ...(last !== now && { trap: previous.value + last }),
    });
    if (twist === 'turn' && now !== last) list[index - 1] = { ...previous, turn: true };
  }
  return list;
}

/** Two songs that take turns: every mushroom counts on from the one two back. */
function lanesOf(spec: VerseSpec, step: number, start: number, count: number, random: Random) {
  const songs = [
    { start, step },
    { start: spec.otherStart!(random), step: spec.other! },
  ];
  const value = (index: number) =>
    songs[index % 2].start + Math.floor(index / 2) * songs[index % 2].step;
  return Array.from({ length: count }, (_, index): Path[number] => ({
    value: value(index),
    step: index < 2 ? 0 : songs[index % 2].step,
    twist: 'lanes',
    tone: (index % 2) as 0 | 1,
    ...(index >= 2 && { from: 2, trap: value(index + 1) }),
  }));
}

/** The mushrooms of a path verse: the start, the hops Pom shows, then the questions. */
function pathVerse(spec: VerseSpec, stage: DrumStage, random: Random) {
  const lead = leadOf(spec);
  // With gaps, every few questions a mushroom already shows its number, the last one too.
  const every = spec.twist === 'gaps' ? (spec.every ?? 1) : 0;
  const shows = (index: number) => every > 0 && (index - lead) % (every + 1) === every;
  for (let tries = 0; tries < 60; tries++) {
    const step = pick(random, spec.steps);
    const start = spec.start(random, step);
    // Stop early rather than leave the range: 0 to 100 in tens has room for eight after the demo.
    for (let answers = spec.answers; answers >= 4; answers -= every || 1) {
      const count = lead + answers + (every ? answers / every : 0);
      const run =
        spec.twist === 'lanes'
          ? lanesOf(spec, step, start, count, random)
          : pathOf(spec, step, start, count);
      if (run.every(({ value }) => value >= stage.min && value <= stage.max))
        return run.map((mushroom, index) => ({ ...mushroom, given: index < lead || shows(index) }));
    }
  }
  throw new Error(`No room for a verse on drums level ${stage.stage}`);
}

/** Builds the mushrooms of one verse. */
export function buildVerse(stage: DrumStage, verse: number, random: Random): readonly Mushroom[] {
  const spec = stage.verses[verse];
  const seed = () => Math.floor(random() * 1e9);
  if (spec.kind === 'path')
    return pathVerse(spec, stage, random).map((mushroom, index) => ({
      ...mushroom,
      fresh: index === 0,
      verse,
      seed: seed(),
    }));
  const middle = spec.twist === 'middle';
  const mushrooms: Mushroom[] = [];
  let last: number | null = null;
  for (let index = 0; index < spec.answers; index++) {
    const before = !middle && index % 4 === 3;
    let values: number[] | null = null;
    let step = 0;
    for (let tries = 0; tries < 60 && !values; tries++) {
      step = pick(random, spec.steps);
      const start = spec.start(random, step);
      const candidate = run(start, step, 3, stage.min, stage.max);
      // A fresh start each call, never the same as the call before: it breaks the chant.
      if (candidate && candidate[0] !== last) values = candidate;
    }
    if (!values) throw new Error(`No room for a call on drums level ${stage.stage}`);
    last = values[0];
    // "Before" calls are played in reverse: 55, 50, then the number before 50.
    const ordered = before ? [...values].reverse() : values;
    const signed = before ? -step : step;
    ordered.forEach((value, at) =>
      mushrooms.push({
        value,
        given: middle ? at !== 1 : at < 2,
        fresh: at === 0,
        step: at === 0 ? 0 : signed,
        verse,
        call: true,
        ...(middle && { twist: 'middle' as const }),
        ...(before && at === 2 ? { before: true } : {}),
        seed: seed(),
      }),
    );
  }
  return mushrooms;
}

/** The drum solo: four quick mushrooms worth double, from a fresh start. */
export function buildSolo(stage: DrumStage, random: Random): readonly Mushroom[] {
  for (let tries = 0; tries < 80; tries++) {
    const step = pick(random, stage.solo);
    const unit = stage.unit ?? 1;
    const start = unit * int(random, stage.min / unit, stage.max / unit);
    const values = run(start, step, SOLO_LENGTH + 1, stage.min, stage.max);
    if (!values) continue;
    return values.map((value, index) => ({
      value,
      given: index === 0,
      fresh: index === 0,
      step: index === 0 ? 0 : step,
      verse: VERSES,
      seed: Math.floor(random() * 1e9),
    }));
  }
  throw new Error(`No room for the drum solo on drums level ${stage.stage}`);
}

/**
 * A drum solo that runs through a step the child missed, so it comes back a few beats later:
 * missed 28 → 30 in twos, the solo goes 24, 26, 28, 30, 32. The missed drum lands third if it
 * fits the level's range, else wherever it fits; null when it fits nowhere, or when it is a jump
 * no song counts in, like the +7 of jumps that grow.
 */
export function encoreSolo(
  stage: DrumStage,
  previous: number,
  answer: number,
  seed: number,
): readonly Mushroom[] | null {
  const step = answer - previous;
  if (!SONG_STEPS.includes(Math.abs(step))) return null;
  for (const at of [3, 2, 4, 1]) {
    const start = previous - (at - 1) * step;
    const values = run(start, step, SOLO_LENGTH + 1, stage.min, stage.max);
    if (!values) continue;
    const random = seeded(seed);
    return values.map((value, index) => ({
      value,
      given: index === 0,
      fresh: index === 0,
      step: index === 0 ? 0 : step,
      verse: VERSES,
      seed: Math.floor(random() * 1e9),
    }));
  }
  return null;
}

/** The steps a song counts in: each has its name in the messages. */
const SONG_STEPS: readonly number[] = [1, 2, 3, 4, 5, 9, 10, 20, 50, 100];

/** The whole round: three verses and the drum solo, in the order Pom meets them. */
export function buildRound(stage: DrumStage, random: Random = Math.random): readonly Mushroom[] {
  return [
    ...buildVerse(stage, 0, random),
    ...buildVerse(stage, 1, random),
    ...buildVerse(stage, 2, random),
    ...buildSolo(stage, random),
  ];
}

/** Questions in a round's verses (the solo is a bonus and not counted for stars). */
export function verseQuestions(mushrooms: readonly Mushroom[]) {
  return mushrooms.filter((mushroom) => !mushroom.given && mushroom.verse < VERSES).length;
}

const tensOf = (value: number) => Math.floor(value / 10);

/** True when the step moves into a new ten: 28 → 30, 31 → 29, 95 → 100. */
export function crossesTen(from: number, to: number) {
  return tensOf(from) !== tensOf(to);
}

/** A small seeded random, so a mushroom's buttons come out the same every time. */
export function seeded(seed: number): Random {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The wrong answers a child really gives, most telling first:
 * - in German the ones come first ("siebenundzwanzig"), so 27 and 72 swap;
 * - in French 70–79 and 90–99 start with the ten before ("soixante-dix-sept"), so 77 becomes 67;
 * - at a ten, the old ten repeats ("twenty-ten", 30 → 39 counting back);
 * - just past 100, the ones land in the wrong place (105 → 150, 110 → 200);
 * - the next number instead of the next step (37 → 38 in tens);
 * - a ten skipped or repeated (37 → 57 or 37 → 37);
 * - the wrong way (27 → 17 counting on).
 */
export function traps(current: number, answer: number, locale: Locale): number[] {
  const step = answer - current;
  // Hundreds are counted like tens, so the mistakes are the same ones, ten times as big.
  if ((Math.abs(step) >= 20 || answer > 200) && current % 10 === 0 && answer % 10 === 0)
    return traps(current / 10, answer / 10, 'en').map((value) => value * 10);
  const sign = Math.sign(step) || 1;
  const list: number[] = [];
  const last = answer % 100;
  if (locale === 'de' && last >= 12 && last % 10 !== 0) {
    const swapped = answer - last + (last % 10) * 10 + tensOf(last);
    if (swapped !== answer) list.push(swapped);
  }
  if (locale === 'fr' && ((last >= 71 && last <= 79) || last >= 91)) list.push(answer - 10);
  // Nine on is said as ten on.
  if (Math.abs(step) === 9) list.push(current + 10 * sign);
  if (Math.abs(step) < 10 && crossesTen(current, answer)) {
    // Stays in the old ten: 28 → 20 instead of 30; 31 → 39 instead of 29.
    list.push(answer - 10 * sign);
  }
  if (answer > 100 && answer <= 110) list.push(100 + (answer - 100) * 10);
  if (Math.abs(step) > 1) list.push(current + sign);
  if (Math.abs(step) === 1) list.push(answer + 10 * sign, answer - 10 * sign);
  list.push(answer + 10 * sign);
  if (Math.abs(step) === 10) list.push(current);
  list.push(current - step);
  list.push(answer + step);
  list.push(answer - 1, answer + 1, answer + 2 * sign);
  return list;
}

/** The answer buttons for a mushroom: the answer and the likeliest traps, shuffled. */
export function choicesFor(
  mushroom: Mushroom,
  previous: number,
  count: number,
  locale: Locale,
): number[] {
  const answer = mushroom.value;
  const picked: number[] = [answer];
  const { twist, trap, step } = mushroom;
  // The number after a gap can be read off the path, so it is no answer to think about.
  const shown = twist === 'gaps' || twist === 'middle' ? [previous, answer + step] : [];
  const most = Math.max(130, answer * 2);
  for (const value of [...(trap === undefined ? [] : [trap]), ...traps(previous, answer, locale)]) {
    if (picked.length === count) break;
    if (value >= 0 && value <= most && !picked.includes(value) && !shown.includes(value))
      picked.push(value);
  }
  const random = seeded(mushroom.seed);
  for (let index = picked.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [picked[index], picked[other]] = [picked[other], picked[index]];
  }
  return picked;
}

/**
 * Which rule card helps on this mushroom: the twist it is in, then a ten crossing, then the
 * level's step.
 */
export function ruleFor(
  previous: number,
  answer: number,
  { twist, trap }: Pick<Mushroom, 'twist' | 'trap'> = {},
): DrumRule {
  const step = answer - previous;
  if (twist === 'grow' || twist === 'shrink' || twist === 'lanes' || twist === 'middle')
    return twist;
  if (twist === 'cycle') {
    // The big jump of the pair says which pair it is.
    const pair = [step, trap === undefined ? step : trap - previous];
    return pair.includes(-10) ? 'cycleBack' : pair.includes(-1) ? 'cycleDown' : 'cycle';
  }
  if (twist === 'turn' && trap !== undefined) return 'turn';
  if (Math.abs(step) === 9) return step > 0 ? 'nines' : 'ninesBack';
  if (step > 0 && step <= 10 && previous >= 100 && answer <= 150) return 'pastHundred';
  if (Math.abs(step) < 10 && crossesTen(previous, answer)) {
    // The card shows 100, so it only helps once the answer lies past it.
    if (step > 0 && answer > 100 && previous < 100) return 'hundred';
    return step > 0 ? 'newTen' : 'backTen';
  }
  switch (step) {
    case 10:
      return 'tens';
    case -10:
      return 'tensBack';
    case 5:
      return 'fives';
    case -5:
      return 'fivesBack';
    case 2:
      return previous % 2 ? 'odd' : 'twos';
    case -2:
      return 'twosBack';
    case 1:
      return 'ones';
    case -1:
      return 'onesBack';
    case 3:
    case -3:
      return 'threes';
    case 4:
    case -4:
      return 'fours';
    case 20:
    case -20:
      return 'twenties';
    case 50:
    case -50:
      return 'fifties';
    case 100:
    case -100:
      return 'hundreds';
    default:
      return step > 0 ? 'tens' : 'onesBack';
  }
}

/** Example runs for each rule card. A card never uses a run that holds the answer. */
const RULE_RUNS: Readonly<Record<DrumRule, readonly (readonly number[])[]>> = {
  tens: [
    [4, 14, 24],
    [6, 16, 26],
    [31, 41, 51],
  ],
  tensBack: [
    [86, 76, 66],
    [53, 43, 33],
    [98, 88, 78],
  ],
  fives: [
    [20, 25, 30],
    [65, 70, 75],
    [3, 8, 13],
  ],
  fivesBack: [
    [50, 45, 40],
    [85, 80, 75],
    [35, 30, 25],
  ],
  twos: [
    [10, 12, 14],
    [42, 44, 46],
    [66, 68, 70],
  ],
  twosBack: [
    [20, 18, 16],
    [54, 52, 50],
    [88, 86, 84],
  ],
  odd: [
    [11, 13, 15],
    [47, 49, 51],
    [83, 85, 87],
  ],
  ones: [
    [41, 42, 43],
    [76, 77, 78],
    [15, 16, 17],
  ],
  onesBack: [
    [43, 42, 41],
    [77, 76, 75],
    [18, 17, 16],
  ],
  threes: [
    [3, 6, 9],
    [15, 18, 21],
    [24, 27, 30],
  ],
  fours: [
    [4, 8, 12],
    [16, 20, 24],
    [28, 32, 36],
  ],
  newTen: [
    [29, 30],
    [59, 60],
    [79, 80],
  ],
  backTen: [
    [40, 39],
    [70, 69],
    [20, 19],
  ],
  hundred: [
    [98, 99, 100],
    [90, 100, 110],
    [95, 100, 105],
  ],
  pastHundred: [
    [110, 120, 130],
    [103, 104, 105],
    [125, 130, 135],
  ],
  nines: [
    [5, 14, 23],
    [32, 41, 50],
    [60, 69, 78],
  ],
  ninesBack: [
    [87, 78, 69],
    [55, 46, 37],
    [32, 23, 14],
  ],
  twenties: [
    [20, 40, 60],
    [120, 140, 160],
    [500, 520, 540],
  ],
  fifties: [
    [50, 100, 150],
    [300, 350, 400],
    [600, 650, 700],
  ],
  hundreds: [
    [300, 400, 500],
    [120, 220, 320],
    [650, 750, 850],
  ],
  turn: [
    [30, 40, 30],
    [65, 70, 65],
    [12, 14, 12],
  ],
  middle: [
    [40, 45, 50],
    [16, 18, 20],
    [70, 80, 90],
  ],
  cycle: [
    [3, 13, 14, 24],
    [40, 50, 51, 61],
    [62, 72, 73, 83],
  ],
  cycleDown: [
    [3, 13, 12, 22],
    [40, 50, 49, 59],
    [62, 72, 71, 81],
  ],
  cycleBack: [
    [60, 50, 51, 41],
    [97, 87, 88, 78],
    [38, 28, 29, 19],
  ],
  grow: [
    [2, 3, 5, 8],
    [30, 31, 33, 36],
    [60, 61, 63, 66],
  ],
  shrink: [
    [40, 37, 35, 34],
    [90, 85, 81, 78],
    [20, 17, 15, 14],
  ],
  // The card of the two songs shows no run: it says where to look.
  lanes: [[]],
};

/** The example run a rule card shows: never one with the answer or the number Pom is on. */
export function ruleRun(rule: DrumRule, previous: number, answer: number): readonly number[] {
  const runs = RULE_RUNS[rule];
  return (
    runs.find((values) => !values.includes(answer) && !values.includes(previous)) ??
    runs.find((values) => !values.includes(answer)) ??
    runs[0]
  );
}

/** After a third miss, one more wrong button greys out per miss; two choices always stay. */
export function greyedOut(
  choices: readonly number[],
  answer: number,
  misses: number,
  seed: number,
) {
  const wrong = choices.filter((value) => value !== answer);
  const greyable = Math.max(0, Math.min(misses - 2, choices.length - 2));
  const random = seeded(seed ^ 0x5bd1e995);
  for (let index = wrong.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [wrong[index], wrong[other]] = [wrong[other], wrong[index]];
  }
  return wrong.slice(0, greyable);
}

/** Free play still has music, at an easy pace with nothing measured against it. */
export const FREE_BPM = 80;

/** Seconds per beat, and per mushroom (a bar of four beats). */
export function beatSeconds(tempo: DrumTempo) {
  const bpm = DRUM_TEMPOS.find((entry) => entry.id === tempo)?.bpm || FREE_BPM;
  return 60 / bpm;
}
export function barSeconds(tempo: DrumTempo) {
  return beatSeconds(tempo) * 4;
}

/**
 * How long after Pom lands an answer still counts as on the beat. Children of six to eight tap
 * far less precisely than adults, so this grades the answer, not rhythm precision.
 */
export const GRACE_SECONDS = 0.4;

/** Points for one right answer. */
export function drumPoints(options: {
  readonly firstTry: boolean;
  readonly onBeat: boolean;
  readonly solo: boolean;
}) {
  const base = 10 + (options.firstTry ? 5 : 0) + (options.onBeat ? 5 : 0);
  return options.solo ? base * 2 : base;
}

/** First-try, on-beat answers in a row that add an instrument to the song. */
export const LAYER_RUN = 4;

/** Round stars from first-try answers in the verses: 32 of 36 earns three, 24 two. */
export function drumStars(firstTry: number, questions: number): 1 | 2 | 3 {
  if (questions <= 0) return 1;
  const share = firstTry / questions;
  return share >= 32 / 36 ? 3 : share >= 24 / 36 ? 2 : 1;
}

export function isMastered(stage: DrumStage, stars: number) {
  return stars >= (stage.strict ? 3 : 2);
}
