import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { CompletionService } from './core/completion';
import { CompletionRoute } from './pages/completion/completion-route';
import { CrocodileRoute } from './pages/crocodile/crocodile-route';
import { CastleRoute, PracticeCastleRoute } from './pages/fairy-defense/castle-route';
import { GamesRoute } from './pages/games/games-route';
import { ValleyRoute } from './pages/valley/valley-route';
import { HatcheryRoute } from './pages/hatchery/hatchery-route';
import { WallRoute } from './pages/number-wall/wall-route';
import { SettingsRoute } from './pages/settings/settings-route';
import { PrivacyRoute } from './pages/privacy/privacy-route';
import { MoveRoute } from './pages/move/move-route';
import { SkyRoute } from './pages/sky/sky-route';
import { TodayRoute } from './pages/today/today-route';
import { LockRoute } from './pages/treasure-lock/lock-route';
import { PotionRoute } from './pages/potions/potion-route';
import { BakeryRoute } from './pages/bakery/bakery-route';
import { DrumRoute } from './pages/drums/drum-route';
import { StarRoute } from './pages/star-catcher/star-route';
import { FireworkRoute } from './pages/fireworks/firework-route';
import { GondolaRoute } from './pages/gondola/gondola-route';
import { MeadowRoute } from './pages/meadow/meadow-route';
import { PicnicRoute } from './pages/picnic/picnic-route';
import { GlassRoute } from './pages/glass/glass-route';
import { ScalesRoute } from './pages/scales/scales-route';
import { DragonDuelRoute } from './pages/dragon-duel/dragon-duel-route';
import { TogetherRoute } from './pages/together/together-route';
import { TreasuresRoute } from './pages/treasures/treasures-route';
import { MarketRoute } from './pages/market/market-route';
import { MarketRoomRoute } from './pages/market/market-room-route';
import { ClockRoute } from './pages/clock/clock-route';
import { MineRoute } from './pages/mine/mine-route';
import { GardenRoute } from './pages/garden/garden-route';
import { BridgeRoute } from './pages/bridge/bridge-route';
import { WeaverRoute } from './pages/weaver/weaver-route';
import { FairRoute } from './pages/fair/fair-route';
import { PastureRoute } from './pages/pasture/pasture-route';
import { SuitcaseRoute } from './pages/suitcase/suitcase-route';
import { PostRoute } from './pages/post/post-route';
import { ExpressRoute } from './pages/express/express-route';
import { FerryRoute } from './pages/ferry/ferry-route';
import { CarpetRoute } from './pages/carpet/carpet-route';
import { DiveRoute } from './pages/dive/dive-route';
import { TurtleRoute } from './pages/turtle/turtle-route';
import { JamRoute } from './pages/jam/jam-route';
import { WashRoute } from './pages/wash/wash-route';
import { AwakeRoute } from './pages/awake/awake-route';
import { PlanetsRoute } from './pages/planets/planets-route';
import { GlobeRoute } from './pages/globe/globe-route';
import { RobotsRoute } from './pages/robots/robots-route';
import { DigRoute } from './pages/dig/dig-route';
import { NutsRoute } from './pages/nuts/nuts-route';
import { BallRoute } from './pages/ball/ball-route';
import { PickyRoute } from './pages/picky/picky-route';
import { PopupRoute } from './pages/popup/popup-route';
import { XrayRoute } from './pages/xray/xray-route';
import { WildRoute } from './pages/wild/wild-route';
import { VoltRoute } from './pages/volt/volt-route';
import { HotelRoute } from './pages/hotel/hotel-route';
import { MuseumRoute } from './pages/museum/museum-route';
import { PaintRoute } from './pages/paint/paint-route';
import { MazeRoute } from './pages/maze/maze-route';
import { AgentRoute } from './pages/agent/agent-route';
import { FarmRoute } from './pages/farm/farm-route';
import { CogRoute } from './pages/cogs/cog-route';
import { TubRoute } from './pages/tub/tub-route';
import { RayRoute } from './pages/ray/ray-route';
import { SnowRoute } from './pages/snow/snow-route';
import { LakeRoute } from './pages/lake/lake-route';
import { CalendarRoute } from './pages/calendar/calendar-route';
import { TheatreRoute } from './pages/theatre/theatre-route';
import { RaceRoute } from './pages/unicorn-race/race-route';
import { WelcomeRoute } from './pages/welcome/welcome-route';
import {
  ClassDeviceRoute,
  KidLoginRoute,
  MyPlayerRoute,
  NewPlayerRoute,
  StartRoute,
} from './pages/start/start-route';
import { accountRoutes } from './pages/account/account-routes';
import { peopleRoutes } from './pages/admin/people-route';
import { UsageRoute } from './pages/admin/usage-route';
import { playerGuard } from './core/players/player-guard';
import { LessonRoute } from './pages/lesson/lesson-route';
import { lessonGames } from './core/schoolbook/lesson-games';
import { lessonById } from './core/schoolbook/syllabus';
import { bookTrailGuard } from './core/schoolbook/book-trail';
/**
 * Every game and every level is reachable directly: nothing here checks progress.
 * The only guard protects the completion receipt from being faked through a URL; above it,
 * the player guard sends a device where nobody has chosen who plays to the start screen.
 *
 * Each route is a tiny shell, bundled up front, so a tap commits the navigation at once and
 * shows a loader in the game's colours; the page itself still downloads lazily, inside the
 * shell's `@defer` block.
 */
