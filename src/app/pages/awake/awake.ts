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
import { AwakeAsk, AwakeBook } from './awake-art';
import { AwakeDemo, demoOf } from './awake-demo';
import { AwakeCards, AwakeDial, AwakeTools, type Card } from './awake-desk';
import { type AwakeFrame, PARTY, READS } from './awake-frame';
import {
  ask,
  AWAKE_PACES,
  type AwakePace,
  CLEVER_POINTS,
  FOUND_POINTS,
  isClever,
  isFound,
  lastReply,
  magpieStep,
  NEAT_POINTS,
  nightSeconds,
  openRound,
  parseAwakePace,
  type Play,
  putOut,
  RACE_POINTS,
  replyTo,
  freshReplies,
  isStreet,
  isUpsideDown,
  sendLetter,
  splitOf,
  starsFor,
  startOf,
  SUN_POINTS,
} from './awake-game';
import { GUIDE_KEY, GUIDED_SEARCHES, IDLE_GUIDE } from './awake-guide';
import { alike, cardsOf, type Question, questionId, type Single } from './awake-house';
import { layoutFor, windowBox } from './awake-layout';
import { TOTAL_STAGES } from './awake-levels';
import { type AwakeMessageKey, awakeText, questionText, residentText } from './awake-messages';
import { AWAKE_MUSIC } from './awake-music';
import { AwakeScene } from './awake-scene';
import { AwakeScores } from './awake-scores';
import { AwakeSounds } from './awake-sounds';
import { awakeStage, awakeStages, placeOf, questionsOf, type Search } from './awake-stages';
import type { AwakeState } from './awake-world';

