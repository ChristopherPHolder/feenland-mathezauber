import { inject } from '@angular/core';
import { levelStars, WORLD_CATALOG } from './core/catalog';
import type { GameCollection } from './core/collections';
import { ProgressService } from './core/progress';
import { BakeryScores } from './pages/bakery/bakery-scores';
import { TOTAL_STAGES as BRIDGE_FRIENDS } from './pages/bridge/bridge-levels';
import { BridgeScores } from './pages/bridge/bridge-scores';
import { ALL_THINGS, CalendarScores } from './pages/calendar/calendar-scores';
import { ClockScores, TOTAL_FRIENDS } from './pages/clock/clock-scores';
import { earnedHats, hats } from './pages/crocodile/crocodile-score';
import { EXTRA_IDS, extrasJoined, finishedLevels } from './pages/drums/drum-band';
import { ExpressScores, LINE_PIECES } from './pages/express/express-scores';
import { FairScores } from './pages/fair/fair-scores';
import { FAIR_PARTS } from './pages/fair/fair-things';
import { PASSENGERS } from './pages/ferry/ferry-passengers';
import { FerryScores } from './pages/ferry/ferry-scores';
import { FireworkScores } from './pages/fireworks/firework-scores';
import { BOOK_SHAPES } from './pages/fireworks/firework-shapes';
import { GardenScores } from './pages/garden/garden-scores';
import { TOTAL_STAGES as SHOWPIECES } from './pages/glass/glass-levels';
import { GlassScores } from './pages/glass/glass-scores';
import { TOTAL_STAGES as HOUSES } from './pages/gondola/gondola-levels';
import { GondolaScores } from './pages/gondola/gondola-scores';
import { DESIGN_IDS } from './pages/carpet/carpet-designs';
import { CarpetScores } from './pages/carpet/carpet-scores';
import { CREATURE_IDS } from './pages/dive/dive-creatures';
import { DiveScores } from './pages/dive/dive-scores';
import { TOTAL_STAGES as TURTLE_LANDS } from './pages/turtle/turtle-levels';
import { TurtleScores } from './pages/turtle/turtle-scores';
import { TOTAL_STAGES as BUTTERFLIES } from './pages/jam/jam-levels';
import { JamScores } from './pages/jam/jam-scores';
import { TOTAL_STAGES as SOCK_PATTERNS } from './pages/wash/wash-levels';
import { WashScores } from './pages/wash/wash-scores';
import { TOTAL_STAGES as STORIES } from './pages/awake/awake-levels';
import { AwakeScores } from './pages/awake/awake-scores';
import { TOTAL_STAGES as SPACE_CARDS } from './pages/planets/planets-levels';
import { PlanetsScores } from './pages/planets/planets-scores';
import { TOTAL_STAGES as TRAVEL_PHOTOS } from './pages/globe/globe-levels';
import { GlobeScores } from './pages/globe/globe-scores';
import { TOTAL_STAGES as ROBOTS } from './pages/robots/robots-levels';
import { RobotsScores } from './pages/robots/robots-scores';
import { TOTAL_STAGES as MOSAICS } from './pages/dig/dig-levels';
import { DigScores } from './pages/dig/dig-scores';
import { TOTAL_STAGES as NUTS } from './pages/nuts/nuts-levels';
import { NutsScores } from './pages/nuts/nuts-scores';
import { TOTAL_STAGES as BALL } from './pages/ball/ball-levels';
import { BallScores } from './pages/ball/ball-scores';
import { TOTAL_STAGES as EATERS } from './pages/picky/picky-levels';
import { PickyScores } from './pages/picky/picky-scores';
import { TOTAL_STAGES as POPUP_PAGES } from './pages/popup/popup-levels';
import { PopupScores } from './pages/popup/popup-scores';
import { TOTAL_STAGES as XRAY_PHOTOS } from './pages/xray/xray-levels';
import { XrayScores } from './pages/xray/xray-scores';
import { TOTAL_STAGES as WILD_PHOTOS } from './pages/wild/wild-levels';
import { WildScores } from './pages/wild/wild-scores';
import { TOTAL_STAGES as HOUSE_LAMPS } from './pages/volt/volt-levels';
import { VoltScores } from './pages/volt/volt-scores';
import { TOTAL_STAGES as COG_THINGS } from './pages/cogs/cog-levels';
import { CogScores } from './pages/cogs/cog-scores';
import { TOTAL_STAGES as TUB_THINGS } from './pages/tub/tub-levels';
import { TubScores } from './pages/tub/tub-scores';
import { TOTAL_STAGES as RAY_ANIMALS } from './pages/ray/ray-levels';
import { RayScores } from './pages/ray/ray-scores';
import { TOTAL_STAGES as PAINT_POTS } from './pages/paint/paint-levels';
import { PaintScores } from './pages/paint/paint-scores';
import { TOTAL_STAGES as LIBRARY_BOOKS } from './pages/maze/maze-levels';
import { MazeScores } from './pages/maze/maze-scores';
import { TOTAL_STAGES as AGENT_PRIZES } from './pages/agent/agent-levels';
import { AgentScores } from './pages/agent/agent-scores';
import { TOTAL_STAGES as FARM_PRIZES } from './pages/farm/farm-levels';
import { FarmScores } from './pages/farm/farm-scores';
import { TOTAL_STAGES as HOTEL_GUESTS } from './pages/hotel/hotel-levels';
import { HotelScores } from './pages/hotel/hotel-scores';
import { TOTAL_STAGES as MUSEUM_BONES } from './pages/museum/museum-levels';
import { MuseumScores } from './pages/museum/museum-scores';
import { TOTAL_STAGES as SNOW_DOGS } from './pages/snow/snow-levels';
import { SnowScores } from './pages/snow/snow-scores';
import { ALL_LIGHTS, LakeScores } from './pages/lake/lake-scores';
import { GOOD_IDS } from './pages/market/market-levels';
import { MarketScores } from './pages/market/market-scores';
import { STICKERS } from './pages/meadow/meadow-levels';
import { MeadowScores } from './pages/meadow/meadow-scores';
import { TREASURES } from './pages/mine/mine-levels';
import { MineScores } from './pages/mine/mine-scores';
import { levels as WALLS } from './pages/number-wall/number-wall';
import { NumberWallStore } from './pages/number-wall/number-wall-store';
import { TOTAL_STAGES as MEADOWS } from './pages/pasture/pasture-levels';
import { PastureScores } from './pages/pasture/pasture-scores';
import { FRIENDS } from './pages/picnic/picnic-friends';
import { PicnicScores } from './pages/picnic/picnic-scores';
import { ALL_STAMPS, PostScores } from './pages/post/post-scores';
import { TOTAL_STAGES as DISHES } from './pages/scales/scales-levels';
import { ScalesScores } from './pages/scales/scales-scores';
import { StarScores } from './pages/star-catcher/star-scores';
import { ALL_CONSTELLATIONS } from './pages/star-catcher/star-stages';
import { TOTAL_STAGES as TRIPS } from './pages/suitcase/suitcase-levels';
import { SuitcaseScores } from './pages/suitcase/suitcase-scores';
import { TOTAL_STAGES as PLAYS } from './pages/theatre/theatre-levels';
import { TheatreScores } from './pages/theatre/theatre-scores';
import { outfits } from './pages/unicorn-race/outfits';
import { RaceStore } from './pages/unicorn-race/race-store';
import { TOTAL_STAGES as BLANKETS } from './pages/weaver/weaver-levels';
import { WeaverScores } from './pages/weaver/weaver-scores';

