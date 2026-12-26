import { BookTrail } from '../../core/schoolbook/book-trail';
import { localQuestion, PracticeConfig, practiceLevels, questionWords } from '../../core/practice';
import { lessonById } from '../../core/schoolbook/syllabus';
import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import { FactMemory } from '../../core/facts/fact-memory';
import {
  practiceBattle,
  TRICKY_PER_ROUND,
  trickyQuestions,
  withCampaignMath,
} from './practice-battle';
import { lightningSeconds, thinkingSeconds } from './thinking-time';
import { WavePathComponent } from './wave-path/wave-path.component';
import { CampaignStore, waveStars } from './campaign';
import { WaveReward } from './wave-reward';
import { TOTAL_WAVES, type CampaignRange, parseCampaignRange, waveRange } from './waves';
import { CompletionService } from '../../core/completion';
import { Router } from '@angular/router';
import { GamePause } from './game-pause';
import { SpellBar } from './spell-bar';
import { BattleScene } from './battle-scene';
import { SceneLoading } from '../../shared/three/scene-loading';
import { DOCUMENT } from '@angular/common';
import {
  Component,
  input,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/locale';
import { GameHeader } from '../../shared/game-header';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { Icon, TimeTrack, type TimeTrackState } from '@feenland/ui';
import { OPEN_ROOM, type Room } from './castle-frame';
import {
  advance,
  Battle,
  battleCounts,
  cast,
  freshBattle,
  resolveSpell,
  revealHint,
  spellsFor,
  struckLightning,
  timeOut,
} from './battle';
import { CastleOptions, CastleSettings } from './castle-settings';
import { SlipCallout, SlipKind } from './slip-callout';
import { LostProgress } from './lost-progress';
import { ruleHint } from './rule-hint';
import { GameAudio } from '../../shared/game-audio';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion } from '../../shared/level-completion';
import { gameText, GameMessageKey } from './game-messages';
import { AudioSettings, PlaytestStore } from '../../core/playtest-store';
import { CASTLE_MUSIC } from './castle-music';

/**
 * A long sum may wrap only in front of a sign, so a "+" starts the next line instead of dangling
 * at the end of this one, and 7 · 2 stays whole. Patterns may also wrap after a comma.
 */
/** The open place in a sum. */
const GAP = '□';
const NO_BREAK = String.fromCharCode(0xa0);
const keepTermsTogether = (equation: string) => equation.replace(/(?<!,) (?![+−=<>≈] )/g, NO_BREAK);

