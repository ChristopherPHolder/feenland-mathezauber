import { beesFor, type Counts, type Day, many, type Meal, runDay, total } from './wild-day';
import { eatersHere, foodsHere, isBee, isPlant, type KindId } from './wild-kinds';
import { type LivingTask, MOST, plantOf, type WildTask } from './wild-stages';

/**
 * The rules of The Little Wilderness, without a page: who is put where, what the day brings, and what
 * a tap on a card means.
 */
export interface WildPlay {
  readonly task: WildTask;
  /** settle, fix: how many of everybody there are now. */
  readonly counts: Counts;
  /** chain: who stands there already, the plant first; winter: who has flown away or sleeps. */
  readonly placed: readonly KindId[];
  /** Cards that are gone. */
  readonly struck: readonly KindId[];
  /** The kind whose food the child should look at. */
  readonly look: KindId | null;
  readonly misses: number;
  readonly helped: boolean;
  readonly solved: boolean;
}
export const startPlay = (task: WildTask): WildPlay => ({
  task,
  counts: 'start' in task ? task.start : {},
  placed: [],
  struck: [],
  look: null,
  misses: 0,
  helped: false,
  solved: false,
});
export const isLiving = (task: WildTask): task is LivingTask =>
  task.kind === 'settle' || task.kind === 'fix';

// ---- Settling ------------------------------------------------------------------------------------------------

export const changesMade = ({ task, counts }: WildPlay): number =>
  isLiving(task)
    ? task.kinds.reduce(
        (sum, kind) => sum + Math.abs(many(counts, kind) - many(task.start, kind)),
        0,
      )
    : 0;
export const roomLeft = ({ task, counts }: WildPlay): number =>
  isLiving(task) ? task.room - total(counts) : 0;

export type Refusal = 'full' | 'none' | 'changes' | 'stays';
/** One more or one less of a kind; or why that does not work. */
export function change(play: WildPlay, kind: KindId, by: 1 | -1): WildPlay | Refusal {
  const { task, counts } = play;
  if (!isLiving(task) || play.solved || task.fixed[kind]) return 'stays';
  const n = many(counts, kind) + by;
  if (n < 0) return 'none';
  const next: WildPlay = { ...play, counts: { ...counts, [kind]: n }, look: null };
  if (task.kind === 'fix' && changesMade(next) > task.changes) return 'changes';
  if (n > MOST || roomLeft(next) < 0) return 'full';
  return next;
}
/** Of these there is nobody yet: the day cannot begin. */
export const missing = ({ task, counts }: WildPlay): readonly KindId[] =>
  isLiving(task) ? task.kinds.filter((kind) => !many(counts, kind)) : [];
/** The day, and what it does to the round. A look at a place that is still as it was costs nothing. */
export function startDay(play: WildPlay): { readonly play: WildPlay; readonly day: Day } {
  const { task, counts } = play;
  if (!isLiving(task)) throw new Error('No day here');
  const day = runDay(task.kinds, counts, task.appetite);
  if (day.good) return { play: { ...play, look: null, solved: true }, day };
  const free = task.kind === 'fix' && !changesMade(play);
  return { play: { ...play, misses: play.misses + (free ? 0 : 1) }, day };
}
/** The first meal at which something went wrong. */
export const troubleOf = ({ meals, good }: Day): Meal | null =>
  good ? null : (meals.at(-1) ?? null);

// ---- Tapping cards -----------------------------------------------------------------------------------------

export type TapResult =
  | 'none'
  | 'next'
  | 'solved'
  /** chain: it does not begin with an animal. */
  | 'notPlant'
  /** chain: this one does not eat the last one. */
  | 'doesNotEat'
  /** gone, hungry: a plant needs no food; there is still food; it did eat, but not the lost one. */
  | 'plant'
  | 'still'
  /** gone, more: it eats the lost one, or has nothing to do with it. */
  | 'ate'
  | 'notEaten'
  /** gap: it does not eat what stands below; nobody above eats it. */
  | 'below'
  | 'above'
  /** winter: it does not fly away; it does not sleep. */
  | 'noFlight'
  | 'noSleep';
export interface Outcome {
  readonly play: WildPlay;
  readonly result: TapResult;
}
/** Winter: first those who fly away are looked for, then those who sleep. */
export function winterAsks({ task, placed }: WildPlay): 'flies' | 'sleeps' {
  const away = task.kind === 'winter' && task.flies.every((kind) => placed.includes(kind));
  return away ? 'sleeps' : 'flies';
}
/** Winter: everybody who is right just now. */
export function wanted(play: WildPlay): readonly KindId[] {
  const { task, placed } = play;
  if (task.kind !== 'winter') return [];
  return task[winterAsks(play)].filter((kind) => !placed.includes(kind));
}
/** Who may be tapped next. */
export function answerOf(play: WildPlay): KindId | null {
  const { task, placed } = play;
  switch (task.kind) {
    case 'chain':
      return task.kinds[placed.length] ?? null;
    case 'gone':
      return task.answer;
    case 'gap':
      return task.gap;
    case 'winter':
      return wanted(play)[0] ?? null;
    default:
      return null;
  }
}
/** Winter: whoever stays awake is not looked for at all. */
const staysAwake = (task: WildTask, kind: KindId): boolean =>
  task.kind === 'winter' && !task.flies.includes(kind) && !task.sleeps.includes(kind);
export const cardsOf = (task: WildTask): readonly KindId[] => ('cards' in task ? task.cards : []);

