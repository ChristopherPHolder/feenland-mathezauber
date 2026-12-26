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
import { earlyWorld } from '../../shared/three/three-stage';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { Sequence } from '../../shared/sequence';
import { TimeChain } from '../../shared/time-chain';
import { CALENDAR_MUSIC } from './calendar-music';
import { GAGS } from './calendar-art';
import { CalendarBoard, loadCalendarWorld } from './calendar-board';
import { exists, type Month } from './calendar-dates';
import { CalendarDaysStore, nextOf, todayOf } from './calendar-days-store';
import { CalendarDemo } from './calendar-demo';
import { CalendarFists } from './calendar-fists';
import type { CalendarFrame, Slip } from './calendar-frame';
import { GUIDE_KEY, GUIDED_DOORS, IDLE_GUIDE } from './calendar-guide';
import { hintFor, lookAt } from './calendar-hints';
import { demoOf, TOTAL_STAGES } from './calendar-levels';
import { SEASON_THINGS } from './calendar-look';
import { layoutFor, middle } from './calendar-layout';
import { type CalendarMessageKey, calendarText } from './calendar-messages';
import { dateName, monthName, whole } from './calendar-names';
import { CalendarOwnDays } from './calendar-own-days';
import { CalendarPicture, type Picture } from './calendar-picture';
import { cardText, placeName, question } from './calendar-question';
import {
  CALENDAR_PACES,
  type CalendarPace,
  doorPoints,
  GOLDEN_STREAK,
  isMastered,
  parseCalendarPace,
  roundStars,
  sleepySeconds,
} from './calendar-rounds';
import { ALL_THINGS, CalendarScores, PER_MONTH, type Thing } from './calendar-scores';
import { CalendarSounds } from './calendar-sounds';
import {
  type Answer,
  calendarPosition,
  calendarStage,
  calendarStages,
  createGuests,
  type Guests,
  meaningOf,
  type Tap,
  type Task,
  VISITORS,
  withComeback,
} from './calendar-tasks';
import { viewOf } from './calendar-view';

type RewardKind = 'fit' | 'first' | 'golden' | 'feast';

interface Round extends Guests {
  /** Counts the rounds, so the board never takes a new question for the old one. */
  readonly nr: number;
  readonly index: number;
  /** The door is found, and the visitor is happy. */
  readonly found: boolean;
  /** Everything right that has been tapped: one door, or window by window of three. */
  readonly picked: readonly Answer[];
  readonly tried: readonly Answer[];
  readonly slip: Slip | null;
  readonly slips: number;
  readonly slipCount: number;
  readonly hint: readonly string[];
  readonly asleep: boolean;
  readonly score: number;
  readonly gain: number;
  readonly tags: readonly CalendarMessageKey[];
  readonly reward: RewardKind | null;
  readonly streak: number;
  readonly bestStreak: number;
  /** Whether each visitor's door was found first try. */
  readonly results: readonly boolean[];
  readonly things: readonly Thing[];
  /** What came out of this door; null for a present, once the whole house is full. */
  readonly thing: Thing | null | undefined;
  readonly complete: boolean;
  readonly cheers: number;
}

const PACE_KEY = 'feenland.calendar-pace.v1';
const BANNER_TIME = 2600;
/** How long the open door stays before the next visitor rings, once the way is counted out. */
const FOUND_TIME = 4800;
/** How long whatever jumped out of a wrong door stays. */
const SLIP_TIME = 1900;
const HURRY_SECONDS = 6;
/** The way to the answer is counted out on the doors: when it starts, and each step. */
const HOP_TIME = { first: 0.35, each: 0.26 };

/** What there is to tap, said until the first doors are open. */
const TAP_WORDS: Readonly<Record<Tap, CalendarMessageKey>> = {
  wheel: 'tapDoor',
  doors: 'tapDoor',
  windows: 'tapWindow',
  heads: 'tapHead',
  cards: 'tapCard',
};

