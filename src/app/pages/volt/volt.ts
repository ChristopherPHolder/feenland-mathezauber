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
import { askText } from './volt-ask';
import { cablesFor } from './volt-answers';
import type { Foot } from './volt-circuit';
import { VoltDemo } from './volt-demo';
import { frameOf, LEAVES, LOOKS_AT, LOOKS_WRONG, PARTY, SHOWS } from './volt-frame';
import {
  CANDLE_POINTS,
  CLEAN_POINTS,
  choose,
  connect,
  flip,
  givenIn,
  helpFor,
  HOUSE_POINTS,
  inspect,
  isClean,
  mark,
  type Outcome,
  parseVoltPace,
  type Part,
  planOf,
  power,
  put,
  startPlay,
  starsFor,
  tapFoot,
  taskSeconds,
  undo,
  unscrew,
  VOLT_PACES,
  type VoltPace,
  type VoltPlay,
} from './volt-game';
import { GUIDE_KEY, GUIDED_HOUSES, IDLE_GUIDE } from './volt-guide';
import { VoltLamp } from './volt-lamps';
import { toHouse, toScreen, voltLayout } from './volt-layout';
import { TOTAL_STAGES } from './volt-levels';
import { THING_NAMES, voltText, type VoltMessageKey } from './volt-messages';
import { VOLT_MUSIC } from './volt-music';
import { VoltPlanCard } from './volt-plan-card';
import { type Dot, footAt, houseOf, type PlanId } from './volt-plans';
import { VoltScene } from './volt-scene';
import { VoltScores } from './volt-scores';
import { VoltSounds } from './volt-sounds';
import { openHouse, voltStage, voltStages, type VoltTask } from './volt-stages';
import { spotsOf, type Target, targetAt } from './volt-targets';
import type { ThingId } from './volt-things';
import { VoltThing } from './volt-thing';
import { VoltWiring } from './volt-wiring';
import type { VoltState } from './volt-world';

