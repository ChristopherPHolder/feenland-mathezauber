import { type Op, type PlayShape, type Sum, sumValue } from './theatre-sums';

/**
 * The little plays the troupe can act. A play is one fixed story: who is in it, what is counted,
 * where it is set and what happens. Only its numbers change from round to round, and its
 * sentences are written out whole in every language (`theatre-stories-*.ts`), so no sentence is
 * ever glued together from nouns.
 */

/** The troupe. Each puppet has one name in every language. */
export const PUPPETS = ['fox', 'rabbit', 'bear', 'mouse', 'owl', 'frog', 'hedgehog'] as const;
export type PuppetKind = (typeof PUPPETS)[number];

/** What the stories count. */
export const THINGS = [
  'apple',
  'acorn',
  'mushroom',
  'carrot',
  'cookie',
  'lantern',
  'egg',
  'duckling',
  'ladybird',
  'flower',
  'ball',
  'star',
] as const;
export type ThingKind = (typeof THINGS)[number];

/** The painted cloth at the back of the stage. */
export type Place = 'forest' | 'pond' | 'kitchen' | 'night' | 'garden';

export interface Play {
  readonly id: string;
  readonly shape: PlayShape;
  /** The puppets that speak or carry, first the one the story starts with. */
  readonly cast: readonly PuppetKind[];
  readonly thing: ThingKind;
  readonly place: Place;
  /** The colours of the two parts, where a story tells them apart (`parts`). */
  readonly tints?: readonly [string, string];
  /** The story starts with the smaller amount (`diff`). */
  readonly smallFirst?: boolean;
  /** The play with the same sentences and the other question (`both`). */
  readonly twin?: string;
  /** What happens first and then (`two`, `mix`). */
  readonly steps?: readonly [Op, Op];
  /** What the needed numbers do (`extra`, `gap`), and the thing the spare number counts. */
  readonly base?: 'join' | 'away';
  readonly spare?: ThingKind;
  /** The animals that carry or share (`groups`, `sharing`). */
  readonly crowd?: PuppetKind;
}

