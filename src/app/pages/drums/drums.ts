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
import { ActivatedRoute } from '@angular/router';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { guideCounter, guideMayRingChoices } from '../../core/guide-counter';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { Icon } from '@feenland/ui';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { whenSceneShows } from '../../shared/three/scene-loading';
import { extrasJoined, finishedLevels, newlyJoined } from './drum-band';
import { CALIBRATION_KEY } from './drum-calibration';
import { DrumChart } from './drum-chart';
import { DrumDemo } from './drum-demo';
import { GUIDE_IDLE_MS, GUIDE_KEY, GUIDED_ANSWERS } from './drum-guide';
import {
  BAND,
  DrumFrame,
  frameMushroom,
  FrameMushroom,
  HitGrade,
  leavesTrail,
  MAX_LAYERS,
  stepLabel,
} from './drum-frame';
import { DrumIntro } from './drum-intro';
import { drumText, DrumMessageKey, TWIST_WORDS } from './drum-messages';
import { DrumOutcome, DrumResult } from './drum-outcome';
import { DrumPath } from './drum-path';
import {
  beatSeconds,
  buildRound,
  choicesFor,
  drumStars,
  encoreSolo,
  FREE_BPM,
  GRACE_SECONDS,
  greyedOut,
  isMastered,
  Mushroom,
  ruleFor,
  ruleRun,
  verseQuestions,
} from './drum-patterns';
import { chartRows, drumStage, drumStages, TOTAL_STAGES, VERSES } from './drum-stages';
import { DrumTempo, parseDrumTempo } from './drum-levels';
import {
  answer,
  asking,
  DrumEvent,
  DrumPlay,
  landedIn,
  opensVerse,
  shift,
  skip,
  startPlay,
  tick,
  withEncore,
} from './drum-round';
import { DrumScores } from './drum-scores';
import { DrumSounds } from './drum-sounds';

const TEMPO_KEY = 'feenland.drums-tempo.v1';
/** How often the round is moved on; the clock, not this interval, decides every time. */
const TICK_MS = 40;
/** Pom drums his final roll and the band celebrates this long before the finish card. */
const FINALE_MS = 3400;
/** With calm motion there is no celebration to watch, so the card comes sooner. */
const CALM_FINALE_MS = 2200;
const BAND_KEYS: readonly DrumMessageKey[] = [
  'bandDrums',
  'bandBass',
  'bandFlute',
  'bandBells',
  'bandChoir',
];

/** A piece of the row in the prompt: a number, the "?" or a drum that comes after it. */
interface PromptPart {
  readonly text: string;
  readonly kind: 'number' | 'ask' | 'later';
  /** The jump that led here, where the jumps are the pattern, or the arrow sign. */
  readonly jump?: string;
  readonly turn?: boolean;
  readonly tone?: 0 | 1;
}

/** One answered question, for the verse summaries and the finish card. */
interface Answered {
  readonly index: number;
  readonly firstTry: boolean;
}

