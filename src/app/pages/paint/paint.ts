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
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { saved } from '../../core/saved';
import { Bits } from '../../shared/bits/bits-art';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { PaintDemo } from './paint-demo';
import { frameOf, GLAD, LEAVES, PARTY, SPEED } from './paint-frame';
import {
  again,
  back,
  canGoBack,
  chooseStreet,
  CLEAN_POINTS,
  helpFor,
  isClean,
  PAINT_PACES,
  type PaintPace,
  type PaintPlay,
  paint,
  parsePaintPace,
  picksStart,
  picksStreet,
  standAt,
  starsFor,
  startPlay,
  SUN_POINTS,
  TOWN_POINTS,
  townSeconds,
  turnTo,
} from './paint-game';
import { IDLE_GUIDE } from './paint-guide';
import { cornerAt, drawnTo, ON_TRUCK, oneOf, paintLayout, pointOn, streetAt } from './paint-layout';
import { TOTAL_STAGES } from './paint-levels';
import { type PaintMessageKey, paintText } from './paint-messages';
import { PAINT_MUSIC } from './paint-music';
import {
  allPainted,
  colorNow,
  entry,
  goesTo,
  hasKey,
  isPainted,
  mouths,
  openStreets,
  otherEnd,
  paintLeft,
  planksLeft,
  type Point,
  type Town,
  waits,
  whiteStreets,
} from './paint-net';
import { PLAIN, potBits, potOf } from './paint-pots';
import { PaintScene } from './paint-scene';
import { PaintScores } from './paint-scores';
import { PaintSounds } from './paint-sounds';
import { paintStage, paintStages } from './paint-stages';
import type { PaintState } from './paint-world';

interface Round {
  /** A number of its own for every fresh town. */
  readonly number: number;
  readonly towns: readonly Town[];
  readonly at: number;
  readonly play: PaintPlay;
  /** The child paints; the town is done; it goes, and the next one comes; everybody celebrates. */
  readonly phase: 'play' | 'glad' | 'leaves' | 'party';
  /** What was said last. */
  readonly said: string | null;
  /** It is raining: no bonus for this town any more. */
  readonly late: boolean;
  /** For every town so far: never stuck, and without help? */
  readonly clean: readonly boolean[];
  /** So many were done before the rain. */
  readonly early: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.paint-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the rain (at most a third). */
const HURRY_SECONDS = 8;
/** A finger that moves this far (pixels) draws; one that does not is a tap. */
const DRAGS = 10;
/** So long after the right answer a tap does not skip what there is to see yet. */
const SEEN = 700;
const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
};

/** What is said when somebody taps a street that has to wait. */
const WAITS = { last: 'askLast', color: 'otherColor', gate: 'gateShut' } as const;

let numbers = 0;