export function tap(play: WildPlay, kind: KindId): Outcome {
  const { task, placed, struck } = play;
  if (play.solved || isLiving(task) || placed.includes(kind) || struck.includes(kind))
    return { play, result: 'none' };
  if (kind === answerOf(play) || wanted(play).includes(kind)) {
    const now = task.kind === 'chain' || task.kind === 'winter' ? [...placed, kind] : placed;
    const all = task.kind === 'winter' ? task.flies.length + task.sleeps.length : task.kinds.length;
    const solved = task.kind === 'gone' || task.kind === 'gap' || now.length === all;
    return { play: { ...play, placed: now, solved }, result: solved ? 'solved' : 'next' };
  }
  // In a chain the card comes later, so it stays, and so do the sleepers; of the others a wrong one is out.
  const over = task.kind === 'gone' || task.kind === 'gap' || staysAwake(task, kind);
  const out = over ? [...struck, kind] : struck;
  return {
    play: { ...play, misses: play.misses + 1, struck: out },
    result: missOf(play, kind),
  };
}
function missOf(play: WildPlay, kind: KindId): TapResult {
  const { task, placed } = play;
  if (task.kind === 'gap') return task.wrong.find(([one]) => one === kind)?.[1] ?? 'none';
  if (task.kind === 'winter') return winterAsks(play) === 'flies' ? 'noFlight' : 'noSleep';
  if (task.kind === 'chain') return placed.length ? 'doesNotEat' : 'notPlant';
  if (task.kind !== 'gone') return 'none';
  if (task.asks === 'hungry') return isPlant(kind) ? 'plant' : 'still';
  return foodsHere(kind, task.kinds).includes(task.lost) ? 'ate' : 'notEaten';
}
/** What somebody still finds to eat when the lost kind is gone. */
export const stillEats = (task: WildTask, kind: KindId): KindId | null =>
  task.kind === 'gone'
    ? (foodsHere(kind, task.kinds).find((food) => food !== task.lost) ?? null)
    : null;

/**
 * Something to go on with; never the answer. In a place it says whose food to look at, from the hunters
 * down; of the cards a wrong one goes away.
 */
export function helpFor(play: WildPlay): WildPlay {
  const { task, struck, placed } = play;
  if (isLiving(task)) return { ...play, helped: true, look: firstShort(play) };
  const wrong = cardsOf(task).filter(
    (kind) => kind !== answerOf(play) && !struck.includes(kind) && !placed.includes(kind),
  );
  if (task.kind === 'chain') {
    // Only a stranger can go away: everybody else is needed later.
    const stranger = task.stranger && !struck.includes(task.stranger) ? [task.stranger] : [];
    return { ...play, helped: true, struck: [...struck, ...stranger] };
  }
  // In winter only those who stay awake can go; two of the cards are always left.
  const [out] = wrong.filter((kind) => task.kind !== 'winter' || staysAwake(task, kind));
  const left = cardsOf(task).length - struck.length - placed.length;
  return { ...play, helped: true, struck: out && left > 2 ? [...struck, out] : struck };
}
/** From the top: the first kind that will not find enough, or will leave nobody behind. */
function firstShort({ task, counts }: WildPlay): KindId | null {
  if (!isLiving(task)) return null;
  const { kinds, appetite } = task;
  for (const eater of [...kinds].reverse()) {
    const foods = foodsHere(eater, kinds);
    if (!foods.length) continue;
    // Together with the others that want the same food.
    const table = kinds.filter((kind) => foodsHere(kind, kinds).some((food) => foods.includes(food))); // prettier-ignore
    const bites = table.reduce((sum, kind) => sum + many(counts, kind) * (appetite[kind] ?? 1), 0);
    const all = [...new Set(table.flatMap((kind) => foodsHere(kind, kinds)))];
    if (all.reduce((sum, food) => sum + many(counts, food), 0) < bites + all.length) return eater;
  }
  const bee = kinds.find(isBee);
  if (bee && many(counts, bee) < beesFor(many(counts, plantOf(kinds)))) return bee;
  return [...kinds].reverse().find((kind) => !eatersHere(kind, kinds).length) ?? null;
}
/** Chain: whom the next one has to eat. */
export const lastPlaced = ({ task, placed }: WildPlay): KindId =>
  placed.at(-1) ?? plantOf(task.kinds);

// ---- Points and stars ----------------------------------------------------------------------------------

export const PLACE_POINTS = 10;
export const CLEAN_POINTS = 5;
export const DRY_POINTS = 15;
/** Right at the first go and without help. */
export const isClean = ({ misses, helped }: WildPlay): boolean => !misses && !helped;
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const share = clean.filter(Boolean).length / clean.length;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export type WildPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is before the rain comes. */
export const WILD_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1 },
  { id: 'fast', label: 'paceFast', share: 0.65 },
] as const satisfies readonly { id: WildPace; label: string; share: number }[];
export const parseWildPace = (value: unknown): WildPace =>
  WILD_PACES.find(({ id }) => id === value)?.id ?? 'off';

/** The seconds a place needs at the normal pace. */
const usual = (task: WildTask): number => {
  switch (task.kind) {
    case 'settle':
      return task.scarce ? 45 : 20 + 3 * task.room;
    case 'fix':
      return 45;
    case 'chain':
      return 10 + 5 * task.cards.length;
    case 'winter':
      return 10 + 5 * task.cards.length;
    case 'gap':
    case 'gone':
      return 30;
  }
};
export const taskSeconds = (pace: WildPace, task: WildTask): number =>
  Math.round((WILD_PACES.find(({ id }) => id === pace)!.share * usual(task)) / 5) * 5;
