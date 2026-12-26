import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CoachDialog,
  CollectionRow,
  Icon,
  LevelRow,
  PaceChooser,
  PlayBar,
  RewardBurst,
  TimeTrack,
} from '@feenland/ui';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { saved } from '../../core/saved';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { readLand, writeLand } from './turtle-album';
import { TurtlePicture } from './turtle-art';
import { demoOf, TurtleDemo } from './turtle-demo';
import { type Drag, TurtleDesk } from './turtle-desk';
import { DROP, settlers, type TurtleFrame, WALK } from './turtle-frame';
import {
  ANIMAL_POINTS,
  type Ask,
  firstHover,
  GULL_POINTS,
  gullSeconds,
  gullTakes,
  harvestOf,
  type Help,
  helpFor,
  hoverAt,
  isOpen,
  joinsOf,
  type Opening,
  openGame,
  parseTurtlePace,
  rivalTakes,
  starsFor,
  stepFrom,
  SUM_POINTS,
  take,
  TURTLE_PACES,
  turned,
  type TurtlePace,
} from './turtle-game';
import { GUIDE_KEY, GUIDED_TILES, IDLE_GUIDE } from './turtle-guide';
import {
  animalsOf,
  animalsOn,
  coveredBy,
  fallsOf,
  hasWish,
  isField,
  type Place,
  type Region,
  regionsOf,
  settled,
  type Shell,
  type Turn,
  type Wish,
  WISH_PRIZE,
  worthOf,
} from './turtle-land';
import { layoutFor, spotBox, spotUnder } from './turtle-layout';
import { TOTAL_STAGES } from './turtle-cards';
import { turtleText, type TurtleMessageKey } from './turtle-messages';
import { TURTLE_MUSIC } from './turtle-music';
import { TurtleScene } from './turtle-scene';
import { TurtleScores } from './turtle-scores';
import { TurtleSounds } from './turtle-sounds';
import { turtleStage, turtleStages } from './turtle-stages';
import { fieldName } from './turtle-words';
import type { TurtleState } from './turtle-world';

type Phase =
  /** The child chooses a tile and a place. */
  | 'build'
  /** The neighbour does. */
  | 'rival'
  /** The shell is full: how many animals live here? */
  | 'count'
  /** The turtle walks off with the land. */
  | 'walk';

interface Round {
  /** A number of its own for every land. */
  readonly number: number;
  readonly game: Opening;
  readonly phase: Phase;
  readonly picked: number | null;
  readonly place: Place | null;
  /** The tile the neighbour reaches for. */
  readonly reached: number | null;
  readonly last: readonly number[];
  readonly rivalLast: readonly number[];
  /** Fields whose animals have moved in, once the shell is full. */
  readonly out: readonly number[];
  readonly asks: readonly Ask[];
  readonly ask: number;
  readonly answered: boolean;
  readonly slips: number;
  readonly busy: boolean;
  readonly help: Help | 'oneField' | null;
  /** Whether each sum was right first time. */
  readonly results: readonly boolean[];
  /** The gull has been here for this tile: its bonus is gone. */
  readonly gone: boolean;
  /** Tiles laid before the gull came. */
  readonly quick: number;
  readonly score: number;
  readonly complete: boolean;
  /** Counters for the scene. */
  readonly laid: number;
  readonly misses: number;
  readonly cheers: number;
  readonly gulls: number;
}

const PACE_KEY = 'feenland.turtle-pace.v1';
/** Times of a round, in seconds. */
const MISS = 0.9;
const AFTER_LAY = 0.45;
const RIVAL_THINKS = 0.7;
const RIVAL_REACHES = 0.75;
const MOVE_IN = 1.5;
const AFTER_RIGHT = 1.7;
const BANNER_TIME = 2600;
const POP_TIME = 1500;
/** The band speeds up for the gull's last seconds (at most its last third). */
const HURRY_SECONDS = 5;

const WISHES = {
  big: 'wishBigLake',
  river: 'wishRiver',
  full: 'wishFull',
} as const satisfies Record<Wish['kind'], TurtleMessageKey>;

let lands = 0;