type Shelf = Omit<GameCollection, 'game'>;

/**
 * What each game collects, from the score stores the games keep themselves. Nothing here is
 * saved. A game without a collection of its own shows its stars. Call it in an injection context.
 */
export function gameCollections(): readonly GameCollection[] {
  const progress = inject(ProgressService).progress;
  const bakery = inject(BakeryScores);
  const bridge = inject(BridgeScores);
  const calendar = inject(CalendarScores);
  const carpet = inject(CarpetScores);
  const dive = inject(DiveScores);
  const turtle = inject(TurtleScores);
  const jam = inject(JamScores);
  const wash = inject(WashScores);
  const awake = inject(AwakeScores);
  const planets = inject(PlanetsScores);
  const globe = inject(GlobeScores);
  const robots = inject(RobotsScores);
  const mosaics = inject(DigScores);
  const snowDogs = inject(SnowScores);
  const nuts = inject(NutsScores);
  const ball = inject(BallScores);
  const picky = inject(PickyScores);
  const popup = inject(PopupScores);
  const xray = inject(XrayScores);
  const wild = inject(WildScores);
  const volt = inject(VoltScores);
  const hotel = inject(HotelScores);
  const paint = inject(PaintScores);
  const maze = inject(MazeScores);
  const farm = inject(FarmScores);
  const agent = inject(AgentScores);
  const ray = inject(RayScores);
  const cog = inject(CogScores);
  const tub = inject(TubScores);
  const museum = inject(MuseumScores);
  const clock = inject(ClockScores);
  const express = inject(ExpressScores);
  const fair = inject(FairScores);
  const ferry = inject(FerryScores);
  const fireworks = inject(FireworkScores);
  const garden = inject(GardenScores);
  const glass = inject(GlassScores);
  const gondola = inject(GondolaScores);
  const lake = inject(LakeScores);
  const market = inject(MarketScores);
  const meadow = inject(MeadowScores);
  const mine = inject(MineScores);
  const pasture = inject(PastureScores);
  const picnic = inject(PicnicScores);
  const post = inject(PostScores);
  const race = inject(RaceStore);
  const scales = inject(ScalesScores);
  const stars = inject(StarScores);
  const suitcase = inject(SuitcaseScores);
  const theatre = inject(TheatreScores);
  const walls = inject(NumberWallStore);
  const weaver = inject(WeaverScores);

  const shelves: Readonly<Record<string, Shelf>> = {
    'compare-crocodile': { have: () => earnedHats(progress()).length, total: hats.length },
    'mushroom-drums': {
      have: () => extrasJoined(finishedLevels(progress().completed)),
      total: EXTRA_IDS.length,
    },
    fireworks: { have: () => fireworks.book().length, total: BOOK_SHAPES.length },
    meadow: { have: () => meadow.stickers().length, total: STICKERS.length },
    'number-walls': { have: () => walls.starredLevels(), total: WALLS.length },
    'unicorn-race': {
      have: () => outfits.filter((outfit) => race.earned(outfit)).length,
      total: outfits.length,
    },
    bakery: { have: bakery.baked, total: 100 },
    'star-catcher': { have: () => stars.constellations().length, total: ALL_CONSTELLATIONS.length },
    gondola: { have: gondola.village, total: HOUSES },
    picnic: { have: () => picnic.joined().length, total: FRIENDS.length },
    scales: { have: scales.dishes, total: DISHES },
    'beaver-bridge': { have: bridge.lanterns, total: BRIDGE_FRIENDS },
    'story-theatre': { have: theatre.posters, total: PLAYS },
    market: { have: () => market.shelf().length, total: GOOD_IDS.length },
    'clock-tower': { have: () => clock.friends().length, total: TOTAL_FRIENDS },
    'calendar-house': { have: calendar.things, total: ALL_THINGS },
    'gem-mine': {
      have: () => TREASURES.filter((kind) => mine.room()[kind]).length,
      total: TREASURES.length,
    },
    'hundred-garden': { have: garden.fireflies, total: null },
    'wishing-fair': { have: () => fair.lit().length, total: FAIR_PARTS.length },
    'dragon-meadows': { have: pasture.built, total: MEADOWS },
    'glass-workshop': { have: () => glass.gallery().length, total: SHOWPIECES },
    'pattern-weaver': { have: weaver.woven, total: BLANKETS },
    'dragon-post': { have: post.stamps, total: ALL_STAMPS },
    'riddle-express': { have: express.line, total: LINE_PIECES },
    'lantern-lake': { have: lake.lit, total: ALL_LIGHTS },
    'penguin-ferry': { have: () => ferry.passengers().length, total: PASSENGERS.length },
    'flying-carpets': { have: () => carpet.carpets().length, total: DESIGN_IDS.length },
    'deep-dive': { have: () => dive.creatures().length, total: CREATURE_IDS.length },
    'turtle-land': { have: () => turtle.built(), total: TURTLE_LANDS },
    'caterpillar-jam': { have: () => jam.found().length, total: BUTTERFLIES },
    'washing-day': { have: () => wash.found().length, total: SOCK_PATTERNS },
    'who-is-awake': { have: () => awake.found().length, total: STORIES },
    'sleepy-robots': { have: () => robots.found().length, total: ROBOTS },
    'meerkat-dig': { have: () => mosaics.found().length, total: MOSAICS },
    'snow-dogs': { have: () => snowDogs.found().length, total: SNOW_DOGS },
    'nut-machine': { have: () => nuts.found().length, total: NUTS },
    'butterfly-ball': { have: () => ball.found().length, total: BALL },
    'picky-monsters': { have: () => picky.found().length, total: EATERS },
    'popup-book': { have: () => popup.found().length, total: POPUP_PAGES },
    'xray-clinic': { have: () => xray.found().length, total: XRAY_PHOTOS },
    'little-wilderness': { have: () => wild.found().length, total: WILD_PHOTOS },
    'dark-dollhouse': { have: () => volt.found().length, total: HOUSE_LAMPS },
    'music-box': { have: () => cog.found().length, total: COG_THINGS },
    'bathtub-harbour': { have: () => tub.found().length, total: TUB_THINGS },
    'sunbeam-palace': { have: () => ray.found().length, total: RAY_ANIMALS },
    'wet-paint': { have: () => paint.found().length, total: PAINT_POTS },
    'wandering-library': { have: () => maze.found().length, total: LIBRARY_BOOKS },
    'growing-farm': { have: () => farm.found().length, total: FARM_PRIZES },
    'agent-chameleon': { have: () => agent.found().length, total: AGENT_PRIZES },
    'ghost-hotel': { have: () => hotel.found().length, total: HOTEL_GUESTS },
    'time-museum': { have: () => museum.found().length, total: MUSEUM_BONES },
    'runaway-planets': { have: () => planets.found().length, total: SPACE_CARDS },
    'around-the-world': { have: () => globe.found().length, total: TRAVEL_PHOTOS },
    'pack-my-suitcase': { have: suitcase.stickers, total: TRIPS },
  };

  return inject(WORLD_CATALOG)
    .filter(({ id }) => id !== 'school')
    .flatMap(({ chapters }) => chapters)
    .map((chapter) => ({
      game: chapter.id,
      ...(chapter.id === 'dragon-duel'
        ? {
            // The sprite book: a page for every sprite beaten. An old save may know a duel as won
            // without its stars.
            have: () =>
              chapter.levels.filter(
                (level) =>
                  levelStars(level, progress()) > 0 || progress().completed?.includes(level.id),
              ).length,
            total: chapter.levels.length,
          }
        : (shelves[chapter.id] ?? {
            have: () => chapter.levels.reduce((n, level) => n + levelStars(level, progress()), 0),
            total: chapter.levels.length * 3,
          })),
    }));
}
