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
import { askText, capital, helpText, missText } from './museum-ask';
import { MuseumDemo } from './museum-demo';
import { clueOf, nameOf, tellsOf, whenOf } from './museum-facts';
import { frameOf, LEAVES, lookSeconds, PARTY, type Who } from './museum-frame';
import {
  advance,
  check,
  choices,
  choose,
  CLEAN_POINTS,
  current,
  helpFor,
  isClean,
  mostSlots,
  MUSEUM_PACES,
  type MuseumPace,
  type MuseumPlay,
  NIGHT_POINTS,
  type Outcome,
  parseMuseumPace,
  pick,
  starsFor,
  startPlay,
  STEP_POINTS,
  stepSeconds,
  swap,
} from './museum-game';
import { GUIDE_KEY, GUIDED_THINGS, IDLE_GUIDE } from './museum-guide';
import { type Carry, dropAt, museumLayout, rolls, type Target, targetAt } from './museum-layout';
import { TOTAL_STAGES } from './museum-levels';
import { type MuseumMessageKey, museumText } from './museum-messages';
import { MUSEUM_MUSIC } from './museum-music';
import { MuseumScene } from './museum-scene';
import { MuseumScores } from './museum-scores';
import { MuseumSigns } from './museum-signs';
import { MuseumSkeleton } from './museum-skeleton';
import { MuseumSounds } from './museum-sounds';
import { museumStage, museumStages, type MuseumTask, stepsOf } from './museum-stages';
import { JOBS, type ThingId } from './museum-things';
import type { MuseumState } from './museum-world';

