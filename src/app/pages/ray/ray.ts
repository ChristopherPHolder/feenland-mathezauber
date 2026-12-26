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
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { saved } from '../../core/saved';
import { Bits } from '../../shared/bits/bits-art';
import { countdown } from '../../shared/countdown';
import { GameHeader } from '../../shared/game-header';
import { GameMusic } from '../../shared/game-music';
import { levelCompletion, roundCounts } from '../../shared/level-completion';
import { LevelWinnings } from '../../shared/level-winnings';
import { OutsideBook } from '../../shared/outside-book';
import { earlyWorld, ThreeStage } from '../../shared/three/three-stage';
import { TimeChain } from '../../shared/time-chain';
import { animalBits } from './ray-animals';
import { RayDemo } from './ray-demo';
import { frameOf, GLAD, LEAVES, lightSeconds, PARTY, SPEED } from './ray-frame';
import {
  canOpen,
  CLEAN_POINTS,
  guess,
  HALL_POINTS,
  hallSeconds,
  helpFor,
  isClean,
  lightOf,
  mirrorsLeft,
  openGate,
  openShutter,
  parseRayPace,
  RAY_PACES,
  type RayPace,
  type RayPlay,
  starsFor,
  startPlay,
  SUN_POINTS,
  tapStand,
  turnMirror,
} from './ray-game';
import { IDLE_GUIDE } from './ray-guide';
import { rayLayout, type Target, targetAt, targetsOf } from './ray-layout';
import { TOTAL_STAGES } from './ray-cards';
import { type RayMessageKey, rayText } from './ray-messages';
import { RAY_MUSIC } from './ray-music';
import { type Board, wakes } from './ray-optics';
import { RayScene } from './ray-scene';
import { RayScores } from './ray-scores';
import { RaySounds } from './ray-sounds';
import { boardsOf, rayStage, rayStages } from './ray-stages';
import type { RayState } from './ray-world';