@Component({
  selector: 'app-drums',
  imports: [Icon, GameHeader, ThreeStage, DrumPath, DrumChart, DrumIntro, DrumOutcome, DrumDemo],
  providers: [DrumSounds, GameMusic],
  templateUrl: './drums.html',
  styleUrls: ['./drums.css', './drums-play.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
    '(document:visibilitychange)': 'visibilityChanged()',
  },
})
export class Drums {
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly document = inject(DOCUMENT);
  protected readonly sounds = inject(DrumSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(DrumScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly stage = computed(
    () => drumStage(this.params()?.get('id')) ?? drumStage('drums-1')!,
  );
  protected readonly levelId = computed(() => `drums-${this.stage().stage}`);
  protected readonly position = computed(() => drumStages.indexOf(this.stage()) + 1);
  protected readonly nextLink = computed(() => {
    const next = drumStages[this.position()];
    return next ? ['/adventure', `drums-${next.stage}`] : null;
  });
  protected readonly rows = computed(() => chartRows(this.stage()));

  /** Drums levels finished so far, and the band extras they brought: they play in every song. */
  private readonly finishedCount = computed(() => finishedLevels(this.p.progress().completed));
  protected readonly extras = computed(() => extrasJoined(this.finishedCount()));

  protected readonly tempo = signal<DrumTempo>(this.readTempo());
  protected readonly timed = computed(() => this.tempo() !== 'free');
  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const play = this.play();
    const firstTry = play?.stats.firstTry ?? 0;
    const questions = verseQuestions(play?.mushrooms ?? []);
    const stars = drumStars(firstTry, questions);
    return {
      stars,
      mastered: isMastered(this.stage(), stars),
      ...roundCounts(firstTry, questions),
    };
  });
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly play = signal<DrumPlay | null>(null);
  protected readonly round = signal(0);
  protected readonly paused = signal(false);
  protected readonly finale = signal(false);
  protected readonly result = signal<DrumResult | null>(null);
  protected readonly status = signal('');
  protected readonly answered = signal<readonly Answered[]>([]);
  /** The button tapped last on this question, and whether it was right. */
  protected readonly tapped = signal<{ index: number; value: number; right: boolean } | null>(null);
  /** The answer buttons hop to show where to tap: the first few drums, and after a wait. */
  protected readonly guide = signal(false);
  private readonly guidedAnswers = guideCounter(GUIDE_KEY);
  /** Wrong buttons tapped on this question: they grey out. */
  protected readonly wrongs = signal<readonly number[]>([]);
  /** The hop stops after a slip: the buttons still open could be the answer alone. */
  protected readonly guideAnswers = computed(
    () => this.guide() && guideMayRingChoices(this.wrongs()),
  );
  /** The beat grid the song is on; pauses shift it. */
  private readonly origin = signal(0);
  /** How the last right answer landed, for the scene's drum hit. */
  private readonly grade = signal<HitGrade>('perfect');

