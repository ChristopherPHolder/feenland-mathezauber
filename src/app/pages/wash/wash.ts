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
import type { DropPoint } from '../../shared/drag-to-zone';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { WashSock, WashWilma } from './wash-art';
import { demoOf, WashDemo } from './wash-demo';
import { WashBasket, WashTools } from './wash-desk';
import { DRY, type Held, PARTY, type WashFrame } from './wash-frame';
import {
  ALONE_POINTS,
  CLEAN_POINTS,
  DRY_POINTS,
  hang,
  type Hint,
  isFull,
  isFrozen,
  isHung,
  lampOn,
  lineOf,
  openRound,
  parseWashPace,
  type Play,
  RAIN_POINTS,
  rainSeconds,
  sockOf,
  starsFor,
  startOf,
  statesOf,
  takeDown,
  WASH_PACES,
  type WashPace,
} from './wash-game';
import { GUIDE_KEY, GUIDED_WASHES, IDLE_GUIDE } from './wash-guide';
import { layoutFor, lineBox, lineUnder, placeAt, sockBox, sockUnder } from './wash-layout';
import { TOTAL_STAGES } from './wash-levels';
import { type Line, type LineState, roomOn, type Sock, stepOn } from './wash-lines';
import { sockText, type WashMessageKey, washText } from './wash-messages';
import { WASH_MUSIC } from './wash-music';
import { WashScene } from './wash-scene';
import { WashScores } from './wash-scores';
import { WashSounds } from './wash-sounds';
import { placeOf, type Wash, washStage, washStages } from './wash-stages';
import type { WashState } from './wash-world';

/** How a wash was sorted: without the lamp, with a hint at most, or with a whole line shown. */
type Finish = 'Alone' | 'Clean' | 'Helped';

