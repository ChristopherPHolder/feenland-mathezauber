import type { Chapter, Level, World } from '../catalog';

/**
 * How hard a game is, in school years: 1 is the start of grade 1 (about age 6), 2 the start of
 * grade 2. A game's levels run from the first number to the second, easiest first, so one row
 * per game rates every level. The adventure uses it to start a child in the right place.
 */
const SPANS: Readonly<Record<string, readonly [number, number]>> = {
  fireworks: [0.8, 2.4],
  'compare-crocodile': [1, 3.4],
  'pattern-weaver': [1, 3.2],
  'friends-of-ten': [1.2, 3.6],
  'star-catcher': [1.2, 3.6],
  'clock-tower': [1.2, 3.2],
  'dragon-duel': [1.2, 4],
  'unicorn-race': [1.3, 3.6],
  'number-walls': [1.3, 3],
  'pack-my-suitcase': [1.2, 4.4],
  'story-theatre': [1.2, 3.6],
  'dragon-post': [1.2, 3.4],
  'riddle-express': [1.2, 3.6],
  'lantern-lake': [1.2, 3.6],
  'calendar-house': [1.2, 3.4],
  meadow: [1.4, 3],
  market: [1.4, 3.2],
  'hundred-garden': [1.4, 2.8],
  'glass-workshop': [1.4, 3.2],
  'mushroom-drums': [1.6, 3.4],
  gondola: [1.6, 3],
  'gem-mine': [1.6, 3.4],
  'penguin-ferry': [2, 3.8],
  'flying-carpets': [2.6, 4.2],
  'deep-dive': [2.4, 4],
  'turtle-land': [1.5, 3.6],
  'caterpillar-jam': [1.2, 4],
  'washing-day': [1.2, 4],
  'who-is-awake': [1.1, 3.8],
  'runaway-planets': [1, 3.8],
  'around-the-world': [1, 4],
  'sleepy-robots': [1, 4],
  'meerkat-dig': [1, 4],
  'snow-dogs': [2, 4],
  'nut-machine': [1.4, 4.2],
  'butterfly-ball': [1, 4],
  'picky-monsters': [1, 4],
  'popup-book': [1.2, 4],
  'xray-clinic': [1.2, 4],
  'little-wilderness': [1.2, 4],
  'dark-dollhouse': [1.2, 4],
  'time-museum': [1.2, 4.3],
  'ghost-hotel': [1.4, 4.2],
  'wet-paint': [1.3, 4],
  'wandering-library': [1.1, 4],
  'growing-farm': [1.2, 4],
  'agent-chameleon': [1.4, 4.2],
  'sunbeam-palace': [1.2, 4.2],
  'music-box': [1, 4.2],
  'bathtub-harbour': [1, 4.2],
  scales: [1.6, 3.6],
  'wishing-fair': [1.6, 3.6],
  potions: [1.8, 3.8],
  'dragon-meadows': [1.8, 3.8],
  'treasure-lock': [2, 3.8],
  'beaver-bridge': [2, 3.6],
  picnic: [2.2, 3.8],
  bakery: [2.4, 3.8],
};
/** A game nobody has rated yet runs through all of it. */
const ANY: readonly [number, number] = [1.2, 3.4];

export const RATED_GAMES = Object.keys(SPANS);

export function levelYear(chapter: Chapter, level: Level): number {
  const [from, to] = SPANS[chapter.id] ?? ANY;
  const last = chapter.levels.length - 1;
  return last > 0 ? from + ((to - from) * chapter.levels.indexOf(level)) / last : from;
}

/** Where a child of this age probably is, before they have played anything. */
export function ageYear(age: number | null): number {
  if (age === null) return 1.3;
  return Math.max(0.8, Math.min(3.6, 1.2 + (age - 6) * 0.9));
}

/** A level the adventure may send a child to, with its game and how hard it is. */
export interface AdventureLevel {
  readonly id: string;
  readonly game: string;
  readonly year: number;
}

/**
 * Every level the adventure can pick. The school book is followed page by page, not picked
 * from, and a game that is one level of its own making (the castle's waves, the magic walls)
 * keeps its own path.
 */
export function adventureLevels(catalog: readonly World[]): readonly AdventureLevel[] {
  return catalog
    .filter((world) => world.id !== 'school')
    .flatMap((world) => world.chapters)
    .flatMap((chapter) =>
      chapter.levels
        .filter(
          (level) =>
            !level.playtest && level.format !== 'fairy-defense' && level.format !== 'number-wall',
        )
        .map((level) => ({
          id: level.id,
          game: chapter.id,
          year: levelYear(chapter, level),
        })),
    );
}