@Component({
  selector: 'app-calendar',
  imports: [
    CalendarBoard,
    CalendarDemo,
    CalendarFists,
    CalendarOwnDays,
    CalendarPicture,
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
    TimeTrack,
  ],
  providers: [GameMusic, CalendarSounds],
  templateUrl: './calendar.html',
  styleUrls: [
    './calendar.css',
    './calendar-play.css',
    './calendar-short.css',
    './calendar-motion.css',
  ],
})
export class Calendar {
  /** Answers in time in a row make the time bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(CalendarSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(CalendarScores);
  private readonly ownDays = inject(CalendarDaysStore);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly allThings = ALL_THINGS;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => calendarStage(this.params()?.get('id')) ?? calendarStage('calendar-1')!,
  );
  protected readonly levelId = computed(() => `calendar-${this.stage().stage}`);
  protected readonly position = computed(() => calendarPosition(this.stage()));
  protected readonly demo = computed(() => demoOf(this.stage().stage));
  protected readonly levelLinks = calendarStages.map(({ stage }, index) => ({
    stage,
    position: index + 1,
    route: ['/adventure', `calendar-${stage}`],
  }));
  protected readonly nextLink = computed(() => {
    const next = calendarStages[this.position()];
    return next ? ['/adventure', `calendar-${next.stage}`] : null;
  });
  /** The knuckles help where the length of a month is asked for. */
  protected readonly fistsInTip = computed(() => ['long', 'fake', 'lost'].includes(this.demo()));

  private rounds = 0;
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly paces = CALENDAR_PACES;
  protected readonly pace = saved(PACE_KEY, parseCalendarPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  /** Tilo's eyes close while the child thinks. */
  private readonly sleepy = countdown(() => {
    this.patch({ asleep: true });
    this.sounds.play('snore');
  });
  protected readonly secondsLeft = this.sleepy.secondsLeft;
  protected readonly sleepyTotal = this.sleepy.total;
  protected readonly sleepyShare = this.sleepy.share;
  protected readonly banner = signal<CalendarMessageKey | null>(null);
  protected readonly newBest = signal(false);

  protected readonly coachOpen = signal(false);
  protected readonly ownOpen = signal(false);
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_DOORS);
  private readonly idle = signal(false);
  private readonly sequence = new Sequence();

  // ---- The question ------------------------------------------------------------------------------

  protected readonly task = computed<Task>(() => this.round().tasks[this.round().index]!);
  protected readonly found = computed(() => this.round().found);
  protected readonly feast = computed(() => this.round().index === this.round().tasks.length - 1);
  protected readonly golden = computed(() => this.round().streak >= GOLDEN_STREAK);
  protected readonly comeback = computed(
    () => this.round().comebackOf[this.round().index] !== null,
  );
  protected readonly question = computed(() => whole(question(this.i.locale(), this.task())));
  protected readonly visitorName = computed(() => this.t(this.task().visitor));

  protected readonly cards = computed(() => {
    const { cards, right, kind, who } = this.task();
    const { tried, picked } = this.round();
    return cards.map((answer, index) => {
      const meaning = meaningOf(answer);
      const text = cardText(this.i.locale(), kind, answer);
      const nr = this.task().inRow ? picked.indexOf(answer) + 1 : 0;
      const whose = who[index];
      const picture: Picture | null = whose
        ? { is: 'visitor', who: whose }
        : meaning.is === 'season'
          ? { is: 'thing', thing: SEASON_THINGS[meaning.season] }
          : null;
      const state = nr ? `${nr}` : tried.includes(answer) ? this.t('tried') : '';
      const name = whose ? `${this.t(whose)}, ${text}` : text;
      return {
        answer,
        text,
        label: state ? `${name} (${state})` : name,
        picture,
        /** Its place in the row, once it has one. */
        nr,
        tried: tried.includes(answer),
        found: this.found() && right.includes(answer),
      };
    });
  });

  protected readonly frame = computed<CalendarFrame>(() => {
    const round = this.round();
    const task = this.task();
    const { found } = round;
    return {
      ...viewOf(this.i.locale(), task, round),
      task: round.nr * 100 + round.index,
      tried: task.tap === 'cards' ? [] : round.tried,
      slip: round.slip,
      thing: found ? round.thing : undefined,
      doze: found ? 0 : round.asleep ? 1 : this.sleepyTotal() ? 1 - this.sleepyShare() : 0,
      golden: this.golden(),
      feast: this.feast(),
      cheers: round.cheers,
      timed: this.timed(),
    };
  });
  private readonly board = viewChild(CalendarBoard);
  /** Is the door that has been opened in the upper half? Then the card with the cheer goes low. */
  protected readonly low = computed(() => {
    const { board, page, open } = this.frame();
    if (board === 'wheel') return true;
    const { cells, height } = layoutFor(board, page, 0, 0);
    const box = cells.get(open.at(-1)!);
    return !!box && middle(box).y < height * (board === 'page' ? 0.66 : 0.55);
  });
  /** How long the way to the answer takes to count. */
  private readonly counting = computed(() => {
    const { hops } = this.task();
    return hops.length ? HOP_TIME.first + hops.length * HOP_TIME.each : 0;
  });

