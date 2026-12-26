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
import { TOY_NAMES } from '../../shared/toys/toy-names';
import { ToyPicture } from '../../shared/toys/toy-picture';
import { type Cell, cellsOf } from './popup-cross';
import { PopupDemo } from './popup-demo';
import { FLIPS, frameOf, LOOKS_AT, needsOf, PARTY, STANDS } from './popup-frame';
import {
  BOOKMARK_POINTS,
  CLEAN_POINTS,
  cleanWords,
  erase,
  goTo,
  type Help,
  helpFor,
  isDone,
  left,
  type Outcome,
  pageSeconds,
  parsePopupPace,
  pickStrip,
  place,
  placeAt,
  POPUP_PACES,
  type PopupPace,
  type PopupPlay,
  put,
  starsFor,
  startPlay,
  step,
  tapCell,
  touch,
  WORD_POINTS,
} from './popup-game';
import { GUIDE_KEY, GUIDED_WORDS, IDLE_GUIDE } from './popup-guide';
import { PopupLand } from './popup-land';
import { cellButton, pictureButton, popupLayout } from './popup-layout';
import { TOTAL_STAGES } from './popup-levels';
import { popupText, type PopupMessageKey } from './popup-messages';
import { POPUP_MUSIC } from './popup-music';
import { hasRiddle, RIDDLES } from './popup-riddles';
import { PopupScene } from './popup-scene';
import { PopupScores } from './popup-scores';
import { PopupSounds } from './popup-sounds';
import { VERSES } from './popup-verses';
import { openBook, type PopupPage, popupStage, popupStages } from './popup-stages';
import { spell } from '../../shared/toys/toy-words';
import type { PopupState } from './popup-world';

