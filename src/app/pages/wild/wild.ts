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
import { askText, missingSaid, REFUSED, type Said, tapSaid, troubleSaid } from './wild-ask';
import { type Day, fewest, many, runDay } from './wild-day';
import { WildDemo } from './wild-demo';
import { chainCounts, frameOf, mealSeconds, snaps } from './wild-frame';
import {
  answerOf,
  change,
  changesMade,
  CLEAN_POINTS,
  DRY_POINTS,
  helpFor,
  isClean,
  isLiving,
  parseWildPace,
  PLACE_POINTS,
  roomLeft,
  startDay,
  startPlay,
  starsFor,
  tap,
  taskSeconds,
  WILD_PACES,
  type WildPace,
  type WildPlay,
} from './wild-game';
import { GUIDE_KEY, GUIDED_PLACES, IDLE_GUIDE } from './wild-guide';
import { FLOWERS, foodsHere, isBee, isPlant, type KindId, tierOf } from './wild-kinds';
import { groundOf, onScreen, wildLayout } from './wild-layout';
import { TOTAL_STAGES } from './wild-cards';
import { wildText, type WildMessageKey } from './wild-messages';
import { WILD_MUSIC } from './wild-music';
import { PHOTOS, WildPicture } from './wild-picture';
import { WildScene } from './wild-scene';
import { WildScores } from './wild-scores';
import { signOf } from './wild-signs';
import { WildSounds } from './wild-sounds';
import { openRound, plantOf, wildStage, wildStages, type WildTask } from './wild-stages';
import { KIND_WORDS } from './wild-words';
import type { WildState } from './wild-world';