  protected readonly hintText = computed(() => whole(this.round().hint.join(' ')));
  protected readonly fistsInHint = computed(
    () =>
      this.round().hint.length > 0 &&
      ['lookKnuckles', 'lookShortest'].includes(lookAt(this.task(), this.round().slips)),
  );

  /**
   * What wears the ring that says "here": the whole board or all the cards. It never narrows
   * down to one door, and never comes back once one was tried.
   */
  protected readonly nextTap = computed(() => {
    const round = this.round();
    if (!this.started() || round.complete || this.coachOpen()) return null;
    if (!this.learning() && !this.idle()) return null;
    if (round.found) return 'next';
    if (round.tried.length) return null;
    return this.task().tap === 'cards' ? 'cards' : 'board';
  });

  // ---- Results -------------------------------------------------------------------------------------

  protected readonly firstTries = computed(
    () => this.round().results.filter((first) => first).length,
  );
  private readonly ownVisitors = computed(
    () => this.round().comebackOf.filter((of) => of === null).length,
  );
  protected readonly stars = computed(() => roundStars(this.firstTries(), this.ownVisitors()));
  /** For the play history: the round's own visitors; one that came back does not count again. */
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
  /** The house of the start screen: a window per month with the last thing that went in. */
  protected readonly house = computed(() =>
    this.scores.house().map(({ month, count }) => ({
      month,
      count,
      dots: Array.from({ length: PER_MONTH }, (_, nr) => nr < count),
      thing: count ? { month, nr: count - 1 } : null,
      label: this.t('monthShelf', {
        month: monthName(this.i.locale(), month),
        n: count,
        total: PER_MONTH,
      }),
    })),
  );

  /** One door per visitor in the bar; second chances join before the feast. */
  protected readonly slots = computed(() => {
    const { tasks, comebackOf } = this.round();
    return tasks.map(({ visitor }, index) => {
      const of = comebackOf[index];
      const feast = index === tasks.length - 1;
      return {
        index,
        visitor,
        feast,
        comeback: of !== null,
        key: feast ? 'feast' : of !== null ? `back${of}` : `visitor${index}`,
      };
    });
  });

  protected readonly reward = computed(() => {
    const round = this.round();
    if (!round.found || !round.reward || round.complete) return null;
    const cheers: Record<RewardKind, CalendarMessageKey> = {
      fit: 'rewardFit',
      first: 'rewardFirst',
      golden: 'rewardGolden',
      feast: 'rewardFeast',
    };
    return {
      kind: round.reward,
      cheer: this.t(cheers[round.reward]),
      tags: round.tags.map((key) => this.t(key)),
      points: this.t('rewardPoints', { n: this.i.format(round.gain) }),
      wait: this.counting() + (this.board()?.in3d() ? 0.6 : 0.4),
    };
  });

  /** The round's own visitors on the finish card, starred for a first try. */
  protected readonly guests = computed(() => {
    const { tasks, comebackOf, results } = this.round();
    return tasks.flatMap(({ visitor }, index) => {
      if (comebackOf[index] !== null) return [];
      const back = comebackOf.indexOf(index);
      const won = back >= 0 && !!results[back];
      return [{ who: visitor, name: this.t(visitor), first: results[index] ?? false, back: won }];
    });
  });

  /** The next of the child's own days, for the start screen. */
  protected readonly nextOwn = computed(() => {
    const today = todayOf(new Date());
    const [first] = this.ownDays
      .days()
      .map((day) => ({ day, next: nextOf(day, today) }))
      .sort(
        (a, b) =>
          a.next.year - b.next.year || a.next.month - b.next.month || a.next.day - b.next.day,
      );
    return first
      ? `${this.t(first.day.kind === 'birthday' ? 'ownBirthday' : 'ownFamily')}: ${dateName(this.i.locale(), first.next)}`
      : null;
  });

