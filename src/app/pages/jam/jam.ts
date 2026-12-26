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
import { JamButterfly } from './jam-art';
import { demoOf, JamDemo } from './jam-demo';
import { JamDesk } from './jam-desk';
import { HATCH, type JamFrame, LEAVE, NEXT_LEAF } from './jam-frame';
import {
  BEST_POINTS,
  birdAfter,
  birdStep,
  CLEAN_POINTS,
  crawl,
  FREE_POINTS,
  isFree,
  JAM_PACES,
  type JamPace,
  lampOn,
  movesOf,
  nudge,
  openRound,
  parseJamPace,
  type Play,
  SNAIL_POINTS,
  snailSeconds,
  starsFor,
  startOf,
  type Task,
  undone,
  WAYS,
} from './jam-game';
import { TOTAL_STAGES } from './jam-cards';
import { GUIDE_KEY, GUIDED_LEAVES, IDLE_GUIDE } from './jam-guide';
import { crawlerBox, crawlerUnder, groundAt, layoutFor } from './jam-layout';
import {
  birdCells,
  blockersOf,
  type Crawler,
  crawlerOf,
  friendOf,
  isBird,
  LADYBIRD,
  placesOf,
  roomOf,
  wantsOut,
} from './jam-leaf';
import { jamText, type JamMessageKey } from './jam-messages';
import { JAM_MUSIC } from './jam-music';
import { JamScene } from './jam-scene';
import { JamScores } from './jam-scores';
import { JamSounds } from './jam-sounds';
import { jamStage, jamStages } from './jam-stages';
import type { JamState } from './jam-world';

/** How well a leaf was done. */
type Finish = 'Best' | 'Clean' | 'Free';

