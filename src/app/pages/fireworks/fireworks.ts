import { DOCUMENT } from '@angular/common';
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
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { CollectionRow, Icon, LevelRow, PaceChooser, PlayBar } from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { whenSceneShows } from '../../shared/three/scene-loading';
import {
  BLOOM,
  FADE_OUT,
  FIZZLE,
  FireworkFrame,
  FireworkPhase,
  RISE,
  SHOW,
  SkyRoom,
} from './firework-frame';
import {
  adaptLook,
  BIG_SHOW,
  createRound,
  FINALE,
  FireworkLevel,
  fireworkLevel,
  fireworkLevels,
  fireworkPoints,
  fireworkPosition,
  FireworkPace,
  HintKey,
  hintFor,
  HUES,
  isMastered,
  Look,
  lookSeconds,
  MAX_ENCORES,
  PACES,
  padNumbers,
  paceOf,
  Pattern,
  ROUND_LENGTH,
  roundStars,
  SPOTTER_BONUS,
  startLook,
  TOTAL_LEVELS,
  Way,
  waysToSee,
  withEncore,
} from './firework-levels';
import { fireworkText, FireworkMessageKey } from './firework-messages';
import { FireworkReward } from './firework-reward';
import { FireworkScores } from './firework-scores';
import { BOOK_SHAPES, BookShape, shapePath } from './firework-shapes';
import { FireworkSky } from './firework-sky';
import { FireworkSounds } from './firework-sounds';
import { FireworkCoach } from './firework-coach';
import { FireworkDemo } from './firework-demo';
import { FireworkFuse } from './firework-fuse';
import { GUIDE_KEY, GUIDED_FIREWORKS } from './firework-guide';
import { FIREWORKS_MUSIC } from './fireworks-music';

interface Round {
  readonly patterns: readonly Pattern[];
  readonly index: number;
  readonly phase: FireworkPhase;
  /** Wrong answers on this firework. */
  readonly misses: number;
  /** Whether the child used the Peek on this firework. */
  readonly peeked: boolean;
  readonly look: Look;
  /** How long the current burst holds. */
  readonly lookNow: number;
  readonly score: number;
  /** Points the last firework paid, for the float-up. */
  readonly gain: number;
  readonly streak: number;
  readonly bestStreak: number;
  /** First looks among the twelve fireworks (the finale is extra). */
  readonly firstLooks: number;
  /** Whether each finished firework was a first look, for the HUD. */
  readonly results: readonly boolean[];
  readonly launched: readonly number[];
  readonly ways: readonly Way[] | null;
  readonly spotted: boolean;
  readonly hint: HintKey | null;
  readonly launches: number;
  readonly bursts: number;
  readonly blooms: number;
  readonly fizzles: number;
  readonly peeks: number;
  readonly shows: number;
  /** Missed fireworks brought back later in this round. */
  readonly encores: number;
  readonly done: boolean;
}

interface Status {
  readonly key: FireworkMessageKey;
  readonly values?: Record<string, string | number>;
  readonly extras?: readonly FireworkMessageKey[];
}

const ANSWERABLE: readonly FireworkPhase[] = ['look', 'fade', 'gone'];
const BANNER_MS = 1800;
/** How long a typed first digit waits for a second one on a 1–20 pad. */
const TYPE_WAIT = 900;
/** How long a child may wait before the next tap is shown again. */
const IDLE_MS = 6000;