  private readonly musicLevel = computed(() => {
    if (!this.started()) return 0;
    if (this.round().complete) return null;
    return this.golden() || this.feast() ? 2 : 1;
  });

  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    earlyWorld(loadCalendarWorld);
    this.music.follow(this.sleepy, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('tens');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(CALENDAR_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    inject(DestroyRef).onDestroy(() => this.stopTimers());
  }

  protected t(key: CalendarMessageKey, values: Record<string, string | number> = {}) {
    return calendarText(this.i.locale(), key, values);
  }
  protected monthOf(month: Month) {
    return monthName(this.i.locale(), month);
  }
  protected levelKey(stage: number) {
    return `calendar${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as CalendarMessageKey;
  }
  protected readonly paceOptions = computed(() =>
    this.paces.map((option) => ({
      id: option.id,
      title: this.t(option.label),
      detail:
        option.id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: sleepySeconds(option.id, this.round().tasks[0]!) }),
    })),
  );
  /** How far Tilo's eyes are shut on the picture of a pace. */
  protected dozeOf(pace: string) {
    return { off: 0, relaxed: 0.35, normal: 0.65, fast: 1 }[pace] ?? 0;
  }
  protected selectPace(pace: CalendarPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.sleepy.clear();
      this.patch({ asleep: false });
    }
  }

  // ---- The round ------------------------------------------------------------------------------------

  protected play() {
    this.chain.reset();
    this.stopTimers();
    this.sleepy.clear();
    this.round.set(this.fresh());
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.started.set(true);
    this.music.play(CALENDAR_MUSIC, 1);
    this.sounds.play('start');
    this.ring(1.1);
  }

  /** A visitor rings: Tilo begins to get sleepy, once per visitor. */
  private ring(delay = 0) {
    this.sounds.play('bell', VISITORS.indexOf(this.task().visitor), delay);
    this.sleepy.clear();
    this.sleepy.start(sleepySeconds(this.pace(), this.task()));
    this.armIdle();
    this.focus('.place[tabindex="0"], .cards button');
  }

  /** A door, a window, a field of the wheel or a card was tapped. */
  protected choose(answer: Answer) {
    const round = this.round();
    const task = this.task();
    if (!this.started() || round.complete || round.found) return;
    if (round.tried.includes(answer) || round.picked.includes(answer)) return;
    const fits = task.inRow
      ? task.right[round.picked.length] === answer
      : task.right.includes(answer);
    if (!fits) {
      this.missed(answer);
      return;
    }
    const picked = [...round.picked, answer];
    if (task.all && picked.length < task.right.length) {
      // In a row, what came too early may be the next one.
      this.patch({ picked, slip: null, hint: [], ...(task.inRow && { tried: [] }) });
      this.sounds.play('some', picked.length);
      return;
    }
    this.solved(picked);
  }

  /** The wrong door opens too, and something funny is in there. */
  private missed(answer: Answer) {
    const round = this.round();
    const task = this.task();
    const slips = round.slips + 1;
    const slipCount = round.slipCount + 1;
    const cards = task.tap === 'cards';
    this.patch({
      tried: [...round.tried, answer],
      slip: cards ? null : { at: answer, gag: slipCount % GAGS.length, nr: slipCount },
      slips,
      slipCount,
      streak: 0,
      hint: hintFor(this.i.locale(), task, answer, slips),
    });
    this.sounds.play(cards ? 'no' : 'gag', slipCount);
    if (!cards) this.sequence.after(SLIP_TIME, () => this.patch({ slip: null }));
  }

  private solved(picked: readonly Answer[]) {
    const round = this.round();
    const task = this.task();
    const firstTry = round.slips === 0;
    const inTime = this.timed() && this.sleepyTotal() > 0 && !round.asleep;
    this.sleepy.stop();
    const golden = this.golden() && firstTry;
    const feast = this.feast();
    const gain = doorPoints({ firstTry, inTime, golden, feast }) + this.chain.add(inTime);
    const streak = firstTry ? round.streak + 1 : 0;
    const tags: CalendarMessageKey[] = [];
    if (firstTry && this.comeback()) tags.push('comebackTag');
    else if (firstTry && (golden || feast)) tags.push('firstTryTag');
    if (inTime) tags.push('inTimeTag');
    const guests = firstTry ? round : withComeback(this.stage(), round, round.index);
    const thing = this.scores.collect(task.month);
    this.patch({
      tasks: guests.tasks,
      comebackOf: guests.comebackOf,
      found: true,
      picked,
      slip: null,
      hint: [],
      score: round.score + gain,
      gain,
      tags,
      reward: feast ? 'feast' : golden ? 'golden' : firstTry ? 'first' : 'fit',
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      results: [...round.results, firstTry],
      thing,
      things: thing ? [...round.things, thing] : round.things,
      cheers: round.cheers + 1,
    });
    if (this.guide.add() >= GUIDED_DOORS) this.learning.set(false);
    this.sounds.play('open', streak);
    const counting = this.counting();
    task.hops.forEach(({ n }, step) => {
      if (n !== null) this.sounds.play('hop', step, HOP_TIME.first + step * HOP_TIME.each);
    });
    if (thing) this.sounds.play('thing', 0, counting + 0.7);
    if (streak === GOLDEN_STREAK) this.sounds.play('golden', 0, counting + 1);
    this.sequence.after(FOUND_TIME + counting * 1000, () => this.next());
    this.focus('button.next');
  }

  protected next() {
    const round = this.round();
    if (!round.found || round.complete) return;
    this.sequence.stop();
    if (round.index + 1 < round.tasks.length) {
      const index = round.index + 1;
      this.patch(this.asking(index));
      if (index === round.tasks.length - 1) {
        this.showBanner('feastBanner');
        this.sounds.play('feast');
      } else if (round.comebackOf[index] !== null) this.showBanner('comebackBanner');
      else if (round.streak === GOLDEN_STREAK) this.showBanner('goldenBanner');
      this.ring(index === round.tasks.length - 1 ? 0.9 : 0.1);
      return;
    }
    this.patch({ complete: true, reward: null });
    this.levelCompletion.record();
    const best = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(best);
    const after = this.music.win(this.stars()) / 1000;
    if (best) this.sounds.play('best', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Status ------------------------------------------------------------------------------------------------

  /** What was right, in words: the date with its weekday, "5 sleeps", "May". */
  private readonly answerText = computed(() => {
    const { kind, tap, right } = this.task();
    const { picked } = this.round();
    const locale = this.i.locale();
    const answer = picked.at(-1);
    if (!answer) return '';
    const meaning = meaningOf(answer);
    if (meaning.is === 'date' && !exists(meaning.date))
      return this.t('sawNoDay', { what: dateName(locale, meaning.date) });
    if (this.task().all)
      return this.t('statusYes', {
        what: right.map((one) => cardText(locale, kind, one)).join(', '),
      });
    return this.t('statusYes', {
      what: tap === 'cards' ? cardText(locale, kind, answer) : placeName(locale, answer),
    });
  });
  protected readonly statusText = computed(() => {
    const { found, picked, slips, comebackOf, index, asleep, hint } = this.round();
    const { right } = this.task();
    if (found) {
      const more =
        slips === 0
          ? this.comeback()
            ? this.t('statusBackWon')
            : ''
          : comebackOf.includes(index)
            ? this.t('statusBack', { name: this.visitorName() })
            : '';
      return whole(`${this.answerText()} ${more}`.trim());
    }
    if (hint.length) return '';
    if (picked.length) return this.t('statusMore', { n: right.length - picked.length });
    if (asleep) return this.t('statusAsleep');
    // Until the first doors are open, and for a child who waits: what to do, in so many words.
    const next = this.nextTap();
    return next === 'board' || next === 'cards' ? this.t(TAP_WORDS[this.task().tap]) : '';
  });
  /** For whoever does not see the door: what came out of it. */
  protected readonly thingText = computed(() => {
    const { found, thing } = this.round();
    return found && thing
      ? this.t('thingNew', { month: monthName(this.i.locale(), thing.month) })
      : '';
  });

  // ---- Helpers -------------------------------------------------------------------------------------------------

  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
    this.armIdle();
  }

  private armIdle() {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (this.started() && !this.round().complete)
      this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_GUIDE);
  }

  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.sequence.hold();
    this.sleepy.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }

  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.sleepy.release('coach');
    this.sequence.release();
    this.armIdle();
    this.focus('.help');
  }

  protected closeOwn() {
    this.ownOpen.set(false);
    // The round that waits behind the start button may now ask about them.
    if (!this.started()) this.round.set(this.fresh());
    this.focus('.own-open');
  }

  private showBanner(key: CalendarMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }

  private stopTimers() {
    this.sequence.stop();
    clearTimeout(this.idleTimer);
    clearTimeout(this.bannerTimer);
  }

  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }),
    );
  }

  /** Visitor `index` as they stand at the door, before anything has been tapped. */
  private asking(index: number) {
    return {
      index,
      found: false,
      picked: [],
      tried: [],
      slip: null,
      slips: 0,
      hint: [],
      asleep: false,
      gain: 0,
      tags: [],
      reward: null,
      thing: undefined,
    } satisfies Partial<Round>;
  }

  private fresh(): Round {
    const guests = createGuests(
      this.stage(),
      Math.random,
      untracked(() => this.ownDays.days()),
    );
    return {
      ...guests,
      ...this.asking(0),
      nr: ++this.rounds,
      slipCount: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      results: [],
      things: [],
      complete: false,
      cheers: 0,
    };
  }
}
