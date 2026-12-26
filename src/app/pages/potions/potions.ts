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
import { guideCounter, guideMayRingChoices } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { Icon, LevelRow, PaceChooser, PlayBar, TimeTrack } from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { FrameBottle, PotionFrame } from './potion-frame';
import { potionText, PotionMessageKey } from './potion-messages';
import {
  blockReason,
  createRound,
  encorePotion,
  FEVER_STREAK,
  hourglassSeconds,
  isMastered,
  MAX_ENCORES,
  mendedStars,
  mix,
  MixStep,
  POTION_PACES,
  potionCoins,
  PotionOp,
  PotionPace,
  PotionPuzzle,
  potionPosition,
  potionStage,
  potionStages,
  potionStars,
  parsePotionPace,
  ROUND_LENGTH,
  roundStars,
  solve,
  TOTAL_STAGES,
} from './potion-puzzles';
import { localOps } from './potion-levels';
import { PotionCoach } from './potion-coach';
import { PotionDemo } from './potion-demo';
import { GUIDE_KEY, GUIDED_BREWS } from './potion-guide';
import { PotionReward, PotionRewardKind } from './potion-reward';
import { PotionScores } from './potion-scores';
import { PotionShelf } from './potion-shelf';
import { PotionSounds } from './potion-sounds';
import { bottleButton, flatButton, potionView, trackInset } from './potion-view';
import { saved } from '../../core/saved';
import { POTIONS_MUSIC } from './potions-music';

/** A potion of the round; an encore names the missed potion it came back for. */
type RoundPotion = PotionPuzzle & { readonly encoreOf?: number };

interface Round {
  readonly potions: readonly RoundPotion[];
  readonly index: number;
  readonly bottles: readonly FrameBottle[];
  /** The shelf before each mix, so a mix can be undone. */
  readonly history: readonly (readonly FrameBottle[])[];
  readonly steps: readonly MixStep[];
  readonly picked: number | null;
  readonly op: PotionOp | null;
  /** Wrong potions on this cauldron: they cost stars. */
  readonly fizzles: number;
  /** Undos and fresh starts on this cauldron: none earns a moon drop. */
  readonly undos: number;
  /** Stars won per brewed potion, by its place in `potions`; an encore can mend a missed one. */
  readonly stars: readonly number[];
  /** Whether each potion was brewed without a fizzle. Encores don't count: they can't unmiss one. */
  readonly clean: readonly boolean[];
  /** The potion that just won a star back, for its cauldron in the HUD to glow. */
  readonly mended: number | null;
  readonly score: number;
  /** Coins the last brewed potion paid, for the reward card. */
  readonly gain: number;
  readonly streak: number;
  readonly sparkle: 'none' | 'shining' | 'faded';
  readonly phase: 'ready' | 'fizzing' | 'brewed' | 'complete';
  readonly nextId: number;
  readonly mixes: number;
  readonly fizzleCount: number;
  readonly brews: number;
}

/** The last mix, shown on the mix line until the next tap. */
interface LastMix {
  readonly a: number;
  readonly op: PotionOp;
  readonly b: number;
  readonly r: number;
  readonly outcome: 'mixed' | 'fizzle' | 'brewed';
}

/** Which group of controls the child taps next. */
type NextTap = 'bottle' | 'spell' | 'second';

interface Status {
  readonly key: PotionMessageKey;
  readonly values?: Record<string, string | number>;
  readonly extras?: readonly PotionMessageKey[];
}

const PACE_KEY = 'feenland.potion-pace.v1';
const FIZZLE_DELAY = 1900;
const BREW_DELAY = 3000;
/** Waiting this long without a tap makes the controls show what to tap next again. */
const IDLE_GUIDE = 6000;
/** In 3D the cauldron takes the last bottle this long after the mix (potion-reward.css --pour). */
const POUR_WAIT = 1.45;
/** A dead end fizzes on the shelf this long after the mixing glug. */
const DEAD_END_WAIT = 0.55;
/** The band hurries once this share of the hourglass is left. */
const SAND_HURRY = 0.3;
/** The clock ticks through the hourglass's last seconds. */
const SAND_TICKS = 5;
const OP_KEYS: Readonly<Record<string, PotionOp>> = {
  '+': '+',
  '-': '−',
  '*': '×',
  x: '×',
  '/': '÷',
  ':': '÷',
};

