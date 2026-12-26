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
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { CoachDialog, Icon, LevelRow, PaceChooser, PlayBar, TimeTrack } from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { LockDemo } from './lock-demo';
import { LockDial } from './lock-dial';
import { LockFrame } from './lock-frame';
import { lockText, LockMessageKey } from './lock-messages';
import { LockReward, RewardKind } from './lock-reward';
import {
  canReach,
  cast,
  chestCoins,
  encoreSlot,
  openedCleanly,
  createRound,
  FEVER_STREAK,
  hourglassSeconds,
  isMastered,
  LOCK_PACES,
  lockKeys,
  LockPace,
  LockPuzzle,
  lockPosition,
  lockStage,
  lockStages,
  parseLockPace,
  PlanEnd,
  runPlan,
  scrollSize,
  ROUND_LENGTH,
  roundStars,
  Spell,
  spellText,
  TOTAL_STAGES,
  unsplittable,
} from './lock-puzzles';
import { LockScores } from './lock-scores';
import { LockSounds } from './lock-sounds';
import { saved } from '../../core/saved';
import { TREASURE_MUSIC } from './treasure-music';

interface Round {
  readonly locks: readonly LockPuzzle[];
  /** The chest being opened, which is also its slot in the HUD. */
  readonly index: number;
  /** Locks played so far, a replayed one included: the 3D dial resets on every new turn. */
  readonly turn: number;
  /** This lock was opened with missing keys before and is back for a second try. */
  readonly encore: boolean;
  /** A round brings back at most one lock. */
  readonly encoreUsed: boolean;
  readonly value: number;
  /** Every hop cast on this lock, thorns included: this is what the keys count. */
  readonly hops: readonly Spell[];
  /** The hops since the start number, as the trail under the dial shows them. */
  readonly trail: readonly Spell[];
  /** Golden keys won per chest, in chest order; a second try keeps the better count. */
  readonly keys: readonly number[];
  /** Whether each chest opened cleanly the first time it came up (see `openedCleanly`). */
  readonly clean: readonly boolean[];
  /** Keys the last opened lock won, for the reward card. */
  readonly won: number;
  /** Keys the chest had before this second try, when the try won some back; else null. */
  readonly wonBack: number | null;
  /** Planning levels: the spells on the scroll, waiting to be cast. */
  readonly plan: readonly Spell[];
  /** Planning levels: casts of this lock that missed the keyhole. Each one costs a key. */
  readonly misses: number;
  /** The numbers Pip landed on in the last cast, for the trail. */
  readonly landings: readonly number[];
  /** Planning levels: after a couple of misses the child chose to hop one spell at a time. */
  readonly stepByStep: boolean;
  readonly score: number;
  /** Coins the last opened chest paid, for the reward card. */
  readonly gain: number;
  readonly streak: number;
  readonly gemTaken: boolean;
  readonly crystal: 'none' | 'shining' | 'faded';
  readonly phase: 'ready' | 'bouncing' | 'casting' | 'opened' | 'complete';
  readonly pricks: number;
  readonly gems: number;
  readonly hopCount: number;
}

type Status =
  | 'ready'
  | 'keyLost'
  | 'restarted'
  | 'thorn'
  | 'gem'
  | 'sand'
  | 'fever'
  | 'opened'
  | 'encore'
  | 'plan'
  | 'casting'
  | PlanMiss;
type PlanMiss = `miss-${Exclude<PlanEnd, 'open'>}`;

const PACE_KEY = 'feenland.treasure-lock-pace.v1';
const BOUNCE_DELAY = 480;
const OPEN_DELAY = 2600;
/** Pip hops a cast plan one spell at a time, this far apart. */
export const CAST_STEP = 560;
/** After this many plans that missed, the child may hop one spell at a time instead. */
const STEP_BY_STEP_AFTER = 2;
/** The hourglass's last seconds, when the band hurries and the clock ticks. */
const HURRY_SECONDS = 3;

