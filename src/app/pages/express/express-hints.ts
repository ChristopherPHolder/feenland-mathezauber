import { type Clue, named, type Overtaking, type Seating, solve, status } from './express-clues';
import type { Theme } from './express-riddles';
import type { SeatRiddle, SquareRiddle } from './express-riddles';
import type { ExpressMessageKey } from './express-messages';

/*
 * Help never says where somebody sits. It says which clue to look at, or what a word in it means.
 */

/** The clue that is not kept: the first one a child would come to, solving step by step. */
export function brokenClue(riddle: SeatRiddle, seating: Seating): number | null {
  const { clues, setting, deduction } = riddle;
  const order = [...deduction.steps.map(({ clue }) => clue), ...clues.keys()];
  return order.find((index) => status(clues[index]!, seating, setting) === false) ?? null;
}

/**
 * The clue to look at now: the first step whose passengers are not all in the train. Once
 * everybody sits it says nothing, or the lamp would be a way to test an answer.
 */
export function nextClue(riddle: SeatRiddle, seating: Seating): number | null {
  const { clues, deduction } = riddle;
  const open = (thing: string) => seating[thing as keyof Seating] === undefined;
  const step = deduction.steps.find(({ clue, seats }) =>
    (seats.length ? seats : named(clues[clue]!)).some(open),
  );
  return step?.clue ?? null;
}

const OVERTAKE_HINTS: Readonly<Record<Overtaking['type'], ExpressMessageKey>> = {
  pass: 'hintPass',
  passNextToLast: 'hintPass',
  passMany: 'hintPass',
  passed: 'hintPassed',
  chase: 'hintChase',
  before: 'hintBefore',
};

/** What the words of a clue mean. */
export function wordHint(clue: Clue, theme: Theme): ExpressMessageKey {
  if (theme === 'line')
    return clue.kind !== 'at'
      ? 'hintTaller'
      : clue.not
        ? 'hintNot'
        : clue.place === 'first' || clue.place === 'last'
          ? 'hintTallest'
          : 'hintOnlyOne';
  switch (clue.kind) {
    case 'at':
      return clue.not ? 'hintNot' : theme === 'race' ? 'hintRacePlace' : 'hintPlace';
    case 'either':
      return 'hintEither';
    case 'apart':
      return 'hintApart';
    case 'double':
      return 'hintDouble';
    case 'half':
      return 'hintHalf';
    case 'before':
      return clue.close ? 'hintCloseBefore' : 'hintFarBefore';
    case 'behind':
      return clue.close ? 'hintCloseBehind' : 'hintFarBehind';
    case 'beside':
      return clue.not ? 'hintNotBeside' : 'hintBeside';
    case 'between':
      return 'hintBetween';
    case 'with':
      return clue.not ? 'hintNot' : 'hintWith';
    case 'value':
      return clue.not ? 'hintNot' : 'hintValue';
    case 'more':
      return clue.by === null ? 'hintMore' : 'hintMoreBy';
    case 'less':
      return clue.by === null ? 'hintLess' : 'hintLessBy';
    case 'most':
    case 'least':
      return 'hintTop';
    case 'overtake':
      return OVERTAKE_HINTS[clue.ask.type];
  }
}

/** Another way everybody could sit if this clue were gone: why it is needed after all. */
export function otherSeating({ clues, setting, solution }: SeatRiddle, index: number): Seating {
  const things = setting.groups.flat();
  const rest = clues.filter((_, at) => at !== index);
  return (
    solve(rest, setting).find((one) => things.some((thing) => one[thing] !== solution[thing])) ??
    solution
  );
}

export function squareHint({ kind }: SquareRiddle): ExpressMessageKey {
  if (kind === 'middle') return 'hintMiddle';
  return kind === 'sums' ? 'hintSums' : kind === 'some' ? 'hintSome' : 'hintSigns';
}
