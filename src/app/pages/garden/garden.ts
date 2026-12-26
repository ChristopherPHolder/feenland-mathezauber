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
import {
  CoachDialog,
  CollectionRow,
  Icon,
  LevelRow,
  NumberPad,
  PaceChooser,
  PlayBar,
  RewardBurst,
  RewardBurstKind,
  TimeTrack,
} from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import { guideCounter } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { saved } from '../../core/saved';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { GardenDemo, GardenDemoKind } from './garden-demo';
import { familySign } from './garden-families';
import { GardenFrame, RUN_HOP } from './garden-frame';
import { GUIDE_KEY, GUIDED_TIMES } from './garden-guide';
import { ALL_STONES } from './garden-layout';
import {
  colOf,
  createRound,
  familyLeft,
  findSlip,
  FIREFLIES,
  firefliesLeft,
  POINTS,
  GARDEN_PACES,
  GardenItem,
  GardenPace,
  GardenTrick,
  gardenPosition,
  gardenStage,
  gardenStages,
  GardenTask,
  goal,
  isClean,
  GOLDEN_STREAK,
  isMastered,
  litBy,
  nextBlank,
  onBoard,
  onWholeGarden,
  paceRange,
  parseGardenPace,
  pathTo,
  roundStars,
  rowOf,
  rulerStones,
  slipRule,
  stoneAt,
  TOTAL_STAGES,
  turnPoints,
  turnSeconds,
  turnWork,
  walkOf,
  Way,
  wayTo,
  wholeRule,
  withRepeat,
} from './garden-math';
import { gardenText, GardenMessageKey } from './garden-messages';
import { GardenScene } from './garden-scene';
import { GardenScores } from './garden-scores';
import { GardenSounds } from './garden-sounds';
import { GardenStones } from './garden-stones';
import { GARDEN_MUSIC } from './garden-music';

type Phase = 'play' | 'solved' | 'complete';

interface Round {
  readonly items: readonly GardenItem[];
  /** Turns that count for stars: the round's own, without the shapes that came back. */
  readonly base: number;
  readonly index: number;
  readonly phase: Phase;
  /** Stones of this cut-out written right, or of a family tapped, in the order they were. */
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
  /** On the whole garden: the stones tapped by mistake, which show their number until it ends. */
  readonly tapped: readonly number[];
  /** On the whole garden: the stone tapped last by mistake. */
  readonly poked: number | null;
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
  readonly runs: number;
}

interface Status {
  /** Said to screen readers only: what the scene shows at the start of a turn. */
  readonly quiet?: boolean;
  readonly key: GardenMessageKey;
  readonly values?: Record<string, string | number>;
  readonly extras?: readonly { key: GardenMessageKey; values?: Record<string, string | number> }[];
}

const PACE_KEY = 'feenland.garden-pace.v1';
/** Momo flips and the fireflies fly into the jar before the next cut-out. */
const SOLVE_DELAY = 2600;
/** How long a child may wait before the next thing to tap hops again. */
const IDLE_MS = 6000;

const WAY_SIGN: Record<Way, string> = { right: '→', left: '←', down: '↓', up: '↑' };
const TURN_NAME = {
  fill: 'turnCount',
  way: 'turnCountWay',
  find: 'turnCountFind',
  family: 'turnCountFamily',
} as const satisfies Record<GardenTask, GardenMessageKey>;
const REPEAT_NAME = {
  fill: 'repeatTurn',
  way: 'repeatWay',
  find: 'repeatFind',
  family: 'repeatFamily',
} as const satisfies Record<GardenTask, GardenMessageKey>;
const SOLVED = {
  fill: 'solved',
  way: 'solvedWay',
  find: 'solvedFind',
  family: 'solvedFamily',
} as const satisfies Record<GardenTask, GardenMessageKey>;
/** The levels whose twist has a film of its own. */
const TWISTS: Partial<Record<GardenTrick, GardenDemoKind>> = {
  gaps: 'gaps',
  back: 'back',
  sums: 'sums',
  trails: 'trail',
  twoRules: 'rules',
};
const ARROWS: Record<string, readonly [row: number, col: number]> = {
  ArrowRight: [0, 1],
  ArrowLeft: [0, -1],
  ArrowDown: [1, 0],
  ArrowUp: [-1, 0],
};