@Component({
  selector: 'app-fairy-defense',
  imports: [
    CastleSettings,
    BattleScene,
    SpellBar,
    GamePause,
    WavePathComponent,
    RouterLink,
    Icon,
    GameHeader,
    WaveReward,
    TimeTrack,
    SlipCallout,
    LostProgress,
    LevelWinnings,
    OutsideBook,
  ],
  providers: [GameAudio, GameMusic],
  templateUrl: './fairy-defense.component.html',
  styleUrls: ['./fairy-defense.component.css', './battle-deck.css'],
  host: {
    '[class.battling]': 'started()',
    '(document:visibilitychange)': 'visibilityChanged()',
    '(document:keydown)': 'onKey($event)',
  },
})
export class FairyDefenseComponent {
  readonly practiceConfig = input<PracticeConfig>();
  /** Opened from the school book: the card's round, with no difficulty to pick. */
  private readonly book = inject(BookTrail);
  protected readonly mathRange = signal<CampaignRange>('grow');
  /** The top of the numbers in the wave that is played, or comes next. */
  protected readonly nowRange = computed(() =>
    waveRange(
      this.mathRange(),
      this.started() ? this.battle().wave.number : this.campaign.nextWave(),
    ),
  );
  protected readonly stages = practiceLevels;
  /** The stage cards in their topics, in path order: Tens and ones, Adding, … */
  protected readonly stageTopics = practiceLevels.reduce<
    { readonly group: MessageKey; readonly levels: Level[] }[]
  >((topics, level) => {
    const group = level.group ?? 'practicePath';
    const last = topics.at(-1);
    if (last?.group === group) last.levels.push(level);
    else topics.push({ group, levels: [level] });
    return topics;
  }, []);
  protected readonly chosenStage = signal('');
  /** The school-book lesson being played, if this battle is one. */
  private readonly lesson = computed(() => lessonById(this.practiceConfig()?.lesson));
  /** Under the title: the stage and range, or the book pages of a school-book lesson. */
  protected readonly trainingDetail = computed(() => {
    const training = this.training();
    const lesson = this.lesson();
    if (lesson)
      return `${this.i.t('zahlenreiseChapter')} · ${this.i.t('bookPages', { pages: lesson.pages })}`;
    if (!training) return this.t('playtest');
    return `${this.i.t('stage')} ${training.stage} / ${this.stages.length} · ${this.i.t('upTo')} ${training.max}`;
  });
  /** The chip on the battlefield: the stage on the castle's path, or the book pages. */
  protected readonly stageLabel = computed(() => {
    const training = this.training();
    const lesson = this.lesson();
    if (lesson) return this.i.t('bookPages', { pages: lesson.pages });
    return training ? `${this.i.t('stage')} ${training.stage} / ${this.stages.length}` : '';
  });
  protected readonly training = computed(
    () =>
      this.practiceConfig() ??
      practiceLevels.find((level) => level.id === this.chosenStage())?.practice,
  );
  protected readonly settingsModel = signal<CastleOptions>({
    difficulty: 'medium',
    pace: 'relaxed',
  });
  /** Seconds a monster waits for a spell at this pace; facts to recall get a shorter ring. */
  protected readonly thinkingTotal = computed(() =>
    thinkingSeconds(this.settingsModel().pace, this.training()?.skill),
  );
  protected readonly thinkingTime = signal(45);
  /**
   * Seconds for a lightning spell: the first third of the ring. Campaign waves of ten are bonds
   * to recall, like the Make ten stage.
   */
  private readonly lightningLimit = computed(() =>
    lightningSeconds(
      this.settingsModel().pace,
      this.training()?.skill ?? (this.nowRange() === 10 ? 'makeTen' : undefined),
    ),
  );
  /** When the creature in front started waiting for its first spell (Date.now()). */
  private turnStarted = 0;
  /** When the pause dialog opened, so a pause does not count as thinking time. */
  private pausedAt = 0;
  /** What each bubble says; a right spell rotates through a few cheers so they stay fresh. */
  protected readonly calloutText: Record<SlipKind, readonly GameMessageKey[]> = {
    wrong: ['slipWrong'],
    time: ['slipTime'],
    heart: ['slipHeart'],
    cheer: ['cheerFriend', 'cheerSparkle', 'cheerBrilliant'],
    lightning: ['cheerLightning', 'cheerZap'],
    shield: ['cheerShield'],
    wave: ['goWave'],
    practice: ['goPractice'],
    encore: ['goEncore'],
    boss: ['goBoss'],
  };
  /** The bubble over the battlefield after a spell; the id restarts its pop for a new one. */
  protected readonly slip = signal<{ kind: SlipKind; id: number } | null>(null);
  private slipTimer?: ReturnType<typeof setTimeout>;
  /** The last slip was the ring running out, not a wrong spell. */
  private readonly timedOut = signal(false);
  /** How close the thinking timer is to running out, for the scene: 0 without a timer. */
  protected readonly pressure = computed(() => {
    const pace = this.settingsModel().pace;
    if (pace === 'relaxed') return 0;
    return 1 - this.thinkingTime() / this.thinkingTotal();
  });
  /** The creature on the time track: marching, at the gate, or stopped by a right spell. */
  protected readonly timeState = computed<TimeTrackState>(() => {
    const { phase } = this.battle();
    if (phase === 'transforming') return 'won';
    return phase === 'wrong' && this.timedOut() ? 'over' : 'running';
  });
  /** The sum in pieces, so that the gap can be drawn as a place for a gem. */
  protected readonly GAP = GAP;
  protected readonly equationParts = computed(() =>
    this.equation()
      .split(/([□?])/)
      .filter((part) => part !== '')
      .map((part) => (part === '?' ? GAP : part)),
  );
  protected readonly gapState = computed(() => {
    const { phase, spell } = this.battle();
    if (spell === null) return 'open';
    if (phase === 'casting') return 'cast';
    if (phase === 'transforming') return 'right';
    return phase === 'wrong' ? 'missed' : 'open';
  });
  protected readonly gapText = computed(() =>
    this.gapState() === 'open' ? GAP : this.i.format(this.battle().spell ?? 0),
  );
  private readonly deck = viewChild<ElementRef<HTMLElement>>('deck');
  private readonly startPanel = viewChild<ElementRef<HTMLElement>>('startPanel');
  private readonly scene = viewChild.required(BattleScene, { read: ElementRef });
  private readonly deckRoom = signal<Pick<Room, 'right' | 'bottom'>>({ right: 0, bottom: 0 });
  /** What the sum, the spells, the hearts and the time track leave of the battlefield. */
  protected readonly room = computed<Room>(() => {
    const { right, bottom } = this.deckRoom();
    if (!this.started()) return { ...OPEN_ROOM, top: 16, bottom: Math.max(6, bottom) };
    // The last deck still counts under the outcome card, so the win is not cut off by a jump.
    const timed = this.settingsModel().pace !== 'relaxed';
    return { top: timed ? 122 : 70, right, bottom: Math.max(6, bottom) };
  });
  protected readonly spells = computed(() => spellsFor(this.battle().wave, this.encounter()));
  protected readonly equation = computed(() => {
    const question = this.encounter()?.question;
    return question
      ? keepTermsTogether(this.question(question.text))
      : `${this.encounter().energy} + ? = 10`;
  });
  /**
   * "Half of" and the division sign in the child's language. A number keeps its unit or place on
   * its line (20 dag, □ min, 4 Z), so a long sum never wraps between "20" and "dag".
   */
  protected question(text: string): string {
    return localQuestion(
      text,
      questionWords((key) => this.i.t(key)),
    ).replace(/([\d□]) (?=[^\s\d□+−×÷·:=<>≈(),])/gu, '$1\u00a0');
  }

