import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { UsageAnalytics } from '../../core/analytics/usage-analytics';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { BookTrail } from '../../core/schoolbook/book-trail';
import { GameHeader } from '../../shared/game-header';
import {
  CoachDialog,
  CollectionRow,
  Icon,
  LevelRow,
  PaceChooser,
  type PaceOption,
  PlayBar,
} from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { saved } from '../../core/saved';
import { GameAudio } from '../../shared/game-audio';
import { GameMusic } from '../../shared/game-music';
import { PlaytestStore } from '../../core/playtest-store';
import {
  BrickId,
  canWorkOut,
  fixUpWall,
  slipFor,
  wallToFixUp,
  DUST_EVERY,
  firstBrick,
  FREEZE_MS,
  gemsFor,
  generateWorld,
  Hint,
  hintFor,
  isFast,
  isMissing,
  levels,
  MAX_DUST,
  MAX_HEARTS,
  Pace,
  paces,
  ratingFor,
  rulesFor,
  sameBrick,
  STAGGER_MS,
  trollSeconds,
  valueOf,
  Wall,
  WallLevel,
  wallsFor,
  isWallLevel,
  levelAfter,
  levelPosition,
  nextBrick,
} from './number-wall';
import { NumberWallStore } from './number-wall-store';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { SceneLoading } from '../../shared/three/scene-loading';
import { BrickRect, pairFor, WallFrame } from './wall-frame';
import { WallPick } from './wall-pick';
import { WallScene } from './wall-scene';
import { WallTroll } from './wall-troll';
import { WallTrollTrack } from './wall-troll-track';
import { wallText } from './wall-text';
import { WallReward } from './wall-reward';
import { WallDemoKind, WallStartDemo } from './wall-start-demo';
import { WallTrollFace } from './wall-troll-face';
import { WALL_MUSIC } from './wall-music';
type Feedback =
  | { readonly kind: 'idle' }
  | { readonly kind: 'correct'; readonly value: number; readonly streak: number }
  | { readonly kind: 'wrong'; readonly hint: Hint }
  | { readonly kind: 'hint'; readonly hint: Hint; readonly dust?: boolean }
  /** The child picked a brick that can't be worked out yet: no miss, just a pointer. */
  | { readonly kind: 'stuck' }
  | { readonly kind: 'troll'; readonly hearts: number }
  | { readonly kind: 'crumbled' }
  | {
      readonly kind: 'built';
      readonly gems: number;
      readonly fast: boolean;
      readonly perfect: boolean;
    };
const TICK_MS = 100;
/** Set once the "where do I start?" film has been shown on this device. */
const START_DEMO_KEY = 'feenland.number-wall.start-demo';
/** The film for a level: its own step, or where to start on a wall with gaps above and below. */
function demoFor(level: WallLevel): WallDemoKind {
  const { pattern } = rulesFor(level);
  if (pattern === 'mixed') return 'start';
  return pattern === 'top' || pattern === 'buildUp' ? 'up' : 'down';
}

