import { inject, Provider } from '@angular/core';
import { World } from './core/catalog';
import { LEVEL_BESTS } from './core/level-bests';
import { CrocodileScores } from './pages/crocodile/crocodile-scores';
import { LockScores } from './pages/treasure-lock/lock-scores';
import { PotionScores } from './pages/potions/potion-scores';
import { BakeryScores } from './pages/bakery/bakery-scores';
import { DrumScores } from './pages/drums/drum-scores';
import { StarScores } from './pages/star-catcher/star-scores';
import { FireworkScores } from './pages/fireworks/firework-scores';
import { GondolaScores } from './pages/gondola/gondola-scores';
import { MeadowScores } from './pages/meadow/meadow-scores';
import { PicnicScores } from './pages/picnic/picnic-scores';
import { GlassScores } from './pages/glass/glass-scores';
import { ScalesScores } from './pages/scales/scales-scores';
import { MarketScores } from './pages/market/market-scores';
import { ClockScores } from './pages/clock/clock-scores';
import { MineScores } from './pages/mine/mine-scores';
import { GardenScores } from './pages/garden/garden-scores';
import { BridgeScores } from './pages/bridge/bridge-scores';
import { WeaverScores } from './pages/weaver/weaver-scores';
import { FairScores } from './pages/fair/fair-scores';
import { PastureScores } from './pages/pasture/pasture-scores';
import { SuitcaseScores } from './pages/suitcase/suitcase-scores';
import { CalendarScores } from './pages/calendar/calendar-scores';
import { PostScores } from './pages/post/post-scores';
import { ExpressScores } from './pages/express/express-scores';
import { ferryLevels } from './pages/ferry/ferry-levels';
import { FerryScores } from './pages/ferry/ferry-scores';
import { LakeScores } from './pages/lake/lake-scores';
import { TheatreScores } from './pages/theatre/theatre-scores';
import { practiceLevels } from './core/practice';
import { comparisonLevels } from './pages/crocodile/comparison-levels';
import { raceLevelEntries } from './pages/unicorn-race/race-levels';
import { lockLevels } from './pages/treasure-lock/lock-levels';
import { potionLevels } from './pages/potions/potion-levels';
import { bakeryLevels } from './pages/bakery/bakery-levels';
import { drumLevels } from './pages/drums/drum-levels';
import { starLevels } from './pages/star-catcher/star-stages';
import { fireworkCatalogLevels } from './pages/fireworks/firework-stages';
import { gondolaLevels } from './pages/gondola/gondola-levels';
import { meadowLevels } from './pages/meadow/meadow-levels';
import { picnicLevels } from './pages/picnic/picnic-stages';
import { glassLevels } from './pages/glass/glass-levels';
import { scalesLevels } from './pages/scales/scales-levels';
import { duelLevels } from './pages/dragon-duel/duel-levels';
import { DuelScores } from './pages/dragon-duel/duel-scores';
import { mineCatalog } from './pages/mine/mine-levels';
import { gardenLevels } from './pages/garden/garden-levels';
import { bridgeLevels } from './pages/bridge/bridge-levels';
import { weaverLevels } from './pages/weaver/weaver-levels';
import { fairLevels } from './pages/fair/fair-levels';
import { pastureLevels } from './pages/pasture/pasture-levels';
import { suitcaseLevels } from './pages/suitcase/suitcase-levels';
import { calendarLevels } from './pages/calendar/calendar-levels';
import { postLevels } from './pages/post/post-levels';
import { expressLevels } from './pages/express/express-levels';
import { carpetLevels } from './pages/carpet/carpet-levels';
import { CarpetScores } from './pages/carpet/carpet-scores';
import { diveLevels } from './pages/dive/dive-levels';
import { DiveScores } from './pages/dive/dive-scores';
import { turtleLevels } from './pages/turtle/turtle-levels';
import { TurtleScores } from './pages/turtle/turtle-scores';
import { jamLevels } from './pages/jam/jam-levels';
import { JamScores } from './pages/jam/jam-scores';
import { washLevels } from './pages/wash/wash-levels';
import { WashScores } from './pages/wash/wash-scores';
import { awakeLevels } from './pages/awake/awake-levels';
import { AwakeScores } from './pages/awake/awake-scores';
import { planetsLevels } from './pages/planets/planets-levels';
import { PlanetsScores } from './pages/planets/planets-scores';
import { globeLevels } from './pages/globe/globe-levels';
import { GlobeScores } from './pages/globe/globe-scores';
import { robotsLevels } from './pages/robots/robots-levels';
import { RobotsScores } from './pages/robots/robots-scores';
import { digLevels } from './pages/dig/dig-levels';
import { DigScores } from './pages/dig/dig-scores';
import { nutsLevels } from './pages/nuts/nuts-levels';
import { NutsScores } from './pages/nuts/nuts-scores';
import { ballLevels } from './pages/ball/ball-levels';
import { BallScores } from './pages/ball/ball-scores';
import { pickyLevels } from './pages/picky/picky-levels';
import { PickyScores } from './pages/picky/picky-scores';
import { popupLevels } from './pages/popup/popup-levels';
import { PopupScores } from './pages/popup/popup-scores';
import { xrayLevels } from './pages/xray/xray-levels';
import { XrayScores } from './pages/xray/xray-scores';
import { wildLevels } from './pages/wild/wild-levels';
import { WildScores } from './pages/wild/wild-scores';
import { voltLevels } from './pages/volt/volt-levels';
import { VoltScores } from './pages/volt/volt-scores';
import { cogLevels } from './pages/cogs/cog-levels';
import { CogScores } from './pages/cogs/cog-scores';
import { tubLevels } from './pages/tub/tub-levels';
import { TubScores } from './pages/tub/tub-scores';
import { rayLevels } from './pages/ray/ray-levels';
import { RayScores } from './pages/ray/ray-scores';
import { paintLevels } from './pages/paint/paint-levels';
import { PaintScores } from './pages/paint/paint-scores';
import { mazeLevels } from './pages/maze/maze-levels';
import { MazeScores } from './pages/maze/maze-scores';
import { agentLevels } from './pages/agent/agent-levels';
import { AgentScores } from './pages/agent/agent-scores';
import { farmLevels } from './pages/farm/farm-levels';
import { FarmScores } from './pages/farm/farm-scores';
import { hotelLevels } from './pages/hotel/hotel-levels';
import { HotelScores } from './pages/hotel/hotel-scores';
import { museumLevels } from './pages/museum/museum-levels';
import { MuseumScores } from './pages/museum/museum-scores';
import { snowLevels } from './pages/snow/snow-levels';
import { SnowScores } from './pages/snow/snow-scores';
import { lakeLevels } from './pages/lake/lake-levels';
import { theatreLevels } from './pages/theatre/theatre-levels';
import { marketLevels } from './pages/market/market-levels';
import { clockLevels } from './pages/clock/clock-stages';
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
      {
        id: 'deep-dive',
        title: 'diveChapter',
        description: 'diveChapterHelp',
        emblem: '🐙',
        levels: diveLevels,
      },
      {
        id: 'washing-day',
        title: 'washChapter',
        description: 'washChapterHelp',
        emblem: '🧦',
        levels: washLevels,
      },
      {
        id: 'who-is-awake',
        title: 'awakeChapter',
        description: 'awakeChapterHelp',
        emblem: '🦇',
        levels: awakeLevels,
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
        id: 'beaver-bridge',
        title: 'bridgeChapter',
        description: 'bridgeChapterHelp',
        emblem: '🦫',
        levels: bridgeLevels,
      },
      {
        id: 'story-theatre',
        title: 'theatreChapter',
        description: 'theatreChapterHelp',
        emblem: '🎭',
        levels: theatreLevels,
      },
      {
        id: 'market',
        title: 'marketChapter',
        description: 'marketChapterHelp',
        emblem: '🛍️',
        levels: marketLevels,
      },
      {
        id: 'growing-farm',
        title: 'farmChapter',
        description: 'farmChapterHelp',
        emblem: '🚜',
        levels: farmLevels,
      },
      {
        id: 'clock-tower',
        title: 'clockChapter',
        description: 'clockChapterHelp',
        emblem: '🕰️',
        levels: clockLevels,
      },
      {
        id: 'calendar-house',
        title: 'calChapter',
        description: 'calChapterHelp',
        emblem: '🗓️',
        levels: calendarLevels,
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
      {
        id: 'hundred-garden',
        title: 'gardenChapter',
        description: 'gardenChapterHelp',
        emblem: '🐇',
        levels: gardenLevels,
      },
      {
        id: 'wishing-fair',
        title: 'fairChapter',
        description: 'fairChapterHelp',
        emblem: '🎡',
        levels: fairLevels,
      },
      {
        id: 'dragon-meadows',
        title: 'pastureChapter',
        description: 'pastureChapterHelp',
        emblem: '🌿',
        levels: pastureLevels,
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
        id: 'wet-paint',
        title: 'paintChapter',
        description: 'paintChapterHelp',
        emblem: '🖌️',
        levels: paintLevels,
      },
      {
        id: 'wandering-library',
        title: 'mazeChapter',
        description: 'mazeChapterHelp',
        emblem: '📚',
        levels: mazeLevels,
      },
      {
        id: 'glass-workshop',
        title: 'glassChapter',
        description: 'glassChapterHelp',
        emblem: '🪟',
        levels: glassLevels,
      },
      {
        id: 'pattern-weaver',
        title: 'weaverChapter',
        description: 'weaverChapterHelp',
        emblem: '🧶',
        levels: weaverLevels,
      },
      {
        id: 'dragon-post',
        title: 'postChapter',
        description: 'postChapterHelp',
        emblem: '✉️',
        levels: postLevels,
      },
      {
        id: 'riddle-express',
        title: 'expressChapter',
        description: 'expressChapterHelp',
        emblem: '🚂',
        levels: expressLevels,
      },
      {
        id: 'lantern-lake',
        title: 'lakeChapter',
        description: 'lakeChapterHelp',
        emblem: '🏮',
        levels: lakeLevels,
      },
      {
        id: 'penguin-ferry',
        title: 'ferryChapter',
        description: 'ferryChapterHelp',
        emblem: '🐧',
        levels: ferryLevels,
      },
      {
        id: 'flying-carpets',
        title: 'carpetChapter',
        description: 'carpetChapterHelp',
        emblem: '🧶',
        levels: carpetLevels,
      },
      {
        id: 'turtle-land',
        title: 'turtleChapter',
        description: 'turtleChapterHelp',
        emblem: '🐢',
        levels: turtleLevels,
      },
      {
        id: 'caterpillar-jam',
        title: 'jamChapter',
        description: 'jamChapterHelp',
        emblem: '🐛',
        levels: jamLevels,
      },
      {
        id: 'sleepy-robots',
        title: 'robotsChapter',
        description: 'robotsChapterHelp',
        emblem: '🤖',
        levels: robotsLevels,
      },
      {
        id: 'meerkat-dig',
        title: 'digChapter',
        description: 'digChapterHelp',
        emblem: '🏺',
        levels: digLevels,
      },
      {
        id: 'snow-dogs',
        title: 'snowChapter',
        description: 'snowChapterHelp',
        emblem: '🐕',
        levels: snowLevels,
      },
      {
        id: 'nut-machine',
        title: 'nutsChapter',
        description: 'nutsChapterHelp',
        emblem: '🌰',
        levels: nutsLevels,
      },
      {
        id: 'butterfly-ball',
        title: 'ballChapter',
        description: 'ballChapterHelp',
        emblem: '🦋',
        levels: ballLevels,
      },
      {
        id: 'picky-monsters',
        title: 'pickyChapter',
        description: 'pickyChapterHelp',
        emblem: '👾',
        levels: pickyLevels,
      },
    ],
  },
  {
    // The first games that are not maths: remembering, in order.
    id: 'memory',
    title: 'memoryWorld',
    description: 'memoryWorldPreview',
    emblem: '🧳',
    color: '#8a4a2a',
    ground: '#fbe9d6',
    chapters: [
      {
        id: 'pack-my-suitcase',
        title: 'suitcaseChapter',
        description: 'suitcaseChapterHelp',
        emblem: '🧳',
        levels: suitcaseLevels,
      },
    ],
  },
  {
    // What there is to find out about the world: things to know, not to work out.
    id: 'discover',
    title: 'discoverWorld',
    description: 'discoverWorldPreview',
    emblem: '🪐',
    color: '#43389a',
    ground: '#e6e2fb',
    chapters: [
      {
        id: 'runaway-planets',
        title: 'planetsChapter',
        description: 'planetsChapterHelp',
        emblem: '🪐',
        levels: planetsLevels,
      },
      {
        id: 'around-the-world',
        title: 'globeChapter',
        description: 'globeChapterHelp',
        emblem: '🌍',
        levels: globeLevels,
      },
      {
        id: 'popup-book',
        title: 'popupChapter',
        description: 'popupChapterHelp',
        emblem: '📖',
        levels: popupLevels,
      },
      {
        id: 'agent-chameleon',
        title: 'agentChapter',
        description: 'agentChapterHelp',
        emblem: '🦎',
        levels: agentLevels,
      },
      {
        id: 'xray-clinic',
        title: 'xrayChapter',
        description: 'xrayChapterHelp',
        emblem: '🩻',
        levels: xrayLevels,
      },
      {
        id: 'little-wilderness',
        title: 'wildChapter',
        description: 'wildChapterHelp',
        emblem: '🦊',
        levels: wildLevels,
      },
      {
        id: 'dark-dollhouse',
        title: 'voltChapter',
        description: 'voltChapterHelp',
        emblem: '💡',
        levels: voltLevels,
      },
      {
        id: 'sunbeam-palace',
        title: 'rayChapter',
        description: 'rayChapterHelp',
        emblem: '🪞',
        levels: rayLevels,
      },
      {
        id: 'music-box',
        title: 'cogChapter',
        description: 'cogChapterHelp',
        emblem: '⚙️',
        levels: cogLevels,
      },
      {
        id: 'bathtub-harbour',
        title: 'tubChapter',
        description: 'tubChapterHelp',
        emblem: '🛁',
        levels: tubLevels,
      },
      {
        id: 'ghost-hotel',
        title: 'hotelChapter',
        description: 'hotelChapterHelp',
        emblem: '👻',
        levels: hotelLevels,
      },
      {
        id: 'time-museum',
        title: 'museumChapter',
        description: 'museumChapterHelp',
        emblem: '🦕',
        levels: museumLevels,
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

/** Gives the games hub every game's best points per level as `LEVEL_BESTS`. */
export function provideLevelBests(): Provider {
  return {
    provide: LEVEL_BESTS,
    useFactory: () => [
      inject(CrocodileScores).best,
      inject(LockScores).best,
      inject(PotionScores).best,
      inject(BakeryScores).best,
      inject(DrumScores).best,
      inject(StarScores).best,
      inject(FireworkScores).best,
      inject(GondolaScores).best,
      inject(MeadowScores).best,
      inject(PicnicScores).best,
      inject(GlassScores).best,
      inject(ScalesScores).best,
      inject(MarketScores).best,
      inject(ClockScores).best,
      inject(MineScores).best,
      inject(GardenScores).best,
      inject(BridgeScores).best,
      inject(WeaverScores).best,
      inject(FairScores).best,
      inject(PastureScores).best,
      inject(SuitcaseScores).best,
      inject(TheatreScores).best,
      inject(PostScores).best,
      inject(ExpressScores).best,
      inject(LakeScores).best,
      inject(FerryScores).best,
      inject(CarpetScores).best,
      inject(DiveScores).best,
      inject(TurtleScores).best,
      inject(JamScores).best,
      inject(WashScores).best,
      inject(AwakeScores).best,
      inject(PlanetsScores).best,
      inject(GlobeScores).best,
      inject(RobotsScores).best,
      inject(DigScores).best,
      inject(SnowScores).best,
      inject(NutsScores).best,
      inject(BallScores).best,
      inject(PickyScores).best,
      inject(PopupScores).best,
      inject(XrayScores).best,
      inject(WildScores).best,
      inject(VoltScores).best,
      inject(HotelScores).best,
      inject(PaintScores).best,
      inject(MazeScores).best,
      inject(FarmScores).best,
      inject(AgentScores).best,
      inject(RayScores).best,
      inject(CogScores).best,
      inject(TubScores).best,
      inject(MuseumScores).best,
      inject(CalendarScores).best,
      inject(DuelScores).best,
    ],
  };
}
