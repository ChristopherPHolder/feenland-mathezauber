import { type Random } from '../../core/random';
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
import { CoachDialog, Icon, NumberPad, RewardBurst, RewardBurstKind } from '@feenland/ui';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { saved } from '../../core/saved';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { ThreeStage, WorldLoader } from '../../shared/three/three-stage';
import { GardenDemo } from './garden-demo';
import { GardenFrame } from './garden-frame';
import { GUIDE_KEY, GUIDED_TIMES } from './garden-guide';
import { ALL_STONES } from './garden-layout';
import {
  blanks,
  colOf,
  createRound,
  FIREFLIES,
  firefliesLeft,
  GARDEN_PACES,
  GardenItem,
  GardenPace,
  gardenPosition,
  gardenStage,
  gardenStages,
  GOLDEN_STREAK,
  isMastered,
  nextBlank,
  paceRange,
  parseGardenPace,
  roundStars,
  rowOf,
  slipRule,
  TOTAL_STAGES,
  turnPoints,
  turnSeconds,
  wayTo,
  withRepeat,
} from './garden-math';
import { gardenText, GardenMessageKey } from './garden-messages';
import { GardenScene } from './garden-scene';
import { GardenScores } from './garden-scores';
import { GardenSounds } from './garden-sounds';
import { GardenStones } from './garden-stones';

type Phase = 'play' | 'solved' | 'complete';

interface Round {
  readonly items: readonly GardenItem[];
  /** Turns that count for stars: the round's own, without the shapes that came back. */
  readonly base: number;
  readonly index: number;
  readonly phase: Phase;
  /** Stones of this cut-out written right, in the order they were written. */
  readonly filled: readonly number[];
  /** The stone being written. */
  readonly selected: number | null;
  readonly typed: string;
  /** Wrong numbers on this cut-out. */
  readonly slips: number;
  /** Wrong numbers on the selected stone: from the second, the arrow shows the step. */
  readonly stoneSlips: number;
  /** The child picked a stone on this cut-out, so the halo moves on to the pad. */
  readonly touched: boolean;
  /** This turn is a missed shape coming back. */
  readonly repeat: boolean;
  readonly repeats: number;
  readonly help: GardenFrame['help'];
  readonly momo: number | null;
  /** The fireflies over this cut-out: none without a pace, here, or flown on. */
  readonly fireflies: 'none' | 'here' | 'gone';
  /** Fireflies caught with the cut-out just finished. */
  readonly caught: number;
  /** Fireflies caught this round. */
  readonly jar: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly golden: boolean;
  /** Cut-outs finished without a slip (repeats do not count). */
  readonly clean: number;
  /** Cut-outs finished, repeats included. */
  readonly done: number;
  readonly score: number;
  readonly gain: number;
  readonly badges: readonly string[];
  readonly hops: number;
  readonly wobbles: number;
  readonly solves: number;
}

interface Status {
  readonly key: GardenMessageKey;
  readonly values?: Record<string, string | number>;
  readonly extras?: readonly { key: GardenMessageKey; values?: Record<string, string | number> }[];
}

const PACE_KEY = 'feenland.garden-pace.v1';
/** Momo flips and the fireflies fly into the jar before the next cut-out. */
const SOLVE_DELAY = 2600;
/** How long a child may wait before the next thing to tap hops again. */
const IDLE_MS = 6000;

const ARROWS: Record<string, readonly [row: number, col: number]> = {
  ArrowRight: [0, 1],
  ArrowLeft: [0, -1],
  ArrowDown: [1, 0],
  ArrowUp: [-1, 0],
};