interface Said {
  readonly key: VoltMessageKey;
  readonly values?: Readonly<Record<string, string | number>>;
}
interface Round {
  /** A number of its own for every fresh house. */
  readonly number: number;
  readonly tasks: readonly VoltTask[];
  readonly at: number;
  readonly play: VoltPlay;
  /** The child thinks; the current is on; the house is right; it goes; all of them shine. */
  readonly phase: 'play' | 'runs' | 'done' | 'turn' | 'party';
  /** The switches that are closed while the current is on; null while it is off. */
  readonly run: readonly number[] | null;
  /** What was said last. */
  readonly said: Said | null;
  /** The candle is out: no bonus for this house any more. */
  readonly late: boolean;
  /** For every house so far: right at the first go, and without help? */
  readonly clean: readonly boolean[];
  /** So many were lit before the candle was down. */
  readonly bright: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.volt-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the candle goes out (at most a third). */
const HURRY_SECONDS = 8;
/** How long something is said over a question that has to be read again. */
const SAYS = 3600;
/** A finger that moves this far (pixels) pulls a cable; one that does not is a tap. */
const DRAGS = 12;

let numbers = 0;

@Component({
  selector: 'app-volt',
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
    VoltDemo,
    VoltLamp,
    VoltPlanCard,
    VoltScene,
    VoltThing,
    VoltWiring,
  ],
  providers: [VoltSounds, GameMusic],
  templateUrl: './volt.html',
  styleUrls: ['./volt.css', './volt-play.css', './volt-desk.css', './volt-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class VoltHouse {
  /** Houses lit one after the other before the candle is down make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = CANDLE_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(VoltSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(VoltScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => voltStage(this.params()?.get('id')) ?? voltStages[0]!);
  /** The number in the level's id: its words and its lamp go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where the level stands in the row. */
  protected readonly position = computed(() => voltStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `volt-${this.number()}`);
  protected readonly levelLinks = voltStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `volt-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseVoltPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.rests());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<VoltMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first houses on a device a finger shows how a cable is laid. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_HOUSES);
  /** Where the finger is that pulls a cable. */
  private readonly pulls = signal<{ readonly from: Foot; readonly to: Dot } | null>(null);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly task = computed(() => this.play().task);
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly stars = computed((): 1 | 2 | 3 =>
    this.round().clean.length ? starsFor(this.round().clean) : 1,
  );
  /** In some levels things are chosen for the gap; there the desk is always high enough for them. */
  protected readonly tall = computed(() =>
    this.stage().tasks.some(({ kind }) => kind === 'gap' || kind === 'hidden'),
  );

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

  /** The houses of the round. */
  protected readonly beads = computed(() => {
    const { tasks, at, phase } = this.round();
    const done = phase === 'play' || phase === 'runs' ? at : at + 1;
    return tasks.map((_, n) => ({ done: n < done, now: n === done }));
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the house has its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  protected readonly frame = computed(() => {
    const { number, play, phase, run, late } = this.round();
    const mood =
      phase === 'done' ? 'glad' : phase === 'turn' ? 'leaves' : phase === 'play' ? 'play' : phase;
    return frameOf(play, { number, mood, run, late });
  });
  private readonly plan = computed(() => planOf(this.task()));
  protected readonly layout = computed(() =>
    voltLayout(this.size().width, this.size().height, {
      rooms: this.plan().rooms,
      timed: this.tracked(),
    }),
  );
  /** 0: the candle beside the house is new, at 1 it goes out. A finished house gets a new one. */
  protected readonly evening = computed(() => {
    const { phase, late } = this.round();
    if (phase !== 'play' && phase !== 'runs') return 0;
    return late ? 1 : this.timed() && this.clock.total() > 0 ? 1 - this.timeShare() : 0;
  });
  protected readonly view = computed<VoltState>(() => {
    const { rooms, mood, late, number, lamps, residents } = this.frame();
    return {
      rooms,
      mood,
      late,
      number,
      lamps,
      residents,
      timed: this.tracked(),
      evening: this.evening(),
    };
  });
  protected readonly loadWorld = earlyWorld<VoltState>(() =>
    import('./volt-world').then((m) => m.VoltWorld),
  );

  /**
   * Whoever plays with the keys goes from place to place, and Enter taps. Fingers and mice never
   * meet these buttons: they mean the picture under them, and the nearest place counts.
   */
  protected readonly spots = computed(() => {
    const at = this.layout();
    const { play } = this.round();
    return spotsOf(play)
      .map(({ key, target, at: place }) => {
        const [x, y] = toScreen(at, place);
        return { key, target, x, y, label: this.nameOf(target) };
      })
      .sort((one, other) => one.y - other.y || one.x - other.x);
  });
  private nameOf(target: Target): string {
    const { play } = this.round();
    if (target.on === 'foot') {
      const { foot } = target;
      if (foot[0] === 'b') return this.t(foot === 'b+' ? 'footPlus' : 'footMinus');
      const values = { n: foot[1]!, side: 'abc'.indexOf(foot[2]!) + 1 };
      return this.t(foot[0] === 'l' ? 'footLamp' : 'footSwitch', values);
    }
    const { on, n } = target;
    if (on === 'cable') {
      const letter = play.task.kind === 'where' ? 'ABCD'[play.task.marks.indexOf(n)] : undefined;
      return letter ? this.t('partMark', { letter }) : this.t('partCable', { n: n + 1 });
    }
    const name = this.t(on === 'lamp' ? 'partLamp' : 'partSwitch', { n });
    const { kind } = play.task;
    if (kind === 'hidden' && on === 'lamp')
      return `${name}: ${this.t(play.outs.includes(n) ? 'stateOut' : 'stateIn')}`;
    if (kind !== 'press' && kind !== 'guess' && kind !== 'hidden') return name;
    if (this.plan().ways?.includes(n) && on === 'switch')
      return `${name}: ${this.t(play.closed.includes(n) ? 'stateDown' : 'stateUp')}`;
    const active = (kind === 'guess' ? play.marked : play.closed).includes(n);
    return `${name}: ${this.t(active ? 'stateOn' : 'stateOff')}`;
  }
  /** A cable on its way from its foot to the finger, in units of the house. */
  protected readonly pull = computed(() => {
    const pulls = this.pulls();
    if (!pulls) return null;
    const { rooms, spots, ways } = this.plan();
    const [x, y] = footAt(houseOf(rooms), spots, pulls.from, ways);
    const [a, b] = pulls.to;
    const sag = 3 + Math.hypot(a - x, b - y) * 0.12;
    return `M${x} ${y}Q${(x + a) / 2} ${(y + b) / 2 + sag} ${a} ${b}`;
  });

  /** gap: the things to choose from. */
  protected readonly things = computed(() => {
    const { task, tried, struck, inGap } = this.play();
    if (task.kind !== 'gap') return [];
    return task.things.map((id) => {
      const gone = struck.includes(id);
      const done = !gone && tried.includes(id);
      const name = this.things4()[id];
      return {
        id,
        gone,
        done,
        now: inGap === id,
        name,
        label: this.t(gone ? 'thingGone' : done ? 'thingDone' : 'thing', { name }),
      };
    });
  });
  /** hidden: the plans to choose from. */
  protected readonly plans = computed(() => {
    const { task, struck, solved } = this.play();
    if (task.kind !== 'hidden') return [];
    return task.cards.map((id, n) => {
      const gone = struck.includes(id);
      const letter = 'ABCD'[n]!;
      return {
        id,
        letter,
        gone,
        right: solved && id === task.plan,
        label: this.t(gone ? 'planGone' : 'partPlan', { letter }),
      };
    });
  });
  private readonly things4 = computed(() => THING_NAMES[this.i.locale()]);
  /** These are committed with the big button. */
  protected readonly powers = computed(() => ['wire', 'guess', 'press'].includes(this.task().kind));
  protected readonly wires = computed(() => this.task().kind === 'wire');
  protected readonly canUndo = computed(
    () => !this.locked() && this.play().cables.length > givenIn(this.play()),
  );

  /** The finger that shows how: from one foot of a missing cable to the other. */
  protected readonly shows = computed(() => {
    const { at, phase, play } = this.round();
    if (at || phase !== 'play' || !this.learning() || play.task.kind !== 'wire') return null;
    if (play.cables.length > givenIn(play) || this.pulls()) return null;
    const [first] = cablesFor(play.task);
    if (!first || this.position() !== 1) return null;
    const { rooms, spots } = this.plan();
    const place = (foot: Foot) => toScreen(this.layout(), footAt(houseOf(rooms), spots, foot));
    const [from, to] = [place(first.a), place(first.b)];
    return { x: from[0], y: from[1], dx: to[0] - from[0], dy: to[1] - from[1] };
  });

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as VoltMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardHouses', { n: clean.length }) };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything at the end.
   * Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    const { complete, phase } = this.round();
    return complete ? null : phase === 'party' ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private sayTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** What came while the film was open: it waits until that is closed. */
  private afterCoach: (() => void) | null = null;

  constructor() {
    this.music.follow(this.clock, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('discover');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(VOLT_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the candle waits while the current is on.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('turn') : this.clock.release('turn')));
    });
    // The cables follow the scene's size, like the camera does.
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

  protected t(key: VoltMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return voltText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `volt${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as VoltMessageKey;
  }
  protected lampName(stage: number) {
    return this.t(`lamp${stage}` as VoltMessageKey);
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as VoltMessageKey);
  }
  protected readonly paceOptions = computed(() =>
    VOLT_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: taskSeconds(id, this.round().tasks[0]!) }),
    })),
  );

  protected selectPace(pace: VoltPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.clock.clear();
      // What was said about the candle does not count any more.
      if (this.round().late) this.patch({ late: false, said: null });
    }
  }

  protected begin() {
    this.chain.reset();
    this.stopTimers();
    this.afterCoach = null;
    this.clock.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newOne.set(false);
    this.pulls.set(null);
    this.started.set(true);
    this.music.play(VOLT_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.glass');
  }

  // ---- A finger or a mouse on the house ------------------------------------------------------------

  private drag: { id: number; from: Dot; foot: Foot | null; moves: boolean } | null = null;

  private at(event: PointerEvent): Dot {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return toHouse(this.layout(), [event.clientX - box.left, event.clientY - box.top]);
  }
  protected down(event: PointerEvent) {
    if (this.locked() || this.drag || event.button > 0) return;
    const target = targetAt(this.play(), this.at(event));
    const foot = target?.on === 'foot' ? target.foot : null;
    this.drag = { id: event.pointerId, from: [event.clientX, event.clientY], foot, moves: false };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }
  /** From a foot a cable can be pulled as well. */
  protected move(event: PointerEvent) {
    const { drag } = this;
    if (!drag || drag.id !== event.pointerId || !drag.foot || this.locked()) return;
    const [x, y] = drag.from;
    if (!drag.moves && Math.hypot(event.clientX - x, event.clientY - y) < DRAGS) return;
    drag.moves = true;
    this.armIdle();
    this.pulls.set({ from: drag.foot, to: this.at(event) });
  }
  protected up(event: PointerEvent) {
    const { drag } = this;
    if (!drag || drag.id !== event.pointerId) return;
    this.drag = null;
    this.pulls.set(null);
    if (this.locked()) return;
    const target = targetAt(this.play(), this.at(event));
    if (drag.moves && drag.foot) {
      if (target?.on === 'foot' && target.foot !== drag.foot)
        return this.lays(connect(this.play(), drag.foot, target.foot));
      return this.sounds.play('nothing');
    }
    if (target) return this.tap(target);
    this.armIdle();
    this.sounds.play('nothing');
  }
  protected lost(event: PointerEvent) {
    if (this.drag?.id !== event.pointerId) return;
    this.drag = null;
    this.pulls.set(null);
  }

  // ---- What a tap brings ---------------------------------------------------------------------------------

  protected tap(target: Target) {
    if (this.locked()) return;
    this.armIdle();
    const play = this.play();
    if (target.on === 'foot') return this.lays(tapFoot(play, target.foot));
    switch (play.task.kind) {
      case 'press':
        this.sounds.play('click');
        return this.patch({ play: flip(play, target.n), said: null });
      case 'hidden':
        this.sounds.play(target.on === 'lamp' ? 'unclip' : 'click');
        return this.patch({ play: (target.on === 'lamp' ? unscrew : flip)(play, target.n), said: null }); // prettier-ignore
      case 'guess':
        this.sounds.play('mark');
        return this.patch({ play: mark(play, target.n), said: null });
      case 'spare':
        return this.takes(target);
      case 'fault':
      case 'where':
        return this.looks(target);
    }
  }
  private lays(play: VoltPlay) {
    const before = this.play().cables.length;
    const { length } = play.cables;
    this.sounds.play(length > before ? 'clip' : length < before ? 'unclip' : 'pick', length);
    this.armIdle();
    this.patch({ play, said: null });
  }
  protected takeBack() {
    if (!this.canUndo()) return;
    this.sounds.play('unclip');
    this.armIdle();
    this.patch({ play: undo(this.play()), said: null });
  }
  /** Something is broken, and this is what the child thinks it is. */
  private looks(part: Part) {
    const { play, result } = inspect(this.play(), part);
    const { task } = play;
    if (result === 'none') return;
    if (result === 'solved') {
      const open = task.kind === 'fault' && part.on === 'switch';
      return this.solved(play, { key: open ? 'rightOpen' : part.on === 'lamp' ? 'rightLamp' : 'rightCable' }); // prettier-ignore
    }
    const letter = task.kind === 'where' ? 'ABCD'[task.marks.indexOf(part.n)]! : '';
    this.sounds.play('miss');
    this.patch({ play });
    this.say(result === 'elsewhere' ? { key: 'missWhere', values: { letter } } : { key: 'missFine' }); // prettier-ignore
  }
  /** A cable is taken away, and the lamps show what comes of it. If it was needed, it comes back. */
  private takes(part: Part) {
    const outcome = inspect(this.play(), part);
    if (outcome.result === 'none') return;
    if (outcome.result === 'solved') return this.solved(outcome.play, { key: 'rightSpare' });
    this.rest();
    clearTimeout(this.sayTimer);
    this.sounds.play('unclip');
    this.runs(outcome, 0);
  }
  /** hidden: this plan it is, says the child. */
  protected says(plan: PlanId) {
    if (this.locked()) return;
    const letter = this.plans().find(({ id }) => id === plan)!.letter;
    const { play, result } = choose(this.play(), plan);
    if (result === 'none') return this.sounds.play('nothing');
    if (result === 'solved') return this.solved(play, { key: 'rightHidden' });
    this.armIdle();
    this.sounds.play('miss');
    this.patch({ play });
    this.say({ key: 'missUnlike', values: { letter } });
  }
  /** A thing goes into the gap, and the lamp says at once what comes of it. */
  protected lay(thing: ThingId) {
    if (this.locked()) return;
    const { play, result } = put(this.play(), thing);
    if (result === 'none') return this.sounds.play('nothing');
    this.armIdle();
    const values = { name: this.things4()[thing] };
    if (play.task.kind !== 'gap') return;
    const right = play.task.want === 'leads' ? 'rightLeads' : 'rightStops';
    if (result === 'solved') return this.solved(play, { key: right, values });
    this.patch({ play });
    if (result === 'found') this.sounds.play('found', play.tried.length);
    else this.sounds.play('miss');
    this.say({ key: result === 'found' ? right : result === 'blocks' ? 'missBlocks' : 'missPasses', values }); // prettier-ignore
  }

  // ---- The current ---------------------------------------------------------------------------------------

  /** The current is turned on, and everybody sees what it really does. */
  protected power() {
    if (this.locked() || !this.powers()) return;
    this.rest();
    clearTimeout(this.sayTimer);
    this.sounds.play('power');
    this.runs(power(this.play()), 0);
  }
  private runs(outcome: Outcome, n: number) {
    const { play, result, shows } = outcome;
    const last = n >= shows.length - 1;
    const wrong = last && result !== 'solved';
    // The task counts as solved only once all positions of the switches were to be seen.
    this.patch({
      play: { ...play, solved: false },
      phase: 'runs',
      run: shows[n] ?? [],
      said: wrong ? { key: this.wrongKey(outcome) } : null,
    });
    if (n) this.sounds.play('click');
    if (wrong) this.sounds.play(result === 'short' ? 'hiss' : result === 'wakes' ? 'wakes' : 'miss', 0, 0.35); // prettier-ignore
    this.later(wrong ? LOOKS_WRONG : shows.length > 1 ? SHOWS : 0.7, () => {
      if (!last) return this.runs(outcome, n + 1);
      if (!wrong) return this.solved(play, { key: this.praise(play) }, shows[n]);
      // What was only taken away to see what happens is back again.
      this.patch({ play: { ...play, away: null }, phase: 'play', run: null });
      this.say({ key: this.wrongKey(outcome) });
      this.armIdle();
    });
  }
  private wrongKey({ result, play }: Outcome): VoltMessageKey {
    if (result === 'ways')
      return play.task.kind === 'wire' && play.task.goal === 'choose' ? 'missChoose' : 'missStairs';
    const keys: Partial<Record<Outcome['result'], VoltMessageKey>> = {
      short: 'missShort',
      open: 'missOpen',
      some: 'missSome',
      weak: 'missWeak',
      stays: 'missStays',
      dies: 'missDies',
      dark: 'missDark',
      wakes: 'missWakes',
      turns: 'missTurns',
      still: 'missStill',
      needed: 'missNeeded',
    };
    return keys[result] ?? 'missGuess';
  }
  private praise({ task }: VoltPlay): VoltMessageKey {
    if (task.kind === 'guess') return 'rightGuess';
    if (task.kind !== 'wire') return 'rightPress';
    return ({ lit: 'rightLit', bright: 'rightBright', switch: 'rightSwitch', own: 'rightOwn', both: 'rightBoth', either: 'rightEither', fan: 'rightFan', choose: 'rightChoose', stairs: 'rightStairs', night: 'rightNight', main: 'rightMain' } as const)[task.goal]; // prettier-ignore
  }
  /** The house is right: a moment to look at it, and then the next one. */
  private solved(play: VoltPlay, said: Said, run: readonly number[] = []) {
    const { late, score, bright, clean } = this.round();
    const right = isClean(play);
    const inTime = this.timed() && this.clock.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    this.rest();
    clearTimeout(this.sayTimer);
    this.sounds.play('right', clean.length);
    if (this.guide.add() >= GUIDED_HOUSES) this.learning.set(false);
    this.patch({
      play,
      said,
      run,
      phase: 'done',
      clean: [...clean, right],
      bright: bright + (inTime ? 1 : 0),
      score: score + HOUSE_POINTS + (right ? CLEAN_POINTS : 0) + (inTime ? CANDLE_POINTS : 0) + extra, // prettier-ignore
    });
    // In a house that was to stay dark there is no light to speak of.
    this.showBanner(inTime ? 'goodBanner' : play.task.kind === 'guess' ? 'capSee' : 'doneBanner');
    if (inTime) this.sounds.play('bright', 0, 0.7);
    this.later(LOOKS_AT + 0.5, () => this.next());
  }
  private next() {
    const { at, tasks } = this.round();
    const task = tasks[at + 1];
    if (!task) return this.party();
    this.sounds.play('next');
    this.patch({ phase: 'turn' });
    this.later(LEAVES, () => {
      this.patch({ at: at + 1, ...this.opened(task) });
      this.search();
    });
  }

  // ---- Help and the candle -------------------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    this.sounds.play('help');
    this.armIdle();
    const play = helpFor(this.play());
    this.patch({ play });
    this.say({ key: this.helpKey(play) }, 8000);
  }
  private helpKey({ task }: VoltPlay): VoltMessageKey {
    if (task.kind === 'wire')
      return ({ lit: 'helpLit', bright: 'helpBright', switch: 'helpSwitch', own: 'helpOwn', both: 'helpBoth', either: 'helpEither', fan: 'helpFan', choose: 'helpChoose', stairs: 'helpStairs', night: 'helpNight', main: 'helpMain' } as const)[task.goal]; // prettier-ignore
    if (task.kind === 'guess' && task.bright) return 'helpBrightest';
    if (task.kind === 'press' && this.plan().ways) return 'helpTurn';
    return ({ spare: 'helpSpare', hidden: 'helpHidden', gap: 'helpGap', guess: 'helpGuess', fault: 'helpFault', where: 'helpWhere', press: 'helpPress' } as const)[task.kind]; // prettier-ignore
  }
  /** The time is up: the candle goes out. The house can still be lit. */
  private rests() {
    this.chain.add(false);
    this.sounds.play('puff');
    this.showBanner('lateBanner');
    this.patch({ late: true });
    this.say({ key: 'late' });
  }

  /** The end: the whole house shines once more; then the finish card comes. */
  private party() {
    clearTimeout(this.sayTimer);
    this.patch({ phase: 'party', said: null, run: [] });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.after .primary');
    this.later(PARTY, () => this.finish());
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'party' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newOne.set(result.first);
    // The winner's fanfare by stars, then the new best and the new lamp.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('lamp', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Escape lets go of a cable that has begun. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || !this.started() || this.coachOpen())
      return;
    const { phase, complete, play } = this.round();
    if (complete) return;
    if (event.key === 'Escape' && play.picked)
      return this.patch({ play: { ...play, picked: null } });
    const target = event.target instanceof Element ? event.target : null;
    if (
      event.key === 'Enter' &&
      !event.repeat &&
      phase === 'party' &&
      !target?.closest('button, a')
    )
      this.finish();
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, said, play } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (said) return this.t(said.key, said.values);
    if (play.picked && this.learning()) return this.t('howOther');
    return askText(this.i.locale(), play);
  });
  protected readonly nextTap = computed(
    () =>
      this.started() && !this.coachOpen() && !this.locked() && this.idle() && !this.play().helped,
  );
  /** Says something for a while; then the question comes back. */
  private say(said: Said, ms = SAYS) {
    clearTimeout(this.sayTimer);
    this.patch({ said });
    this.sayTimer = setTimeout(() => this.patch({ said: null }), ms);
  }

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const title: VoltMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: VoltMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar';
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The lamp of every level, or its number. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return this.levelLinks.map(({ stage, position }) => {
      const mine = found.includes(`volt-${stage}`);
      const values = { n: position, name: this.lampName(stage) };
      return { stage, position, mine, label: this.t(mine ? 'albumMine' : 'albumFree', values) };
    });
  });
  /** The lamp that is telling something. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  protected tellCard(stage: number) {
    this.sounds.play('hello', stage);
    this.openCard.update((open) => (open === stage ? null : stage));
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  /** The child is next: the clock runs from now on. */
  private search() {
    this.clock.start(this.timed() ? taskSeconds(this.pace(), this.task()) : 0);
    this.armIdle();
    // The place that was tapped with the keys has gone with its house.
    requestAnimationFrame(() => {
      const { activeElement, body } = this.host.nativeElement.ownerDocument;
      if (this.started() && (!activeElement || activeElement === body)) this.focus('.glass');
    });
  }
  private rest() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(() => {
      if (this.coachOpen()) this.afterCoach = then;
      else then();
    }, seconds * 1000);
  }

  /** After a quiet spell without a move, the help button hops. */
  private armIdle() {
    this.rest();
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The candle waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    this.rest();
    this.drag = null;
    this.pulls.set(null);
    this.clock.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.clock.release('coach');
    if (!this.locked()) this.armIdle();
    this.focus('.help');
    const then = this.afterCoach;
    this.afterCoach = null;
    then?.();
  }

  private showBanner(key: VoltMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(null);
    this.bannerTimer = setTimeout(() => {
      this.banner.set(key);
      this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
    });
  }

  private stopTimers() {
    clearTimeout(this.stepTimer);
    clearTimeout(this.sayTimer);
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

  private opened(task: VoltTask) {
    return {
      number: ++numbers,
      play: startPlay(task),
      phase: 'play',
      run: null,
      said: null,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openHouse(this.stage(), Math.random);
    return {
      ...this.opened(tasks[0]!),
      tasks,
      at: 0,
      clean: [],
      bright: 0,
      score: 0,
      complete: false,
    };
  }
}
