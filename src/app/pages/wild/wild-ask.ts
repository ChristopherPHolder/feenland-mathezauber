import type { Locale } from '../../core/messages';
import { type Day, many } from './wild-day';
import { lastPlaced, missing, type Refusal, stillEats, type TapResult, troubleOf, type WildPlay, winterAsks } from './wild-game'; // prettier-ignore
import { isPlant, type KindId } from './wild-kinds';
import { wildText, type WildMessageKey } from './wild-messages';
import { huntersOf, type LivingTask, plantOf } from './wild-stages';
import { foodName, KIND_WORDS } from './wild-words';

/** A text with everything that goes into its gaps. */
export interface Said {
  readonly key: WildMessageKey;
  readonly values?: Readonly<Record<string, string | number>>;
}

const listed = (locale: Locale, names: readonly string[]): string =>
  names.join(` ${wildText(locale, 'and').toLowerCase()} `);

/** What the child is asked in this place; the game and its films say the same. */
export function askText(locale: Locale, play: WildPlay): string {
  const { task, placed } = play;
  const words = KIND_WORDS[locale];
  const say = (key: WildMessageKey, values: Said['values'] = {}) => wildText(locale, key, values);
  switch (task.kind) {
    case 'settle':
      return askSettle(locale, task);
    case 'fix':
      return say(task.changes > 1 ? 'askFix2' : 'askFix1', { n: task.changes });
    case 'chain':
      if (placed.length) return say('askNext', { food: foodName(words[lastPlaced(play)]) });
      return say(task.stranger ? 'askStranger' : 'askChain');
    case 'gap': {
      const n = task.kinds.indexOf(task.gap);
      const over = task.kinds[n + 1];
      const food = foodName(words[task.kinds[n - 1]!]);
      // Who eats this, and is eaten by that one?
      return over ? say('askGap', { food, them: words[over].them }) : say('askNext', { food });
    }
    case 'winter':
      return say(winterAsks(play) === 'flies' ? 'askFlies' : 'askSleeps');
    case 'gone': {
      const { many, them, mass } = words[task.lost];
      if (task.asks === 'more') return say('askMore', { many });
      return say(mass ? 'askHungryMass' : 'askHungry', { many, them });
    }
  }
}
function askSettle(locale: Locale, task: LivingTask): string {
  const { kinds, fixed, appetite } = task;
  const words = KIND_WORDS[locale];
  const hunters = huntersOf(kinds);
  if (task.kind === 'settle' && task.scarce)
    return wildText(locale, 'askBetween', { many: words[plantOf(kinds)].many });
  if (task.kind === 'settle' && task.was) {
    const [first, other] = hunters;
    if (other) return wildText(locale, 'askGuestNew', { the: words[other].the });
    return wildText(locale, 'askGuest', { n: many(fixed, first!), many: words[first!].many });
  }
  const who = listed(
    locale,
    hunters.map((kind) => {
      const n = many(fixed, kind);
      return n > 1 ? `${n} ${words[kind].many}` : words[kind].the;
    }),
  );
  const alone = hunters.length === 1 && many(fixed, hunters[0]!) === 1;
  const n = appetite[hunters[0]!] ?? 1;
  const key = alone ? (n > 1 ? 'askEats' : 'askOne') : n > 1 ? 'askEach' : 'askMany';
  return wildText(locale, key, { who, n });
}

/** What went wrong on this day. */
export function troubleSaid(locale: Locale, day: Day, play: WildPlay): Said | null {
  const meal = troubleOf(day);
  if (!meal) return null;
  const words = KIND_WORDS[locale];
  if (meal.hungry.length) {
    const { the, them } = words[meal.eater];
    const alone = many(play.counts, meal.eater) === 1;
    return { key: alone ? 'missHungry1' : 'missHungry', values: { the, them } };
  }
  if (meal.alone?.length) {
    const [bite] = meal.bites;
    const flower = bite?.food ?? plantOf(play.task.kinds);
    return { key: 'missAlone', values: { them: words[flower].them } };
  }
  const [kind] = meal.empty;
  if (!kind) return null;
  return { key: isPlant(kind) ? 'missBare' : 'missEmpty', values: { them: words[kind].them } };
}
/** Nobody of these is here yet. */
export function missingSaid(locale: Locale, play: WildPlay): Said | null {
  const names = missing(play).map((kind) => KIND_WORDS[locale][kind].them);
  return names.length ? { key: 'missNone', values: { them: listed(locale, names) } } : null;
}
export const REFUSED: Partial<Readonly<Record<Refusal, WildMessageKey>>> = {
  full: 'missFull',
  changes: 'missChanges',
};

/** What a tap on a card brought. */
export function tapSaid(
  locale: Locale,
  { before, kind, result }: { before: WildPlay; kind: KindId; result: TapResult },
): Said | null {
  const { task } = before;
  const words = KIND_WORDS[locale];
  const { them } = words[kind];
  const eats = (food: KindId) => ({ them, food: foodName(words[food]) });
  switch (result) {
    case 'none':
      return null;
    case 'next':
      if (task.kind === 'winter')
        return {
          key: winterAsks(before) === 'flies' ? 'nextFlies' : 'nextSleeps',
          values: { them },
        };
      return before.placed.length
        ? { key: 'nextEats', values: eats(lastPlaced(before)) }
        : { key: 'nextFirst' };
    case 'solved':
      if (task.kind === 'winter') return { key: 'rightWinter' };
      if (task.kind !== 'gone') return { key: 'rightChain' };
      return task.asks === 'hungry'
        ? { key: 'rightHungry', values: { them } }
        : { key: 'rightMore', values: { food: foodName(words[kind]) } };
    case 'notPlant':
      return { key: 'missPlant' };
    case 'doesNotEat':
      return isPlant(kind) ? { key: 'missLight' } : { key: 'missEats', values: eats(lastPlaced(before)) }; // prettier-ignore
    case 'below': {
      if (task.kind !== 'gap') return null;
      return { key: 'missEats', values: eats(task.kinds[task.kinds.indexOf(task.gap) - 1]!) };
    }
    case 'above': {
      if (task.kind !== 'gap') return null;
      const over = words[task.kinds[task.kinds.indexOf(task.gap) + 1]!].them;
      return { key: 'missEats', values: { them: over, food: foodName(words[kind]) } };
    }
    case 'noFlight':
      return { key: 'missFlies', values: { them } };
    case 'noSleep':
      return { key: 'missSleeps', values: { them } };
    case 'plant':
      return { key: 'missLight' };
    case 'still': {
      const food = stillEats(task, kind);
      return food ? { key: 'missStill', values: eats(food) } : null;
    }
    case 'ate':
      return task.kind === 'gone' ? { key: 'missAte', values: eats(task.lost) } : null;
    case 'notEaten': {
      if (task.kind !== 'gone') return null;
      const lost = words[task.lost].them;
      return { key: 'missNotEaten', values: { them: lost, food: foodName(words[kind]) } };
    }
  }
}