@Component({
  selector: 'app-turtle',
  imports: [
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
    TurtleDemo,
    TurtleDesk,
    TurtlePicture,
    TurtleScene,
  ],
  providers: [GameMusic, TurtleSounds],
  templateUrl: './turtle.html',
  styleUrls: ['./turtle.css', './turtle-play.css', './turtle-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class TurtleLandGame {
  /** Tiles laid before the gull, one after the other, make its bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly gullBase = GULL_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(TurtleSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(TurtleScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => turtleStage(this.params()?.get('id')) ?? turtleStages[0]!,
  );
  /** The number of its id: scores, tips and lands are kept by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where the level stands in the strip. */
  protected readonly position = computed(() => turtleStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `turtle-${this.number()}`);
  protected readonly levelLinks = turtleStages.map(({ stage }, index) => ({
    stage,
    position: index + 1,
    route: ['/adventure', `turtle-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => demoOf(this.stage()));
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseTurtlePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly gull = countdown(() => this.gullComes());
  protected readonly secondsLeft = this.gull.secondsLeft;
  protected readonly gullShare = this.gull.share;
  protected readonly banner = signal<TurtleMessageKey | null>(null);
  /** "+3" over the tile just laid. */
  protected readonly pop = signal<{ key: number; n: number; x: number; y: number } | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newLand = signal(false);

  protected readonly coachOpen = signal(false);
  /** The first few tiles on a device always show where to tap next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_TILES);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly shell = computed(() => this.round().game.shell);
  protected readonly rival = computed(() => this.round().game.rival);
  /** The animals show while the land grows, and no sum is hidden from anybody. */
  protected readonly live = computed(() => this.stage().harvest === 'add');
  protected readonly ask = computed<Ask | null>(() => {
    const { phase, asks, ask } = this.round();
    return phase === 'count' ? (asks[ask] ?? null) : null;
  });
  protected readonly locked = computed(() => {
    const { phase, busy, answered } = this.round();
    return busy || answered || phase === 'rival' || phase === 'walk';
  });

  private readonly worth = computed(() => worthOf(this.shell(), this.stage().wishes));
  private readonly rivalWorth = computed(() => {
    const rival = this.rival();
    return rival && worthOf(rival, this.stage().wishes);
  });
  protected readonly stars = computed(() =>
    starsFor(this.worth(), this.round().game.goals, this.rivalWorth()),
  );
  /** How far the land has got: towards its stars, or beside the neighbour's. */
  protected readonly goal = computed(() => {
    const [two, three] = this.round().game.goals;
    const own = this.worth();
    const rival = this.rivalWorth();
    if (rival === null) {
      const share = Math.min(1, own / three);
      return {
        own: share,
        rival: null,
        flags: [two / three, 1].map((at) => ({ at, reached: own / three >= at })),
        label: share >= 1 ? this.t('goalTop') : this.t('goalAlone', { n: Math.round(share * 100) }),
      };
    }
    const most = Math.max(three, own, rival);
    const words = (n: number) => `${Math.round((n / most) * 100)} %`;
    return {
      own: own / most,
      rival: rival / most,
      flags: [],
      label: this.t('goalRival', { a: words(own), b: words(rival) }),
    };
  });
  protected readonly wishes = computed(() =>
    this.stage().wishes.map((wish) => {
      const values = { n: wish.kind === 'big' ? wish.fields : WISH_PRIZE, m: WISH_PRIZE };
      return {
        kind: wish.kind,
        fields: wish.kind === 'big' ? wish.fields : null,
        done: hasWish(this.shell(), wish),
        short: this.t(WISHES[wish.kind], values),
        long: this.t(`${WISHES[wish.kind]}Long`, values),
      };
    }),
  );

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { results } = this.round();
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(results.filter(Boolean).length, results.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** Which control hops to say "use me next": always while learning, else after a wait. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen() || this.locked()) return null;
    if (!this.learning() && !this.idle()) return null;
    const { phase, picked } = this.round();
    return phase === 'count' ? 'desk' : picked === null ? 'tiles' : 'lay';
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  private readonly desk = viewChild(TurtleDesk);
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });

  /** The gull is on its way while tiles are laid. */
  protected readonly showsTrack = computed(() => {
    const { phase } = this.round();
    return this.timed() && (phase === 'build' || phase === 'rival');
  });
  private readonly layout = computed(() => {
    const { width, height } = this.size();
    return layoutFor(width, height, this.shell(), {
      // The same place all round long: the land must not jump when the gull has left.
      timed: this.timed(),
      rival: !!this.rival(),
    });
  });

  protected readonly frame = computed<TurtleFrame>(() => {
    const round = this.round();
    const { shell, rival, offer } = round.game;
    const { picked, place, phase } = round;
    const tile = picked === null ? undefined : offer[picked];
    const covered = place && coveredBy(shell, place);
    const ask = this.ask();
    return {
      game: round.number,
      shell,
      rival,
      held:
        tile && covered
          ? { tile: settled(shell, tile, covered), place, joins: joinsOf(shell, tile, place) }
          : null,
      last: round.last,
      rivalLast: round.rivalLast,
      ...this.settlers(),
      falls: fallsOf(shell, this.stage().wishes),
      counting: ask?.kind === 'region' ? ask.region : null,
      laid: round.laid,
      misses: round.misses,
      cheers: round.cheers,
      gulls: round.gulls,
      mood: phase === 'walk' ? 'walk' : phase === 'count' ? 'count' : 'build',
    };
  });
  /** Animals on every field: all of them while they hop out live, else those already counted. */
  private readonly settlers = computed(() => {
    const shell = this.shell();
    const { out } = this.round();
    const moved = (region: Region) => out.indexOf(this.homeOf(region));
    return settlers(
      shell,
      regionsOf(shell)
        .filter((region) => this.live() || moved(region) >= 0)
        .sort((a, b) => moved(a) - moved(b)),
    );
  });
  /** A field that this landscape shares with no other: never a rainbow. */
  private homeOf({ fields }: Region): number {
    return fields.find((at) => isField(this.shell().spots[at]!))!;
  }
  protected readonly view = computed<TurtleState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
    gull: this.gullGone(),
  }));
  /** How near the gull is; null when she has been, or while no clock runs. */
  private readonly gullGone = computed(() => {
    const { phase, gone } = this.round();
    const flies = this.timed() && phase === 'build' && !gone && this.gull.total() > 0;
    return flies ? 1 - this.gullShare() : null;
  });
  protected readonly loadWorld = earlyWorld<TurtleState>(() =>
    import('./turtle-world').then((m) => m.TurtleWorld),
  );

  /** A button on every spot, for the keyboard and for screen readers; fingers go by the scene. */
  protected readonly cells = computed(() => {
    const at = this.layout();
    const { spots, cols, guests } = this.shell();
    const { place, picked } = this.round();
    const covered = picked !== null && place ? coveredBy(this.shell(), place) : null;
    const free = spots.findIndex((spot) => spot === null);
    return spots.map((spot, index) => {
      const values = { row: Math.floor(index / cols) + 1, col: (index % cols) + 1 };
      const guest = spot === null && guests?.[index];
      return {
        index,
        box: spotBox(at, index),
        tab: index === (place?.at ?? Math.max(0, free)) ? 0 : -1,
        label: covered?.includes(index)
          ? this.t('spotHeld', values)
          : isField(spot)
            ? this.t('spotField', { ...values, field: fieldName(this.i.locale(), spot) })
            : guest
              ? this.t('spotGuest', { ...values, land: this.t(guest) })
              : this.t(
                  spot === null ? 'spotFree' : spot === 'stone' ? 'spotStone' : 'spotRainbow',
                  values,
                ),
      };
    });
  });

  /** What can be seen on the shell, for a screen reader. */
  protected readonly sceneText = computed(() => {
    const free = this.shell().spots.filter((spot) => spot === null).length;
    const lines = [
      this.t(free > 1 ? 'srShell' : free ? 'srShellOne' : 'srShellFull', { n: free }),
      ...regionsOf(this.shell())
        .filter(({ houses }) => houses)
        .map(({ land, fields, houses }) =>
          this.t('srRegion', { land: this.t(land), f: fields.length, h: houses }),
        ),
    ];
    return lines.join('. ');
  });

  protected readonly reward = computed(() => {
    const { phase, complete } = this.round();
    if (phase !== 'walk' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as TurtleMessageKey),
      points: this.t('rewardAnimals', { n: animalsOn(this.shell()) }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once the
   * animals move in. Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    const { complete, phase } = this.round();
    return complete ? null : phase === 'count' || phase === 'walk' ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  private popTimer?: ReturnType<typeof setTimeout>;
  /** The end came while the film was open: it waits until that is closed. */
  private endAfterCoach = false;

  constructor() {
    this.music.follow(this.gull, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('numbers');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(TURTLE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the shell follow the scene's size, like the camera does.
    effect((onCleanup) => {
      const box = this.sceneBox()?.nativeElement;
      if (!box || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry)
          this.size.set({ width: entry.contentRect.width, height: entry.contentRect.height });
      });
      observer.observe(box);
      onCleanup(() => observer.disconnect());
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: TurtleMessageKey, values: Record<string, string | number> = {}) {
    return turtleText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `turtle${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as TurtleMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    TURTLE_PACES.map(({ id, label, seconds }) => ({
      id,
      title: this.t(label),
      detail: seconds ? this.t('paceSeconds', { n: seconds }) : this.t('paceUnlimited'),
    })),
  );

  protected selectPace(pace: TurtlePace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.gull.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.endAfterCoach = false;
    this.gull.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newLand.set(false);
    this.banner.set(null);
    this.pop.set(null);
    this.started.set(true);
    this.music.play(TURTLE_MUSIC, 1);
    this.sounds.play('start');
    this.beginTurn();
    this.armIdle();
  }

  // ---- Choosing a tile and a place ------------------------------------------------------------------

  private readonly building = computed(() => this.round().phase === 'build' && !this.locked());

  protected pick(index: number) {
    const { picked, place, last } = this.round();
    if (!this.building() || picked === index) return;
    this.sounds.play('pick');
    this.patch({
      picked: index,
      place: picked !== null && place ? place : firstHover(this.shell(), last[0] ?? null),
    });
    this.focus('.lay');
  }

  /** The tile hovers over this spot, turned so that it fits. */
  private hover(at: number) {
    const { place, picked } = this.round();
    if (!this.building()) return;
    if (picked === null) {
      // Nothing in the hand yet: the tiles say "take one of us first".
      this.sounds.play('move', 0);
      this.idle.set(true);
      return;
    }
    const next = hoverAt(this.shell(), at, place?.turn ?? 0);
    if (!next || (place && next.at === place.at && next.turn === place.turn)) return;
    this.sounds.play('move', next.at % this.shell().cols);
    this.patch({ place: next });
  }

  protected turnTile() {
    const { place, picked } = this.round();
    if (!this.building() || picked === null || !place) return;
    this.sounds.play('turn');
    this.patch({ place: turned(this.shell(), place) });
  }

  /** A finger on the shell: the spot under it, or null beside the shell. */
  private under({ x, y }: Drag, lift = 0): number | null {
    const box = this.sceneBox()?.nativeElement.getBoundingClientRect();
    return box ? spotUnder(this.layout(), { x: x - box.left, y: y - box.top - lift }) : null;
  }
  private moving: 'tap' | 'drag' | null = null;
  protected touch(event: PointerEvent) {
    if (!this.building() || event.button > 0) return;
    const at = this.under({ x: event.clientX, y: event.clientY });
    if (at === null) return;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    const { place, picked } = this.round();
    // A tap on the hovering tile turns it; a finger that stays down carries it along.
    this.moving = 'tap';
    if (picked !== null && place && coveredBy(this.shell(), place)?.includes(at)) return;
    this.moving = 'drag';
    this.hover(at);
  }
  protected slide(event: PointerEvent) {
    if (!this.moving || this.round().picked === null) return;
    const at = this.under({ x: event.clientX, y: event.clientY });
    const { place } = this.round();
    if (at === null || !place) return;
    if (this.moving === 'tap' && coveredBy(this.shell(), place)?.includes(at)) return;
    this.moving = 'drag';
    if (at !== place.at) this.hover(at);
  }
  protected lift() {
    if (this.moving === 'tap') this.turnTile();
    this.moving = null;
  }
  protected drop() {
    this.moving = null;
  }
  /** From the row right onto the shell. */
  protected carry(drag: Drag) {
    const at = this.under(drag);
    if (at !== null && at !== this.round().place?.at) this.hover(at);
  }
  /** Pressed with a key or by a screen reader; fingers are followed above. */
  protected press(event: MouseEvent, index: number) {
    if (event.detail > 0) return;
    if (this.round().place?.at === index) this.turnTile();
    else this.hover(index);
  }

  protected layTile() {
    const round = this.round();
    const { picked, place } = round;
    const shell = this.shell();
    const covered = place && coveredBy(shell, place);
    if (!this.building() || picked === null || !place || !covered) return;
    const before = animalsOn(shell);
    const game = take(round.game, { tile: picked, place });
    const more = animalsOn(game.shell) - before;
    const inTime = this.timed() && this.gull.total() > 0 && !round.gone;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.gull.stop();
    this.banner.set(null);
    const joined = Math.max(
      ...regionsOf(game.shell)
        .filter(({ fields }) => covered.some((at) => fields.includes(at)))
        .map(({ fields }) => fields.length),
    );
    this.sounds.play('lay', joined, DROP);
    if (this.live() && more) {
      this.sounds.play('hop', more, DROP + 0.3);
      this.popAt(covered[0], more, round.laid);
    }
    this.patch({
      game,
      picked: null,
      place: null,
      last: covered,
      laid: round.laid + 1,
      busy: true,
      quick: round.quick + (inTime ? 1 : 0),
      score:
        round.score + (this.live() ? more * ANIMAL_POINTS : 0) + (inTime ? GULL_POINTS : 0) + extra,
    });
    if (this.guide.add() >= GUIDED_TILES) this.learning.set(false);
    this.later(DROP + AFTER_LAY, () => this.nextTurn());
  }

  private popAt(spot: number, n: number, key: number) {
    const box = spotBox(this.layout(), spot);
    this.pop.set({ key, n, x: box.x + box.width / 2, y: box.y });
    clearTimeout(this.popTimer);
    this.popTimer = setTimeout(() => this.pop.set(null), POP_TIME);
  }

  // ---- Whose turn it is ------------------------------------------------------------------------------

  private nextTurn() {
    const { rival } = this.round().game;
    if (rival && isOpen(rival)) this.rivalTurn();
    else this.ownTurn();
  }

  private ownTurn() {
    const { rival } = this.round().game;
    if (isOpen(this.shell())) {
      this.patch({ phase: 'build', busy: false, gone: false });
      this.beginTurn();
      this.focus('.tile');
    } else if (rival && isOpen(rival)) this.rivalTurn();
    else this.harvest();
  }

  private rivalTurn() {
    this.patch({ phase: 'rival', busy: true });
    this.later(RIVAL_THINKS, () => {
      const choice = rivalTakes(this.round().game, this.stage());
      if (!choice) return this.ownTurn();
      this.patch({ reached: choice.tile });
      this.later(RIVAL_REACHES, () => {
        const { rival } = this.round().game;
        this.sounds.play('rival', 0, DROP);
        this.patch({
          game: { ...this.round().game, ...choice.game },
          reached: null,
          rivalLast: (rival && coveredBy(rival, choice.place)) ?? [],
        });
        this.later(DROP + 0.25, () => this.ownTurn());
      });
    });
  }

  private gullComes() {
    const { game, picked, gulls } = this.round();
    this.sounds.play('gull');
    this.chain.add(false);
    this.showBanner('gullBanner');
    this.patch({ game: gullTakes(game, picked).game, gone: true, gulls: gulls + 1 });
  }

  // ---- The harvest --------------------------------------------------------------------------------------

  /** No tile fits any more. Where one house stands, its animals simply hop out; the rest are sums. */
  private harvest() {
    const stage = this.stage();
    const shell = this.shell();
    const asks = harvestOf(shell, stage);
    const asked = asks.flatMap((ask) => (ask.kind === 'region' ? ask.region.fields : []));
    const free = regionsOf(shell).filter(
      (region) => region.houses && !asked.includes(this.homeOf(region)),
    );
    const wished = stage.wishes.filter((wish) => hasWish(shell, wish)).length * WISH_PRIZE;
    this.gull.clear();
    this.showBanner('harvestBanner');
    this.sounds.play('harvest');
    if (!this.live() && free.length) this.sounds.play('hop', 6, 0.7);
    this.patch({
      phase: 'count',
      busy: true,
      asks: [],
      out: free.flatMap(({ fields }) => fields),
      score:
        this.round().score +
        ANIMAL_POINTS *
          (wished + (this.live() ? 0 : free.reduce((sum, one) => sum + animalsOf(one), 0))),
    });
    this.later(MOVE_IN, () => {
      this.patch({ asks, busy: false });
      if (!asks.length) this.walk();
      else this.focus('.tools button');
    });
  }

  protected answer(value: number) {
    const ask = this.ask();
    const round = this.round();
    if (!ask || this.locked()) return;
    if (value !== ask.answer) {
      this.sounds.play('miss');
      const slips = round.slips + 1;
      const help =
        slips > 1 && ask.kind === 'region' && ask.region.houses > 1
          ? 'oneField'
          : helpFor(ask, value, this.shell());
      this.patch({ busy: true, slips, help, misses: round.misses + 1 });
      this.later(MISS, () => {
        this.patch({ busy: false });
        this.focus('.tools button');
      });
      return;
    }
    const first = round.slips === 0;
    this.sounds.play('right', round.results.length);
    if (ask.kind === 'region') this.sounds.play('hop', ask.answer, 0.25);
    this.patch({
      answered: true,
      help: null,
      results: [...round.results, first],
      cheers: round.cheers + 1,
      out: ask.kind === 'region' ? [...round.out, ...ask.region.fields] : round.out,
      score:
        round.score +
        (first ? SUM_POINTS : 0) +
        (ask.kind === 'region' ? ask.answer * ANIMAL_POINTS : 0),
    });
    this.later(AFTER_RIGHT, () => {
      if (round.ask + 1 >= round.asks.length) return this.walk();
      this.patch({ ask: round.ask + 1, answered: false, slips: 0, help: null });
      this.focus('.tools button');
    });
  }

  /** The turtle gets up and carries the land away; then the finish card comes. */
  private walk() {
    this.patch({ phase: 'walk', busy: true });
    this.sounds.play('walk');
    this.focus('.after .primary');
    this.later(WALK, () => {
      if (this.coachOpen()) this.endAfterCoach = true;
      else this.finish();
    });
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'walk' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score, writeLand(this.shell()));
    this.newBest.set(result.best);
    this.newLand.set(result.best || result.first);
    // The winner's fanfare by stars, then the new best and the new land in the album.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** The last key was part of a number, so the next Enter belongs to it. */
  private typedByKey = false;
  /** Keys: 1 to 3 take a tile, the arrows move it, R turns it, Enter lays it or sends a number. */
  protected onKey(event: KeyboardEvent) {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !this.started() ||
      this.coachOpen() ||
      this.round().complete
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select')) return;
    const { key } = event;
    const turn = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3 }[key] as Turn | undefined;
    if (turn !== undefined && this.building()) {
      event.preventDefault();
      this.step(turn, !!target?.closest('.spot'));
      return;
    }
    if (event.repeat) return;
    const typing = !!this.ask() && !this.locked();
    if (key === 'Enter') {
      // On a button Enter presses that button. Only right after typing on the keyboard does it
      // send the number, as the focus still rests on the pad then.
      const sends = typing && this.typedByKey && target?.closest('app-turtle-desk');
      if (!sends && target?.closest('button, a')) return;
      if (!typing && !this.building() && this.round().phase !== 'walk') return;
      event.preventDefault();
      if (typing) this.desk()?.submit();
      else if (this.building()) this.layTile();
      else this.finish();
      return;
    }
    this.typedByKey = key === 'Backspace' || /^\d$/.test(key);
    if (typing && key === 'Backspace') {
      event.preventDefault();
      this.desk()?.erase();
    } else if (/^\d$/.test(key)) {
      event.preventDefault();
      if (typing) this.desk()?.type(Number(key));
      else if (this.round().game.offer[Number(key) - 1]) this.pick(Number(key) - 1);
    } else if (key === 'r' || key === 'R') this.turnTile();
  }
  /** One arrow key: to the next spot that way where the tile fits. */
  private step(turn: Turn, follow: boolean) {
    const { place } = this.round();
    if (!place) return;
    const at = stepFrom(this.shell(), place, turn);
    if (at === null) return;
    this.hover(at);
    if (follow) this.focus(`.spot[data-spot='${at}']`);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, picked, answered, game } = this.round();
    const ask = this.ask();
    if (phase === 'rival') return this.t(isOpen(game.shell) ? 'askRival' : 'rivalAlone');
    if (phase === 'walk') {
      const rival = this.rivalWorth();
      const own = this.worth();
      if (rival !== null) {
        const key =
          own > rival ? 'statusWonRival' : own === rival ? 'statusEvenRival' : 'statusLostRival';
        return this.t(key, { a: own, b: rival });
      }
      return this.t('statusAll', { n: own });
    }
    if (phase === 'build') return this.t(picked === null ? 'askPick' : 'askLay');
    if (!ask) return this.t('harvestBanner');
    if (answered) return this.t('statusCount', { n: ask.answer });
    if (ask.kind === 'total')
      return this.t(this.wishes().some(({ done }) => done) ? 'askTotalWish' : 'askTotal');
    return this.regionQuestion(ask.region);
  });
  private regionQuestion({ land, fields, houses }: Region): string {
    const where = this.t(`in${land}`);
    if (!this.factors()) return this.t('askFind', { where });
    const key =
      houses < 2 ? 'askShownOneHouse' : fields.length < 2 ? 'askShownOneField' : 'askShown';
    return this.t(key, { where, f: fields.length, h: houses });
  }
  /** Fields and houses are written out: on the first levels, and as help after a slip. */
  protected readonly factors = computed(
    () => this.stage().harvest !== 'find' || this.round().slips > 0 || this.round().answered,
  );

  /** After a slip the rule that helps, never the answer. */
  protected readonly hintText = computed(() => {
    const { help, answered } = this.round();
    const ask = this.ask();
    if (!help || answered || !ask) return '';
    if (help === 'oneField')
      return ask.kind === 'region' ? this.t('helpOneField', { h: ask.region.houses }) : '';
    return this.t(`help${help}`);
  });

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const rival = this.rival();
    return {
      animals: animalsOn(this.shell()),
      fields: Math.max(0, ...regionsOf(this.shell()).map(({ fields }) => fields.length)),
      rival: rival && animalsOn(rival),
      title: (this.stars() < 3 ? 'done' : rival ? 'wonRound' : 'perfectRound') as TurtleMessageKey,
      help: (rival
        ? ['rivalOne', 'rivalTwo', 'rivalThree']
        : ['oneStar', 'twoStars', 'threeStars']
      )[this.stars() - 1] as TurtleMessageKey,
    };
  });

  /** The best land of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const mine = this.scores.lands();
    return this.levelLinks.map(({ stage, position: n }) => {
      const land: Shell | null = readLand(mine[`turtle-${stage}`]);
      return { land, position: n, label: this.t(land ? 'albumMine' : 'albumFree', { n }) };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginTurn() {
    this.gull.start(gullSeconds(this.pace()));
  }

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }

  /** After a quiet spell without a tap, the next control hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The gull waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.gull.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.gull.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.finish();
  }

  private showBanner(key: TurtleMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  private stopTimers() {
    clearTimeout(this.stepTimer);
    clearTimeout(this.bannerTimer);
    clearTimeout(this.idleTimer);
    clearTimeout(this.popTimer);
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  private fresh(): Round {
    return {
      number: ++lands,
      game: openGame(this.stage()),
      phase: 'build',
      picked: null,
      place: null,
      reached: null,
      last: [],
      rivalLast: [],
      out: [],
      asks: [],
      ask: 0,
      answered: false,
      slips: 0,
      busy: false,
      help: null,
      results: [],
      gone: false,
      quick: 0,
      score: 0,
      complete: false,
      laid: 0,
      misses: 0,
      cheers: 0,
      gulls: 0,
    };
  }
}