interface Round {
  /** A number of its own for every wash. */
  readonly number: number;
  readonly tasks: readonly Wash[];
  readonly wash: number;
  readonly play: Play;
  /** The child hangs up, the socks dance, or Wilma tries on her new ones. */
  readonly phase: 'play' | 'dry' | 'party';
  readonly finishes: readonly Finish[];
  /** What the lamp shows now: nothing, one sock, or a whole line. */
  readonly lamp: 0 | 1 | 2;
  readonly hint: Hint | null;
  /** The most the lamp has shown in this wash. */
  readonly shown: 0 | 1 | 2;
  /** It has rained: the bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly bumps: number;
  readonly bump: number | null;
  readonly complete: boolean;
}
/** A finger that came down on the lines. */
interface Grip {
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  /** The sock under it, if there is one. */
  readonly id: number | null;
  readonly pulled: boolean;
}

const PACE_KEY = 'feenland.wash-pace.v1';
/** A finger that moves less than this many pixels has only tapped. */
const STEADY = 9;
const BANNER_TIME = 1900;
/** The band speeds up for the cloud's last seconds (at most its last third). */
const HURRY_SECONDS = 6;

let washes = 0;

@Component({
  selector: 'app-wash',
  imports: [
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    WashBasket,
    WashDemo,
    WashScene,
    WashSock,
    WashTools,
    WashWilma,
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
  providers: [GameMusic, WashSounds],
  templateUrl: './wash.html',
  styleUrls: ['./wash.css', './wash-play.css', './wash-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class WashingDay {
  /** Washes hung before the rain, one after the other, make its bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly rainBase = RAIN_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(WashSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(WashScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => washStage(this.params()?.get('id')) ?? washStages[0]!);
  /** The number in its id, and its place in the game. */
  protected readonly number = computed(() => this.stage().stage);
  protected readonly position = computed(() => placeOf(this.number()));
  protected readonly levelId = computed(() => `wash-${this.number()}`);
  protected readonly levelLinks = washStages.map(({ stage }, n) => ({
    stage,
    place: n + 1,
    route: ['/adventure', `wash-${stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = washStages[this.position()];
    return next ? ['/adventure', `wash-${next.stage}`] : null;
  });

  protected readonly film = computed(() => demoOf(this.stage()));
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseWashPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly rain = countdown(() => this.rainComes());
  protected readonly secondsLeft = this.rain.secondsLeft;
  protected readonly rainShare = this.rain.share;
  /** How much of the time is gone; null without a clock and as soon as everything hangs. */
  private readonly rainNear = computed(() => {
    const { phase, late } = this.round();
    if (!this.timed() || phase !== 'play') return null;
    return late ? 1 : this.rain.total() > 0 ? 1 - this.rain.share() : 0;
  });
  protected readonly banner = signal<WashMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newSocks = signal(false);

  protected readonly coachOpen = signal(false);
  /** On the first washes of a device a sock hops and the lines wave: "take me", "here". */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_WASHES);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().wash]!);
  protected readonly lines = computed(() => this.round().play.lines);
  protected readonly basket = computed(() => this.round().play.basket);
  private readonly states = computed(() => statesOf(this.round().play));
  protected readonly canUndo = computed(() => this.round().play.before !== null);
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly stars = computed(() =>
    starsFor(this.round().finishes.map((one) => one !== 'Helped')),
  );

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { finishes } = this.round();
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(finishes.filter((one) => one !== 'Helped').length, finishes.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** The washes of the round, for the little socks in the bar on top. */
  protected readonly beads = computed(() => {
    const { tasks, wash, finishes } = this.round();
    return tasks.map((_, n) => ({
      done: n < finishes.length,
      clean: n < finishes.length && finishes[n] !== 'Helped',
      now: n === wash && n >= finishes.length,
    }));
  });

  /** The baskets of this level never need a second row, not even on a phone. */
  protected readonly fewSocks = computed(() =>
    this.stage().washes.every(({ basket }) => basket[1] <= 6),
  );

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** Where socks can be pulled to. */
  protected readonly board = viewChild<ElementRef<HTMLElement>>('board');
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });

  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  private readonly layout = computed(() => {
    const { width, height } = this.size();
    // The same place all round long: the lines must not jump when the rain has come.
    return layoutFor(width, height, this.lines().length, { timed: this.timed() });
  });
  /** The sock in the air: tapped, or under a finger. */
  protected readonly held = signal<Held | null>(null);
  /** Where a pulled sock was let go: from there it glides to its peg. */
  private readonly came = signal<WashFrame['came']>(null);
  /** The line under a sock that is being pulled. */
  private readonly over = signal<number | null>(null);
  protected readonly heldSock = computed(() => {
    const held = this.held();
    return held ? sockOf(this.round().play, held.id) : undefined;
  });
  /** It came from a line, so the basket takes it back. */
  protected readonly canDrop = computed(() => {
    const held = this.held();
    return !!held && lineOf(this.round().play, held.id) >= 0;
  });

  protected readonly frame = computed<WashFrame>(() => {
    const { number, play, phase, hint, bumps, bump, late } = this.round();
    return {
      game: number,
      lines: play.lines,
      states: this.states(),
      step: play.step,
      steps: play.steps,
      pegs: play.pegs,
      held: this.held(),
      came: this.came(),
      over: this.over(),
      lit: hint?.socks ?? [],
      calls: this.calls(),
      bumps,
      bump,
      cloud: this.rainNear(),
      wet: late && phase === 'play' && this.timed(),
      pattern: this.number(),
      mood: phase,
    };
  });
  /** While a child learns the game: the lines that would take the sock in the air. */
  private readonly calls = computed(() => {
    const { phase, play } = this.round();
    const sock = this.heldSock();
    if (phase !== 'play' || !this.learning() || !sock || this.held()?.at) return [];
    const from = lineOf(play, sock.id);
    return play.lines.flatMap((_, n) => (n === from || isFull(play, n) ? [] : [n]));
  });
  protected readonly basketCalls = computed(
    () => this.learning() && !this.held() && this.round().phase === 'play' && !this.canUndo(),
  );
  protected readonly view = computed<WashState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
  }));
  protected readonly loadWorld = earlyWorld<WashState>(() =>
    import('./wash-world').then((m) => m.WashWorld),
  );

  /** A button on every line and on every sock that hangs, for the keyboard and screen readers. */
  protected readonly buttons = computed(() => {
    const at = this.layout();
    const from = this.held() ? lineOf(this.round().play, this.held()!.id) : -1;
    return this.lines().map((line, n) => {
      const label = this.lineText(line, this.states()[n]!, n);
      const room = this.pegsOn(n, line);
      return {
        n,
        box: lineBox(at, n),
        label: this.held() ? this.t('hangHere', { n: n + 1, line: label }) : label,
        free: !!this.held() && n !== from,
        socks: line.map((sock, place) => ({
          id: sock.id,
          box: sockBox(at, n, place, room),
          label: this.t('sockOnLine', { sock: this.sockText(sock), n: n + 1 }),
        })),
      };
    });
  });
  /** The places its socks are spread over. */
  private readonly pegsOn = (line: number, { length }: Line) =>
    this.round().play.pegs ? roomOn(this.round().play, line) : length;
  private sockText(sock: Sock) {
    return sockText(this.i.locale(), sock);
  }
  private lineText(line: Line, state: LineState, n: number) {
    const { play } = this.round();
    const text =
      state === 'empty'
        ? this.t('lineEmpty', { n: n + 1 })
        : this.t('lineHas', {
            n: n + 1,
            state: this.t(
              state === 'good' ? 'stateGood' : state === 'clash' ? 'stateClash' : 'stateOpen',
            ),
            socks: line.map((sock) => this.sockText(sock)).join('; '),
          });
    if (play.steps) return `${text}. ${this.t('askStep', { step: stepOn(play, n) })}`;
    return play.pegs ? `${text}. ${this.t('linePegs', { n: roomOn(play, n) })}` : text;
  }

  protected readonly reward = computed(() => {
    const { phase, complete, tasks } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as WashMessageKey),
      points: this.t('rewardWashes', { n: tasks.length }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once the
   * new socks are on. Null once the round is done: the fanfare's turn.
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
    this.music.follow(this.rain, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('numbers');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(WASH_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the lines follow the scene's size, like the camera does.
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

  protected t(key: WashMessageKey, values: Record<string, string | number> = {}) {
    return washText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `wash${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as WashMessageKey;
  }
  protected socksName(stage: number) {
    return this.t(`socks${stage}` as WashMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const usual = this.stage().washes.map(
      ({ basket, lift }) => [(basket[0] + basket[1]) / 2, (lift[0] + lift[1]) / 2] as const,
    );
    const seconds = (id: WashPace) =>
      usual.reduce((sum, [socks, lifts]) => sum + rainSeconds(id, socks, lifts), 0) / usual.length;
    return WASH_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: Math.round(seconds(id) / 5) * 5 }),
    }));
  });

  protected selectPace(pace: WashPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.rain.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.endAfterCoach = false;
    this.rain.stop();
    this.round.set(this.fresh());
    this.letGo();
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newSocks.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(WASH_MUSIC, 1);
    this.sounds.play('start');
    this.beginWash();
  }

  // ---- Fingers ----------------------------------------------------------------------------------------

  private grip: Grip | null = null;
  /** What is under a finger: a line, a sock on it, and the place in units of the layout. */
  private under({ x, y }: { readonly x: number; readonly y: number }) {
    const box = this.sceneBox()?.nativeElement.getBoundingClientRect();
    const at = this.layout();
    const place = placeAt(at, x - (box?.left ?? 0), y - (box?.top ?? 0));
    const line = lineUnder(at, place);
    const socks = line === null ? [] : this.lines()[line]!;
    const n = line === null ? null : sockUnder(at, line, this.pegsOn(line, socks), place);
    return { place, line, id: n === null ? null : (socks[n]?.id ?? null) };
  }

  protected touch(event: PointerEvent) {
    if (this.locked() || this.grip || event.button > 0) return;
    const { clientX: x, clientY: y } = event;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.grip = { pointer: event.pointerId, x, y, id: this.under({ x, y }).id, pulled: false };
  }
  protected slide(event: PointerEvent) {
    const grip = this.grip;
    if (!grip || event.pointerId !== grip.pointer || grip.id === null) return;
    const { clientX: x, clientY: y } = event;
    if (!grip.pulled) {
      if (Math.hypot(x - grip.x, y - grip.y) < STEADY) return;
      if (this.refuse(grip.id)) {
        this.grip = null;
        return;
      }
      this.grip = { ...grip, pulled: true };
      this.sounds.play('take');
    }
    const { place, line } = this.under({ x, y });
    // The finger holds it a little under the peg.
    this.held.set({ id: grip.id, at: { x: place.x, y: place.y + 0.45 } });
    this.over.set(line);
  }
  protected lift(event: PointerEvent) {
    const grip = this.grip;
    if (!grip || event.pointerId !== grip.pointer) return;
    this.grip = null;
    const at = { x: event.clientX, y: event.clientY };
    const { line, id } = this.under(at);
    if (grip.pulled) {
      const board = this.sceneBox()?.nativeElement.getBoundingClientRect();
      const below = !!board && (at.y > board.bottom || at.x > board.right);
      const sock = grip.id!;
      this.letGo();
      if (line !== null) this.hangOn(sock, line, true);
      else if (below) this.down(sock);
      return;
    }
    const held = this.held();
    // With a sock in the hand a tap says where it goes; without one, which to take.
    if (held && line !== null) {
      if (lineOf(this.round().play, held.id) === line) this.letGo();
      else this.hangOn(held.id, line);
    } else if (held) this.letGo();
    else if (id !== null) this.pickUp(id);
  }
  protected release() {
    if (this.grip?.pulled) this.letGo();
    this.grip = null;
  }
  protected letGo() {
    this.held.set(null);
    this.over.set(null);
  }

  /** A tap on a sock in the basket. */
  protected choose(id: number) {
    if (this.locked()) return;
    if (this.held()?.id === id) return this.letGo();
    this.pickUp(id);
  }
  /** A frozen sock does not come down: its line shakes. */
  private refuse(id: number): boolean {
    const { play, bumps } = this.round();
    if (!isFrozen(play, id)) return false;
    this.sounds.play('bump');
    this.showBanner('iceBanner');
    this.patch({ bumps: bumps + 1, bump: lineOf(play, id) });
    return true;
  }
  private pickUp(id: number) {
    if (this.refuse(id)) return;
    this.came.set(null);
    this.sounds.play('take');
    this.held.set({ id, at: null });
    this.armIdle();
  }
  /** A sock from the basket is being pulled over the lines. */
  protected dragging({ id, at }: { id: number; at: DropPoint | null }) {
    if (!at) return this.over.set(null);
    if (this.held()?.id !== id) this.pickUp(id);
    this.over.set(at.inside ? this.under(at).line : null);
  }
  protected drop({ id, at }: { id: number; at: DropPoint }) {
    const { line, place } = this.under(at);
    this.letGo();
    this.came.set({ id, x: place.x, y: place.y + 0.45 });
    if (line !== null) this.hangOn(id, line, true);
  }
  /** A line was pressed with a key or by a screen reader; fingers are followed above. */
  protected pressLine(event: MouseEvent, line: number) {
    const held = this.held();
    if (event.detail > 0 || !held || this.locked()) return;
    this.hangOn(held.id, line);
    this.focus('app-wash-basket .sock, .on-line');
  }
  protected pressSock(event: MouseEvent, id: number) {
    if (event.detail > 0) return;
    this.choose(id);
  }

  // ---- Moves ----------------------------------------------------------------------------------------------

  private hangOn(id: number, line: number, pulled = false) {
    const { play } = this.round();
    if (this.locked() || lineOf(play, id) === line) return;
    const next = hang(play, id, line);
    if (!next) {
      this.sounds.play('bump');
      if (isFull(play, line)) this.showBanner('fullBanner');
      if (pulled) this.letGo();
      this.patch({ bumps: this.round().bumps + 1, bump: line });
      return;
    }
    const good = statesOf(next)[line] === 'good' && this.states()[line] !== 'good';
    this.sounds.play('hang', sockOf(play, id)!.n);
    if (good) this.sounds.play('line', next.lines[line]!.length, 0.12);
    this.moved(next);
  }
  private down(id: number) {
    const next = takeDown(this.round().play, id);
    if (!next || this.locked()) return;
    this.sounds.play('down');
    this.moved(next);
  }
  /** The sock in the hand goes back into the basket. */
  protected dropHeld() {
    const held = this.held();
    if (held) this.down(held.id);
  }
  private moved(play: Play) {
    this.letGo();
    this.patch({ play, hint: null, lamp: 0 });
    this.armIdle();
    if (isHung(play)) this.hung();
  }
  protected undo() {
    const { before } = this.round().play;
    if (this.locked() || !before) return;
    this.sounds.play('undo');
    this.letGo();
    this.patch({ play: before, hint: null, lamp: 0 });
    this.armIdle();
  }
  /** The wash as it was. Whoever starts again may forget the lamp, too. */
  protected restart() {
    if (this.locked() || (!this.canUndo() && this.round().shown < 2)) return;
    this.sounds.play('undo');
    this.letGo();
    this.patch({ play: startOf(this.task()), hint: null, lamp: 0, shown: 0 });
    this.armIdle();
  }
  /** First one sock to think about; asked again before the next move, a whole line. */
  protected shine() {
    const { lamp, play, shown } = this.round();
    if (this.locked() || lamp > 1) return;
    const now = lamp ? 2 : 1;
    this.sounds.play('lamp');
    this.letGo();
    this.patch({ lamp: now, shown: now > shown ? now : shown, hint: lampOn(play, now > 1) });
    this.armIdle();
  }

  /** The basket is empty and every line is right. */
  private hung() {
    const round = this.round();
    const finish: Finish = (['Alone', 'Clean', 'Helped'] as const)[round.shown];
    const inTime = this.timed() && this.rain.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.rain.stop();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.showBanner('dryBanner');
    this.sounds.play('dry', round.wash, 0.3);
    this.patch({
      phase: 'dry',
      finishes: [...round.finishes, finish],
      quick: round.quick + (inTime ? 1 : 0),
      score:
        round.score +
        DRY_POINTS +
        (finish === 'Helped' ? 0 : CLEAN_POINTS) +
        (finish === 'Alone' ? ALONE_POINTS : 0) +
        (inTime ? RAIN_POINTS : 0) +
        extra,
    });
    if (this.guide.add() >= GUIDED_WASHES) this.learning.set(false);
    this.later(DRY, () => this.nextWash());
  }
  private nextWash() {
    const { wash, tasks } = this.round();
    if (wash + 1 >= tasks.length) return this.party();
    this.patch({
      number: ++washes,
      wash: wash + 1,
      play: startOf(tasks[wash + 1]!),
      phase: 'play',
      lamp: 0,
      shown: 0,
      hint: null,
      late: false,
      bump: null,
    });
    this.beginWash();
  }

  private rainComes() {
    this.sounds.play('rain');
    this.chain.add(false);
    this.showBanner('rainBanner');
    this.patch({ late: true });
  }

  /** Wilma puts on her eight new socks; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party' });
    this.rain.clear();
    this.sounds.play('party', 0, 0.3);
    this.focus('.after .primary');
    this.later(PARTY, () => {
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
    this.newSocks.set(result.first);
    // The winner's fanfare by stars, then the new best and the new socks.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Keys: Escape puts the sock in the hand back, Backspace takes a move back. */
  protected onKey(event: KeyboardEvent) {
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
    if (target?.closest('input, textarea, select')) return;
    const { key } = event;
    if (key === 'Escape') this.letGo();
    else if (key === 'Backspace') {
      event.preventDefault();
      this.undo();
    } else if (key === 'Enter' && this.round().phase === 'party' && !target?.closest('button, a'))
      this.finish();
  }

  // ---- Status and help text ---------------------------------------------------------------------

  /** What is new in this wash, before the first move. */
  private readonly news = computed<WashMessageKey | null>(() => {
    const { faces, wild, ice, steps, pegs } = this.stage().washes[this.round().wash]!;
    if (faces) return faces === 'dots' ? 'askDots' : 'askSums';
    if (wild) return 'askWild';
    if (ice) return 'askIce';
    if (steps) return 'askBoards';
    return pegs ? 'askPegs' : null;
  });
  /** Rows, sets or both: what this wash is about. */
  private readonly ask = computed<WashMessageKey>(() => {
    const { kinds } = this.stage().washes[this.round().wash]!;
    return kinds === 'rows' ? 'askRows' : kinds === 'sets' ? 'askSets' : 'askBoth';
  });
  protected readonly statusText = computed(() => {
    const { phase, play, finishes } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'dry') return this.t(`status${finishes.at(-1)!}`);
    if (this.held()) return this.t(this.canDrop() ? 'askOther' : 'askWhere');
    if (this.states().includes('clash')) return this.t('askClash');
    if (!play.basket.length) return this.t('askMore');
    if (play.step > 1 && !play.before) return this.t('askStep', { step: play.step });
    const news = this.news();
    return this.t(news && !play.before ? news : this.ask());
  });
  protected readonly lampText = computed(() => {
    const { hint, lamp, phase } = this.round();
    if (phase !== 'play' || !hint) return '';
    return this.t(lamp > 1 ? 'lampLine' : hint.kind === 'down' ? 'lampDown' : 'lampUp');
  });
  protected readonly nextTap = computed(() =>
    this.started() && !this.coachOpen() && !this.locked() && this.idle() ? 'lamp' : null,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { finishes, tasks } = this.round();
    const stars = this.stars();
    return {
      clean: `${finishes.filter((one) => one !== 'Helped').length}/${tasks.length}`,
      alone: finishes.filter((one) => one === 'Alone').length,
      title: (stars < 3 ? 'done' : 'perfectRound') as WashMessageKey,
      help: (['oneStar', 'twoStars', 'threeStars'] as const)[stars - 1]!,
    };
  });
  /** The socks of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return washStages.map(({ stage }, n) => {
      const mine = found.includes(stage);
      const values = { n: n + 1, name: this.socksName(stage) };
      return { stage, place: n + 1, mine, label: this.t(mine ? 'albumMine' : 'albumFree', values) };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginWash() {
    const { basket, lift } = this.task();
    this.rain.start(this.timed() ? rainSeconds(this.pace(), basket.length, lift) : 0);
    this.armIdle();
    this.focus('app-wash-basket .sock');
  }

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }

  /** After a quiet spell without a move, the lamp hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The cloud waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.rain.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.rain.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.finish();
  }

  private showBanner(key: WashMessageKey) {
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

  private fresh(): Round {
    const tasks = openRound(this.stage());
    return {
      number: ++washes,
      tasks,
      wash: 0,
      play: startOf(tasks[0]!),
      phase: 'play',
      finishes: [],
      lamp: 0,
      hint: null,
      shown: 0,
      late: false,
      quick: 0,
      score: 0,
      bumps: 0,
      bump: null,
      complete: false,
    };
  }
}