@Component({
  selector: 'app-paint',
  imports: [
    Bits,
    CoachDialog,
    CollectionRow,
    GameHeader,
    PaintDemo,
    PaintScene,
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
  ],
  providers: [PaintSounds, GameMusic],
  templateUrl: './paint.html',
  styleUrls: ['./paint.css', './paint-play.css', './paint-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class WetPaint {
  /** Towns one after the other before the rain make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = SUN_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(PaintSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(PaintScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => paintStage(this.params()?.get('id')) ?? paintStages[0]!,
  );
  /** The number of the level, which its pot has, too; and its place in the game. */
  protected readonly level = computed(() => this.stage().stage);
  protected readonly position = computed(() => paintStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `paint-${this.level()}`);
  protected readonly levelLinks = paintStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `paint-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parsePaintPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.rain());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<PaintMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly locked = computed(() => this.round().phase !== 'play' || this.play().solved);
  protected readonly stars = computed((): 1 | 2 | 3 =>
    this.round().clean.length ? starsFor(this.round().clean) : 1,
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

  /** The towns of the round. */
  protected readonly beads = computed(() => {
    const { towns, clean } = this.round();
    return towns.map((_, n) => ({ done: n < clean.length, now: n === clean.length }));
  });
  protected readonly beadNow = computed(() =>
    Math.min(this.round().clean.length + 1, this.beads().length),
  );
  // ---- The town and what lies over it --------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the town has its place. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  protected readonly truck = computed(() => {
    const worn = this.scores.worn();
    return worn === null ? PLAIN : potOf(worn);
  });
  protected readonly frame = computed(() => {
    const { number, play, phase, late } = this.round();
    return frameOf(play, {
      number,
      mood: phase === 'play' ? undefined : phase,
      rains: late,
      truck: this.truck(),
    });
  });
  protected readonly layout = computed(() =>
    paintLayout(this.size().width, this.size().height, this.play().town, { timed: this.tracked() }),
  );
  /** So far the shadow of the cloud has come; it runs back when the town is ready in time. */
  protected readonly cloud = computed(() => {
    const { late, phase } = this.round();
    if (!this.timed() || this.clock.total() === 0) return 0;
    return late ? 1 : phase === 'play' ? 1 - this.timeShare() : 0;
  });
  protected readonly view = computed<PaintState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
    cloud: this.cloud(),
  }));
  protected readonly loadWorld = earlyWorld<PaintState>(() =>
    import('./paint-world').then((m) => m.PaintWorld),
  );

  /** The white streets at every corner, for whoever has asked. */
  protected readonly counts = computed(() => {
    const { counts } = this.frame();
    return (counts ?? []).map((n, corner) => ({ n, ...this.layout().corners[corner]! }));
  });
  /** What is left in the tank: a drop for every street. */
  protected readonly drops = computed(() => {
    const play = this.play();
    const { tank } = play.town;
    if (!tank) return null;
    const left = paintLeft(play, play.turn);
    return { left, all: Array.from({ length: tank }, (_, n) => n < left) };
  });
  /** The next of the two colours, where the paint changes after every street. */
  protected readonly color = computed(() => {
    const play = this.play();
    return play.town.colors && !play.solved ? colorNow(play) : null;
  });
  protected readonly planks = computed(() => {
    const play = this.play();
    return play.town.planks ? planksLeft(play) : null;
  });
  protected readonly key = computed(() => {
    const play = this.play();
    return play.town.gate ? hasKey(play) : null;
  });
  protected readonly canBack = computed(() => !this.locked() && canGoBack(this.play()));
  /** What stands on the desk. */
  protected readonly note = computed((): string => {
    const { phase, said, play } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'glad' || play.solved) return this.t('right');
    if (play.stuck) return this.t(allPainted(play) ? 'notFlag' : 'stuck');
    if (said) return said;
    if (picksStreet(play)) return this.t(play.town.choice!.kind === 'build' ? 'askBuild' : 'askClose'); // prettier-ignore
    const { goal, last, colors, gate, tunnel, planks } = play.town;
    if (picksStart(play)) return this.t(goal === undefined ? 'askStart' : 'askFlag');
    if (!play.trail.length) {
      const rules = [play.at.length > 1 && 'askTrucks', last !== undefined && 'askLast', colors && 'askColors', gate && 'askKey', tunnel && 'askTunnel', planks && 'askPlank'] as const; // prettier-ignore
      return this.t(rules.find((rule) => !!rule) || 'askGo');
    }
    if (planks && openStreets(play, play.turn).every((n) => isPainted(play, n)))
      return this.t('plankNow');
    return this.t('status', { n: whiteStreets(play).length });
  });

  // ---- For whoever plays with the keys ------------------------------------------------------------

  /**
   * With the keys everything goes from corner to corner, and Enter chooses. Fingers and mice never
   * meet these buttons: they mean the picture under them.
   */
  protected readonly spots = computed(() => {
    const at = this.layout();
    const play = this.play();
    const { town, turn } = play;
    const middle = (n: number, t: number) => pointOn(at, town.streets[n]!, t);
    if (this.locked()) return [];
    if (picksStreet(play)) {
      const { kind, streets } = town.choice!;
      return streets.map((n) => {
        const { a, b } = town.streets[n]!;
        const label = this.t(kind === 'build' ? 'buildThis' : 'closeThis', { a: a + 1, b: b + 1 });
        return { key: `street ${n}`, label, ...middle(n, 0.5), go: () => this.pickStreet(n) };
      });
    }
    if (picksStart(play))
      return at.corners.map((corner, n) => ({ key: `start ${n}`, label: this.t('startAt', { n: n + 1 }), ...corner, go: () => this.stand(n) })); // prettier-ignore
    const moves = play.stuck ? [] : openStreets(play, turn);
    const ends = moves.map((n) => goesTo(play, turn, n));
    return [
      ...moves.map((n, k) => {
        const to = ends[k]!;
        const twins = ends.filter((one) => one === to).length > 1;
        const way = ends.slice(0, k + 1).filter((one) => one === to).length;
        const name: PaintMessageKey = isPainted(play, n)
          ? 'plankTo'
          : twins
            ? 'driveWay'
            : 'driveTo';
        const label = this.t(name, twins ? { n: to + 1, k: way } : { n: to + 1 });
        const place = twins ? middle(n, 0.5) : at.corners[to]!;
        return { key: `street ${n}`, label, ...place, go: () => this.drive(n) };
      }),
      ...play.at.flatMap(
        (corner, n) =>
        n === turn || corner === null
          ? []
          : [{ key: `truck ${n}`, label: this.t('takeTruck', { n: n + 1 }), ...at.corners[corner]!, go: () => this.takeTruck(n) }], // prettier-ignore
      ),
    ];
  });

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as PaintMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardTowns', { n: clean.length }) };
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
        if (level === 0) this.music.play(PAINT_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the clock stands still while there is something to see.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('turn') : this.clock.release('turn')));
    });
    // The buttons follow the scene's size, like the camera does.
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

  protected t(key: PaintMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return paintText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `paint${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as PaintMessageKey;
  }
  protected name(stage: number) {
    return this.t(`pot${stage}` as PaintMessageKey);
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as PaintMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const first = this.round().towns[0]!;
    return PAINT_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: townSeconds(id, first) }),
    }));
  });

  protected selectPace(pace: PaintPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.clock.clear();
      const { said } = this.round();
      this.patch({ late: false, said: said === this.t('rains') ? null : said });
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
    this.music.play(PAINT_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.glass');
  }

  // ---- A finger or a mouse over the town ---------------------------------------------------------

  private finger: {
    readonly id: number;
    readonly from: Point;
    /** Where it has been since the last corner. */
    way: Point[];
    moves: boolean;
    drew: boolean;
  } | null = null;

  private at(event: PointerEvent): Point {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }
  protected down(event: PointerEvent) {
    if (this.finger || event.button > 0) return;
    // Whoever has seen enough goes on with a tap.
    if (this.round().phase === 'glad') return this.skip();
    if (this.locked()) return;
    const from = this.at(event);
    this.finger = { id: event.pointerId, from, way: [from], moves: false, drew: false };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }
  /** A finger that is drawn from corner to corner takes the truck along. */
  protected move(event: PointerEvent) {
    const { finger } = this;
    if (!finger || finger.id !== event.pointerId || this.locked()) return;
    const point = this.at(event);
    if (!finger.moves) {
      if (Math.hypot(point.x - finger.from.x, point.y - finger.from.y) < DRAGS) return;
      finger.moves = true;
      const corner = cornerAt(this.layout(), finger.from.x, finger.from.y);
      const { at, turn } = this.play();
      if (corner !== null) {
        if (picksStart(this.play())) this.stand(corner);
        // Whoever draws from the other truck means that one.
        else if (at.includes(corner) && at[turn] !== corner) this.takeTruck(at.indexOf(corner));
      }
    }
    finger.way.push(point);
    const play = this.play();
    if (picksStart(play) || picksStreet(play) || play.stuck) return;
    const street = drawnTo(this.layout(), play, play.turn, finger.way);
    if (street === null) return;
    finger.way = [point];
    finger.drew = true;
    this.drive(street);
  }
  protected up(event: PointerEvent) {
    const { finger } = this;
    if (!finger || finger.id !== event.pointerId) return;
    this.letGo();
    if (this.locked() || finger.drew) return;
    this.touch(this.at(event));
  }
  protected lost(event: PointerEvent) {
    if (this.finger?.id === event.pointerId) this.letGo();
  }
  private letGo() {
    this.finger = null;
  }

  // ---- What a tap brings ------------------------------------------------------------------------

  private touch({ x, y }: Point) {
    const at = this.layout();
    const play = this.play();
    const { town, turn } = play;
    if (picksStreet(play)) {
      const street = oneOf(at, town, town.choice!.streets, x, y);
      return street === null ? this.nothing(null) : this.pickStreet(street);
    }
    const corner = cornerAt(at, x, y);
    if (picksStart(play)) return corner === null ? this.nothing(null) : this.stand(corner);
    if (play.stuck) return this.nothing(null);
    // A tap on the other truck means that one.
    const truck = cornerAt(at, x, y, ON_TRUCK);
    const other = play.at.findIndex((one, n) => n !== turn && one === truck && truck !== null);
    if (other >= 0) return this.takeTruck(other);
    const street = streetAt(at, play, turn, x, y);
    return street === null ? this.nothing(corner) : this.drive(street);
  }
  /** Why nobody can drive there. */
  private nothing(corner: number | null) {
    const play = this.play();
    this.sounds.play('nothing');
    this.armIdle();
    const from = play.at[play.turn];
    if (corner === null || from === null || from === undefined || corner === from || play.stuck) return; // prettier-ignore
    const here = mouths(play.town, from);
    const between = play.town.streets.flatMap(({ a, b }, n) => ((here.includes(a) && b === corner) || (here.includes(b) && a === corner) ? [n] : [])); // prettier-ignore
    const white = between.find((n) => !isPainted(play, n));
    const wait = white === undefined ? null : waits(play, white);
    const said: PaintMessageKey = !between.length
      ? 'notThere'
      : white === undefined
        ? 'wetPaint'
        : paintLeft(play, play.turn) < 1
          ? 'tankEmpty'
          : wait
            ? WAITS[wait]
            : 'oneWay';
    this.patch({ said: this.t(said) });
  }
  private stand(corner: number) {
    if (this.locked()) return;
    this.sounds.play('stand');
    this.patch({ play: standAt(this.play(), corner), said: null });
    this.armIdle();
  }
  private pickStreet(street: number) {
    if (this.locked()) return;
    this.sounds.play('build');
    this.patch({ play: chooseStreet(this.play(), street), said: null });
    this.armIdle();
  }
  private takeTruck(truck: number) {
    if (this.locked()) return;
    this.sounds.play('turn');
    this.patch({ play: turnTo(this.play(), truck), said: null });
    this.armIdle();
  }
  /** The truck paints a street, and the next one can be tapped while it still drives. */
  private drive(street: number) {
    if (this.locked()) return;
    const { play, result } = paint(this.play(), street);
    if (result === 'none') return this.sounds.play('nothing');
    this.sounds.play('roll', play.trail.length - 1);
    const last = play.trail.at(-1)!;
    const got = hasKey(play) && !hasKey(this.play());
    if (got || play.town.shops.includes(last.to)) this.sounds.play('fill');
    this.patch({ play, said: got ? this.t('keyGot') : null });
    this.armIdle();
    if (result === 'stuck') this.sounds.play('stuck');
    if (result === 'done') this.solved(play);
  }
  protected goBack() {
    if (!this.canBack()) return;
    this.sounds.play('back');
    this.patch({ play: back(this.play()), said: null });
    this.armIdle();
  }
  protected startOver() {
    if (!this.canBack()) return;
    this.sounds.play('wash');
    this.patch({ play: again(this.play()), said: null });
    this.armIdle();
  }

  /** Every street has its colour. */
  private solved(play: PaintPlay) {
    const { late, score, early, clean } = this.round();
    const right = isClean(play);
    const inTime = this.timed() && this.clock.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    this.rest();
    this.sounds.play('right', clean.length);
    // The truck still has to get there.
    this.later(1 / SPEED + 0.15, () => {
      this.solvedAt = performance.now();
      this.patch({
        phase: 'glad',
        said: null,
        clean: [...clean, right],
        early: early + (inTime ? 1 : 0),
        score: score + TOWN_POINTS + (right ? CLEAN_POINTS : 0) + (inTime ? SUN_POINTS : 0) + extra, // prettier-ignore
      });
      if (inTime) {
        this.showBanner('goodBanner');
        this.sounds.play('bright', 0, 0.7);
      }
      this.later(GLAD, () => this.next());
    });
  }
  protected skip() {
    if (this.round().phase !== 'glad' || performance.now() - this.solvedAt < SEEN) return;
    clearTimeout(this.stepTimer);
    this.next();
  }
  private next() {
    const { at, towns } = this.round();
    const town = towns[at + 1];
    if (!town) return this.party();
    this.sounds.play('next');
    this.patch({ phase: 'leaves', said: null });
    this.later(LEAVES, () => {
      this.patch({ at: at + 1, ...this.opened(town) });
      this.search();
    });
  }

  // ---- Help and the rain ------------------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    this.sounds.play('help');
    this.armIdle();
    this.patch({ play: helpFor(this.play()), said: this.t('helpCounts') });
  }
  /** The time is up: it rains, and there will be no rainbow. The town can still be painted. */
  private rain() {
    this.chain.add(false);
    this.sounds.play('rain');
    this.showBanner('lateBanner');
    this.patch({ late: true, said: this.t('rains') });
  }

  /** The end: the houses dance under the rainbow; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', said: null });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.go');
    this.later(PARTY, () => this.finish());
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'party' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.level(), round.score);
    this.newBest.set(result.best);
    this.newOne.set(result.first);
    // The winner's fanfare by stars, then the new best and the new pot.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('signs', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys ----------------------------------------------------------------------------------------

  /** Backspace drives one street back, and the arrows drive towards the corner they point at. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || !this.started() || this.coachOpen())
      return;
    const { phase, complete, play } = this.round();
    if (complete) return;
    if (event.key === 'Backspace') return this.goBack();
    const arrow = ARROWS[event.key];
    const from = play.at[play.turn];
    if (arrow && !this.locked() && from !== null && from !== undefined && !picksStreet(play)) {
      const { corners } = this.layout();
      const { town } = play;
      let best: number | null = null;
      let least = 0.75;
      for (const n of openStreets(play, play.turn)) {
        // Out of a tunnel the way begins at its other end.
        const start = entry(town, n, from)!;
        const to = corners[otherEnd(town.streets[n]!, start)]!;
        const [dx, dy] = [to.x - corners[start]!.x, to.y - corners[start]!.y];
        const plank = isPainted(play, n) ? 0.2 : 0;
        const same = (dx * arrow[0] + dy * arrow[1]) / Math.hypot(dx, dy) - plank;
        if (same > least) [best, least] = [n, same];
      }
      event.preventDefault();
      return best === null ? this.sounds.play('nothing') : this.drive(best);
    }
    const target = event.target instanceof Element ? event.target : null;
    if (event.key !== 'Enter' || event.repeat || target?.closest('button, a')) return;
    if (phase === 'party') this.finish();
    else this.skip();
  }

  /** Whoever is stuck goes back; after a while without a move there is help. */
  protected readonly calls = computed((): 'ask' | 'back' | null => {
    if (!this.started() || this.coachOpen() || this.locked()) return null;
    if (this.play().stuck) return 'back';
    return this.idle() && !this.play().helped ? 'ask' : null;
  });

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const title: PaintMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: PaintMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar'; // prettier-ignore
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The pot of every level, or its number. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return paintStages.map(({ stage }, n) => {
      const mine = found.includes(stage);
      return {
        stage,
        position: n + 1,
        mine,
        bits: potBits(stage),
        label: this.t(mine ? 'albumMine' : 'albumFree', { n: n + 1, name: this.name(stage) }),
      };
    });
  });
  protected readonly wonPot = computed(() => potBits(this.level()));
  /** The pot that has just been tapped. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  /** The truck gets the colour of this pot. */
  protected tellCard(stage: number) {
    this.sounds.play('pot', stage);
    this.scores.wear(stage);
    this.openCard.set(stage);
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  /** The child is next: the clock runs from now on. */
  private search() {
    this.clock.start(this.timed() ? townSeconds(this.pace(), this.play().town) : 0);
    this.armIdle();
    // The place that was chosen with the keys may have gone with its town.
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

  /** Opens "how to play". The clock stands still while the film is open. */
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

  private showBanner(key: PaintMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(null);
    this.bannerTimer = setTimeout(() => {
      this.banner.set(key);
      this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
    });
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

  private opened(town: Town) {
    return {
      number: ++numbers,
      play: startPlay(town),
      phase: 'play',
      said: null,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const towns = this.stage().townsOf(Math.random);
    return {
      ...this.opened(towns[0]!),
      towns,
      at: 0,
      clean: [],
      early: 0,
      score: 0,
      complete: false,
    };
  }
}
