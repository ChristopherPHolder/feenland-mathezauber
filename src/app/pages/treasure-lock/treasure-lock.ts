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
import { levelCompletion } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { Icon } from '@feenland/ui';
import { ThreeStage, WorldLoader } from '../../shared/three/three-stage';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { LockDial } from './lock-dial';
import { LockFrame } from './lock-frame';
import { lockText, LockMessageKey } from './lock-messages';
import { LockReward, RewardKind } from './lock-reward';
import {
  canReach,
  cast,
  chestCoins,
  encoreSlot,
  createRound,
  FEVER_STREAK,
  hourglassSeconds,
  isMastered,
  LOCK_PACES,
  LockPace,
  LockPuzzle,
  lockPosition,
  lockStage,
  lockStages,
  lockStars,
  parseLockPace,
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
  /** Keys the last opened lock won, for the reward card. */
  readonly won: number;
  readonly score: number;
  /** Coins the last opened chest paid, for the reward card. */
  readonly gain: number;
  readonly streak: number;
  readonly gemTaken: boolean;
  readonly crystal: 'none' | 'shining' | 'faded';
  readonly phase: 'ready' | 'bouncing' | 'opened' | 'complete';
  readonly pricks: number;
  readonly gems: number;
  readonly hopCount: number;
}

type Status = 'ready' | 'thorn' | 'gem' | 'sand' | 'fever' | 'opened' | 'encore';

const PACE_KEY = 'feenland.treasure-lock-pace.v1';
const BOUNCE_DELAY = 480;
const OPEN_DELAY = 2600;
/** The hourglass's last seconds, when the band hurries and the clock ticks. */
const HURRY_SECONDS = 3;

