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
import {
  DogFace,
  type Picked,
  SnowBiscuit,
  SnowLabels,
  SnowPads,
  SnowRadio,
  SnowSteps,
  SnowThing,
} from './snow-art';
import type { DogId } from './snow-breeds';
import { SnowDemo } from './snow-demo';
import { cellOf, longOf, nameOf, squaresOf, type ThingId, xOf, yOf } from './snow-field';
import { DIGS, LOOKS, NEXT, PARTY, RUN, SHOW, type SnowFrame, THINKS } from './snow-frame';
import {
  CLEAN_POINTS,
  CLOCK_POINTS,
  clockSeconds,
  countsOf,
  edgeOf,
  FOUND_POINTS,
  foxCall,
  type Help,
  helpFor,
  holeAt,
  isDone,
  isSwapped,
  type Outcome,
  parseSnowPace,
  PART_POINTS,
  partsOf,
  send,
  SNOW_PACES,
  type SnowPace,
  type SnowPlay,
  starsFor,
  startPlay,
  type StepWay,
  stepsOf,
  storm,
  type Team,
} from './snow-game';
import { GUIDE_KEY, GUIDED_TASKS, IDLE_GUIDE } from './snow-guide';
import { snowLayout, squareSpot } from './snow-layout';
import { TOTAL_STAGES } from './snow-cards';
import { snowText, type SnowMessageKey } from './snow-messages';
import { SNOW_MUSIC } from './snow-music';
import { SnowScene } from './snow-scene';
import { SnowScores } from './snow-scores';
import { SnowSounds } from './snow-sounds';
import { openRound, type SnowKind, snowStage, snowStages, type SnowTask } from './snow-stages';
import type { SnowState } from './snow-world';

interface Said {
  readonly key: SnowMessageKey;
  readonly values?: Readonly<Record<string, string | number>>;
}
interface Round {
  /** A number of its own for every fresh field. */
  readonly number: number;
  readonly tasks: readonly SnowTask[];
  readonly at: number;
  readonly play: SnowPlay;
  /** The child calls, the dog runs, it is the turn of the fox, or everything is found. */
  readonly phase: 'play' | 'run' | 'fox' | 'done' | 'party';
  readonly trip: SnowFrame['trip'];
  readonly last: SnowFrame['last'];
  readonly picked: Picked;
  readonly mark: number | null;
  /** What was said last, until the next move. */
  readonly said: Said | null;
  /** What the whistle shows, and how often it was asked for this thing. */
  readonly help: Help | null;
  readonly asks: number;
  readonly finds: SnowFrame['finds'];
  readonly storms: number;
  /** For everything that is done: did the child do it alone? */
  readonly clean: readonly boolean[];
  /** The storm was faster: the bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  /** So many things have come out of the snow in this round. */
  readonly found: number;
  readonly score: number;
  readonly complete: boolean;
}

/** In these tasks one square is asked for that can be worked out, so every wrong one counts. */
const WORKED_OUT: readonly SnowKind[] = ['go', 'call', 'steps', 'corner', 'mirror'];
const STEP = {
  right: 'stepsRight',
  left: 'stepsLeft',
  up: 'stepsUp',
  down: 'stepsDown',
} as const satisfies Record<StepWay, SnowMessageKey>;
const PACE_KEY = 'feenland.snow-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the storm comes (at most the last third). */
const HURRY_SECONDS = 6;
const NOBODY: Picked = { column: null, row: null };
/** The whistle may be asked once; after that the star for doing it alone is gone. */
const FREE_ASKS = 1;

let fields = 0;
let trips = 0;