interface Round {
  /** A number of its own for every leaf. */
  readonly number: number;
  readonly tasks: readonly Task[];
  readonly leaf: number;
  readonly play: Play;
  /** The child slides, the way is free, or all the cocoons open. */
  readonly phase: 'play' | 'free' | 'hatch';
  /** Who hangs on the branch from the leaves before. */
  readonly cocoons: readonly string[];
  readonly finishes: readonly Finish[];
  /** How often the lamp was asked on this leaf, and whom it shines on. */
  readonly lamp: number;
  readonly lit: readonly string[];
  /** The snail has been here: its bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly bumps: number;
  readonly bump: JamFrame['bump'];
  readonly complete: boolean;
}
/** A finger that has taken hold of a caterpillar. */
interface Grip {
  readonly pointer: number;
  readonly one: Crawler;
  readonly room: readonly [number, number];
  /** Where in the lane the finger came down, in cells. */
  readonly from: number;
  /** The cells the ladybird can get to, when it is her. */
  readonly cells: readonly number[];
  readonly pulled: boolean;
  readonly pushed: boolean;
}

const PACE_KEY = 'feenland.jam-pace.v1';
/** A finger that moves less than this part of a cell has only tapped. */
const STEADY = 0.16;
/** It gives a little when it is pulled against somebody. */
const GIVE = 0.1;
const BANNER_TIME = 1900;
/** The band speeds up for the snail's last seconds (at most its last third). */
const HURRY_SECONDS = 6;

let leaves = 0;

@Component({
  selector: 'app-jam',
  imports: [
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    JamButterfly,
    JamDemo,
    JamDesk,
    JamScene,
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
  providers: [GameMusic, JamSounds],
  templateUrl: './jam.html',
  styleUrls: ['./jam.css', './jam-play.css', './jam-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class CaterpillarJam {
  /** Leaves cleared before the snail, one after the other, make its bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly snailBase = SNAIL_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(JamSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(JamScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => jamStage(this.params()?.get('id')) ?? jamStages[0]!);
  /** The number in the level's id, and where it stands in the row of levels. */
  protected readonly number = computed(() => this.stage().stage);
  protected readonly position = computed(() => jamStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `jam-${this.number()}`);
  protected readonly levelLinks = jamStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `jam-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => demoOf(this.stage()));
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseJamPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly snail = countdown(() => this.snailComes());
  protected readonly secondsLeft = this.snail.secondsLeft;
  protected readonly snailShare = this.snail.share;
  protected readonly banner = signal<JamMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newFly = signal(false);

  protected readonly coachOpen = signal(false);
  /** On the first leaves of a device the caterpillars in the way wiggle: "pull me". */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_LEAVES);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().tasks[this.round().leaf]!);
  protected readonly leaf = computed(() => this.round().play.leaf);
  protected readonly moves = computed(() => movesOf(this.round().play));
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly stars = computed(() =>
    starsFor(this.round().finishes.map((one) => one !== 'Free')),
  );

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { finishes } = this.round();
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(finishes.filter((one) => one !== 'Free').length, finishes.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** The leaves of the round, for the little cocoons in the bar on top. */
  protected readonly beads = computed(() => {
    const { tasks, leaf, finishes } = this.round();
    return tasks.map((_, n) => ({
      done: n < finishes.length,
      clean: n < finishes.length && finishes[n] !== 'Free',
      now: n === leaf && n >= finishes.length,
    }));
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });

  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'hatch');
  private readonly layout = computed(() => {
    const { width, height } = this.size();
    // The same place all round long: the leaf must not jump when the snail has left.
    return layoutFor(width, height, this.task().leaf, {
      timed: this.timed(),
      duo: this.stage().duo,
      berry: this.stage().berry,
    });
  });
  protected readonly held = signal<JamFrame['held']>(null);

  protected readonly frame = computed<JamFrame>(() => {
    const { number, play, phase, cocoons, lit, bumps, bump, late, tasks } = this.round();
    return {
      game: number,
      start: this.task().leaf,
      leaf: play.leaf,
      held: this.held(),
      out: play.out,
      cocoons,
      total: tasks.length * (this.stage().duo ? 2 : 1),
      lit,
      calls: this.calls(),
      bumps,
      bump,
      // Sent away, it takes its bites with it.
      bitten: late && this.timed(),
      fly: this.number(),
      mood: phase,
    };
  });
  private readonly calls = computed(() => {
    const { phase, play, lit } = this.round();
    if (phase !== 'play' || !this.learning() || lit.length) return [];
    const free = blockersOf(play.leaf).filter(
      (id) => placesOf(play.leaf, crawlerOf(play.leaf, id)!).length > 1,
    );
    return free.length ? free : lampOn(play.leaf, true);
  });
  protected readonly view = computed<JamState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
    snail: this.snailGone(),
  }));
  /** How far the snail is; null when it has been here, or while no clock runs. */
  private readonly snailGone = computed(() => {
    const { phase, late } = this.round();
    const crawls = this.timed() && phase === 'play' && !late && this.snail.total() > 0;
    return crawls ? 1 - this.snailShare() : null;
  });
  protected readonly loadWorld = earlyWorld<JamState>(() =>
    import('./jam-world').then((m) => m.JamWorld),
  );

  /** A button on every caterpillar, for the keyboard and for screen readers. */
  protected readonly buttons = computed(() => {
    const leaf = this.leaf();
    const at = this.layout();
    let n = 0;
    return leaf.crawlers.map((one) => {
      if (isBird(one)) {
        const label = this.t('bird', {
          row: one.lane + 1,
          col: one.at + 1,
          n: birdCells(leaf, one).length - 1,
        });
        return { id: one.id, who: this.t('ladybird'), box: crawlerBox(at, one), label };
      }
      if (!wantsOut(one)) n++;
      const [from, to] = roomOf(leaf, one);
      const who =
        one.id === 'A'
          ? this.t('rosa')
          : one.id === 'B'
            ? this.t('benno')
            : this.t(friendOf(leaf, one) ? 'tied' : 'other', { n });
      return {
        id: one.id,
        who,
        box: crawlerBox(at, one),
        label: this.t(one.lie, {
          who,
          lane: one.lane + 1,
          a: one.at + 1,
          b: one.at + one.length,
          left: one.at - from,
          right: to - one.at,
        }),
      };
    });
  });

  /** What can be seen on the leaf, for a screen reader; every caterpillar has its own button. */
  protected readonly sceneText = computed(() => {
    const { cols, drops } = this.task().leaf;
    const inWay = blockersOf(this.leaf());
    const names = this.buttons()
      .filter(({ id }) => inWay.includes(id))
      .map(({ who }) => who);
    const cells = drops.map((cell) =>
      this.t('srCell', { row: Math.floor(cell / cols) + 1, col: (cell % cols) + 1 }),
    );
    return [
      this.leaf().berry ? this.t('srBerry') : '',
      names.length ? this.t('srWay', { names: names.join(', ') }) : '',
      cells.length ? this.t('srDew', { cells: cells.join('; ') }) : '',
    ].join(' ');
  });

  protected readonly reward = computed(() => {
    const { phase, complete, tasks } = this.round();
    if (phase !== 'hatch' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as JamMessageKey),
      points: this.t('rewardLeaves', { n: tasks.length }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once the
   * cocoons open. Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    const { complete, phase } = this.round();
    return complete ? null : phase === 'hatch' ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** The end came while the film was open: it waits until that is closed. */
  private endAfterCoach = false;

  constructor() {
    this.music.follow(this.snail, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('shapes');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(JAM_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the leaf follow the scene's size, like the camera does.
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

  protected t(key: JamMessageKey, values: Record<string, string | number> = {}) {
    return jamText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `jam${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as JamMessageKey;
  }
  protected flyName(stage: number) {
    return this.t(`fly${stage}` as JamMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const { moves } = this.stage();
    const usual = moves.reduce((sum, one) => sum + one, 0) / moves.length;
    return JAM_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: Math.round(snailSeconds(id, usual) / 5) * 5 }),
    }));
  });

  protected selectPace(pace: JamPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.snail.clear();
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.endAfterCoach = false;
    this.snail.stop();
    this.round.set(this.fresh());
    this.held.set(null);
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newFly.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(JAM_MUSIC, 1);
    this.sounds.play('start');
    this.beginLeaf();
  }

  // ---- Fingers ----------------------------------------------------------------------------------------

  private grip: Grip | null = null;
  /** The column and the row a finger is over, in parts of a cell. */
  private cellUnder(event: PointerEvent): readonly [col: number, row: number] {
    const { x, z } = this.ground(event);
    const { cols, rows } = this.task().leaf;
    return [x + (cols - 1) / 2, z + (rows - 1) / 2];
  }
  private along(event: PointerEvent, one: Crawler): number {
    return this.cellUnder(event)[one.lie === 'across' ? 0 : 1];
  }
  private ground({ clientX, clientY }: PointerEvent) {
    const box = this.sceneBox()?.nativeElement.getBoundingClientRect();
    return groundAt(this.layout(), clientX - (box?.left ?? 0), clientY - (box?.top ?? 0));
  }

  protected touch(event: PointerEvent) {
    if (this.locked() || this.grip || event.button > 0) return;
    const leaf = this.leaf();
    const one = crawlerUnder(this.layout(), leaf.crawlers, this.ground(event));
    if (!one) return;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    const room = roomOf(leaf, one);
    const from = this.along(event, one);
    const cells = isBird(one) ? birdCells(leaf, one) : [];
    this.grip = { pointer: event.pointerId, one, room, from, cells, pulled: false, pushed: false };
    this.held.set({ id: one.id, at: one.at, lane: one.lane });
    this.sounds.play('grab');
    this.armIdle();
  }
  protected slide(event: PointerEvent) {
    const grip = this.grip;
    if (!grip || event.pointerId !== grip.pointer) return;
    const { one, room, from } = grip;
    if (isBird(one)) return this.leadBird(grip, this.cellUnder(event));
    const want = one.at + this.along(event, one) - from;
    if (!grip.pulled && Math.abs(want - one.at) < STEADY) return;
    const at = Math.min(room[1] + GIVE, Math.max(room[0] - GIVE, want));
    const before = this.held()?.at ?? one.at;
    if (Math.round(at) !== Math.round(before)) this.sounds.play('crawl', Math.round(at));
    // Somebody is in the way, and the finger wants on.
    const pushed = want > room[1] + 0.45 || want < room[0] - 0.45;
    if (pushed && !grip.pushed) this.sounds.play('bump');
    this.grip = { ...grip, pulled: true, pushed };
    this.held.set({ id: one.id, at });
    if (one.id === 'A' && this.leaf().berry && at < 0.12) this.eat(grip);
  }
  /** The ladybird follows the finger from one free cell to the next. */
  private leadBird(grip: Grip, finger: readonly [number, number]) {
    const { cols } = this.leaf();
    const held = this.held()!;
    const here = held.lane! * cols + held.at;
    const to = birdAfter(this.leaf(), grip.cells, here, finger);
    if (to === here) return;
    this.sounds.play('crawl', to % cols);
    this.grip = { ...grip, pulled: true };
    this.held.set({ id: grip.one.id, at: to % cols, lane: Math.floor(to / cols) });
  }
  /** Rosa has reached her strawberry: she eats it, and the finger can pull her on at once. */
  private eat(grip: Grip) {
    this.crawlTo('A', 0);
    const one = crawlerOf(this.leaf(), 'A');
    if (!one || this.locked()) return this.release();
    this.grip = {
      ...grip,
      one,
      from: grip.from - grip.one.at,
      room: roomOf(this.leaf(), one),
      pulled: true,
    };
  }
  protected lift(event: PointerEvent) {
    const grip = this.grip;
    if (!grip || event.pointerId !== grip.pointer) return;
    const { at, lane } = this.held() ?? grip.one;
    this.release();
    const { one, room, pulled, from } = grip;
    if (isBird(one)) {
      if (pulled) this.crawlTo(one.id, lane! * this.leaf().cols + at);
      else this.tapBird();
      return;
    }
    if (!pulled) {
      // A tap: it crawls towards the end that was tapped.
      this.nudge(one.id, from >= one.at + (one.length - 1) / 2 ? 1 : -1);
      return;
    }
    const to = Math.min(room[1], Math.max(room[0], Math.round(at)));
    if (to !== one.at) this.crawlTo(one.id, to);
  }
  protected release() {
    this.grip = null;
    this.held.set(null);
  }

  /** Pressed with a key or by a screen reader; fingers are followed above. */
  protected press(event: MouseEvent, id: string) {
    if (event.detail > 0) return;
    // On and on the same way, and back from the end of its lane.
    this.nudge(id, this.headed.get(id) ?? 1);
  }
  /** Which way every caterpillar crawled last; its place alone cannot tell. */
  private readonly headed = new Map<string, 1 | -1>();

  /** One cell further, or the other way where that is blocked. */
  private nudge(id: string, way: 1 | -1) {
    if (this.locked()) return;
    const to = nudge(this.round().play, id, way);
    if (to === null) return this.bumpInto(id, way);
    const one = crawlerOf(this.leaf(), id)!;
    if (!isBird(one)) this.headed.set(id, to > one.at ? 1 : -1);
    this.sounds.play('crawl', to);
    this.crawlTo(id, to);
  }
  /** Tapped she crawls on the same way, or turns to the next free cell. */
  private tapBird() {
    if (this.locked()) return;
    for (let turn = 0; turn < WAYS.length; turn++) {
      const way = (this.birdWay + turn) % WAYS.length;
      const to = birdStep(this.round().play, WAYS[way]!);
      if (to === null) continue;
      this.birdWay = way;
      this.sounds.play('crawl', to % this.leaf().cols);
      return this.crawlTo(LADYBIRD, to);
    }
    this.bumpInto(LADYBIRD, 1);
  }
  private birdWay = 0;
  private bumpInto(id: string, way: 1 | -1) {
    this.sounds.play('bump');
    this.patch({ bumps: this.round().bumps + 1, bump: { id, way } });
  }

  // ---- Moves ----------------------------------------------------------------------------------------------

  private crawlTo(id: string, to: number) {
    const { play } = this.round();
    const next = crawl(play, id, to);
    if (!next || this.locked()) return;
    this.patch({ play: next, lit: [] });
    this.armIdle();
    if (play.leaf.berry && !next.leaf.berry) {
      this.sounds.play('eat', 0, 0.12);
      if (next.out.length <= play.out.length) this.showBanner('eatBanner');
    }
    if (next.out.length <= play.out.length) return;
    this.sounds.play('free', 0, 0.15);
    this.sounds.play('cocoon', this.round().cocoons.length + next.out.length, LEAVE);
    if (isFree(next)) this.cleared(next.out.length - play.out.length);
    else this.focus('.crawler');
  }
  protected undo() {
    if (this.locked() || !this.moves()) return;
    this.sounds.play('undo');
    this.patch({ play: undone(this.round().play), lit: [] });
    this.armIdle();
  }
  /** The leaf as it was. Whoever starts again may forget the lamp, too. */
  protected restart() {
    if (this.locked() || (!this.moves() && this.round().lamp < 2)) return;
    this.sounds.play('undo');
    this.patch({ play: startOf(this.task().leaf), lit: [], lamp: 0 });
    this.armIdle();
  }
  protected shine() {
    const { lamp, play } = this.round();
    if (this.locked() || lamp > 1) return;
    this.sounds.play('lamp');
    this.patch({ lamp: lamp + 1, lit: lampOn(play.leaf, lamp > 0) });
    this.armIdle();
  }

  /** Everybody who wanted to leave this leaf has a free way. */
  private cleared(leaving: number) {
    const round = this.round();
    const { best, goal } = this.task();
    const moves = this.moves();
    const helped = round.lamp > 1;
    const finish: Finish = helped || moves > goal ? 'Free' : moves <= best ? 'Best' : 'Clean';
    const inTime = this.timed() && this.snail.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.snail.stop();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.showBanner('freeBanner');
    if (finish !== 'Free') this.sounds.play('clean', 0, 0.6);
    this.patch({
      phase: 'free',
      finishes: [...round.finishes, finish],
      quick: round.quick + (inTime ? 1 : 0),
      score:
        round.score +
        FREE_POINTS +
        (finish === 'Free' ? 0 : CLEAN_POINTS) +
        (finish === 'Best' ? BEST_POINTS : 0) +
        (inTime ? SNAIL_POINTS : 0) +
        extra,
    });
    if (this.guide.add() >= GUIDED_LEAVES) this.learning.set(false);
    this.later(NEXT_LEAF + (leaving - 1) * 0.7, () => this.nextLeaf());
  }
  private nextLeaf() {
    const { leaf, tasks, cocoons, play } = this.round();
    if (leaf + 1 >= tasks.length) return this.hatch();
    this.patch({
      number: ++leaves,
      leaf: leaf + 1,
      play: startOf(tasks[leaf + 1]!.leaf),
      phase: 'play',
      cocoons: [...cocoons, ...play.out],
      lamp: 0,
      late: false,
      bump: null,
    });
    this.beginLeaf();
  }

  private snailComes() {
    this.sounds.play('snail');
    this.chain.add(false);
    this.showBanner('snailBanner');
    this.patch({ late: true });
  }

  /** The cocoons open and butterflies fly out; then the finish card comes. */
  private hatch() {
    this.patch({ phase: 'hatch' });
    this.snail.clear();
    this.sounds.play('hatch', 0, 0.5);
    this.focus('.after .primary');
    this.later(HATCH, () => {
      if (this.coachOpen()) this.endAfterCoach = true;
      else this.finish();
    });
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'hatch' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.number(), round.score);
    this.newBest.set(result.best);
    this.newFly.set(result.first);
    // The winner's fanfare by stars, then the new best and the new butterfly.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Keys: the arrows move the caterpillar that has the focus, Backspace takes a move back. */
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
    const id = target?.closest('.crawler')?.getAttribute('data-id');
    const one = id ? crawlerOf(this.leaf(), id) : undefined;
    if (one && isBird(one) && key.startsWith('Arrow')) {
      event.preventDefault();
      if (this.locked()) return;
      const way = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(key);
      const to = birdStep(this.round().play, WAYS[way]!);
      if (to === null) return this.bumpInto(one.id, way === 0 ? 1 : -1);
      this.birdWay = way;
      this.sounds.play('crawl', to % this.leaf().cols);
      return this.crawlTo(one.id, to);
    }
    const ways: Readonly<Record<string, 1 | -1>> =
      one?.lie === 'upright' ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 };
    if (one && key.startsWith('Arrow')) {
      event.preventDefault();
      const way = ways[key];
      if (!way || this.locked()) return;
      const [from, to] = roomOf(this.leaf(), one);
      const at = one.at + way;
      if (at < from || at > to) return this.bumpInto(one.id, way);
      this.sounds.play('crawl', at);
      this.crawlTo(one.id, at);
      return;
    }
    if (event.repeat) return;
    if (key === 'Backspace') {
      event.preventDefault();
      this.undo();
    } else if (key === 'Enter' && this.round().phase === 'hatch' && !target?.closest('button, a'))
      this.finish();
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, play, finishes } = this.round();
    if (phase === 'hatch') return this.t('statusHatch');
    if (phase === 'free') return this.t(`status${finishes.at(-1)!}`);
    if (this.moves() > this.task().goal) return this.t('movesOver', { goal: this.task().goal });
    if (play.leaf.berry) return this.t('askBerry');
    if (!this.stage().duo) return this.t('askOne');
    return this.t(!play.out.length ? 'askTwo' : play.out.includes('B') ? 'askRosa' : 'askBenno');
  });
  protected readonly lampText = computed(() => {
    const { lamp, lit, phase } = this.round();
    if (phase !== 'play' || !lit.length) return '';
    return this.t(lamp > 1 ? 'lampMove' : lit.length > 1 ? 'lampWay' : 'lampWayOne');
  });
  protected readonly nextTap = computed(() =>
    this.started() && !this.coachOpen() && !this.locked() && this.idle() ? 'lamp' : null,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { finishes, tasks } = this.round();
    const stars = this.stars();
    return {
      clean: `${finishes.filter((one) => one !== 'Free').length}/${tasks.length}`,
      best: finishes.filter((one) => one === 'Best').length,
      title: (stars < 3 ? 'done' : 'perfectRound') as JamMessageKey,
      help: (['oneStar', 'twoStars', 'threeStars'] as const)[stars - 1]!,
    };
  });
  /** The butterfly of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return jamStages.map(({ stage }, n) => {
      const mine = found.includes(stage);
      const values = { n: n + 1, name: this.flyName(stage) };
      return {
        stage,
        position: n + 1,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginLeaf() {
    this.snail.start(this.timed() ? snailSeconds(this.pace(), this.task().best) : 0);
    this.headed.clear();
    this.birdWay = 0;
    this.armIdle();
    this.focus('.crawler');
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
    if (this.started() && this.round().lamp < 2)
      this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The snail waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.snail.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.snail.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.finish();
  }

  private showBanner(key: JamMessageKey) {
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
      number: ++leaves,
      tasks,
      leaf: 0,
      play: startOf(tasks[0]!.leaf),
      phase: 'play',
      cocoons: [],
      finishes: [],
      lamp: 0,
      lit: [],
      late: false,
      quick: 0,
      score: 0,
      bumps: 0,
      bump: null,
      complete: false,
    };
  }
}