const pages: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: WelcomeRoute,
  },
  {
    path: 'games',
    // The school book has its own page; older links to its cards in the hub land there.
    canActivate: [
      (_route, state) => {
        const router = inject(Router);
        const fragment = router.parseUrl(state.url).fragment;
        return fragment && /^(?:zr2-|zahlenreise-2$|school$)/.test(fragment)
          ? router.createUrlTree(['/book'], { fragment })
          : true;
      },
    ],
    component: GamesRoute,
  },
  // Today's adventure: three stops and a page of the story (`?page=<number>` reads it).
  { path: 'today', component: TodayRoute },
  // The starry sky: one star per fact to know by heart, gold once it sits (docs/facts.md).
  { path: 'sky', component: SkyRoute },
  // My treasures: what the child has collected in every game.
  { path: 'treasures', component: TreasuresRoute },
  // The school book: the hub's page showing only the book, so a child can stay in it all week.
  { path: 'book', component: GamesRoute, data: { shelf: 'book' } },
  // A school-book lesson and the games it can be played in.
  {
    path: 'lesson/:id',
    // A lesson the book does not have (a mistyped or old link) opens the book, not an empty page.
    canActivate: [
      (route) => !!lessonById(route.paramMap.get('id')) || inject(Router).createUrlTree(['/book']),
    ],
    component: LessonRoute,
  },
  // A lesson fed to the crocodile: its snacks compare the lesson's own sums.
  {
    matcher: (segments) =>
      segments.length === 3 &&
      segments[0].path === 'lesson' &&
      /^zr2-\d{1,3}(?:-\d{1,2})?$/.test(segments[1].path) &&
      segments[2].path === 'crocodile' &&
      lessonGames(segments[1].path).some((entry) => entry.game === 'crocodile')
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: CrocodileRoute,
  },
  // A rope pull for two children on one device (issue #756): no levels, stars or records.
  { path: 'together', data: { focusedGame: true }, component: TogetherRoute },
  { path: 'hatchery', component: HatcheryRoute },
  // The Dragon Valley, where star seeds grow.
  { path: 'valley', component: ValleyRoute, data: { focusedGame: true } },
  { path: 'start', component: StartRoute },
  { path: 'start/new', component: NewPlayerRoute },
  { path: 'start/me', component: MyPlayerRoute },
  { path: 'start/login', component: KidLoginRoute },
  { path: 'start/device', component: ClassDeviceRoute },
  // The grown-up pages (issue #514): sign-up and sign-in, families and classrooms, kids.
  ...accountRoutes,
  // The owner's private admin pages: the usage dashboard (issue #591) and people.
  { path: 'admin', pathMatch: 'full', redirectTo: 'admin/usage' },
  { path: 'admin/usage', component: UsageRoute },
  ...peopleRoutes,
  { path: 'settings', component: SettingsRoute },
  { path: 'privacy', component: PrivacyRoute },
  // Progress brought over from the old address (issue #597); open before anyone plays.
  { path: 'move', component: MoveRoute },
  // Older bookmarks of the world map, a world or a chapter land on that game in the hub.
  { path: 'worlds', pathMatch: 'full', redirectTo: 'games' },
  {
    path: 'worlds/:id',
    pathMatch: 'full',
    redirectTo: ({ params }) =>
      inject(Router).createUrlTree(['/games'], { fragment: params['id'] }),
  },
  {
    path: 'worlds/:worldId/chapters/:chapterId',
    redirectTo: ({ params }) =>
      inject(Router).createUrlTree(['/games'], { fragment: params['chapterId'] }),
  },
  {
    path: 'adventure/defend-fairy-castle',
    data: { focusedGame: true },
    component: CastleRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^(?:practice-30-(?:[1-9]|[123][0-9]|40)|zr2-\d{1,3}(?:-\d{1,2})?)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: PracticeCastleRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^crocodile-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: CrocodileRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^unicorn-race-(?:[1-9]|1[0-9]|2[0-2])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: RaceRoute,
  },
  // A school-book lesson run as a unicorn race: /lesson/zr2-31/race.
  {
    matcher: (segments) =>
      segments.length === 3 &&
      segments[0].path === 'lesson' &&
      /^zr2-\d{1,3}(?:-\d{1,2})?$/.test(segments[1].path) &&
      segments[2].path === 'race'
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: RaceRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^treasure-lock-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: LockRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^potion-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: PotionRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^bakery-([1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: BakeryRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^glass-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: GlassRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^drums-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: DrumRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^star-catcher-([1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: StarRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^fireworks-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: FireworkRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^gondola-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: GondolaRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^meadow-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: MeadowRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^picnic-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: PicnicRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^scales-(?:[1-9]|1[0-5])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: ScalesRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^market-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: MarketRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^clock-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: ClockRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^dragon-duel-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: DragonDuelRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^mine-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: MineRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^garden-(?:[1-9]|1[0-5])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: GardenRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^bridge-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: BridgeRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^weaver-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: WeaverRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^fair-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: FairRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^pasture-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: PastureRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^suitcase-(?:[1-9]|1[0-8])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: SuitcaseRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^theatre-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: TheatreRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^post-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: PostRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^express-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: ExpressRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^lake-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: LakeRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^ferry-(?:[1-9]|1\d|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: FerryRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^carpet-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: CarpetRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^dive-(?:[1-9]|1[0-6])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: DiveRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^turtle-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: TurtleRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^jam-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: JamRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^wash-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: WashRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^awake-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: AwakeRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^planets-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: PlanetsRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^globe-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: GlobeRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^snow-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: SnowRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^nuts-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: NutsRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^ball-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: BallRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^picky-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: PickyRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^popup-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: PopupRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^xray-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: XrayRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^wild-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: WildRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^volt-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: VoltRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^cog-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: CogRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^tub-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: TubRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^ray-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: RayRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^paint-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: PaintRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^maze-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: MazeRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^farm-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: FarmRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^agent-(?:[1-9]|1[0-9]|20)$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: AgentRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^hotel-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: HotelRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^museum-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: MuseumRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^robots-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: RobotsRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^dig-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: DigRoute,
  },
  {
    matcher: (segments) =>
      segments.length === 2 &&
      segments[0].path === 'adventure' &&
      /^calendar-(?:[1-9]|1[0-4])$/.test(segments[1].path)
        ? { consumed: segments, posParams: { id: segments[1] } }
        : null,
    data: { focusedGame: true },
    component: CalendarRoute,
  },
  {
    path: 'adventure/market-room',
    data: { focusedGame: true },
    component: MarketRoomRoute,
  },
  {
    path: 'adventure/number-wall',
    data: { focusedGame: true },
    component: WallRoute,
  },
  {
    path: 'complete/:id',
    canActivate: [
      (route) => {
        const result = inject(CompletionService).result();
        return result?.levelId === route.paramMap.get('id')
          ? true
          : inject(Router).createUrlTree(['/games']);
      },
    ],
    component: CompletionRoute,
  },
  { path: '**', redirectTo: '' },
];

/**
 * Every page sits under one parent so the school book can follow a child through the games:
 * a game opened from the book leads back to it and on to the book's next card (core/schoolbook/
 * book-trail).
 */
export const routes: Routes = [
  { path: '', canActivateChild: [playerGuard, bookTrailGuard], children: pages },
];