@Component({
  selector: 'app-number-wall',
  imports: [
    OutsideBook,
    RouterLink,
    Icon,
    LevelRow,
    PaceChooser,
    CollectionRow,
    GameHeader,
    WallScene,
    WallPick,
    WallTroll,
    WallTrollTrack,
    WallTrollFace,
    WallReward,
    WallStartDemo,
    CoachDialog,
    PlayBar,
    ThreeStage,
    NgOptimizedImage,
  ],
  providers: [GameAudio, GameMusic],
  templateUrl: './number-wall.component.html',
  styleUrls: [
    './number-wall.component.css',
    './number-wall-intro.css',
    './number-wall-play.css',
    './number-wall-summary.css',
  ],
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:visibilitychange)': 'visibilityChanged()',
  },
})
export class NumberWallComponent {
  protected readonly i = inject(LocaleService);
  /** Opened from the school book: the finish leads on to the book's next card. */
  protected readonly book = inject(BookTrail);
  protected readonly store = inject(NumberWallStore);
  protected readonly sound = inject(PlaytestStore);
  private readonly audio = inject(GameAudio);
  private readonly progress = inject(ProgressService);
  private readonly analytics = inject(UsageAnalytics);
  /** The walls keep their own progress (`finishWorld`), so a world only goes into the history. */
  private readonly levelCompletion = levelCompletion(
    () => 'number-wall',
    () => {
      const tries = [...this.brickTries.values()];
      return {
        stars: this.rating(),
        mastered: false,
        ...roundCounts(tries.filter(Boolean).length, tries.length),
      };
    },
  );
  /**
   * Whether each brick of the run was right on the first try, by wall and place. A wall the troll
   * knocked down keeps its first answers when it is rebuilt, and the fix-up wall is left out.
   */
  private readonly brickTries = new Map<string, boolean>();
  private readonly document = inject(DOCUMENT);
  protected readonly levels = levels;
  protected readonly paces = paces;
  /** Speed lines behind the troll on the pace cards: none asleep, then one, two and three. */
  protected readonly speedLines = [1, 2, 3] as const;
  /**
   * The level the start screen shows and the big button opens: the first one without a star
   * yet, until the child picks another in the level row or a link asks for one.
   */
  protected readonly chosen = signal<WallLevel>(
    levels.find((level) => !this.store.hasStar(level)) ?? levels[0]!,
  );
  /** The start screen's film: the level's own step, or where to start on mixed walls. */
  protected readonly demoKind = computed(() => demoFor(this.chosen()));
  protected readonly stars = [1, 2, 3] as const;
  protected readonly confetti = Array.from({ length: 12 }, (_, index) => index);
  /** Walls in the current level's run, not counting a fix-up wall at the end. */
  protected readonly total = computed(() => wallsFor(this.level()));
  protected readonly maxDust = MAX_DUST;
  protected readonly maxHearts = MAX_HEARTS;
  protected readonly heartSlots = Array.from({ length: MAX_HEARTS }, (_, index) => index + 1);
  protected readonly phase = signal<'intro' | 'playing' | 'summary'>('intro');
  protected readonly level = signal<WallLevel>(1);
  protected readonly walls = signal<readonly Wall[]>([]);
  protected readonly wallIndex = signal(0);
  protected readonly wall = computed(() => this.walls()[this.wallIndex()]);
  /** Misses per wall in this run, by wall index; a wall the troll knocked down keeps its count. */
  private readonly wallMissCounts = signal<readonly number[]>([]);
  /** The wall on screen is the fix-up wall: a missed wall's shape again, after the run. */
  protected readonly fixingUp = computed(() => this.wallIndex() >= this.total());
  /** The run's last wall is built and a missed wall's shape comes back next. */
  protected readonly fixUpNext = computed(
    () =>
      this.built() &&
      !this.fixingUp() &&
      this.wallIndex() + 1 >= this.walls().length &&
      !!wallToFixUp(this.walls(), this.wallMissCounts()),
  );
  /** The film behind the "?" while a level is played. */
  protected readonly playedDemo = computed(() => demoFor(this.level()));
  /** The levels that hide bricks above and below: finding where to start is the new step. */
  protected readonly findsStart = computed(() => rulesFor(this.level()).pattern === 'mixed');
  /** The "where do I start?" film is open; the troll waits and the keys rest. */
  protected readonly coaching = signal(false);
  private readonly startDemoSeen = saved(START_DEMO_KEY, (stored) => stored === true);
  /** Every brick the child had to find in this level, for the first-try reward. */
  protected readonly totalBricks = computed(() =>
    this.walls().reduce((sum, wall) => sum + wall.missing.length, 0),
  );
  protected readonly filled = signal<readonly BrickId[]>([]);
  protected readonly golden = signal<readonly BrickId[]>([]);
  protected readonly selected = signal<BrickId | undefined>(undefined);
  protected readonly entry = signal('');
  protected readonly feedback = signal<Feedback>({ kind: 'idle' });
  protected readonly misses = signal(0);
  protected readonly streak = signal(0);
  protected readonly firstTry = signal(0);
  protected readonly gems = signal(0);
  protected readonly gemPop = signal(false);
  protected readonly dust = signal(0);
  protected readonly wobbling = signal(false);
  protected readonly justFilled = signal<BrickId | undefined>(undefined);
  protected readonly trollProgress = signal<number | undefined>(undefined);
  protected readonly frozenMs = signal(0);
  protected readonly trollBump = signal(false);
  protected readonly hearts = signal(MAX_HEARTS);
  protected readonly heartBreak = signal(false);
  protected readonly knockedDown = signal(0);
  protected readonly rating = signal<1 | 2 | 3>(1);
  /** Event counters for the 3D castle: each goes up once per wall, brick, miss, bonk, dust. */
  private readonly builds = signal(0);
  private readonly placedCount = signal(0);
  private readonly missCount = signal(0);
  private readonly bonkCount = signal(0);
  private readonly castCount = signal(0);
  /** Where the 3D world drew each brick, so real buttons can lie over the open ones. */
  protected readonly brickRects = signal<readonly BrickRect[]>([]);
  protected readonly loadWorld = earlyWorld<WallFrame>(() =>
    import('./wall-world').then((m) => m.WallWorld),
  );
  private wallMisses = 0;
  private brickMissed = false;
  private tick?: ReturnType<typeof setInterval>;
  private timers: ReturnType<typeof setTimeout>[] = [];
  protected readonly pace = computed(() => this.store.save().pace);
  protected readonly timed = computed(() => this.pace() !== 'relaxed');
  protected readonly built = computed(() => this.feedback().kind === 'built');
  protected readonly crumbled = computed(() => this.feedback().kind === 'crumbled');
  /** Nothing can be typed while the wall is celebrated or lies in pieces. */
  protected readonly locked = computed(() => this.built() || this.crumbled());
  protected readonly wallsDone = computed(() => this.wallIndex() + (this.built() ? 1 : 0));
  /** Walls the castle shows as built: a fix-up wall rebuilds a wall, it adds no tower floor. */
  protected readonly castleDone = computed(() => Math.min(this.wallsDone(), this.total()));
  protected readonly combo = computed(() => (this.streak() >= DUST_EVERY ? this.streak() : 0));
  protected readonly trollAsleep = computed(() => this.frozenMs() > 0);
  /** How much of the fairy-dust nap is left, from 1 down to 0, for the troll's sleep timer. */
  protected readonly sleepLeft = computed(() => this.frozenMs() / FREEZE_MS);
  protected readonly dustPop = signal(false);
  /**
   * From the second miss on a brick the help shows the rule as a picture and the pair to add
   * pulses harder. It never shows the result: the child keeps working the brick out.
   */
  protected readonly hinting = computed(() => this.feedback().kind === 'hint');
  protected readonly hintKind = computed(() => {
    const feedback = this.feedback();
    return feedback.kind === 'hint' ? feedback.hint.kind : undefined;
  });
  /** Whether the lit brick can be worked out from what is on show right now. */
  protected readonly selectedWorkable = computed(() => {
    const wall = this.wall();
    const brick = this.selected();
    return !!wall && !!brick && canWorkOut(wall, brick, this.filled());
  });
  protected readonly canDust = computed(
    () => this.dust() > 0 && !this.locked() && !this.trollAsleep() && this.selectedWorkable(),
  );
  /** A digit was typed with no brick lit: the status line wiggles to point at the bricks. */
  protected readonly nudge = signal(false);
  protected readonly soundOn = computed(() => this.sound.audio().effects);
  /** "Level 3 of 11 · Walls with three rows" under the title, for the level shown or played. */
  protected readonly headerDetail = computed(() => {
    const level = this.phase() === 'intro' ? this.chosen() : this.level();
    return (
      this.t('wallLevelOf', { n: levelPosition(level), total: levels.length }) +
      ' · ' +
      this.i.t(this.levelTitle(level))
    );
  });
  protected readonly status = computed(() => {
    const feedback = this.feedback();
    switch (feedback.kind) {
      case 'idle':
        return this.entry()
          ? this.t('wallEntry', { n: this.entry() })
          : !this.selected()
            ? this.t('wallFindStart')
            : this.wall()?.missing.length === 1
              ? this.t('wallEntryEmpty')
              : this.t('wallChoose');
      case 'correct':
        return (
          this.t('wallCorrect', { n: feedback.value }) +
          (feedback.streak > 0 && feedback.streak % 5 === 0
            ? ' ' + this.t('wallComboBig', { n: feedback.streak })
            : feedback.streak > 0 && feedback.streak % DUST_EVERY === 0
              ? ' ' + this.t('wallDustEarned')
              : '')
        );
      case 'wrong':
        return this.t('wallWrong') + ' ' + this.hintText(feedback.hint);
      case 'hint':
        return (
          (feedback.dust ? this.t('wallTrollFrozen') + ' ' : '') + this.hintText(feedback.hint)
        );
      case 'stuck':
        return this.t('wallStuck');
      case 'troll':
        return this.t('wallTrollArrived', { n: feedback.hearts });
      case 'crumbled':
        return this.t('wallTrollCrumbled');
      case 'built':
        return [
          this.fixingUp() ? this.t('wallFixUpBuilt') : this.t('wallBuilt'),
          feedback.gems === 1 ? this.t('wallGemWon') : this.t('wallGemsWon', { n: feedback.gems }),
          feedback.fast ? this.t('wallFast') : '',
          feedback.perfect ? this.t('wallPerfect') : '',
        ]
          .filter(Boolean)
          .join(' ');
    }
  });
  /** Plain state for the 3D castle; it draws this and decides nothing. */
  protected readonly frame = computed<WallFrame>(() => {
    const wall = this.wall();
    return {
      build: this.builds(),
      rows: wall?.rows ?? [],
      missing: wall?.missing ?? [],
      filled: this.filled(),
      golden: this.golden(),
      selected: this.selected(),
      // A brick that still needs a neighbour gets no pair to pulse: there is nothing to add yet.
      pair:
        wall && !this.locked() && this.selectedWorkable()
          ? pairFor(wall, this.selected(), this.filled())
          : undefined,
      entry: this.entry(),
      hinting: this.hinting(),
      combo: this.combo() > 0,
      built: this.built(),
      crumbled: this.crumbled(),
      wallsDone: this.castleDone(),
      total: this.total(),
      troll: this.trollProgress(),
      trollAsleep: this.trollAsleep(),
      trollBump: this.trollBump(),
      cracks: this.maxHearts - this.hearts(),
      justFilled: this.justFilled(),
      placed: this.placedCount(),
      misses: this.missCount(),
      bonks: this.bonkCount(),
      casts: this.castCount(),
    };
  });
  private readonly nextButton = viewChild<ElementRef<HTMLButtonElement>>('nextButton');
  private readonly summaryPanel = viewChild<ElementRef<HTMLElement>>('summary');
  private readonly scene = viewChild<ElementRef<HTMLElement>>('scene');
  private readonly scenes = inject(SceneLoading);

