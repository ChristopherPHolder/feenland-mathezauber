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
import type { ToyId } from '../../shared/toys/toy-list';
import { ToyPicture } from '../../shared/toys/toy-picture';
import { AgentGadget } from './agent-art';
import { unlock, wheelTurn } from './agent-code';
import { AgentDemo } from './agent-demo';
import { AgentDesk } from './agent-desk';
import { type AgentFrame, COLOUR, OPEN, PARTY, TONGUE } from './agent-frame';
import {
  AGENT_PACES,
  type AgentPace,
  BEST_POINTS,
  CLEAN_MISSES,
  CLEAN_POINTS,
  CODE_POINTS,
  lightSeconds,
  nextTask,
  parseAgentPace,
  readWith,
  starsFor,
  type Task,
  TIME_POINTS,
} from './agent-game';
import { GUIDE_KEY, GUIDED_MESSAGES, IDLE_GUIDE } from './agent-guide';
import { AgentKey } from './agent-key';
import { layoutFor, type Shape, shapeOf } from './agent-layout';
import { TOTAL_STAGES } from './agent-levels';
import { agentText, type AgentMessageKey } from './agent-messages';
import { AGENT_MUSIC } from './agent-music';
import { AgentScene } from './agent-scene';
import { AgentScores } from './agent-scores';
import { AgentSounds } from './agent-sounds';
import { agentStage, agentStages } from './agent-stages';
import { AgentStrip } from './agent-strip';
import { markText, picksOf, placesOf } from './agent-view';
import type { AgentState } from './agent-world';

/** How well a message was read. */
type Finish = 'Best' | 'Clean' | 'Free';

