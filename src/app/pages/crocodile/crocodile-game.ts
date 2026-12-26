import { DOCUMENT } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  afterNextRender,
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
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { localQuestion, questionWords } from '../../core/practice';
import { ProgressService } from '../../core/progress';
import { lessonGameLink, suggestedGame } from '../../core/schoolbook/lesson-games';
import { LESSON_SNACKS, lessonComparisons } from '../../core/schoolbook/lesson-rounds';
import { lessonById, lessons } from '../../core/schoolbook/syllabus';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { Icon, LevelRow, PaceChooser, TimeTrack } from '@feenland/ui';
import { OutsideBook } from '../../shared/outside-book';
import {
  Comparison,
  ComparisonQuestion,
  comparisonStage,
  comparisonStages,
  nextComparisonStage,
  createComparisonRound,
  isMastered,
  localSide,
  ROUND_LENGTH,
  roundStars,
  Side,
  TOTAL_STAGES,
} from './comparison';
import { BUBBLE_PACES, BubblePace, readBubblePace, saveBubblePace } from './bubble-pace';
import { LEAF } from './clever-snacks';
import { CrocodileArt } from './crocodile-art';
import { CrocodileDemo } from './crocodile-demo';
import { crocodileText, CrocodileMessageKey } from './crocodile-messages';
import {
  comboFor,
  earnedHats,
  wornHat,
  goldenSnacks,
  Hat,
  HatId,
  quickBonus,
  snackKind,
  snackPoints,
} from './crocodile-score';
import { CrocodileScores } from './crocodile-scores';
import { CrocodileSounds } from './crocodile-sounds';
import { HatWardrobe } from './hat-wardrobe';
import { CrocodileCoach } from './crocodile-coach';
import { hasCoached, markCoached } from './coach-memory';
import { Heron } from './heron';
import { PondScene } from './pond-scene';
import type { PondFrame } from './pond-frame';
import { preloadWorld, ThreeStage } from '../../shared/three/three-stage';
import { RuleHintCard } from './rule-hint';
import { lessonSkill, ruleHint } from './rule-hints';
import { MAX_RETURNS, returnSnack } from './snack-return';
import { POND_MUSIC } from './pond-music';
interface Round {
  readonly questions: readonly ComparisonQuestion[];
  readonly golden: ReadonlySet<number>;
  /** Missed snacks that swam back, mirrored, by position in `questions`. */
  readonly back: ReadonlySet<number>;
  readonly index: number;
  readonly mistakes: number;
  /** Mistakes on snacks that had not swum back: each snack counts once in the play history. */
  readonly missed: number;
  readonly stolen: number;
  /** How many missed snacks have come back so far. */
  readonly returns: number;
  readonly streak: number;
  readonly attempts: number;
  readonly score: number;
  readonly phase: 'ready' | 'chomping' | 'stolen' | 'complete';
  readonly chosen: Comparison | null;
}
/** Only the first try on a snack is a mistake. */
function slip(round: Round): Pick<Round, 'mistakes' | 'missed'> {
  const first = round.attempts === 0 ? 1 : 0;
  return {
    mistakes: round.mistakes + first,
    missed: round.missed + (round.back.has(round.index) ? 0 : first),
  };
}
interface HeronFlight {
  readonly target: 'left' | 'right' | 'center';
  readonly duration: number;
  /** When the heron swoops, as `Date.now()`; moved on when a hidden page comes back. */
  readonly due: number;
  readonly state: 'flying' | 'stole' | 'shooed';
  readonly paused: boolean;
}
type Banner =
  | 'comboOn'
  | 'frenzy'
  | 'goldenSnack'
  | 'bossSnack'
  | 'heronComing'
  | 'quick'
  | 'snackBack'
  | 'gotItNow';
