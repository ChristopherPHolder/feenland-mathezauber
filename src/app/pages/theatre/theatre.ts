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
  TimeTrack,
} from '@feenland/ui';
import { factKey, isChartFact } from '../../core/facts/fact-key';
import { FactMemory } from '../../core/facts/fact-memory';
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
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { whenSceneShows } from '../../shared/three/scene-loading';
import { TimeChain } from '../../shared/time-chain';
import { TheatreDemo } from './theatre-demo';
import { CURTAIN_SECONDS, TheatreFrame } from './theatre-frame';
import { GUIDE_KEY, GUIDED_STORIES, IDLE_GUIDE } from './theatre-guide';
import { answerHint, planHint, sumHint } from './theatre-hints';
import {
  createRound,
  GOLDEN_STREAK,
  isMastered,
  parseTheatrePace,
  patienceSeconds,
  showStars,
  type Story,
  storyPoints,
  THEATRE_PACES,
  type TheatrePace,
  theatrePosition,
  theatreStage,
  theatreStages,
  type Told,
  withComeback,
} from './theatre-rounds';
import { theatreLevels, TOTAL_STAGES } from './theatre-levels';
import { theatreText, type TheatreMessageKey } from './theatre-messages';
import { planParts, stripsOf, TheatrePlan, TheatreStrips } from './theatre-plan';
import { type PlayId, playOf } from './theatre-plays';
import { TheatrePoster } from './theatre-poster';
import { TheatreScene } from './theatre-scene';
import { TheatreScores } from './theatre-scores';
import { type Beat, performanceOf, questionTableau, type Tableau } from './theatre-script';
import { TheatreSounds } from './theatre-sounds';
import { ASKS, storyText } from './theatre-stories';
import { type Happening, type Plan, type Sum, sumKey, sumText, sumValue } from './theatre-sums';
import { THEATRE_MUSIC } from './theatre-music';

/**
 * What the child does now. Every story ends with the answer; before that the child says what
 * happens (and asks for the number that is `missing`) and finds the `sum`, or picks the story
 * (`card`) or the question (`ask`) for a given sum, or puts the sentences in `order`.
 */
type Step = 'card' | 'ask' | 'order' | 'plan' | 'missing' | 'sum' | 'answer' | 'ending';
/** The step a story begins with. */
const firstStep = ({ cards, asks, plans, mixed }: Story): Step =>
  cards ? 'card' : asks ? 'ask' : plans.length ? 'plan' : mixed ? 'order' : 'sum';

/** A sentence or a question to choose. */
interface LineCard {
  readonly key: string;
  readonly text: string;
  readonly tried: boolean;
  /** The sentence's place in the row, once it has one. */
  readonly place: number | null;
}
type RewardKind = 'fit' | 'first' | 'golden' | 'finale';

interface Round {
  /** Counts the shows, so the stage never takes a new set for the old one. */
  readonly show: number;
  /** The show's stories; a second chance joins them before the finale. */
  readonly stories: readonly Story[];
  /** For each story: null, or the place of the story this one is the second chance for. */
  readonly comebackOf: readonly (number | null)[];
  readonly index: number;
  readonly step: Step;
  /** The choices of this step that did not fit; they stay on the table, dimmed. */
  readonly tried: readonly string[];
  /** Every slip in this story, whatever the step. */
  readonly slips: number;
  /** Sentences that stand in their place already (`order`). */
  readonly placed: number;
  /** The missing number has been told. */
  readonly found: boolean;
  /** Slips in this step alone. */
  readonly stepSlips: number;
  readonly typed: string;
  /** The answer that was off, as the cloth still shows it. */
  readonly off: number | null;
  readonly hint: readonly TheatreMessageKey[];
  readonly restless: boolean;
  readonly score: number;
  readonly gain: number;
  readonly tags: readonly TheatreMessageKey[];
  readonly reward: RewardKind | null;
  readonly streak: number;
  readonly bestStreak: number;
  /** Whether each story solved was right first time in every step. */
  readonly results: readonly boolean[];
  readonly complete: boolean;
  readonly cheers: number;
  readonly slipCount: number;
}