  protected readonly i = inject(LocaleService);
  protected readonly campaign = inject(CampaignStore);
  private readonly completion = inject(CompletionService);
  private readonly facts = inject(FactMemory);
  private readonly router = inject(Router);
  protected readonly store = inject(PlaytestStore);
  protected readonly audio = inject(GameAudio);
  private readonly document = inject(DOCUMENT);
  protected readonly battle = signal(freshBattle(this.campaign.nextWave()));
  protected readonly started = signal(false);
  protected readonly paused = signal(false);
  protected readonly playing = computed(
    () => this.started() && this.battle().phase !== 'lost' && this.battle().phase !== 'complete',
  );
  protected readonly hasPlayed = signal(this.store.read('tutorial-seen') === 'true');
  protected readonly fullExplanation = signal(!this.hasPlayed());
  private readonly instructionOverride = signal<'full' | 'short' | null>(null);
  protected readonly encounter = computed(
    () => this.battle().wave.encounters[this.battle().encounter],
  );
  /** Stars for the wave just won, from the gems in the pouch. */
  protected readonly earnedStars = computed(() =>
    waveStars(this.battle().wave.encounters.length, this.battle().gems),
  );
  /** A finished stage, wave or lost battle. Waves and losses only go into the play history. */
  private readonly levelCompletion = levelCompletion(
    () => this.stageId() ?? 'defend-fairy-castle',
    () => {
      // Stars come from first tries, like a campaign wave; two or more master the stage.
      const stars = this.battle().phase === 'lost' ? 0 : this.earnedStars();
      return { stars, mastered: stars >= 2, ...battleCounts(this.battle()) };
    },
  );
  /**
   * The level a finished round counts for: the practice stage, or the castle once every wave
   * of the campaign is won. Other waves only fill in the wave map.
   */
  protected readonly resultLevelId = computed(() => {
    if (this.battle().phase !== 'complete') return null;
    return this.stageId() ?? (this.campaign.finished() ? 'defend-fairy-castle' : null);
  });
  protected readonly dots = Array.from({ length: 10 }, (_, index) => index);
  /** Where the games hub lands when leaving: this game's section, or the practice stage. */
  protected readonly gamesAnchor = computed(() => this.stageId() ?? 'friends-of-ten');
  /** The heading of the card after a round: a lost wave, a won wave or a finished stage. */
  protected readonly outcomeTitle = computed<GameMessageKey>(() =>
    this.battle().phase === 'lost' ? 'retryTitle' : this.training() ? 'stageComplete' : 'complete',
  );
  /**
   * The tricky facts this stage can bring back now, whichever game they slipped in. A
   * school-book lesson has its own questions, so none.
   */
  private readonly trickyDue = computed(() => {
    const training = this.training();
    return training
      ? trickyQuestions(training, this.settingsModel().difficulty, this.facts.due())
      : [];
  });
  /** The ones the next round brings back, as the child will see them ("7 × 8 = □"): no answers. */
  protected readonly trickyComing = computed(() =>
    this.trickyDue()
      .slice(0, TRICKY_PER_ROUND)
      .map(({ text }) => this.question(text)),
  );
  /** The level id of the practice stage being played, or undefined in the campaign. */
  private readonly stageId = computed(() => {
    const training = this.training();
    return training ? (training.id ?? `practice-30-${training.stage}`) : undefined;
  });
  private readonly dialog = viewChild.required(GamePause);
  private readonly spellBar = viewChild(SpellBar);
  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private timer?: ReturnType<typeof setTimeout>;
  private due = 0;
  private remaining = 0;
  private pending?: () => void;
  private returnFocus?: HTMLElement;
  /** After a slip on a missing-number question: how to work it out, never the number itself. */
  protected readonly ruleHintText = computed(() => {
    const state = this.battle();
    const question = this.encounter()?.question;
    if (!question || state.phase === 'transforming' || !(state.mistakes > 0 || state.damaged))
      return null;
    const hint = ruleHint(question.text);
    return hint ? this.t(hint.key, hint.values) : null;
  });
  protected readonly message = computed(() => {
    const state = this.battle();
    if (this.timedOut() && (state.phase === 'wrong' || state.phase === 'ready'))
      return this.t(state.damaged && !this.encounter().question ? 'damage' : 'timeUp');
    if (this.encounter()?.question)
      return (
        this.equation() +
        (state.phase === 'wrong'
          ? '. ' + this.i.t('tryAgain') + (this.ruleHintText() ? ' ' + this.ruleHintText() : '')
          : state.phase === 'transforming'
            ? '. ' +
              this.i.t('correctAnswer') +
              (struckLightning(state) ? ' ' + this.t('cheerLightning') : '')
            : '')
      );
    if (state.phase === 'complete') return this.t('completeText');
    if (state.phase === 'lost') return this.t('retryText');
    if (state.phase === 'transforming')
      return this.t(
        state.wave.boss && state.encounter < state.wave.encounters.length - 1
          ? 'shieldBroken'
          : 'correct',
        { n: this.encounter().energy, s: state.spell ?? 0 },
      );
    const instruction = this.instructionOverride();
    if (instruction) return this.t(instruction, { n: this.encounter().energy });
    if (state.damaged) return this.t('damage');
    if (state.phase === 'wrong' || state.mistakes > 0) return this.t('wrong');
    return (
      (state.wave.boss && state.encounter === 0
        ? this.t('bossIntro') + '. '
        : state.wave.assistance === 'assisted' && !state.hintVisible
          ? this.t('assistStage') + '. '
          : '') +
      this.t(this.fullExplanation() ? 'full' : state.hintVisible ? 'short' : 'prompt', {
        n: this.encounter().energy,
      })
    );
  });
  private readonly scenes = inject(SceneLoading);

