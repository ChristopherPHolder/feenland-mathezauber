import { type Counts, type Day, fewest, many } from './wild-day';
import { isLiving, type WildPlay } from './wild-game';
import { foodsHere, isBee, isPlant, type KindId, type LandId, tierOf } from './wild-kinds';
import { groundOf, type Point, ROW } from './wild-layout';
import { huntersOf, tiersOf, type WildTask } from './wild-stages';

/** What the scene shows at one moment. The 3D world and the flat scene both draw this. */

/** From one bite to the next of the same animal; in the middle of it the food is gone. */
export const HOP = 0.8;
export const SNAP = 0.4;
/** All of a kind have begun after this time at the latest. */
const SPREAD = 0.75;
const BEFORE = 0.3;
const AFTER = 0.35;

export interface Creature {
  readonly key: string;
  readonly kind: KindId;
  readonly size: number;
  readonly at: Point;
  readonly does: 'waits' | 'eats' | 'eaten' | 'hungry' | 'glad' | 'visited' | 'leaves' | 'sleeps';
  /** Seconds after the step has begun: when it hops, is eaten or comes. */
  readonly when: number;
  /** Where its food is, one bite after the other. */
  readonly to: readonly Point[];
}
export interface WildFrame {
  /** A number of its own for every place. */
  readonly number: number;
  /** Goes up with everything that begins a new movement. */
  readonly step: number;
  readonly land: LandId;
  readonly tiers: number;
  /** Which steps are water. */
  readonly water: readonly boolean[];
  readonly creatures: readonly Creature[];
  /** Who is hungry, and for what; where somebody is missing in a chain; and who sleeps. */
  readonly bubbles: readonly {
    readonly key: string;
    readonly food: KindId | '?' | 'z';
    readonly at: Point;
  }[];
  readonly mood: 'calm' | 'day' | 'good' | 'party';
  readonly rain: boolean;
  /** It is autumn here; and then the snow is there. */
  readonly season: 'summer' | 'autumn' | 'winter';
}
export interface Moment {
  readonly number: number;
  readonly step?: number;
  readonly mood?: WildFrame['mood'];
  readonly rain?: boolean;
  readonly day?: Day | null;
  /** The meal that is on; after the last one the young come. */
  readonly meal?: number;
  /** gone: the lost ones are still here; or, once that is solved, here again. guest: not here yet. */
  readonly before?: boolean;
}

const SIZES: Partial<Readonly<Record<KindId, number>>> = {
  algae: 0.86,
  flea: 0.86,
  krill: 0.95,
  grasshopper: 0.92,
  caterpillar: 0.95,
  mouse: 0.92,
  tit: 0.95,
  hare: 1.05,
  frog: 0.98,
  heron: 1.5,
  kingfisher: 1.15,
  snake: 1.25,
  fox: 1.45,
  owl: 1.2,
  sparrowhawk: 1.35,
  marten: 1.35,
  gannet: 1.4,
  otter: 1.4,
  zebra: 1.3,
  gazelle: 1.3,
  lion: 1.65,
  penguin: 1.1,
  orca: 1.9,
  bee: 0.8,
  thistle: 0.95,
  goldfinch: 0.95,
  hedgehog: 0.95,
  marmot: 1.15,
  eagle: 1.5,
  dormouse: 0.95,
  swallow: 1,
  cuckoo: 1.1,
};
/** These live in the water, so their step is water. */
export const SWIMS: ReadonlySet<KindId> = new Set(['algae', 'flea', 'stickleback', 'krill', 'herring', 'kelp', 'urchin', 'otter', 'orca']); // prettier-ignore
/** Which step somebody stands on. In winter nobody eats: they stand in two rows, as they come. */
type StepOf = (kind: KindId, kinds: readonly KindId[]) => number;
const inRows: StepOf = (kind, kinds) => kinds.indexOf(kind) % 2;
const waterOf = (kinds: readonly KindId[]) =>
  Array.from({ length: tiersOf(kinds) }, (_, tier) =>
    kinds.some((kind) => SWIMS.has(kind) && tierOf(kind, kinds) === tier),
  );
export const sizeOf = (kind: KindId): number => SIZES[kind] ?? 0.92;

/** No land has more of them. */
const STEPS = 4;
/** How far everybody grows at most, and how tall the tallest may get. */
const MOST = 1.5;
const TALLEST = 1.95;
/**
 * While only a few live here, everybody is bigger: as far as the fullest row has room. When more
 * move in, they get smaller together.
 */
export function growthOf(kinds: readonly KindId[], counts: Counts, step: StepOf = tierOf): number {
  let most = Math.min(MOST, ...kinds.map((kind) => TALLEST / sizeOf(kind)));
  for (let tier = 0; tier < STEPS; tier++) {
    const here = kinds.filter((kind) => step(kind, kinds) === tier);
    const wide = here.reduce((sum, kind) => sum + many(counts, kind) * sizeOf(kind), 0);
    most = Math.min(most, (ROW - 0.35 * (here.length - 1)) / Math.max(1, wide));
  }
  return Math.max(1, most);
}