interface Round {
  /** A number of its own for every message the scene has to put up afresh. */
  readonly number: number;
  readonly n: number;
  readonly count: number;
  readonly task: Task;
  /** A letter, or the number of a sign, for every place; null: not found yet. */
  readonly found: readonly (string | null)[];
  readonly active: number;
  /** What does not fit shakes in its place and falls out. */
  readonly wrong: { readonly n: number; readonly id: string } | null;
  /** The machine has read nonsense: it shows it for a moment. */
  readonly nonsense: string | null;
  readonly turn: number;
  /** The machine is reading, letter by letter. */
  readonly reading: boolean;
  readonly misses: number;
  readonly lamp: boolean;
  /** One more for every letter and every turn: the cogwheels follow it. */
  readonly turns: number;
  readonly noes: number;
  readonly said: AgentMessageKey | null;
  readonly phase: 'play' | 'open' | 'party';
  readonly caught: readonly ToyId[];
  readonly finishes: readonly Finish[];
  /** The torch has gone out: its bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.agent-pace.v1';
const BANNER_TIME = 1900;
/** The band speeds up for the torch's last seconds (at most its last third). */
const HURRY_SECONDS = 6;
/** So long a wrong letter shakes before it is gone, and so long nonsense can be seen. */
const FALLS = 0.9;
const NONSENSE = 1.6;
/** The machine reads one letter after the other. */
const READS = 0.16;

/** At the party there is no key: the machine has the scene for itself. */
const STAGE_FOR_PARTY: Shape = { places: 5, paper: 'none', count: 0 };

let messages = 0;

@Component({
  selector: 'app-agent',
  imports: [
    AgentDemo,
    AgentDesk,
    AgentGadget,
    AgentKey,
    AgentScene,
    AgentStrip,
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
    ToyPicture,
  ],
  providers: [GameMusic, AgentSounds],
  templateUrl: './agent.html',
  styleUrls: ['./agent.css', './agent-play.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class AgentChameleon {
  /** Messages read before the torch goes out, one after the other, make its bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly lightBase = TIME_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(AgentSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(AgentScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => agentStage(this.params()?.get('id')) ?? agentStages[0]!); // prettier-ignore
  protected readonly position = computed(() => this.stage().stage);
  protected readonly levelId = computed(() => `agent-${this.position()}`);
  protected readonly levelLinks = agentStages.map(({ stage }) => ({
    stage,
    route: ['/adventure', `agent-${stage}`],
  }));
  protected readonly nextLink = computed(() =>
    this.position() < TOTAL_STAGES ? ['/adventure', `agent-${this.position() + 1}`] : null,
  );

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseAgentPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly light = countdown(() => this.lightsOut());
  protected readonly secondsLeft = this.light.secondsLeft;
  protected readonly lightShare = this.light.share;
  protected readonly banner = signal<AgentMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newPrize = signal(false);

  protected readonly coachOpen = signal(false);
  /** With the first messages of a device the buttons hop. */
  private readonly guide = guideCounter(GUIDE_KEY);
  protected readonly learning = signal(this.guide.count() < GUIDED_MESSAGES);
  /** The child has waited a while without doing anything. */
  private readonly idle = signal(false);

  protected readonly task = computed(() => this.round().task);
  protected readonly turns = computed(() => this.task().kind.way === 'set');
  protected readonly writes = computed(() => this.task().kind.way === 'write');
  protected readonly locked = computed(() => {
    const { phase, reading, nonsense, active } = this.round();
    // No place left: the message is about to open.
    return phase !== 'play' || reading || nonsense !== null || active < 0;
  });
  protected readonly stars = computed(() =>
    starsFor(this.round().finishes.map((one) => one !== 'Free')),
  );

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { finishes } = this.round();
    const right = finishes.filter((one) => one !== 'Free').length;
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(right, finishes.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  // ---- The bar on top -------------------------------------------------------------------------------------

  /** What the chameleon has caught so far; what is still to come is only a question mark. */
  protected readonly beads = computed(() => {
    const { count, n, caught, finishes } = this.round();
    return Array.from({ length: count }, (_, k) => ({
      toy: caught[k] ?? null,
      clean: !!finishes[k] && finishes[k] !== 'Free',
      now: k === n && k >= caught.length,
    }));
  });
  protected readonly beadsText = computed(() => {
    const { n, count } = this.round();
    return this.t('messageOf', { n: n + 1, total: count });
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly trackState = computed(() => {
    const { late, phase } = this.round();
    if (late) return 'over';
    return phase === 'open' ? 'won' : 'running';
  });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');

  protected readonly frame = computed<AgentFrame>(() => {
    const { number, task, found, noes, turns, phase, caught, late } = this.round();
    return {
      number,
      toy: task.word.toy,
      full: found.map((one) => one !== null),
      noes,
      turns,
      mood: phase,
      caught: phase === 'open' ? caught.slice(0, -1) : caught,
      light: this.timed() && this.light.total() > 0 && phase === 'play' ? (late ? 0 : this.lightShare()) : null, // prettier-ignore
      late: late && phase === 'play',
    };
  });
  protected readonly shape = computed(
    () => (this.round().phase === 'party' ? STAGE_FOR_PARTY : shapeOf(this.task())),
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );
  protected readonly view = computed<AgentState>(() => ({
    frame: this.frame(),
    shape: this.shape(),
    timed: this.timed(),
  }));
  protected readonly loadWorld = earlyWorld<AgentState>(() =>
    import('./agent-world').then((m) => m.AgentWorld),
  );
  protected readonly layout = computed(() => {
    const { width, height } = this.size();
    return layoutFor(width, height, this.shape(), { timed: this.timed() });
  });
  protected readonly places = computed(() => {
    const { task, found, active, wrong, lamp, turn, phase, nonsense } = this.round();
    const { kind } = task;
    // Looking for a real word, the child sees at once what the machine would read.
    const tries = nonsense ?? (kind.clue === 'none' && phase === 'play' ? readWith(task, turn) : null); // prettier-ignore
    const at = this.locked() || this.turns() ? -1 : active;
    return placesOf(this.i.locale(), { task, found, active: at, wrong, lamp: lamp && kind.clue === 'none', tries }); // prettier-ignore
  });
  /** In a chain of jumps one letter comes after the other; otherwise the child begins where it likes. */
  protected readonly free = computed(
    () => !this.locked() && !this.turns() && this.task().kind.code !== 'jumps',
  );
  /** What lies in the scene, in words. */
  protected readonly sceneText = computed(() => {
    const { task, turn } = this.round();
    const locale = this.i.locale();
    if (this.turns() || task.kind.code === 'wheel') {
      const now = this.t('wheelNow', { letter: unlock('A', wheelTurn(turn)) });
      return task.kind.clue === 'none' ? `${now} ${this.t('wheelReads', { text: readWith(task, turn) })}` : now; // prettier-ignore
    }
    return task.known
      .map(({ word, signs }) =>
        this.t('keyKnown', {
          word: word.text,
          signs: signs.map((sign) => markText(locale, { kind: 'sign', sign })).join(', '),
        }),
      )
      .join(' ');
  });

  // ---- The desk --------------------------------------------------------------------------------------------

  protected readonly picks = computed(() => {
    const { task, active, lamp } = this.round();
    return picksOf(this.i.locale(), { task, active, lamp });
  });

  protected readonly reward = computed(() => {
    const { phase, complete, count } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    return {
      big: stars === 3,
      cheer: this.t(`rewardStars${stars}` as AgentMessageKey),
      points: this.t('rewardMessages', { n: count }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything at the
   * party. Null once the round is done: the fanfare's turn.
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
  private wrongTimer?: ReturnType<typeof setTimeout>;
  /** The end came while the film was open: it waits until that is closed. */
  private endAfterCoach = false;

  constructor() {
    this.music.follow(this.light, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('discover');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(AGENT_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The buttons over the machine follow the scene's size, like the camera does.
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

  protected t(key: AgentMessageKey, values: Record<string, string | number> = {}) {
    return agentText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `agent${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as AgentMessageKey;
  }
  protected prizeName(kind: number) {
    return this.t(`prize${kind}` as AgentMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const { kinds } = this.stage();
    return AGENT_PACES.map(({ id, label }) => {
      const usual = kinds.reduce((sum, kind) => sum + lightSeconds(id, kind, kind.long[1]), 0) / kinds.length; // prettier-ignore
      return {
        id,
        title: this.t(label),
        detail: id === 'off' ? this.t('paceUnlimited') : this.t('paceSeconds', { n: Math.round(usual / 5) * 5 }), // prettier-ignore
      };
    });
  });
  protected selectPace(pace: AgentPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.light.clear();
      this.patch({ late: false });
    }
  }

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.light.release('moves');
    this.endAfterCoach = false;
    this.light.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newPrize.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(AGENT_MUSIC, 1);
    this.sounds.play('start');
    this.begin();
  }

  // ---- Reading letter by letter ---------------------------------------------------------------------------

  /** The child wants to look for another letter first. */
  protected select(n: number) {
    if (!this.free() || this.round().found[n] || this.round().active === n) return;
    this.sounds.play('choose');
    this.patch({ active: n, lamp: false, said: null });
    this.armIdle();
  }
  protected pick(id: string) {
    const { task, active, found, turns } = this.round();
    if (this.locked() || this.turns()) return;
    if (task.wanted[active] !== id) return this.miss({ wrong: { n: active, id } }, 'wrong');
    clearTimeout(this.wrongTimer);
    const next = found.map((one, n) => (n === active ? id : one));
    // On to the next empty place, and round again to the first one.
    const open = next.flatMap((one, n) => (one === null ? [n] : []));
    this.sounds.play('letter', next.length - open.length - 1);
    this.patch({
      found: next,
      active: open.find((n) => n > active) ?? open[0] ?? -1,
      wrong: null,
      lamp: false,
      turns: turns + 1,
      said: null,
    });
    this.armIdle();
    if (!open.length) this.later(0.45, () => this.opened());
  }
  private miss(change: Partial<Round>, said: AgentMessageKey) {
    const { misses, noes } = this.round();
    this.sounds.play('no');
    this.patch({ ...change, misses: misses + 1, noes: noes + 1, said });
    this.armIdle();
    clearTimeout(this.wrongTimer);
    if (change.wrong) this.wrongTimer = setTimeout(() => this.patch({ wrong: null }), FALLS * 1000);
  }

  // ---- The wheel ------------------------------------------------------------------------------------------

  protected turnBy(steps: number) {
    if (this.locked() || !this.turns()) return;
    const { turn, turns } = this.round();
    this.sounds.play('click', wheelTurn(turn + steps));
    this.patch({ turn: turn + steps, turns: turns + Math.sign(steps), said: null });
    this.armIdle();
  }
  /** The machine reads the message with the wheel as it stands. */
  protected read() {
    if (this.locked() || !this.turns()) return;
    const { task, turn } = this.round();
    if (wheelTurn(turn) !== wheelTurn(task.turn)) {
      this.miss({ nonsense: readWith(task, turn), lamp: false }, 'wrongTurn');
      return this.later(NONSENSE, () => this.patch({ nonsense: null }));
    }
    this.sounds.play('read');
    this.patch({ reading: true, lamp: false, said: null });
    this.readOn(0);
  }
  private readOn(n: number) {
    const { task, found, turns } = this.round();
    if (n >= task.wanted.length) return this.later(0.4, () => this.opened());
    this.later(READS, () => {
      this.sounds.play('letter', n);
      this.patch({
        found: found.map((one, k) => (k === n ? task.wanted[n]! : one)),
        turns: turns + 1,
      });
      this.readOn(n + 1);
    });
  }

  // ---- A message has been read -------------------------------------------------------------------------

  private opened() {
    const { misses, late, quick, score, finishes, caught, task } = this.round();
    const finish: Finish = misses > CLEAN_MISSES ? 'Free' : misses ? 'Clean' : 'Best';
    const points = (finish === 'Free' ? 0 : CLEAN_POINTS) + (finish === 'Best' ? BEST_POINTS : 0);
    const inTime = this.timed() && this.light.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.light.stop();
    this.sounds.play('open');
    this.sounds.play('snap', 0, TONGUE);
    this.sounds.play('colour', finishes.length, COLOUR);
    if (finish !== 'Free') this.sounds.play('clean', 0, COLOUR + 0.5);
    this.patch({
      phase: 'open',
      reading: false,
      active: -1,
      lamp: false,
      said: null,
      caught: [...caught, task.word.toy],
      finishes: [...finishes, finish],
      quick: quick + (inTime ? 1 : 0),
      score: score + CODE_POINTS + points + (inTime ? TIME_POINTS : 0) + extra,
    });
    if (this.guide.add() >= GUIDED_MESSAGES) this.learning.set(false);
    this.later(OPEN, () => this.nextMessage());
  }
  private nextMessage() {
    const { n, count, caught } = this.round();
    if (n + 1 >= count) return this.party();
    this.patch(this.message(n + 1, caught));
    this.sounds.play('next');
    this.begin();
  }

  // ---- The lamp and the torch -----------------------------------------------------------------------------

  protected shine() {
    if (this.locked()) return;
    this.sounds.play('lamp');
    this.patch({ lamp: !this.round().lamp, said: null });
    this.armIdle();
  }
  private lightsOut() {
    if (this.round().phase !== 'play') return;
    this.sounds.play('dark');
    this.chain.add(false);
    this.showBanner('lightBanner');
    this.patch({ late: true });
  }

  /** The chameleon tries on every colour there is; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', late: false });
    this.light.clear();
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
    const result = this.scores.finish(this.position(), round.score);
    this.newBest.set(result.best);
    this.newPrize.set(result.first);
    // The winner's fanfare by stars, then the new best and the new gadget.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Letters can be typed, the arrows turn the wheel, and Enter goes on at the end. */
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
    const { key } = event;
    const target = event.target instanceof Element ? event.target : null;
    if (key === 'Enter') {
      if (event.repeat || this.round().phase !== 'party') return;
      if (!target?.closest('button, a, input, textarea, select')) this.finish();
      return;
    }
    if (target?.closest('input, textarea, select')) return;
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      if (!this.turns() || this.locked()) return;
      event.preventDefault();
      return this.turnBy(key === 'ArrowLeft' ? -1 : 1);
    }
    const letter = key.toLocaleUpperCase(this.i.locale());
    if (event.repeat || this.writes() || !this.task().picks.includes(letter)) return;
    this.pick(letter);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, finishes, task, said, active } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'open') return this.t(`status${finishes.at(-1)!}`, { word: task.word.text });
    if (said) return this.t(said);
    const { way, code, clue } = task.kind;
    if (way === 'write') return this.t('askWrite');
    if (way === 'crack') return this.t(task.known.length > 1 ? 'askCrackTwo' : 'askCrack');
    if (way === 'set') {
      const { real = '', code: secret = '' } = task.clue ?? {};
      const key = clue === 'pair' ? 'askPair' : clue === 'first' ? 'askFirst' : 'askNone';
      return this.t(key, { real, code: secret });
    }
    if (code === 'jumps')
      return active > 0
        ? this.t('askJumps', { letter: task.word.text[active - 1]! })
        : this.t('askStart');
    const asks = { signs: 'askSigns', corners: 'askCorners', numbers: 'askNumbers', sums: 'askSums', wheel: 'askWheel' } as const; // prettier-ignore
    return this.t(asks[code]);
  });
  /** What hops to say "use me next": all the buttons at once, never the right one of them. */
  protected readonly nextTap = computed(() => {
    if (!this.started() || this.coachOpen() || this.locked()) return null;
    const { lamp, found, turns } = this.round();
    if (this.idle() && !lamp) return 'lamp';
    if (!this.learning()) return null;
    if (this.turns()) return turns ? null : 'turn';
    return found.some((one) => one !== null) ? null : 'picks';
  });

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { finishes, count } = this.round();
    const stars = this.stars();
    const clean = finishes.filter((one) => one !== 'Free').length;
    const best = finishes.filter((one) => one === 'Best').length;
    return {
      title: (stars < 3 ? 'done' : 'perfectRound') as AgentMessageKey,
      help: (['oneStar', 'twoStars', 'threeStars'] as const)[stars - 1]!,
      tiles: [
        [`${clean}/${count}`, 'tileClean'],
        [`${best}`, 'tileBest'],
      ] as const,
    };
  });
  /** The gadget of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return agentStages.map(({ stage }) => {
      const mine = found.includes(stage);
      const values = { n: stage, name: this.prizeName(stage) };
      return { stage, mine, label: this.t(mine ? 'albumMine' : 'albumFree', values) };
    });
  });

  // ---- Helpers ------------------------------------------------------------------------------------

  /** A new message has come. */
  private begin() {
    const { kind, word } = this.round().task;
    this.light.start(this.timed() ? lightSeconds(this.pace(), kind, word.text.length) : 0);
    this.armIdle();
    this.focus('app-agent-desk button');
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }
  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }
  /** After a quiet spell the lamp hops. */
  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The torch waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.light.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }
  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.light.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.finish();
  }

  private showBanner(key: AgentMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }
  private stopTimers() {
    clearTimeout(this.stepTimer);
    clearTimeout(this.bannerTimer);
    clearTimeout(this.idleTimer);
    clearTimeout(this.wrongTimer);
  }
  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  /** The nth message of a round, with nothing found yet. */
  private message(n: number, caught: readonly ToyId[]) {
    const { kinds } = this.stage();
    const task = nextTask(kinds[n]!, this.i.locale(), caught);
    return {
      number: ++messages,
      n,
      task,
      found: task.wanted.map(() => null),
      active: 0,
      wrong: null,
      nonsense: null,
      turn: task.start,
      reading: false,
      misses: 0,
      lamp: false,
      turns: 0,
      said: null,
      phase: 'play',
      late: false,
    } as const;
  }
  private fresh(): Round {
    return {
      ...this.message(0, []),
      count: this.stage().kinds.length,
      noes: 0,
      caught: [],
      finishes: [],
      quick: 0,
      score: 0,
      complete: false,
    };
  }
}