  constructor() {
    // The games hub links to a level with `?level=n`: its start screen opens, as in every other
    // game. The school book's "next in the book" can change only the level (`?level=4` →
    // `?level=10`), which keeps this page, so a later level in the URL opens its start screen too.
    inject(ActivatedRoute, { optional: true })
      ?.queryParamMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const requested = Number(params.get('level'));
        if (!isWallLevel(requested)) return;
        this.stopTroll();
        this.coaching.set(false);
        this.chosen.set(requested);
        this.phase.set('intro');
      });
    effect(() => this.audio.updateVoice(this.i.locale()));
    // The band speeds up as the troll nears the wall and plays fuller on a golden streak.
    effect(() => {
      const playing = this.phase() === 'playing' && !this.locked();
      this.audio.hurry(playing && (this.trollProgress() ?? 0) > 0.72);
      this.audio.intensity(playing && this.streak() >= DUST_EVERY ? 2 : 1);
    });
    effect(() => {
      if (this.locked()) this.nextButton()?.nativeElement.focus();
    });
    effect(() => {
      if (this.phase() === 'summary') this.summaryPanel()?.nativeElement.focus();
    });
    inject(DestroyRef).onDestroy(() => this.stopTroll());
  }
  protected t(key: MessageKey, params: Record<string, string | number> = {}): string {
    return wallText(this.i, key, params);
  }
  protected position(level: WallLevel): number {
    return levelPosition(level);
  }
  protected levelTitle(level: WallLevel): MessageKey {
    return `wallLevel${level}` as MessageKey;
  }
  protected levelHelp(level: WallLevel): MessageKey {
    return `wallLevel${level}Help` as MessageKey;
  }
  /** "Level 3 of 11 · Walls with three rows", for the level row's buttons. */
  protected levelName(level: WallLevel): string {
    return (
      this.t('wallLevelOf', { n: levelPosition(level), total: levels.length }) +
      ' · ' +
      this.i.t(this.levelTitle(level))
    );
  }
  protected paceLabel(pace: Pace): MessageKey {
    return `wallPace${pace[0]!.toUpperCase()}${pace.slice(1)}` as MessageKey;
  }
  /** How long the troll takes to reach a wall with one gap at this pace. */
  protected paceSeconds(pace: Pace): number {
    return trollSeconds(pace, 1) ?? 0;
  }
  /** The four troll paces as pace-chooser cards: no troll, then slow to quick. */
  protected readonly paceOptions = computed<readonly PaceOption<Pace>[]>(() =>
    paces.map((option) => ({
      id: option,
      title: this.i.t(this.paceLabel(option)),
      detail:
        option === 'relaxed'
          ? this.i.t('wallPaceUnlimited')
          : this.t('wallPaceSeconds', { n: this.paceSeconds(option) }),
    })),
  );
  protected choosePace(pace: Pace) {
    this.store.setPace(pace);
  }
  protected choose(level: WallLevel) {
    this.chosen.set(level);
  }
  protected start(level: WallLevel) {
    this.audio.start(WALL_MUSIC);
    this.analytics.roundStarted();
    this.level.set(level);
    this.walls.set(generateWorld(level));
    this.wallIndex.set(0);
    this.firstTry.set(0);
    this.gems.set(0);
    this.dust.set(0);
    this.streak.set(0);
    this.hearts.set(MAX_HEARTS);
    this.knockedDown.set(0);
    this.wallMissCounts.set([]);
    this.brickTries.clear();
    this.levelCompletion.reset();
    this.phase.set('playing');
    // The first wall of a find-where-to-start level opens with the film, once per device.
    this.coaching.set(this.findsStart() && !this.startDemoSeen());
    this.beginWall();
  }
  protected openStartDemo() {
    if (this.coaching() || this.phase() !== 'playing') return;
    this.coaching.set(true);
    this.stopTroll();
  }
  protected closeStartDemo() {
    if (!this.coaching()) return;
    this.coaching.set(false);
    if (this.findsStart()) this.startDemoSeen.set(true);
    this.startTroll();
    this.scene()?.nativeElement.focus({ preventScroll: true });
  }
  private beginWall() {
    const wall = this.wall();
    this.builds.update((count) => count + 1);
    this.filled.set([]);
    this.golden.set([]);
    this.selected.set(wall ? firstBrick(wall) : undefined);
    this.entry.set('');
    this.misses.set(0);
    this.feedback.set({ kind: 'idle' });
    this.justFilled.set(undefined);
    this.wallMisses = 0;
    this.brickMissed = false;
    this.frozenMs.set(0);
    this.trollBump.set(false);
    this.trollProgress.set(wall && trollSeconds(this.pace(), wall.missing.length) ? 0 : undefined);
    this.startTroll();
    this.scene()?.nativeElement.focus({ preventScroll: true });
  }
  private startTroll() {
    this.stopTroll();
    const wall = this.wall();
    const seconds = wall && trollSeconds(this.pace(), wall.missing.length);
    if (!seconds || this.locked() || this.coaching() || this.phase() !== 'playing') return;
    this.tick = setInterval(() => {
      if (this.trollBump() || this.scenes.active()) return;
      if (this.frozenMs() > 0) {
        this.frozenMs.update((ms) => Math.max(0, ms - TICK_MS));
        return;
      }
      const next = (this.trollProgress() ?? 0) + TICK_MS / 1000 / seconds;
      if (next >= 1) this.trollArrives();
      else this.trollProgress.set(next);
    }, TICK_MS);
  }
  private stopTroll() {
    if (this.tick) clearInterval(this.tick);
    this.tick = undefined;
  }
  /**
   * The troll reaches the wall and head-butts it: the wall shakes, a heart breaks and a crack
   * stays. He then staggers back to the start of the road, and the clock waits while he does.
   * The third bonk tumbles the wall, which the child rebuilds from scratch.
   */
  private trollArrives() {
    this.trollProgress.set(1);
    this.bonkCount.update((count) => count + 1);
    this.hearts.update((hearts) => Math.max(0, hearts - 1));
    this.streak.set(0);
    this.audio.effect('damage');
    this.flash(this.heartBreak, 900);
    if (this.hearts() === 0) {
      this.stopTroll();
      this.knockedDown.update((count) => count + 1);
      this.selected.set(undefined);
      this.entry.set('');
      this.feedback.set({ kind: 'crumbled' });
      this.audio.effect('lost');
      return;
    }
    this.feedback.set({ kind: 'troll', hearts: this.hearts() });
    this.trollBump.set(true);
    this.timers.push(
      setTimeout(() => this.trollProgress.set(0), STAGGER_MS * 0.3),
      setTimeout(() => this.trollBump.set(false), STAGGER_MS),
    );
  }
  /** After the troll knocked the wall down: fresh hearts, same wall, troll back at the start. */
  protected rebuild() {
    if (!this.crumbled()) return;
    this.hearts.set(MAX_HEARTS);
    this.beginWall();
  }
  protected placeBricks(event: Event) {
    this.brickRects.set((event as CustomEvent<readonly BrickRect[]>).detail);
  }
  protected visibilityChanged() {
    if (this.document.hidden) this.stopTroll();
    else this.startTroll();
  }
  private flash(flag: { set(value: boolean): void }, ms: number) {
    flag.set(true);
    this.timers.push(setTimeout(() => flag.set(false), ms));
  }
  protected select(brick: BrickId) {
    const wall = this.wall();
    if (!wall || this.locked() || !isMissing(wall, brick) || this.isFilled(brick)) return;
    if (this.selected() && sameBrick(this.selected()!, brick)) return;
    this.selected.set(brick);
    this.entry.set('');
    this.misses.set(0);
    this.brickMissed = false;
    this.feedback.set(
      canWorkOut(wall, brick, this.filled()) ? { kind: 'idle' } : { kind: 'stuck' },
    );
  }
  private isFilled(brick: BrickId): boolean {
    return this.filled().some((f) => sameBrick(f, brick));
  }
  protected type(digit: string) {
    const maxDigits = String(rulesFor(this.level()).maxTop).length;
    if (!this.locked() && !this.selected()) this.flash(this.nudge, 600);
    if (this.locked() || !this.selected() || this.entry().length >= maxDigits) return;
    const entry = (this.entry() + digit).replace(/^0(?=\d)/, '');
    this.entry.set(entry);
    const kind = this.feedback().kind;
    if (kind === 'wrong' || kind === 'correct' || kind === 'troll' || kind === 'stuck')
      this.feedback.set({ kind: 'idle' });
    // Check/Enter commits the answer; a digit count cannot tell whether the child is done.
  }
  protected erase() {
    if (this.locked()) return;
    this.entry.update((entry) => entry.slice(0, -1));
  }
  protected check() {
    const wall = this.wall();
    const brick = this.selected();
    if (!wall || !brick || this.locked() || this.entry() === '') return;
    const answer = valueOf(wall, brick);
    if (Number(this.entry()) === answer) {
      this.place(brick, answer, !this.brickMissed);
      return;
    }
    if (!canWorkOut(wall, brick, this.filled())) {
      // Nobody could know this brick yet, so a guess is no mistake: point to another brick.
      this.entry.set('');
      this.feedback.set({ kind: 'stuck' });
      this.flash(this.wobbling, 500);
      return;
    }
    this.audio.effect('wrong');
    this.rememberTry(brick, false);
    this.missCount.update((count) => count + 1);
    this.misses.update((count) => count + 1);
    this.brickMissed = true;
    this.wallMisses++;
    const index = this.wallIndex();
    this.wallMissCounts.update((counts) => {
      const next = [...counts];
      next[index] = (next[index] ?? 0) + 1;
      return next;
    });
    this.streak.set(0);
    const slip = slipFor(wall, brick, this.filled(), Number(this.entry()));
    this.entry.set('');
    // A known slip (adding where the wall takes away) gets its own hint and picture at once.
    const hint = slip ?? hintFor(wall, brick, this.filled());
    this.feedback.set(
      slip || this.misses() >= 2 ? { kind: 'hint', hint } : { kind: 'wrong', hint },
    );
    this.flash(this.wobbling, 500);
  }
  protected useDust() {
    const wall = this.wall();
    const brick = this.selected();
    if (!wall || !brick || !this.canDust()) return;
    this.dust.update((count) => count - 1);
    this.castCount.update((count) => count + 1);
    if (this.timed()) this.frozenMs.set(FREEZE_MS);
    this.feedback.set({
      kind: 'hint',
      hint: hintFor(wall, brick, this.filled()),
      dust: this.timed(),
    });
    this.audio.effect('cast');
  }
  /** The first answer to a brick stands, whatever comes after it. */
  private rememberTry(brick: BrickId, right: boolean) {
    const key = `${this.wallIndex()}:${brick.row}:${brick.col}`;
    if (!this.fixingUp() && !this.brickTries.has(key)) this.brickTries.set(key, right);
  }
  private place(brick: BrickId, value: number, firstTry: boolean) {
    const wall = this.wall()!;
    this.rememberTry(brick, firstTry);
    this.filled.update((filled) => [...filled, brick]);
    this.justFilled.set(brick);
    this.placedCount.update((count) => count + 1);
    this.entry.set('');
    this.misses.set(0);
    this.brickMissed = false;
    if (firstTry) {
      this.firstTry.update((count) => count + 1);
      this.streak.update((count) => count + 1);
      this.store.recordStreak(this.streak());
      if (this.streak() % DUST_EVERY === 0) {
        this.dust.update((count) => Math.min(MAX_DUST, count + 1));
        this.flash(this.dustPop, 900);
      }
      if (this.streak() >= DUST_EVERY) this.golden.update((golden) => [...golden, brick]);
    }
    const upcoming = nextBrick(wall, this.filled());
    if (upcoming) {
      this.selected.set(upcoming);
      this.feedback.set({ kind: 'correct', value, streak: firstTry ? this.streak() : 0 });
      this.audio.effect('correct', { streak: firstTry ? this.streak() : 0 });
      return;
    }
    this.stopTroll();
    const outcome = { misses: this.wallMisses, trollProgress: this.trollProgress() };
    const gems = gemsFor(outcome);
    this.gems.update((total) => total + gems);
    this.flash(this.gemPop, 700);
    this.selected.set(undefined);
    this.feedback.set({
      kind: 'built',
      gems,
      fast: isFast(outcome),
      perfect: this.wallMisses === 0,
    });
    this.audio.effect('complete', { stars: gems });
  }
  protected next() {
    if (!this.built()) return;
    if (this.fixUpNext()) {
      // One missed wall comes back with new numbers, for bonus gems; it never comes back twice.
      const missed = wallToFixUp(this.walls(), this.wallMissCounts())!;
      this.walls.update((walls) => [...walls, fixUpWall(missed)]);
    }
    if (this.wallIndex() + 1 < this.walls().length) {
      this.wallIndex.update((index) => index + 1);
      this.beginWall();
      return;
    }
    this.finishWorld();
  }
  private finishWorld() {
    const level = this.level();
    const rating = ratingFor(this.gems(), this.timed(), this.total());
    this.rating.set(rating);
    this.store.recordWorld(level, rating, this.gems());
    const starred = this.store.starredLevels();
    this.progress.record({
      levelId: 'number-wall',
      completed: true,
      mastered: starred === levels.length,
      stars: Math.min(3, starred),
    });
    // The walls record progress themselves, not through CompletionService: tell the statistics
    // the round ended, with this world's own rating.
    this.analytics.roundFinished('number-wall', rating, starred === levels.length);
    this.levelCompletion.recordPlay();
    this.trollProgress.set(undefined);
    this.phase.set('summary');
    this.audio.finish(rating);
  }
  protected nextLevel(): WallLevel | undefined {
    return levelAfter(this.level());
  }
  protected chooseLevel() {
    this.chosen.set(this.level());
    this.phase.set('intro');
  }
  protected toggleSound() {
    const on = !this.soundOn();
    if (this.sound.audio().effects !== on) this.sound.toggle('effects');
    if (this.sound.audio().music !== on) this.sound.toggle('music');
    this.audio.sync();
  }
  protected onKey(event: KeyboardEvent) {
    if (
      this.phase() !== 'playing' ||
      this.coaching() ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    )
      return;
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
    if (/^\d$/.test(event.key)) {
      this.type(event.key);
      event.preventDefault();
    } else if (event.key === 'Backspace') {
      this.erase();
      event.preventDefault();
    } else if (event.key === 'Enter') {
      // A focused link or button outside the wall and its keypad (All games, sound, magic dust)
      // keeps its own Enter, so the way back to the games still works from the keyboard.
      if (
        target instanceof Element &&
        target.closest('a[href], summary, button:not(.brick, .spot, .key, .next)')
      )
        return;
      if (this.built()) this.next();
      else if (this.crumbled()) this.rebuild();
      else if (this.entry()) this.check();
      else return;
      event.preventDefault();
    }
  }
  private hintText(hint: Hint): string {
    switch (hint.kind) {
      case 'add':
        return this.t('wallHintAdd', { a: hint.left, b: hint.right });
      case 'complete':
        return this.t('wallHintComplete', { a: hint.known, t: hint.target });
      case 'fillOther':
        return this.t('wallHintOther');
      case 'addedInstead':
        return this.t('wallHintAddedInstead', { a: hint.known, t: hint.target });
      case 'tookAway':
        return this.t('wallHintTookAway', { a: hint.left, b: hint.right });
    }
  }
}
