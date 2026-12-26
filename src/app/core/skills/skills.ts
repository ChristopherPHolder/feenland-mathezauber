import type { Level } from '../catalog';
import type { PracticeConfig } from '../practice';
import { lessonSkill } from './lesson-skills';

/**
 * The skills a grown-up reads about in the skill report: maths in the order schools teach it,
 * then what is not maths.
 */
export const SKILL_IDS = [
  'amounts',
  'compare',
  'ten',
  'plus20',
  'minus20',
  'sums20',
  'steps',
  'order',
  'place',
  'plus100',
  'minus100',
  'sums100',
  'missing',
  'doubles',
  'times',
  'share',
  'longTimes',
  'longShare',
  'bigNumbers',
  'aboutNumbers',
  'mixed',
  'stories',
  'money',
  'investing',
  'codes',
  'time',
  'calendar',
  'length',
  'weight',
  'area',
  'perimeter',
  'areaPerimeter',
  'fractions',
  'data',
  'chance',
  'combinations',
  'patterns',
  'shapes',
  'routes',
  'networks',
  'foresight',
  'logic',
  'memory',
  'planets',
  'geography',
  'fitting',
  'deduction',
  'coordinates',
  'machines',
  'features',
  'rules',
  'spelling',
  'reading',
  'body',
  'nature',
  'electricity',
  'history',
  'light',
  'gears',
  'floating',
] as const;
export type SkillId = (typeof SKILL_IDS)[number];

/**
 * The skill behind a level's `skills` tags in the catalog. The first tag says what the game
 * practises; where its levels practise different things, the second one decides.
 */
const BY_TAG: Readonly<Record<string, SkillId | Readonly<Record<string, SkillId>>>> = {
  'compare-numbers': 'compare',
  'skip-counting': 'steps',
  subitizing: 'amounts',
  data: 'data',
  chance: 'chance',
  combinations: 'combinations',
  area: 'area',
  perimeter: 'perimeter',
  'area-perimeter': 'areaPerimeter',
  patterns: 'patterns',
  'times-tables': 'times',
  'number-line': 'order',
  'hundred-square': 'order',
  fractions: 'fractions',
  // Full groups and what is left over.
  remainder: 'share',
  // Past the times tables, by splitting.
  'partial-products': { 'long-times': 'longTimes', 'long-share': 'longShare' },
  // Past a thousand: reading and placing numbers, and being nearly right on purpose.
  'large-numbers': { exact: 'bigNumbers', about: 'aboutNumbers' },
  // Turtle Land counts the sums at the end of a land.
  'land-tiles': { add: 'sums20', times: 'times' },
  money: 'money',
  investing: 'investing',
  codes: 'codes',
  'telling-time': 'time',
  calendar: 'calendar',
  'place-value': 'place',
  'geometry-mirror': 'shapes',
  'geometry-pieces': 'shapes',
  'geometry-towers': 'shapes',
  'geometry-solids': 'shapes',
  geometry: 'shapes',
  memory: 'memory',
  planets: 'planets',
  geography: 'geography',
  fitting: 'fitting',
  deduction: 'deduction',
  coordinates: 'coordinates',
  machines: 'machines',
  features: 'features',
  rules: 'rules',
  spelling: 'spelling',
  reading: 'reading',
  body: 'body',
  nature: 'nature',
  electricity: 'electricity',
  history: 'history',
  light: 'light',
  gears: 'gears',
  floating: 'floating',
  directions: 'routes',
  networks: 'networks',
  foresight: 'foresight',
  logic: 'logic',
  'puzzle-squares': { sums: 'plus20', some: 'missing', signs: 'missing', middle: 'missing' },
  'word-problems': 'stories',
  // The castle's campaign: its numbers go to 10, 30 or 100, whatever the child chose.
  'make-ten': 'mixed',
  measurement: { length: 'length', weight: 'weight', equality: 'weight' },
  // Magic Walls: the brick above is the sum of the two below, and any of the three is missing.
  addition: { 'missing-addend': 'missing', 'to-20': 'plus20' },
  'bridging-ten': {
    fill9: 'plus20',
    fill8: 'plus20',
    fill76: 'plus20',
    fillAny: 'plus20',
    down: 'minus20',
    downTake: 'minus20',
    bigUp: 'plus100',
    bigDown: 'minus100',
    bigBig: 'plus100',
    express: 'plus100',
    expressBig: 'minus100',
    fillHead: 'plus20',
    upDown: 'sums20',
    tour: 'sums20',
    downTens: 'minus100',
    overHundred: 'plus100',
    underHundred: 'minus100',
    missing: 'missing',
    bigTour: 'sums100',
    master: 'sums100',
  },
  'mental-strategies': {
    fives: 'plus20',
    partitions: 'plus20',
    tens: 'sums100',
    nines: 'plus100',
    back: 'minus100',
    doubles: 'doubles',
    halving: 'doubles',
    doubleHalve: 'doubles',
    addTake: 'sums20',
    threeMix: 'sums20',
    mixed: 'mixed',
    times: 'mixed',
    four: 'mixed',
    share: 'mixed',
    master: 'mixed',
    backwards: 'mixed',
    noPlus: 'mixed',
    twice: 'mixed',
    timesShare: 'mixed',
    everySpell: 'mixed',
    surprise: 'mixed',
    backFives: 'minus20',
    overshoot: 'sums20',
    bigHops: 'plus100',
    quarters: 'sums100',
    nearTens: 'sums100',
    triples: 'times',
    timesTen: 'times',
    doubleBack: 'doubles',
    thirds: 'doubles',
  },
  fluency: {
    bonds10: 'ten',
    plus10: 'plus20',
    minus10: 'minus20',
    plusMinus20: 'sums20',
    crossTen: 'sums20',
    doubles: 'doubles',
    halves: 'doubles',
    plusMinus100: 'sums100',
    twoDigit: 'sums100',
    twoDigitCarry: 'sums100',
    easyTimes: 'times',
    times34: 'times',
    times6789: 'times',
    hardTimes: 'times',
    bigTimes: 'times',
    missingFactor: 'times',
    shareEasy: 'share',
    shareHard: 'share',
    missingAddend: 'missing',
    mixed: 'mixed',
    bigMix: 'mixed',
    grandMix: 'mixed',
  },
  'dragon-duel': {
    add10: 'plus20',
    take10: 'minus20',
    plusMinus20: 'sums20',
    doubles: 'doubles',
    tens100: 'sums100',
    plus100: 'sums100',
    times: 'times',
    tables: 'times',
    share: 'share',
    missing: 'missing',
    fillTen: 'ten',
    three: 'plus20',
    missing100: 'missing',
    missingTimes: 'times',
    twoStep: 'mixed',
    hundreds: 'sums100',
    timesShare: 'mixed',
    mixed100: 'sums100',
    mixed: 'mixed',
    grand: 'mixed',
  },
};