  protected readonly mushrooms = computed(() => this.play()?.mushrooms ?? []);
  protected readonly ask = computed(() => {
    const play = this.play();
    return play ? asking(play) : null;
  });
  /** The question the buttons are for: the one asked, or the next one coming. */
  protected readonly question = computed(() => {
    const play = this.play();
    if (!play) return null;
    // While Pom jumps to an answered drum, its buttons stay up with the right one marked.
    if (play.hop && !play.mushrooms[play.hop.to].given) return play.hop.to;
    for (let index = (play.hop?.to ?? play.at) + 1; index < play.mushrooms.length; index++)
      if (!play.mushrooms[index].given) return index;
    return null;
  });
  protected readonly choices = computed(() => {
    const index = this.question();
    const mushrooms = this.mushrooms();
    if (index === null) return [];
    return choicesFor(
      mushrooms[index],
      this.previous(index),
      this.stage().choices,
      this.i.locale(),
    );
  });
  protected readonly greyed = computed(() => {
    const play = this.play();
    const index = this.ask();
    if (!play || index === null) return [];
    const mushroom = play.mushrooms[index];
    return greyedOut(this.choices(), mushroom.value, play.misses, mushroom.seed);
  });
  protected readonly verse = computed(() => {
    const play = this.play();
    if (!play) return 0;
    const index = Math.min(play.mushrooms.length - 1, (play.hop?.to ?? play.at) + 1);
    return play.phase === 'banner'
      ? play.mushrooms[index].verse
      : play.mushrooms[play.hop?.to ?? play.at].verse;
  });
  /** A verse title, or the hops Pom shows by himself before a verse's first question. */
  protected readonly canSkip = computed(() => {
    const play = this.play();
    if (!play || this.paused()) return false;
    if (play.phase === 'banner') return true;
    return play.phase === 'auto' && opensVerse(play);
  });
  protected readonly verseSlots = [0, 1, 2, 3];
  protected readonly bandSlots = BAND.map((layer, index) => ({ layer, index }));
  protected readonly layers = computed(() => this.play()?.stats.layers ?? 1);
  protected readonly points = computed(() => this.play()?.stats.points ?? 0);
  /** "Drum 4 of 10" in the current verse. */
  protected readonly drumCount = computed(() => {
    const play = this.play();
    const index = this.question();
    if (!play || index === null) return null;
    const verse = play.mushrooms[index].verse;
    const inVerse = play.mushrooms.filter((m) => m.verse === verse && !m.given);
    return { n: inVerse.indexOf(play.mushrooms[index]) + 1, total: inVerse.length };
  });
  /** The row of numbers around the question, as the prompt shows it: "7, 17, 27, ?". */
  protected readonly prompt = computed(() => {
    const play = this.play();
    const index = this.question();
    if (!play || index === null) return null;
    const { mushrooms } = play;
    const target = mushrooms[index];
    const { twist } = target;
    let first = index;
    while (first > 0 && !mushrooms[first].fresh) first--;
    // Only the numbers Pom has reached show, so the demo hops are not given away early.
    const reached = play.hop ? play.hop.to : play.at;
    // Two songs need two numbers of each.
    const from = Math.max(first, index - (twist === 'lanes' ? 4 : 3));
    const parts: PromptPart[] = [];
    for (let at = from; at < Math.min(index, reached + 1); at++) {
      const { value, step, tone } = mushrooms[at];
      parts.push({
        text: this.i.format(value),
        kind: 'number',
        tone: twist === 'lanes' ? tone : undefined,
        jump: leavesTrail(target) && at > from ? stepLabel(step) : undefined,
        turn: at > from && mushrooms[at - 1].turn,
      });
    }
    const ask: PromptPart = {
      text: '?',
      kind: 'ask',
      tone: twist === 'lanes' ? target.tone : undefined,
      turn: mushrooms[index - 1].turn,
    };
    if (target.before) parts.reverse().unshift(ask);
    else parts.push(ask);
    // A number that already shows behind the gap belongs to the question.
    if (reached >= index - 1 && (twist === 'gaps' || twist === 'middle'))
      for (let at = index + 1; at < mushrooms.length && !mushrooms[at].fresh; at++) {
        const { given, value } = mushrooms[at];
        parts.push({ text: given ? this.i.format(value) : '', kind: given ? 'number' : 'later' });
        if (given) break;
      }
    const step = target.before ? -target.step : target.step;
    const words =
      twist && twist !== 'turn' && twist !== 'gaps'
        ? TWIST_WORDS[twist]
        : (`${step > 0 ? 'on' : 'back'}${Math.abs(step)}` as DrumMessageKey);
    return {
      parts,
      linked: parts.some(({ jump, turn }) => jump || turn),
      step: this.t(words),
    };
  });
  /** After a first miss, the step; after a second, the rule card told with other numbers. */
  protected readonly help = computed(() => {
    const play = this.play();
    const index = this.ask();
    if (!play || index === null || play.misses === 0) return null;
    const mushroom = play.mushrooms[index];
    const previous = this.previous(index);
    // Where the jumps change, the step is only this one's.
    const steady = !mushroom.twist || mushroom.twist === 'gaps' || mushroom.twist === 'middle';
    const step = this.t(steady ? 'hintStep' : 'hintJump', { step: stepLabel(mushroom.step) });
    if (play.misses === 1) return { step, rule: null };
    const rule = ruleFor(previous, mushroom.value, mushroom);
    const run = ruleRun(rule, previous, mushroom.value);
    const name = rule.startsWith('cycle') ? 'cycle' : rule;
    const key = `rule${name[0].toUpperCase()}${name.slice(1)}` as DrumMessageKey;
    return {
      step,
      rule: this.t(key, {
        run: run.map((n) => this.i.format(n)).join(', '),
        first: this.i.format(run[0]),
        last: this.i.format(run[run.length - 1]),
      }),
    };
  });
  /** The verse title shown while a new verse counts in. */
  protected readonly banner = computed(() => {
    const play = this.play();
    if (!play || play.phase !== 'banner') return null;
    const verse = this.verse();
    const firstIndex = play.mushrooms.findIndex((m) => m.verse === verse);
    const spec = verse < VERSES ? this.stage().verses[verse] : null;
    const done = verse > 0 ? this.verseScore(verse - 1) : null;
    return {
      title: verse === VERSES ? this.t('soloTitle') : this.t('verseTitle', { n: verse + 1 }),
      help:
        verse === VERSES
          ? this.t(play.encore ? 'soloEncore' : 'soloHelp')
          : spec?.twist
            ? this.t(TWIST_WORDS[spec.twist])
            : spec?.kind === 'call'
              ? this.t('verseCall')
              : this.t('versePath', { n: this.i.format(play.mushrooms[firstIndex].value) }),
      done: done && verse <= VERSES ? { verse, ...done } : null,
    };
  });
  /** Hundred chart cells: this verse bright, earlier verses faint. */
  protected readonly chart = computed(() => {
    const play = this.play();
    if (!play) return { lit: [], faded: [], mark: null };
    const verse = play.mushrooms[play.at].verse;
    const lit = landedIn(play, verse);
    const faded = Array.from({ length: verse }, (_, v) => landedIn(play, v)).flat();
    return { lit, faded, mark: play.mushrooms[play.at].value };
  });
  protected readonly chartLabel = computed(() => {
    const lit = this.chart().lit.filter((value) => value >= 1);
    return lit.length
      ? this.t('chartLit', { list: lit.map((n) => this.i.format(n)).join(', ') })
      : this.t('chartEmpty');
  });
  private readonly framed = computed<readonly FrameMushroom[]>(() =>
    this.mushrooms().map((mushroom) => frameMushroom(mushroom, (n) => this.i.format(n))),
  );
  protected readonly frame = computed<DrumFrame>(() => {
    const play = this.play();
    const mushrooms = this.framed();
    if (!play) return this.idleFrame();
    const ask = this.ask();
    const paused = this.paused();
    const index = ask ?? play.at;
    return {
      round: this.round(),
      mushrooms,
      at: play.at,
      hop: play.hop,
      ask,
      ring:
        play.timed && ask !== null && !play.held
          ? { start: play.askedAt, end: play.landing }
          : null,
      beat:
        play.timed && !paused && !play.held ? { origin: this.origin(), period: play.beat } : null,
      groove:
        !paused && !play.held && play.phase !== 'done'
          ? { origin: this.origin(), period: play.beat }
          : null,
      grade: this.grade(),
      now: this.sounds.now,
      waiting: play.waiting,
      held: play.held,
      stepHint: ask !== null && play.misses > 0 ? stepLabel(play.mushrooms[index].step) : null,
      trail: leavesTrail(play.mushrooms[index]),
      layers: play.stats.layers,
      extras: this.extras(),
      hits: play.stats.hits,
      bonks: play.stats.bonks,
      solo: play.mushrooms[index]?.verse === VERSES,
      finished: play.phase === 'done',
      paused,
    };
  });
  protected readonly loadWorld = earlyWorld<DrumFrame>(() =>
    import('./drum-world').then((m) => m.DrumWorld),
  );