/** The places of a row: everybody of a kind beside each other, and in two lines when it gets narrow. */
export function rowOf(
  kinds: readonly KindId[],
  counts: Counts,
  tier: number,
  growth = 1,
  step: StepOf = tierOf,
): ReadonlyMap<KindId, readonly Point[]> {
  const here = kinds.filter((kind) => step(kind, kinds) === tier);
  const units = here.flatMap((kind, group) =>
    Array.from({ length: many(counts, kind) }, (_, n) => ({ kind, first: group > 0 && n === 0 })),
  );
  let x = 0;
  const xs = units.map(({ kind, first }, n) => {
    if (n) x += ((sizeOf(units[n - 1]!.kind) + sizeOf(kind)) / 2) * growth + (first ? 0.35 : 0);
    return x;
  });
  // A few have more space around them.
  const loose = Math.min(1.3, Math.max(1, (ROW - 1) / Math.max(1, x)));
  x *= loose;
  const wide = x + (units.length ? sizeOf(units.at(-1)!.kind) * growth : 0);
  const squeeze = Math.min(1, ROW / Math.max(ROW, wide));
  const { y, z } = groundOf(tier);
  // Side by side while there is room; closer together, every second one stands further back.
  const back = squeeze < 1 ? 0.3 : 0.1;
  const rows = new Map<KindId, Point[]>();
  units.forEach(({ kind }, n) => {
    const spot: Point = [(xs[n]! * loose - x / 2) * squeeze, y, z + (n % 2 ? -back : back)];
    rows.set(kind, [...(rows.get(kind) ?? []), spot]);
  });
  return rows;
}
const places = (kinds: readonly KindId[], counts: Counts, growth: number, step: StepOf) => {
  const all = new Map<KindId, readonly Point[]>();
  for (let tier = 0; tier < STEPS; tier++)
    for (const [kind, spots] of rowOf(kinds, counts, tier, growth, step)) all.set(kind, spots);
  return all;
};

/** How many of everybody are to be seen before a day begins. */
export function countsOf({ task, counts, placed, solved }: WildPlay, before = false): Counts {
  if (isLiving(task))
    return before && !solved && task.kind === 'settle' && task.was ? task.was : counts;
  if (task.kind === 'gone') return task.start;
  if (task.kind === 'winter') return Object.fromEntries(task.kinds.map((kind) => [kind, 1]));
  if (task.kind === 'gap') return solved ? chainCounts(task) : { ...chainCounts(task), [task.gap]: 0 }; // prettier-ignore
  // A chain shows at once that there are more plants than hunters.
  const all = chainCounts(task);
  return Object.fromEntries(placed.map((kind) => [kind, all[kind]!]));
}
export const chainCounts = ({ kinds }: Pick<WildTask, 'kinds'>): Counts =>
  fewest(kinds, Object.fromEntries(huntersOf(kinds).map((kind) => [kind, 1])));

const stagger = (n: number) => (n > 1 ? Math.min(0.2, SPREAD / (n - 1)) : 0);
/** So long takes one meal, with everybody back in their place. */
export function mealSeconds(day: Day, meal: number): number {
  const { bites, hungry } = day.meals[meal]!;
  const eaters = new Set([...bites.map(({ eater }) => eater), ...hungry]).size;
  const each = Math.max(1, ...bites.map(({ eater }) => bites.filter((bite) => bite.eater === eater).length)); // prettier-ignore
  return BEFORE + stagger(eaters) * (eaters - 1) + HOP * each + AFTER;
}
/** When food is snapped during a meal, for the sounds. */
export const snaps = (day: Day, meal: number): readonly number[] =>
  timed(day, meal).map(({ when }) => when + SNAP);
function timed(day: Day, meal: number) {
  const { bites, hungry } = day.meals[meal]!;
  const each = new Map<number, number>();
  const eaters = new Set([...bites.map(({ eater }) => eater), ...hungry]).size;
  return bites.map((bite) => {
    const nth = each.get(bite.eater) ?? 0;
    each.set(bite.eater, nth + 1);
    return { ...bite, when: BEFORE + bite.eater * stagger(eaters) + nth * HOP };
  });
}