@Component({
  selector: 'app-garden',
  imports: [
    LevelWinnings,
    RouterLink,
    Icon,
    NumberPad,
    RewardBurst,
    CoachDialog,
    GameHeader,
    ThreeStage,
    GardenScene,
    GardenStones,
    GardenDemo,
  ],
  providers: [GameMusic, GardenSounds],
  templateUrl: './garden.html',
  styleUrls: ['./garden.css', './garden-play.css', './garden-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class Garden {
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(GardenSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(GardenScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  /** Swapped out by tests for a seeded source. */
  random: Random = Math.random;

  protected readonly total = TOTAL_STAGES;
  protected readonly stage = computed(
    () => gardenStage(this.params()?.get('id')) ?? gardenStage('garden-1')!,
  );
  protected readonly levelId = computed(() => `garden-${this.stage().stage}`);
  protected readonly position = computed(() => gardenPosition(this.stage()));
  protected readonly levelLinks = gardenStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `garden-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = gardenStages[this.position()];
    return next ? ['/adventure', `garden-${next.stage}`] : null;
  });

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = GARDEN_PACES;
  protected readonly pace = saved(PACE_KEY, parseGardenPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly flies = countdown(() => {
    this.round.update((round) => ({ ...round, fireflies: 'gone' }));
    this.status.set({ key: 'firefliesGone' });
  });
  /** Fireflies still hovering over the cut-out. */
  protected readonly hovering = computed(() =>
    this.round().fireflies === 'here' ? firefliesLeft(this.flies.share()) : 0,
  );
  protected readonly fireflySlots = Array.from({ length: FIREFLIES }, (_, index) => index + 1);
  protected readonly status = signal<Status | null>(null);
  protected readonly newBest = signal(false);
  protected readonly coaching = signal(false);
  private readonly guidedTimes = guideCounter(GUIDE_KEY);
  protected readonly guided = signal(this.guidedTimes.count() < GUIDED_TIMES);
  protected readonly idle = signal(false);
  protected readonly guide = computed(
    () => this.playing() && !this.coaching() && (this.guided() || this.idle()),
  );
  /** A fresh cut-out: the stones to write wear the halo until one is picked or a digit typed. */
  protected readonly guideStones = computed(
    () => this.guide() && !this.round().touched && !this.round().typed,
  );
  protected readonly guidePad = computed(() => this.guide() && !this.guideStones());

  protected readonly item = computed(() => this.round().items[this.round().index]);
  protected readonly finale = computed(() => this.item().finale);
  protected readonly playing = computed(() => this.started() && this.round().phase === 'play');
  /** The numbers on show on this cut-out: the given ones and those written right. */
  protected readonly shown = computed(() => {
    const round = this.round();
    return round.phase === 'play' ? [...this.item().given, ...round.filled] : this.item().cells;
  });
  protected readonly blanksLeft = computed(() => this.item().cells.length - this.shown().length);
  protected readonly stars = computed(() => roundStars(this.round().clean, this.round().base));
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly starSlots = [1, 2, 3];
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);
  /** The lantern of every level: 0 unlit, 1–2 lit, 3 golden. */
  protected readonly lanterns = computed(() =>
    gardenStages.map((stage, index) => ({
      position: index + 1,
      stars: Math.min(3, this.scores.stars()[`garden-${stage.stage}`] ?? 0) as 0 | 1 | 2 | 3,
    })),
  );
  protected readonly lanternsLit = computed(
    () => this.lanterns().filter((lantern) => lantern.stars > 0).length,
  );
  protected readonly turnSlots = computed(() =>
    this.round().items.map((item, index) => ({ index, finale: item.finale })),
  );

  protected readonly frame = computed<GardenFrame>(() => {
    const round = this.round();
    const item = this.item();
    const complete = round.phase === 'complete';
    const before = round.items.slice(0, round.index).flatMap((past) => past.cells);
    return {
      turn: round.index,
      phase: round.phase,
      focus: complete ? ALL_STONES : item.cells,
      cells: complete ? [] : item.cells,
      shown: complete ? [] : this.shown(),
      lit: complete ? [...before, ...item.cells] : before,
      selected: round.phase === 'play' ? round.selected : null,
      typed: round.typed,
      momo: complete ? null : round.momo,
      help: round.phase === 'play' ? round.help : null,
      golden: round.golden,
      finale: !complete && item.finale,
      fireflies: !this.timed() || complete ? -1 : this.hovering(),
      jar: round.jar,
      lanterns: this.lanterns().map((lantern) => lantern.stars),
      hops: round.hops,
      wobbles: round.wobbles,
      solves: round.solves,
    };
  });
  protected readonly loadWorld: WorldLoader<GardenFrame> = () =>
    import('./garden-world').then((m) => m.GardenWorld);

  protected readonly turnName = computed(() => {
    const round = this.round();
    if (this.finale()) return this.t('finaleTurn');
    if (round.repeat) return this.t('repeatTurn');
    return this.t('turnCount', { n: round.index + 1, total: round.base });
  });
  /** A stone's accessible name: its number when shown, else where it lies from a known one. */
  protected readonly stoneName = computed(() => {
    const known = this.shown();
    return (stone: number, blank: boolean) => {
      if (!blank) return this.t('stoneShown', { n: stone });
      const way = wayTo(stone, known);
      return way
        ? this.t(`stone_${way.link}` as GardenMessageKey, { n: way.from })
        : this.t('stone_apart');
    };
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'solved') return null;
    const clean = round.slips === 0;
    const kind: RewardBurstKind = this.finale() ? 'big' : round.golden ? 'golden' : 'plain';
    const cheer: GardenMessageKey = this.finale()
      ? 'rewardFinale'
      : round.golden
        ? 'rewardGolden'
        : clean
          ? 'rewardClean'
          : 'rewardDone';
    return {
      kind,
      cheer: this.t(cheer),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
      badges: round.badges,
    };
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  /** Fireflies hovering at the last look, so each one leaving is heard once. */
  private lastHovering = 0;

  constructor() {
    // The last firefly: the tune hurries.
    this.music.follow(this.flies, { hurry: (total) => total / FIREFLIES });
    effect(() => {
      if (this.started()) this.p.explore('tens');
      // The level picker: the garden tune, calm.
      else untracked(() => this.music.play('garden', 0));
    });
    effect(() => {
      const hovering = this.hovering();
      const playing = this.playing();
      untracked(() => {
        if (playing && hovering < this.lastHovering) this.sounds.play('away');
        this.lastHovering = hovering;
      });
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: GardenMessageKey, values: Record<string, string | number> = {}) {
    return gardenText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `garden${stage}` as MessageKey;
  }
  protected paceSeconds(pace: GardenPace) {
    const [low, high] = paceRange(pace, this.stage());
    return low === high ? this.i.format(low) : `${this.i.format(low)}–${this.i.format(high)}`;
  }
  protected lanternName(lantern: { position: number; stars: number }) {
    return this.t(
      lantern.stars === 3 ? 'lanternGold' : lantern.stars ? 'lanternLit' : 'lanternOff',
      { n: lantern.position },
    );
  }

  protected selectPace(pace: GardenPace) {
    this.pace.set(pace);
    if (!this.started()) return;
    if (pace === 'off') {
      this.flies.clear();
      if (this.round().fireflies === 'here')
        this.round.update((round) => ({ ...round, fireflies: 'none' }));
    }
  }

  protected play() {
    this.stopTimers();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.started.set(true);
    this.music.play('garden', 1);
    this.sounds.play('start');
    this.beginTurn();
  }

  private beginTurn() {
    const item = this.item();
    this.mood();
    this.status.set({
      key: 'sceneStart',
      values: { count: item.cells.length, n: item.given[0] },
    });
    this.startFlies();
    if (this.round().golden && this.round().index > 0) this.sounds.play('golden');
    if (item.finale) this.sounds.play('finale', 0, 0.3);
    this.armIdle();
    this.focusSelected();
  }

  // ---- Writing the stones ------------------------------------------------------------------

  /** A tap on a blank stone: it is the one being written now. */
  protected select(stone: number) {
    if (!this.playing()) return;
    const round = this.round();
    if (this.shown().includes(stone) || !this.item().cells.includes(stone)) return;
    this.armIdle();
    if (stone === round.selected) {
      this.round.set({ ...round, touched: true });
      return;
    }
    this.round.set({
      ...round,
      selected: stone,
      typed: '',
      stoneSlips: 0,
      help: null,
      touched: true,
    });
    this.sounds.play('select');
  }

  protected typeDigit(digit: number) {
    if (!this.playing() || this.round().selected === null) return;
    this.sounds.play('key');
    this.armIdle();
    this.round.update((round) =>
      round.typed.length >= 3
        ? round
        : { ...round, typed: (round.typed + digit).replace(/^0+(?=\d)/, '') },
    );
  }

  protected eraseDigit() {
    if (!this.playing()) return;
    this.round.update((round) => ({ ...round, typed: round.typed.slice(0, -1) }));
  }

  protected submit() {
    if (!this.playing()) return;
    const round = this.round();
    if (round.selected === null || !round.typed) return;
    const typed = Number(round.typed);
    if (typed === round.selected) this.fill(round.selected);
    else this.miss(round.selected, typed);
  }

  /** The right number: the stone keeps it, Momo hops onto it, the next blank is up. */
  private fill(stone: number) {
    const round = this.round();
    const filled = [...round.filled, stone];
    const next = nextBlank(this.item(), filled);
    this.round.set({
      ...round,
      filled,
      selected: next,
      typed: '',
      stoneSlips: 0,
      help: null,
      momo: stone,
      hops: round.hops + 1,
    });
    this.sounds.play('hop', filled.length);
    if (next === null) {
      this.solve();
      return;
    }
    this.status.set({ key: 'hopRight' });
    this.armIdle();
  }

  /** A wrong number: the stone wobbles and the status names the rule, never the number. */
  private miss(stone: number, typed: number) {
    const round = this.round();
    const known = this.shown();
    const queued =
      round.slips === 0 && !round.repeat
        ? withRepeat(this.stage(), round.items, round.index, round.repeats, this.random)
        : null;
    const stoneSlips = round.stoneSlips + 1;
    const way = stoneSlips >= 2 ? wayTo(stone, known) : null;
    this.round.set({
      ...round,
      items: queued ?? round.items,
      repeats: round.repeats + (queued ? 1 : 0),
      slips: round.slips + 1,
      stoneSlips,
      typed: '',
      streak: 0,
      golden: false,
      help: way ? { from: way.from, to: stone, link: way.link } : null,
      wobbles: round.wobbles + 1,
    });
    this.status.set({
      key: `slip_${slipRule(stone, typed, known)}` as GardenMessageKey,
      extras: queued ? [{ key: 'comeBack' }] : [],
    });
    this.sounds.play('slip');
    this.mood();
    this.armIdle();
  }

  private solve() {
    const round = this.round();
    const item = this.item();
    const caught =
      round.repeat || round.fireflies !== 'here' ? 0 : firefliesLeft(this.flies.share());
    this.flies.stop();
    this.stopIdle();
    this.guided.set(this.guidedTimes.add() < GUIDED_TIMES);
    const clean = round.slips === 0;
    const gain = turnPoints({
      clean,
      fireflies: caught,
      golden: round.golden,
      finale: item.finale,
      repeat: round.repeat,
    });
    const streak = round.repeat ? round.streak : clean ? round.streak + 1 : 0;
    const badges = [
      ...(clean && !round.repeat ? [this.t('badgeClean')] : []),
      ...(caught ? [this.t('badgeFireflies', { n: caught })] : []),
    ];
    this.round.set({
      ...round,
      phase: 'solved',
      selected: null,
      typed: '',
      help: null,
      fireflies: round.fireflies === 'here' ? 'none' : round.fireflies,
      caught,
      jar: round.jar + caught,
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      clean: round.clean + (clean && !round.repeat ? 1 : 0),
      done: round.done + 1,
      score: round.score + gain,
      gain,
      badges,
      solves: round.solves + 1,
    });
    this.status.set({
      key: 'solved',
      extras: [
        ...(clean && !round.repeat ? [{ key: 'cleanBonus' as const }] : []),
        ...(caught ? [{ key: 'fireflyBonus' as const, values: { n: caught } }] : []),
        ...(streak === GOLDEN_STREAK && !round.golden ? [{ key: 'goldenStart' as const }] : []),
      ],
    });
    this.sounds.play('solve', streak, 0.25);
    for (let n = 0; n < caught; n++) this.sounds.play('firefly', n, 0.7 + n * 0.18);
    this.mood();
    this.timer = setTimeout(() => this.advance(), SOLVE_DELAY);
  }

  /** Moves on to the next cut-out now instead of waiting. */
  protected advance() {
    clearTimeout(this.timer);
    const round = this.round();
    if (round.phase !== 'solved') return;
    if (round.index + 1 < round.items.length) {
      this.round.set(this.turnState(round, round.index + 1));
      this.beginTurn();
      return;
    }
    this.finish(round);
  }

  private finish(round: Round) {
    this.round.set({ ...round, phase: 'complete', momo: null });
    this.levelCompletion.record();
    this.newBest.set(this.scores.record(this.levelId(), round.score, this.stars(), round.jar));
    const fanfare = this.music.win(this.stars());
    if (this.newBest()) this.sounds.play('best', 0, fanfare / 1000 + 0.2);
    this.status.set(null);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- The fireflies -----------------------------------------------------------------------

  private startFlies() {
    const seconds = turnSeconds(this.pace(), blanks(this.item()).length);
    this.lastHovering = seconds ? FIREFLIES : 0;
    this.round.update((round) => ({ ...round, fireflies: seconds ? 'here' : 'none' }));
    this.flies.start(seconds);
  }

  /** The band plays everything in moonlight and for the moon piece. */
  private mood() {
    const round = this.round();
    if (round.phase === 'complete') return;
    this.music.intensity(round.streak >= GOLDEN_STREAK || this.finale() ? 2 : 1);
  }

  private stopTimers() {
    this.stopIdle();
    clearTimeout(this.timer);
    this.flies.stop();
  }

  /** Digits type on the pad, Enter checks, the arrow keys walk between the blank stones. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!this.started() || this.coaching()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('textarea, select, input')) return;
    if (this.round().phase === 'solved') {
      if (event.key === 'Enter' && !event.repeat && !target?.closest('button, a')) {
        event.preventDefault();
        this.advance();
      }
      return;
    }
    if (!this.playing()) return;
    if (event.key in ARROWS) {
      event.preventDefault();
      this.walk(...ARROWS[event.key]);
      return;
    }
    if (event.repeat) return;
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      this.typeDigit(Number(event.key));
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      this.eraseDigit();
    } else if (event.key === 'Enter' && !target?.closest('ui-number-pad button, .help, a')) {
      event.preventDefault();
      this.submit();
    }
  }

  /** The nearest blank stone in the arrow's direction becomes the one being written. */
  private walk(dRow: number, dCol: number) {
    const round = this.round();
    const from = round.selected;
    if (from === null) return;
    const shown = this.shown();
    const ahead = this.item()
      .cells.filter((stone) => stone !== from && !shown.includes(stone))
      .map((stone) => {
        const rows = rowOf(stone) - rowOf(from);
        const cols = colOf(stone) - colOf(from);
        const along = rows * dRow + cols * dCol;
        const across = Math.abs(rows * dCol) + Math.abs(cols * dRow);
        return { stone, along, across };
      })
      .filter((step) => step.along > 0)
      .sort((a, b) => a.along + 2 * a.across - (b.along + 2 * b.across));
    if (!ahead.length) return;
    this.select(ahead[0].stone);
    this.focusSelected();
  }

  protected openHelp() {
    if (this.coaching()) return;
    this.stopIdle();
    this.flies.hold('coach');
    this.music.pause();
    this.coaching.set(true);
  }

  protected closeHelp() {
    this.coaching.set(false);
    this.music.resume();
    this.flies.release('coach');
    if (this.round().phase !== 'play') return;
    this.armIdle();
    this.focusSelected();
  }

  private armIdle() {
    this.stopIdle();
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  private stopIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
  }

  protected statusText() {
    const status = this.status();
    if (!status) return '';
    return [
      this.t(status.key, status.values),
      ...(status.extras ?? []).map((extra) => this.t(extra.key, extra.values)),
    ].join(' ');
  }

  /** Keyboard focus goes to the stone being written, so the arrow keys start from it. */
  private focusSelected() {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('.stone-target[aria-pressed="true"], ui-number-pad .key')
        ?.focus({ preventScroll: true }),
    );
  }

  private turnState(round: Round, index: number): Round {
    const item = round.items[index];
    return {
      ...round,
      index,
      phase: 'play',
      filled: [],
      selected: nextBlank(item, []),
      typed: '',
      slips: 0,
      stoneSlips: 0,
      touched: false,
      repeat: index >= round.base - 1 && index < round.items.length - 1,
      help: null,
      momo: item.given[0],
      fireflies: 'none',
      caught: 0,
      golden: round.streak >= GOLDEN_STREAK,
      gain: 0,
      badges: [],
    };
  }

  private fresh(): Round {
    const items = createRound(this.stage(), this.random);
    const base: Round = {
      items,
      base: items.length,
      index: 0,
      phase: 'play',
      filled: [],
      selected: null,
      typed: '',
      slips: 0,
      stoneSlips: 0,
      touched: false,
      repeat: false,
      repeats: 0,
      help: null,
      momo: null,
      fireflies: 'none',
      caught: 0,
      jar: 0,
      streak: 0,
      bestStreak: 0,
      golden: false,
      clean: 0,
      done: 0,
      score: 0,
      gain: 0,
      badges: [],
      hops: 0,
      wobbles: 0,
      solves: 0,
    };
    return this.turnState(base, 0);
  }
}