  private readonly pauseDialog = viewChild<ElementRef<HTMLDialogElement>>('pauseDialog');
  private readonly beatDots = viewChild<ElementRef<HTMLElement>>('beatDots');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private ticker?: ReturnType<typeof setInterval>;
  private finaleTimer?: ReturnType<typeof setTimeout>;
  private frameHandle = 0;
  private guideTimer?: ReturnType<typeof setTimeout>;
  private pausedAt = 0;
  /** Lays out the round from its first beat. */
  private lay?: () => ReturnType<typeof startPlay>;
  /** The round's first moment waits until the 3D scene is out from behind its loader. */
  private readonly whenSceneShows = whenSceneShows();

  constructor() {
    effect(() => {
      if (this.started()) this.p.explore('numbers');
    });
    // A new level (from the strip or the finish card) goes back to its intro.
    effect(() => {
      this.stage();
      untracked(() => this.stop());
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected t(key: DrumMessageKey, values: Record<string, string | number> = {}) {
    return drumText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `drums${stage}` as MessageKey;
  }
  protected bandName(index: number) {
    return this.t(BAND_KEYS[index]);
  }

  protected selectTempo(tempo: DrumTempo) {
    this.tempo.set(tempo);
    try {
      this.document.defaultView?.localStorage.setItem(TEMPO_KEY, tempo);
    } catch {
      /* The tempo stays for this visit. */
    }
  }

  protected begin() {
    this.stop();
    this.sounds.unlock();
    const stage = this.stage();
    const timed = this.timed();
    const beat = timed ? beatSeconds(this.tempo()) : 60 / FREE_BPM;
    this.levelCompletion.reset();
    this.round.update((n) => n + 1);
    this.answered.set([]);
    this.tapped.set(null);
    this.result.set(null);
    this.finale.set(false);
    this.paused.set(false);
    this.started.set(true);
    const round = buildRound(stage);
    this.lay = () => startPlay(round, { timed, beat, grace: this.grace() }, this.sounds.now());
    // The round lies ready at once, so nothing moves when the first beat falls.
    this.play.set(this.lay().play);
    this.strikeUp();
  }

  /** The first beat waits for the forest to be in view: the song runs on the sound's clock. */
  private strikeUp() {
    this.whenSceneShows(() => {
      const step = this.lay?.();
      if (!step) return;
      this.play.set(step.play);
      this.sounds.play('start');
      this.sounds.setLayers(1);
      this.sounds.setExtras(this.extras());
      this.apply(step.events);
      this.ticker = setInterval(() => this.advance(), TICK_MS);
      this.watchBeat();
      this.focusAnswers();
    });
  }

  /** Moves the round on to the clock's time. */
  private advance() {
    const play = this.play();
    if (!play || this.paused()) return;
    const step = tick(play, this.sounds.now());
    if (step.play !== play) this.play.set(step.play);
    this.apply(step.events);
  }

  protected choose(value: number) {
    const play = this.play();
    const index = this.ask();
    if (!play || index === null || this.paused() || this.greyed().includes(value)) return;
    const step = answer(play, value, this.sounds.now());
    this.play.set(step.play);
    this.apply(step.events);
  }

  protected skipIntro() {
    const play = this.play();
    if (!play || this.paused()) return;
    const step = skip(play, this.sounds.now());
    if (step.play === play) return;
    this.play.set(step.play);
    this.apply(step.events);
    this.focusAnswers();
  }

  /** Plays the sounds and words for what just happened. */
  private apply(events: readonly DrumEvent[]) {
    const play = this.play();
    if (!play) return;
    for (const event of events) {
      switch (event.kind) {
        case 'regrid':
          this.origin.set(event.origin);
          this.sounds.song({ level: this.stage().stage, origin: event.origin, period: play.beat });
          break;
        case 'banner':
          this.sounds.play(event.verse === VERSES ? 'solo' : 'verse', event.from);
          if (play.timed) this.sounds.countIn(event.from, play.beat);
          this.status.set(this.bannerText(event.verse));
          break;
        case 'hop':
          this.sounds.hit(play.mushrooms[event.to].value, event.land);
          break;
        case 'land':
          this.tapped.set(null);
          break;
        case 'ask': {
          const mushroom = play.mushrooms[event.index];
          this.wrongs.set([]);
          this.armGuide();
          this.status.set(this.t(this.askWords(event.index, mushroom), this.around(event.index)));
          this.focusAnswers();
          break;
        }
        case 'right': {
          const value = play.mushrooms[event.index].value;
          this.tapped.set({ index: event.index, value, right: true });
          this.grade.set(event.onBeat || (!play.timed && event.firstTry) ? 'perfect' : 'good');
          this.answered.update((list) => [
            ...list,
            { index: event.index, firstTry: event.firstTry },
          ]);
          clearTimeout(this.guideTimer);
          this.guide.set(false);
          if (this.guidedAnswers.count() < GUIDED_ANSWERS) this.guidedAnswers.add();
          this.sounds.roll(false);
          this.sounds.hold(false);
          this.status.set(
            this.t(event.onBeat ? 'rightBeat' : 'right', { n: this.i.format(value) }),
          );
          break;
        }
        case 'wrong':
          this.encore(event.index);
          this.tapped.set({ index: event.index, value: event.value, right: false });
          this.wrongs.update((list) => [...list, event.value]);
          this.sounds.play('bonk');
          this.sounds.roll(false);
          if (play.timed) this.sounds.hold(true);
          this.status.set(this.t('wrong', { n: this.i.format(event.value) }));
          break;
        case 'late':
          this.sounds.roll(true);
          this.status.set(this.t('late'));
          break;
        case 'layer': {
          this.sounds.setLayers(event.layers);
          this.sounds.play(event.up ? 'layerUp' : 'layerDown');
          const name = this.bandName(event.up ? event.layers - 1 : event.layers);
          const line =
            event.up && event.layers === MAX_LAYERS
              ? this.t('fullBand')
              : this.t(event.up ? 'layerUp' : 'layerDown', { name });
          this.status.update((text) => `${text} ${line}`);
          break;
        }
        case 'done':
          this.finish();
          break;
      }
    }
  }

  private finish() {
    clearInterval(this.ticker);
    this.ticker = undefined;
    this.finale.set(true);
    this.sounds.roll(false);
    this.sounds.stopSong();
    // The song is over: the winner's fanfare by the stars it earned (drums keeps its own band).
    const play = this.play();
    if (play) this.music.win(drumStars(play.stats.firstTry, verseQuestions(play.mushrooms)));
    this.status.set(this.t('done'));
    this.finaleTimer = setTimeout(() => this.complete(), this.calm() ? CALM_FINALE_MS : FINALE_MS);
  }

  private complete() {
    const play = this.play();
    if (!play) return;
    cancelAnimationFrame(this.frameHandle);
    const questions = verseQuestions(play.mushrooms);
    const stars = drumStars(play.stats.firstTry, questions);
    const pathCells = play.mushrooms
      .filter((m) => m.verse < 2)
      .map((m) => m.value)
      .filter((value) => value >= 1);
    const first = play.mushrooms[0];
    const picture = {
      cells: [...new Set(pathCells)],
      step: play.mushrooms[1].step,
      start: first.value,
    };
    const before = this.finishedCount();
    const saved = this.levelCompletion.record();
    const newBest = this.scores.record(this.levelId(), this.tempo(), play.stats.points, picture);
    this.result.set({
      stars,
      points: play.stats.points,
      best: this.scores.bestFor(this.levelId(), this.tempo()),
      newBest,
      bestStreak: play.stats.bestStreak,
      onBeat: play.stats.onBeat,
      timed: play.timed,
      firstTry: play.stats.firstTry,
      questions,
      picture,
      saveFailed: !saved,
      band: {
        joined: this.extras(),
        finished: this.finishedCount(),
        fresh: newlyJoined(before, this.finishedCount()),
      },
    });
    this.finale.set(false);
  }

  protected pause() {
    if (!this.play() || this.paused() || this.result() || this.finale()) return;
    this.paused.set(true);
    this.pausedAt = this.sounds.now();
    this.whenSceneShows.cancel();
    this.sounds.pause();
    this.showDialog(true);
  }

  protected resume() {
    if (!this.paused()) return;
    this.showDialog(false);
    this.sounds.resume();
    if (this.ticker === undefined) {
      // Paused before the first beat, while the forest still loaded.
      this.paused.set(false);
      return this.strikeUp();
    }
    const delta = this.sounds.now() - this.pausedAt;
    const play = this.play();
    this.paused.set(false);
    if (play) {
      this.play.set(shift(play, delta));
      const origin = this.origin() + delta;
      this.origin.set(origin);
      this.sounds.song({ level: this.stage().stage, origin, period: play.beat });
      if (play.held) this.sounds.hold(true);
    }
    this.focusAnswers();
  }

  protected restart() {
    this.showDialog(false);
    this.paused.set(false);
    this.begin();
  }

  protected toIntro() {
    this.showDialog(false);
    this.stop();
  }

  /** Escape on the pause dialog plays on rather than leaving it half-closed. */
  protected dialogCancel(event: Event) {
    event.preventDefault();
    this.resume();
  }

  protected visibilityChanged() {
    if (this.document.hidden) this.pause();
  }

  /** Keys 1–4 answer, Space or P pauses and plays on. */
  protected onKey(event: KeyboardEvent) {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input, textarea, select')) return;
    if (!this.started() || this.result()) return;
    if (event.key === ' ' || event.key.toLowerCase() === 'p') {
      // Space on a focused button presses it; only take it when it is not on one.
      if (event.key === ' ' && target?.closest('button, a')) return;
      event.preventDefault();
      if (this.paused()) this.resume();
      else this.pause();
      return;
    }
    if (this.paused()) return;
    const choice = this.choices()[Number(event.key) - 1];
    if (choice === undefined) return;
    event.preventDefault();
    this.choose(choice);
  }

  protected toggleSound() {
    this.sounds.toggle();
    if (this.sounds.enabled) this.sounds.unlock();
  }

  /** Opens or closes the pause dialog; old browsers without a modal dialog get the attribute. */
  private showDialog(open: boolean) {
    const dialog = this.pauseDialog()?.nativeElement;
    if (!dialog) return;
    if (open && typeof dialog.showModal === 'function') dialog.showModal();
    else if (!open && typeof dialog.close === 'function') dialog.close();
    else dialog.toggleAttribute('open', open);
  }

  /**
   * A first miss on a verse drum brings it back: the drum solo is rebuilt to run through that
   * step, so the child meets it again a few beats later. Calls that ask for the number before
   * run the other way, so they keep the solo as it is.
   */
  private encore(index: number) {
    const play = this.play();
    const mushroom = play?.mushrooms[index];
    if (!play || !mushroom || mushroom.verse >= VERSES || mushroom.before || play.misses !== 1)
      return;
    const solo = encoreSolo(this.stage(), this.previous(index), mushroom.value, mushroom.seed);
    if (solo) this.play.set(withEncore(play, solo));
  }

  /** The number that mushroom `index` counts on from. */
  private previous(index: number) {
    const mushrooms = this.mushrooms();
    return mushrooms[index - (mushrooms[index].from ?? 1)].value;
  }

  /** How the question is read out: the number before it, and what is special about it. */
  private askWords(index: number, { before, twist }: Mushroom): DrumMessageKey {
    if (before) return 'askBefore';
    if (this.mushrooms()[index - 1].turn) return 'askTurn';
    return twist === 'middle' ? 'askMiddle' : 'ask';
  }
  private around(index: number) {
    return {
      n: this.i.format(this.previous(index)),
      next: this.i.format(this.mushrooms()[index + 1]?.value ?? 0),
    };
  }

  private verseScore(verse: number) {
    const play = this.play();
    if (!play) return null;
    const total = play.mushrooms.filter((m) => m.verse === verse && !m.given).length;
    const first = this.answered().filter(
      (entry) => entry.firstTry && play.mushrooms[entry.index].verse === verse,
    ).length;
    return { first, total };
  }

  private bannerText(verse: number) {
    return verse === VERSES
      ? `${this.t('soloTitle')} ${this.t('soloHelp')}`
      : this.t('verseTitle', { n: verse + 1 });
  }

  /**
   * Lights the beat dots from the same clock the music uses, without change detection: the
   * visual twin of the beat for children playing with the sound off.
   */
  private watchBeat() {
    cancelAnimationFrame(this.frameHandle);
    const step = () => {
      const play = this.play();
      const dots = this.beatDots()?.nativeElement;
      if (dots && play) {
        const live = play.timed && !this.paused() && !play.held;
        const beat = live
          ? Math.floor((this.sounds.now() - this.origin()) / play.beat + 1e-3) % 4
          : -1;
        const value = String(beat < 0 ? -1 : (beat + 4) % 4);
        if (dots.dataset['beat'] !== value) dots.dataset['beat'] = value;
      }
      this.frameHandle = requestAnimationFrame(step);
    };
    this.frameHandle = requestAnimationFrame(step);
  }

  /** The buttons hop at once for a newcomer, otherwise once the question has waited a while. */
  private armGuide() {
    clearTimeout(this.guideTimer);
    if (this.guidedAnswers.count() < GUIDED_ANSWERS) {
      this.guide.set(true);
      return;
    }
    this.guide.set(false);
    this.guideTimer = setTimeout(() => {
      if (this.ask() !== null && !this.paused()) this.guide.set(true);
    }, GUIDE_IDLE_MS);
  }

  private stop() {
    this.whenSceneShows.cancel();
    this.lay = undefined;
    clearTimeout(this.guideTimer);
    this.guide.set(false);
    clearInterval(this.ticker);
    clearTimeout(this.finaleTimer);
    cancelAnimationFrame(this.frameHandle);
    this.ticker = undefined;
    this.sounds.roll(false);
    this.sounds.stopSong();
    this.play.set(null);
    this.paused.set(false);
    this.finale.set(false);
    this.result.set(null);
    this.started.set(false);
  }

  /** True while motion should be kept to what carries meaning, as in the 3D stage. */
  private calm(): boolean {
    const view = this.document.defaultView;
    return (
      !!view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      this.document.documentElement.classList.contains('calm-motion')
    );
  }

  private grace() {
    const calibrated = this.readCalibration();
    return GRACE_SECONDS + (calibrated ?? this.sounds.latency);
  }

  private focusAnswers() {
    requestAnimationFrame(() => {
      const active = this.document.activeElement;
      const host = this.host.nativeElement;
      if (active && active !== this.document.body && host.contains(active)) {
        if (!(active as HTMLButtonElement).disabled && active.closest('.answers, .skip')) return;
        if (!active.closest('.answers') && active.matches('button, a') && !active.closest('.hud'))
          return;
      }
      host.querySelector<HTMLElement>('.answer:not([aria-disabled="true"])')?.focus({
        preventScroll: true,
      });
    });
  }

  private readTempo(): DrumTempo {
    try {
      return parseDrumTempo(this.document.defaultView?.localStorage.getItem(TEMPO_KEY));
    } catch {
      return 'free';
    }
  }

  private readCalibration(): number | null {
    try {
      const value = Number(this.document.defaultView?.localStorage.getItem(CALIBRATION_KEY));
      return Number.isFinite(value) && value > 0 && value < 0.5 ? value : null;
    } catch {
      return null;
    }
  }

  /** Nothing to draw yet: the round has not started. */
  private idleFrame(): DrumFrame {
    return {
      round: 0,
      mushrooms: [],
      at: 0,
      hop: null,
      ask: null,
      ring: null,
      beat: null,
      groove: null,
      grade: 'perfect',
      now: this.sounds.now,
      waiting: false,
      held: false,
      stepHint: null,
      layers: 1,
      extras: this.extras(),
      hits: 0,
      bonks: 0,
      solo: false,
      finished: false,
      paused: false,
    };
  }
}
