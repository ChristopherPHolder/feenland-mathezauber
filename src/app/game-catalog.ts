import { World } from './core/catalog';
import { practiceLevels } from './core/practice';
import { comparisonLevels } from './pages/crocodile/comparison';
import { raceLevelEntries } from './pages/unicorn-race/race-questions';
import { lockLevels } from './pages/treasure-lock/lock-puzzles';
import { potionLevels } from './pages/potions/potion-puzzles';
import { bakeryLevels } from './pages/bakery/bakery-levels';
import { drumLevels } from './pages/drums/drum-patterns';
import { starLevels } from './pages/star-catcher/star-levels';
import { fireworkCatalogLevels } from './pages/fireworks/firework-levels';
import { gondolaLevels } from './pages/gondola/gondola-levels';
import { meadowLevels } from './pages/meadow/meadow-levels';
import { picnicLevels } from './pages/picnic/picnic-levels';
import { glassLevels } from './pages/glass/glass-levels';
import { scalesLevels } from './pages/scales/scales-levels';
import { duelLevels } from './pages/dragon-duel/duel';
import { mineCatalog } from './pages/mine/mine-math';
import { marketLevels } from './pages/market/market-levels';
import { clockLevels } from './pages/clock/clock-levels';
import { schoolbookLevels } from './core/schoolbook/schoolbook';

/**
 * The composition root of the content: every world, chapter and level, assembled from the level
 * lists each game owns. `app.config.ts` provides it as `WORLD_CATALOG`.
 */
// World, chapter and level IDs are part of saved progress and bookmarks; keep them stable.
export const worlds: readonly World[] = [
  {
    id: 'numbers',
    title: 'numbers',
    description: 'numbersPreview',
    emblem: '🌱',
    color: '#28604b',
    ground: '#dfefe3',
    chapters: [
      {
        id: 'friends-of-ten',
        title: 'fairyCastle',
        description: 'fairyGameDescription',
        emblem: '🏰',
        levels: [
          {
            id: 'defend-fairy-castle',
            title: 'fairyCastle',
            description: 'fairyBattleDescription',
            skills: ['make-ten'],
            format: 'fairy-defense',
            group: 'castleWaveTopic',
          },
          // The path to 30 stages are castle battles with their own question sets.
          ...practiceLevels,
        ],
      },
      {
        id: 'compare-crocodile',
        title: 'crocodileChapter',
        description: 'crocodileChapterHelp',
        emblem: '🐊',
        levels: comparisonLevels,
      },
      {
        id: 'mushroom-drums',
        title: 'drumsChapter',
        description: 'drumsChapterHelp',
        emblem: '🥁',
        levels: drumLevels,
      },
      {
        id: 'fireworks',
        title: 'fireworksChapter',
        description: 'fireworksChapterHelp',
        emblem: '🎆',
        levels: fireworkCatalogLevels,
      },
      {
        id: 'meadow',
        title: 'meadowChapter',
        description: 'meadowChapterHelp',
        emblem: '🐸',
        levels: meadowLevels,
      },
    ],
  },
  {
    id: 'tens',
    title: 'tens',
    description: 'tensPreview',
    emblem: '✨',
    color: '#315d84',
    ground: '#dfeefa',
    chapters: [
      {
        id: 'number-walls',
        title: 'numberWalls',
        description: 'numberWallDescription',
        emblem: '🧱',
        levels: [
          {
            id: 'number-wall',
            title: 'numberWall',
            description: 'numberWallDescription',
            skills: ['addition', 'missing-addend'],
            format: 'number-wall',
          },
        ],
      },
      {
        id: 'unicorn-race',
        title: 'raceChapter',
        description: 'raceChapterHelp',
        emblem: '🦄',
        levels: raceLevelEntries,
      },
      {
        id: 'treasure-lock',
        title: 'lockChapter',
        description: 'lockChapterHelp',
        emblem: '🗝️',
        levels: lockLevels,
      },
      {
        id: 'potions',
        title: 'potionChapter',
        description: 'potionChapterHelp',
        emblem: '🧪',
        levels: potionLevels,
      },
      {
        id: 'bakery',
        title: 'bakeryChapter',
        description: 'bakeryChapterHelp',
        emblem: '🍪',
        levels: bakeryLevels,
      },
      {
        id: 'star-catcher',
        title: 'starCatcherChapter',
        description: 'starCatcherChapterHelp',
        emblem: '🌠',
        levels: starLevels,
      },
      {
        id: 'gondola',
        title: 'gondolaChapter',
        description: 'gondolaChapterHelp',
        emblem: '🚡',
        levels: gondolaLevels,
      },
      {
        id: 'picnic',
        title: 'picnicChapter',
        description: 'picnicChapterHelp',
        emblem: '🧺',
        levels: picnicLevels,
      },
      {
        id: 'scales',
        title: 'scalesChapter',
        description: 'scalesChapterHelp',
        emblem: '⚖️',
        levels: scalesLevels,
      },
      {
        id: 'market',
        title: 'marketChapter',
        description: 'marketChapterHelp',
        emblem: '🛍️',
        levels: marketLevels,
      },
      {
        id: 'clock-tower',
        title: 'clockChapter',
        description: 'clockChapterHelp',
        emblem: '🕰️',
        levels: clockLevels,
      },
      {
        id: 'dragon-duel',
        title: 'duelChapter',
        description: 'duelChapterHelp',
        emblem: '🐉',
        levels: duelLevels,
      },
      {
        id: 'gem-mine',
        title: 'mineChapter',
        description: 'mineChapterHelp',
        emblem: '💎',
        levels: mineCatalog,
      },
    ],
  },
  {
    id: 'shapes',
    title: 'shapes',
    description: 'shapesPreview',
    emblem: '💎',
    color: '#5b4a8a',
    ground: '#ece6f7',
    chapters: [
      {
        id: 'glass-workshop',
        title: 'glassChapter',
        description: 'glassChapterHelp',
        emblem: '🪟',
        levels: glassLevels,
      },
    ],
  },
  {
    // The class's maths book, lesson by lesson. Last in the catalog so recommendations keep
    // following the games; the hub shows it first.
    id: 'school',
    title: 'schoolWorld',
    description: 'schoolWorldPreview',
    emblem: '📘',
    color: '#2c4a86',
    ground: '#e2e8f5',
    chapters: [
      {
        id: 'zahlenreise-2',
        title: 'zahlenreiseChapter',
        description: 'zahlenreiseChapterHelp',
        emblem: '📘',
        levels: schoolbookLevels,
      },
    ],
  },
];