@Component({
  selector: 'app-treasure-lock',
  imports: [
    OutsideBook,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    CoachDialog,
    GameHeader,
    ThreeStage,
    TimeTrack,
    LockDemo,
    LockDial,
    LockReward,
    PaceChooser,
    PlayBar,
  ],
  providers: [LockSounds, GameMusic],
  templateUrl: './treasure-lock.html',
  styleUrls: [
    './treasure-lock.css',
    // Before the play sheet, so its phone sizes still shrink the hop line.
    './treasure-lock-keys.css',
    './treasure-lock-play.css',
    './treasure-lock-plan.css',
    './treasure-lock-small.css',
  ],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class TreasureLock {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(LockSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(LockScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly roundLength = ROUND_LENGTH;
  protected readonly stage = computed(
    () => lockStage(this.params()?.get('id')) ?? lockStage('treasure-lock-1')!,
  );
  protected readonly levelId = computed(() => `treasure-lock-${this.stage().stage}`);
  /** The level's place in the list, which is the number the child sees. */
  protected readonly position = computed(() => lockPosition(this.stage()));
  protected readonly levelLinks = lockStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `treasure-lock-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = lockStages[this.position()];
    return next ? ['/adventure', `treasure-lock-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = LOCK_PACES;
  protected readonly pace = saved(PACE_KEY, parseLockPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly sand = countdown(() => {
    this.round.update((round) => ({ ...round, crystal: 'faded' }));
    this.status.set('sand');
    this.sounds.play('sand');
  });
  protected readonly secondsLeft = this.sand.secondsLeft;
  protected readonly status = signal<Status>('ready');
  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const keys = this.round().keys;
    const clean = this.round().clean;
    return {
      stars: roundStars(keys),
      mastered: isMastered(keys),
      ...roundCounts(clean.filter(Boolean).length, clean.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly newBest = signal(false);
  /** The "how to play" film over the game, from the ? button. */
  protected readonly coachOpen = signal(false);

  protected readonly lock = computed(() => {
    const round = this.round();
    return round.locks[Math.min(round.index, round.locks.length - 1)];
  });
  protected readonly big = computed(() => this.round().index === ROUND_LENGTH - 1);
  /**
   * On the planning levels the child puts spells on a scroll and casts them in one go, so the
   * route is worked out before Pip moves. After a couple of misses they may hop step by step.
   */
  protected readonly planning = computed(() => !!this.stage().plan && !this.round().stepByStep);
  protected readonly scrollSlots = computed(() =>
    Array.from({ length: scrollSize(this.lock().par) }, (_, index) => index),
  );
  protected readonly scrollFull = computed(
    () => this.round().plan.length >= scrollSize(this.lock().par),
  );
  protected readonly planText = computed(() => this.round().plan.map(spellText).join(' '));
  /** Missed plans have cost the keys a quick plan would win, so hopping is offered instead. */
  protected readonly offerStepByStep = computed(() => {
    const round = this.round();
    return this.planning() && round.phase === 'ready' && round.misses >= STEP_BY_STEP_AFTER;
  });
  /** How much sand is left in the hourglass, from 1 down to 0. */
  protected readonly sandShare = this.sand.share;
  protected readonly fever = computed(() => this.round().streak >= FEVER_STREAK);
  protected readonly chests = Array.from({ length: ROUND_LENGTH }, (_, index) => index);
  protected readonly keySlots = [1, 2, 3];
  /** Keys this chest gives if it opens now: fewer hops, and no missed plans, keep all three. */
  protected readonly keysNow = computed(() => {
    const round = this.round();
    // While a plan is written every spell on the scroll counts; once cast, only the spells Pip
    // actually hopped (a plan stops at the keyhole), so the keys agree with what the chest pays.
    const composing = this.planning() && round.phase === 'ready';
    const hops = composing ? round.plan.length : round.hops.length;
    return lockKeys(hops, this.lock().par, round.misses);
  });
  /** One dot per hop that still wins a second or third key; later hops show as "+n". */
  protected readonly hopDots = computed(() =>
    Array.from({ length: this.lock().par + 2 }, (_, index) => index),
  );
  protected readonly extraHops = computed(() =>
    Math.max(0, this.round().hops.length - (this.lock().par + 2)),
  );
  protected readonly stars = computed(() => roundStars(this.round().keys));
  protected readonly keysWon = computed(() => this.round().keys.reduce((sum, n) => sum + n, 0));
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  /** Pip sits on a number the lock's ÷ spell cannot split: say why it is greyed out. */
  protected readonly halveNote = computed(() => {
    const round = this.round();
    const spell = this.lock().spells.find((item) => unsplittable(round.value, item));
    return spell && round.phase === 'ready' && !this.planning()
      ? { spell, text: this.unevenText(round.value, spell) }
      : null;
  });
  /**
   * Pip has hopped where no spell gets it to the keyhole any more: past it with only + spells,
   * or 1 short with +2 as the smallest hop. Only "Back to the start" helps then, and the child
   * is told so, without being told which hops would have worked.
   */
  protected readonly stuck = computed(() => {
    const round = this.round();
    return round.phase === 'ready' && !this.planning() && !canReach(this.lock(), round.value);
  });
  /** After a few extra hops Pip reminds the child of the level's trick, never of the answer. */
  protected readonly showHint = computed(() => {
    const round = this.round();
    if (round.phase !== 'ready' || this.stuck()) return false;
    // A lost key or a restart is news first: the trick comes back with the next hop.
    if (this.status() === 'keyLost' || this.status() === 'restarted') return false;
    // A planner hears the trick once a plan has missed and they are changing it.
    if (this.planning()) return round.misses > 0 && this.status() === 'plan';
    return round.hops.length >= this.lock().par + 2;
  });
  /** What the reward card over the dial shows while a chest stands open. */
  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'opened') return null;
    const keys = round.won;
    const back = round.wonBack;
    const kind: RewardKind = this.big()
      ? 'big'
      : this.status() === 'fever'
        ? 'fever'
        : keys === 3
          ? 'perfect'
          : 'opened';
    const cheers = {
      big: 'rewardBig',
      fever: 'rewardFever',
      perfect: 'rewardPerfect',
      opened: 'rewardOpened',
    } as const;
    return {
      kind,
      keys,
      before: back,
      cheer: this.t(back === null ? cheers[kind] : 'rewardWonBack'),
      coins: this.t('rewardCoins', { n: this.i.format(round.gain) }),
    };
  });
  protected readonly pathText = computed(() =>
    [this.lock().start, ...this.round().trail.map(spellText)].join(' '),
  );
  /**
   * After a plan missed: where it took Pip, number by number, so the child sees what each of
   * their own spells did. It never shows a way that works.
   */
  protected readonly missPath = computed(() =>
    this.status().startsWith('miss-')
      ? [this.lock().start, ...this.round().landings].join(' → ')
      : '',
  );
  protected readonly frame = computed<LockFrame>(() => {
    const round = this.round();
    const lock = this.lock();
    return {
      lock: round.turn,
      max: lock.max,
      start: lock.start,
      target: lock.target,
      value: round.value,
      thorns: lock.thorns,
      gem: round.gemTaken ? null : lock.gem,
      opened: round.phase === 'opened' || round.phase === 'complete',
      big: this.big(),
      fever: this.fever(),
      crystal: round.crystal,
      time:
        this.timed() && round.crystal !== 'none' && round.phase !== 'complete'
          ? round.crystal === 'faded'
            ? 0
            : this.sand.share()
          : null,
      hops: round.hopCount,
      pricks: round.pricks,
      gems: round.gems,
    };
  });
  protected readonly loadWorld = earlyWorld<LockFrame>(() =>
    import('./lock-world').then((m) => m.LockWorld),
  );

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    // The last seconds of sand: the band hurries and the clock ticks.
    this.music.follow(this.sand, {
      hurry: () => HURRY_SECONDS,
      ticks: HURRY_SECONDS,
      tick: (seconds) => this.music.tick(seconds === 1),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    // The level list plays the jungle tune calmly; the drums join when the hunt starts.
    effect(() => {
      this.stage();
      untracked(() => this.music.play(TREASURE_MUSIC, 0));
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected t(key: LockMessageKey, values: Record<string, string | number> = {}) {
    return lockText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `lock${stage}` as MessageKey;
  }
  protected spellText = spellText;
  protected canCast(spell: Spell) {
    // A plan is only checked when it is cast: greying a spell out would tell where Pip is.
    if (this.planning()) return true;
    return cast(this.round().value, spell, this.lock().max) !== null;
  }
  /** Why a spell is greyed out, for its tooltip. */
  protected blockedText(spell: Spell) {
    if (this.canCast(spell)) return '';
    const value = this.round().value;
    return unsplittable(value, spell) ? this.unevenText(value, spell) : this.t('tooFar');
  }
  private unevenText(n: number, spell: Spell) {
    return spell.n === 2
      ? this.t('cannotHalve', { n })
      : this.t('cannotShare', { n, parts: spell.n });
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: this.paceSeconds(option.id) }),
    })),
  );

  protected paceSeconds(pace: LockPace) {
    return hourglassSeconds(pace, Math.round((this.stage().par[0] + this.stage().par[1]) / 2));
  }

  protected selectPace(pace: LockPace) {
    this.pace.set(pace);
    if (!this.started()) return;
    if (pace === 'off') {
      this.sand.clear();
      if (this.round().crystal === 'shining') this.round.update((r) => ({ ...r, crystal: 'none' }));
    }
  }

  protected play() {
    this.chain.reset();
    clearTimeout(this.timer);
    this.sand.stop();
    this.round.set(this.fresh());
    this.status.set('ready');
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.started.set(true);
    this.music.play(TREASURE_MUSIC, 1);
    this.sounds.play('start');
    this.startSand();
    this.focusSpells();
  }

  protected hop(spell: Spell) {
    const round = this.round();
    if (!this.started() || round.phase !== 'ready') return;
    const next = cast(round.value, spell, this.lock().max);
    if (next === null) return;
    const lock = this.lock();
    const hops = [...round.hops, spell];
    if (lock.thorns.includes(next)) {
      // Pip lands on the thorn, says ouch and hops back to where it was.
      this.round.set({
        ...round,
        value: next,
        hops,
        phase: 'bouncing',
        hopCount: round.hopCount + 1,
        pricks: round.pricks + 1,
      });
      this.status.set('thorn');
      this.sounds.play('thorn');
      this.timer = setTimeout(() => {
        this.round.update((r) => ({ ...r, value: round.value, phase: 'ready' }));
      }, BOUNCE_DELAY);
      return;
    }
    const gem = !round.gemTaken && lock.gem === next;
    const updated: Round = {
      ...round,
      value: next,
      hops,
      trail: [...round.trail, spell],
      hopCount: round.hopCount + 1,
      gemTaken: round.gemTaken || gem,
      gems: round.gems + (gem ? 1 : 0),
    };
    if (next === lock.target) {
      this.open(updated);
      return;
    }
    this.round.set(updated);
    const keyLost = lockKeys(hops.length, lock.par) < lockKeys(round.hops.length, lock.par);
    this.status.set(gem ? 'gem' : keyLost ? 'keyLost' : 'ready');
    this.sounds.play(gem ? 'gem' : 'hop');
  }

  /** Puts a spell at the end of the scroll; Pip flies back to the start for the next cast. */
  protected addSpell(spell: Spell) {
    const round = this.round();
    if (!this.started() || !this.planning() || round.phase !== 'ready' || this.scrollFull()) return;
    const home = round.value === this.lock().start;
    this.round.set({
      ...round,
      plan: [...round.plan, spell],
      value: this.lock().start,
      hopCount: round.hopCount + (home ? 0 : 1),
    });
    this.status.set('plan');
    this.sounds.play('hop');
  }

  /** Takes one spell off the scroll; without an index, the last one. */
  protected removeSpell(index = this.round().plan.length - 1) {
    const round = this.round();
    if (!this.planning() || round.phase !== 'ready' || index < 0) return;
    const plan = round.plan.filter((_, at) => at !== index);
    if (plan.length === round.plan.length) return;
    const home = round.value === this.lock().start;
    this.round.set({
      ...round,
      plan,
      value: this.lock().start,
      hopCount: round.hopCount + (home ? 0 : 1),
    });
    this.status.set('plan');
  }

  /** Taps a spell on the scroll: it comes off, and focus stays on the scroll or the spells. */
  protected tapScroll(index: number) {
    this.removeSpell(index);
    requestAnimationFrame(() => {
      const slots = this.host.nativeElement.querySelectorAll<HTMLElement>('.scroll-spell');
      (slots[Math.min(index, slots.length - 1)] ?? this.firstSpell())?.focus({
        preventScroll: true,
      });
    });
  }

  /** Pip hops the whole plan from the start, one spell after another. */
  protected castPlan() {
    const round = this.round();
    if (!this.started() || !this.planning() || round.phase !== 'ready' || !round.plan.length)
      return;
    const lock = this.lock();
    const run = runPlan(lock, round.plan);
    this.round.set({
      ...round,
      value: lock.start,
      hops: run.cast,
      trail: [],
      landings: [],
      phase: 'casting',
      hopCount: round.hopCount + (round.value === lock.start ? 0 : 1),
    });
    this.status.set('casting');
    this.sounds.play('start');
    this.castStep(run.landings, run.end, 0);
  }

  private castStep(landings: readonly number[], end: PlanEnd, at: number) {
    this.timer = setTimeout(() => {
      const round = this.round();
      const lock = this.lock();
      if (at >= landings.length) {
        this.missed(end);
        return;
      }
      const next = landings[at];
      const thorn = end === 'thorn' && at === landings.length - 1;
      const gem = !thorn && !round.gemTaken && lock.gem === next;
      const updated: Round = {
        ...round,
        value: next,
        landings: [...round.landings, next],
        trail: thorn ? round.trail : [...round.trail, round.hops[at]],
        hopCount: round.hopCount + 1,
        pricks: round.pricks + (thorn ? 1 : 0),
        gemTaken: round.gemTaken || gem,
        gems: round.gems + (gem ? 1 : 0),
      };
      if (end === 'open' && at === landings.length - 1) {
        this.open(updated);
        return;
      }
      this.round.set(updated);
      this.sounds.play(thorn ? 'thorn' : gem ? 'gem' : 'hop');
      if (thorn) {
        // Pip says ouch and hops back to where it was before the thorn.
        this.timer = setTimeout(() => {
          this.round.update((r) => ({ ...r, value: landings[at - 1] ?? lock.start }));
          this.missed(end);
        }, BOUNCE_DELAY);
        return;
      }
      this.castStep(landings, end, at + 1);
    }, CAST_STEP);
  }

  /** A plan that ended away from the keyhole: Pip stays where it got to, the scroll stays. */
  private missed(end: PlanEnd) {
    if (end === 'open') return;
    this.round.update((round) => ({ ...round, phase: 'ready', misses: round.misses + 1 }));
    this.status.set(`miss-${end}`);
    this.sounds.play('thorn');
  }

  /** After missed plans: this lock is hopped one spell at a time, for one key. */
  protected hopStepByStep() {
    if (!this.offerStepByStep()) return;
    this.round.update((round) => ({
      ...round,
      stepByStep: true,
      plan: [],
      hops: [],
      trail: [],
      landings: [],
      value: this.lock().start,
      hopCount: round.hopCount + 1,
    }));
    this.status.set('ready');
    this.focusSpells();
  }

  /** The "how to play" film stops the hourglass and the band while it is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    this.sand.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.sand.release('coach');
    this.music.resume();
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>('.help')?.focus({ preventScroll: true }),
    );
  }

  protected restart() {
    const round = this.round();
    if (round.phase !== 'ready' || round.value === this.lock().start) return;
    this.round.set({ ...round, value: this.lock().start, trail: [], hopCount: round.hopCount + 1 });
    // The hops made so far still count, and the child is told so.
    this.status.set('restarted');
  }

  private open(round: Round) {
    this.sand.stop();
    const lock = this.lock();
    const stars = lockKeys(round.hops.length, lock.par, round.misses);
    const streak = stars === 3 ? round.streak + 1 : 0;
    // A second try keeps whichever count of keys is better for that chest.
    const before = round.encore ? round.keys[round.index] : null;
    const keys = round.encore
      ? round.keys.map((won, slot) => (slot === round.index ? Math.max(won, stars) : won))
      : [...round.keys, stars];
    const crystal = round.crystal === 'shining';
    const coins =
      chestCoins({
        stars,
        gem: round.gemTaken,
        crystal,
        streak,
        big: this.big(),
      }) + this.chain.add(crystal);
    this.round.set({
      ...round,
      keys,
      clean: round.encore
        ? round.clean
        : [...round.clean, openedCleanly(round.hops.length, lock.par, round.misses)],
      won: stars,
      wonBack: before !== null && stars > before ? before : null,
      phase: 'opened',
      streak,
      score: round.score + coins,
      gain: coins,
    });
    this.followBand();
    this.status.set(streak === FEVER_STREAK ? 'fever' : 'opened');
    this.sounds.reward(streak === FEVER_STREAK ? 'fever' : stars === 3 ? 'perfect' : 'open', stars);
    this.timer = setTimeout(() => this.advance(), OPEN_DELAY);
  }

  /** Moves on to the next chest now instead of waiting. */
  protected advance() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'opened') return;
    // Before the big chest, the lock that cost the most keys comes back once.
    const again =
      !round.encoreUsed && round.keys.length === ROUND_LENGTH - 1 ? encoreSlot(round.keys) : null;
    const index = again ?? round.keys.length;
    if (index < ROUND_LENGTH) {
      this.round.set({
        ...round,
        index,
        turn: round.turn + 1,
        encore: again !== null,
        encoreUsed: round.encoreUsed || again !== null,
        value: round.locks[index].start,
        hops: [],
        trail: [],
        plan: [],
        misses: 0,
        landings: [],
        stepByStep: false,
        wonBack: null,
        gemTaken: false,
        crystal: 'none',
        phase: 'ready',
      });
      this.status.set(again === null ? 'ready' : 'encore');
      this.followBand();
      this.startSand();
      this.focusSpells();
      return;
    }
    this.round.set({ ...round, phase: 'complete' });
    this.levelCompletion.record();
    this.newBest.set(this.scores.record(this.levelId(), round.score));
    // The winner's fanfare by stars, with the treasure pouring out under it and a new best after.
    const ms = this.music.win(roundStars(round.keys));
    this.sounds.play('win', 0.9);
    if (this.newBest()) this.sounds.play('best', Math.min(ms, 2400) / 1000);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  private startSand() {
    const seconds = hourglassSeconds(this.pace(), this.lock().par);
    if (!seconds) return;
    this.round.update((round) => ({ ...round, crystal: 'shining' }));
    this.sand.start(seconds);
  }

  /** Everything plays for the big chest at the end and on a run of perfect chests. */
  private followBand() {
    const round = this.round();
    this.music.intensity(this.big() || round.streak >= FEVER_STREAK - 1 ? 2 : 1);
  }

  /**
   * Number keys 1–4 cast the spells in order; 0 sends Pip back to the start. On a planning level
   * they put the spells on the scroll instead, and Backspace takes the last one off.
   */
  protected onKey(event: KeyboardEvent) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || !this.started()) return;
    if (this.round().phase === 'complete' || this.coachOpen()) return;
    if (this.planning() && event.key === 'Backspace') {
      event.preventDefault();
      this.removeSpell();
      return;
    }
    if (event.key === '0') {
      if (this.planning()) return;
      event.preventDefault();
      this.restart();
      return;
    }
    const spell = this.lock().spells[Number(event.key) - 1];
    if (!spell) return;
    event.preventDefault();
    if (this.planning()) this.addSpell(spell);
    else this.hop(spell);
  }

  protected tapSpell(spell: Spell) {
    if (this.planning()) this.addSpell(spell);
    else this.hop(spell);
  }

  protected statusText() {
    const round = this.round();
    const lock = this.lock();
    switch (this.status()) {
      case 'thorn':
        return this.t('thorn');
      case 'gem':
        return this.t('gem');
      case 'keyLost':
        return this.t('keyLost');
      case 'restarted':
        return this.t('restarted');
      case 'sand':
        return this.t('sandOut');
      case 'encore':
        return this.t('encore');
      case 'plan':
        if (!round.plan.length) return this.t('planReady');
        return this.scrollFull()
          ? this.t('planFull', { plan: this.planText() })
          : this.t('planNow', { plan: this.planText() });
      case 'casting':
        return this.t('planCasting');
      case 'miss-short':
        return this.t('planShort', { target: lock.target });
      case 'miss-thorn':
        return this.t('planThorn', { n: round.landings.at(-1) ?? round.value });
      case 'miss-blocked': {
        const spell = round.plan[round.hops.length];
        return this.t('planBlocked', { spell: spell ? spellText(spell) : '', n: round.value });
      }
      case 'fever':
      case 'opened': {
        const hops = round.hops.length;
        const text =
          hops <= lock.par
            ? this.t('perfect', { n: hops })
            : this.t('opened', { n: hops, par: lock.par });
        const keys = round.keys[round.index];
        // Keys won back are the news: the card over the dial shows the hops and coins.
        if (round.wonBack !== null) {
          const back = this.t('wonBack', { n: keys });
          return this.status() === 'fever' ? `${back} ${this.t('fever')}` : back;
        }
        const better = round.encore ? ` ${this.t('encoreKeys', { n: keys })}` : '';
        return this.status() === 'fever' ? `${text} ${this.t('fever')}${better}` : text + better;
      }
      default:
        return this.t(this.planning() ? 'planReady' : 'ready');
    }
  }

  private focusSpells() {
    requestAnimationFrame(() => this.firstSpell()?.focus({ preventScroll: true }));
  }

  private firstSpell() {
    return this.host.nativeElement.querySelector<HTMLElement>('.spell:not([disabled])');
  }

  private fresh(): Round {
    const locks = createRound(this.stage());
    return {
      locks,
      index: 0,
      turn: 0,
      encore: false,
      encoreUsed: false,
      value: locks[0].start,
      hops: [],
      trail: [],
      keys: [],
      clean: [],
      won: 0,
      wonBack: null,
      plan: [],
      misses: 0,
      landings: [],
      stepByStep: false,
      score: 0,
      gain: 0,
      streak: 0,
      gemTaken: false,
      crystal: 'none',
      phase: 'ready',
      pricks: 0,
      gems: 0,
      hopCount: 0,
    };
  }
}