interface Round {
  /** A number of its own for every search. */
  readonly number: number;
  readonly tasks: readonly Search[];
  readonly at: number;
  readonly play: Play;
  /** The child searches, Flora reads, or everybody sleeps. */
  readonly phase: 'play' | 'found' | 'party';
  /** For every search done: with no more questions than a clever head needs? */
  readonly clever: readonly boolean[];
  /** The lamp is on until the next question. */
  readonly lamp: boolean;
  readonly helped: boolean;
  /** What the last tap did, for the words under the house. */
  readonly said: 'slip' | 'guessWrong' | null;
  readonly slip: number | null;
  readonly origin: number | null;
  /** The lights on the magpie's list. */
  readonly magpie: readonly number[];
  /** The sun is up: the bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  readonly neat: number;
  readonly races: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.awake-pace.v1';
const BANNER_TIME = 1700;
/** The band speeds up for the last seconds before the sunrise (at most the last third). */
const HURRY_SECONDS = 6;

let houses = 0;

@Component({
  selector: 'app-awake',
  imports: [
    AwakeAsk,
    AwakeBook,
    AwakeCards,
    AwakeDemo,
    AwakeDial,
    AwakeScene,
    AwakeTools,
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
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
  providers: [GameMusic, AwakeSounds],
  templateUrl: './awake.html',
  styleUrls: ['./awake.css', './awake-play.css', './awake-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class WhoIsAwake {
  /** Searches done before the sunrise, one after the other, make its bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly sunBase = SUN_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(AwakeSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(AwakeScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => awakeStage(this.params()?.get('id')) ?? awakeStages[0]!,
  );
  /** The number in its id, and its place in the game. */
  protected readonly number = computed(() => this.stage().stage);
  protected readonly position = computed(() => placeOf(this.number()));
  protected readonly levelId = computed(() => `awake-${this.number()}`);
  protected readonly levelLinks = awakeStages.map(({ stage }, n) => ({
    stage,
    place: n + 1,
    route: ['/adventure', `awake-${stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = awakeStages[this.position()];
    return next ? ['/adventure', `awake-${next.stage}`] : null;
  });

  protected readonly film = computed(() => demoOf(this.stage()));
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseAwakePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly night = countdown(() => this.sunComes());
  protected readonly secondsLeft = this.night.secondsLeft;
  protected readonly nightShare = this.night.share;
  protected readonly banner = signal<AwakeMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newStory = signal(false);

  protected readonly coachOpen = signal(false);
  /** On the first searches of a device the cards hop: "take one of us". */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_SEARCHES);
  /** The child has waited a while without a move, or tapped a window before it asked. */
  private readonly idle = signal(false);
  private readonly nudged = signal(false);
  /** "I know who!": the next window tapped is the answer. */
  protected readonly armed = signal(false);
  protected readonly dial = signal(1);
  /** The first of two cards, or those that go into the letter. */
  private readonly picks = signal<readonly Single[]>([]);

  protected readonly task = computed(() => this.round().tasks[this.round().at]!);
  protected readonly play = computed(() => this.round().play);
  protected readonly plates = computed(() => this.task().numbers !== 'none');
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly reply = computed(() => lastReply(this.play()));
  protected readonly stars = computed(() => starsFor(this.round().clever));

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { clever } = this.round();
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(clever.filter(Boolean).length, clever.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** The houses of the round, for the row in the bar on top. */
  protected readonly beads = computed(() => {
    const { tasks, at, clever } = this.round();
    return tasks.map((_, n) => ({
      done: n < clever.length,
      clean: clever[n] === true,
      now: n === at && n >= clever.length,
    }));
  });
  /** One place for every question a clever head needs; more of them come in red. */
  protected readonly asks = computed(() => {
    const { asked, search } = this.play();
    const { length: picked } = search.letter ? this.picks() : [];
    return Array.from({ length: Math.max(search.goal, asked.length + picked) }, (_, n) => ({
      done: n < asked.length,
      picked: n >= asked.length && n < asked.length + picked,
      yes: asked[n]?.yes === true,
      over: n >= search.goal,
    }));
  });

  // ---- The desk ---------------------------------------------------------------------------------------

  protected readonly cards = computed<readonly Card[]>(() => {
    const { play, lamp, phase } = this.round();
    const { pairs, letter, questions } = play.search;
    const now = play.open
      ? freshReplies(play).flatMap(({ question }) => cardsOf(question).map(questionId))
      : [];
    const picks = this.picks().map(questionId);
    return questions.map((question) => ({
      question,
      reply: replyTo(play, question)?.says ?? null,
      now: now.includes(questionId(question)),
      picked: pairs || letter ? picks.includes(questionId(question)) : null,
      // With one card taken, the others say what they would do together with it.
      split: lamp && !play.open && phase === 'play' ? splitOf(play, this.together(question)) : null,
    }));
  });
  /** What a tap on this card would ask: it alone, or it together with the one that is taken. */
  private together(question: Single): Question {
    const [first] = this.play().search.pairs ? this.picks() : [];
    return !first || questionId(first) === questionId(question)
      ? question
      : { kind: 'either', of: [first, question] };
  }
  /** So many cards still go into a letter; fewer when no more are left. */
  private readonly letterSize = computed(() => {
    const { letter, questions } = this.task();
    const left = questions.filter((question) => !replyTo(this.play(), question)).length;
    return Math.min(letter, left);
  });
  /** Null where nobody writes letters. */
  protected readonly letterFull = computed(() =>
    this.task().letter
      ? !this.play().open && !!this.letterSize() && this.picks().length >= this.letterSize()
      : null,
  );
  /** The card that waits for a second one. */
  protected readonly half = computed(() =>
    this.task().pairs && !this.locked() ? (this.picks()[0] ?? null) : null,
  );
  /** Does yes mean no now? Null on every other night. */
  protected readonly upsideDown = computed(() =>
    this.task().fibs ? isUpsideDown(this.play()) : null,
  );
  /** Levels with a few cards leave the house more room. */
  protected readonly fewCards = computed(() =>
    this.stage().searches.every((rules) => rules.dial || questionsOf(rules).length <= 7),
  );
  /** It is time for a question, and the cards may hop. */
  protected readonly cardCalls = computed(
    () =>
      !this.locked() &&
      !this.play().open &&
      !this.armed() &&
      !this.letterFull() &&
      (this.nudged() || (this.learning() && !this.play().asked.length)),
  );

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  private readonly shape = computed(() => {
    const { floors, cols, numbers, placed } = this.task();
    const fixed = numbers === 'inOrder' || placed;
    return { floors, cols, fixed, plates: numbers !== 'none' };
  });
  private readonly layout = computed(() => {
    const { width, height } = this.size();
    // The same place all round long: the house must not jump when the sun is up.
    return layoutFor(width, height, this.shape(), { timed: this.timed() });
  });

  protected readonly frame = computed<AwakeFrame>(() => {
    const { number, play, phase, slip, origin, late, magpie } = this.round();
    const { search } = play;
    return {
      game: number,
      ...this.shape(),
      residents: search.residents,
      lit: phase === 'party' ? [] : play.lit,
      origin,
      cut: search.dial && phase === 'play' && this.started() ? this.dial() : null,
      asks: play.asked.length,
      slips: play.slips,
      slip,
      taps: play.open || this.armed(),
      found: phase === 'play' ? null : search.awake,
      dawn: this.timed() ? (late ? 1 : 1 - this.nightShare()) : null,
      magpie: search.magpie ? magpie.length : null,
      upsideDown: this.upsideDown(),
      story: this.number(),
      mood: phase,
    };
  });
  protected readonly view = computed<AwakeState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
  }));
  protected readonly loadWorld = earlyWorld<AwakeState>(() =>
    import('./awake-world').then((m) => m.AwakeWorld),
  );

  /** A button on every window whose light is on. */
  protected readonly buttons = computed(() => {
    const at = this.layout();
    const { search, lit, open } = this.play();
    const armed = this.armed();
    return search.residents
      .filter(({ id }) => lit.includes(id))
      .map((one) => {
        const who = this.whoText(one.id);
        return {
          id: one.id,
          box: windowBox(at, one.id),
          label: armed ? this.t('guessHere', { who }) : open ? this.t('putOut', { who }) : who,
        };
      });
  });
  private whoText(id: number) {
    const { residents, features, placed, cols } = this.task();
    return residentText(this.i.locale(), residents[id]!, {
      features,
      plates: this.plates(),
      ...(placed && { cols }),
    });
  }

  protected readonly reward = computed(() => {
    const { phase, complete, tasks } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as AwakeMessageKey),
      points: this.t('rewardHouses', { n: tasks.length }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything once all
   * are asleep. Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    const { complete, phase } = this.round();
    return complete ? null : phase === 'party' ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** The end came while the film was open: it waits until that is closed. */
  private endAfterCoach = false;

  constructor() {
    this.music.follow(this.night, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('numbers');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(AWAKE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the windows follow the scene's size, like the camera does.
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

  protected t(key: AwakeMessageKey, values: Record<string, string | number> = {}) {
    return awakeText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `awake${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as AwakeMessageKey;
  }
  protected storyName(stage: number) {
    return this.t(`story${stage}` as AwakeMessageKey);
  }
  private seconds(pace: AwakePace, { search }: Play) {
    return nightSeconds(pace, search.goal, search.residents.length, isStreet(search));
  }
  protected readonly paceOptions = computed(() => {
    // What the round on the card would get; every round of a level is much the same.
    const { tasks } = this.round();
    const usual = (id: AwakePace) =>
      tasks.reduce((sum, search) => sum + this.seconds(id, startOf(search)), 0) / tasks.length;
    return AWAKE_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: Math.round(usual(id) / 5) * 5 }),
    }));
  });

  protected selectPace(pace: AwakePace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.night.clear();
  }

  protected begin() {
    this.chain.reset();
    this.stopTimers();
    this.endAfterCoach = false;
    this.night.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newStory.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(AWAKE_MUSIC, 1);
    this.sounds.play('start');
    this.beginSearch();
  }

  // ---- Moves ----------------------------------------------------------------------------------------------

  /** A card: a question of its own, half of one, or one more for the letter. */
  protected take(question: Single) {
    const { play } = this.round();
    if (this.locked() || play.open) return;
    const { pairs, letter } = play.search;
    if (!pairs && !letter) return this.choose(question);
    const picks = this.picks();
    if (pairs && picks.length) return this.choose(this.together(question));
    const without = picks.filter((one) => questionId(one) !== questionId(question));
    const full = without.length === picks.length && !!letter && picks.length >= this.letterSize();
    this.sounds.play('knock');
    this.armed.set(false);
    this.nudged.set(false);
    this.armIdle();
    if (full) return;
    this.picks.set(without.length < picks.length ? without : [...picks, question]);
    this.patch({ said: null });
  }
  /** The letter goes off, and all the answers come at once. */
  protected sendIt() {
    if (this.locked() || !this.letterFull()) return;
    const next = sendLetter(this.play(), this.picks());
    this.picks.set([]);
    this.armed.set(false);
    this.armIdle();
    this.patch({ play: next, lamp: false, slip: null, origin: null, said: null });
    this.sounds.play('yes');
    if (next.open) this.focus('.window');
  }
  /** A question, or the number on the dial. */
  protected choose(question: Question, guess: number | null = null) {
    const { play } = this.round();
    if (this.locked() || play.open) return;
    const next = ask(play, question);
    const { yes, says, idle } = lastReply(next)!;
    this.picks.set([]);
    this.armed.set(false);
    this.nudged.set(false);
    this.armIdle();
    this.patch({
      play: next,
      lamp: false,
      slip: null,
      origin: guess,
      said: guess !== null && !yes ? 'guessWrong' : null,
    });
    if (isFound(next)) return this.found();
    this.sounds.play(says ? 'yes' : 'no');
    this.showBanner(says ? 'yes' : 'no');
    if (idle || !next.open) this.magpieLooks();
    else this.focus('.window');
  }
  protected touch(id: number) {
    const { play } = this.round();
    if (this.locked()) return;
    if (this.armed()) return this.choose({ kind: 'guess', id }, id);
    if (!play.open) {
      // Nothing to put out yet: the questions show themselves.
      this.sounds.play('knock');
      this.nudged.set(true);
      return;
    }
    const next = putOut(play, id);
    this.armIdle();
    if (next.slips > play.slips) {
      this.sounds.play('slip');
      this.patch({ play: next, slip: id, said: 'slip' });
      return;
    }
    this.patch({ play: next, slip: null, said: null, origin: id });
    this.sounds.play(isStreet(play.search) ? 'wave' : 'out', next.lit.length);
    if (isFound(next)) return this.found();
    if (!next.open) this.magpieLooks();
  }
  /** "I know who!", or rather a question after all. */
  protected know() {
    if (this.locked() || this.play().open) return;
    this.sounds.play('knock');
    this.armed.update((armed) => !armed);
    this.nudged.set(false);
    if (this.armed()) this.focus('.window');
  }
  /** How many would say yes to every question; after an answer, who can sleep now. */
  protected shine() {
    if (this.locked() || this.round().lamp) return;
    this.sounds.play('lamp');
    this.patch({ lamp: true, helped: true });
    this.armed.set(false);
    this.armIdle();
  }
  /** After every question the magpie has one, too. */
  private magpieLooks() {
    const { magpie, play } = this.round();
    this.focus('.card, .go');
    if (!play.search.magpie || magpie.length <= 1) return;
    const left = magpieStep(play.search, magpie);
    // She has nodded off, or had nothing clever to ask.
    if (left.length === magpie.length) return;
    this.patch({ magpie: left });
    if (left.length > 1) return this.sounds.play('magpie');
    this.sounds.play('beaten');
    this.showBanner('magpieBanner');
  }

  /** One light is left. */
  private found() {
    const round = this.round();
    const clever = isClever(round.play);
    const neat = !round.helped && !round.play.slips;
    const inTime = this.timed() && this.night.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    const race = !!round.play.search.magpie && round.magpie.length > 1;
    this.night.stop();
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.showBanner('foundBanner');
    this.sounds.play('found', round.at, 0.2);
    this.patch({
      phase: 'found',
      clever: [...round.clever, clever],
      neat: round.neat + (neat ? 1 : 0),
      quick: round.quick + (inTime ? 1 : 0),
      races: round.races + (race ? 1 : 0),
      score:
        round.score +
        FOUND_POINTS +
        (clever ? CLEVER_POINTS : 0) +
        (neat ? NEAT_POINTS : 0) +
        (inTime ? SUN_POINTS : 0) +
        (race ? RACE_POINTS : 0) +
        extra,
    });
    if (this.guide.add() >= GUIDED_SEARCHES) this.learning.set(false);
    this.later(READS, () => this.nextHouse());
  }
  private nextHouse() {
    const { at, tasks } = this.round();
    if (at + 1 >= tasks.length) return this.party();
    this.patch({ at: at + 1, ...this.searchOf(tasks[at + 1]!) });
    this.beginSearch();
  }

  private sunComes() {
    this.sounds.play('sun');
    this.chain.add(false);
    this.showBanner('sunBanner');
    this.patch({ late: true });
  }

  /** Everybody sleeps; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party' });
    this.night.clear();
    this.sounds.play('party', 0, 0.3);
    this.focus('.after .primary');
    this.later(PARTY, () => {
      if (this.coachOpen()) this.endAfterCoach = true;
      else this.finish();
    });
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'party' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newStory.set(result.first);
    // The winner's fanfare by stars, then the new best and the new story.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Keys: Escape goes back from "I know who!" to the questions. */
  protected onKey(event: KeyboardEvent) {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat ||
      !this.started() ||
      this.coachOpen() ||
      this.round().complete
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    const { key } = event;
    if (key === 'Escape') this.armed.set(false);
    else if (key === 'Enter' && this.round().phase === 'party' && !target?.closest('button, a'))
      this.finish();
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, play, clever, said, lamp } = this.round();
    const { search, asked, open } = play;
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'found') return this.t(clever.at(-1) ? 'statusClever' : 'statusFound');
    if (this.armed()) return this.t('guessWho');
    const reply = this.reply();
    if (open && reply) {
      if (said === 'slip' && !lamp) return this.t('slip');
      if (search.letter) return this.t('letterBack');
      // Those who answer the other way are asleep.
      const who = questionText(this.i.locale(), reply.question, reply.yes ? 'no' : 'yes');
      if (this.stage().helps || lamp) return this.t('lightsOut', { who });
      return this.t(isStreet(search) ? 'halfSleeps' : 'whoSleeps');
    }
    if (search.letter && said !== 'guessWrong') return this.letterText();
    if (lamp && search.dial) {
      const [yes, no] = splitOf(play, { kind: 'over', n: this.dial() });
      return this.t('lampDial', { yes, no });
    }
    if (lamp) return this.t('lampCards');
    if (this.half()) return this.t('askSecond');
    if (said === 'guessWrong') return this.t('guessWrong');
    if (reply?.idle) return this.t('idleAsk');
    return this.t(asked.length ? 'askNext' : this.firstAsk(search));
  });
  /** What is new in this house, before the first question. */
  private firstAsk({ dial, pairs, fibs, numbers }: Search): AwakeMessageKey {
    if (dial) return numbers === 'mixed' ? 'askMixed' : 'askDial';
    if (fibs) return fibs === 'always' ? 'askFib' : 'askTurns';
    return pairs ? 'askPair' : 'askFirst';
  }
  private letterText() {
    const { play, lamp } = this.round();
    if (lamp && this.picks().length) {
      const lit = play.search.residents.filter(({ id }) => play.lit.includes(id));
      const n = alike(lit, this.picks());
      return this.t(n ? 'lampLetter' : 'lampLetterGood', { n });
    }
    if (lamp) return this.t('lampCards');
    if (this.letterFull()) return this.t('letterFull');
    if (play.asked.length && !this.picks().length) return this.t('letterMore');
    return this.t('askLetter', { n: this.letterSize() });
  }
  protected readonly replyText = computed(() => {
    const reply = this.reply();
    const { open, search } = this.play();
    if (!reply || this.locked() || this.armed() || !open || search.letter) return null;
    return {
      yes: reply.says,
      cards: cardsOf(reply.question),
      ask: questionText(this.i.locale(), reply.question, 'q'),
    };
  });
  protected readonly nextTap = computed(() =>
    this.started() && !this.coachOpen() && !this.locked() && this.idle() && !this.round().lamp
      ? 'lamp'
      : null,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clever, tasks } = this.round();
    const stars = this.stars();
    return {
      clever: `${clever.filter(Boolean).length}/${tasks.length}`,
      title: (stars < 3 ? 'done' : 'perfectRound') as AwakeMessageKey,
      help: (['oneStar', 'twoStars', 'threeStars'] as const)[stars - 1]!,
    };
  });
  /** The story of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return awakeStages.map(({ stage }, n) => {
      const mine = found.includes(stage);
      const values = { n: n + 1, name: this.storyName(stage) };
      return { stage, place: n + 1, mine, label: this.t(mine ? 'albumMine' : 'albumFree', values) };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  private beginSearch() {
    const { to, by, dial, numbers } = this.task();
    // Far from the middle: where to ask is the child's to find out. In a mixed house most numbers
    // are small, so there it starts at the big end.
    const share = numbers === 'mixed' ? 0.8 : 0.1;
    if (dial) this.dial.set(Math.max(1, Math.round((to * share) / by)) * by);
    this.picks.set([]);
    this.armed.set(false);
    this.nudged.set(false);
    this.night.start(this.timed() ? this.seconds(this.pace(), this.play()) : 0);
    this.armIdle();
    this.focus('.card, .go');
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
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The night waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.night.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.night.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.finish();
  }

  private showBanner(key: AwakeMessageKey) {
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
    const parts = selector.split(', ').map((one) => `${one}:not([disabled])`);
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(parts.join(', '))
        ?.focus({ preventScroll: true }),
    );
  }

  private searchOf(search: Search) {
    return {
      number: ++houses,
      play: startOf(search),
      phase: 'play',
      lamp: false,
      helped: false,
      said: null,
      slip: null,
      origin: null,
      magpie: search.residents.map(({ id }) => id),
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openRound(this.stage());
    return {
      ...this.searchOf(tasks[0]!),
      tasks,
      at: 0,
      clever: [],
      quick: 0,
      neat: 0,
      races: 0,
      score: 0,
      complete: false,
    };
  }
}