@Component({
  selector: 'app-snow',
  imports: [
    CoachDialog,
    CollectionRow,
    DogFace,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    SnowBiscuit,
    SnowDemo,
    SnowLabels,
    SnowPads,
    SnowRadio,
    SnowScene,
    SnowSteps,
    SnowThing,
    ThreeStage,
    TimeTrack,
  ],
  providers: [SnowSounds, GameMusic],
  templateUrl: './snow.html',
  styleUrls: ['./snow.css', './snow-play.css', './snow-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:pointerdown)': 'usesKeys.set(false)',
  },
})
export class SnowDogs {
  /** Things found before the storm, one after the other, make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = CLOCK_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(SnowSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(SnowScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => snowStage(this.params()?.get('id')) ?? snowStages[0]!);
  /** The number in the level's id, and its place in the row, which is what the child reads. */
  protected readonly number = computed(() => this.stage().stage);
  protected readonly position = computed(() => snowStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `snow-${this.number()}`);
  protected readonly levelLinks = snowStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `snow-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseSnowPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.blow());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<SnowMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newDog = signal(false);

  protected readonly coachOpen = signal(false);
  /** At the first squares on a device the way to the letter lights up by itself. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_TASKS);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().at]!);
  protected readonly kind = computed(() => this.task().kind);
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly stars = computed(() => starsFor(this.round().clean));
  /** What is called here, in the way of this language. */
  protected readonly goalName = computed(() => {
    const { goal } = this.task();
    return goal === null ? '' : this.name(goal);
  });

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

  /** What there is to do in the round, for the row in the bar on top. */
  protected readonly beads = computed(() => {
    const { tasks, at, clean } = this.round();
    return tasks.map((_, n) => ({
      done: n < clean.length,
      clean: clean[n] === true,
      now: n === at && n >= clean.length,
    }));
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  protected readonly layout = computed(() =>
    snowLayout(this.size().width, this.size().height, this.task().grid, {
      timed: this.tracked(),
      edge: this.task().counts,
    }),
  );
  /** On a phone held sideways the time track runs in the bar on top, and the field gets its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });

  /** The square under a mouse. */
  private readonly hover = signal<number | null>(null);
  /** For a newcomer the first way lights up without being asked. */
  private readonly opening = computed(() => {
    const { play, phase, help } = this.round();
    const { kind } = play.task;
    const simple = kind === 'go' || kind === 'call';
    return this.learning() && simple && phase === 'play' && !help ? helpFor(play, false) : null;
  });

  protected readonly frame = computed<SnowFrame>(() => {
    const { number, play, phase, trip, last, picked, mark, help, finds, storms, late } =
      this.round();
    const { task } = play;
    const playing = phase === 'play';
    const found = task.goal !== null && isDone(play);
    return {
      game: number,
      grid: task.grid,
      dog: this.stage().dog,
      fox: task.kind === 'match',
      holes: play.holes,
      things: task.goal === null ? task.things : [],
      finds,
      trees: task.trees,
      edge: edgeOf(play),
      axis: task.axis,
      flag: task.from ?? (task.kind === 'call' && !found ? task.goal : null),
      poles: task.poles,
      post: (task.kind === 'corner' || task.kind === 'mirror') && found ? task.goal : null,
      mark,
      cursor: !playing ? null : this.usesKeys() ? this.focused() : this.hover(),
      help: help ?? this.opening(),
      picked,
      trip,
      last,
      storms,
      near:
        !this.timed() || phase === 'done' || phase === 'party'
          ? null
          : late
            ? 1
            : this.clock.total() > 0
              ? 1 - this.timeShare()
              : 0,
      mood: phase === 'done' || phase === 'party' ? phase : 'play',
    };
  });
  protected readonly view = computed<SnowState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
    clock: this.timed(),
  }));
  protected readonly loadWorld = earlyWorld<SnowState>(() =>
    import('./snow-world').then((m) => m.SnowWorld),
  );

  /** A button on every square, from the top row down. Only one of them is a stop for the Tab key. */
  protected readonly focused = linkedSignal<number, number>({
    source: () => this.round().number,
    computation: () => 0,
  });
  protected readonly rows = computed(() => {
    const { play } = this.round();
    const { grid, kind, goal, poles, trees, from } = play.task;
    const { columns, rows } = grid;
    const at = this.layout();
    const focused = this.focused();
    // Counted, and not called by their names: those are what the child is looking for.
    const first = grid.points ? 0 : 1;
    const what = (n: number): SnowMessageKey => {
      if (poles.includes(n)) return 'isPost';
      if (trees.includes(n)) return 'isTree';
      const hole = holeAt(play, n);
      if (n === from || (kind === 'call' && n === goal && !hole)) return 'isFlag';
      if (hole?.far) return 'isBark';
      return !hole ? 'isSnow' : hole.thing === null ? 'isHole' : 'isFind';
    };
    return Array.from({ length: rows }, (_, line) => rows - 1 - line).map((y) =>
      Array.from({ length: columns }, (_, x) => {
        const n = cellOf(grid, x, y);
        return {
          n,
          label: this.t('square', {
            x: x + first,
            y: y + first,
            what: this.t(what(n), { n: holeAt(play, n)?.far ?? 0 }),
          }),
          tab: n === focused ? 0 : -1,
          ...squareSpot(at, grid, n),
        };
      }),
    );
  });

  /** The strip over the field: what is left in the tin, or who has found how much. */
  protected readonly strip = computed(() => {
    const { play } = this.round();
    const { kind, things, grid } = play.task;
    const out = (n: number) => squaresOf(grid, things[n]!).every((at) => holeAt(play, at));
    const long = kind === 'search' || kind === 'match';
    const all = long ? things.map(({ id }, n) => ({ id, out: out(n) })) : [];
    return {
      biscuits: play.biscuits,
      low: play.biscuits > 0 && play.biscuits < 4,
      scores: kind === 'match' ? { me: partsOf(play, 'me'), fox: partsOf(play, 'fox') } : null,
      /** How long they are, one behind the other. */
      units: all.reduce((sum, { id }) => sum + longOf(id), 0),
      things: [...all].sort((a, b) => a.id.localeCompare(b.id)),
      hidden: all
        .filter((one) => !one.out)
        .map(({ id }) => this.thingName(id))
        .join(', '),
    };
  });
  /** The way from the flag, which stays in sight. */
  protected readonly steps = computed(() => stepsOf(this.task()));
  /** The numbers at the edge, for somebody who listens. */
  protected readonly counted = computed(() => {
    if (!this.task().counts) return '';
    const { columns, rows } = countsOf(this.task());
    return this.t('countsSay', { columns: columns.join(', '), rows: rows.join(', ') });
  });
  /** What goes into the radio just now: "C ?", or the whole name while somebody runs. */
  protected readonly called = computed(() => {
    const { picked, trip } = this.round();
    const { grid, kind } = this.task();
    if (trip) return { by: trip.by, text: this.name(trip.to) };
    if (kind === 'go') return null;
    const { column, row } = picked;
    if (column === null && row === null) return null;
    const [x, y] = this.name(cellOf(grid, column ?? 0, row ?? 0)).match(/[A-H0-9]/g)!;
    const [first, second] = [column === null ? '?' : x, row === null ? '?' : y];
    return { by: 'me' as Team, text: `${first} ${second}` };
  });
  /** The two that light up on the pads. */
  protected readonly pressed = computed<Picked>(() => {
    const { picked, trip } = this.round();
    const { grid } = this.task();
    return trip?.by === 'me' ? { column: xOf(grid, trip.to), row: yOf(grid, trip.to) } : picked;
  });

  protected readonly reward = computed(() => {
    const { phase, complete, found } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as SnowMessageKey),
      points: this.t('rewardTasks', { n: found }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once all of
   * it is found. Null once the round is done: the fanfare's turn.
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
    this.music.follow(this.clock, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('shapes');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(SNOW_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the clock waits while a dog runs and while Fips plays.
    effect(() => {
      const waits = this.round().phase === 'run' || this.round().phase === 'fox';
      untracked(() => (waits ? this.clock.hold('dog') : this.clock.release('dog')));
    });
    // The buttons over the field follow the scene's size, like the camera does.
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

  protected t(key: SnowMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return snowText(this.i.locale(), key, values);
  }
  protected name(n: number) {
    return nameOf(this.task().grid, n, this.i.locale());
  }
  protected levelKey(stage: number) {
    return `snow${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as SnowMessageKey;
  }
  protected thingName(id: ThingId) {
    return this.t(`is.${id}`);
  }
  protected dogName(id: DogId) {
    return this.t(`dog.${id}`);
  }
  protected dogOf(stage: number) {
    return snowStage(`snow-${stage}`)!.dog;
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as SnowMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const { tasks } = this.round();
    const usual = (id: SnowPace) =>
      tasks.reduce((sum, task) => sum + clockSeconds(id, task), 0) / tasks.length;
    return SNOW_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: Math.round(usual(id)) }),
    }));
  });

  protected selectPace(pace: SnowPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.clock.clear();
  }

  protected begin() {
    this.chain.reset();
    this.stopTimers();
    this.endAfterCoach = false;
    this.clock.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newDog.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(SNOW_MUSIC, 1);
    this.sounds.play('start');
    this.beginTask();
  }

  // ---- Calling a square ----------------------------------------------------------------------------------

  /** A letter or a number into the radio. With both of them the dog runs. */
  protected pick(way: 'column' | 'row', n: number) {
    if (this.locked()) return this.sounds.play('knock');
    const { picked } = this.round();
    const next: Picked = { ...picked, [way]: picked[way] === n ? null : n };
    this.sounds.play('pad', way === 'row' ? 1 : 0);
    this.armIdle();
    this.patch({ picked: next });
    if (next.column !== null && next.row !== null)
      this.call(cellOf(this.task().grid, next.column, next.row));
  }
  /** A tap on the field: where the radio calls a square, the dog runs there; else it leaves a peg. */
  protected tap(n: number) {
    if (this.locked()) return;
    if (this.kind() === 'go') return this.call(n);
    this.sounds.play('peg');
    this.armIdle();
    this.patch({ mark: this.round().mark === n ? null : n, said: { key: 'marked' } });
  }

  private call(n: number) {
    const { play } = this.round();
    this.patch({ picked: NOBODY });
    const { poles, trees } = play.task;
    const shut = poles.includes(n) ? 'poleThere' : trees.includes(n) ? 'treeThere' : null;
    if (shut || holeAt(play, n)) {
      this.sounds.play('knock');
      this.armIdle();
      return this.patch({ said: { key: shut ?? 'again' } });
    }
    this.go(n, 'me');
  }
  private go(to: number, by: Team) {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.sounds.play('run', by === 'fox' ? 1 : 0);
    this.patch({
      phase: by === 'fox' ? 'fox' : 'run',
      trip: { id: ++trips, by, to },
      mark: null,
      help: null,
      said: null,
    });
    this.later(RUN, () => this.arrive(to, by));
  }
  private arrive(n: number, by: Team) {
    const round = this.round();
    const { trip } = round;
    if (!trip) return;
    const { play, outcome } = send(round.play, n, by);
    const { task } = play;
    const tin = play.tins > round.play.tins;
    this.sounds.play('dig');
    this.hears(outcome, by, tin, play);
    const small = outcome === 'found' && task.things[0];
    const out = outcome === 'found' || outcome === 'whole';
    this.patch({
      play,
      trip: null,
      last: { ...trip, outcome },
      finds: small ? [...round.finds, { n, id: small.id }] : round.finds,
      found: round.found + (out && by === 'me' ? 1 : 0),
      said: this.answer(play, n, by, outcome, tin),
    });
    if (isDone(play)) return this.finishTask();
    const again = outcome === 'part' || outcome === 'whole';
    if (task.kind === 'match' && again === (by === 'fox')) {
      this.patch({ phase: 'fox' });
      return this.later(DIGS + LOOKS, () => this.foxTurn());
    }
    // The fox's hole is there to be looked at.
    if (by === 'fox') return this.later(DIGS + LOOKS / 2, () => this.myTurn());
    this.myTurn();
  }
  private hears(outcome: Outcome, by: Team, tin: boolean, play: SnowPlay) {
    const after = DIGS * 0.8;
    if (outcome === 'part') this.sounds.play('part', partsOf(play, by), after);
    else if (outcome === 'empty')
      this.sounds.play(
        tin ? 'tin' : play.task.goal === null ? 'empty' : play.task.biscuits ? 'nose' : 'empty',
        0,
        after,
      );
    else this.sounds.play('found', this.round().found, after);
  }
  private myTurn() {
    this.patch({ phase: 'play' });
    this.armIdle();
  }
  private foxTurn() {
    this.patch({ said: { key: 'foxThinks' } });
    this.later(THINKS, () => {
      const { play } = this.round();
      this.go(foxCall(play, this.stage().fox, Math.random), 'fox');
    });
  }
  /** What the child is told about the hole. */
  private answer(play: SnowPlay, n: number, by: Team, outcome: Outcome, tin: boolean): Said {
    const { task } = play;
    const here = this.name(n);
    if (by === 'fox') return { key: outcome === 'empty' ? 'foxEmpty' : 'foxPart' };
    if (outcome === 'part') return { key: task.kind === 'match' ? 'partMatch' : 'part' };
    if (outcome !== 'empty') {
      const thing = holeAt(play, n)?.thing;
      if (task.kind === 'corner') return { key: 'doneFence' };
      if (task.kind === 'mirror') return { key: 'doneMirror' };
      return { key: 'whole', values: { thing: this.thingName(task.things[thing ?? 0]!.id) } };
    }
    if (tin) return { key: 'tin' };
    switch (task.kind) {
      case 'go':
      case 'call':
        if (isSwapped(task, n))
          return { key: task.grid.points ? 'orderPoint' : 'order', values: { here } };
        return task.kind === 'go'
          ? { key: 'wrongGo', values: { here, name: this.name(task.goal!) } }
          : { key: 'wrongCall', values: { here } };
      case 'corner':
        return { key: 'wrongCorner', values: { here } };
      case 'mirror':
        return { key: 'wrongMirror', values: { here } };
      case 'steps':
        return { key: 'wrongSteps', values: { here } };
      case 'bark': {
        const { far } = holeAt(play, n)!;
        return far === 1 ? { key: 'barkOne' } : { key: 'bark', values: { n: far! } };
      }
      case 'nose': {
        const { x, y } = holeAt(play, n)!.nose!;
        const up = y ? (y > 0 ? 'up' : 'down') : '';
        const side = x ? (x > 0 ? 'right' : 'left') : '';
        return { key: `nose.${[up, side].filter(Boolean).join('-')}` as SnowMessageKey };
      }
      case 'search':
        return { key: 'empty' };
      case 'match':
        return { key: 'emptyMatch' };
    }
  }

  /** The square under a mouse: a finger only taps. */
  protected over(square: number | null, event?: PointerEvent) {
    if (!event || event.pointerType === 'mouse') this.hover.set(square);
  }

  // ---- The whistle and the snowstorm ---------------------------------------------------------------------

  /** First it shows one of the two ways, and asked again the other one too. */
  protected ask() {
    if (this.locked()) return;
    const { play, help, asks } = this.round();
    const { kind, grid } = play.task;
    const more = !!help && WORKED_OUT.includes(kind);
    this.sounds.play('whistle');
    this.armIdle();
    const said = {
      go: more ? 'helpGoMore' : grid.points ? 'helpGoPoint' : 'helpGo',
      call: more ? 'helpCallMore' : grid.points ? 'helpCallPoint' : 'helpCall',
      corner: more ? 'helpCornerMore' : 'helpCorner',
      steps: more ? 'helpStepsMore' : 'helpSteps',
      mirror: more ? 'helpMirrorMore' : 'helpMirror',
      nose: 'helpNose',
      bark: 'helpNose',
      search: 'helpSearch',
      match: 'helpSearch',
    } as const satisfies Record<SnowTask['kind'], SnowMessageKey>;
    // Looking at the same squares once more costs nothing.
    const same = !!help && !more;
    this.patch({
      help: helpFor(play, more),
      asks: asks + (same ? 0 : 1),
      said: { key: said[kind] },
    });
  }

  private blow() {
    const { play, storms } = this.round();
    this.chain.add(false);
    const next = storm(play);
    this.sounds.play('storm');
    this.showBanner('stormBanner');
    this.patch({
      late: true,
      storms: storms + 1,
      play: next,
      help: null,
      said: { key: next === play ? 'stormCalm' : 'storm' },
    });
  }

  // ---- From one to the next -------------------------------------------------------------------------------

  /** The next thing lies on the same field: no break, only a short look. */
  private readonly goesOn = computed(() => {
    const { tasks, at } = this.round();
    return tasks[at + 1]?.stays ?? false;
  });
  protected readonly rests = computed(() => this.round().phase === 'party' || !this.goesOn());

  private finishTask() {
    const round = this.round();
    const { play } = round;
    const { kind } = play.task;
    const mine = partsOf(play, 'me');
    const won = mine > partsOf(play, 'fox');
    const clean =
      round.asks <= FREE_ASKS &&
      (kind === 'match' ? won : WORKED_OUT.includes(kind) ? !play.misses : !play.tins);
    const inTime = this.timed() && this.clock.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    const more = this.goesOn();
    if (!more) {
      this.showBanner(kind === 'match' && !won ? 'lostBanner' : 'doneBanner', DIGS * 1000);
      this.sounds.play('done', round.at, DIGS + 0.5);
    }
    this.patch({
      phase: 'done',
      picked: NOBODY,
      mark: null,
      help: null,
      clean: [...round.clean, clean],
      quick: round.quick + (inTime ? 1 : 0),
      score:
        round.score +
        FOUND_POINTS +
        (kind === 'search' || kind === 'match' ? mine * PART_POINTS : 0) +
        (clean ? CLEAN_POINTS : 0) +
        (inTime ? CLOCK_POINTS : 0) +
        extra,
    });
    if ((kind === 'go' || kind === 'call') && this.guide.add() >= GUIDED_TASKS)
      this.learning.set(false);
    if (!more) this.focus('.after .primary');
    this.later(more ? NEXT : SHOW, () => this.goOn());
  }
  /** On to the next one, by itself or because the child has seen enough. */
  protected goOn() {
    const { at, tasks, phase, play, number, finds } = this.round();
    if (phase === 'party') return this.finish();
    if (phase !== 'done') return;
    if (this.coachOpen()) {
      this.endAfterCoach = true;
      return;
    }
    const next = tasks[at + 1];
    if (!next) return this.party();
    // What was found stays; the empty holes are snowed in.
    const kept = next.stays
      ? {
          number,
          finds,
          play: startPlay(
            next,
            play.holes.filter(({ thing }) => thing !== null),
          ),
        }
      : {};
    this.patch({ at: at + 1, ...this.taskOf(next), ...kept });
    this.beginTask();
  }

  /** The dog drives everything home on the sledge; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', trip: null });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.after .primary');
    this.later(PARTY * 0.8, () => {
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
    this.newDog.set(result.first);
    // The winner's fanfare by stars, then the new best and the new dog.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Somebody plays with the keys: the square in the focus shines. */
  protected readonly usesKeys = signal(false);
  /** Keys: a letter and a digit call a square, the arrows walk over the field, Enter taps it. */
  protected onKey(event: KeyboardEvent) {
    this.usesKeys.set(true);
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
    const key = event.key.toLowerCase();
    if (target?.closest('.square') && this.walk(key)) return event.preventDefault();
    if (event.repeat) return;
    if (key === 'enter' && this.round().phase === 'party' && !target?.closest('button, a'))
      this.finish();
    else if (!this.locked()) this.type(key);
  }
  private type(key: string) {
    const { columns, rows, points } = this.task().grid;
    const digit = /^\d$/.test(key) ? Number(key) : null;
    const { picked } = this.round();
    const column = points ? digit : key.length === 1 ? 'abcdefgh'.indexOf(key) : -1;
    if (points && digit !== null && picked.column !== null) {
      if (digit < rows) this.pick('row', digit);
    } else if (column !== null && column >= 0 && column < columns) this.pick('column', column);
    else if (!points && digit !== null && digit > 0 && digit <= rows) this.pick('row', digit - 1);
  }
  private walk(key: string): boolean {
    const { grid } = this.task();
    const from = this.focused();
    const [x, y] = [xOf(grid, from), yOf(grid, from)];
    const to = {
      arrowleft: [x - 1, y],
      arrowright: [x + 1, y],
      arrowup: [x, y + 1],
      arrowdown: [x, y - 1],
    }[key];
    if (!to) return false;
    const [tx, ty] = to as [number, number];
    if (tx >= 0 && ty >= 0 && tx < grid.columns && ty < grid.rows) {
      this.focused.set(cellOf(grid, tx, ty));
      this.focus('.square[tabindex="0"]');
    }
    return true;
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, play, said, trip } = this.round();
    const { kind, grid, counts } = play.task;
    if (phase === 'party') return this.t('statusParty');
    if (trip) return this.t(trip.by === 'fox' ? 'foxCalls' : 'runs', { name: this.name(trip.to) });
    if (phase === 'done' && kind === 'match') {
      const [a, b] = [partsOf(play, 'me'), partsOf(play, 'fox')];
      return this.t(a > b ? 'wonMatch' : 'lostMatch', { a, b });
    }
    if (phase === 'done' && kind === 'search') return this.t('doneSearch');
    if (said) return this.t(said.key, said.values);
    const ask = {
      go: 'askGo',
      call: grid.points ? 'askCallPoint' : 'askCall',
      nose: 'askNose',
      steps: 'askSteps',
      bark: 'askBark',
      search: counts ? 'askCounts' : 'askSearch',
      match: 'askMatch',
      corner: 'askCorner',
      mirror: 'askMirror',
    } as const satisfies Record<SnowTask['kind'], SnowMessageKey>;
    const [along = '', up = ''] = this.steps().map(({ way, n }) => this.t(STEP[way], { n }));
    return this.t(ask[kind], { name: this.goalName(), along, up });
  });
  protected readonly nextTap = computed(
    () =>
      this.started() && !this.coachOpen() && !this.locked() && this.idle() && !this.round().help,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean, tasks, play } = this.round();
    const stars = this.stars();
    const match = play.task.kind === 'match';
    const tins = play.task.biscuits > 0;
    const help: SnowMessageKey =
      stars === 3
        ? match
          ? 'threeStarsMatch'
          : 'threeStars'
        : match
          ? 'twoStarsMatch'
          : stars === 1
            ? 'oneStar'
            : tins
              ? 'twoStarsSearch'
              : 'twoStars';
    return {
      clean: `${clean.filter(Boolean).length}/${tasks.length}`,
      cleanLabel: (match ? 'tileCleanMatch' : 'tileClean') as SnowMessageKey,
      title: (stars < 3 ? 'allDone' : 'perfectRound') as SnowMessageKey,
      help,
    };
  });
  /** The dog of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return snowStages.map(({ stage, dog }, n) => {
      const mine = found.includes(`snow-${stage}`);
      const values = { n: n + 1, name: this.dogName(dog) };
      return {
        stage,
        position: n + 1,
        dog,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });

  /** The dog of the kennel that is telling something. */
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
    this.hover.set(null);
    clearTimeout(this.idleTimer);
    this.clock.start(this.timed() ? clockSeconds(this.pace(), this.task()) : 0);
    this.armIdle();
    this.focus(this.kind() === 'go' ? '.square[tabindex="0"]' : '.key');
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }

  /** After a quiet spell without a move, the map hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The storm waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.clock.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.clock.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.goOn();
  }

  private showBanner(key: SnowMessageKey, wait = 0) {
    clearTimeout(this.bannerTimer);
    this.banner.set(null);
    this.bannerTimer = setTimeout(() => {
      this.banner.set(key);
      this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
    }, wait);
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

  private taskOf(task: SnowTask) {
    return {
      number: ++fields,
      play: startPlay(task),
      phase: 'play',
      trip: null,
      last: null,
      picked: NOBODY,
      mark: null,
      said: null,
      help: null,
      asks: 0,
      finds: [],
      storms: 0,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openRound(this.stage(), Math.random);
    return {
      ...this.taskOf(tasks[0]!),
      tasks,
      at: 0,
      clean: [],
      quick: 0,
      found: 0,
      score: 0,
      complete: false,
    };
  }
}