export function frameOf(play: WildPlay, moment: Moment): WildFrame {
  const { task } = play;
  const { number, step = 0, mood = 'calm', rain = false, day = null, meal = -1 } = moment;
  const { kinds, land } = task;
  const counts = countsOf(play, moment.before);
  const winter = task.kind === 'winter';
  const place = winter ? inRows : tierOf;
  // A chain has the size of the whole answer from the start.
  const chained = task.kind === 'chain' || task.kind === 'gap';
  const growth = growthOf(kinds, chained ? chainCounts(task) : counts, place);
  const rows = places(kinds, counts, growth, place);
  const tiers = winter ? 2 : tiersOf(kinds);
  const over = !!day && meal >= day.meals.length;
  // A flower that a bee has visited is still there.
  const past = day
    ? day.meals.slice(0, Math.max(0, meal)).flatMap(({ eater, bites }) => (isBee(eater) ? [] : bites)) // prettier-ignore
    : [];
  const now = day && day.meals[meal] ? timed(day, meal) : [];
  const hungry = day?.meals[meal]?.hungry ?? [];
  const eater = day?.meals[meal]?.eater;
  const alone = day?.meals[meal]?.alone ?? [];
  /** gone: the child knows what happens now, and here it is to be seen. */
  const gone = task.kind === 'gone' && play.solved && !moment.before;
  const creatures: Creature[] = [];
  const bubbles: WildFrame['bubbles'][number][] = [];
  for (const [kind, spots] of rows)
    spots.forEach((at, n) => {
      const key = `${number} ${kind} ${n}`;
      const one = { key, kind, at, size: sizeOf(kind) * growth, when: 0, to: [] };
      if (task.kind === 'gone' && kind === task.lost) {
        if (moment.before) creatures.push({ ...one, does: play.solved ? 'glad' : 'waits', when: n * 0.15 }); // prettier-ignore
        return;
      }
      if (winter && !moment.before && play.placed.includes(kind)) {
        const last = play.placed.at(-1) === kind;
        if (task.flies.includes(kind)) {
          // Up and away; once the next one is found it is out of sight.
          if (last) creatures.push({ ...one, does: 'leaves' });
          return;
        }
        bubbles.push(bubble({ ...one, size: one.size * 0.72 }, 'z'));
        return creatures.push({ ...one, does: 'sleeps' });
      }
      const was = past.some(({ food, prey }) => food === kind && prey === n);
      // In the end as many are there again.
      if (was && over) return creatures.push({ ...one, does: 'glad', when: 0.35 + (n % 5) * 0.14 });
      if (was) return;
      const snap = now.find(({ food, prey }) => food === kind && prey === n);
      if (snap && eater && isBee(eater))
        return creatures.push({ ...one, does: 'visited', when: snap.when + SNAP });
      // No bee has come to this flower.
      if (isPlant(kind) && alone.includes(n)) {
        bubbles.push(bubble(one, eater!));
        return creatures.push({ ...one, does: 'hungry' });
      }
      if (snap) return creatures.push({ ...one, does: 'eaten', when: snap.when + SNAP });
      if (kind === eater) {
        const mine = now.filter((bite) => bite.eater === n);
        const to = mine.map(({ food, prey }) => rows.get(food)![prey]!);
        const empty = hungry.includes(n);
        if (empty) bubbles.push(bubble(one, foodsHere(kind, kinds)[0]!));
        const does = to.length ? 'eats' : empty ? 'hungry' : 'waits';
        return creatures.push({ ...one, does, to, when: mine[0]?.when ?? 0 });
      }
      const starves = gone && task.asks === 'hungry' && kind === task.answer; // prettier-ignore
      if (starves) bubbles.push(bubble(one, task.lost));
      const glad = mood === 'good' || mood === 'party';
      creatures.push({
        ...one,
        does: starves ? 'hungry' : glad && !isPlant(kind) ? 'glad' : 'waits',
      });
      return;
    });
  // Nobody eats them any more: they get more and more.
  if (gone && task.asks === 'more') {
    const spots = rows.get(task.answer)!;
    spots.forEach(([x, y, z], n) => {
      const at: Point = [x + (n % 2 ? 0.3 : -0.3), y, z + 0.34];
      const key = `${number} ${task.answer} new ${n}`;
      creatures.push({ key, kind: task.answer, at, size: sizeOf(task.answer) * growth * 0.7, does: 'glad', when: 0.3 + n * 0.22, to: [] }); // prettier-ignore
    });
  }
  // Somebody belongs in here.
  if (task.kind === 'gap' && !play.solved) {
    const { y, z } = groundOf(tierOf(task.gap, kinds));
    bubbles.push({ key: `${number} gap`, food: '?', at: [0, y + 0.55, z] });
  }
  const snow = winter && play.solved && !moment.before;
  return {
    number,
    step,
    land,
    tiers,
    water: winter ? [false, false] : waterOf(kinds),
    creatures,
    bubbles,
    mood,
    rain: rain && !snow,
    season: winter ? (snow ? 'winter' : 'autumn') : 'summer',
  };
}
const bubble = ({ key, at: [x, y, z], size }: Pick<Creature, 'key' | 'at' | 'size'>, food: KindId | '?' | 'z') => ({ key, food, at: [x, y + size * 0.92, z] as Point }); // prettier-ignore
