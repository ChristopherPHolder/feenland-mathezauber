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
import { MotionPreference } from '../../core/motion';
import { ProgressService } from '../../core/progress';
import { pick } from '../../core/random';
import { saved } from '../../core/saved';
import { countdown } from '../../shared/countdown';
import type { DropPoint } from '../../shared/drag-to-zone';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { FactSign, SpaceCard, ZipArt } from './planets-art';
import { TOTAL_STAGES } from './planets-cards';
import { demoOf, PlanetsDemo } from './planets-demo';
import { PlanetsBox, PlanetsLamps, PlanetsList } from './planets-desk';
import { flightTime, PARTY, type PlanetsFrame, SWEEP, TRADES, TURNS } from './planets-frame';
import {
  CLEAN_POINTS,
  COMET_POINTS,
  cometSeconds,
  DONE_POINTS,
  type FlyPlay,
  flyTo,
  isClean,
  isDone,
  isFlight,
  isStranded,
  isSwap,
  NEAT_POINTS,
  parsePlanetsPace,
  PLANETS_PACES,
  type PlanetsPace,
  type Play,
  putInto,
  reaches,
  refuel,
  starsFor,
  startOf,
  type SwapPlay,
  swapTwo,
  sweep,
  unswap,
  wrongOnes,
} from './planets-game';
import { GUIDE_KEY, GUIDED_TASKS, IDLE_GUIDE } from './planets-guide';
import { MAP_SIZE, nearestSpot, sizeLayout, skyLayout } from './planets-layout';
import {
  introText,
  nameOf,
  planetsText,
  type PlanetsMessageKey,
  sizeText,
} from './planets-messages';
import { PLANETS_MUSIC } from './planets-music';
import { PlanetsScene } from './planets-scene';
import { PlanetsScores } from './planets-scores';
import {
  type Body,
  type Fact,
  factsOf,
  goalOf,
  listedTrip,
  MAIN_FACT,
  type Planet,
  PLANETS,
  wayBetween,
} from './planets-sky';
import { PlanetsSounds } from './planets-sounds';
import { openRound, planetsStages, type Task } from './planets-stages';
import type { PlanetsState } from './planets-world';

/** What was said last under the picture. */
type Said =
  | { readonly kind: 'text'; readonly key: PlanetsMessageKey }
  | { readonly kind: 'fact'; readonly body: Planet; readonly fact: Fact; readonly missed: boolean }
  | { readonly kind: 'size'; readonly body: Body };