interface Round {
  /** A number of its own for every fresh place. */
  readonly number: number;
  readonly tasks: readonly WildTask[];
  readonly at: number;
  readonly play: WildPlay;
  /**
   * Everybody is still here before a kind goes; the child thinks; the day goes by; something went wrong
   * and is there to be seen; the place lives; the kind that was gone is back; all of them live.
   */
  readonly phase: 'opens' | 'play' | 'day' | 'trouble' | 'done' | 'back' | 'party';
  /** The day that goes by, and the meal that is on. */
  readonly day: Day | null;
  readonly meal: number;
  /** Goes up with every movement of the scene. */
  readonly step: number;
  /** What was said last. */
  readonly said: Said | null;
  /** It rains: no bonus for this place any more. */
  readonly late: boolean;
  /** For every place so far: right at the first go, and without help? */
  readonly clean: readonly boolean[];
  /** So many were done before the rain. */
  readonly dry: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.wild-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the rain (at most a third of the time). */
const HURRY_SECONDS = 8;
/** How long something is said over a question that has to be read again. */
const SAYS = 3600;
/** Seconds: everybody is still here; what went wrong; the place lives; what happens without a kind; the party. */
const OPENS = 1.7;
const TROUBLE = 2.6;
const LIVES = 2.1;
const WITHOUT = 2.8;
const PARTY = 5.2;

let numbers = 0;

/** Somebody is away for a while here, and comes back when the place is done. */
const comesBack = ({ kind }: WildTask): boolean => kind === 'gone' || kind === 'winter';
function helpKey({ kind }: WildTask, struck: boolean): WildMessageKey {
  if (kind === 'gap') return 'helpGap';
  if (kind === 'winter') return 'helpWinter';
  return kind === 'chain' && !struck ? 'helpChain' : 'helpCard';
}

@Component({
  selector: 'app-wild',
  imports: [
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
    WildDemo,
    WildPicture,
    WildScene,
  ],
  providers: [WildSounds, GameMusic],
  templateUrl: './wild.html',
  styleUrls: ['./wild.css', './wild-play.css', './wild-desk.css', './wild-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class WildPlace {
  /** Places that live before the rain, one after the other, make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = DRY_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(WildSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(WildScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => wildStage(this.params()?.get('id')) ?? wildStages[0]!);
  /** The number in the level's id, and its place in the row, which is what the child reads. */
  protected readonly number = computed(() => this.stage().stage);
  protected readonly position = computed(() => wildStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `wild-${this.number()}`);
  protected readonly levelLinks = wildStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `wild-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseWildPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.rains());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<WildMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first place on a device the next button hops. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_PLACES);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly task = computed(() => this.play().task);
  private readonly words = computed(() => KIND_WORDS[this.i.locale()]);
  /** While something moves nobody can change anything; what went wrong may be changed at once. */
  protected readonly locked = computed(() => !['play', 'trouble'].includes(this.round().phase));
  protected readonly stars = computed((): 1 | 2 | 3 =>
    this.round().clean.length ? starsFor(this.round().clean) : 1,
  );
  /** In some levels plants and animals are put somewhere; there the desk is always high enough. */
  protected readonly tall = computed(() =>
    this.stage().tasks.some(({ kind }) => ['settle', 'fix', 'between', 'guest'].includes(kind)),
  );

  private readonly levelCompletion = levelCompletion(this.levelId, () => {
    const { clean } = this.round();
    return {
      stars: this.stars(),
      mastered: this.stars() >= (this.position() === TOTAL_STAGES ? 3 : 2),
      ...roundCounts(clean.filter(Boolean).length, clean.length),
    };
  });
  protected readonly saveFailed = this.levelCompletion.saveFailed;
  protected readonly best = computed(() => this.scores.best()[this.levelId()] ?? 0);

  /** The places of the round. */
  protected readonly beads = computed(() => {
    const { tasks, at, play } = this.round();
    const done = play.solved ? at + 1 : at;
    return tasks.map((_, n) => ({ done: n < done, now: n === done }));
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the land has its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  protected readonly frame = computed(() => {
    const { number, step, play, phase, day, meal, late } = this.round();
    const good = phase === 'back' || (phase === 'done' && !comesBack(play.task));
    return frameOf(play, {
      number,
      step,
      day,
      meal,
      rain: late && phase !== 'party',
      before: ['opens', 'back', 'party'].includes(phase),
      mood:
        phase === 'party' ? 'party' : good ? 'good' : phase === 'day' ? 'day' : 'calm', // prettier-ignore
    });
  });
  protected readonly layout = computed(() =>
    wildLayout(this.size().width, this.size().height, {
      tiers: this.frame().tiers,
      timed: this.tracked(),
    }),
  );
  /** How much of the time is gone: the pool dries up. Null without a clock, in the rain and when all is well. */
  protected readonly gone = computed(() => {
    const { phase, late } = this.round();
    const counts = this.timed() && this.clock.total() > 0 && !late;
    return counts && ['play', 'day', 'trouble'].includes(phase) ? 1 - this.timeShare() : null;
  });
  protected readonly view = computed<WildState>(() => ({
    ...this.frame(),
    timed: this.tracked(),
    gone: this.gone(),
  }));
  protected readonly loadWorld = earlyWorld<WildState>(() =>
    import('./wild-world').then((m) => m.WildWorld),
  );
  /** Over whoever is hungry: what it would have liked to eat. And where nobody is left: who was there. */
  protected readonly bubbles = computed(() => {
    const { phase, day, meal, play } = this.round();
    const at = this.layout();
    // A gap and a sleeper are there all the time; what somebody would have liked, only afterwards.
    const after = phase === 'trouble' || phase === 'done';
    const spot = (point: readonly [number, number, number]) => {
      const [x, y] = onScreen(at, point);
      return { x, y };
    };
    const hungry = this.frame()
      .bubbles.map(({ key, food, at: point }) => ({
        key,
        ...signOf(food),
        bare: false,
        ...spot(point),
      }))
      .filter(({ sign }) => after || sign);
    const { kinds } = play.task;
    const bare = (phase === 'trouble' ? (day?.meals[meal]?.empty ?? []) : []).map((kind) => {
      const { y, z } = groundOf(tierOf(kind, kinds));
      const others = kinds.filter((one) => tierOf(one, kinds) === tierOf(kind, kinds));
      const x = (others.indexOf(kind) - (others.length - 1) / 2) * 2.4;
      return { key: `bare ${kind}`, food: kind, sign: '', bare: true, ...spot([x, y + 0.9, z]) };
    });
    return [...hungry, ...(hungry.length ? [] : bare)];
  });

  // ---- The desk --------------------------------------------------------------------------------------------

  /** settle, fix: everybody who lives here, from the plants to the hunters. */
  protected readonly farm = computed(() => {
    const { task, counts, look } = this.play();
    if (!isLiving(task)) return [];
    const words = this.words();
    const guided = this.guided();
    return task.kinds.map((kind) => {
      const { name } = words[kind];
      const bee = isBee(kind);
      const foods = bee ? [plantOf(task.kinds)] : foodsHere(kind, task.kinds);
      const bites = bee ? FLOWERS : (task.appetite[kind] ?? 1);
      const needsBee = isPlant(kind) && task.kinds.some(isBee);
      const food = foods.map((one) => words[one].many).join(` ${this.t('or').toLowerCase()} `);
      return {
        kind,
        name,
        n: many(counts, kind),
        fixed: !!task.fixed[kind],
        look:
          look === kind ||
          (!!look && (isBee(look) ? isPlant(kind) : foodsHere(look, task.kinds).includes(kind))),
        calls: guided === kind,
        plant: isPlant(kind),
        bee,
        needsBee,
        foods,
        bites,
        eats: isPlant(kind)
          ? this.t(needsBee ? 'needsBee' : 'needsLight')
          : bee
            ? this.t('visits', { n: bites })
            : this.t(bites > 1 ? 'eatsMany' : 'eats', { food, n: bites }),
      };
    });
  });
  /** Free places, as dots; or the changes that are left. */
  protected readonly room = computed(() => {
    const play = this.play();
    const { task } = play;
    if (!isLiving(task)) return null;
    if (task.kind === 'fix') {
      const left = task.changes - changesMade(play);
      const dots = Array.from({ length: task.changes }, (_, n) => n < left);
      return { dots, free: left, fix: true, text: this.t('changesLeft', { n: left }) };
    }
    // Between the hunters and the plants the room does not matter.
    if (task.scarce) return null;
    const free = roomLeft(play);
    const dots = Array.from({ length: task.room }, (_, n) => n < task.room - free);
    return { dots, free, fix: false, text: this.t('room', { n: free }) };
  });
  /** chain, gone: the cards. */
  protected readonly cards = computed(() => {
    const { task, struck, placed, solved } = this.play();
    if (isLiving(task)) return [];
    const guided = this.guided();
    return task.cards.map((kind) => {
      const nth = placed.indexOf(kind) + 1;
      const gone = struck.includes(kind);
      const { name } = this.words()[kind];
      const right = nth > 0 || (solved && kind === answerOf(this.play()));
      const key = gone ? 'cardGone' : nth ? 'cardPlaced' : 'card';
      return {
        kind,
        name,
        nth: task.kind === 'chain' ? nth : 0,
        used: nth > 0,
        gone,
        right,
        calls: guided === kind,
        label: this.t(key, { name, n: nth }),
      };
    });
  });
  /** The very first place: what comes next, a kind or the day. */
  protected readonly guided = computed((): KindId | 'day' | null => {
    const { at, phase, play } = this.round();
    if (at || phase !== 'play' || !this.learning() || this.number() > 2) return null;
    const { task, counts, placed } = play;
    if (task.kind === 'chain') return placed.length ? null : plantOf(task.kinds);
    if (task.kind !== 'settle') return null;
    const good = fewest(task.kinds, task.fixed, task.appetite);
    return [...task.kinds].reverse().find((kind) => many(counts, kind) < good[kind]!) ?? 'day';
  });

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as WildMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardPlaces', { n: clean.length }) };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything at the end.
   * Null once the round is done: the fanfare's turn.
   */
  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    const { complete, phase } = this.round();
    return complete ? null : phase === 'party' ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stepTimer?: ReturnType<typeof setTimeout>;
  private sayTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** What came while the film was open: it waits until that is closed. */
  private afterCoach: (() => void) | null = null;

  constructor() {
    this.music.follow(this.clock, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('discover');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(WILD_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own looking counts: the cloud waits while the animals eat.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('turn') : this.clock.release('turn')));
    });
    // The bubbles follow the scene's size, like the camera does.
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

  protected t(key: WildMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return wildText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `wild${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as WildMessageKey;
  }
  protected photoOf(stage: number): KindId {
    return PHOTOS[stage - 1]!;
  }
  protected photoName(stage: number) {
    return this.words()[this.photoOf(stage)].name;
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as WildMessageKey);
  }
  protected readonly paceOptions = computed(() =>
    WILD_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: taskSeconds(id, this.round().tasks[0]!) }),
    })),
  );

  protected selectPace(pace: WildPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.clock.clear();
      this.patch({ late: false });
    }
  }

  protected begin() {
    this.chain.reset();
    this.stopTimers();
    this.afterCoach = null;
    this.clock.stop();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newOne.set(false);
    this.started.set(true);
    this.music.play(WILD_MUSIC, 1);
    this.sounds.play('start');
    this.opens();
    this.focus('.cards');
  }

  // ---- Who lives here -----------------------------------------------------------------------------------

  protected add(kind: KindId, by: 1 | -1) {
    if (this.locked()) return;
    if (this.round().phase === 'trouble') this.rewind();
    this.armIdle();
    const next = change(this.play(), kind, by);
    if (typeof next === 'string') {
      this.sounds.play('nothing');
      const key = REFUSED[next];
      if (key) this.say({ key });
      return;
    }
    clearTimeout(this.sayTimer);
    this.sounds.play(by > 0 ? 'more' : 'less', many(next.counts, kind));
    this.patch({ play: next, said: null });
  }
  /** Good morning: everybody looks for something to eat. */
  protected go() {
    if (this.locked()) return;
    if (this.round().phase === 'trouble') this.rewind();
    this.armIdle();
    const nobody = missingSaid(this.i.locale(), this.play());
    if (nobody) {
      this.sounds.play('nothing');
      return this.say(nobody);
    }
    const { play, day } = startDay(this.play());
    this.sounds.play('morning');
    this.runs(play, day);
  }
  /** One meal after the other, as far as the day goes. */
  private runs(play: WildPlay, day: Day, meal = 0) {
    clearTimeout(this.sayTimer);
    this.rest();
    this.patch({ play, day, meal, said: null, phase: 'day', step: this.round().step + 1 });
    const eaten = day.meals.slice(0, meal).reduce((sum, { bites }) => sum + bites.length, 0);
    const bite = isBee(day.meals[meal]!.eater) ? 'buzz' : 'munch';
    [...new Set(snaps(day, meal))].forEach((when, n) => this.sounds.play(bite, eaten + n, when));
    this.later(mealSeconds(day, meal), () => {
      if (day.meals[meal + 1]) return this.runs(play, day, meal + 1);
      if (day.good) return this.solved(play, { key: isLiving(play.task) ? 'rightPlace' : 'rightChain' }); // prettier-ignore
      this.sounds.play('hungry');
      this.patch({ phase: 'trouble', said: troubleSaid(this.i.locale(), day, play) });
      this.later(TROUBLE, () => this.rewind());
    });
  }
  /** Everybody is back as before the day. What was wrong stays on the board until something changes. */
  private rewind() {
    clearTimeout(this.stepTimer);
    this.patch({ phase: 'play', day: null, meal: -1, step: this.round().step + 1 });
    this.armIdle();
  }

  // ---- Who eats whom ------------------------------------------------------------------------------------

  protected pick(kind: KindId) {
    if (this.locked()) return;
    this.armIdle();
    const before = this.play();
    const { play, result } = tap(before, kind);
    if (result === 'none') return;
    const said = tapSaid(this.i.locale(), { before, kind, result });
    if (result === 'next' || result === 'solved') {
      if (play.task.kind === 'winter')
        this.sounds.play(play.task.flies.includes(kind) ? 'away' : 'snooze');
      else this.sounds.play('found', play.placed.length);
      if (result === 'next') {
        this.patch({ play });
        return said ? this.say(said, 1700) : undefined;
      }
      if (comesBack(play.task)) return this.solved(play, said);
      // The chain is there: a day goes by in it.
      this.patch({ play });
      const { kinds } = play.task;
      return this.runs(play, runDay(kinds, chainCounts(play.task)));
    }
    this.sounds.play('miss');
    this.patch({ play });
    if (said) this.say(said);
  }

  /** The place lives: a moment to look at it, and then the next one. */
  private solved(play: WildPlay, said: Said | null) {
    const { late, score, dry, clean, day, step } = this.round();
    const right = isClean(play);
    const inTime = this.timed() && this.clock.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    this.rest();
    clearTimeout(this.sayTimer);
    this.sounds.play('right', clean.length);
    if (this.guide.add() >= GUIDED_PLACES) this.learning.set(false);
    this.patch({
      play,
      said,
      phase: 'done',
      meal: day ? day.meals.length : -1,
      step: step + 1,
      clean: [...clean, right],
      dry: dry + (inTime ? 1 : 0),
      score: score + PLACE_POINTS + (right ? CLEAN_POINTS : 0) + (inTime ? DRY_POINTS : 0) + extra,
    });
    if (inTime) this.sounds.play('dry', 0, 0.7);
    const lives = () => {
      this.showBanner(inTime ? 'goodBanner' : 'doneBanner');
      this.later(LIVES, () => this.next());
    };
    if (!comesBack(play.task)) return lives();
    // First what happens without the lost kind, or in the snow, and then they come back.
    this.later(WITHOUT, () => {
      this.sounds.play('more', 5);
      this.patch({ phase: 'back', step: this.round().step + 1, said: { key: play.task.kind === 'winter' ? 'backSpring' : 'backAgain' } }); // prettier-ignore
      lives();
    });
  }
  private next() {
    const { at, tasks } = this.round();
    const task = tasks[at + 1];
    if (!task) return this.party();
    this.sounds.play('next');
    this.patch({ at: at + 1, ...this.opened(task) });
    this.opens();
  }
  /** Where a kind goes, it is there first: then the child sees who is gone, or who comes along. */
  private opens() {
    if (this.round().phase !== 'opens') return this.search();
    this.later(OPENS, () => {
      this.sounds.play(this.task().kind === 'gone' ? 'gone' : 'guest');
      this.patch({ phase: 'play', step: this.round().step + 1 });
      this.search();
    });
  }

  // ---- Help and the rain -------------------------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    if (this.round().phase === 'trouble') this.rewind();
    this.sounds.play('help');
    this.armIdle();
    const before = this.play();
    const play = helpFor(before);
    this.patch({ play });
    if (play.look) {
      const { them } = this.words()[play.look];
      return this.say({ key: 'helpLook', values: { them } }, 7000);
    }
    const struck = play.struck.length > before.struck.length;
    this.say({ key: helpKey(play.task, struck) }, 6000);
  }
  /** The time is up: the cloud is here. */
  private rains() {
    this.chain.add(false);
    this.sounds.play('rain');
    this.showBanner('lateBanner');
    this.patch({ late: true });
    this.say({ key: 'late' });
  }

  /** The end: the last place has a party; then the finish card comes. */
  private party() {
    clearTimeout(this.sayTimer);
    this.patch({ phase: 'party', said: null });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.after .primary');
    this.later(PARTY, () => this.finish());
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    const round = this.round();
    if (round.phase !== 'party' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newOne.set(result.first);
    // The winner's fanfare by stars, then the new best and the new photo.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('photo', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Everything is a button; at the party Enter goes on. */
  protected onKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.repeat || !this.started() || this.coachOpen()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (this.round().phase === 'party' && !target?.closest('button, a')) this.finish();
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, said, play } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (said) return this.t(said.key, said.values);
    return phase === 'day' ? this.t('day') : askText(this.i.locale(), play);
  });
  protected readonly nextTap = computed(
    () =>
      this.started() && !this.coachOpen() && !this.locked() && this.idle() && !this.play().helped,
  );
  /** Says something for a while; then the question comes back. */
  private say(said: Said, ms = SAYS) {
    clearTimeout(this.sayTimer);
    this.patch({ said });
    this.sayTimer = setTimeout(() => this.patch({ said: null }), ms);
  }

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const title: WildMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: WildMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar';
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The photo of every level, or its empty frame. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return wildStages.map(({ stage }, n) => {
      const mine = found.includes(`wild-${stage}`);
      const values = { n: n + 1, name: this.photoName(stage) };
      return {
        stage,
        position: n + 1,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });
  /** The photo that is telling something. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  protected tellCard(stage: number) {
    this.sounds.play('hello', stage);
    this.openCard.update((open) => (open === stage ? null : stage));
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  /** The child is next: the clock runs from now on. */
  private search() {
    this.clock.start(this.timed() ? taskSeconds(this.pace(), this.task()) : 0);
    this.armIdle();
    // The button that was tapped last has gone with its place.
    requestAnimationFrame(() => {
      const { activeElement, body } = this.host.nativeElement.ownerDocument;
      if (this.started() && (!activeElement || activeElement === body)) this.focus('.cards');
    });
  }
  private rest() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }

  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(() => {
      if (this.coachOpen()) this.afterCoach = then;
      else then();
    }, seconds * 1000);
  }

  /** After a quiet spell without a move, the help button hops. */
  private armIdle() {
    this.rest();
    if (this.started()) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  /** Opens "how to play". The cloud waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    this.rest();
    this.clock.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.clock.release('coach');
    if (!this.locked()) this.armIdle();
    this.focus('.help');
    const then = this.afterCoach;
    this.afterCoach = null;
    then?.();
  }

  private showBanner(key: WildMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(null);
    this.bannerTimer = setTimeout(() => {
      this.banner.set(key);
      this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
    });
  }

  private stopTimers() {
    clearTimeout(this.stepTimer);
    clearTimeout(this.sayTimer);
    clearTimeout(this.bannerTimer);
    clearTimeout(this.idleTimer);
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  private opened(task: WildTask) {
    return {
      number: ++numbers,
      play: startPlay(task),
      phase: task.kind === 'gone' || (task.kind === 'settle' && task.was) ? 'opens' : 'play',
      day: null,
      meal: -1,
      step: 0,
      said: null,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openRound(this.stage(), Math.random);
    return {
      ...this.opened(tasks[0]!),
      tasks,
      at: 0,
      clean: [],
      dry: 0,
      score: 0,
      complete: false,
    };
  }
}