@Component({
  selector: 'app-treasure-lock',
  imports: [LevelWinnings, RouterLink, Icon, GameHeader, ThreeStage, LockDial, LockReward],
  providers: [LockSounds, GameMusic],
  templateUrl: './treasure-lock.html',
  styleUrls: ['./treasure-lock.css', './treasure-lock-play.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class TreasureLock {
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly hatchery = inject(HatcheryStore);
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
    return { stars: roundStars(keys), mastered: isMastered(keys) };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly newBest = signal(false);

  protected readonly lock = computed(() => {
    const round = this.round();
    return round.locks[Math.min(round.index, round.locks.length - 1)];
  });
  protected readonly big = computed(() => this.round().index === ROUND_LENGTH - 1);
  /** How much sand is left in the hourglass, from 1 down to 0. */
  protected readonly sandShare = computed(() => {
    const seconds = hourglassSeconds(this.pace(), this.lock().par);
    return seconds ? Math.min(1, this.sand.secondsLeft() / seconds) : 0;
  });
  protected readonly fever = computed(() => this.round().streak >= FEVER_STREAK);
  protected readonly chests = Array.from({ length: ROUND_LENGTH }, (_, index) => index);
  protected readonly keySlots = [1, 2, 3];
  protected readonly stars = computed(() => roundStars(this.round().keys));
  protected readonly keysWon = computed(() => this.round().keys.reduce((sum, n) => sum + n, 0));
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  /** Pip sits on an odd number and the lock has a halving spell: say why ÷2 is greyed out. */
  protected readonly halveNote = computed(() => {
    const round = this.round();
    const halving = this.lock().spells.find((spell) => unsplittable(round.value, spell));
    return halving && round.phase === 'ready' ? this.t('cannotHalve', { n: round.value }) : '';
  });
  /**
   * Pip has hopped where no spell gets it to the keyhole any more: past it with only + spells,
   * or 1 short with +2 as the smallest hop. Only "Back to the start" helps then, and the child
   * is told so, without being told which hops would have worked.
   */
  protected readonly stuck = computed(() => {
    const round = this.round();
    return round.phase === 'ready' && !canReach(this.lock(), round.value);
  });
  /** After a few extra hops Pip reminds the child of the level's trick, never of the answer. */
  protected readonly showHint = computed(() => {
    const round = this.round();
    return round.phase === 'ready' && !this.stuck() && round.hops.length >= this.lock().par + 2;
  });
  /** What the reward card over the dial shows while a chest stands open. */
  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'opened') return null;
    const keys = round.won;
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
      cheer: this.t(cheers[kind]),
      coins: this.t('rewardCoins', { n: this.i.format(round.gain) }),
    };
  });
  protected readonly pathText = computed(() =>
    [this.lock().start, ...this.round().trail.map(spellText)].join(' '),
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
      hops: round.hopCount,
      pricks: round.pricks,
      gems: round.gems,
    };
  });
  protected readonly loadWorld: WorldLoader<LockFrame> = () =>
    import('./lock-world').then((m) => m.LockWorld);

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
      untracked(() => this.music.play('treasure', 0));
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
    return cast(this.round().value, spell, this.lock().max) !== null;
  }
  /** Why a spell is greyed out, for its tooltip. */
  protected blockedText(spell: Spell) {
    if (this.canCast(spell)) return '';
    const value = this.round().value;
    return unsplittable(value, spell) ? this.t('cannotHalve', { n: value }) : this.t('tooFar');
  }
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
    clearTimeout(this.timer);
    this.sand.stop();
    this.round.set(this.fresh());
    this.status.set('ready');
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.started.set(true);
    this.music.play('treasure', 1);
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
    this.status.set(gem ? 'gem' : 'ready');
    this.sounds.play(gem ? 'gem' : 'hop');
  }

  protected restart() {
    const round = this.round();
    if (round.phase !== 'ready' || round.value === this.lock().start) return;
    this.round.set({ ...round, value: this.lock().start, trail: [], hopCount: round.hopCount + 1 });
    this.status.set('ready');
  }

  private open(round: Round) {
    this.sand.stop();
    const lock = this.lock();
    const stars = lockStars(round.hops.length, lock.par);
    const streak = stars === 3 ? round.streak + 1 : 0;
    // A second try keeps whichever count of keys is better for that chest.
    const keys = round.encore
      ? round.keys.map((won, slot) => (slot === round.index ? Math.max(won, stars) : won))
      : [...round.keys, stars];
    const crystal = round.crystal === 'shining';
    const coins = chestCoins({
      stars,
      gem: round.gemTaken,
      crystal,
      streak,
      big: this.big(),
    });
    this.round.set({
      ...round,
      phase: 'opened',
      keys,
      won: stars,
      streak,
      score: round.score + coins,
      gain: coins,
    });
    this.hatchery.warm();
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

  /** Number keys 1–4 cast the spells in order; 0 sends Pip back to the start. */
  protected onKey(event: KeyboardEvent) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || !this.started()) return;
    if (this.round().phase === 'complete') return;
    if (event.key === '0') {
      event.preventDefault();
      this.restart();
      return;
    }
    const spell = this.lock().spells[Number(event.key) - 1];
    if (!spell) return;
    event.preventDefault();
    this.hop(spell);
  }

  protected statusText() {
    const round = this.round();
    const lock = this.lock();
    switch (this.status()) {
      case 'thorn':
        return this.t('thorn');
      case 'gem':
        return this.t('gem');
      case 'sand':
        return this.t('sandOut');
      case 'encore':
        return this.t('encore');
      case 'fever':
      case 'opened': {
        const hops = round.hops.length;
        const text =
          hops <= lock.par
            ? this.t('perfect', { n: hops })
            : this.t('opened', { n: hops, par: lock.par });
        const better = round.encore
          ? ` ${this.t('encoreKeys', { n: round.keys[round.index] })}`
          : '';
        return this.status() === 'fever' ? `${text} ${this.t('fever')}${better}` : text + better;
      }
      default:
        return this.t('ready');
    }
  }

  private focusSpells() {
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>('.spell:not([disabled])')?.focus({
        preventScroll: true,
      }),
    );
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
      won: 0,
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