interface Round {
  /** A number of its own for every task. */
  readonly number: number;
  readonly tasks: readonly Task[];
  readonly at: number;
  readonly play: Play;
  /** The child has a good look, puts and flies, or sees how it all goes round again. */
  readonly phase: 'look' | 'play' | 'done' | 'party';
  /** The comet is passing, or the rocket is on its way: nothing can be tapped. */
  readonly busy: boolean;
  /** Where the rocket is going right now. */
  readonly flying: Planet | null;
  readonly sweeps: number;
  readonly held: Body | null;
  readonly said: Said | null;
  /** For every task done: did it go well? */
  readonly clean: readonly boolean[];
  /** The star map is open until the task is done. */
  readonly map: boolean;
  /** The comet was faster: the bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  readonly neat: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.planets-pace.v1';
const BANNER_TIME = 1700;
/** The band speeds up for the last seconds before the comet comes (at most the last third). */
const HURRY_SECONDS = 6;
/** The tanker needs a moment to dock. */
const TANKING = 1.9;

let skies = 0;

@Component({
  selector: 'app-planets',
  imports: [
    CoachDialog,
    CollectionRow,
    FactSign,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PlanetsBox,
    PlanetsDemo,
    PlanetsLamps,
    PlanetsList,
    PlanetsScene,
    PlayBar,
    RewardBurst,
    RouterLink,
    SpaceCard,
    ThreeStage,
    TimeTrack,
    ZipArt,
  ],
  providers: [GameMusic, PlanetsSounds],
  templateUrl: './planets.html',
  styleUrls: ['./planets.css', './planets-play.css', './planets-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class RunawayPlanets {
  /** Tasks done before the comet is back, one after the other, make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly cometBase = COMET_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly motion = inject(MotionPreference);
  protected readonly sounds = inject(PlanetsSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(PlanetsScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () =>
      planetsStages.find(({ stage }) => `planets-${stage}` === this.params()?.get('id')) ??
      planetsStages[0]!,
  );
  /** The number in the level's id: its words, its card and what is saved go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Its place in the row, which is what the child sees. */
  protected readonly position = computed(() => planetsStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `planets-${this.number()}`);
  protected readonly levelLinks = planetsStages.map(({ stage }, n) => ({
    stage,
    n: n + 1,
    route: ['/adventure', `planets-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  /** The film of the level; during a round that of the task the child is at. */
  protected readonly film = computed(() => {
    const { tasks } = this.stage();
    return demoOf(tasks[this.started() ? this.round().at : 0] ?? tasks[0]!);
  });
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parsePlanetsPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly orbit = countdown(() => this.zipComes());
  protected readonly secondsLeft = this.orbit.secondsLeft;
  protected readonly timeShare = this.orbit.share;
  protected readonly banner = signal<PlanetsMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newCard = signal(false);

  protected readonly coachOpen = signal(false);
  /** On the first tasks of a device the planets hop: "take one of us". */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_TASKS);
  /** The child has waited a while without a move, or tapped a place with nothing in hand. */
  private readonly idle = signal(false);
  private readonly nudged = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().at]!);
  protected readonly play = computed(() => this.round().play);
  protected readonly placing = computed(() => {
    const play = this.play();
    return isFlight(play) || isSwap(play) ? null : play;
  });
  protected readonly swapping = computed(() => {
    const play = this.play();
    return isSwap(play) ? play : null;
  });
  protected readonly wrong = computed(() => wrongOnes(this.swapping()?.places ?? []));
  protected readonly wrongAtFirst = computed(() => wrongOnes(this.swapping()?.task.mixed ?? []));
  /** What the clouds round the planets in the box say. */
  protected readonly veil = computed(() => {
    const task = this.task();
    return task.kind === 'path' ? task.veil : undefined;
  });
  protected readonly flight = computed(() => {
    const play = this.play();
    return isFlight(play) ? play : null;
  });
  protected readonly locked = computed(() => this.round().phase !== 'play' || this.round().busy);
  protected readonly stars = computed(() => starsFor(this.round().clean));

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { clean } = this.round();
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(clean.filter(Boolean).length, clean.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** The tasks of the round, for the row in the bar on top. */
  protected readonly beads = computed(() => {
    const { tasks, at, clean } = this.round();
    return tasks.map((_, n) => ({
      done: n < clean.length,
      clean: clean[n] === true,
      now: n === at && n >= clean.length,
    }));
  });
  /** It is time to take a planet, and the first one may hop. */
  protected readonly boxCalls = computed(
    () => !this.locked() && !this.round().held && (this.nudged() || this.learning()),
  );

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(
    () => this.timed() && (this.round().phase === 'play' || this.round().phase === 'done'),
  );

  /** Who sits where. While the child still looks, everybody is at home. */
  private readonly seats = computed<PlanetsFrame['seats']>(() => {
    const { play, phase } = this.round();
    if (isFlight(play)) return PLANETS.map((body) => ({ body, open: false }));
    if (isSwap(play)) return play.places.map((body) => ({ body, open: false }));
    const { task, places } = play;
    if (phase === 'look' && task.kind === 'path')
      return task.planets.map((body) => ({ body, open: false }));
    return places.map((body) => ({ body, open: !body }));
  });
  private readonly rings = computed(() => {
    const task = this.task();
    return task.kind === 'size' ? task.rings : [];
  });

  protected readonly frame = computed<PlanetsFrame>(() => {
    const { number, play, phase, sweeps, flying, late, busy } = this.round();
    const fly = isFlight(play) ? play : null;
    const put = isFlight(play) ? null : play;
    const missed = put?.last && put.last.verdict !== 'fits' ? put.last : null;
    return {
      game: number,
      kind: play.task.kind === 'size' ? 'sizes' : 'sky',
      seats: this.seats(),
      rings: this.rings(),
      look: phase === 'look',
      sweeps,
      misses: put?.misses ?? 0,
      miss: missed && { ...missed, veiled: !!this.veil() },
      put: put?.last?.verdict === 'fits' ? put.last.place : null,
      rocket: fly ? (flying ?? fly.at) : null,
      pumps: fly?.task.pumps ?? [],
      flights: fly ? fly.trip.length - 1 + (busy && flying ? 1 : 0) : 0,
      hit: fly?.last?.hit ?? false,
      near: this.timed() && phase === 'play' && !late ? 1 - this.timeShare() : null,
      mood: phase,
    };
  });
  protected readonly view = computed<PlanetsState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
  }));
  protected readonly loadWorld = earlyWorld<PlanetsState>(() =>
    import('./planets-world').then((m) => m.PlanetsWorld),
  );

  private readonly spots = computed(() => {
    const { width, height } = this.size();
    const timed = this.timed();
    return this.task().kind === 'size'
      ? sizeLayout(width, height, this.rings(), { timed }).spots
      : skyLayout(width, height, this.seats().length, { timed }).spots;
  });
  /** A button on every place: to put somebody there, to fly there, or to hear who it is. */
  protected readonly buttons = computed(() => {
    const { held, play } = this.round();
    const flies = isFlight(play);
    const sizes = this.task().kind === 'size';
    const named = this.showsNames();
    const seats = this.seats();
    return this.spots().map(({ x, y, hit }, n) => {
      const { body, open } = seats[n]!;
      const veil = held && this.veil()?.[held as Planet];
      const name = veil ? this.t(`say.${veil}`) : held ? this.name(held) : '';
      const values = { n: n + 1, name };
      const label = open
        ? this.t(held ? (sizes ? 'ringHere' : 'putHere') : sizes ? 'ringFree' : 'placeFree', values)
        : flies
          ? named
            ? this.t('flyName', { name: this.name(body!) })
            : this.t('flyHere', values)
          : isSwap(play)
            ? this.t('onPath', { n: n + 1, name: this.name(body!) })
            : this.name(body!);
      const pressed = isSwap(play) ? body === held : null;
      return { n, open, label, pressed, x: x - hit, y: y - hit, size: hit * 2 };
    });
  });
  /** The longest list of the round: the desk keeps one height from the first task to the last. */
  protected readonly wishes = computed(() =>
    Math.max(
      0,
      ...this.round().tasks.map((task) => (task.kind === 'fly' ? task.wishes.length : 0)),
    ),
  );
  private readonly showsNames = computed(() => {
    const { play, map } = this.round();
    return !isFlight(play) || play.task.names || map;
  });
  /** What is written beside the planets, or on every path from the rhyme of the star map. */
  protected readonly labels = computed(() => {
    const { phase, map, play } = this.round();
    const task = play.task;
    const sizes = task.kind === 'size';
    if (phase === 'party' || (phase === 'done' && !sizes)) return [];
    // The sentence for the order; with clouds, the names of those who belong into the gaps.
    const rhyme = map && (task.kind === 'path' || task.kind === 'swap');
    const veiled = task.kind === 'path' && !!task.veil;
    const signs = map && task.kind === 'fly';
    if (!this.showsNames()) return [];
    const swaps = isSwap(play) ? play : null;
    const tries = swaps?.last;
    const seats = this.seats();
    const { width, height } = this.size();
    const row = sizes
      ? sizeLayout(width, height, this.rings(), { timed: this.timed() }).names
      : null;
    return this.spots().flatMap(({ x, y, r }, n) => {
      const { body } = seats[n]!;
      const hint = {
        n,
        x,
        y: y + r * (body ? 1.15 : 0.15),
        key: `hint ${n}`,
        trades: '',
        text: veiled ? this.name(PLANETS[n]!) : this.t(`rhyme${n + 1}` as PlanetsMessageKey),
        rhyme: true,
        fact: null,
      };
      // Where all of them are there already, the sentence stands over the names.
      const over = task.kind === 'swap';
      if (rhyme && !over && !(veiled && body)) return [hint];
      if (!body) return [];
      const at = row?.[n] ?? { x, y: y + r * MAP_SIZE[body as Planet] + 11 };
      const fact = signs ? MAIN_FACT[body as Planet] : null;
      // Two who trade places, or try to, get their names when they have arrived.
      const tried = !!tries && (tries.from === n || tries.place === n);
      const trades = tried ? 'tries' : swaps ? 'moves' : '';
      const key = `${n} ${swaps ? body : ''} ${tried ? swaps?.misses : ''}`;
      const text = this.name(body);
      const name = { n, key, trades, x: at.x, y: at.y, text, rhyme: false, fact };
      return rhyme && over ? [{ ...hint, y: y - r * MAP_SIZE[body as Planet] - 9 }, name] : [name];
    });
  });

  protected readonly reward = computed(() => {
    const { phase, complete, tasks } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as PlanetsMessageKey),
      points: this.t('rewardTasks', { n: tasks.length }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once all
   * go round the Sun. Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    const { complete, phase } = this.round();
    return complete ? null : phase === 'party' ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** The end came while the film was open: it waits until that is closed. */
  private endAfterCoach = false;

  constructor() {
    this.music.follow(this.orbit, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('discover');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(PLANETS_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the planets follow the scene's size, like the camera does.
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

  protected t(key: PlanetsMessageKey, values: Record<string, string | number> = {}) {
    return planetsText(this.i.locale(), key, values);
  }
  protected name(body: Body) {
    return nameOf(this.i.locale(), body);
  }
  protected levelKey(stage: number) {
    return `planets${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as PlanetsMessageKey;
  }
  protected cardName(stage: number) {
    return this.t(`card${stage}` as PlanetsMessageKey);
  }
  protected cardTells(stage: number) {
    return this.t(`tells${stage}` as PlanetsMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    // What the round on the card would get; every round of a level is much the same.
    const { tasks } = this.round();
    const usual = (id: PlanetsPace) =>
      tasks.reduce((sum, task) => sum + cometSeconds(id, task), 0) / tasks.length;
    return PLANETS_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: Math.round(usual(id) / 5) * 5 }),
    }));
  });

  protected selectPace(pace: PlanetsPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.orbit.clear();
  }

  protected begin() {
    this.chain.reset();
    this.stopTimers();
    this.endAfterCoach = false;
    this.orbit.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newCard.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(PLANETS_MUSIC, 1);
    this.sounds.play('start');
    this.beginTask();
  }

  // ---- Putting planets back ------------------------------------------------------------------------

  /** Seen enough: here comes the comet. */
  protected ready() {
    const { phase, busy, sweeps } = this.round();
    if (phase !== 'look' || busy) return;
    this.sounds.play('zip');
    this.showBanner('zipBanner');
    // The planets leave their paths while it passes; then the box opens.
    this.patch({ phase: 'play', busy: true, sweeps: sweeps + 1, said: null });
    this.later(this.calm() ? 0.2 : SWEEP * 0.8, () => {
      this.patch({ busy: false });
      this.startOrbit();
      this.focus('.one');
    });
  }
  protected take(body: Body) {
    if (this.locked()) return;
    const { held } = this.round();
    this.nudged.set(false);
    this.armIdle();
    this.sounds.play('take');
    this.patch({ held: held === body ? null : body, said: null });
    if (held !== body && this.usesKeys) this.focus('.place.open');
  }
  protected drop({ body, at }: { body: Body; at: DropPoint }) {
    const box = this.sceneBox()?.nativeElement.getBoundingClientRect();
    if (this.locked() || !box) return;
    this.patch({ held: body });
    const place = nearestSpot(this.spots(), { x: at.x - box.left, y: at.y - box.top });
    if (place !== null && this.seats()[place]!.open) this.put(place);
  }
  /** A tap on a place, whatever that means just now. */
  protected touch(n: number) {
    const { phase, busy, play } = this.round();
    if (busy) return;
    const seat = this.seats()[n]!;
    if (phase === 'play' && isSwap(play)) return this.trade(play, n);
    if (phase === 'look' || (phase === 'play' && !isFlight(play) && seat.body))
      return this.tells(seat.body!);
    if (phase !== 'play') return;
    if (isFlight(play)) return this.launch(play, seat.body as Planet);
    this.put(n);
  }
  /** Somebody who sits in its place says something about itself. */
  private tells(body: Body) {
    this.sounds.play(
      'hello',
      this.seats().findIndex((seat) => seat.body === body),
    );
    this.armIdle();
    this.patch({
      said:
        this.task().kind === 'size'
          ? { kind: 'size', body }
          : {
              kind: 'fact',
              body: body as Planet,
              fact: this.anyFact(body as Planet),
              missed: false,
            },
    });
  }
  private anyFact(planet: Planet): Fact {
    const { said } = this.round();
    const facts = factsOf(planet);
    // Something new with every tap, where there is more to tell.
    const others = facts.filter((fact) => said?.kind !== 'fact' || said.fact !== fact);
    return pick(Math.random, others.length ? others : facts);
  }
  private put(place: number) {
    const { play, held } = this.round();
    if (isFlight(play) || isSwap(play) || this.locked()) return;
    this.armIdle();
    if (!held) {
      // Nothing in hand yet: the planets show themselves.
      this.sounds.play('knock');
      this.nudged.set(true);
      return;
    }
    const next = putInto(play, held, place);
    if (next === play) return;
    const { verdict, body } = next.last!;
    if (verdict !== 'fits') {
      this.sounds.play(verdict);
      // It stays in hand for the next try.
      this.patch({ play: next, said: { kind: 'text', key: verdict } });
      return;
    }
    this.sounds.play('fits', place);
    this.patch({
      play: next,
      held: null,
      said:
        next.task.kind === 'size'
          ? { kind: 'size', body }
          : {
              kind: 'fact',
              body: body as Planet,
              fact: this.anyFact(body as Planet),
              missed: false,
            },
    });
    if (isDone(next)) return this.finishTask();
    this.showBanner('goodBanner');
    if (this.usesKeys) this.focus('.one');
  }
  /** One planet is picked, then the one it trades places with. */
  private trade(play: SwapPlay, n: number) {
    this.armIdle();
    const { held } = this.round();
    const from = held ? play.places.indexOf(held as Planet) : -1;
    if (from < 0 || from === n) {
      this.sounds.play('take');
      return this.patch({ held: from < 0 ? play.places[n]! : null, said: null });
    }
    const next = swapTwo(play, from, n);
    if (next.last) {
      const { verdict } = next.last;
      this.sounds.play(verdict);
      return this.patch({ play: next, held: null, said: { kind: 'text', key: verdict } });
    }
    // Whoever has come home says something.
    const home = next.places[n] === PLANETS[n] ? n : from;
    const body = next.places[home]!;
    this.sounds.play('fits', home, this.calm() ? 0 : TRADES * 0.7);
    this.patch({
      play: next,
      held: null,
      said: { kind: 'fact', body, fact: this.anyFact(body), missed: false },
    });
    if (isDone(next)) return this.finishTask();
    this.showBanner('goodBanner');
  }

  // ---- Flying ----------------------------------------------------------------------------------------------

  private launch(play: FlyPlay, to: Planet) {
    this.armIdle();
    if (to === play.at) {
      this.sounds.play('knock');
      this.patch({ said: { kind: 'text', key: 'hereAlready' } });
      return;
    }
    if (!reaches(play, to)) {
      this.sounds.play('empty');
      this.patch({ said: { kind: 'text', key: 'tooFar' } });
      return;
    }
    const paths = wayBetween(play.at, to);
    this.sounds.play('launch', paths);
    this.patch({ busy: true, flying: to, said: null });
    this.later(this.calm() ? 0.25 : flightTime(paths), () => this.land(to));
  }
  private land(to: Planet) {
    const { play } = this.round();
    if (!isFlight(play)) return;
    const next = flyTo(play, to);
    const hit = next.last!.hit;
    const wish = play.task.wishes.find((one, n) => !play.done[n] && goalOf(one) === to);
    const fact = wish?.kind === 'fact' ? wish.fact : this.anyFact(to);
    this.sounds.play(hit ? 'fits' : 'landed', PLANETS.indexOf(to));
    this.patch({
      play: next,
      busy: false,
      flying: null,
      said: { kind: 'fact', body: to, fact, missed: !hit },
    });
    if (isDone(next)) return this.finishTask();
    if (hit) this.showBanner('goodBanner');
    if (play.task.pumps?.includes(to)) {
      this.sounds.play('tanker');
      if (!hit) this.patch({ said: { kind: 'text', key: 'tanker' } });
    }
    if (!isStranded(next)) return;
    // Nothing on the list can be reached any more: the tanker comes and fills it up.
    this.patch({ busy: true });
    this.later(this.calm() ? 1.2 : 1.6, () => {
      this.showBanner('tankerBanner');
      this.sounds.play('tanker');
      this.patch({ said: { kind: 'text', key: 'stranded' } });
      this.later(TANKING, () => {
        this.patch({
          play: refuel(next),
          busy: false,
          said: { kind: 'text', key: 'tanker' },
        });
        this.armIdle();
      });
    });
  }

  /** The star map: a sentence for the order, the widths, or names and signs. */
  protected openMap() {
    if (this.locked() || this.round().map) return;
    this.sounds.play('map');
    this.patch({ map: true, said: null });
    this.armIdle();
  }

  private zipComes() {
    const { play, sweeps } = this.round();
    this.chain.add(false);
    this.sounds.play('zip');
    this.showBanner('zipBanner');
    const swept = isFlight(play) ? play : isSwap(play) ? unswap(play) : sweep(play);
    this.patch({ late: true, sweeps: sweeps + 1, play: swept, said: null });
  }

  // ---- From task to task --------------------------------------------------------------------------------

  private finishTask() {
    const round = this.round();
    const { play } = round;
    const clean = isClean(play);
    const neat = !round.map && !play.misses && !(isFlight(play) && play.refuels);
    const inTime = this.timed() && this.orbit.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    const last = round.at + 1 >= round.tasks.length;
    this.orbit.stop();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.showBanner('allBanner');
    this.sounds.play('done', round.at, 0.25);
    this.patch({
      phase: 'done',
      map: false,
      clean: [...round.clean, clean],
      neat: round.neat + (neat ? 1 : 0),
      quick: round.quick + (inTime ? 1 : 0),
      score:
        round.score +
        DONE_POINTS +
        (clean ? CLEAN_POINTS : 0) +
        (neat ? NEAT_POINTS : 0) +
        (inTime ? COMET_POINTS : 0) +
        extra,
    });
    if (this.guide.add() >= GUIDED_TASKS) this.learning.set(false);
    this.focus('.after .primary');
    // What the last planet said can be read first.
    this.later(TURNS + (last ? 0 : 0.6), () => this.goOn());
  }
  /** On to the next task, by itself or because the child has seen enough. */
  protected goOn() {
    const { at, tasks, phase } = this.round();
    if (phase === 'party') return this.finish();
    if (phase !== 'done') return;
    if (this.coachOpen()) {
      this.endAfterCoach = true;
      return;
    }
    if (at + 1 >= tasks.length) return this.party();
    this.patch({ at: at + 1, ...this.taskOf(tasks[at + 1]!) });
    this.beginTask();
  }

  /** All of them go round the Sun; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party' });
    this.orbit.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.after .primary');
    this.later(PARTY * 0.7, () => {
      if (this.coachOpen()) this.endAfterCoach = true;
      else this.finish();
    });
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'party' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newCard.set(result.first);
    // The winner's fanfare by stars, then the new best and the new card.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Somebody plays with the keys: the focus goes on to where the next one is needed. */
  private usesKeys = false;
  /** Keys: Escape puts a planet back into the box. */
  protected onKey(event: KeyboardEvent) {
    this.usesKeys = true;
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat ||
      !this.started() ||
      this.coachOpen() ||
      this.round().complete
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    const { key } = event;
    if (key === 'Escape' && this.round().held) {
      this.patch({ held: null });
      if (this.placing()) this.focus('.one');
    } else if (key === 'Enter' && this.round().phase === 'party' && !target?.closest('button, a'))
      this.finish();
  }
  protected onPointer() {
    this.usesKeys = false;
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, play, held, said, map, tasks, at } = this.round();
    const { task } = play;
    const locale = this.i.locale();
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'done')
      return this.t(
        task.kind === 'fly' ? 'doneFly' : task.kind === 'size' ? 'doneSize' : 'donePath',
      );
    if (said?.kind === 'fact') {
      const text = introText(locale, said.body, said.fact);
      return said.missed ? `${text} ${this.t('notHere')}` : text;
    }
    if (said?.kind === 'size') return sizeText(locale, said.body);
    if (said) return this.t(said.key);
    if (phase === 'look')
      return `${this.t('look')} ${at || tasks.length < 2 ? '' : this.t('lookTap')}`.trim();
    if (map)
      return this.t(
        this.veil()
          ? 'mapNames'
          : task.kind === 'size'
            ? 'mapSizes'
            : task.kind === 'fly'
              ? 'mapSigns'
              : 'mapRhyme',
      );
    if (task.kind === 'fly') {
      if (task.pumps) return this.t('fillUp');
      if (task.wishes.some(({ kind }) => kind === 'clues')) return this.t('bothClues');
      return this.t(
        listedTrip(task.from, task.wishes.map(goalOf)) > task.fuel ? 'plan' : 'anyOrder',
      );
    }
    const sign = held && this.veil()?.[held as Planet];
    if (sign) return this.t('veilWhere', { say: this.t(`say.${sign}`) });
    const values = { me: held ? nameOf(locale, held, 'me') : '' };
    if (task.kind === 'swap') return this.t(held ? 'swapWith' : 'swapWho', values);
    if (held) return this.t(task.kind === 'size' ? 'ringWhere' : 'putWhere', values);
    if (task.kind === 'size')
      return this.t(task.loose.some((one) => !task.rings.includes(one)) ? 'takeSpare' : 'takeSize');
    if (this.veil()) return this.t('veilTake');
    return this.t(this.placing()?.put.length ? 'takeOne' : 'swept');
  });
  protected readonly nextTap = computed(
    () => this.started() && !this.coachOpen() && !this.locked() && this.idle() && !this.round().map,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean, tasks } = this.round();
    const stars = this.stars();
    return {
      clean: `${clean.filter(Boolean).length}/${tasks.length}`,
      title: (stars < 3 ? 'allDone' : 'perfectRound') as PlanetsMessageKey,
      help: (['oneStar', 'twoStars', 'threeStars'] as const)[stars - 1]!,
    };
  });
  /** The space card of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return planetsStages.map(({ stage }, at) => {
      const mine = found.includes(`planets-${stage}`);
      const values = { n: at + 1, name: this.cardName(stage) };
      return { stage, n: at + 1, mine, label: this.t(mine ? 'albumMine' : 'albumFree', values) };
    });
  });

  /** The card of the album that is telling something. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  protected tellCard(stage: number) {
    this.sounds.play('hello', stage);
    this.openCard.update((open) => (open === stage ? null : stage));
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginTask() {
    this.nudged.set(false);
    this.idle.set(false);
    clearTimeout(this.idleTimer);
    this.orbit.stop();
    if (this.round().phase === 'look') return this.focus('.ready');
    this.startOrbit();
    this.focus(this.placing() ? '.one' : '.place');
  }
  private startOrbit() {
    this.orbit.start(this.timed() ? cometSeconds(this.pace(), this.task()) : 0);
    this.armIdle();
  }
  private calm() {
    const view = this.host.nativeElement.ownerDocument.defaultView;
    return this.motion.calm() || !!view?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  }

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }

  /** After a quiet spell without a move, the star map hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The comet waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.orbit.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.orbit.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.goOn();
  }

  private showBanner(key: PlanetsMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  private stopTimers() {
    clearTimeout(this.stepTimer);
    clearTimeout(this.bannerTimer);
    clearTimeout(this.idleTimer);
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  private taskOf(task: Task) {
    return {
      number: ++skies,
      play: startOf(task),
      phase: task.kind === 'path' && task.look ? 'look' : 'play',
      busy: false,
      flying: null,
      sweeps: 0,
      held: null,
      said: null,
      map: false,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openRound(this.stage());
    return {
      ...this.taskOf(tasks[0]!),
      tasks,
      at: 0,
      clean: [],
      quick: 0,
      neat: 0,
      score: 0,
      complete: false,
    };
  }
}