interface Said {
  readonly key: PopupMessageKey;
  readonly values?: Readonly<Record<string, string | number>>;
}
interface Round {
  /** A number of its own for every fresh page. */
  readonly number: number;
  readonly pages: readonly PopupPage[];
  readonly at: number;
  readonly play: PopupPlay;
  /** The child writes; a page is full and is looked at; the next one comes over; the book is done. */
  readonly phase: 'play' | 'done' | 'turn' | 'party';
  /** What was said last, until the next move. */
  readonly said: Said | null;
  readonly help: Help | null;
  readonly shakes: number;
  /** The worm was faster: the bookmark of this page is gone. */
  readonly late: boolean;
  /** For every word so far: right at the first go, and without help? */
  readonly clean: readonly boolean[];
  /** Bookmarks. */
  readonly saved: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.popup-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the bookmark is eaten (at most the last third). */
const HURRY_SECONDS = 8;
/** How long something is said over a sentence that has to be read again. */
const SAYS = 3500;
const SAYS_RIGHT = 1900;
/** So many letters there is room for, side by side: in the upright desk and in the one beside the book. */
const KEYS_ACROSS = 8;
const KEYS_BESIDE = 5;
/** Parts of words are broader. */
const PARTS_ACROSS = { upright: 5, beside: 3 } as const;

let sheets = 0;

/** What belongs to one page, and starts fresh with the next. */
const PAGE = { said: null, help: null, late: false } as const satisfies Partial<Round>;

@Component({
  selector: 'app-popup',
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
    PopupDemo,
    PopupLand,
    PopupScene,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
    ToyPicture,
  ],
  providers: [PopupSounds, GameMusic],
  templateUrl: './popup.html',
  styleUrls: ['./popup.css', './popup-play.css', './popup-desk.css', './popup-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class PopupBook {
  /** Bookmarks saved one after the other make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = BOOKMARK_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(PopupSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(PopupScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => popupStage(this.params()?.get('id')) ?? popupStages[0]!,
  );
  /** The number in the level's id. Its words and its landscape go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where it stands in the row of levels. */
  protected readonly position = computed(() => popupStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `popup-${this.number()}`);
  protected readonly levelLinks = popupStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `popup-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  /** Its words are those of the language it was opened in: another language is another book. */
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    this.i.locale();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parsePopupPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.munch());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<PopupMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first words on a device the letters hop: these can be tapped. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_WORDS);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly page = computed(() => this.play().page);
  private readonly names = computed(() => TOY_NAMES[this.i.locale()]);
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly stars = computed((): 1 | 2 | 3 =>
    this.round().clean.length ? starsFor(this.round().clean) : 1,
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

  /** The pages of the round. */
  protected readonly beads = computed(() => {
    const { pages, at, phase } = this.round();
    const done = phase === 'done' || phase === 'party' ? at + 1 : at;
    return pages.map((_, n) => ({ done: n < done, now: n === done }));
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the book gets its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  protected readonly frame = computed(() => {
    const { number, play, phase, help, shakes, late, at, pages } = this.round();
    return frameOf(play, {
      page: number,
      land: this.number(),
      lit: help?.cells,
      worm: this.timed(),
      shakes,
      near:
        this.timed() && !late && phase === 'play' && this.clock.total() > 0
          ? 1 - this.timeShare()
          : null,
      late: late && this.timed() && phase !== 'party',
      mood:
        phase === 'party' || (phase === 'done' && at === pages.length - 1)
          ? 'party'
          : phase === 'done'
            ? 'glad'
            : 'play',
    });
  });
  protected readonly layout = computed(() =>
    popupLayout(this.size().width, this.size().height, needsOf(this.frame(), this.tracked())),
  );
  protected readonly view = computed<PopupState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
  }));
  protected readonly loadWorld = earlyWorld<PopupState>(() =>
    import('./popup-world').then((m) => m.PopupWorld),
  );

  /** A button on every square where something can be done. */
  protected readonly cells = computed(() => {
    const at = this.layout();
    const { slots, kind } = this.page();
    return this.frame().cells.flatMap(({ cell, x, y, letter, cursor, state }) => {
      const play = this.play();
      if (kind === 'find') {
        if (state === 'solved') return [];
        const label = this.t('cellGrid', { w: y + 1, n: x + 1, l: letter });
        return [{ cell, cursor, label, ...cellButton(at, x, y) }];
      }
      const word = slots.findIndex((slot, n) => !play.solved[n] && cellsOf(slot).includes(cell));
      if (word < 0) return [];
      const n = cellsOf(slots[word]!).indexOf(cell) + 1;
      const label = this.t(letter ? 'cellHas' : 'cellEmpty', { w: word + 1, n, l: letter });
      return [{ cell, cursor, label, ...cellButton(at, x, y) }];
    });
  });
  /** And on every picture whose word is missing. */
  protected readonly pictures = computed(() => {
    const at = this.layout();
    const { slots, clues, kind } = this.page();
    if ((kind === 'place' && !this.labels()) || slots.length < 2) return [];
    return slots.flatMap(({ toy }, n) => {
      if (this.play().solved[n]) return [];
      const label = this.t(clues[n] === 'picture' ? 'picture' : 'blot', {
        n: n + 1,
        name: this.names()[toy],
      });
      return [{ n, label, chosen: this.play().active === n, ...pictureButton(at, n) }];
    });
  });

  /** The letters in the desk. */
  protected readonly keys = computed(() => {
    const play = this.play();
    const { help } = this.round();
    return play.page.piles.map(({ letter }) => {
      const count = left(play, letter);
      return {
        letter,
        count,
        lit: !!help?.letters.has(letter) && count > 0,
        label: this.t(count ? 'letterLeft' : 'letterGone', { l: letter, n: count }),
      };
    });
  });
  protected readonly erases = computed(() => this.page().kind === 'write');
  /** place: with their pictures, so the words have to be read. */
  private readonly labels = computed(() => {
    const { kind, clues } = this.page();
    return kind === 'place' && clues.includes('picture');
  });
  /** Parts of words in the desk, instead of letters. */
  protected readonly parts = computed(() => this.page().slots.some(({ units }) => !!units));
  /** Everything happens in the book: the desk has nothing in it. */
  protected readonly bare = computed(() => {
    const { kind } = this.page();
    return (kind === 'swap' || kind === 'find') && this.round().phase !== 'party';
  });
  protected readonly across = computed(() => {
    const many = this.keys().length + (this.erases() ? 1 : 0);
    const columns = (most: number) => Math.ceil(many / Math.ceil(many / most));
    if (this.parts())
      return { upright: Math.min(PARTS_ACROSS.upright, columns(PARTS_ACROSS.upright)), beside: PARTS_ACROSS.beside }; // prettier-ignore
    return {
      upright: Math.max(4, columns(KEYS_ACROSS)),
      beside: Math.max(3, columns(KEYS_BESIDE)),
    };
  });
  /** place: the words in the desk, letter for letter. */
  protected readonly strips = computed(() => {
    const { page, solved, picked } = this.play();
    return page.strips.map((n) => {
      const { toy, text } = page.slots[n]!;
      const values = { word: this.names()[toy], n: text.length };
      return {
        n,
        letters: [...text],
        done: solved[n]!,
        picked: picked === n,
        label: this.t(solved[n] ? 'stripDone' : 'strip', values),
      };
    });
  });

  protected readonly opens = computed(() => {
    const { at, phase, play } = this.round();
    return at === 0 && this.learning() && phase === 'play' && !play.solved.some(Boolean);
  });

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as PopupMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardWords', { n: clean.length }) };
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
        if (level === 0) this.music.play(POPUP_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the worm waits while a page is turned.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('page') : this.clock.release('page')));
    });
    // The buttons over the book follow the scene's size, like the camera does.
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

  protected t(key: PopupMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return popupText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `popup${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as PopupMessageKey;
  }
  protected landName(stage: number) {
    return this.t(`land${stage}` as PopupMessageKey);
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as PopupMessageKey);
  }
  protected readonly paceOptions = computed(() =>
    POPUP_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: this.secondsFor(id, this.stage().pages[0]!.words) }),
    })),
  );
  private secondsFor(pace: PopupPace, words: number) {
    return pageSeconds(pace, this.stage().seconds, words);
  }

  protected selectPace(pace: PopupPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.clock.clear();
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
    this.music.play(POPUP_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focusPage();
  }

  // ---- On the page -------------------------------------------------------------------------------------

  /** A square: go there, take its letter out, or put the chosen word here. */
  protected tap(cell: Cell) {
    const { phase, play } = this.round();
    if (phase !== 'play') return;
    this.armIdle();
    const { kind } = play.page;
    if (kind === 'place') return this.lay(placeAt(play, cell));
    if (kind === 'swap' || kind === 'find') return this.touched(touch(play, cell));
    const next = tapCell(play, cell);
    if (next === play) return;
    this.sounds.play(next.letters.size < play.letters.size ? 'erase' : 'go');
    this.patch({ play: next, said: null, help: next.active === play.active ? this.help() : null });
  }
  private readonly help = computed(() => this.round().help);
  /** swap, find: a square was tapped, and perhaps that was the second one. */
  private touched(out: Outcome) {
    const { play } = this.round();
    if (out.play === play) return;
    const moved = out.play.letters !== play.letters;
    if (!out.right.length && out.missed === null)
      this.sounds.play(moved ? 'letter' : 'go', moved ? 3 : 0);
    // The help stays until something has changed.
    if (moved || out.missed !== null) this.patch({ help: null });
    this.took(out);
  }
  /** A picture: write its word. */
  protected choose(word: number) {
    const { phase, play } = this.round();
    if (phase !== 'play') return;
    this.armIdle();
    if (play.page.kind === 'place') return this.lay(word);
    this.sounds.play('go');
    this.patch({ play: goTo(play, word), said: null, help: null });
  }
  protected type(letter: string) {
    const { phase, play } = this.round();
    if (phase !== 'play') return;
    this.armIdle();
    const out = put(play, letter);
    if (!out) {
      this.sounds.play('no');
      // A full word that is not right: first something has to come out. Mending: first a tap.
      if (play.cursor === null)
        this.say(play.page.kind === 'mend' ? 'askMend' : play.active === null ? 'askWrite' : this.parts() ? 'missedPart' : 'missed'); // prettier-ignore
      return;
    }
    this.sounds.play('letter', play.letters.size);
    this.took(out);
  }
  protected erase() {
    const { phase, play } = this.round();
    if (phase !== 'play') return;
    this.armIdle();
    const next = erase(play);
    if (next === play) return this.sounds.play('no');
    this.sounds.play('erase');
    this.patch({ play: next, said: null });
  }
  /** place: a word from the desk. */
  protected pick(strip: number) {
    const { phase, play } = this.round();
    if (phase !== 'play' || play.solved[strip]) return;
    this.armIdle();
    this.sounds.play('take');
    this.patch({ play: pickStrip({ ...play, wrong: new Set() }, strip), said: null, help: null });
  }
  /** place: the chosen word comes here. */
  private lay(to: number | null) {
    const { play } = this.round();
    if (to === null) return;
    if (play.picked === null) {
      this.sounds.play('no');
      return this.say(this.labels() ? 'askLabel' : 'askPlace');
    }
    const out = place(play, play.picked, to);
    if (!out.misfit) return this.took(out);
    const key = ({ long: 'fitLong', short: 'fitShort', clash: 'fitClash', other: 'fitOther', picture: 'fitPicture' } as const)[out.misfit]; // prettier-ignore
    this.missed(out, key);
  }

  /** What came of it: the next square, a word that is right, or one that is not. */
  private took(out: Outcome) {
    const { play, right, missed, near } = out;
    if (right.length) return this.solved(play, right);
    if (missed === null) return this.patch({ play, said: null });
    const { kind } = play.page;
    if (kind === 'swap') return this.missed(out, 'missedSwap');
    if (kind === 'find') return this.missed(out, 'missedFind');
    if (kind === 'mend') return this.missed(out, near ? 'near' : 'notHere');
    if (play.cursor) return this.missed(out, 'missedAgain');
    this.missed(out, this.parts() ? 'missedPart' : 'missed');
  }
  private missed({ play }: Outcome, key: PopupMessageKey) {
    this.sounds.play('miss');
    this.patch({ play, help: null, shakes: this.round().shakes + 1 });
    this.say(key);
  }
  private solved(play: PopupPlay, right: readonly number[]) {
    const { clean, score } = this.round();
    const all = cleanWords(play);
    const fresh = right.map((n) => all[n]!);
    this.sounds.play('right', clean.length);
    if (this.guide.add() >= GUIDED_WORDS) this.learning.set(false);
    this.patch({
      play,
      help: null,
      clean: [...clean, ...fresh],
      score: score + fresh.reduce((sum, one) => sum + WORD_POINTS + (one ? CLEAN_POINTS : 0), 0),
    });
    const word = right.map((n) => this.names()[play.page.slots[n]!.toy]).join(', ');
    this.say('right', { word }, SAYS_RIGHT);
    if (isDone(play)) this.pageDone();
  }
  /** The page is full of life: the bookmark, a moment to look at it, and then the next one. */
  private pageDone() {
    const { late, score, saved: marks } = this.round();
    const inTime = this.timed() && this.clock.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    this.rest();
    this.patch({
      phase: 'done',
      saved: marks + (inTime ? 1 : 0),
      score: score + (inTime ? BOOKMARK_POINTS : 0) + extra,
    });
    this.showBanner(inTime ? 'goodBanner' : 'doneBanner');
    if (inTime) this.sounds.play('saved', 0, 0.7);
    this.later(STANDS + LOOKS_AT, () => this.nextPage());
  }
  private nextPage() {
    const { at, pages } = this.round();
    const next = pages[at + 1];
    if (!next) return this.party();
    this.sounds.play('turn');
    clearTimeout(this.sayTimer);
    this.patch({ at: at + 1, phase: 'turn', ...this.opened(next) });
    this.later(FLIPS, () => {
      this.patch({ phase: 'play' });
      this.search();
      this.focusPage();
    });
  }

  // ---- Help and the worm -------------------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    this.sounds.play('help');
    this.armIdle();
    const { play, help } = helpFor(this.play());
    this.patch({ play, help });
    const { kind, slots } = play.page;
    if (kind === 'write') return this.say(this.parts() ? 'helpParts' : 'helpLetters');
    if (kind !== 'place') return this.say(({ mend: 'helpMend', swap: 'helpSwap', find: 'helpFind' } as const)[kind]); // prettier-ignore
    if (this.labels()) return this.say(help.cells.size ? 'helpLabel' : 'askLabelWhere');
    return this.say('helpPlace', { n: slots[help.strip ?? 0]!.text.length });
  }
  /** The time is up: the worm eats the bookmark. */
  private munch() {
    this.chain.add(false);
    this.sounds.play('munch');
    this.showBanner('wormBanner');
    this.patch({ late: true });
    this.say('late', {}, SAYS);
  }

  /** The end: everything in the book is alive; then the finish card comes. */
  private party() {
    clearTimeout(this.sayTimer);
    this.patch({ phase: 'party', said: null, help: null });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.after .primary');
    this.later(PARTY * 0.8, () => this.finish());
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
    // The winner's fanfare by stars, then the new best and the new page.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** Keys: the letters write, backspace erases, and the arrows go to another word. */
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
    const { phase, play } = this.round();
    if (key === 'Enter' && phase === 'party' && !target?.closest('button, a')) return this.finish();
    if (phase !== 'play' || play.page.kind === 'place') return;
    if (key === 'Backspace') {
      event.preventDefault();
      return this.erase();
    }
    const by = /^Arrow(Right|Down)$/.test(key) ? 1 : /^Arrow(Left|Up)$/.test(key) ? -1 : 0;
    if (by) {
      event.preventDefault();
      this.armIdle();
      return this.patch({ play: step(play, by), said: null, help: null });
    }
    if (!/^\p{L}$/u.test(key)) return;
    const letter = spell(key, this.i.locale());
    // A part of a word goes by its first letter.
    const pile = play.page.piles.find(
      (one) => one.letter.startsWith(letter) && left(play, one.letter),
    );
    const same = play.page.piles.find((one) => one.letter === letter);
    if (same ?? pile) this.type((same ?? pile)!.letter);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  /** What the desk shows of the word that is being written: its picture, a blot, or nothing. */
  protected readonly clue = computed(() => {
    const { phase, play } = this.round();
    const { active, page } = play;
    if (phase === 'party' || active === null || page.kind === 'place') return null;
    const { toy } = page.slots[active]!;
    const kind = page.clues[active]!;
    return {
      kind,
      toy,
      number: page.slots.length > 1 ? active + 1 : 0,
      label: this.t(kind === 'picture' ? 'picture' : 'blot', {
        n: active + 1,
        name: this.names()[toy],
      }),
    };
  });
  protected readonly statusText = computed(() => {
    const { phase, play, said } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (said) return this.t(said.key, said.values);
    if (phase === 'done') return this.t('statusDone');
    const { page, active, cursor, picked } = play;
    if (page.kind === 'place' && this.labels())
      return this.t(picked === null ? 'askLabel' : 'askLabelWhere');
    if (page.kind === 'place') return this.t(picked === null ? 'askPlace' : 'askWhere');
    if (page.kind === 'swap') return this.t(cursor ? 'askSwapWith' : 'askSwap');
    if (page.kind === 'find') return this.t(cursor ? 'askFindEnd' : 'askFind');
    if (page.kind === 'mend') return this.t(cursor ? 'askLetter' : 'askMend');
    const clue = active === null ? null : page.clues[active];
    if (clue === 'blot') return this.t('askBlot');
    const toy = page.slots[active ?? 0]!.toy;
    const locale = this.i.locale();
    if (clue === 'riddle' && hasRiddle(toy)) return RIDDLES[locale][toy];
    if (clue === 'verse') return VERSES[locale][toy] ?? this.t('askWrite');
    if (this.parts()) return this.t('askParts');
    return this.t(page.printed.size ? 'askVowels' : 'askWrite');
  });
  protected readonly nextTap = computed(
    () =>
      this.started() && !this.coachOpen() && !this.locked() && this.idle() && !this.round().help,
  );
  /** Says something until the next move; a sentence that is a clue has to come back by itself. */
  private say(key: PopupMessageKey, values: Said['values'] = {}, ms?: number) {
    clearTimeout(this.sayTimer);
    this.patch({ said: { key, values } });
    const kind = this.clue()?.kind;
    const riddle = kind === 'riddle' || kind === 'verse';
    const until = ms ?? (riddle ? SAYS : null);
    if (until) this.sayTimer = setTimeout(() => this.patch({ said: null }), until);
  }

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean, pages } = this.round();
    const stars = this.stars();
    const title: PopupMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: PopupMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar';
    return {
      clean: `${clean.filter(Boolean).length}/${clean.length}`,
      title,
      help,
      toys: pages.at(-1)!.slots.map(({ toy }) => toy),
    };
  });
  /** The page of every level: in colour, or still waiting for its words. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return popupStages.map(({ stage }, n) => {
      const mine = found.includes(`popup-${stage}`);
      const values = { n: n + 1, name: this.landName(stage) };
      return {
        stage,
        position: n + 1,
        mine,
        label: this.t(mine ? 'albumMine' : 'albumFree', values),
      };
    });
  });
  /** The page of the album that is telling something. */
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
    const words = this.page().slots.length;
    this.clock.start(this.timed() ? this.secondsFor(this.pace(), words) : 0);
    this.armIdle();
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

  /** Opens "how to play". The worm waits while the film is open. */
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

  private showBanner(key: PopupMessageKey) {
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

  private focusPage() {
    this.focus(this.bare() ? '.spot.cell' : '.cards button');
  }
  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  private opened(page: PopupPage) {
    return { ...PAGE, number: ++sheets, play: startPlay(page) } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const pages = openBook(this.stage(), this.i.locale(), Math.random);
    return {
      ...this.opened(pages[0]!),
      pages,
      at: 0,
      phase: 'play',
      shakes: 0,
      clean: [],
      saved: 0,
      score: 0,
      complete: false,
    };
  }
}