@Component({
  selector: 'app-fireworks',
  imports: [
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    PaceChooser,
    PlayBar,
    GameHeader,
    ThreeStage,
    FireworkSky,
    FireworkReward,
    FireworkDemo,
    FireworkCoach,
    FireworkFuse,
  ],
  providers: [GameMusic, FireworkSounds],
  templateUrl: './fireworks.html',
  styleUrls: ['./fireworks.css', './fireworks-play.css', './fireworks-small.css'],
  host: {
    '[class.showing]': 'playing()',
    '(document:keydown)': 'onKey($event)',
  },
})
export class Fireworks {
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly document = inject(DOCUMENT);
  protected readonly sounds = inject(FireworkSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(FireworkScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_LEVELS;
  protected readonly roundLength = ROUND_LENGTH;
  protected readonly level = computed<FireworkLevel>(
    () => fireworkLevel(this.params()?.get('id')) ?? fireworkLevels[0],
  );
  protected readonly levelId = computed(() => `fireworks-${this.level().level}`);
  protected readonly position = computed(() => fireworkPosition(this.level()));
  protected readonly levelLinks = fireworkLevels.map((level, index) => ({
    level: level.level,
    position: index + 1,
    route: ['/adventure', `fireworks-${level.level}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = fireworkLevels[this.position()];
    return next ? ['/adventure', `fireworks-${next.level}`] : null;
  });
  protected readonly pad = computed(() => padNumbers(this.level()));
  protected readonly wide = computed(() => this.pad().length > 10);
  protected readonly paces = PACES;
  protected readonly pace = signal<FireworkPace>(this.scores.pace());
  protected readonly bookShapes = BOOK_SHAPES;

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.level();
    return false;
  });
  /** A show is on: the harbour fills the screen. */
  protected readonly playing = computed(() => this.started() && !this.round().done);
  /** What the bars and the deck cover of the harbour. */
  protected readonly room = signal<SkyRoom>({ top: 0, right: 0, bottom: 0 });
  protected readonly status = signal<Status | null>(null);
  protected readonly banner = signal<'bigShow' | 'finale' | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newShape = signal(false);
  /** The "how to play" film is open over the game. */
  protected readonly coaching = signal(false);
  /** The first fireworks on a device show what to tap next. */
  private readonly guide = guideCounter(GUIDE_KEY);
  protected readonly guided = signal(this.guide.count() < GUIDED_FIREWORKS);
  /** The child has waited a while: show what to tap next again. */
  protected readonly idle = signal(false);
  protected readonly guidePad = computed(
    () => this.phase() === 'gone' && !this.round().ways && (this.guided() || this.idle()),
  );
  protected readonly guideNext = computed(
    () => this.phase() === 'bloom' && !!this.round().ways && (this.guided() || this.idle()),
  );
  /** Digits typed on the keyboard, waiting for a second one. */
  protected readonly typed = signal('');

  protected readonly pattern = computed(() => {
    const round = this.round();
    return round.patterns[Math.min(round.index, FINALE)];
  });
  protected readonly finale = computed(() => this.round().index === FINALE);
  protected readonly phase = computed(() => this.round().phase);
  protected readonly answerable = computed(
    () => this.started() && ANSWERABLE.includes(this.phase()),
  );
  protected readonly canPeek = computed(
    () => !this.round().peeked && (this.phase() === 'fade' || this.phase() === 'gone'),
  );
  protected readonly bigShow = computed(() => this.round().streak >= BIG_SHOW);
  protected readonly freePeek = computed(() => paceOf(this.pace()).freePeek);
  protected readonly stars = computed(() => roundStars(this.round().firstLooks));
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.level(), this.stars()),
    ...roundCounts(this.round().firstLooks, ROUND_LENGTH),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  protected readonly makeTen = computed(() => this.level().kinds.includes('makeTen'));
  protected readonly slots = Array.from({ length: ROUND_LENGTH + 1 }, (_, index) => index);
  protected readonly sentence = computed(() => this.sentenceOf(this.pattern()));
  protected readonly frame = computed<FireworkFrame>(() => {
    const round = this.round();
    return {
      ...this.frameFor(this.pattern(), {
        phase: round.phase,
        outlines: round.phase === 'bloom' || round.misses >= 2,
        look: round.lookNow,
        firework: round.index,
        launched: round.launched,
      }),
      bigShow: this.bigShow(),
      finale: this.finale(),
      launches: round.launches,
      bursts: round.bursts,
      blooms: round.blooms,
      fizzles: round.fizzles,
      peeks: round.peeks,
      shows: round.shows,
      room: this.room(),
    };
  });
  protected readonly loadWorld = earlyWorld<FireworkFrame>(() =>
    import('./firework-world').then((m) => m.FireworkWorld),
  );

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly hud = viewChild('hud', { read: ElementRef<HTMLElement> });
  private readonly deck = viewChild<ElementRef<HTMLElement>>('deck');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  private typeTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  /** The round's first moment waits until the 3D scene is out from behind its loader. */
  private readonly whenSceneShows = whenSceneShows();

  constructor() {
    effect(() => {
      if (this.started()) this.p.explore('numbers');
    });
    // The festival band plays softly on the level page.
    effect(() => {
      if (!this.started()) untracked(() => this.music.play(FIREWORKS_MUSIC, 0));
    });
    // The camera frames what the bars leave free: above the deck, or beside it on a phone held
    // sideways.
    effect((cleanup) => {
      const hud = this.hud()?.nativeElement;
      const deck = this.deck()?.nativeElement;
      if (!hud || !deck || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure(hud, deck));
      observer.observe(hud);
      observer.observe(deck);
      observer.observe(this.host.nativeElement);
      cleanup(() => observer.disconnect());
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  private measure(hud: HTMLElement, deck: HTMLElement) {
    const page = this.host.nativeElement.getBoundingClientRect();
    const box = deck.getBoundingClientRect();
    // The deck fades in over the shore: only what lies on it covers the harbour.
    const first = deck.firstElementChild?.getBoundingClientRect() ?? box;
    // In steps, so that a line more in the deck does not nudge the camera twice.
    const step = (size: number) => Math.max(0, Math.ceil(size / 8) * 8);
    const beside = box.left - page.left > page.width * 0.3;
    const next = {
      top: step(hud.getBoundingClientRect().bottom - page.top),
      right: beside ? step(page.right - box.left) : 0,
      bottom: beside ? 0 : step(page.bottom - first.top + 4),
    };
    const now = this.room();
    if (next.top !== now.top || next.right !== now.right || next.bottom !== now.bottom)
      this.room.set(next);
  }

  protected t(key: FireworkMessageKey, values: Record<string, string | number> = {}) {
    return fireworkText(this.i.locale(), key, values);
  }
  protected levelKey(level: number) {
    return `fireworks${level}` as MessageKey;
  }
  protected trickKey(level: number) {
    return `trick${level}` as FireworkMessageKey;
  }
  protected hue(index: number) {
    return HUES[index];
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail: this.t('paceSeconds', {
        n: this.i.format(startLook(option.id, this.level()).seconds),
      }),
      badge: option.freePeek ? this.t('paceFree') : undefined,
    })),
  );
  protected readonly spotterBonus = SPOTTER_BONUS;
  protected shapePathOf(shape: BookShape) {
    return shapePath(shape);
  }
  /** Which five a pad key belongs to, so the pad shows the 5 and 10 structure. */
  protected tone(n: number) {
    return this.pad()[0] === 0 ? Math.floor(n / 5) : Math.floor((n - 1) / 5);
  }
  protected found(shape: string) {
    return this.scores.book().includes(shape as BookShape);
  }

  protected selectPace(pace: FireworkPace) {
    this.pace.set(pace);
    this.scores.choosePace(pace);
  }

  protected play() {
    this.stopTimers();
    this.round.set(this.fresh());
    this.status.set(null);
    this.banner.set(null);
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newShape.set(false);
    this.started.set(true);
    this.music.play(FIREWORKS_MUSIC, 1);
    this.sounds.play('start');
    this.whenSceneShows(() => this.launch());
  }

  /** Flick lights a rocket. Under calm motion it skips the rise and glows in place. */
  private launch() {
    const round = this.round();
    this.status.set({
      key: 'launching',
      values: { n: Math.min(round.index + 1, ROUND_LENGTH + 1), total: ROUND_LENGTH + 1 },
    });
    if (this.calm()) {
      this.glow();
      return;
    }
    this.round.set({ ...round, phase: 'launch', launches: round.launches + 1 });
    this.sounds.play('whoosh');
    this.later(() => this.glow(), RISE * 1000);
    this.focusPad();
  }

  /** The pattern bursts and holds for the look time. */
  private glow() {
    const round = this.round();
    const lookNow = lookSeconds(round.look, this.pattern(), round.misses);
    this.round.set({ ...round, phase: 'look', lookNow, bursts: round.bursts + 1 });
    this.sounds.play('pop');
    if (round.misses === 0 && !round.peeked && round.phase === 'launch')
      // The question comes with the sparks, not after them: the pad takes answers from now on.
      this.status.set({ key: this.makeTen() ? 'askEmpty' : 'ask' });
    this.later(() => this.fadeAway(), lookNow * 1000);
    this.focusPad();
  }

  private fadeAway() {
    this.round.update((r) => ({ ...r, phase: 'fade' }));
    this.later(() => {
      this.round.update((r) => ({ ...r, phase: 'gone' }));
      this.armIdle();
      if (!this.round().hint) this.status.set({ key: this.makeTen() ? 'askEmpty' : 'ask' });
    }, FADE_OUT * 1000);
  }

  /** The child's answer. It is never timed: the pad waits as long as it takes. */
  protected answer(n: number) {
    if (!this.answerable()) return;
    this.typed.set('');
    clearTimeout(this.typeTimer);
    if (n === this.pattern().answer) this.right();
    else this.miss(n);
  }

  private right() {
    this.stopTimers();
    this.guided.set(this.guide.add() < GUIDED_FIREWORKS);
    const round = this.round();
    const finale = this.finale();
    const firstLook = round.misses === 0 && (!round.peeked || this.freePeek());
    const points = fireworkPoints({
      firstLook,
      bigShow: round.streak >= BIG_SHOW,
      finale,
    });
    const streak = firstLook ? round.streak + 1 : round.streak;
    const startsBigShow = streak === BIG_SHOW;
    // A number that needed a second try comes back later in a fresh picture.
    const patterns =
      firstLook || finale || round.encores >= MAX_ENCORES
        ? round.patterns
        : withEncore(round.patterns, round.index, this.level().jitter);
    this.round.set({
      ...round,
      patterns,
      encores: round.encores + (patterns === round.patterns ? 0 : 1),
      phase: 'bloom',
      score: round.score + points,
      gain: points,
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      firstLooks: round.firstLooks + (firstLook && !finale ? 1 : 0),
      results: [...round.results, firstLook],
      launched: [...round.launched, this.pattern().hue],
      look: adaptLook(this.pace(), round.look, firstLook ? 'firstLook' : 'right'),
      ways: finale ? null : waysToSee(this.pattern()),
      spotted: false,
      hint: null,
      blooms: round.blooms + 1,
    });
    this.sounds.play('aah', { streak: firstLook ? streak : 0 });
    // The sum comes last, so nothing runs on behind its number.
    const lines: FireworkMessageKey[] = [];
    if (firstLook) lines.push('rightFirst');
    if (startsBigShow) {
      lines.push('bigShowBanner');
      this.showBanner('bigShow');
      this.sounds.play('bigShow', { delay: 0.4 });
      this.music.intensity(2);
    }
    const [key, ...extras] = [...lines, 'right' as const];
    this.status.set({ key, values: { sentence: this.sentence() }, extras });
    if (finale) this.later(() => this.show(), BLOOM * 1000);
    else {
      this.focusWays();
      this.armIdle();
    }
  }

  /** A gentle fizzle, Flick's help, and the same pattern bursts again. */
  private miss(given: number) {
    this.stopTimers();
    const round = this.round();
    const misses = round.misses + 1;
    const hint = hintFor(this.pattern(), misses, given);
    this.round.set({
      ...round,
      phase: 'fizzle',
      misses,
      streak: 0,
      hint,
      look: adaptLook(this.pace(), round.look, 'miss'),
      fizzles: round.fizzles + 1,
    });
    this.sounds.play('fizzle');
    this.music.intensity(this.finale() ? 2 : 1);
    this.status.set({ key: hint });
    this.later(() => this.glow(), FIZZLE * 1000);
  }

  /** Bursts the same pattern once more. It only costs the first-look bonus. */
  protected peek() {
    if (!this.canPeek()) return;
    const round = this.round();
    this.stopTimers();
    this.round.set({
      ...round,
      peeked: true,
      peeks: round.peeks + 1,
      look: adaptLook(this.pace(), round.look, 'peek'),
    });
    this.sounds.play('peek');
    this.glow();
  }

  /** "How did you see it?": any honest answer earns the spotter points, then the next rocket. */
  protected see(way: Way | null) {
    const round = this.round();
    if (round.phase !== 'bloom' || !round.ways) return;
    if (way && !round.spotted) {
      this.round.set({
        ...round,
        score: round.score + SPOTTER_BONUS,
        spotted: true,
      });
      this.sounds.play('spotter');
    }
    this.next();
  }

  private next() {
    this.stopTimers();
    const round = this.round();
    const index = round.index + 1;
    this.round.set({
      ...round,
      index,
      phase: 'idle',
      misses: 0,
      peeked: false,
      ways: null,
      spotted: false,
      hint: null,
    });
    if (index === FINALE) {
      this.showBanner('finale');
      this.sounds.play('finale');
      this.music.intensity(2);
      this.status.set({ key: 'finaleBanner' });
      this.later(() => this.launch(), BANNER_MS);
    } else this.launch();
  }

  /** Every firework of the round goes up together, then the finish card. */
  private show() {
    this.round.update((r) => ({ ...r, phase: 'show', shows: r.shows + 1 }));
    // The whole sky goes up to the winner's fanfare.
    this.sounds.play('show');
    this.music.win(this.stars());
    this.status.set({ key: 'showTitle', extras: ['showHelp'] });
    this.later(() => this.finish(), (this.calm() ? SHOW / 2 : SHOW) * 1000);
  }

  private finish() {
    const round = this.round();
    this.round.set({ ...round, done: true, phase: 'idle' });
    this.levelCompletion.record();
    this.newBest.set(this.scores.record(this.levelId(), round.score));
    this.newShape.set(this.scores.collect(this.level().shape));
    if (this.newBest()) this.sounds.play('best', { delay: 0.3 });
    if (this.newShape()) this.sounds.play('shape', { delay: this.newBest() ? 1.2 : 0.3 });
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Number keys answer (two digits on a 1–20 pad) and P peeks. */
  protected onKey(event: KeyboardEvent) {
    if (
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !this.started() ||
      this.coaching()
    )
      return;
    const target = event.target;
    if (target instanceof Element && target.closest('input, textarea, select')) return;
    if (event.key === 'p' || event.key === 'P') {
      if (!this.canPeek()) return;
      event.preventDefault();
      this.peek();
      return;
    }
    if (!/^\d$/.test(event.key) || !this.answerable()) return;
    event.preventDefault();
    const pad = this.pad();
    const max = pad.at(-1)!;
    const typed = this.typed() + event.key;
    const value = Number(typed);
    clearTimeout(this.typeTimer);
    // Up to ten, one key is enough: 0 means 10 on a 1–10 pad.
    if (max <= 10) {
      this.answer(typed === '0' && !pad.includes(0) ? 10 : value);
      return;
    }
    if (typed.length >= 2 || value * 10 > max) {
      if (pad.includes(value)) this.answer(value);
      this.typed.set('');
      return;
    }
    this.typed.set(typed);
    this.typeTimer = setTimeout(() => {
      if (pad.includes(value)) this.answer(value);
      this.typed.set('');
    }, TYPE_WAIT);
  }

  protected statusText() {
    const status = this.status();
    if (!status) return '';
    return [status.key, ...(status.extras ?? [])]
      .map((key) => this.t(key, status.values))
      .join(' ');
  }

  protected wayText(way: Way): string {
    const and = ` ${this.t('and')} `;
    switch (way.kind) {
      case 'parts':
        return way.parts.map((n) => this.i.format(n)).join(and);
      case 'double':
        return this.t('wayDouble', { n: way.n });
      case 'doubleMore':
        return this.t('wayDoubleMore', { n: way.n });
      case 'doubleLess':
        return this.t('wayDoubleLess', { n: way.n });
      case 'takeAway':
        return this.t('wayTakeAway', { from: way.from, n: way.n });
      case 'empty':
        return this.t('wayEmpty');
      case 'saw':
        return this.t('waySaw');
      case 'counted':
        return this.t('wayCounted');
    }
  }

  /** The number sentence shown after a right answer: 5 + 3 = 8. */
  private sentenceOf(pattern: Pattern) {
    const total = pattern.kind === 'makeTen' ? 10 : pattern.answer;
    return pattern.parts.length > 1
      ? `${pattern.parts.join(' + ')} = ${total}`
      : String(pattern.answer);
  }

  private frameFor(
    pattern: Pattern,
    part: Pick<FireworkFrame, 'phase' | 'outlines' | 'look' | 'firework' | 'launched'>,
  ): FireworkFrame {
    return {
      ...part,
      pattern,
      bigShow: false,
      finale: false,
      shape: this.level().shape,
      launches: 0,
      bursts: 0,
      blooms: 0,
      fizzles: 0,
      peeks: 0,
      shows: 0,
    };
  }

  private showBanner(kind: 'bigShow' | 'finale') {
    clearTimeout(this.bannerTimer);
    this.banner.set(kind);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_MS);
  }

  /** Opens the "how to play" film; the show waits until it closes. */
  protected openHelp() {
    if (this.coaching()) return;
    this.stopTimers();
    this.banner.set(null);
    this.coaching.set(true);
    this.music.pause();
  }

  /** Picks the show up again; a burst that was glowing glows again, for free. */
  protected closeHelp() {
    this.coaching.set(false);
    this.music.resume();
    const phase = this.phase();
    if (phase === 'launch' || phase === 'look' || phase === 'fade' || phase === 'fizzle')
      this.glow();
    else if (phase === 'bloom' && this.finale()) this.later(() => this.show(), BLOOM * 1000);
    else if (phase === 'show') this.later(() => this.finish(), 1000);
    else if (phase === 'idle' && !this.round().done) this.whenSceneShows(() => this.launch());
    else if (phase === 'gone' || phase === 'bloom') this.armIdle();
  }

  /** After six quiet seconds the next thing to tap hops again. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  private later(run: () => void, ms: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(run, ms);
  }

  private stopTimers() {
    this.whenSceneShows.cancel();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    clearTimeout(this.timer);
    clearTimeout(this.typeTimer);
    clearTimeout(this.bannerTimer);
  }

  /** True while motion should be kept to what carries meaning, as in the 3D stage. */
  private calm(): boolean {
    const view = this.document.defaultView;
    return (
      !!view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      this.document.documentElement.classList.contains('calm-motion')
    );
  }

  private focusPad() {
    requestAnimationFrame(() => {
      const active = this.document.activeElement as HTMLButtonElement | null;
      if (
        active &&
        active !== this.document.body &&
        this.host.nativeElement.contains(active) &&
        !active.disabled
      )
        return;
      this.host.nativeElement
        .querySelector<HTMLElement>('.pad button')
        ?.focus({ preventScroll: true });
    });
  }

  private focusWays() {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('.ways .next')
        ?.focus({ preventScroll: true }),
    );
  }

  private fresh(): Round {
    const level = this.level();
    return {
      patterns: createRound(level),
      index: 0,
      phase: 'idle',
      misses: 0,
      peeked: false,
      look: startLook(this.pace(), level),
      lookNow: startLook(this.pace(), level).seconds,
      score: 0,
      gain: 0,
      streak: 0,
      bestStreak: 0,
      firstLooks: 0,
      results: [],
      launched: [],
      ways: null,
      spotted: false,
      hint: null,
      launches: 0,
      bursts: 0,
      blooms: 0,
      fizzles: 0,
      peeks: 0,
      shows: 0,
      encores: 0,
      done: false,
    };
  }
}