export const PLAYS = [
  // Something is put together: some are there, more come.
  { id: 'joinApples', shape: 'join', cast: ['fox', 'rabbit'], thing: 'apple', place: 'garden' },
  { id: 'joinDucks', shape: 'join', cast: ['frog'], thing: 'duckling', place: 'pond' },
  { id: 'joinLanterns', shape: 'join', cast: ['owl', 'bear'], thing: 'lantern', place: 'night' },
  { id: 'joinCookies', shape: 'join', cast: ['bear', 'mouse'], thing: 'cookie', place: 'kitchen' },
  // Two parts that are there from the start.
  {
    id: 'partsFlowers',
    shape: 'parts',
    cast: ['rabbit', 'mouse'],
    thing: 'flower',
    place: 'garden',
    tints: ['#e8455f', '#ffc928'],
  },
  {
    id: 'partsBalls',
    shape: 'parts',
    cast: ['fox', 'frog'],
    thing: 'ball',
    place: 'forest',
    tints: ['#3f86e0', '#e8455f'],
  },
  {
    id: 'partsStars',
    shape: 'parts',
    cast: ['owl', 'hedgehog'],
    thing: 'star',
    place: 'night',
    tints: ['#ffcb3d', '#c9d6e8'],
  },
  // Something goes away.
  {
    id: 'awayApples',
    shape: 'away',
    cast: ['rabbit', 'hedgehog'],
    thing: 'apple',
    place: 'garden',
  },
  { id: 'awayLadybirds', shape: 'away', cast: ['frog'], thing: 'ladybird', place: 'forest' },
  { id: 'awayCookies', shape: 'away', cast: ['bear', 'mouse'], thing: 'cookie', place: 'kitchen' },
  { id: 'awayBalls', shape: 'away', cast: ['fox'], thing: 'ball', place: 'forest' },
  // Some went away: how many went?
  {
    id: 'goneCarrots',
    shape: 'gone',
    cast: ['rabbit', 'hedgehog'],
    thing: 'carrot',
    place: 'garden',
  },
  { id: 'goneDucks', shape: 'gone', cast: ['frog'], thing: 'duckling', place: 'pond' },
  // Some went away: what was there before?
  {
    id: 'beforeCookies',
    shape: 'beforeAway',
    cast: ['bear', 'mouse'],
    thing: 'cookie',
    place: 'kitchen',
  },
  {
    id: 'beforeLadybirds',
    shape: 'beforeAway',
    cast: ['frog'],
    thing: 'ladybird',
    place: 'forest',
  },
  {
    id: 'beforeApples',
    shape: 'beforeAway',
    cast: ['fox', 'hedgehog'],
    thing: 'apple',
    place: 'garden',
  },
  // More came: what was there before?
  { id: 'beforeBalls', shape: 'beforeJoin', cast: ['frog', 'fox'], thing: 'ball', place: 'forest' },
  { id: 'beforeDucks', shape: 'beforeJoin', cast: ['frog'], thing: 'duckling', place: 'pond' },
  {
    id: 'beforeLanterns',
    shape: 'beforeJoin',
    cast: ['owl', 'bear'],
    thing: 'lantern',
    place: 'night',
  },
  // More came: how many came?
  { id: 'cameAcorns', shape: 'came', cast: ['hedgehog', 'mouse'], thing: 'acorn', place: 'forest' },
  { id: 'cameFlowers', shape: 'came', cast: ['rabbit', 'bear'], thing: 'flower', place: 'garden' },
  // Two amounts are compared: how many more, how many fewer? Both are minus.
  { id: 'diffApples', shape: 'diff', cast: ['fox', 'rabbit'], thing: 'apple', place: 'garden' },
  {
    id: 'diffCarrots',
    shape: 'diff',
    cast: ['hedgehog', 'rabbit'],
    thing: 'carrot',
    place: 'garden',
    smallFirst: true,
  },
  {
    id: 'diffBalls',
    shape: 'diff',
    cast: ['bear', 'frog'],
    thing: 'ball',
    place: 'forest',
    smallFirst: true,
  },
  { id: 'diffStars', shape: 'diff', cast: ['owl', 'mouse'], thing: 'star', place: 'night' },
  // The other one has more. "Fewer" in the sentence can still mean plus.
  { id: 'moreAcorns', shape: 'more', cast: ['mouse', 'hedgehog'], thing: 'acorn', place: 'forest' },
  { id: 'moreCookies', shape: 'more', cast: ['fox', 'bear'], thing: 'cookie', place: 'kitchen' },
  { id: 'moreLanterns', shape: 'more', cast: ['owl', 'frog'], thing: 'lantern', place: 'night' },
  // The other one has less. "More" in the sentence can still mean minus.
  { id: 'lessFlowers', shape: 'less', cast: ['rabbit', 'mouse'], thing: 'flower', place: 'garden' },
  {
    id: 'lessMushrooms',
    shape: 'less',
    cast: ['hedgehog', 'bear'],
    thing: 'mushroom',
    place: 'forest',
  },
  { id: 'lessBalls', shape: 'less', cast: ['frog', 'fox'], thing: 'ball', place: 'forest' },
  // Everybody has the same: "altogether" is times.
  {
    id: 'groupsAcorns',
    shape: 'groups',
    cast: [],
    crowd: 'mouse',
    thing: 'acorn',
    place: 'forest',
  },
  {
    id: 'groupsCarrots',
    shape: 'groups',
    cast: [],
    crowd: 'rabbit',
    thing: 'carrot',
    place: 'garden',
  },
  { id: 'groupsBalls', shape: 'groups', cast: [], crowd: 'frog', thing: 'ball', place: 'pond' },
  {
    id: 'groupsApples',
    shape: 'groups',
    cast: [],
    crowd: 'hedgehog',
    thing: 'apple',
    place: 'forest',
  },
  // Shared out fairly: how many does each one get?
  {
    id: 'shareCookies',
    shape: 'sharing',
    cast: ['bear'],
    crowd: 'mouse',
    thing: 'cookie',
    place: 'kitchen',
  },
  {
    id: 'shareCarrots',
    shape: 'sharing',
    cast: ['hedgehog'],
    crowd: 'rabbit',
    thing: 'carrot',
    place: 'garden',
  },
  {
    id: 'shareApples',
    shape: 'sharing',
    cast: ['fox'],
    crowd: 'hedgehog',
    thing: 'apple',
    place: 'forest',
  },
  // Packed in equal lots: how many lots?
  { id: 'packEggs', shape: 'pack', cast: ['owl'], thing: 'egg', place: 'night' },
  { id: 'packCookies', shape: 'pack', cast: ['bear'], thing: 'cookie', place: 'kitchen' },
  { id: 'packFlowers', shape: 'pack', cast: ['rabbit'], thing: 'flower', place: 'garden' },
  // Two things happen, one after the other.
  {
    id: 'twoDucks',
    shape: 'two',
    cast: ['frog'],
    thing: 'duckling',
    place: 'pond',
    steps: ['+', '−'],
  },
  {
    id: 'twoBalls',
    shape: 'two',
    cast: ['frog', 'fox'],
    thing: 'ball',
    place: 'forest',
    steps: ['+', '−'],
  },
  {
    id: 'twoApples',
    shape: 'two',
    cast: ['fox', 'hedgehog', 'rabbit'],
    thing: 'apple',
    place: 'garden',
    steps: ['−', '+'],
  },
  {
    id: 'twoLadybirds',
    shape: 'two',
    cast: ['frog'],
    thing: 'ladybird',
    place: 'forest',
    steps: ['−', '+'],
  },
  {
    id: 'twoLanterns',
    shape: 'two',
    cast: ['owl', 'bear', 'frog'],
    thing: 'lantern',
    place: 'night',
    steps: ['+', '+'],
  },
  {
    id: 'twoCookies',
    shape: 'two',
    cast: ['bear', 'mouse', 'fox'],
    thing: 'cookie',
    place: 'kitchen',
    steps: ['−', '−'],
  },
  // One number in the story is not needed.
  {
    id: 'extraCarrots',
    shape: 'extra',
    cast: ['rabbit', 'hedgehog'],
    thing: 'carrot',
    place: 'garden',
    base: 'away',
    spare: 'flower',
  },
  {
    id: 'extraBalls',
    shape: 'extra',
    cast: ['frog', 'fox'],
    thing: 'ball',
    place: 'pond',
    base: 'join',
    spare: 'duckling',
  },
  {
    id: 'extraLadybirds',
    shape: 'extra',
    cast: ['frog'],
    thing: 'ladybird',
    place: 'forest',
    base: 'away',
    spare: 'mushroom',
  },
  {
    id: 'extraLanterns',
    shape: 'extra',
    cast: ['owl', 'bear'],
    thing: 'lantern',
    place: 'night',
    base: 'join',
    spare: 'cookie',
  },
  {
    id: 'extraApples',
    shape: 'extra',
    cast: ['fox', 'rabbit'],
    thing: 'apple',
    place: 'garden',
    base: 'join',
    spare: 'ladybird',
  },
  {
    id: 'extraCookies',
    shape: 'extra',
    cast: ['bear', 'mouse'],
    thing: 'cookie',
    place: 'kitchen',
    base: 'away',
    spare: 'egg',
  },
  // Two amounts again, and what they are together: the same story as its twin, another question.
  {
    id: 'bothApples',
    shape: 'both',
    twin: 'diffApples',
    cast: ['fox', 'rabbit'],
    thing: 'apple',
    place: 'garden',
  },
  {
    id: 'bothCarrots',
    shape: 'both',
    twin: 'diffCarrots',
    cast: ['hedgehog', 'rabbit'],
    thing: 'carrot',
    place: 'garden',
    smallFirst: true,
  },
  {
    id: 'bothBalls',
    shape: 'both',
    twin: 'diffBalls',
    cast: ['bear', 'frog'],
    thing: 'ball',
    place: 'forest',
    smallFirst: true,
  },
  {
    id: 'bothStars',
    shape: 'both',
    twin: 'diffStars',
    cast: ['owl', 'mouse'],
    thing: 'star',
    place: 'night',
  },
  // "3 times as many", which is not "3 more".
  { id: 'timesBalls', shape: 'times', cast: ['frog', 'fox'], thing: 'ball', place: 'pond' },
  { id: 'timesStars', shape: 'times', cast: ['mouse', 'owl'], thing: 'star', place: 'night' },
  { id: 'timesEggs', shape: 'times', cast: ['rabbit', 'bear'], thing: 'egg', place: 'kitchen' },
  { id: 'partAcorns', shape: 'part', cast: ['hedgehog', 'mouse'], thing: 'acorn', place: 'forest' },
  { id: 'partFlowers', shape: 'part', cast: ['rabbit', 'bear'], thing: 'flower', place: 'garden' },
  {
    id: 'partMushrooms',
    shape: 'part',
    cast: ['bear', 'hedgehog'],
    thing: 'mushroom',
    place: 'forest',
  },
  // It does not come out even. Nothing here can be cut in halves.
  {
    id: 'restBalls',
    shape: 'restOver',
    cast: ['fox'],
    crowd: 'frog',
    thing: 'ball',
    place: 'pond',
  },
  { id: 'restEggs', shape: 'restOver', cast: ['owl'], thing: 'egg', place: 'night' },
  {
    id: 'restFlowers',
    shape: 'restEach',
    cast: ['rabbit'],
    crowd: 'mouse',
    thing: 'flower',
    place: 'garden',
  },
  {
    id: 'restLanterns',
    shape: 'restEach',
    cast: ['owl'],
    crowd: 'hedgehog',
    thing: 'lantern',
    place: 'night',
  },
  { id: 'restNests', shape: 'restAll', cast: ['owl'], thing: 'egg', place: 'forest' },
  { id: 'restVases', shape: 'restAll', cast: ['rabbit'], thing: 'flower', place: 'kitchen' },
  // A number is not told, and the child has to ask for it.
  {
    id: 'gapApples',
    shape: 'gap',
    base: 'join',
    cast: ['fox', 'rabbit'],
    thing: 'apple',
    place: 'garden',
  },
  {
    id: 'gapLanterns',
    shape: 'gap',
    base: 'join',
    cast: ['owl', 'bear'],
    thing: 'lantern',
    place: 'night',
  },
  {
    id: 'gapCookies',
    shape: 'gap',
    base: 'away',
    cast: ['bear', 'mouse'],
    thing: 'cookie',
    place: 'kitchen',
  },
  { id: 'gapBalls', shape: 'gap', base: 'away', cast: ['fox'], thing: 'ball', place: 'forest' },
  // Everybody has the same, and then some come or go.
  {
    id: 'mixAcorns',
    shape: 'mix',
    cast: ['hedgehog'],
    crowd: 'mouse',
    thing: 'acorn',
    place: 'forest',
    steps: ['×', '+'],
  },
  {
    id: 'mixApples',
    shape: 'mix',
    cast: ['fox'],
    crowd: 'hedgehog',
    thing: 'apple',
    place: 'forest',
    steps: ['×', '+'],
  },
  {
    id: 'mixCarrots',
    shape: 'mix',
    cast: ['hedgehog'],
    crowd: 'rabbit',
    thing: 'carrot',
    place: 'garden',
    steps: ['×', '−'],
  },
  {
    id: 'mixBalls',
    shape: 'mix',
    cast: [],
    crowd: 'frog',
    thing: 'ball',
    place: 'pond',
    steps: ['×', '−'],
  },
] as const satisfies readonly Play[];

export type PlayId = (typeof PLAYS)[number]['id'];

const BY_ID = new Map<string, Play>(PLAYS.map((play) => [play.id, play]));

export function playOf(id: PlayId): Play {
  return BY_ID.get(id)!;
}

/** Every play of one shape, in the order written. */
export function playsOf(shape: PlayShape): readonly PlayId[] {
  return PLAYS.filter((play) => play.shape === shape).map((play) => play.id);
}

/** What the question asks for. A sum that does not come out even has three answers in it. */
export function answerOf({ play, sum }: { readonly play: PlayId; readonly sum: Sum }): number {
  const value = sumValue(sum);
  switch (playOf(play).shape) {
    case 'restOver':
      return sum.nums[0]! % sum.nums[1]!;
    case 'restEach':
      return Math.floor(value);
    case 'restAll':
      return Math.ceil(value);
    default:
      return value;
  }
}