const CHOMP_DELAY = 1400;
const BANNER_DELAY = 1800;
const BOSS_EXTRA = 3000;
/** The band hurries for the heron's last seconds. */
const HURRY_MS = 3000;
/** In the calm pond, a snack left untouched this long brings the coach back. */
const IDLE_COACH = 12000;
/** The coach returns at most this often in one round, and never for two snacks running. */
const MAX_COACHES = 2;
interface Coaching {
  readonly again: boolean;
  readonly flip: boolean;
}
interface SideToken {
  readonly text: string;
  readonly kind: 'operator' | 'word' | 'tile';
}
/** Signs drawn as round counters between the tiles, in every language's spelling. */
const OPERATORS = new Set(['+', '−', '×', '·', '÷', ':']);
@Component({
  selector: 'app-crocodile-game',
  imports: [
    OutsideBook,
    LevelRow,
    LevelWinnings,
    RouterLink,
    Icon,
    PaceChooser,
    GameHeader,
    CrocodileArt,
    CrocodileDemo,
    PondScene,
    HatWardrobe,
    Heron,
    RuleHintCard,
    ThreeStage,
    TimeTrack,
    CrocodileCoach,
  ],
  providers: [CrocodileSounds, GameMusic],
  templateUrl: './crocodile-game.html',
  styleUrls: [
    './crocodile-game.css',
    './crocodile-intro.css',
    './crocodile-motion.css',
    './crocodile-responsive.css',
    './crocodile-heron.css',
    './crocodile-outcome.css',
    './crocodile-3d.css',
    './crocodile-golden.css',
    './crocodile-stage.css',
  ],
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:visibilitychange)': 'visibilityChanged()',
  },
})
export class CrocodileGame {
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly document = inject(DOCUMENT);
  protected readonly sounds = inject(CrocodileSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(CrocodileScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly total = TOTAL_STAGES;
  /**
   * Snacks in this round: the level's own count (quick plain-number levels run a little longer)
   * plus any missed snacks that swam back.
   */
  protected readonly roundLength = computed(() => this.round().questions.length);
  private readonly id = computed(() => this.params()?.get('id'));
  /** The school-book lesson fed to Kiki, when the route is one: `/lesson/zr2-31/crocodile`. */
  protected readonly lesson = computed(() => lessonById(this.id()));
  protected readonly stage = computed(() =>
    this.lesson() ? undefined : comparisonStage(this.id()),
  );
  /** The level the round records: the pond's own level, or the lesson, so its card gets the stars. */
  protected readonly levelId = computed(
    () => this.lesson()?.id ?? `crocodile-${this.stage()?.stage ?? 1}`,
  );
  protected readonly headerTitle = computed(() => {
    const lesson = this.lesson();
    return lesson ? this.i.t(lesson.title) : this.t('title');
  });
  /** Under the title: the pond's level, or the lesson's pages in the school book. */
  protected readonly headerDetail = computed(() => {
    const lesson = this.lesson();
    const stage = this.stage();
    if (lesson)
      return `${this.i.t('zahlenreiseChapter')} · ${this.i.t('bookPages', { pages: lesson.pages })}`;
    return stage
      ? `${this.t('level', { n: stage.position, total: this.total })} · ${this.i.t(this.levelKey(stage.stage))}`
      : '';
  });
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.levelId();
    return false;
  });
  /** The pace sets how fast the heron flies; "off" is the calm pond with no heron at all. */
  protected readonly paces = BUBBLE_PACES;
  protected readonly pace = signal<BubblePace>(readBubblePace());
  protected readonly timed = computed(() => this.pace() !== 'off');
  protected readonly selectedPace = computed(() =>
    this.paces.find((pace) => pace.id === this.pace())!,
  );
  protected readonly heron = signal<HeronFlight | null>(null);
  /** Whole seconds until the heron lands, shown on its time track. */
  /** Seconds until the heron lands; the whole flight before he has taken off. */
  protected readonly secondsLeft = computed(() =>
    this.heron() ? this.flightSeconds() : Math.ceil(this.flightTime() / 1000),
  );
  private readonly flightSeconds = signal(0);
  /** The share of its flight the heron still has to go, and what being quicker is worth now. */
  protected readonly flightLeft = signal(1);
  protected readonly quickPoints = computed(() => quickBonus(this.flightLeft()));
  protected readonly trackState = computed(() => {
    const state = this.heron()?.state;
    return state === 'shooed' ? 'won' : state === 'stole' ? 'over' : 'running';
  });
  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const mistakes = this.round().mistakes;
    // For the play history a snack that swam back is not a new one: its first try counted.
    const { questions, back, missed } = this.round();
    const snacks = questions.length - back.size;
    return {
      stars: roundStars(mistakes),
      mastered: isMastered(mistakes),
      ...roundCounts(snacks - missed, snacks),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly wrongPick = signal<Comparison | null>(null);
  /** The choice a child hovers or focuses: Kiki turns toward it before they commit. */
  protected readonly peek = signal<Comparison | null>(null);
  protected readonly banner = signal<Banner | null>(null);
  protected readonly floats = signal<readonly { id: number; points: number }[]>([]);
  protected readonly newHat = signal<Hat | null>(null);
  protected readonly newBest = signal(false);
  /** The "how to feed Kiki" card over the pond; the heron waits while it is open. */
  protected readonly coach = signal<Coaching | null>(null);
  protected readonly choices: readonly Comparison[] = ['>', '=', '<'];
  protected readonly pose = computed(
    () => this.round().chosen ?? (this.round().phase === 'ready' ? this.peek() : null),
  );
  /** The snack on screen, in the child's language: a halving side reads "½ von 16" and a sharing side "30 : 5" in German. */
  protected readonly question = computed((): ComparisonQuestion => {
    const { left, right, answer } =
      this.round().questions[Math.min(this.round().index, this.roundLength() - 1)];
    const of = this.i.t('crocHalfOf');
    const divide = this.i.t('divide');
    // Once Kiki eats, the leaf blows off and the digit shows.
    const chomping = this.round().phase === 'chomping';
    const shown = (side: Side) =>
      chomping && side.text.includes(LEAF) ? String(side.value) : side.text;
    const local = this.lesson()
      ? (text: string) => this.lessonSide(text, of)
      : (text: string) => localSide(text, of, divide);
    return {
      left: { ...left, text: local(shown(left)) },
      right: { ...right, text: local(shown(right)) },
      answer,
    };
  });
  protected readonly snacks = computed(() =>
    Array.from({ length: this.roundLength() }, (_, index) => index),
  );
  protected readonly stars = computed(() => roundStars(this.round().mistakes));
  protected readonly starSlots = [1, 2, 3];
  protected readonly kind = computed(() =>
    snackKind(this.round().index, this.round().golden, this.roundLength()),
  );
  /** The snack on screen is one the child missed earlier, back with its sides swapped. */
  protected readonly comeback = computed(() => this.round().back.has(this.round().index));
  protected readonly combo = computed(() => comboFor(this.round().streak));
  protected readonly frenzy = computed(() => this.combo() === 3);
  /** What the golden snack's coin promises: a first try keeps the combo, a mistake drops it. */
  protected readonly goldenPoints = computed(() => {
    const round = this.round();
    return snackPoints('golden', round.attempts === 0 ? round.streak + 1 : 0);
  });
  /** Kiki wears the hat the child picks in the wardrobe, or else the newest one she has earned. */
  protected readonly ownedHats = computed(() => earnedHats(this.p.progress()));
  protected readonly hat = computed(() => wornHat(this.ownedHats(), this.scores.worn()));
  protected readonly bestKey = computed(() =>
    this.timed() ? this.levelId() + '/race' : this.levelId(),
  );
  protected readonly best = computed(() => this.scores.best()[this.bestKey()] ?? 0);
  protected readonly needsMaths = computed(() => {
    const question = this.question();
    return question.left.text.includes(' ') || question.right.text.includes(' ');
  });
  /** Measures and leaves take thinking, like sums. */
  protected readonly slow = computed(() => {
    const skill = this.stage()?.skill;
    return this.needsMaths() || skill === 'leaf' || skill === 'units';
  });
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceDuration', {
              n: this.slow() ? option.mathsSeconds : option.seconds,
            }),
    })),
  );
  /** Seconds per snack from the chosen pace, in milliseconds; the big fish gets a little extra. */
  protected readonly flightTime = computed(() => {
    const pace = this.selectedPace();
    const seconds = this.slow() ? pace.mathsSeconds : pace.seconds;
    return seconds * 1000 + (this.kind() === 'boss' ? BOSS_EXTRA : 0);
  });
  protected readonly nextLink = computed(() => {
    const lesson = this.lesson();
    if (lesson) {
      // The next lesson in the book, in the game its card suggests.
      const index = lessons.findIndex((entry) => entry.id === lesson.id);
      const next = index >= 0 ? lessons[index + 1] : undefined;
      return next ? lessonGameLink(next.id, suggestedGame(next.id)) : null;
    }
    const stage = this.stage();
    const next = stage && nextComparisonStage(stage);
    return next ? ['/adventure', `crocodile-${next.stage}`] : null;
  });
  /** Every crocodile level is one tap away from the intro, in any order. */
  protected readonly levelLinks = comparisonStages.map((stage) => ({
    stage: stage.stage,
    position: stage.position,
    route: ['/adventure', `crocodile-${stage.stage}`],
  }));
  protected readonly message = computed(() => {
    const round = this.round();
    const { left, right, answer } = this.question();
    if (round.phase === 'stolen') return this.t('stolen');
    if (round.phase === 'chomping') {
      const points = this.floats().at(-1)?.points ?? 0;
      const units = this.stage()?.skill === 'units';
      const praise =
        answer === '='
          ? this.t(units ? 'correctSame' : 'correctEqual', {
              value: left.value,
              left: left.text,
              right: right.text,
            })
          : this.t(units ? 'correctUnits' : 'correctBigger', {
              big: ((side) => (units ? side.text : side.value))(answer === '>' ? left : right),
              small: ((side) => (units ? side.text : side.value))(answer === '>' ? right : left),
              left: left.text,
              sign: answer,
              right: right.text,
            });
      const shoo = this.heron()?.state === 'shooed' ? ' ' + this.t('shoo') : '';
      return praise + ' ' + this.t('points', { n: points }) + shoo;
    }
    const skill = this.stage()?.skill;
    if (skill === 'units') return this.t('unitsFirst');
    if (skill === 'clever') return this.t('cleverFirst');
    if (`${left.text}${right.text}`.includes(LEAF)) return this.t('leafFirst');
    return this.t(this.needsMaths() ? 'computeFirst' : 'question');
  });
  /**
   * After a wrong pick Kiki holds up a rule card until the snack is eaten. The rule depends on the
   * level and the number of tries, never on the answer, and never shows a worked-out value.
   */
  protected readonly rule = computed(() => {
    const round = this.round();
    const skill = this.stage()?.skill ?? (this.lesson() ? this.lessonRuleSkill() : undefined);
    if (round.phase !== 'ready' || round.attempts === 0 || !skill) return null;
    return ruleHint(skill, this.needsMaths(), round.attempts);
  });
  /** The 3D pond only draws: it gets the round as plain values and loads on demand. */
  protected readonly loadPond = () => import('./pond-world').then((m) => m.PondWorld);
  /**
   * Its 2D stand-in looks like an older pond (flat Kiki, boxed number cards), so the board waits
   * up to this long, in the 3D layout, for the world instead of flashing the flat one first.
   */
  protected readonly pondHold = 3000;
  protected readonly pondFrame = computed<PondFrame>(() => {
    const round = this.round();
    const question = this.question();
    const heron = this.heron();
    return {
      snack: round.index,
      left: question.left.text,
      right: question.right.text,
      kind: this.kind(),
      phase: round.phase,
      chosen: round.chosen,
      pose: this.pose(),
      wrong: this.wrongPick(),
      tries: round.attempts,
      combo: this.combo(),
      hat: this.hat(),
      heron,
    };
  });
  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly pondStage = viewChild<ThreeStage<PondFrame>>('pond');
  /** The pond is on screen and not holding back for the 3D world, so the snack can be read. */
  private readonly pondShown = computed(() => {
    const stage = this.pondStage();
    return !!stage && !stage.covered();
  });
  /** The first snack waits, heron and all, until its numbers can be seen. */
  private snackWaitsForPond = false;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private shake?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  private heronTimer?: ReturnType<typeof setTimeout>;
  private tick?: ReturnType<typeof setInterval>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private coachings = 0;
  private repeats = 0;
  private coachedAt = -10;
  private silentSteal = false;
  private heronDue = 0;
  private heronRemaining = 0;
  private flightLength = 1;
  private floatId = 0;
  constructor() {
    effect(() => {
      if (this.started()) this.p.explore('numbers');
    });
    // The level list plays the calypso calmly; the band joins in when the feeding starts.
    effect(() => {
      this.levelId();
      untracked(() => this.music.play(POND_MUSIC, 0));
    });
    effect(() => {
      if (!this.pondShown()) return;
      untracked(() => {
        if (!this.snackWaitsForPond) return;
        this.snackWaitsForPond = false;
        if (this.started() && this.round().phase === 'ready' && !this.coach())
          this.beginSnack(true);
      });
    });
    // The pond's code downloads while the child reads the trick, so it is up when play starts.
    afterNextRender(() => preloadWorld(this.document, this.loadPond));
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.shake);
      clearTimeout(this.bannerTimer);
      clearTimeout(this.heronTimer);
      clearInterval(this.tick);
      clearTimeout(this.idleTimer);
    });
  }
  protected t(key: CrocodileMessageKey, values: Record<string, string | number> = {}) {
    return crocodileText(this.i.locale(), key, { total: this.roundLength(), ...values });
  }
  protected levelKey(stage: number) {
    return `crocodile${stage}` as MessageKey;
  }
  protected helpKey(stage: number) {
    return `crocodile${stage}Help` as MessageKey;
  }
  /** A side for screen readers: the leaf has a name. */
  protected spoken(side: Side): string {
    return side.text.replaceAll(LEAF, ` ${this.t('leaf')} `).trim();
  }
  /** What this level is about; a school-book lesson has no level line, so the rule itself. */
  protected readonly trick = computed(() => {
    const stage = this.stage();
    return stage ? this.i.t(this.helpKey(stage.stage)) : this.t('trickExample');
  });
  /** Number tiles, round signs between them, and the small word in "½ of 16". */
  protected tokens(side: Side): readonly SideToken[] {
    return side.text.split(' ').map((text) => ({
      text,
      kind: OPERATORS.has(text) ? 'operator' : /^\p{L}+$/u.test(text) ? 'word' : 'tile',
    }));
  }
  /**
   * A lesson's side in the child's language, written the pond's way: halves as "½ von 16 €", like
   * the pond's own halving level, and the signs as the child's school writes them ("7 · 2",
   * "35 : 5", "4 Z"). A number keeps its unit on its tile, so `12 kg` never splits.
   */
  private lessonSide(text: string, of: string): string {
    const words = questionWords((key) => this.i.t(key));
    return localQuestion(text, { ...words, halfOf: `½ ${of}` }).replace(
      /([\d□]) (?=[^\s\d□+−×÷·:=<>≈(),])/gu,
      '$1\u00a0',
    );
  }
  /** Which of the pond's rules fit the lesson's snack on screen, read from its sides. */
  private lessonRuleSkill() {
    const round = this.round();
    const { left, right } = round.questions[Math.min(round.index, this.roundLength() - 1)]!;
    return lessonSkill(`${left.text} ${right.text}`);
  }
  protected label(choice: Comparison) {
    return this.t(choice === '>' ? 'eatsLeft' : choice === '<' ? 'eatsRight' : 'full');
  }
  protected peekAt(choice: Comparison | null) {
    this.peek.set(choice);
  }
  protected selectPace(pace: BubblePace) {
    this.pace.set(pace);
    saveBubblePace(pace);
    if (!this.started()) return;
    clearTimeout(this.idleTimer);
    if (pace === 'off') {
      this.stopHeron();
      if (!this.coach()) this.armIdle();
    } else if (!this.heron() && this.round().phase === 'ready' && !this.coach()) this.launchHeron();
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('.choices')
        ?.focus({ preventScroll: true }),
    );
  }
  /** A hat picked in the wardrobe goes on Kiki at once, in the demo and in the pond. */
  protected wear(hat: HatId) {
    if (hat === this.hat()) return;
    this.scores.wear(hat);
    this.sounds.play('combo');
  }
  protected play() {
    clearTimeout(this.timer);
    clearTimeout(this.bannerTimer);
    this.stopHeron();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.wrongPick.set(null);
    this.banner.set(null);
    this.floats.set([]);
    this.newHat.set(null);
    this.newBest.set(false);
    this.coach.set(null);
    this.coachings = 0;
    this.repeats = 0;
    this.coachedAt = -10;
    this.silentSteal = false;
    this.snackWaitsForPond = false;
    clearTimeout(this.idleTimer);
    this.started.set(true);
    this.music.hurry(false);
    this.music.play(POND_MUSIC, 1);
    this.sounds.play('start');
    if (!hasCoached()) {
      this.showCoach(false);
      return;
    }
    this.beginSnack(true);
  }
  /** Lets the snack on screen begin: the heron takes off, or the calm pond starts its idle clock. */
  private beginSnack(first = false) {
    // While the board waits for the 3D pond its numbers are hidden: no countdown yet.
    if (first && !this.pondShown()) {
      this.snackWaitsForPond = true;
      return;
    }
    if (first && this.timed()) this.callout('heronComing');
    this.launchHeron();
    this.armIdle();
    this.focusChoices();
  }
  private focusChoices() {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>('.choices')
        ?.focus({ preventScroll: true }),
    );
  }
  private showCoach(again: boolean) {
    this.stopHeron();
    clearTimeout(this.idleTimer);
    this.peek.set(null);
    this.coach.set({ again, flip: this.coachings % 2 === 1 });
    this.coachings++;
    if (again) this.repeats++;
    this.coachedAt = this.round().index;
  }
  /** After a snack the child never touched, the coach shows the trick again, but not every time. */
  private coachDue() {
    return this.repeats < MAX_COACHES && this.round().index - this.coachedAt > 2;
  }
  protected closeCoach() {
    if (!this.coach()) return;
    const first = !this.coach()!.again;
    this.coach.set(null);
    markCoached();
    if (this.started() && this.round().phase === 'ready') this.beginSnack(first);
  }
  private armIdle() {
    clearTimeout(this.idleTimer);
    if (this.timed() || this.round().phase !== 'ready') return;
    this.idleTimer = setTimeout(() => {
      const round = this.round();
      if (round.phase === 'ready' && round.attempts === 0 && !this.coach() && this.coachDue())
        this.showCoach(true);
    }, IDLE_COACH);
  }
  /** Tapping a lily pad feeds Kiki that side; tapping Kiki herself says both sides are the same. */
  protected tap(where: 'left' | 'right' | 'center') {
    this.choose(where === 'left' ? '>' : where === 'right' ? '<' : '=');
  }
  protected choose(choice: Comparison) {
    const round = this.round();
    if (!this.started() || round.phase !== 'ready' || this.coach()) return;
    // While Kiki shakes her head after a wrong pick, the next tap waits: a guess needs a look.
    if (this.wrongPick()) return;
    clearTimeout(this.idleTimer);
    if (choice !== this.question().answer) {
      this.round.set({
        ...round,
        attempts: round.attempts + 1,
        ...slip(round),
        streak: 0,
      });
      this.wrongPick.set(choice);
      this.sounds.play('wrong');
      this.followBand();
      clearTimeout(this.shake);
      this.shake = setTimeout(() => this.wrongPick.set(null), 900);
      return;
    }
    this.wrongPick.set(null);
    // Only a first-try snack keeps the combo growing; a corrected one still scores base points.
    const streak = round.attempts === 0 ? round.streak + 1 : 0;
    const bonus = this.shooHeron();
    const points = snackPoints(this.kind(), streak) + bonus;
    this.round.set({
      ...round,
      phase: 'chomping',
      chosen: choice,
      streak,
      score: round.score + points,
    });
    this.floats.update((floats) => [...floats, { id: ++this.floatId, points }]);
    this.sounds.play(choice === '=' ? 'splash' : 'chomp', Math.max(0, streak - 1));
    this.followBand();
    if (streak === 6) this.callout('frenzy');
    else if (streak === 3) this.callout('comboOn');
    else if (bonus >= 15) this.callout('quick');
    else if (this.comeback() && round.attempts === 0) this.callout('gotItNow');
    else if (this.kind() === 'golden') this.sounds.play('golden');
    this.timer = setTimeout(() => this.advance(), CHOMP_DELAY);
  }
  private callout(banner: Banner) {
    this.banner.set(banner);
    this.sounds.play(
      banner === 'frenzy'
        ? 'frenzy'
        : banner === 'comboOn' || banner === 'quick'
          ? 'combo'
          : banner === 'goldenSnack' || banner === 'gotItNow'
            ? 'golden'
            : banner === 'heronComing' || banner === 'snackBack'
              ? 'swoop'
              : 'boss',
    );
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_DELAY);
  }
  private launchHeron() {
    if (!this.timed() || this.round().phase !== 'ready') return;
    const answer = this.question().answer;
    const duration = this.flightTime();
    this.heron.set({
      target: answer === '>' ? 'left' : answer === '<' ? 'right' : 'center',
      duration,
      due: Date.now() + duration,
      state: 'flying',
      paused: false,
    });
    this.heronRemaining = this.flightLength = duration;
    this.armHeron();
  }
  private armHeron() {
    this.heronDue = Date.now() + this.heronRemaining;
    this.heron.update((heron) => heron && { ...heron, due: this.heronDue });
    this.heronTimer = setTimeout(() => this.steal(), this.heronRemaining);
    const countdown = () => {
      const left = Math.max(0, this.heronDue - Date.now());
      this.flightSeconds.set(Math.ceil(left / 1000));
      this.flightLeft.set(left / this.flightLength);
      // The band hurries while the heron is about to land.
      this.music.hurry(left > 0 && left <= HURRY_MS);
    };
    countdown();
    clearInterval(this.tick);
    this.tick = setInterval(countdown, 250);
  }
  private stopTick() {
    clearInterval(this.tick);
    this.tick = undefined;
    this.music.hurry(false);
  }
  /** Everything plays in a feeding frenzy and for the last two snacks. */
  private followBand() {
    const round = this.round();
    this.music.intensity(this.frenzy() || round.index >= this.roundLength() - 2 ? 2 : 1);
  }
  /** Returns the quick bonus for beating the heron, or 0 when it is not racing. */
  private shooHeron(): number {
    const heron = this.heron();
    if (!heron || heron.state !== 'flying') return 0;
    clearTimeout(this.heronTimer);
    this.stopTick();
    const remaining = Math.max(0, this.heronDue - Date.now()) / heron.duration;
    this.heron.set({ ...heron, state: 'shooed', paused: false });
    this.sounds.play('shoo');
    return quickBonus(remaining);
  }
  private steal() {
    const round = this.round();
    const heron = this.heron();
    if (round.phase !== 'ready' || !heron) return;
    this.silentSteal = round.attempts === 0;
    this.wrongPick.set(null);
    this.peek.set(null);
    this.stopTick();
    this.flightSeconds.set(0);
    this.flightLeft.set(0);
    this.heron.set({ ...heron, state: 'stole', paused: false });
    this.round.set({
      ...round,
      phase: 'stolen',
      ...slip(round),
      stolen: round.stolen + 1,
      streak: 0,
    });
    this.sounds.play('steal');
    this.timer = setTimeout(() => this.advance(), CHOMP_DELAY);
  }
  private stopHeron() {
    clearTimeout(this.heronTimer);
    this.heronTimer = undefined;
    this.stopTick();
    this.heron.set(null);
    this.flightLeft.set(1);
  }
  protected visibilityChanged() {
    const heron = this.heron();
    if (!heron || heron.state !== 'flying' || this.round().phase !== 'ready') return;
    if (this.document.hidden && !heron.paused) {
      clearTimeout(this.heronTimer);
      this.stopTick();
      this.heronRemaining = Math.max(0, this.heronDue - Date.now());
      this.heron.set({ ...heron, paused: true });
    } else if (!this.document.hidden && heron.paused) {
      this.heron.set({ ...heron, paused: false });
      this.armHeron();
    }
  }
  private advance() {
    const round = this.missedComesBack(this.round());
    this.floats.set([]);
    this.peek.set(null);
    this.stopHeron();
    if (round.index + 1 < round.questions.length) {
      const index = round.index + 1;
      this.round.set({ ...round, index, attempts: 0, phase: 'ready', chosen: null });
      const kind = snackKind(index, round.golden, round.questions.length);
      if (kind === 'boss') this.callout('bossSnack');
      else if (kind === 'golden') this.callout('goldenSnack');
      else if (round.back.has(index)) this.callout('snackBack');
      this.followBand();
      const silent = round.phase === 'stolen' && this.silentSteal;
      this.silentSteal = false;
      if (silent && this.coachDue()) this.showCoach(true);
      else this.beginSnack();
      return;
    }
    const hatsBefore = this.ownedHats();
    this.round.set({ ...round, phase: 'complete' });
    this.levelCompletion.record();
    this.newBest.set(this.scores.record(this.bestKey(), round.score));
    const unlocked = this.ownedHats().find((hat) => !hatsBefore.includes(hat)) ?? null;
    this.newHat.set(unlocked);
    // A hat just won goes straight on, so the child sees Kiki wear it.
    if (unlocked) this.scores.wear(unlocked.id);
    // The winner's fanfare by stars; a new hat and a new best ring out once it has had its moment.
    const after = Math.min(this.music.win(roundStars(round.mistakes)), 2200) / 1000;
    if (unlocked) this.sounds.play('hat', 0, after);
    if (this.newBest()) this.sounds.play('best', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }
  /**
   * A snack the child needed help with, or lost to the heron, swims back a little later with its
   * sides swapped, so they meet it again and answer it on their own.
   */
  private missedComesBack(round: Round): Round {
    const missed = round.attempts > 0 || round.phase === 'stolen';
    if (!missed || round.returns >= MAX_RETURNS) return round;
    const line = returnSnack(round, round.index);
    if (line.questions.length === round.questions.length) return round;
    return { ...round, ...line, returns: round.returns + 1 };
  }
  protected onKey(event: KeyboardEvent) {
    if (
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !this.started() ||
      this.coach()
    )
      return;
    const choice = {
      ArrowLeft: '>',
      ArrowRight: '<',
      ArrowDown: '=',
      '<': '<',
      '>': '>',
      '=': '=',
    }[event.key] as Comparison | undefined;
    if (!choice) return;
    event.preventDefault();
    this.choose(choice);
  }
  private fresh(): Round {
    const stage = this.stage();
    const lesson = this.lesson();
    // A lesson's snacks are its own sums, compared with numbers or with each other.
    const drawn = lesson
      ? lessonComparisons(lesson.id, LESSON_SNACKS)
      : stage
        ? createComparisonRound(stage)
        : [];
    const questions = drawn.length
      ? drawn
      : Array<ComparisonQuestion>(stage?.snacks ?? ROUND_LENGTH).fill({
          left: { text: '1', value: 1 },
          right: { text: '2', value: 2 },
          answer: '<',
        });
    return {
      questions,
      golden: goldenSnacks(Math.random, questions.length),
      back: new Set(),
      index: 0,
      mistakes: 0,
      missed: 0,
      stolen: 0,
      returns: 0,
      streak: 0,
      attempts: 0,
      score: 0,
      phase: 'ready',
      chosen: null,
    };
  }
}