interface Round {
  /** A number of its own for every fresh hall. */
  readonly number: number;
  readonly halls: readonly MuseumTask[];
  readonly at: number;
  readonly play: MuseumPlay;
  /** The child thinks; the answer is right; one hall goes, the next one comes; the doors are open. */
  readonly phase: 'play' | 'done' | 'turn' | 'party';
  /** What was said last. */
  readonly said: string | null;
  /** The sun is up: no bonus for this answer any more. */
  readonly late: boolean;
  /** For every answer so far: right at the first go, and without help? */
  readonly clean: readonly boolean[];
  /** So many were right before the sun was up. */
  readonly early: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.museum-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before sunrise (at most a third). */
const HURRY_SECONDS = 8;
/** How long something is said over a question that has to be read again. */
const SAYS = 5200;
/** A finger that moves this far (pixels) carries something; one that does not is a tap. */
const DRAGS = 10;
/** So long after the right answer a tap does not skip what there is to see yet. */
const SEEN = 700;

let numbers = 0;

@Component({
  selector: 'app-museum',
  imports: [
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    MuseumDemo,
    MuseumScene,
    MuseumSigns,
    MuseumSkeleton,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [MuseumSounds, GameMusic],
  templateUrl: './museum.html',
  styleUrls: ['./museum.css', './museum-play.css', './museum-desk.css', './museum-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class TimeMuseum {
  /** Answers one after the other before sunrise make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = NIGHT_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(MuseumSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(MuseumScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => museumStage(this.params()?.get('id')) ?? museumStages[0]!,
  );
  /** The number in its id: its words and its bone. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where it stands in the row of levels. */
  protected readonly position = computed(() => museumStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `museum-${this.number()}`);
  protected readonly levelLinks = museumStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `museum-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseMuseumPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.rises());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<MuseumMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first things on a device a finger shows how something is carried. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_THINGS);
  /** What a finger carries, and where it is. */
  protected readonly carry = signal<Carry | null>(null);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly task = computed(() => this.play().task);
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly stars = computed((): 1 | 2 | 3 =>
    this.round().clean.length ? starsFor(this.round().clean) : 1,
  );
  /** In some levels a row is put right; there the desk always has the room for the big button. */
  protected readonly tall = computed(() => this.round().halls.some(({ kind }) => kind === 'sort'));
  protected readonly sorts = computed(() => this.task().kind === 'sort');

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

  /** The answers of the round. */
  protected readonly beads = computed(() => {
    const { halls, clean } = this.round();
    const count = halls.reduce((sum, hall) => sum + stepsOf(hall), 0);
    return Array.from({ length: count }, (_, n) => ({
      done: n < clean.length,
      now: n === clean.length,
    }));
  });

  protected readonly beadNow = computed(() =>
    Math.min(this.round().clean.length + 1, this.beads().length),
  );

  // ---- The hall and what lies over it --------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the hall has its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  protected readonly frame = computed(() => {
    const { number, play, phase, late } = this.round();
    const mood = phase === 'done' ? 'glad' : phase === 'turn' ? 'leaves' : phase;
    return frameOf(play, { number, mood, late });
  });
  private readonly most = computed(() => mostSlots(this.task()));
  protected readonly layout = computed(() =>
    museumLayout(this.size().width, this.size().height, {
      kind: this.frame().kind,
      slots: this.frame().slots.length,
      most: this.most(),
      timed: this.tracked(),
    }),
  );
  /** Without a clock the night passes with the round, but the sun waits for the last answer. */
  private readonly dawn = computed(() => {
    if (this.timed()) return this.clock.total() > 0 ? 1 - this.timeShare() : 0;
    const beads = this.beads();
    return (beads.filter(({ done }) => done).length / beads.length) * 0.7;
  });
  /** The bones in the hall; the one of this level is just being put in its place. */
  protected readonly bones = computed(() => [...new Set([...this.scores.found(), this.levelId()])]);
  protected readonly view = computed<MuseumState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
    most: this.most(),
    dawn: this.dawn(),
    drag: this.carry(),
    bones: this.bones(),
  }));
  protected readonly loadWorld = earlyWorld<MuseumState>(() =>
    import('./museum-world').then((m) => m.MuseumWorld),
  );
  /** Where a thing would go if the finger let go of it now. */
  protected readonly over = computed(() => {
    const carry = this.carry();
    return carry ? this.dropped(carry.x, carry.y) : null;
  });

  /**
   * Whoever plays with the keys goes from place to place, and Enter chooses. Fingers and mice never
   * meet these buttons: they mean the picture under them.
   */
  protected readonly spots = computed(() => {
    const { gaps, slots } = this.layout();
    const { play } = this.round();
    const places = play.task.kind === 'gap' ? gaps : slots;
    const { fields } = this.layout();
    return Array.from({ length: choices(play) }, (_, n) => {
      const { x, y, size } = places[n]!;
      const target: Target = { on: play.task.kind === 'gap' ? 'gap' : 'slot', n };
      const name = this.placeName(play, n);
      const label = play.struck.includes(n) ? this.t('roped', { name }) : play.picked === n ? this.t('chosen', { name }) : name; // prettier-ignore
      const field = fields[n];
      if (field) return { n, target, x: field.x + field.w / 2, y: field.y + field.h / 2, label };
      return { n, target, x, y: play.task.kind === 'gap' ? y : y - size / 2, label };
    });
  });
  private placeName(play: MuseumPlay, n: number): string {
    const { task, row } = play;
    const locale = this.i.locale();
    const thing = (id: ThingId) => nameOf(locale, id);
    switch (task.kind) {
      case 'gap': {
        const [a, b] = [row[n - 1], row[n]];
        if (!a) return this.t('gapFirst', { b: thing(b!) });
        return b ? this.t('gapMiddle', { a: thing(a), b: thing(b) }) : this.t('gapLast', { a: thing(a) }); // prettier-ignore
      }
      case 'sort':
        return capital(thing(row[n]!));
      case 'odd':
      case 'parade':
      case 'between':
        return capital(thing(task.things[n]!));
      case 'job':
        return `${capital(thing(JOBS[task.jobs[n]!].now))}: ${this.t(`job_${task.jobs[n]!}`)}`;
      case 'dig': {
        const { layer } = this.frame().slots[n]!;
        return this.t('layerName', { n: n + 1, time: layer ? this.t(layer) : '?' });
      }
      case 'rope': {
        const [a, b] = [task.rope[n]!, task.rope[n + 1]!].map((year) => (year < 0 ? this.i.format(-year) : year ? `${year}` : this.t('today'))); // prettier-ignore
        return this.t('gapMiddle', { a: a!, b: b! });
      }
      default:
        return this.whoName(this.frame().slots[n]!.who);
    }
  }
  private whoName(who: Who): string {
    if ('person' in who) return this.t(who.person);
    if ('kid' in who) return this.t('kid', { year: who.kid });
    return 'thing' in who ? capital(nameOf(this.i.locale(), who.thing)) : '';
  }

  /**
   * The finger that shows how: from the trolley up to the row. It goes to the thing that stands there
   * already, so it does not say on which side the new one belongs.
   */
  protected readonly shows = computed(() => {
    const { clean, phase, play } = this.round();
    if (clean.length || phase !== 'play' || !this.learning() || this.carry()) return null;
    if (play.task.kind !== 'gap' || this.number() !== 1 || play.misses) return null;
    const { guest, slots, plinth } = this.layout();
    const to = slots[0]!;
    return {
      x: guest.x,
      y: guest.y - guest.size * 0.4,
      dx: to.x - guest.x,
      dy: to.y + plinth - guest.y + guest.size * 0.4,
    };
  });

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as MuseumMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardThings', { n: clean.length }) };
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
  /** When the last answer turned out to be right. */
  private solvedAt = 0;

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
        if (level === 0) this.music.play(MUSEUM_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the night stands still while there is something to see.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('turn') : this.clock.release('turn')));
    });
    // The signs follow the scene's size, like the camera does.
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

  protected t(key: MuseumMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return museumText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `museum${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as MuseumMessageKey;
  }
  protected boneName(stage: number) {
    return this.t(`bone${stage}` as MuseumMessageKey);
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as MuseumMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const first = startPlay(this.round().halls[0]!);
    return MUSEUM_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: stepSeconds(id, first) }),
    }));
  });

  protected selectPace(pace: MuseumPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.clock.clear();
      this.patch({ late: false });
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
    this.letGo();
    this.started.set(true);
    this.music.play(MUSEUM_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.glass');
  }

  // ---- A finger or a mouse in the hall ---------------------------------------------------------

  private drag: {
    readonly id: number;
    readonly from: readonly [number, number];
    /** What can be carried away from here, and from which place of the row. */
    readonly key: string | null;
    readonly slot: number | null;
    moves: boolean;
  } | null = null;

  private at(event: PointerEvent): readonly [number, number] {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }
  protected down(event: PointerEvent) {
    if (this.drag || event.button > 0) return;
    // Whoever has seen enough goes on with a tap.
    if (this.round().phase === 'done') return this.skip();
    if (this.locked()) return;
    const [x, y] = this.at(event);
    const target = targetAt(this.layout(), x, y);
    const { kind, guest, slots } = this.frame();
    const slot = kind === 'sort' && target?.on === 'slot' ? target.n : null;
    const key =
      slot !== null ? slots[slot]!.key : target?.on === 'guest' && rolls(kind) ? (guest?.key ?? null) : null; // prettier-ignore
    this.drag = { id: event.pointerId, from: [event.clientX, event.clientY], key, slot, moves: false }; // prettier-ignore
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }
  protected move(event: PointerEvent) {
    const { drag } = this;
    if (!drag?.key || drag.id !== event.pointerId || this.locked()) return;
    const [fromX, fromY] = drag.from;
    if (!drag.moves) {
      if (Math.hypot(event.clientX - fromX, event.clientY - fromY) < DRAGS) return;
      drag.moves = true;
      this.sounds.play('lift');
      this.armIdle();
    }
    const [x, y] = this.at(event);
    this.carry.set({ key: drag.key, x, y });
  }
  protected up(event: PointerEvent) {
    const { drag } = this;
    if (!drag || drag.id !== event.pointerId) return;
    const [x, y] = this.at(event);
    this.letGo();
    if (this.locked()) return;
    this.armIdle();
    if (!drag.moves) {
      const target = targetAt(this.layout(), x, y);
      return target ? this.tap(target) : this.sounds.play('nothing');
    }
    const target = this.dropped(x, y);
    if (!target) return this.sounds.play('nothing');
    if (drag.slot === null) return this.tap(target);
    if (target.on !== 'slot' || target.n === drag.slot) return this.sounds.play('nothing');
    this.sounds.play('swap');
    this.patch({ play: swap(this.play(), drag.slot, target.n), said: null });
  }
  protected lost(event: PointerEvent) {
    if (this.drag?.id === event.pointerId) this.letGo();
  }
  private letGo() {
    this.drag = null;
    this.carry.set(null);
  }
  private dropped(x: number, y: number): Target | null {
    const { kind, slots } = this.frame();
    const target = dropAt(this.layout(), x, y);
    return target?.on === 'slot' && (kind === 'gap' || !slots[target.n]) ? null : target;
  }

  // ---- What a tap brings ------------------------------------------------------------------------

  protected tap(target: Target) {
    if (this.locked()) return;
    this.armIdle();
    const play = this.play();
    const locale = this.i.locale();
    if (target.on === 'guest') {
      const thing = current(play);
      this.sounds.play('look');
      // Of a chest it does not say which of the three things counts.
      if (thing && play.task.kind === 'chest') this.say(this.t('helpChest'));
      else if (thing && !this.frame().guest?.wrapped) this.say(clueOf(locale, thing));
      return;
    }
    if (play.task.kind === 'sort') {
      this.sounds.play(play.picked === null ? 'lift' : 'swap');
      return this.patch({ play: pick(play, target.n), said: null });
    }
    // Something in the row that stands there already tells what it is.
    if (play.task.kind === 'gap' && target.on === 'slot') {
      const thing = play.row[target.n]!;
      this.sounds.play('look', target.n);
      return this.say(this.about(thing));
    }
    this.answer(choose(play, target.n), target.n);
  }
  /** The guard opens the doors, or shows with ropes where something is not right yet. */
  protected doors() {
    if (this.locked() || !this.sorts()) return;
    this.sounds.play('doors');
    this.answer(check(this.play()), 0);
  }
  private answer({ play, result }: Outcome, n: number) {
    if (result === 'none') return this.sounds.play('nothing');
    if (result === 'right') return this.solved(play);
    this.sounds.play('miss');
    this.patch({ play });
    this.say(missText(this.i.locale(), play, n));
  }
  /** It is right: the sign shows when it was, and the thing tells something. */
  private solved(play: MuseumPlay) {
    const { late, score, early, clean } = this.round();
    const right = isClean(play);
    const inTime = this.timed() && this.clock.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    this.rest();
    clearTimeout(this.sayTimer);
    this.sounds.play('right', clean.length);
    if (this.guide.add() >= GUIDED_THINGS) this.learning.set(false);
    const said = this.praise(play);
    this.solvedAt = performance.now();
    this.patch({
      play,
      said,
      phase: 'done',
      clean: [...clean, right],
      early: early + (inTime ? 1 : 0),
      score: score + STEP_POINTS + (right ? CLEAN_POINTS : 0) + (inTime ? NIGHT_POINTS : 0) + extra, // prettier-ignore
    });
    this.showBanner(inTime ? 'goodBanner' : 'doneBanner');
    if (inTime) this.sounds.play('bright', 0, 0.7);
    this.later(lookSeconds(said), () => this.next());
  }
  private praise({ task, found, at }: MuseumPlay): string {
    if (task.kind === 'sort') return this.t('rightSort');
    return this.about('queue' in task ? task.queue[at]! : found.at(-1)!);
  }
  /** Its name, when it was, and what it has to tell. */
  private about(thing: ThingId): string {
    const locale = this.i.locale();
    return this.t('itIs', {
      name: capital(nameOf(locale, thing)),
      when: whenOf(locale, thing, (n) => this.i.format(n)),
      tells: tellsOf(locale, thing),
    });
  }
  protected skip() {
    if (this.round().phase !== 'done' || performance.now() - this.solvedAt < SEEN) return;
    clearTimeout(this.stepTimer);
    this.next();
  }
  private next() {
    const { at, halls, play } = this.round();
    const more = advance(play);
    if (more) {
      this.sounds.play('next');
      this.patch({ play: more, phase: 'play', said: null, late: false });
      return this.search();
    }
    const task = halls[at + 1];
    if (!task) return this.party();
    this.sounds.play('next');
    this.patch({ phase: 'turn', said: null });
    this.later(LEAVES, () => {
      this.patch({ at: at + 1, ...this.opened(task) });
      this.search();
    });
  }

  // ---- Help and the night --------------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    this.sounds.play('help');
    this.armIdle();
    const play = helpFor(this.play());
    this.patch({ play });
    this.say(helpText(this.i.locale(), play), 9000);
  }
  /** The time is up: the sun rises, and a visitor is at the door. The hall can still be put right. */
  private rises() {
    this.chain.add(false);
    this.sounds.play('sun');
    this.showBanner('lateBanner');
    this.patch({ late: true });
    this.say(this.t('late'));
  }

  /** The end: the doors open, and the skeleton dances; then the finish card comes. */
  private party() {
    clearTimeout(this.sayTimer);
    this.patch({ phase: 'party', said: null });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.ask');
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
    // The winner's fanfare by stars, then the new best and the new bone.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('bone', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys ----------------------------------------------------------------------------------------

  /** Escape puts back what has been picked up. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || !this.started() || this.coachOpen())
      return;
    const { phase, complete, play } = this.round();
    if (complete) return;
    if (event.key === 'Escape' && play.picked !== null)
      return this.patch({ play: { ...play, picked: null } });
    const target = event.target instanceof Element ? event.target : null;
    if (event.key !== 'Enter' || event.repeat || target?.closest('button, a')) return;
    if (phase === 'party') this.finish();
    else this.skip();
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, said, play } = this.round();
    if (phase === 'party') return this.t('statusParty');
    return said ?? askText(this.i.locale(), play, (n) => this.i.format(n));
  });
  protected readonly nextTap = computed(
    () =>
      this.started() && !this.coachOpen() && !this.locked() && this.idle() && !this.play().helped,
  );
  /** Says something for a while; then the question comes back. */
  private say(said: string, ms = SAYS) {
    clearTimeout(this.sayTimer);
    this.patch({ said });
    this.sayTimer = setTimeout(() => this.patch({ said: null }), ms);
  }

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const title: MuseumMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: MuseumMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar'; // prettier-ignore
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The bone of every level, or its number. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return museumStages.map(({ stage }, n) => {
      const id = `museum-${stage}`;
      const mine = found.includes(id);
      const values = { n: n + 1, name: this.boneName(stage) };
      return {
        id,
        stage,
        position: n + 1,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });
  /** The bone that is telling something. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  /** Its bone stands out in the skeleton. */
  protected readonly openBone = computed(() => {
    const open = this.openCard();
    return open === null ? null : `museum-${open}`;
  });
  protected tellCard(stage: number) {
    this.sounds.play('hello', stage);
    this.openCard.update((open) => (open === stage ? null : stage));
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  /** The child is next: the clock runs from now on. */
  private search() {
    this.clock.start(this.timed() ? stepSeconds(this.pace(), this.play()) : 0);
    this.armIdle();
    // The place that was chosen with the keys may have gone with its hall.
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

  /** Opens "how to play". The night stands still while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    this.rest();
    this.letGo();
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

  private showBanner(key: MuseumMessageKey) {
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

  private opened(task: MuseumTask) {
    return {
      number: ++numbers,
      play: startPlay(task),
      phase: 'play',
      said: null,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const halls = this.stage().halls(Math.random);
    return {
      ...this.opened(halls[0]!),
      halls,
      at: 0,
      clean: [],
      early: 0,
      score: 0,
      complete: false,
    };
  }
}