const PACE_KEY = 'feenland.theatre-pace.v1';
const BANNER_TIME = 2600;
/** How long the ending stays before the next story comes by itself, in ms. */
const ENDING_TIME = 6500;
/** The band hurries for the audience's last patient seconds (at most the last third). */
const HURRY_SECONDS = 6;
const CURTAIN = CURTAIN_SECONDS * 1000;
const MOST_DIGITS = 3;

const PLAN_NAMES: Readonly<Record<Happening, TheatreMessageKey>> = {
  together: 'planTogether',
  away: 'planAway',
  compare: 'planCompare',
  groups: 'planGroups',
  share: 'planShare',
  unknown: 'planUnknown',
};

@Component({
  selector: 'app-theatre',
  imports: [
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    NumberPad,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    TheatreDemo,
    TheatrePlan,
    TheatrePoster,
    TheatreScene,
    TheatreStrips,
    ThreeStage,
    TimeTrack,
  ],
  providers: [GameMusic, TheatreSounds],
  templateUrl: './theatre.html',
  styleUrls: [
    './theatre.css',
    './theatre-play.css',
    './theatre-lines.css',
    './theatre-play-motion.css',
    './theatre-fit.css',
  ],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class Theatre {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly facts = inject(FactMemory);
  protected readonly sounds = inject(TheatreSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(TheatreScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => theatreStage(this.params()?.get('id')) ?? theatreStage('theatre-1')!,
  );
  protected readonly levelId = computed(() => `theatre-${this.stage().stage}`);
  protected readonly position = computed(() => theatrePosition(this.stage()));
  protected readonly levelLinks = theatreStages.map((stage, index) => ({
    stage: stage.stage,
    position: index + 1,
    route: ['/adventure', `theatre-${stage.stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = theatreStages[this.position()];
    return next ? ['/adventure', `theatre-${next.stage}`] : null;
  });

  private shows = 0;
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = THEATRE_PACES;
  protected readonly pace = saved(PACE_KEY, parseTheatrePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly patience = countdown(() => {
    this.patch({ restless: true });
    this.sounds.play('restless');
  });
  protected readonly secondsLeft = this.patience.secondsLeft;
  protected readonly patienceTotal = this.patience.total;
  protected readonly patienceShare = this.patience.share;
  protected readonly inTime = computed(() => this.round().tags.includes('inTimeBonus'));
  protected readonly banner = signal<TheatreMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newPoster = signal<'new' | 'gold' | null>(null);

  protected readonly coachOpen = signal(false);
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_STORIES);
  private readonly idle = signal(false);

  // ---- The stage ------------------------------------------------------------------------------

  /** The little move that is being acted; null while the stage stands at the question. */
  protected readonly acting = signal<number | null>(null);
  protected readonly curtain = signal(true);

  protected readonly story = computed(() => this.round().stories[this.round().index]);
  protected readonly text = computed(() =>
    storyText(this.i.locale(), this.story(), this.round().found),
  );
  private readonly performance = computed(() => performanceOf(this.story()));
  private readonly beat = computed<Beat | null>(() => {
    const at = this.acting();
    return at === null ? null : (this.performance().story[at] ?? null);
  });
  /** Which sentence is being acted; every sentence is lit once the story has been told. */
  protected readonly actedLine = computed(() => {
    const line = this.beat()?.line;
    return line === undefined ? null : line === 'ask' ? this.text().lines.length : +line;
  });
  protected readonly ended = computed(() => this.round().step === 'ending');
  protected readonly finale = computed(
    () => this.round().index === this.round().stories.length - 1,
  );
  protected readonly golden = computed(() => this.round().streak >= GOLDEN_STREAK);
  /** This story is a second chance at a kind of story that took more than one try. */
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
  /** The child picks the story for a given sum. */
  protected readonly making = computed(() => this.story().cards !== null);

  protected readonly frame = computed<TheatreFrame>(() => {
    const round = this.round();
    const { ending } = this.performance();
    const beat = this.ended() ? ending.at(-1)! : this.beat();
    return {
      story: round.show * 100 + round.index,
      place: playOf(this.story().play).place,
      tableau: beat?.tableau ?? this.standing(),
      asked: round.off === null ? '?' : `${round.off}`,
      curtain: this.curtain() || round.complete,
      patience:
        this.timed() && this.patienceTotal() > 0 && !this.ended() ? this.patienceShare() : null,
      timed: this.timed(),
      restless: round.restless && !this.ended(),
      golden: this.golden(),
      finale: this.finale(),
      finished: round.complete,
      cheers: round.cheers,
      slips: round.slipCount,
    };
  });
  /** The stage while nobody moves. */
  private standing(): Tableau {
    const { step, placed, found } = this.round();
    const { story, given, found: told } = this.performance();
    const last = story.at(-1)!;
    if (step === 'card' || (step === 'order' && !placed)) return story[0]!.tableau;
    if (step === 'order') return story.filter(({ line }) => line === placed - 1).at(-1)!.tableau;
    if (step === 'ask') return given!;
    return (found ? told! : last.tableau) as Tableau;
  }
  protected readonly loadWorld = earlyWorld<TheatreFrame>(() =>
    import('./theatre-world').then((m) => m.TheatreWorld),
  );
  private readonly scene = viewChild<ThreeStage<TheatreFrame>>('scene');

  // ---- The choices ----------------------------------------------------------------------------

  protected readonly planCards = computed(() => {
    const { tried } = this.round();
    return this.story().plans.map((plan) => ({
      plan,
      name: this.planName(plan),
      tried: tried.includes(plan),
    }));
  });
  protected readonly sumCards = computed(() => {
    const { tried } = this.round();
    return this.story().sums.map((sum) => ({
      sum,
      key: sumKey(sum),
      text: this.sumLine(sum),
      tried: tried.includes(sumKey(sum)),
    }));
  });
  protected readonly storyCards = computed(() => {
    const { tried } = this.round();
    return (this.story().cards ?? []).map((told, index) => ({
      told,
      index,
      lines: storyText(this.i.locale(), told),
      frame: this.stillFrame(told),
      tried: tried.includes(told.play),
    }));
  });
  /** Sentences or questions to choose from, where a step has them. */
  protected readonly lineCards = computed<readonly LineCard[] | null>(() => {
    const { step, tried, placed } = this.round();
    const story = this.story();
    const locale = this.i.locale();
    const card = (key: string, text: string, place: number | null = null): LineCard => ({
      key,
      text,
      tried: tried.includes(key),
      place,
    });
    if (step === 'ask')
      return story.asks!.map((play) =>
        play
          ? card(play, storyText(locale, { ...story, play }).question)
          : card('odd', this.oddQuestion(story)),
      );
    if (step === 'missing') {
      const questions = ASKS[locale].gaps[story.play]!.slice(1);
      return story.mixed!.map((at) => card(`${at}`, questions[at]!));
    }
    if (step !== 'order') return null;
    const { lines, question } = this.text();
    return story.mixed!.map((at) =>
      card(`${at}`, lines[at] ?? question, at < placed ? at + 1 : null),
    );
  });
  private oddQuestion({ play }: Story) {
    const odd = ASKS[this.i.locale()].odd;
    return odd[play] ?? odd[playOf(play).twin as PlayId]!;
  }
  protected readonly sumText = computed(() => this.sumLine(this.story().sum));
  /** A sum that does not come out even gets no "=" before its answer. */
  protected readonly uneven = computed(() => !Number.isInteger(sumValue(this.story().sum)));
  /** From the second slip at the sum on: how the numbers belong together, as paper strips. */
  protected readonly strips = computed(() => {
    const { step, stepSlips } = this.round();
    return step === 'sum' && stepSlips >= 2 ? stripsOf(this.story()) : null;
  });

  protected readonly question = computed(() => {
    switch (this.round().step) {
      case 'card':
        return this.t('askCard');
      case 'ask':
        // The sum stays in one piece at the end of a line.
        return this.t('askQuestion', { sum: this.sumText().replaceAll(' ', '\u00a0') });
      case 'missing':
        return this.t('askMissing');
      case 'order':
        return this.t(this.round().placed ? 'askNext' : 'askFirst');
      case 'plan':
        return this.t('askPlan');
      case 'sum':
        return this.t('askSum');
      default:
        return this.text().question;
    }
  });

  protected readonly hintText = computed(() =>
    this.round()
      .hint.map((key) => this.t(key))
      .join(' '),
  );

  /**
   * What hops to say "here": the whole row of cards or the whole pad, never one choice, and only
   * while nothing has been tried, so it cannot point at the one that is left.
   */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.round().complete || this.coachOpen()) return null;
    if (this.acting() !== null || this.curtain() !== this.behindCurtain()) return null;
    if (!this.learning() && !this.idle()) return null;
    const round = this.round();
    if (round.step === 'ending') return 'next';
    if (round.step === 'answer') return round.typed ? null : 'pad';
    return round.tried.length ? null : 'cards';
  });

  /** The child finds the story before the curtain opens. */
  private behindCurtain(): boolean {
    const { step, placed } = this.round();
    return step === 'card' || (step === 'order' && !placed);
  }

  // ---- Results --------------------------------------------------------------------------------

  protected readonly firstTries = computed(
    () => this.round().results.filter((first) => first).length,
  );
  protected readonly stars = computed(() => showStars(this.firstTries()));
  /** For the play history: the show's own stories; one that came back does not count again. */
  private readonly counts = computed(() => {
    const { results, comebackOf } = this.round();
    const own = results.filter((_, index) => comebackOf[index] === null);
    return roundCounts(own.filter(Boolean).length, own.length);
  });
  private readonly levelCompletion = levelCompletion(this.levelId, () => ({
    stars: this.stars(),
    mastered: isMastered(this.stage(), this.stars()),
    ...this.counts(),
  }));
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** One place per story in the bar; second chances join before the finale. */
  protected readonly slots = computed(() => {
    const { stories, comebackOf } = this.round();
    return stories.map((_, index) => {
      const of = comebackOf[index];
      const finale = index === stories.length - 1;
      return {
        index,
        finale,
        comeback: of !== null,
        key: finale ? 'finale' : of !== null ? `back${of}` : `story${index}`,
      };
    });
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (round.step !== 'ending' || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, TheatreMessageKey> = {
      fit: 'rewardFit',
      first: 'rewardFirst',
      golden: 'rewardGolden',
      finale: 'rewardFinale',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
    };
  });

  /** The programme of the show: each story's sum with its answer, starred for a first try. */
  protected readonly programme = computed(() => {
    const { stories, comebackOf, results } = this.round();
    const line = (story: Story) => this.solvedLine(story);
    return stories.flatMap((story, index) => {
      if (comebackOf[index] !== null) return [];
      const back = comebackOf.indexOf(index);
      const won = back >= 0 && !!results[back];
      const play = playOf(story.play);
      return [
        {
          puppet: play.cast[0] ?? play.crowd!,
          text: line(story),
          first: results[index] ?? false,
          back: back >= 0 ? { text: line(stories[back]), won } : null,
          clean: !!results[index] || won,
        },
      ];
    });
  });

  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.golden() || this.finale() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The story has been acted once, so the audience's patience runs. */
  private told = false;
  private beatTimer?: ReturnType<typeof setTimeout>;
  private curtainTimer?: ReturnType<typeof setTimeout>;
  private advanceTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** The round's first moment waits until the 3D scene is out from behind its loader. */
  private readonly whenSceneShows = whenSceneShows();

  constructor() {
    this.music.follow(this.patience, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(THEATRE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: TheatreMessageKey, values: Record<string, string | number> = {}) {
    return theatreText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `theatre${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as TheatreMessageKey;
  }
  protected readonly example = computed(() => {
    const { example } = theatreLevels[this.position() - 1]!;
    return typeof example === 'function' ? example((key) => this.i.t(key)) : example;
  });
  /** The sum worked out; with what is left over when it does not come out even. */
  protected solvedLine({ sum, answer }: Story): string {
    const [whole, by] = sum.nums as [number, number];
    const line = this.sumLine(sum);
    return Number.isInteger(sumValue(sum))
      ? `${line} = ${answer}`
      : this.t('restSum', { sum: line, n: Math.floor(whole / by), r: whole % by });
  }
  protected sumLine(sum: Sum) {
    return sumText(sum, { times: this.i.t('theatreTimes'), share: this.i.t('divide') });
  }
  protected planName(plan: Plan): string {
    const [first, second] = planParts(plan).map((part) => this.t(PLAN_NAMES[part]));
    return second ? this.t('planThen', { a: first, b: second.toLowerCase() }) : first;
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: patienceSeconds(option.id, this.round().stories[0]) }),
    })),
  );
  protected selectPace(pace: TheatrePace) {
    this.pace.set(pace);
    if (!this.started() || pace !== 'off') return;
    this.patience.clear();
    // Without a clock nobody falls asleep.
    this.patch({ restless: false });
  }

  // ---- The show -------------------------------------------------------------------------------

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.patience.stop();
    this.patience.release('act');
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.facts.startRound();
    this.newBest.set(false);
    this.newPoster.set(null);
    this.curtain.set(true);
    this.started.set(true);
    this.music.play(THEATRE_MUSIC, 1);
    this.sounds.play('start');
    this.beginStory(900);
    this.armIdle();
  }

  /** A new set stands behind the curtain: open it and act, or let the child pick the story. */
  private beginStory(wait = 250) {
    this.told = false;
    this.acting.set(null);
    this.patience.clear();
    if (this.behindCurtain()) {
      // Finding the story, or how it goes, is the thinking.
      this.beginPatience();
      this.focus('.cards button');
      return;
    }
    this.raise(wait);
  }

  private raise(wait: number) {
    clearTimeout(this.curtainTimer);
    this.acting.set(0);
    this.whenSceneShows(() => {
      this.curtainTimer = setTimeout(() => {
        this.curtain.set(false);
        this.sounds.play('curtain');
        this.act(0, CURTAIN);
      }, wait);
    });
  }

  /** Acts the story from one move on; `extra` ms are for the curtain. */
  private act(at: number, extra = 0) {
    clearTimeout(this.beatTimer);
    const beats = this.performance().story;
    const beat = beats[at];
    if (!beat || at >= beats.length - 1) {
      this.actedOut();
      return;
    }
    this.acting.set(at);
    if (at > 0) this.sounds.play(this.clothFalls(at) ? 'cloth' : 'move', at);
    this.beatTimer = setTimeout(() => this.act(at + 1), beat.seconds * 1000 + extra);
  }

  private clothFalls(at: number): boolean {
    const { story } = this.performance();
    const down = (index: number) =>
      story[index].tableau.cloths.filter((cloth) => cloth.down).length;
    return down(at) > down(at - 1);
  }

  /** The story stands at its question. */
  private actedOut() {
    clearTimeout(this.beatTimer);
    this.acting.set(null);
    this.curtain.set(false);
    if (this.told) this.patience.release('act');
    else {
      this.told = true;
      if (!this.making()) this.beginPatience();
      else this.patience.release('act');
    }
    this.armIdle();
    this.focus('.cards button, ui-number-pad button');
  }

  protected skip() {
    if (this.acting() === null) return;
    if (this.round().step === 'order') {
      clearTimeout(this.beatTimer);
      this.acting.set(null);
      return;
    }
    this.whenSceneShows.cancel();
    clearTimeout(this.curtainTimer);
    this.actedOut();
  }

  /** Once more from the start; the audience is patient meanwhile. */
  protected watchAgain() {
    if (this.acting() !== null || this.curtain() || this.ended()) return;
    this.patience.hold('act');
    this.patch({ off: null });
    this.act(0);
    this.focus('.skip');
  }

  private beginPatience() {
    this.patience.start(patienceSeconds(this.pace(), this.story()));
  }

  // ---- Choosing and answering -------------------------------------------------------------------

  private get open() {
    return this.acting() === null && !this.round().complete;
  }

  protected pickCard(told: Told) {
    if (this.round().step !== 'card' || !this.open || this.wasTried(told.play)) return;
    if (told.play !== this.story().play) {
      this.slip(told.play, ['hintCard']);
      return;
    }
    this.sounds.play('card', 0);
    this.patience.hold('act');
    this.toStep('answer');
    this.raise(500);
  }

  protected pickLine(key: string) {
    const { step, placed } = this.round();
    if (this.wasTried(key) || this.round().complete) return;
    if (step === 'order') this.pickSentence(+key, placed);
    else if (!this.open) return;
    else if (step === 'ask') {
      if (key !== this.story().play) return this.slip(key, ['hintQuestion']);
      this.sounds.play('card', 0);
      this.toStep('answer');
      this.focus('ui-number-pad button');
    } else if (step === 'missing') {
      if (key !== '0') return this.slip(key, ['hintAsk']);
      this.sounds.play('card', 0);
      this.toStep('sum');
      this.patch({ found: true });
      this.focus('.cards button');
    }
  }

  /** The next sentence of the story: the puppets act it as soon as it stands in its place. */
  private pickSentence(line: number, placed: number) {
    if (line < placed) return;
    if (line > placed) return this.slip(`${line}`, ['hintSentence']);
    this.sounds.play('card', line);
    this.patch({ placed: placed + 1, tried: [], hint: [] });
    if (line === this.text().lines.length) {
      // The question stands: the story is whole, and the stage goes to its end.
      clearTimeout(this.beatTimer);
      this.acting.set(null);
      this.curtain.set(false);
      this.told = true;
      this.toStep('sum');
      this.focus('.cards button');
      return;
    }
    this.whenSceneShows(() => {
      const opens = this.curtain();
      this.curtain.set(false);
      if (opens) this.sounds.play('curtain');
      this.actLine(line, opens ? CURTAIN : 0);
    });
  }

  /** Acts one sentence, and stays where it ends. */
  private actLine(line: number, extra: number) {
    clearTimeout(this.beatTimer);
    const beats = this.performance().story;
    const move = (at: number, more = 0) => {
      const beat = beats[at];
      if (beat?.line !== line) return this.acting.set(null);
      this.acting.set(at);
      if (at > 0) this.sounds.play(this.clothFalls(at) ? 'cloth' : 'move', at);
      this.beatTimer = setTimeout(() => move(at + 1), beat.seconds * 1000 + more);
    };
    move(
      beats.findIndex((beat) => beat.line === line),
      extra,
    );
  }

  protected pickPlan(plan: Plan) {
    if (this.round().step !== 'plan' || !this.open || this.wasTried(plan)) return;
    if (plan !== this.story().plan) {
      this.slip(plan, [planHint(this.story(), plan)]);
      return;
    }
    this.sounds.play('card', 0);
    this.toStep(plan === 'unknown' ? 'missing' : 'sum');
    this.focus('.cards button');
  }

  protected pickSum(sum: Sum) {
    const key = sumKey(sum);
    if (this.round().step !== 'sum' || !this.open || this.wasTried(key)) return;
    if (key !== sumKey(this.story().sum)) {
      this.slip(key, [sumHint(this.story(), sum)]);
      return;
    }
    this.sounds.play('card', 1);
    this.toStep('answer');
    this.focus('ui-number-pad button');
  }

  protected digit(digit: number) {
    const round = this.round();
    if (round.step !== 'answer' || !this.open || round.typed.length >= MOST_DIGITS) return;
    this.sounds.play('key');
    this.patch({ typed: round.typed === '0' ? `${digit}` : round.typed + digit, off: null });
  }
  protected erase() {
    this.patch({ typed: this.round().typed.slice(0, -1), off: null });
  }
  protected submit() {
    const round = this.round();
    if (round.step !== 'answer' || !this.open || !round.typed) return;
    const story = this.story();
    const value = Number(round.typed);
    const right = value === story.answer;
    this.remember(story, right);
    if (right) {
      this.solved();
      return;
    }
    const help = answerHint(story, value);
    this.slip(
      round.typed,
      help === 'hintOther' ? [help] : [value < story.answer ? 'tooFew' : 'tooMany', help],
    );
    this.patch({ typed: '', off: value });
  }

  /** A plain sum answered for the first time, before any help with it, goes into the memory. */
  private remember({ sum }: Story, right: boolean) {
    const key = sumKey(sum);
    if (this.uneven() || this.round().stepSlips || sum.ops.length > 1) return;
    if (!isChartFact(factKey(key))) return;
    if (right) this.facts.known(key);
    else this.facts.missed(key);
  }

  private wasTried(choice: string) {
    return this.round().tried.includes(choice);
  }

  private toStep(step: Step) {
    this.patch({ step, tried: [], stepSlips: 0, hint: [], typed: '', off: null });
  }

  private slip(choice: string, hint: readonly TheatreMessageKey[]) {
    const round = this.round();
    this.patch({
      tried: [...round.tried, choice],
      slips: round.slips + 1,
      stepSlips: round.stepSlips + 1,
      slipCount: round.slipCount + 1,
      streak: 0,
      hint,
    });
    this.sounds.play('oops');
  }

  private solved() {
    const round = this.round();
    const firstTry = round.slips === 0;
    const inTime = this.timed() && this.patienceTotal() > 0 && !round.restless;
    this.patience.stop();
    const golden = round.streak >= GOLDEN_STREAK && firstTry;
    const finale = this.finale();
    const gain = storyPoints({ firstTry, inTime, golden, finale }) + this.chain.add(inTime);
    const streak = firstTry ? round.streak + 1 : 0;
    const tags: TheatreMessageKey[] = [];
    if (firstTry && this.comeback()) tags.push('comebackTag');
    else if (firstTry && (golden || finale)) tags.push('firstTryTag');
    if (inTime) tags.push('inTimeBonus');
    const plan = firstTry ? round : withComeback(this.stage(), round, round.index);
    this.patch({
      stories: plan.stories,
      comebackOf: plan.comebackOf,
      step: 'ending',
      tried: [],
      hint: [],
      off: null,
      score: round.score + gain,
      gain,
      tags,
      reward: finale ? 'finale' : golden ? 'golden' : firstTry ? 'first' : 'fit',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      results: [...round.results, firstTry],
      cheers: round.cheers + 1,
    });
    if (this.guide.add() >= GUIDED_STORIES) this.learning.set(false);
    this.sounds.play('reveal', streak);
    this.sounds.play('applause', 0, 0.55);
    if (streak === GOLDEN_STREAK) this.sounds.play('golden', 0, 0.7);
    clearTimeout(this.advanceTimer);
    this.advanceTimer = setTimeout(() => this.next(), ENDING_TIME);
    this.focus('.next');
  }

  protected next() {
    clearTimeout(this.advanceTimer);
    const round = this.round();
    if (round.step !== 'ending' || round.complete || this.curtain()) return;
    if (round.index + 1 < round.stories.length) {
      const index = round.index + 1;
      this.curtain.set(true);
      this.sounds.play('curtain');
      clearTimeout(this.curtainTimer);
      this.curtainTimer = setTimeout(() => {
        this.patch({
          index,
          step: firstStep(round.stories[index]),
          tried: [],
          slips: 0,
          placed: 0,
          found: false,
          stepSlips: 0,
          typed: '',
          off: null,
          hint: [],
          restless: false,
          reward: null,
        });
        if (index === round.stories.length - 1) {
          this.showBanner('finaleBanner');
          this.sounds.play('finale');
        } else if (round.comebackOf[index] !== null) this.showBanner('comebackBanner');
        else if (round.streak === GOLDEN_STREAK) this.showBanner('goldenBanner');
        this.beginStory();
      }, CURTAIN);
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score, this.stars());
    this.newBest.set(result.best);
    this.newPoster.set(result.poster);
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.poster) this.sounds.play('poster', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Digits type the answer, Enter submits it or goes on. */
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
    const { step } = this.round();
    if (event.key === 'Enter') {
      const button = target?.closest('button, a');
      // Enter on a digit that kept the focus still means "done", like on any keyboard.
      if (event.repeat || (button && !(step === 'answer' && button.closest('ui-number-pad .keys'))))
        return;
      if (step === 'answer' && this.round().typed) {
        event.preventDefault();
        this.submit();
      } else if (step === 'ending') {
        event.preventDefault();
        this.next();
      }
    } else if (step === 'answer' && /^\d$/.test(event.key)) this.digit(Number(event.key));
    else if (step === 'answer' && event.key === 'Backspace') this.erase();
  }

  // ---- Status -----------------------------------------------------------------------------------

  protected statusText() {
    const round = this.round();
    if (round.step === 'ending') {
      if (round.slips === 0) return this.t(this.comeback() ? 'statusBackWon' : 'statusFirst');
      return this.t(round.comebackOf.includes(round.index) ? 'statusBack' : 'statusFit');
    }
    if (round.restless && !round.hint.length) return this.t('restless');
    return '';
  }

  // ---- Helpers ----------------------------------------------------------------------------------

  /** A story card's picture: the stage as it stands at the question. */
  private stillFrame(told: Told): TheatreFrame {
    return {
      story: 0,
      place: playOf(told.play).place,
      tableau: questionTableau(told),
      asked: '?',
      curtain: false,
      patience: null,
      timed: false,
      restless: false,
      golden: false,
      finale: false,
      finished: false,
      cheers: 0,
      slips: 0,
    };
  }

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  protected openCoach() {
    // Not while the curtain runs: the next set is being put up behind it.
    if (!this.started() || this.coachOpen() || (this.curtain() && !this.behindCurtain())) return;
    // A story that is being acted jumps to its question; "Watch again" plays it afterwards.
    this.skip();
    clearTimeout(this.idleTimer);
    clearTimeout(this.advanceTimer);
    this.idle.set(false);
    this.patience.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.patience.release('coach');
    this.armIdle();
    this.focus('.help');
  }

  private showBanner(key: TheatreMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  protected sceneReady() {
    return this.scene()?.ready() ?? false;
  }

  private stopTimers() {
    this.whenSceneShows.cancel();
    clearTimeout(this.beatTimer);
    clearTimeout(this.curtainTimer);
    clearTimeout(this.advanceTimer);
    clearTimeout(this.idleTimer);
    clearTimeout(this.bannerTimer);
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(
          selector
            .split(',')
            .map((part) => `${part.trim()}:not([disabled])`)
            .join(', '),
        )
        ?.focus({ preventScroll: true }),
    );
  }

  private fresh(): Round {
    const stories = createRound(this.stage());
    return {
      show: ++this.shows,
      stories,
      comebackOf: stories.map(() => null),
      index: 0,
      step: firstStep(stories[0]),
      tried: [],
      slips: 0,
      placed: 0,
      found: false,
      stepSlips: 0,
      typed: '',
      off: null,
      hint: [],
      restless: false,
      score: 0,
      gain: 0,
      tags: [],
      reward: null,
      streak: 0,
      bestStreak: 0,
      results: [],
      complete: false,
      cheers: 0,
      slipCount: 0,
    };
  }
}