  constructor() {
    try {
      const store = this.document.defaultView?.localStorage;
      this.mathRange.set(
        parseCampaignRange(
          store?.getItem('feenland.campaign-math.v2'),
          store?.getItem('feenland.campaign-math'),
        ),
      );
      const saved: unknown = JSON.parse(
        this.document.defaultView?.localStorage.getItem('feenland.practice-options') ?? 'null',
      );
      if (saved && typeof saved === 'object' && 'difficulty' in saved && 'pace' in saved) {
        const { difficulty, pace } = saved;
        if (
          (difficulty === 'easy' || difficulty === 'medium' || difficulty === 'hard') &&
          (pace === 'relaxed' || pace === 'steady' || pace === 'quick')
        )
          this.settingsModel.set({ difficulty, pace });
      }
    } catch {
      /* Defaults remain usable. */
    }
    effect(() => {
      const options = this.settingsModel();
      const range = this.mathRange();
      try {
        this.document.defaultView?.localStorage.setItem(
          'feenland.practice-options',
          JSON.stringify(options),
        );
        this.document.defaultView?.localStorage.setItem('feenland.campaign-math.v2', range);
      } catch {
        /* Settings remain in memory. */
      }
    });
    effect((cleanup) => {
      if (
        !this.started() ||
        this.paused() ||
        this.battle().phase !== 'ready' ||
        this.settingsModel().pace === 'relaxed' ||
        this.scenes.active()
      )
        return;
      const timer = setInterval(() => {
        const left = Math.max(0, this.thinkingTime() - 1);
        this.thinkingTime.set(left);
        if (left > 0 && left <= 5) this.audio.tick(left <= 3);
        if (left === 0) this.runOutOfTime();
      }, 1000);
      cleanup(() => clearInterval(timer));
    });
    // The battle is framed in what the deck leaves free: above it, or beside it on a low screen.
    effect((cleanup) => {
      const deck = (this.deck() ?? this.startPanel())?.nativeElement;
      if (!deck || typeof ResizeObserver === 'undefined') return;
      const measure = () => {
        const page = (this.scene().nativeElement as HTMLElement).getBoundingClientRect();
        const { left, top } = deck.getBoundingClientRect();
        // In steps, so that a hint of one line does not nudge the camera twice.
        const step = (size: number) => Math.max(0, Math.ceil(size / 8) * 8);
        this.deckRoom.set(
          left - page.left > page.width * 0.3 && top - page.top < page.height * 0.3
            ? { right: step(page.right - left), bottom: 0 }
            : { right: 0, bottom: step(page.bottom - top) },
        );
      };
      const observer = new ResizeObserver(measure);
      observer.observe(deck);
      cleanup(() => observer.disconnect());
    });
    effect(() => {
      this.audio.updateVoice(this.i.locale());
    });
    // The band speeds up while the ring is nearly empty, and plays fuller on a streak.
    effect(() =>
      this.audio.hurry(
        this.started() &&
          !this.paused() &&
          this.battle().phase === 'ready' &&
          this.settingsModel().pace !== 'relaxed' &&
          this.thinkingTime() <= 8,
      ),
    );
    inject(DestroyRef).onDestroy(() => {
      this.clearTurn();
      clearTimeout(this.slipTimer);
      this.dialog().close();
    });
  }
  protected t(key: GameMessageKey, values: Record<string, number> = {}) {
    return gameText(this.i.locale(), key, values);
  }
  protected play(number = this.campaign.nextWave()) {
    if (!this.training() && (number < 1 || number > TOTAL_WAVES || !Number.isInteger(number)))
      return;
    this.clearTurn();
    this.showSlip(null);
    this.instructionOverride.set(null);
    this.timedOut.set(false);
    const training = this.training();
    // A school-book card plays the book's own round: no difficulty to pick (issue #584).
    const difficulty = this.book.stop() ? 'medium' : this.settingsModel().difficulty;
    this.facts.startRound();
    let fresh = training
      ? practiceBattle(training, difficulty, this.trickyDue())
      : freshBattle(number);
    const range = waveRange(this.mathRange(), number);
    if (!training && range !== 10) fresh = withCampaignMath(fresh, range, difficulty);
    this.battle.set(
      !training && difficulty !== 'medium'
        ? {
            ...fresh,
            wave: { ...fresh.wave, assistance: difficulty === 'easy' ? 'guided' : 'independent' },
            hintVisible: difficulty === 'easy',
            helpUsed: difficulty === 'easy',
          }
        : fresh,
    );
    this.thinkingTime.set(this.thinkingTotal());
    this.turnStarted = Date.now();
    this.levelCompletion.reset();
    this.started.set(true);
    this.fullExplanation.set(number === 1 && !this.hasPlayed());
    this.hasPlayed.set(true);
    this.store.write('tutorial-seen', 'true');
    this.audio.start(CASTLE_MUSIC);
    this.audio.speak(this.message());
    this.showSlip(training ? 'practice' : this.battle().wave.boss ? 'boss' : 'wave');
    this.focusSpells();
  }
  /** A picture card is a play button: one tap picks the game and starts it. */
  protected chooseStage(id: string) {
    this.chosenStage.set(id);
    this.play(this.campaign.nextWave());
  }
  protected castSpell(spell: number) {
    if (!this.started() || this.paused()) return;
    const quick = Date.now() - this.turnStarted <= this.lightningLimit() * 1000;
    const next = cast(this.battle(), spell, quick);
    if (next === this.battle()) return;
    this.instructionOverride.set(null);
    this.timedOut.set(false);
    this.showSlip(null);
    this.battle.set(next);
    this.fullExplanation.set(false);
    this.audio.effect('cast');
    this.schedule(() => {
      this.instructionOverride.set(null);
      const resolved = resolveSpell(this.battle());
      this.battle.set(resolved);
      this.settle(resolved);
    }, 550);
  }
  /** The ring ran out: the monster takes one step, like one wrong spell, and the ring refills. */
  private runOutOfTime() {
    if (!this.started() || this.paused()) return;
    const next = timeOut(this.battle());
    if (next === this.battle()) return;
    this.instructionOverride.set(null);
    this.timedOut.set(true);
    this.fullExplanation.set(false);
    this.battle.set(next);
    this.settle(next);
  }
  /** Sound, speech and the next step after a spell or the ring has been decided. */
  private settle(resolved: Battle) {
    this.rememberFact(resolved);
    this.audio.effect(
      resolved.phase === 'lost'
        ? 'lost'
        : resolved.damaged
          ? 'damage'
          : resolved.phase === 'transforming'
            ? 'correct'
            : 'wrong',
      // A run of first tries lifts the chime, and a lightning spell lifts it a little more.
      { streak: resolved.streak + (struckLightning(resolved) ? 2 : 0) },
    );
    this.audio.speak(this.message());
    if (resolved.phase === 'transforming')
      this.showSlip(
        resolved.wave.boss && resolved.encounter < resolved.wave.encounters.length - 1
          ? 'shield'
          : struckLightning(resolved)
            ? 'lightning'
            : 'cheer',
      );
    else if (resolved.phase !== 'lost')
      this.showSlip(resolved.damaged ? 'heart' : this.timedOut() ? 'time' : 'wrong');
    if (resolved.phase === 'lost') {
      // A lost battle wins no stars, but its sums were practice.
      this.levelCompletion.recordPlay();
      this.focusOutcome();
      return;
    }
    this.schedule(
      () => {
        this.battle.update((state) => advance(state));
        this.thinkingTime.set(this.thinkingTotal());
        if (this.battle().phase === 'complete') {
          this.audio.effect('complete', { stars: this.earnedStars() });
          const state = this.battle();
          if (!this.training())
            this.campaign.complete({
              wave: state.wave.number,
              independent: state.independent.filter(Boolean).length,
              stars: this.earnedStars(),
            });
          this.audio.speak(
            this.t(this.outcomeTitle(), { n: state.wave.number }) + ' ' + this.t('restored'),
          );
          if (this.training()) this.levelCompletion.record();
          else {
            this.levelCompletion.recordPlay();
            if (this.campaign.finished()) this.recordCampaign();
          }
          this.focusOutcome();
        } else {
          if (resolved.phase === 'transforming') this.turnStarted = Date.now();
          // A fact missed earlier is back: say so, so the child knows to recall it.
          const back = resolved.phase === 'transforming' && this.encounter().encore;
          if (back) this.showSlip('encore');
          if (resolved.phase === 'transforming')
            this.audio.speak((back ? this.t('goEncore') + ' ' : '') + this.message());
          this.focusSpells();
        }
      },
      // A run-out ring holds a little longer, so the child sees the monster's step.
      resolved.phase === 'transforming' ? 2100 : this.timedOut() ? 1400 : 750,
    );
  }
  /**
   * Every game shares what the child finds tricky. Only a first try counts as known: not after a
   * hint the child asked for, and not when this round had asked the fact before.
   */
  private rememberFact(resolved: Battle) {
    const { wave, attempts, phase } = resolved;
    const encounter = wave.encounters[resolved.encounter];
    const fact = encounter?.question?.text;
    if (!fact) return;
    const helped = resolved.helpUsed && wave.assistance !== 'guided';
    if (phase === 'wrong' || phase === 'lost') this.facts.missed(fact);
    else if (phase === 'transforming' && attempts === 1 && !encounter.encore && !helped)
      this.facts.known(fact);
  }
  private showSlip(kind: SlipKind | null) {
    clearTimeout(this.slipTimer);
    this.slip.set(kind ? { kind, id: (this.slip()?.id ?? 0) + 1 } : null);
    if (kind)
      this.slipTimer = setTimeout(
        () => this.slip.set(null),
        kind === 'heart' || kind === 'boss' ? 2600 : 1900,
      );
  }
  protected help(full = false) {
    if (this.battle().phase !== 'ready') return;
    this.battle.update(revealHint);
    this.instructionOverride.set(full ? 'full' : 'short');
    this.audio.speak(this.message());
    this.focusSpells();
  }
  protected explainInPause() {
    if (this.battle().phase !== 'ready') return;
    this.battle.update(revealHint);
    this.instructionOverride.set('full');
    this.audio.speak(this.message(), true);
  }
  protected replayInPause() {
    this.audio.speak(this.message(), true);
  }
  /** The header's sound button, as in every game: lit while music or effects play. */
  protected readonly soundOn = computed(() => {
    const { music, effects } = this.store.audio();
    return music || effects;
  });
  /** The header's sound button: music and effects off together, or both on. */
  protected toggleAllSound() {
    this.store.toggleSound();
    this.audio.sync();
  }
  protected toggleSound(key: keyof AudioSettings) {
    this.store.toggle(key);
    this.audio.sync();
  }
  protected openPause() {
    if (this.paused()) return;
    this.returnFocus =
      this.document.activeElement instanceof HTMLElement ? this.document.activeElement : undefined;
    this.paused.set(true);
    this.pausedAt = Date.now();
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
      this.remaining = Math.max(0, this.due - Date.now());
    }
    this.audio.pause();
    this.dialog().open();
  }
  protected resume() {
    this.dialog().close();
    this.paused.set(false);
    if (this.pausedAt) this.turnStarted += Date.now() - this.pausedAt;
    this.pausedAt = 0;
    if (this.started()) this.audio.start(CASTLE_MUSIC);
    if (this.pending) this.armTimer();
    this.returnFocus?.focus();
  }
  protected restart() {
    this.resume();
    this.play(this.battle().wave.number);
  }
  protected showWaves() {
    this.resume();
    this.clearTurn();
    this.started.set(false);
    this.audio.pause();
  }
  /** The castle itself, once its campaign is won. */
  private recordCampaign() {
    // The waves won so far decide the castle's own stars; each wave is already in the history.
    const stars = this.campaign.stars();
    return (
      stars > 0 &&
      this.completion.finish({
        levelId: 'defend-fairy-castle',
        completed: true,
        mastered: stars >= 2,
        stars,
      })
    );
  }
  /** The castle's own celebration page once the whole campaign is won. */
  protected celebrate() {
    if (this.recordCampaign()) void this.router.navigate(['/complete', 'defend-fairy-castle']);
  }
  protected visibilityChanged() {
    if (this.document.hidden && this.started() && !this.paused()) this.openPause();
  }
  protected onKey(event: KeyboardEvent) {
    if (
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      this.paused() ||
      !this.started()
    )
      return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.openPause();
      return;
    }
    if (this.encounter().question && /^[1-5]$/.test(event.key)) {
      event.preventDefault();
      this.castSpell(this.spells()[Number(event.key) - 1]);
      return;
    }
    if (
      !this.encounter().question &&
      /^[0-9]$/.test(event.key) &&
      !(event.target instanceof HTMLSelectElement)
    ) {
      event.preventDefault();
      this.castSpell(Number(event.key));
    }
  }
  private schedule(action: () => void, delay: number) {
    this.pending = action;
    this.remaining = delay;
    this.armTimer();
  }
  private armTimer() {
    this.due = Date.now() + this.remaining;
    this.timer = setTimeout(() => {
      this.timer = undefined;
      const action = this.pending;
      this.pending = undefined;
      action?.();
    }, this.remaining);
  }
  private clearTurn() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    this.pending = undefined;
  }
  private focusSpells() {
    requestAnimationFrame(() => this.spellBar()?.focus());
  }
  private focusOutcome() {
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }
}