interface Round {
  /** A number of its own for every fresh hall. */
  readonly number: number;
  readonly halls: readonly Board[];
  readonly at: number;
  readonly play: RayPlay;
  /** The child thinks; the hall is awake; it goes, and the next one comes; everybody celebrates. */
  readonly phase: 'play' | 'glad' | 'leaves' | 'party';
  /** What was said last. */
  readonly said: string | null;
  /** Somebody asked for help in this hall. */
  readonly helped: boolean;
  /** The sun has gone down: no bonus for this hall any more. */
  readonly late: boolean;
  /** For every hall so far: right at once, and without help? */
  readonly clean: readonly boolean[];
  /** So many were awake before sunset. */
  readonly early: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.ray-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before sunset (at most a third). */
const HURRY_SECONDS = 8;
/** So long after the right answer a tap does not skip what there is to see yet. */
const SEEN = 700;

let numbers = 0;

@Component({
  selector: 'app-ray',
  imports: [
    Bits,
    CoachDialog,
    CollectionRow,
    GameHeader,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RayDemo,
    RayScene,
    RewardBurst,
    RouterLink,
    ThreeStage,
    TimeTrack,
  ],
  providers: [RaySounds, GameMusic],
  templateUrl: './ray.html',
  styleUrls: ['./ray.css', './ray-play.css', './ray-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class SunbeamPalace {
  /** Halls one after the other before sunset make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = SUN_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(RaySounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(RayScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(() => rayStage(this.params()?.get('id')) ?? rayStages[0]!);
  /** The number of the level in its id, its trick and its animal. */
  protected readonly number = computed(() => this.stage().stage);
  /** Its place in the row, which is what a child reads. */
  protected readonly position = computed(() => rayStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `ray-${this.number()}`);
  protected readonly levelLinks = rayStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `ray-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseRayPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.sunset());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<RayMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly locked = computed(() => this.round().phase !== 'play' || this.play().solved);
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

  /** The halls of the round. */
  protected readonly beads = computed(() => {
    const { halls, clean } = this.round();
    return halls.map((_, n) => ({ done: n < clean.length, now: n === clean.length }));
  });
  protected readonly beadNow = computed(() =>
    Math.min(this.round().clean.length + 1, this.beads().length),
  );

  // ---- The hall and what lies over it --------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the hall has its place. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  protected readonly frame = computed(() => {
    const { number, play, phase, late } = this.round();
    return frameOf(play, { number, mood: phase, moon: late });
  });
  protected readonly layout = computed(() =>
    rayLayout(this.size().width, this.size().height, this.play().board, { timed: this.tracked() }),
  );
  /** How far the shadow of the wall has come: 0 without a clock, by moonlight and when all is found. */
  protected readonly evening = computed(() => {
    const { phase, late } = this.round();
    const counts = this.timed() && this.clock.total() > 0 && phase === 'play' && !late;
    return counts ? 1 - this.timeShare() : 0;
  });
  protected readonly view = computed<RayState>(() => ({
    frame: this.frame(),
    timed: this.tracked(),
    evening: this.evening(),
  }));
  protected readonly loadWorld = earlyWorld<RayState>(() =>
    import('./ray-world').then((m) => m.RayWorld),
  );

  /** The mirrors that are still to be put up. */
  protected readonly hand = computed(() => {
    const play = this.play();
    const { hand } = play.board;
    if (!hand) return null;
    const left = mirrorsLeft(play);
    const stones = play.board.kind === 'shade';
    return {
      stones,
      label: this.t(stones ? 'stonesLeft' : 'mirrorsLeft', { n: left }),
      all: Array.from({ length: hand }, (_, n) => n < left),
    };
  });
  protected readonly opens = computed(() => this.round().phase === 'play' && canOpen(this.play()));
  /** What stands on the desk. */
  protected readonly note = computed((): string => {
    const { phase, said, play, late } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (phase === 'glad') return this.t(late ? 'moonNote' : 'right');
    if (play.solved) return this.t('look');
    if (said) return said;
    const { kind, open, bats, crystals, glasses, mirrors, prisms } = play.board;
    if (play.open && play.misses) return this.t(this.whyNot(play));
    if (kind === 'guess') return this.t('askGuess');
    if (kind === 'gate') return this.t(bats.length ? 'askGateBats' : 'askGate');
    if (kind === 'shade') return this.t('askShade');
    if (prisms?.length) return this.t('askPrism');
    if (mirrors.some(({ rail }) => rail)) return this.t('askRails');
    if (mirrors.some(({ twin }) => twin !== undefined)) return this.t('askTwins');
    if (bats.length) return this.t('askBats');
    if (crystals.length) return this.t('askCrystals');
    if (glasses.length) return this.t('askTints');
    return this.t(kind === 'set' ? 'askSet' : open ? 'askLive' : 'askTurn');
  });
  /** Why the hall is not awake yet, although the light is in. */
  private whyNot(play: RayPlay): RayMessageKey {
    const { board } = play;
    const light = lightOf(play);
    if (board.kind === 'gate') return light.bats.length ? 'batWindow' : 'notWindow';
    if (board.kind === 'shade') return light.bats.length ? 'batShade' : 'stoneInWay';
    if (light.bats.length) return 'batAwake';
    if (light.statues.some(({ n, light: tint }) => !wakes(board.statues[n]!, tint))) return 'otherTint'; // prettier-ignore
    const all = board.statues.every((statue, n) => light.statues.some((hit) => hit.n === n && wakes(statue, hit.light))); // prettier-ignore
    if (all) return 'crystalDark';
    const moves = board.kind === 'set' || board.mirrors.some(({ rail }) => rail);
    return moves ? 'stillSleepsSet' : 'stillSleeps';
  }

  // ---- For whoever plays with the keys ------------------------------------------------------------

  /**
   * With the keys everything goes from thing to thing, and Enter chooses. Fingers and mice never
   * meet these buttons: they mean the picture under them.
   */
  protected readonly spots = computed(() => {
    if (this.locked()) return [];
    const at = this.layout();
    const play = this.play();
    const { board, put } = play;
    return this.targets(play).map((target) => {
      const { kind, n } = target;
      const place = at.place(target);
      const label =
        kind === 'statue'
          ? this.name(board.statues[n]!.animal)
          : this.t(this.actOn(board, target, !!put[n]), { n: n + 1 });
      return { key: `${kind} ${n}`, label, x: place.x, y: place.y, go: () => this.touch(target) };
    });
  });

  /** What can be tapped: whatever was the wrong one already is out. */
  private targets(play: RayPlay): readonly Target[] {
    return targetsOf(play.board, play).filter(
      ({ kind, n }) => (kind !== 'statue' && kind !== 'gate') || !play.wrong.includes(n),
    );
  }
  private actOn(board: Board, { kind, n }: Target, full: boolean): RayMessageKey {
    if (kind === 'gate') return 'openWindow';
    if (kind === 'stand' && board.kind === 'shade') return full ? 'stoneFull' : 'stoneEmpty';
    if (kind === 'stand') return full ? 'standFull' : 'standEmpty';
    const { half, rail, twin } = board.mirrors[n]!;
    return half
      ? 'turnPane'
      : rail
        ? 'slideMirror'
        : twin === undefined
          ? 'turnMirror'
          : 'turnTwins';
  }

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as RayMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardHalls', { n: clean.length }) };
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
  private lookTimer?: ReturnType<typeof setTimeout>;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private bannerTimer?: ReturnType<typeof setTimeout>;
  /** What came while the film was open: it waits until that is closed. */
  private afterCoach: (() => void) | null = null;
  /** When the last answer turned out to be right. */
  private solvedAt = 0;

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
        if (level === 0) this.music.play(RAY_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own thinking counts: the clock stands still while there is something to see.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('turn') : this.clock.release('turn')));
    });
    // The buttons follow the scene's size, like the camera does.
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

  protected t(key: RayMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return rayText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `ray${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as RayMessageKey;
  }
  protected name(animal: number) {
    return this.t(`animal${animal}` as RayMessageKey);
  }
  protected tells(animal: number) {
    return this.t(`tells${animal}` as RayMessageKey);
  }
  protected readonly paceOptions = computed(() => {
    const first = this.round().halls[0]!;
    return RAY_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: hallSeconds(id, first) }),
    }));
  });

  protected selectPace(pace: RayPace) {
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
    this.music.play(RAY_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.glass');
  }

  // ---- What a tap brings ------------------------------------------------------------------------

  /** A finger or a mouse on the hall. */
  protected tap(event: PointerEvent) {
    if (event.button > 0) return;
    // Whoever has seen enough goes on with a tap.
    if (this.round().phase === 'glad') return this.skip();
    if (this.locked()) return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const target = targetAt(this.layout(), this.targets(this.play()), event.clientX - box.left, event.clientY - box.top); // prettier-ignore
    if (target) this.touch(target);
    else this.sounds.play('nothing');
  }
  protected touch({ kind, n }: Target) {
    if (this.locked()) return;
    const before = this.play();
    this.armIdle();
    if (kind === 'statue') return this.pick(n);
    if (kind === 'gate') return this.came(openGate(before, n));
    if (kind === 'mirror') {
      this.sounds.play(before.board.mirrors[n]?.rail ? 'slide' : 'turn');
      return this.moved(turnMirror(before, n));
    }
    const play = tapStand(before, n);
    if (play === before) {
      this.sounds.play('nothing');
      return this.patch({ said: this.t(before.board.kind === 'shade' ? 'noStone' : 'noMirror') });
    }
    if (play.put[n] === 'stone') this.sounds.play('stone');
    else this.sounds.play(play.put[n] ? (before.put[n] ? 'turn' : 'put') : 'take');
    this.moved(play);
  }
  private moved(play: RayPlay) {
    clearTimeout(this.lookTimer);
    this.patch({ play, said: null });
    if (play.solved) this.solved(play);
  }
  /** The shutter goes up: now it shows whether it was thought out well. */
  protected letIn() {
    if (!this.opens()) return;
    this.came(openShutter(this.play()));
  }
  /** The light comes in, and somebody wakes up or not. */
  private came(play: RayPlay) {
    clearTimeout(this.lookTimer);
    this.sounds.play('open');
    this.armIdle();
    this.patch({ play, said: this.t('look') });
    if (play.solved) return this.solved(play);
    const seconds = lightSeconds(lightOf(play).legs) + 0.4;
    const { bats } = lightOf(play);
    if (bats.length) this.sounds.play('bat', 0, bats[0]!.far / SPEED + 0.3);
    else this.sounds.play('sleeps', 0, seconds);
    this.lookTimer = setTimeout(() => this.patch({ said: null }), seconds * 1000);
  }
  /** This animal will wake up, the child says. */
  private pick(statue: number) {
    const play = guess(this.play(), statue);
    if (play.solved) {
      this.sounds.play('open');
      this.patch({ play, said: null });
      return this.solved(play);
    }
    this.sounds.play('wrong');
    this.patch({ play, said: this.t('notThis') });
  }

  /** Everybody is awake, as soon as the light is there. */
  private solved(play: RayPlay) {
    const { late, score, early, clean, helped } = this.round();
    const right = isClean(play, helped);
    const inTime = this.timed() && this.clock.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    this.rest();
    const light = lightOf(play);
    light.statues.forEach(({ far }, n) => this.sounds.play('wake', n, far / SPEED + 0.25));
    this.later(lightSeconds(light.legs) + 0.45, () => {
      this.solvedAt = performance.now();
      this.sounds.play('right', clean.length);
      this.patch({
        phase: 'glad',
        said: null,
        clean: [...clean, right],
        early: early + (inTime ? 1 : 0),
        score: score + HALL_POINTS + (right ? CLEAN_POINTS : 0) + (inTime ? SUN_POINTS : 0) + extra, // prettier-ignore
      });
      if (inTime) {
        this.showBanner('goodBanner');
        this.sounds.play('bright', 0, 0.7);
      }
      this.later(GLAD, () => this.next());
    });
  }
  protected skip() {
    if (this.round().phase !== 'glad' || performance.now() - this.solvedAt < SEEN) return;
    clearTimeout(this.stepTimer);
    this.next();
  }
  private next() {
    const { at, halls } = this.round();
    const hall = halls[at + 1];
    if (!hall) return this.party();
    this.sounds.play('next');
    this.patch({ phase: 'leaves', said: null });
    this.later(LEAVES, () => {
      this.patch({ at: at + 1, ...this.opened(hall) });
      this.search();
    });
  }

  // ---- Help and the evening --------------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    this.sounds.play('help');
    this.armIdle();
    clearTimeout(this.lookTimer);
    const play = helpFor(this.play());
    this.patch({ play, helped: true, said: this.t(this.helpOf(play)) });
  }
  private helpOf({ open, board: { kind } }: RayPlay): RayMessageKey {
    if (kind === 'gate') return 'helpBack';
    if (!open) return 'helpWay';
    return kind === 'shade' ? 'helpShade' : 'helpLost';
  }
  /** The time is up: the moon rises, and there is no bonus. Its light wakes the animals as well. */
  private sunset() {
    this.chain.add(false);
    this.sounds.play('moon');
    this.showBanner('lateBanner');
    this.patch({ late: true });
  }

  /** The end: the animals dance in the sun; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', said: null });
    this.clock.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.go');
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
    // The winner's fanfare by stars, then the new best and the new animal.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('signs', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys ----------------------------------------------------------------------------------------

  /** Enter goes on when there is only something to look at. */
  protected onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || !this.started() || this.coachOpen())
      return;
    const { phase, complete } = this.round();
    const target = event.target instanceof Element ? event.target : null;
    if (complete || event.key !== 'Enter' || event.repeat || target?.closest('button, a')) return;
    if (phase === 'party') this.finish();
    else if (phase === 'glad') this.skip();
    else this.letIn();
  }

  /** After a while without a move there is help. */
  protected readonly calls = computed((): 'ask' | null =>
    this.started() && !this.coachOpen() && !this.locked() && this.idle() ? 'ask' : null,
  );

  // ---- The finish card and the collection -------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean } = this.round();
    const stars = this.stars();
    const title: RayMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: RayMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar';
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The animal of every level: awake, or as stone. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return rayStages.map(({ stage }, n) => {
      const mine = found.includes(`ray-${stage}`);
      return {
        stage,
        mine,
        bits: animalBits(stage, mine),
        label: this.t(mine ? 'albumMine' : 'albumFree', { n: n + 1, name: this.name(stage) }),
      };
    });
  });
  protected readonly wonAnimal = computed(() => animalBits(this.number(), true));
  /** The animal that has just been tapped. */
  protected readonly openCard = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  protected tellCard(stage: number) {
    this.sounds.play('pet', stage);
    this.openCard.set(stage);
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  /** The child is next: the clock runs from now on. */
  private search() {
    this.clock.start(this.timed() ? hallSeconds(this.pace(), this.play().board) : 0);
    this.armIdle();
    // The thing that was chosen with the keys may have gone with its hall.
    requestAnimationFrame(() => {
      const { activeElement, body } = this.host.nativeElement.ownerDocument;
      if (this.started() && (!activeElement || activeElement === body)) this.focus('.glass');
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

  /** Opens "how to play". The clock stands still while the film is open. */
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

  private showBanner(key: RayMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(null);
    this.bannerTimer = setTimeout(() => {
      this.banner.set(key);
      this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
    });
  }

  private stopTimers() {
    clearTimeout(this.stepTimer);
    clearTimeout(this.lookTimer);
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

  private opened(hall: Board) {
    return {
      number: ++numbers,
      play: startPlay(hall),
      phase: 'play',
      said: null,
      helped: false,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const halls = boardsOf(this.stage(), Math.random);
    return {
      ...this.opened(halls[0]!),
      halls,
      at: 0,
      clean: [],
      early: 0,
      score: 0,
      complete: false,
    };
  }
}