@Component({
  selector: 'app-potions',
  imports: [
    OutsideBook,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    PaceChooser,
    PlayBar,
    GameHeader,
    ThreeStage,
    TimeTrack,
    PotionShelf,
    PotionReward,
    PotionDemo,
    PotionCoach,
  ],
  providers: [GameMusic, PotionSounds],
  templateUrl: './potions.html',
  styleUrls: ['./potions.css', './potions-play.css', './potions-guide.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Potions {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly document = inject(DOCUMENT);
  protected readonly sounds = inject(PotionSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(PotionScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly roundLength = ROUND_LENGTH;
  protected readonly stage = computed(
    () => potionStage(this.params()?.get('id')) ?? potionStage('potion-1')!,
  );
  protected readonly levelId = computed(() => `potion-${this.stage().stage}`);
  protected readonly position = computed(() => potionPosition(this.stage()));
  protected readonly levelLinks = potionStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `potion-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = potionStages[this.position()];
    return next ? ['/adventure', `potion-${next.stage}`] : null;
  });
  protected readonly example = computed(() => localOps(this.stage().example, this.i.t('divide')));

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = POTION_PACES;
  protected readonly pace = saved(PACE_KEY, parsePotionPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly sand = countdown(() => {
    this.round.update((round) => ({ ...round, sparkle: 'faded' }));
    this.status.set({ key: 'sandOut' });
    this.sounds.play('sand');
  });
  protected readonly secondsLeft = this.sand.secondsLeft;
  protected readonly status = signal<Status | null>(null);
  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const stars = this.roundPotionStars();
    const clean = this.round().clean;
    return {
      stars: roundStars(stars),
      mastered: isMastered(stars),
      ...roundCounts(clean.filter(Boolean).length, clean.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly newBest = signal(false);
  protected readonly lastMix = signal<LastMix | null>(null);
  protected readonly coachOpen = signal(false);
  /** The first few potions on a device always show what to tap next. */
  private readonly guidedBrews = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guidedBrews.count() < GUIDED_BREWS);
  /** The child has waited a while without tapping. */
  private readonly idle = signal(false);

  protected readonly potion = computed(() => {
    const round = this.round();
    return round.potions[Math.min(round.index, round.potions.length - 1)];
  });
  /** The big cauldron is always the last potion; encores come back before it. */
  protected readonly big = computed(() => {
    const round = this.round();
    return round.index === round.potions.length - 1;
  });
  protected readonly encore = computed(() => this.potion().encoreOf !== undefined);
  protected readonly ready = computed(
    () => this.started() && this.round().phase === 'ready' && !this.coachOpen(),
  );
  protected readonly first = computed(() => {
    const round = this.round();
    return round.bottles.find((bottle) => bottle.id === round.picked) ?? null;
  });
  protected readonly nextTap = computed<NextTap | null>(() => {
    if (!this.ready()) return null;
    const round = this.round();
    return round.picked === null ? 'bottle' : round.op === null ? 'spell' : 'second';
  });
  /** The group that bounces to say "tap one of these": always while learning, else after a wait. */
  protected readonly guide = computed(() =>
    this.learning() || this.idle() ? this.nextTap() : null,
  );
  /**
   * The buttons that wear the halo. A spell that greys bottles out narrows the bottles left the
   * way a slip narrows answer choices, until the halo rings the next step of the recipe alone,
   * so then no bottle glows and only the empty slot on the mix line says "one more bottle".
   */
  protected readonly halo = computed(() => {
    const guide = this.guide();
    if (guide !== 'second') return guide;
    const greyed = this.round().bottles.filter((bottle) => this.blocked(bottle));
    return guideMayRingChoices(greyed) ? guide : null;
  });
  /** The mix line under the spells: the mix being built, or the last mix and how it went. */
  protected readonly mixLine = computed(() => {
    const last = this.lastMix();
    if (last) return last;
    const first = this.first();
    return {
      a: first?.value ?? null,
      op: first ? this.round().op : null,
      b: null,
      r: null,
      outcome: 'building',
    } as const;
  });
  protected readonly sandShare = this.sand.share;
  /** Brewed before the sand ran out: the bonus flies off to the coins. */
  protected readonly inTime = computed(() => this.round().sparkle === 'shining');
  protected readonly fever = computed(() => this.round().streak >= FEVER_STREAK);
  protected readonly starSlots = [1, 2, 3];
  /** Stars of the six potions of the round, mended by their encores; encores add none. */
  private readonly roundPotionStars = computed(() => {
    const round = this.round();
    return round.stars.filter((_, index) => round.potions[index].encoreOf === undefined);
  });
  protected readonly stars = computed(() => roundStars(this.roundPotionStars()));
  protected readonly starsWon = computed(() =>
    this.roundPotionStars().reduce((sum, n) => sum + n, 0),
  );
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  /** The trick Olli whispers: in a mixed round, the one for this kind of potion. */
  protected readonly trick = computed(
    () =>
      potionStages.find((stage) => stage.stage === this.potion().from)?.trick ?? this.stage().trick,
  );
  /** After two fizzles Olli reminds the child of the level's trick, never of a recipe. */
  protected readonly showHint = computed(() => this.round().fizzles >= 2);
  /** What the reward card over the cauldron shows while a brewed potion stands ready. */
  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'brewed') return null;
    const stars = round.stars.at(-1) ?? 1;
    const kind: PotionRewardKind = this.big()
      ? 'big'
      : round.streak === FEVER_STREAK
        ? 'fever'
        : stars === 3
          ? 'perfect'
          : 'brewed';
    const cheers = {
      big: 'rewardBig',
      fever: 'rewardFever',
      perfect: 'rewardPerfect',
      brewed: 'rewardBrewed',
    } as const;
    return {
      kind,
      stars,
      cheer: this.t(round.mended === null ? cheers[kind] : 'rewardStarBack'),
      coins: this.t('rewardCoins', { n: this.i.format(round.gain) }),
    };
  });
  protected readonly frame = computed<PotionFrame>(() => {
    const round = this.round();
    return {
      potion: round.index,
      target: this.potion().target,
      bottles: round.bottles,
      picked: round.picked,
      blocked: round.bottles.flatMap((bottle) => (this.blocked(bottle) ? [bottle.id] : [])),
      brewed: round.phase === 'brewed' || round.phase === 'complete',
      fizzing: round.phase === 'fizzing',
      big: this.big(),
      fever: this.fever(),
      sparkle: round.sparkle,
      time:
        this.timed() && round.sparkle !== 'none' && round.phase !== 'complete'
          ? round.sparkle === 'faded'
            ? 0
            : this.sand.share()
          : null,
      mixes: round.mixes,
      fizzles: round.fizzleCount,
      brews: round.brews,
    };
  });
  protected readonly loadWorld = earlyWorld<PotionFrame>(() =>
    import('./potion-world').then((m) => m.PotionWorld),
  );

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  private readonly size = signal({ width: 0, height: 0 });
  protected readonly inset = computed(() =>
    this.frame().time === null ? 0 : trackInset(this.size().width, this.size().height),
  );
  /** A button on every bottle of the shelf, in 3D or in the flat picture. */
  protected readonly shelf = computed(() => {
    const { width, height } = this.size();
    const { bottles } = this.round();
    const timed = this.frame().time !== null;
    const view = this.sceneStage()?.ready() ? potionView(width, height, timed) : null;
    return bottles.map((bottle, n) => ({
      bottle,
      ...(view
        ? bottleButton(view, n, bottles.length)
        : flatButton(width, height, timed, n, bottles.length)),
    }));
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private readonly sceneStage = viewChild<ThreeStage<PotionFrame>>('scene');

  constructor() {
    // The last of the sand: the band hurries and the clock ticks.
    this.music.follow(this.sand, {
      hurry: (total) => total * SAND_HURRY,
      ticks: SAND_TICKS,
      tick: (seconds) => this.music.tick(seconds <= 3),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    // The buttons on the bottles follow the scene's size, like the camera does.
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
    // The brew tune tiptoes quietly on the level page.
    effect(() => {
      if (!this.started()) untracked(() => this.music.play(POTIONS_MUSIC, 0));
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.idleTimer);
    });
  }

  protected t(key: PotionMessageKey, values: Record<string, string | number> = {}) {
    return potionText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `potion${stage}` as MessageKey;
  }
  /** The spell's sign as the child's school writes it. */
  protected sign(op: PotionOp) {
    return op === '÷' ? this.i.t('divide') : op;
  }
  /** Why a bottle cannot be poured in with the chosen spell, or null when it can. */
  private blocked(bottle: FrameBottle) {
    const round = this.round();
    const first = this.first();
    if (!first || round.op === null || bottle.id === first.id) return null;
    return blockReason(first.value, round.op, bottle.value, this.potion().max);
  }
  /** Why a bottle cannot be poured in with the chosen spell, or '' when it can. */
  protected blockedText(bottle: FrameBottle) {
    const reason = this.blocked(bottle);
    return reason ? this.t(reason, { a: this.first()!.value, b: bottle.value }) : '';
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: hourglassSeconds(option.id, this.stage().bottles) }),
    })),
  );

  protected selectPace(pace: PotionPace) {
    this.pace.set(pace);
    if (!this.started()) return;
    if (pace === 'off') {
      this.sand.clear();
      if (this.round().sparkle === 'shining') this.round.update((r) => ({ ...r, sparkle: 'none' }));
    }
  }

  protected play() {
    this.chain.reset();
    clearTimeout(this.timer);
    this.sand.stop();
    this.round.set(this.fresh());
    this.status.set(null);
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.lastMix.set(null);
    this.coachOpen.set(false);
    this.started.set(true);
    this.music.play(POTIONS_MUSIC, 1);
    this.sounds.play('start');
    this.startSand();
    this.armIdle();
    this.focusBottles();
  }

  /** Picks the first bottle, swaps it, or pours a second bottle in once a spell is chosen. */
  protected tapBottle(id: number) {
    const round = this.round();
    if (!this.ready()) return;
    this.armIdle();
    this.lastMix.set(null);
    if (round.picked !== null && round.picked !== id && round.op !== null) {
      this.pour(round, round.picked, round.op, id);
      return;
    }
    const picked = round.picked === id ? null : id;
    this.round.set({ ...round, picked, op: null });
    this.status.set(null);
    if (picked !== null) this.sounds.play('pick');
  }

  protected chooseOp(op: PotionOp) {
    const round = this.round();
    if (!this.ready() || round.picked === null || this.burnedOut(op)) return;
    this.armIdle();
    this.round.set({ ...round, op: round.op === op ? null : op });
    this.status.set(null);
    if (round.op !== op) this.sounds.play('spell');
  }

  /** On levels where every spell works one time only: the ones this potion has not used yet. */
  private spellsLeft(round: Round): readonly PotionOp[] {
    const { ops, once } = this.potion();
    return once ? ops.filter((op) => !round.steps.some((step) => step.op === op)) : ops;
  }
  protected burnedOut(op: PotionOp): boolean {
    return !this.spellsLeft(this.round()).includes(op);
  }

  private pour(round: Round, firstId: number, op: PotionOp, secondId: number) {
    const potion = this.potion();
    const first = round.bottles.find((bottle) => bottle.id === firstId)!;
    const second = round.bottles.find((bottle) => bottle.id === secondId)!;
    const result = mix(first.value, op, second.value, potion.max);
    if (result === null) return;
    const made: FrameBottle = { id: round.nextId, value: result };
    const step: MixStep = { a: first.value, op, b: second.value, result };
    const updated: Round = {
      ...round,
      bottles: round.bottles.flatMap((bottle) =>
        bottle.id === firstId ? [] : bottle.id === secondId ? [made] : [bottle],
      ),
      history: [...round.history, round.bottles],
      steps: [...round.steps, step],
      picked: null,
      op: null,
      nextId: round.nextId + 1,
      mixes: round.mixes + 1,
    };
    const values = { a: step.a, op: this.sign(op), b: step.b, r: result };
    const recipe = solve(
      updated.bottles.map((bottle) => bottle.value),
      potion.target,
      this.spellsLeft(updated),
      potion.max,
      potion.once ? potion.ops : [],
    );
    const outcome = recipe === null ? 'fizzle' : updated.bottles.length > 1 ? 'mixed' : 'brewed';
    this.lastMix.set({ a: step.a, op, b: step.b, r: result, outcome });
    if (outcome === 'mixed') {
      this.round.set(updated);
      this.status.set({ key: 'mixed', values });
      this.sounds.play('pour');
      this.focusBottles();
    } else if (outcome === 'brewed') {
      this.brew(updated);
    } else {
      if (updated.bottles.length > 1) this.sounds.play('pour');
      this.fizzle(updated, result);
    }
  }

  /** A mix leaves no recipe for the target: Olli pours it back to the last solvable shelf. */
  private fizzle(round: Round, result: number) {
    this.round.set({
      ...round,
      phase: 'fizzing',
      fizzles: round.fizzles + 1,
      fizzleCount: round.fizzleCount + 1,
    });
    this.status.set({
      key: round.bottles.length > 1 ? 'deadEnd' : 'fizzle',
      values: { n: result, target: this.potion().target },
    });
    if (round.bottles.length > 1) this.sounds.play('fizzle', { delay: DEAD_END_WAIT });
    else this.sounds.play('fizzle', { pour: this.pourWait() });
    this.timer = setTimeout(() => {
      this.round.update((r) => ({
        ...r,
        bottles: r.history.at(-1)!,
        history: r.history.slice(0, -1),
        steps: r.steps.slice(0, -1),
        phase: 'ready',
      }));
      this.lastMix.set(null);
      this.armIdle();
      this.focusBottles();
    }, FIZZLE_DELAY);
  }

  private brew(round: Round) {
    this.sand.stop();
    const stars = potionStars(round.fizzles);
    const { potions, stars: brewed, mended, comesBack } = this.encores(round, stars);
    const streak = stars === 3 ? round.streak + 1 : 0;
    const moon = round.undos === 0 && round.fizzles === 0;
    const coins =
      potionCoins({
        stars,
        moon,
        sparkle: round.sparkle === 'shining',
        streak,
        big: this.big(),
      }) + this.chain.add(round.sparkle === 'shining');
    this.round.set({
      ...round,
      potions,
      phase: 'brewed',
      stars: brewed,
      clean: this.encore() ? round.clean : [...round.clean, round.fizzles === 0],
      mended,
      streak,
      score: round.score + coins,
      gain: coins,
      brews: round.brews + 1,
    });
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.learning()) this.learning.set(this.guidedBrews.add() < GUIDED_BREWS);
    const extras: PotionMessageKey[] = [];
    if (moon) extras.push('moon');
    if (mended !== null) extras.push('starBack');
    if (comesBack) extras.push('encoreComing');
    if (streak === FEVER_STREAK) extras.push('fever');
    this.status.set({ key: stars === 3 ? 'brewedPerfect' : 'brewed', extras });
    const pour = this.pourWait();
    this.sounds.play(streak === FEVER_STREAK ? 'fever' : stars === 3 ? 'perfect' : 'brew', {
      pour,
      stars,
    });
    if (moon) this.sounds.play('moon', { delay: pour + 0.25 });
    if (streak === FEVER_STREAK) this.music.streak(streak);
    this.music.intensity(this.excited());
    this.timer = setTimeout(() => this.advance(), BREW_DELAY);
  }

  /**
   * A potion brewed after a fizzle comes back before the big cauldron with the same bottles and a
   * new number, at most twice a round. Brewing the encore without a fizzle wins one star back.
   */
  private encores(round: Round, stars: number) {
    const current = round.potions[round.index];
    const brewed = [...round.stars, stars];
    let mended: number | null = null;
    if (current.encoreOf !== undefined) {
      const before = brewed[current.encoreOf];
      brewed[current.encoreOf] = mendedStars(before, stars);
      if (brewed[current.encoreOf] > before) mended = current.encoreOf;
    }
    const encored = round.potions.filter((potion) => potion.encoreOf !== undefined).length;
    const comesBack =
      round.fizzles > 0 &&
      current.encoreOf === undefined &&
      round.index < round.potions.length - 1 &&
      encored < MAX_ENCORES;
    if (!comesBack) return { potions: round.potions, stars: brewed, mended, comesBack };
    const again: RoundPotion = {
      ...encorePotion(
        this.stage(),
        current,
        round.potions.map((potion) => potion.target),
      ),
      encoreOf: round.index,
    };
    const potions = [...round.potions.slice(0, -1), again, round.potions.at(-1)!];
    return { potions, stars: brewed, mended, comesBack };
  }

  /** Moves on to the next potion now instead of waiting. */
  protected advance() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'brewed') return;
    if (round.index + 1 < round.potions.length) {
      const index = round.index + 1;
      const bottles = this.bottlesFor(round.potions[index], round.nextId);
      this.round.set({
        ...round,
        index,
        bottles,
        history: [],
        steps: [],
        picked: null,
        op: null,
        fizzles: 0,
        undos: 0,
        mended: null,
        sparkle: 'none',
        phase: 'ready',
        nextId: round.nextId + bottles.length,
      });
      this.status.set(null);
      this.lastMix.set(null);
      this.music.intensity(this.excited());
      this.startSand();
      this.armIdle();
      this.focusBottles();
      return;
    }
    this.round.set({ ...round, phase: 'complete' });
    this.lastMix.set(null);
    this.levelCompletion.record();
    this.newBest.set(this.scores.record(this.levelId(), round.score));
    const fanfare = this.music.win(roundStars(round.stars)) / 1000;
    if (this.newBest()) this.sounds.play('best', { delay: fanfare });
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  protected undo() {
    const round = this.round();
    if (!this.ready() || !round.steps.length) return;
    this.round.set({
      ...round,
      bottles: round.history.at(-1)!,
      history: round.history.slice(0, -1),
      steps: round.steps.slice(0, -1),
      picked: null,
      op: null,
      undos: round.undos + 1,
    });
    this.status.set(null);
    this.lastMix.set(null);
    this.sounds.play('undo');
    this.armIdle();
  }

  protected restart() {
    const round = this.round();
    if (!this.ready() || !round.steps.length) return;
    this.round.set({
      ...round,
      bottles: round.history[0],
      history: [],
      steps: [],
      picked: null,
      op: null,
      undos: round.undos + 1,
    });
    this.status.set(null);
    this.lastMix.set(null);
    this.sounds.play('undo');
    this.armIdle();
  }

  /** Opens "how to brew". The hourglass holds its sand until the child closes it. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.sand.hold('coach');
    this.coachOpen.set(true);
    this.music.pause();
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.sand.release('coach');
    this.armIdle();
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>('.help')?.focus({ preventScroll: true }),
    );
  }

  /** After a quiet spell without a tap, the controls bounce to show what to tap next. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  private startSand() {
    const seconds = hourglassSeconds(this.pace(), this.potion().values.length);
    if (!seconds) return;
    this.round.update((round) => ({ ...round, sparkle: 'shining' }));
    this.sand.start(seconds);
  }

  /** The last potion and rainbow fever play with the whole band; otherwise it just plays. */
  private excited() {
    return this.big() || this.fever() ? 2 : 1;
  }

  /** How long the 3D cauldron takes to receive the last bottle; the flat picture has no wait. */
  private pourWait() {
    return this.sceneStage()?.ready() ? POUR_WAIT : 0;
  }

  /** Keys 1–4 pick bottles, + − × ÷ (or * / :) pick spells, Backspace undoes a mix. */
  protected onKey(event: KeyboardEvent) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || !this.ready()) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select')) return;
    const op = OP_KEYS[event.key.toLowerCase()];
    if (op && this.potion().ops.includes(op) && !this.burnedOut(op)) {
      event.preventDefault();
      this.chooseOp(op);
      return;
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      this.undo();
      return;
    }
    const bottle = this.round().bottles[Number(event.key) - 1];
    if (!bottle || this.blockedText(bottle)) return;
    event.preventDefault();
    this.tapBottle(bottle.id);
  }

  protected statusText() {
    const status = this.status();
    if (status) {
      return [status.key, ...(status.extras ?? [])]
        .map((key) => this.t(key, status.values))
        .join(' ');
    }
    return this.stepText();
  }
  /** What to tap next: a bottle, a spell, the second bottle. */
  protected stepText() {
    const round = this.round();
    const first = this.first();
    if (!first) return this.t(this.potion().once && !round.steps.length ? 'pickOnce' : 'pickFirst');
    if (round.op === null) return this.t('pickSpell', { n: first.value });
    return this.t('pickSecond', { n: first.value, op: this.sign(round.op) });
  }

  private focusBottles() {
    requestAnimationFrame(() => {
      const active = this.document.activeElement;
      if (active && active !== this.document.body && this.host.nativeElement.contains(active))
        if (!(active as HTMLButtonElement).disabled) return;
      this.host.nativeElement
        .querySelector<HTMLElement>('.bottle:not([disabled])')
        ?.focus({ preventScroll: true });
    });
  }

  private bottlesFor(potion: PotionPuzzle, firstId: number): FrameBottle[] {
    return potion.values.map((value, index) => ({ id: firstId + index, value }));
  }

  private fresh(): Round {
    const potions = createRound(this.stage());
    const bottles = this.bottlesFor(potions[0], 0);
    return {
      potions,
      index: 0,
      bottles,
      history: [],
      steps: [],
      picked: null,
      op: null,
      fizzles: 0,
      undos: 0,
      stars: [],
      clean: [],
      mended: null,
      score: 0,
      gain: 0,
      streak: 0,
      sparkle: 'none',
      phase: 'ready',
      nextId: bottles.length,
      mixes: 0,
      fizzleCount: 0,
      brews: 0,
    };
  }
}