@Component({
  selector: 'app-garden',
  imports: [
    OutsideBook,
    CollectionRow,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    PaceChooser,
    PlayBar,
    NumberPad,
    RewardBurst,
    CoachDialog,
    GameHeader,
    ThreeStage,
    GardenScene,
    GardenStones,
    GardenDemo,
    TimeTrack,
  ],
  providers: [GameMusic, GardenSounds],
  templateUrl: './garden.html',
  styleUrls: ['./garden.css', './garden-play.css', './garden-turns.css', './garden-motion.css'],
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
    this.sounds.play('night', 0, 0.35);
    this.status.set({ key: 'firefliesGone' });
  });
  /** Fireflies still hovering over the cut-out. */
  protected readonly hovering = computed(() =>
    this.round().fireflies === 'here' ? firefliesLeft(this.flies.share()) : 0,
  );
  protected readonly fireflySlots = Array.from({ length: FIREFLIES }, (_, index) => index + 1);
  protected readonly flyTotal = this.flies.total;
  protected readonly flyShare = this.flies.share;
  protected readonly secondsLeft = this.flies.secondsLeft;
  /** The points still to be had, or just won: 5 for every firefly. */
  protected readonly flyPrize = computed(() => {
    const { phase, caught } = this.round();
    const left = phase === 'solved' ? caught : Math.max(1, this.hovering());
    return `+${this.i.format(left * POINTS.firefly)}`;
  });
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
    () => this.guide() && this.task() === 'fill' && !this.round().touched && !this.round().typed,
  );
  protected readonly guidePad = computed(
    () => this.guide() && !this.guideStones() && !this.whole(),
  );
  /** On the whole garden the hint to tap a stone wears the halo, never a stone. */
  protected readonly guideTap = computed(() => this.guide() && this.whole());

  protected readonly item = computed(() => this.round().items[this.round().index]);
  protected readonly task = computed(() => this.item().task);
  /** A turn on the whole garden is tapped, never typed. */
  protected readonly whole = computed(() => onWholeGarden(this.task()));
  /** A level of such turns only never types: the garden takes the pad's room. */
  protected readonly tapOnly = computed(() =>
    (this.stage().tasks ?? ['fill']).every(onWholeGarden),
  );
  /** A level that mixes its kinds of turn keeps the controls one size all round. */
  protected readonly mixed = computed(() => new Set(this.stage().tasks ?? ['fill']).size > 1);
  /** The film on the level card shows the level's first kind of turn. */
  protected readonly demoKind = computed<GardenDemoKind>(
    () => TWISTS[this.stage().trick] ?? (this.stage().tasks ?? ['fill'])[0],
  );
  /** The film of the turn on screen: a mixed level has several kinds. */
  protected readonly helpKind = computed<GardenDemoKind>(() =>
    this.mixed() ? this.task() : this.demoKind(),
  );
  protected readonly finale = computed(() => this.item().finale);
  protected readonly playing = computed(() => this.started() && this.round().phase === 'play');
  /** The stones lit by the turns already finished this round. */
  private readonly lit = computed(() => {
    const round = this.round();
    const family = this.item().family;
    // Every family starts on a dark garden, so the picture its stones make is its own.
    if (family) return round.phase === 'play' ? [...family.start, ...round.filled] : family.members;
    return [...new Set(round.items.slice(0, round.index).flatMap((past) => [...litBy(past)]))];
  });
  /**
   * The numbers on show this turn. A cut-out: the given ones and those written right. A way:
   * its start, and every stone once Momo has run it. A find: the rulers, the number the clue
   * leans on and the stones tapped by mistake, then the stone itself. A family: the
   * rulers, its two ends and the stones tapped by mistake; its own stones are in `lit`.
   */
  protected readonly shown = computed(() => {
    const round = this.round();
    const item = this.item();
    const play = round.phase === 'play';
    if (item.task === 'find') {
      const rulers = rulerStones(wholeRule(this.stage())!);
      const found = play ? [] : [item.clue!.target];
      return [...new Set([...rulers, ...item.given, ...round.tapped, ...found])];
    }
    if (item.family) {
      const rulers = rulerStones(wholeRule(this.stage())!);
      const ends = item.family.kind === 'between' ? item.family.ends! : [];
      return [...new Set([...rulers, ...ends, ...round.tapped])];
    }
    if (item.task === 'way') return play ? item.given : item.route!;
    return play ? [...item.given, ...round.filled] : item.cells;
  });
  protected readonly blanksLeft = computed(() => this.item().cells.length - this.shown().length);
  /** The stones the tap layer lays out: a cut-out, a way's start and landing, or all hundred. */
  protected readonly targetCells = computed(() => {
    const item = this.item();
    if (onWholeGarden(item.task)) return ALL_STONES;
    if (item.task !== 'way') return item.cells;
    if (this.round().phase !== 'play') return item.route!;
    return item.ground ? [item.route![0], goal(item)!] : [item.route![0]];
  });
  /** The stones the tap layer names by their number: on the whole garden the lit ones too. */
  protected readonly targetShown = computed(() =>
    this.whole() ? [...this.shown(), ...this.lit()] : this.shown(),
  );
  /** Seconds Momo needs to run this turn's way once it is answered. */
  protected readonly runSeconds = computed(() =>
    this.task() === 'way' && this.round().phase === 'solved'
      ? this.item().steps!.length * RUN_HOP
      : 0,
  );
  protected readonly stars = computed(() => roundStars(this.round().clean, this.round().base));
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...roundCounts(this.round().clean, this.round().base),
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
    const play = round.phase === 'play';
    const before = this.lit();
    const way = !complete && item.task === 'way';
    const find = !complete && onWholeGarden(item.task);
    return {
      turn: round.index,
      phase: round.phase,
      task: item.task === 'family' ? 'find' : item.task,
      focus: complete || find ? ALL_STONES : way ? item.route! : item.cells,
      cells: complete ? [] : item.cells,
      shown: complete ? [] : this.shown(),
      lit: complete ? [...new Set(round.items.flatMap((past) => [...litBy(past)]))] : before,
      ribbon: round.phase === 'solved' ? (item.family?.members ?? []) : [],
      // A way told in chips only keeps its landing stone unmarked: the readout shows the digits.
      selected: play && !find && (!way || item.ground) ? round.selected : null,
      typed: round.typed,
      momo: complete ? null : round.momo,
      help: play ? round.help : null,
      route: way ? item.route! : null,
      arrows: way && !!item.ground,
      poked: find && play ? round.poked : null,
      golden: round.golden,
      timed: this.timed() && !complete,
      // In fortieths, so the scene is not handed a new frame for every tick of the clock.
      evening:
        !this.flyTotal() || complete
          ? null
          : play
            ? Math.round((1 - this.flyShare()) * 40) / 40
            : 0,
      dark: play && round.fireflies === 'gone',
      finale: !complete && item.finale,
      fireflies: !this.flyTotal() || complete ? -1 : this.hovering(),
      jar: round.jar,
      lanterns: this.lanterns().map((lantern) => lantern.stars),
      hops: round.hops,
      wobbles: round.wobbles,
      solves: round.solves,
      runs: round.runs,
    };
  });
  protected readonly loadWorld = earlyWorld<GardenFrame>(() =>
    import('./garden-world').then((m) => m.GardenWorld),
  );

  protected readonly turnName = computed(() => {
    const round = this.round();
    const task = this.task();
    if (this.finale()) return this.t('finaleTurn');
    if (round.repeat) return this.t(REPEAT_NAME[task]);
    return this.t(TURN_NAME[task], { n: round.index + 1, total: round.base });
  });
  /** A way's arrows as words: "Right, right, down". */
  private readonly stepWords = computed(() => {
    const words = this.wordsOf(this.item().steps ?? []);
    return words.charAt(0).toLocaleUpperCase(this.i.locale()) + words.slice(1);
  });
  private wordsOf(steps: readonly Way[]) {
    return steps.map((way) => this.t(`dir_${way}`)).join(', ');
  }
  /** A way's arrows as chips; the tens steps (up and down) are tinted apart from the ones. */
  protected readonly waySteps = computed(() =>
    (this.item().steps ?? []).map((way) => ({
      arrow: WAY_SIGN[way],
      tens: way === 'down' || way === 'up',
    })),
  );
  /** A way read out: "Start at 32. Right, right, down." */
  protected readonly waySentence = computed(() =>
    this.t(this.item().back ? 'backSentence' : 'waySentence', {
      n: this.item().given[0],
      steps: this.stepWords(),
    }),
  );
  /** A find turn's clue in words: "3 rows above 74". */
  protected readonly clueText = computed(() => {
    const clue = this.item().clue;
    if (!clue) return '';
    const n = clue.anchor ?? clue.target;
    switch (clue.kind) {
      case 'tensOnes':
        return this.placeValue(clue.target);
      case 'rowsAbove':
        return this.t(clue.count === 1 ? 'clue_rowAbove' : 'clue_rowsAbove', {
          n,
          count: clue.count!,
        });
      case 'rowsBelow':
        return this.t(clue.count === 1 ? 'clue_rowBelow' : 'clue_rowsBelow', {
          n,
          count: clue.count!,
        });
      case 'rowEnd':
      case 'rowStart':
        return this.t(`clue_${clue.kind}`, { count: clue.count! });
      case 'plus':
      case 'minus':
        return `${n} ${clue.kind === 'plus' ? '+' : '−'} ${clue.count}`;
      case 'partner':
        return `${n} + ? = 100`;
      default:
        return this.t(`clue_${clue.kind}`, { n });
    }
  });
  /** A number as its tens and ones: "3 tens and 7 ones". */
  private placeValue(stone: number) {
    const tens = Math.floor(stone / 10);
    const ones = stone % 10;
    return this.t('clue_tensOnes', {
      tens: this.t(tens === 1 ? 'tens_one' : 'tens_many', { n: tens }),
      ones: this.t(ones === 1 ? 'ones_one' : 'ones_many', { n: ones }),
    });
  }
  /** A family turn's rule in words: "All numbers with 7 ones". */
  protected readonly familyText = computed(() => {
    const family = this.item().family;
    if (!family) return '';
    const [a, b] = family.ends ?? [0, 0];
    return this.t(`family_${family.kind}`, { n: family.value, a: family.limit ?? a, b });
  });
  /** The same as a pattern for a child who does not read yet: "▢7". */
  protected readonly familyPattern = computed(() => {
    const family = this.item().family;
    return family ? familySign(family) : '';
  });
  /** How many stones of the family are still dark: 0 stays, so the card keeps its height. */
  protected readonly familyToGo = computed(() => {
    const family = this.item().family;
    if (!family) return 0;
    return familyLeft(family).length - this.round().filled.length;
  });
  /** The film would show the family being asked for: it takes another one. */
  protected readonly filmClash = computed(() => {
    const family = this.item().family;
    if (this.demoKind() === 'trail') return family?.value === 9;
    if (family) return family.value === 4 && family.kind !== 'diff';
    // Counting over gaps from 12, or adding to it.
    return this.item().given[0] === 12;
  });
  protected readonly askText = computed(() => {
    const task = this.task();
    if (task === 'family') return this.familyText();
    if (task === 'way') return this.t(this.item().back ? 'askBack' : 'askWay');
    if (task === 'find') return this.clueText();
    return this.t(this.blanksLeft() === 1 ? 'askOne' : 'ask');
  });
  protected readonly nextText = computed(() => this.t(this.stage().tasks ? 'nextTurn' : 'next'));
  /**
   * A stone's accessible name: its number when shown; else where it lies, never its number. On
   * a cut-out that is the step from a known stone, on the whole garden its row and place.
   */
  protected readonly stoneName = computed(() => {
    const known = this.shown();
    const task = this.task();
    return (stone: number, blank: boolean) => {
      if (!blank) return this.t('stoneShown', { n: stone });
      if (onWholeGarden(task))
        return this.t('stonePlace', { row: rowOf(stone) + 1, col: colOf(stone) + 1 });
      if (task === 'way') return this.t('landLabel');
      const way = wayTo(stone, known);
      return way
        ? this.t(`stone_${way.link}` as GardenMessageKey, { n: way.from })
        : this.gapName(stone, known);
    };
  });

  /** A stone of a cut-out with gaps: "from 34: right, right, down". */
  private gapName(stone: number, known: readonly number[]) {
    const path = this.item().shape.startsWith('gap') ? pathTo(stone, known) : null;
    return path
      ? this.t('stone_gap', { n: path.from, steps: this.wordsOf(path.steps) })
      : this.t('stone_apart');
  }

  /**
   * The cheer card sits over the top of the board. When what is in view is four rows or more
   * (a long way, a tall cut-out, the whole garden) it would cover the top rows: if the stone
   * Momo ends on is in the upper half, the card moves to the bottom so that stone stays in sight.
   */
  protected readonly rewardLow = computed(() => {
    const { focus, momo } = this.frame();
    if (momo === null || !focus.length) return false;
    const rows = focus.map(rowOf);
    const top = Math.min(...rows);
    const span = Math.max(...rows) - top + 1;
    return span >= 4 && rowOf(momo) - top < span / 2;
  });
  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.phase !== 'solved') return null;
    const clean = round.slips === 0;
    const kind: RewardBurstKind = this.finale() ? 'big' : round.golden ? 'golden' : 'plain';
    const task = this.task();
    const cheer: GardenMessageKey = this.finale()
      ? 'rewardFinale'
      : round.golden
        ? 'rewardGolden'
        : clean
          ? 'rewardClean'
          : task === 'family'
            ? 'rewardFamily'
            : task === 'way'
              ? 'rewardWay'
              : task === 'find'
                ? 'rewardFind'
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
      else untracked(() => this.music.play(GARDEN_MUSIC, 0));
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
    this.music.play(GARDEN_MUSIC, 1);
    this.sounds.play('start');
    this.beginTurn();
  }

  private beginTurn() {
    const item = this.item();
    this.mood();
    this.status.set(
      item.task === 'way'
        ? {
            quiet: true,
            key: item.back ? 'sceneBack' : 'sceneWay',
            values: { n: item.given[0], count: item.steps!.length, steps: this.stepWords() },
          }
        : item.task === 'family'
          ? { quiet: true, key: 'sceneFamily', values: { clue: this.familyText() } }
          : item.task === 'find'
            ? { quiet: true, key: 'sceneFind', values: { clue: this.clueText() } }
            : {
                quiet: true,
                key: 'sceneStart',
                values: { count: item.cells.length, n: item.given[0] },
              },
    );
    this.startFlies();
    if (this.round().golden && this.round().index > 0) this.sounds.play('golden');
    if (item.finale) this.sounds.play('finale', 0, 0.3);
    this.armIdle();
    this.focusSelected();
  }

  // ---- Writing the stones ------------------------------------------------------------------

  /** A tap on a blank stone: it is the one being written now, or the child's find. */
  protected select(stone: number) {
    if (!this.playing()) return;
    const round = this.round();
    if (this.whole()) {
      if (this.item().family) this.tapFamily(stone);
      else this.tap(stone);
      return;
    }
    // A way has one stone to write, the landing, and it is selected from the start.
    if (this.task() === 'way') {
      if (stone === round.selected) this.round.set({ ...round, touched: true });
      return;
    }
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
    if (typed !== round.selected) this.miss(round.selected, typed);
    else if (this.task() === 'way') this.land(round.selected);
    else this.fill(round.selected);
  }

  /** The right landing number: Momo runs the whole way and every stone turns up its number. */
  private land(stone: number) {
    const round = this.round();
    const steps = this.item().steps!.length;
    this.round.set({ ...round, typed: '', help: null, momo: stone, runs: round.runs + 1 });
    for (let hop = 1; hop <= steps; hop++) this.sounds.play('hop', hop, (hop - 1) * RUN_HOP);
    this.solve();
  }

  // ---- Finding a stone on the whole garden -------------------------------------------------

  /** A tap on a blank stone of the whole garden: the find, or a stone that shows what it is. */
  private tap(stone: number) {
    const round = this.round();
    const target = this.item().clue!.target;
    if (this.shown().includes(stone) || this.lit().includes(stone)) return;
    if (stone === target) {
      this.round.set({ ...round, poked: null, momo: stone, hops: round.hops + 1 });
      this.sounds.play('found');
      this.solve();
      return;
    }
    const queued = this.queueRepeat(round);
    this.round.set({
      ...round,
      items: queued ?? round.items,
      repeats: round.repeats + (queued ? 1 : 0),
      slips: round.slips + 1,
      tapped: [...round.tapped, stone],
      poked: stone,
      touched: true,
      streak: 0,
      golden: false,
      wobbles: round.wobbles + 1,
    });
    this.status.set({
      key: 'findWas',
      values: { n: stone },
      extras: [
        { key: `find_${findSlip(target, stone)}` },
        ...(queued ? [{ key: 'comeBackFind' as const }] : []),
      ],
    });
    this.sounds.play('poke');
    this.mood();
    this.armIdle();
    this.focusNear(stone);
  }

  /** A tap on a family turn: one more of the family lights up, or the stone says what it is. */
  private tapFamily(stone: number) {
    const round = this.round();
    const item = this.item();
    const family = item.family!;
    if (this.shown().includes(stone) || this.lit().includes(stone)) return;
    if (family.members.includes(stone)) {
      const filled = [...round.filled, stone];
      this.round.set({ ...round, filled, poked: null, touched: true });
      const left = this.familyToGo();
      this.sounds.play('hop', filled.length);
      if (!left) {
        // Only now does Momo leap to the last one, so quick fingers never wait for her.
        this.round.update((now) => ({ ...now, momo: stone, hops: now.hops + 1 }));
        this.sounds.play('found');
        this.solve();
        return;
      }
      this.status.set({
        key: left === 1 ? 'familyYesOne' : 'familyYes',
        values: { n: stone, left },
      });
      this.armIdle();
      this.focusNear(stone);
      return;
    }
    const slips = round.slips + 1;
    const missed = !isClean(item, slips);
    const queued = missed ? this.queueRepeat(round) : null;
    this.round.set({
      ...round,
      items: queued ?? round.items,
      repeats: round.repeats + (queued ? 1 : 0),
      slips,
      tapped: [...round.tapped, stone],
      poked: stone,
      touched: true,
      ...(missed && { streak: 0, golden: false }),
      wobbles: round.wobbles + 1,
    });
    const [from, to] = family.ends ?? [0, 0];
    this.status.set({
      ...(family.kind === 'between'
        ? stone < from
          ? { key: 'familyBefore', values: { n: stone, a: from } }
          : { key: 'familyAfter', values: { n: stone, b: to } }
        : { key: 'familyWas', values: { n: stone, parts: this.placeValue(stone) } }),
      // From the second slip on, where such numbers live; never which stone.
      extras: missed
        ? [
            { key: `familyHint_${family.kind}` as const },
            ...(queued ? [{ key: 'comeBackFamily' as const }] : []),
          ]
        : [],
    });
    this.sounds.play('poke');
    this.mood();
    this.armIdle();
    this.focusNear(stone);
  }

  /** A missed turn brings its kind back later, unless it is itself one come back. */
  private queueRepeat(round: Round) {
    return isClean(this.item(), round.slips) && !round.repeat
      ? withRepeat(this.stage(), round.items, round.index, round.repeats, this.random)
      : null;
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
    const item = this.item();
    const known = this.shown();
    const queued = this.queueRepeat(round);
    const stoneSlips = round.stoneSlips + 1;
    const onWay = item.task === 'way';
    // From the second slip an arrow shows one step: towards the stone, or the way's first.
    const way =
      stoneSlips < 2
        ? null
        : onWay
          ? { from: item.route![0], link: walkOf(item)[0], to: item.route![1] }
          : wayTo(stone, known);
    const rule = slipRule(stone, typed, known, item.shape);
    this.round.set({
      ...round,
      items: queued ?? round.items,
      repeats: round.repeats + (queued ? 1 : 0),
      slips: round.slips + 1,
      stoneSlips,
      typed: '',
      streak: 0,
      golden: false,
      help: way ? { from: way.from, to: 'to' in way ? way.to : stone, link: way.link } : null,
      wobbles: round.wobbles + 1,
    });
    this.status.set(
      onWay && rule !== 'swapped'
        ? {
            key: item.back ? 'backSlip' : 'waySlip',
            values: { rules: this.wayRules(walkOf(item)) },
            extras: queued ? [{ key: 'comeBackWay' }] : [],
          }
        : {
            key: `slip_${rule}` as GardenMessageKey,
            extras: queued ? [{ key: onWay ? 'comeBackWay' : 'comeBack' }] : [],
          },
    );
    this.sounds.play('slip');
    this.mood();
    this.armIdle();
  }

  /** What each arrow of a way changes, once per direction: "→ is 1 more, ↓ is 10 more". */
  private wayRules(steps: readonly Way[]) {
    return [...new Set(steps)].map((way) => this.t(`way_${way}`)).join(', ');
  }

  private solve() {
    const round = this.round();
    const item = this.item();
    // Momo runs a way before anything celebrates.
    const run = item.task === 'way' ? item.steps!.length * RUN_HOP : 0;
    const caught =
      round.repeat || round.fireflies !== 'here' ? 0 : firefliesLeft(this.flies.share());
    this.flies.stop();
    this.stopIdle();
    this.guided.set(this.guidedTimes.add() < GUIDED_TIMES);
    const clean = isClean(item, round.slips);
    const flawless = round.slips === 0;
    const gain = turnPoints({
      clean: flawless,
      fireflies: caught,
      golden: round.golden,
      finale: item.finale,
      repeat: round.repeat,
    });
    const streak = round.repeat ? round.streak : clean ? round.streak + 1 : 0;
    const badges = [
      ...(flawless && !round.repeat ? [this.t('badgeClean')] : []),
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
      key: item.back ? 'solvedBack' : SOLVED[item.task],
      values: { n: item.family?.members.length ?? goal(item) ?? 0 },
      extras: [
        ...(flawless && !round.repeat ? [{ key: 'cleanBonus' as const }] : []),
        ...(caught ? [{ key: 'fireflyBonus' as const, values: { n: caught } }] : []),
        ...(streak === GOLDEN_STREAK && !round.golden ? [{ key: 'goldenStart' as const }] : []),
      ],
    });
    this.sounds.play('solve', streak, 0.25 + run);
    for (let n = 0; n < caught; n++) this.sounds.play('firefly', n, 0.7 + run + n * 0.18);
    this.mood();
    this.timer = setTimeout(() => this.advance(), SOLVE_DELAY + run * 1000);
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
    // A cut-out that comes back pays no fireflies, so none come.
    const seconds = this.round().repeat ? 0 : turnSeconds(this.pace(), turnWork(this.item()));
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
    if (this.whole()) {
      // The stones are buttons: Enter and Space tap the focused one by themselves.
      if (event.key in ARROWS) {
        event.preventDefault();
        this.stride(...ARROWS[event.key]);
      }
      return;
    }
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
    } else if (
      event.key === 'Enter' &&
      !target?.closest('ui-number-pad button, .hud button, app-game-header button, a')
    ) {
      event.preventDefault();
      this.submit();
    }
  }

  /** The nearest blank stone in the arrow's direction becomes the one being written. */
  private walk(dRow: number, dCol: number) {
    const round = this.round();
    const from = round.selected;
    // A way has one stone to write: there is nowhere to walk to.
    if (from === null || this.task() !== 'fill') return;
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

  /** On the whole garden the arrow keys move the focus to the next stone that can be tapped. */
  private stride(dRow: number, dCol: number) {
    const root = this.host.nativeElement;
    const active = root.ownerDocument.activeElement;
    const from = active instanceof HTMLElement ? Number(active.dataset['stone']) : NaN;
    if (!active?.classList.contains('stone-target') || !from) {
      root.querySelector<HTMLElement>('.stone-target')?.focus({ preventScroll: true });
      return;
    }
    let row = rowOf(from) + dRow;
    let col = colOf(from) + dCol;
    for (; onBoard(row, col); row += dRow, col += dCol) {
      const next = root.querySelector<HTMLElement>(
        `.stone-target[data-stone="${stoneAt(row, col)}"]`,
      );
      if (!next) continue;
      next.focus({ preventScroll: true });
      return;
    }
  }

  /** A stone tapped by mistake stops being a button: the focus moves to the nearest one left. */
  private focusNear(stone: number) {
    requestAnimationFrame(() => {
      const targets = [...this.host.nativeElement.querySelectorAll<HTMLElement>('.stone-target')];
      const far = (other: number) =>
        Math.abs(rowOf(other) - rowOf(stone)) + Math.abs(colOf(other) - colOf(stone));
      targets
        .sort((a, b) => far(Number(a.dataset['stone'])) - far(Number(b.dataset['stone'])))[0]
        ?.focus({ preventScroll: true });
    });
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
        .querySelector<HTMLElement>(
          '.stone-target[aria-pressed="true"], .stone-target[tabindex="0"], ui-number-pad .key',
        )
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
      selected:
        item.task === 'fill' ? nextBlank(item, []) : item.task === 'way' ? goal(item) : null,
      typed: '',
      slips: 0,
      stoneSlips: 0,
      touched: false,
      tapped: [],
      poked: null,
      repeat: index >= round.base - 1 && index < round.items.length - 1,
      help: null,
      // On the whole garden Momo waits beside it until a stone is found.
      momo: onWholeGarden(item.task) ? null : item.given[0],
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
      tapped: [],
      poked: null,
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
      runs: 0,
    };
    return this.turnState(base, 0);
  }
}