/** A castle stage's skill, from what it practises and how far its numbers go. */
function practiceSkill({ skill, max }: PracticeConfig): SkillId {
  switch (skill) {
    case 'placeValue':
      return 'place';
    case 'makeTen':
      return 'ten';
    case 'addition':
    case 'crossing':
      return max > 20 ? 'plus100' : 'plus20';
    case 'subtractionSkill':
    case 'subCrossing':
      return max > 20 ? 'minus100' : 'minus20';
    case 'startingNumber':
      return 'missing';
    case 'times':
    case 'missingFactor':
      return 'times';
    case 'halves':
      return 'doubles';
    case 'division':
    case 'timesSharing':
      return 'share';
    case 'mixed':
      return 'mixed';
  }
}

/** The skill a level practises most, or null for a level the report does not know. */
export function skillOf(level: Level): SkillId | null {
  const lesson = lessonSkill(level.id);
  if (lesson) return lesson;
  if (level.practice) return practiceSkill(level.practice);
  const [tag, detail] = level.skills;
  const entry = tag === undefined ? undefined : BY_TAG[tag];
  return typeof entry === 'object' ? (entry[detail ?? ''] ?? null) : (entry ?? null);
}

/** Race stars are for the place, castle and wall stars for how many waves and levels are won. */
const STARS_ARE_NO_ANSWERS: readonly string[] = ['unicorn-race', 'fairy-defense', 'number-wall'];

/** Whether a level's best stars say how well its tasks went. */
export function starsShowSkill(level: Level): boolean {
  return !STARS_ARE_NO_ANSWERS.includes(level.format);
}
