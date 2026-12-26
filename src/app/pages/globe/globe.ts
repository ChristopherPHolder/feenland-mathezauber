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
import { MotionPreference } from '../../core/motion';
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
import { ALBUM, albumShot } from './globe-album';
import { hopperAt } from './globe-borders';
import { FlagArt, type Shot, ShotArt } from './globe-art';
import { GlobeDemo } from './globe-demo';
import { GlobeOrder, GlobeStops } from './globe-desk';
import {
  FLIES,
  type Flight,
  type GlobeFrame,
  HOPS,
  PARKED,
  PARTY,
  pinTall,
  TOURS,
} from './globe-frame';
import {
  CASE_STOPS,
  CLEAN_POINTS,
  DAY_POINTS,
  daySeconds,
  DONE_POINTS,
  flyTo,
  GLOBE_PACES,
  type GlobePace,
  type HopPlay,
  hopTo,
  isClean,
  isDone,
  isHop,
  isStranded,
  isTour,
  land,
  type Landing,
  openGuide,
  type OrderPlay,
  parseGlobePace,
  type Play,
  reaches,
  refill,
  seeksStray,
  showNeighbours,
  starsFor,
  startOf,
  type TourPlay,
  waits,
} from './globe-game';
import { goFrom, kmBetween, onTheWay, type Place, spotAt, wrap } from './globe-geo';
import { Glide } from './globe-glide';
import { GUIDE_KEY, GUIDED_PHOTOS, IDLE_GUIDE } from './globe-guide';
import { TOTAL_STAGES } from './globe-levels';
import {
  answerText,
  atText,
  factText,
  globeText,
  type GlobeMessageKey,
  missText,
  subjectName,
} from './globe-messages';
import { GLOBE_MUSIC } from './globe-music';
import { COUNTRIES, say, SUBJECTS } from './globe-names';
import { labelsOver, linesOver, parcelsOf, pinsOf, placeName, riderOf } from './globe-over';
import { GlobeLabels, GlobeLines } from './globe-overlay';
import { GlobePass } from './globe-pass';
import {
  fieldName,
  fieldOf,
  hasFlag,
  type Landmark,
  LANDMARK_AT,
  residentAt,
  type Subject,
} from './globe-places';
import { GlobeScene } from './globe-scene';
import { GlobeScores } from './globe-scores';
import { GlobeSounds } from './globe-sounds';
import { globeStage, globeStages, openRound, type OrderTask, type Task } from './globe-stages';
import {
  drag,
  EUROPE_VIEW,
  globeLayout,
  holdView,
  placeUnder,
  show,
  type View,
  viewOf,
} from './globe-view';
import type { GlobeState } from './globe-world';

interface Round {
  /** A number of its own for every task. */
  readonly number: number;
  readonly tasks: readonly Task[];
  readonly at: number;
  readonly play: Play;
  /** The child looks for the place, the balloon flies, the photo is there, or all is done. */
  readonly phase: 'seek' | 'fly' | 'photo' | 'party';
  readonly said: GlobeMessageKey | null;
  /** The photo on the screen; `hit` when it is one for the album. */
  readonly shot: (Shot & { readonly hit: boolean; readonly name: string }) | null;
  readonly photos: number;
  /** Those on the globe whose photo is in the album. */
  readonly found: readonly Subject[];
  /** For every task done: did it go well? */
  readonly clean: readonly boolean[];
  /** Night has fallen: the bonus is gone. */
  readonly late: boolean;
  readonly quick: number;
  readonly km: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.globe-pace.v1';
const BANNER_TIME = 1600;
/** The band speeds up for the last seconds before it is dark (at most the last third). */
const HURRY_SECONDS = 6;
/** How long a photo stays: one for the album with its story, one of somebody else. */
const ALBUM_TIME = 6.5;
const OTHER_TIME = 3.6;
const STOP_TIME = 3;
/** A finger that moves less than this has tapped, not turned. */
const SLOP = 7;
/** Wrong tries until the travel guide opens by itself. */
const ENOUGH = 3;
const CASES_ENOUGH = 6;
const FIRST_VIEW: View = { lat: 16, lon: 12 };

let trips = 0;

@Component({
  selector: 'app-globe',
  imports: [
    CoachDialog,
    CollectionRow,
    FlagArt,
    GameHeader,
    GlobeDemo,
    GlobeLabels,
    GlobeLines,
    GlobeOrder,
    GlobePass,
    GlobeScene,
    GlobeStops,
    Icon,
    LevelRow,
    LevelWinnings,
    OutsideBook,
    PaceChooser,
    PlayBar,
    RewardBurst,
    RouterLink,
    ShotArt,
    ThreeStage,
    TimeTrack,
  ],
  providers: [GameMusic, GlobeSounds],
  templateUrl: './globe.html',
  styleUrls: ['./globe.css', './globe-play.css', './globe-motion.css'],
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class AroundTheWorld {
  /** Photos taken by daylight, one after the other, make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly dayBase = DAY_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  private readonly motion = inject(MotionPreference);
  protected readonly sounds = inject(GlobeSounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(GlobeScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly stage = computed(
    () => globeStage(this.params()?.get('id')) ?? globeStages[0]!,
  );
  /** The number in the level's id. Its words and its photo go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where it stands in the row of levels. */
  protected readonly position = computed(() => globeStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `globe-${this.number()}`);
  protected readonly levelLinks = globeStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `globe-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  /** How the globe is turned, and where the balloon is on its way. */
  private readonly view = linkedSignal<View>(() => this.firstView(this.stage().zoom));
  private readonly flight = linkedSignal<Flight>(() => {
    this.stage();
    return PARKED;
  });
  private readonly turning = new Glide();
  private readonly flying = new Glide();

  protected readonly pace = saved(PACE_KEY, parseGlobePace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly day = countdown(() => this.nightFalls());
  protected readonly secondsLeft = this.day.secondsLeft;
  protected readonly timeShare = this.day.share;
  protected readonly banner = signal<GlobeMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newPhoto = signal(false);

  protected readonly coachOpen = signal(false);
  /** On the first photos of a device a hand shows that the globe can be turned. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_PHOTOS);
  private readonly turned = signal(false);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);
  /** Somebody plays with the keys: the middle of the globe has a mark. */
  protected readonly usesKeys = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly order = computed(() => {
    const play = this.play();
    return isTour(play) || isHop(play) ? null : play;
  });
  protected readonly hop = computed(() => {
    const play = this.play();
    return isHop(play) ? play : null;
  });
  /** Somebody has got lost, and it is not known yet who. */
  protected readonly secret = computed(() => {
    const order = this.order();
    return !!order && seeksStray(order);
  });
  /** The travel guide: is it open, and what does it show? */
  protected readonly guided = computed(() => {
    const [order, hop] = [this.order(), this.hop()];
    if (hop) return { open: hop.guide, label: this.t('guideNextLong') };
    return order && { open: !!order.guide, label: this.t('guideLong') };
  });
  protected readonly tour = computed(() => {
    const play = this.play();
    return isTour(play) ? play : null;
  });
  protected readonly locked = computed(() => this.round().phase !== 'seek');
  protected readonly stars = computed(() => starsFor(this.round().clean));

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

  /** The photos of the round, for the row in the bar on top. */
  protected readonly beads = computed(() => {
    const { tasks, at, clean } = this.round();
    return tasks.map((_, n) => ({
      done: n < clean.length,
      clean: clean[n] === true,
      now: n === at && n >= clean.length,
    }));
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  private readonly layout = computed(() => {
    const { width, height } = this.size();
    return globeLayout(width, height, { zoom: this.stage().zoom, timed: this.timed() });
  });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');

  /** Everybody who stands on the globe: the animals of the first level, or the stops of a tour. */
  private readonly pins = computed(() => {
    const { play, found } = this.round();
    return pinsOf(play, this.stage().pins, found);
  });
  protected readonly frame = computed<GlobeFrame>(() => {
    const { number, phase, photos, shot, late, play } = this.round();
    const { zoom, stage, borders } = this.stage();
    return {
      game: number,
      zoom,
      view: this.view(),
      lines: borders ? 'trip' : zoom === 'europe' ? 'europe' : stage === 10 ? 'big' : 'none',
      pins: [...this.pins(), ...parcelsOf(play)],
      rider: riderOf(play),
      flight: this.flight(),
      photos,
      hit: shot?.hit ?? false,
      dark: !this.timed() || phase === 'party' ? 0 : late ? 1 : 1 - this.timeShare(),
      mood: phase,
    };
  });
  protected readonly state = computed<GlobeState>(() => ({
    frame: this.frame(),
    timed: this.timed(),
  }));
  protected readonly loadWorld = earlyWorld<GlobeState>(() =>
    import('./globe-world').then((m) => m.GlobeWorld),
  );

  /** A button on everybody who stands there. */
  protected readonly buttons = computed(() => {
    const at = this.layout();
    const locale = this.i.locale();
    return this.pins().flatMap(({ subject, at: place, done }) => {
      const { x, y, front } = show(place, this.view(), at);
      if (front < 0.06 || done) return [];
      const tall = Math.max(50, pinTall(at, front) * 1.1);
      const wide = Math.max(50, tall * 0.96);
      const label = this.t('tapPin', { name: subjectName(locale, subject) });
      return [{ subject, label, wide, tall, place: `${x - wide / 2}px ${y - tall * 0.95}px` }];
    });
  });

  protected readonly labels = computed(() => {
    const { play, phase } = this.round();
    const { names, grid } = this.stage();
    const format = (km: number) => this.i.format(km);
    const rules = { locale: this.i.locale(), format, phase, names, grid };
    return labelsOver(play, rules, this.view(), this.layout());
  });
  protected readonly lines = computed(() => {
    const { play, phase } = this.round();
    return linesOver(play, phase, this.stage().grid, this.view(), this.layout());
  });
  protected readonly showsHand = computed(
    () =>
      this.learning() &&
      !!this.order() &&
      !this.turned() &&
      this.round().phase === 'seek' &&
      !this.order()?.guide &&
      !this.coachOpen(),
  );
  protected readonly calls = computed(() => {
    const play = this.order();
    return (
      !!play &&
      !play.guide &&
      !this.locked() &&
      !this.coachOpen() &&
      (this.idle() || play.landings.length > (this.stage().cases ? CASE_STOPS : 1))
    );
  });

  protected readonly reward = computed(() => {
    const { phase, complete, photos } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    return {
      stars,
      cheer: this.t(`rewardStars${stars}` as GlobeMessageKey),
      points: this.t('rewardPhotos', { n: photos }),
    };
  });

  /**
   * How hard the band plays: calm on the level card, playing during a round, everything on the last
   * trip. Null once the round is done: the fanfare's turn.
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
    this.music.follow(this.day, {
      hurry: (total) => Math.min(HURRY_SECONDS, total / 3),
      tick: (seconds) => this.sounds.play('tick', seconds),
    });
    effect(() => {
      if (this.started()) this.p.explore('discover');
    });
    effect(() => {
      const level = this.musicLevel();
      untracked(() => {
        if (level === 0) this.music.play(GLOBE_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // The names on the globe follow the scene's size, like the camera does.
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

  protected t(key: GlobeMessageKey, values: Record<string, string | number> = {}) {
    return globeText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `globe${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as GlobeMessageKey;
  }
  protected readonly paceOptions = computed(() => {
    const [task] = this.round().tasks;
    return GLOBE_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t(task!.kind === 'order' ? 'paceSeconds' : 'paceTour', {
              n: daySeconds(id, task!),
            }),
    }));
  });

  protected selectPace(pace: GlobePace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') this.day.clear();
  }

  protected begin() {
    this.chain.reset();
    this.stopTimers();
    this.endAfterCoach = false;
    this.day.stop();
    this.round.set(this.fresh());
    this.view.set(this.firstView(this.stage().zoom));
    this.flight.set(PARKED);
    this.turned.set(false);
    this.levelCompletion.reset();
    this.newBest.set(false);
    this.newPhoto.set(false);
    this.banner.set(null);
    this.started.set(true);
    this.music.play(GLOBE_MUSIC, 1);
    this.sounds.play('start');
    this.beginTask();
  }

  // ---- Turning the globe -------------------------------------------------------------------------------

  /** A finger on the globe: where it went down and where it was last. */
  private finger: {
    readonly id: number;
    readonly x: number;
    readonly y: number;
    at: { x: number; y: number; time: number };
    speed: { x: number; y: number };
    turns: boolean;
  } | null = null;

  protected down(event: PointerEvent) {
    this.usesKeys.set(false);
    if (this.round().phase === 'photo') return this.closePhoto();
    if (this.locked() || this.finger || event.button) return;
    this.turning.stop();
    const { clientX: x, clientY: y, pointerId: id, timeStamp: time } = event;
    this.finger = { id, x, y, at: { x, y, time }, speed: { x: 0, y: 0 }, turns: false };
  }
  protected drags(event: PointerEvent) {
    const { finger } = this;
    if (!finger || finger.id !== event.pointerId) return;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    if (!finger.turns) {
      if (Math.hypot(x - finger.x, y - finger.y) < SLOP) return;
      finger.turns = true;
      this.turned.set(true);
      // From now on it belongs to the globe, even beyond its edge.
      (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    }
    const [dx, dy] = [x - finger.at.x, y - finger.at.y];
    const dt = Math.max(1, time - finger.at.time) / 1000;
    const keep = Math.exp(-dt * 20);
    finger.speed = {
      x: finger.speed.x * keep + (dx / dt) * (1 - keep),
      y: finger.speed.y * keep + (dy / dt) * (1 - keep),
    };
    finger.at = { x, y, time };
    this.view.update((view) => drag(view, dx, dy, this.layout(), this.stage().zoom));
  }
  protected up(event: PointerEvent) {
    const { finger } = this;
    if (!finger || finger.id !== event.pointerId) return;
    this.finger = null;
    if (event.type !== 'pointerup') return;
    if (finger.turns) {
      this.armIdle();
      const { x, y } = finger.speed;
      const still = event.timeStamp - finger.at.time > 80 || Math.hypot(x, y) < 60;
      if (still || this.calm()) return;
      this.turning.coast((seconds) =>
        this.view.update((view) =>
          drag(view, x * seconds, y * seconds, this.layout(), this.stage().zoom),
        ),
      );
      return;
    }
    // A tap on somebody who stands there is the button's own.
    if ((event.target as Element).closest('button')) return;
    const box = this.sceneBox()?.nativeElement.getBoundingClientRect();
    if (!box) return;
    this.tapAt(
      placeUnder(event.clientX - box.left, event.clientY - box.top, this.view(), this.layout()),
    );
  }
  /** Turns the globe by itself, the short way round. */
  private turnTo(goal: View, seconds: number) {
    const from = this.view();
    const to = holdView(goal, this.stage().zoom);
    const round = wrap(to.lon - from.lon);
    this.turning.start(this.calm() ? 0 : seconds, (share) =>
      this.view.set({
        lat: from.lat + (to.lat - from.lat) * share,
        lon: wrap(from.lon + round * share),
      }),
    );
  }

  // ---- Flying and taking photos -------------------------------------------------------------------------

  /** A tap on the globe, or beside it. */
  private tapAt(place: Place | null) {
    const { play } = this.round();
    if (this.locked()) return;
    this.armIdle();
    if (!place || isTour(play)) return this.knock(place ? null : 'sky');
    if (isHop(play)) return this.cross(play, place);
    if (!seeksStray(play)) return this.launch(play, place);
    // With the keys one lands beside an animal, not on it.
    const near = this.pins()
      .map(({ subject, at }) => ({ subject, at, km: kmBetween(at, place) }))
      .sort((a, b) => a.km - b.km)[0];
    if (near && near.km < 900) return this.launch(play, near.at, near.subject);
    this.knock('tapSomebody');
  }
  private knock(said: GlobeMessageKey | null) {
    this.sounds.play('knock');
    this.patch({ said });
  }
  /** A tap on somebody who stands on the globe. */
  protected tapPin(subject: Subject) {
    const { play } = this.round();
    if (this.locked()) return;
    if (isTour(play)) return this.travel(subject as Landmark);
    if (isHop(play)) return;
    const pin = this.pins().find((one) => one.subject === subject)!;
    this.launch(play, pin.at, subject);
  }
  private launch(play: OrderPlay, tap: Place, seen?: Subject) {
    const next = land(play, tap, this.stage().zoom === 'europe', seen);
    if (next.aboard && !play.aboard) return this.takeAlong(next);
    const landing = next.landings.at(-1)!;
    this.turning.stop();
    this.day.hold('photo');
    this.sounds.play('fly', Math.min(3, Math.round(landing.km / 4000)));
    this.patch({ phase: 'fly', said: null });
    // At the edge of the globe one would not see much of the landing.
    const { front } = show(landing.place, this.view(), this.layout());
    if (front < 0.3) this.turnTo(onTheWay(this.view(), landing.place, 0.5), FLIES);
    this.glideTo({ from: null, to: landing.place, share: 1 }, FLIES);
    this.later(this.calm() ? 0.3 : FLIES + 0.1, () => this.arrive(next, landing));
  }
  /** Whoever has got lost climbs into the basket, and Ria waits beside the globe again. */
  private takeAlong(next: OrderPlay) {
    this.turning.stop();
    this.day.hold('photo');
    this.sounds.play('fly', 1);
    this.patch({ phase: 'fly', said: null });
    this.glideTo({ from: null, to: next.at, share: 1 }, FLIES);
    this.later(this.calm() ? 0.3 : FLIES + 0.1, () => {
      this.sounds.play('hello', 3);
      this.showBanner('aboardBanner');
      this.patch({ play: next, phase: 'seek' });
      this.flyBack(next.at);
      this.day.release('photo');
      this.armIdle();
      this.focusGlobe();
    });
  }
  /** Back into the sky beside the globe. */
  private flyBack(from: Place) {
    this.flying.start(this.calm() ? 0 : 0.7, (share) =>
      this.flight.set(share < 1 ? { from: null, to: from, share: 1 - share } : PARKED),
    );
  }
  private glideTo({ from, to }: Flight, seconds: number) {
    this.flying.start(this.calm() ? 0 : seconds, (share) => this.flight.set({ from, to, share }));
  }
  private arrive(play: OrderPlay, landing: Landing) {
    const { goal } = play.task;
    const { hit, spot, subject } = landing;
    const { photos, km, found } = this.round();
    const locale = this.i.locale();
    this.sounds.play('click');
    this.sounds.play(hit ? 'fits' : 'other', 0, 0.1);
    const name = !hit
      ? placeName(locale, spot)
      : goal.kind === 'riddle'
        ? placeName(locale, { ...spot, country: null })
        : answerText(locale, goal);
    this.patch({
      play,
      phase: 'photo',
      photos: photos + 1,
      km: km + landing.km,
      found: hit && subject ? [...found, subject] : found,
      shot: { ...landing, name },
    });
    this.showBanner(hit ? 'hitBanner' : 'missBanner');
    if (hit) return this.finishTask();
    this.later(OTHER_TIME, () => this.closePhoto());
  }
  /** The photo goes into Ria's bag, and on goes the search. */
  protected closePhoto() {
    const { phase, play } = this.round();
    if (phase !== 'photo') return;
    if (isDone(play)) return this.goOn();
    if (isTour(play) || isHop(play)) return this.nextLeg(play);
    clearTimeout(this.stepTimer);
    const last = play.landings.at(-1)!;
    const enough =
      play.landings.length >= (this.stage().cases ? CASES_ENOUGH : ENOUGH) && !play.guide;
    this.patch({ phase: 'seek', shot: null, play: enough ? openGuide(play) : play });
    if (enough) this.showTips();
    this.day.release('photo');
    this.flyBack(last.place);
    this.armIdle();
    this.focusGlobe();
  }

  protected travel(to: Landmark) {
    const { play } = this.round();
    if (!isTour(play) || this.locked()) return;
    this.armIdle();
    if (!reaches(play, to)) {
      this.sounds.play('empty');
      this.patch({ said: 'tooFar' });
      this.turnTo(viewOf(LANDMARK_AT[to], 'world'), 0.7);
      return;
    }
    if (waits(play, to)) {
      this.sounds.play('knock');
      this.patch({ said: 'fetchFirst' });
      this.turnTo(viewOf(LANDMARK_AT[play.task.parcel!.from], 'world'), 0.7);
      return;
    }
    const next = flyTo(play, to);
    if (next === play) return;
    this.day.hold('photo');
    this.sounds.play('fly', 3);
    this.patch({ phase: 'fly', said: null });
    this.goAlong(play.at, next.at, () => {
      const shot = {
        place: next.at,
        spot: spotAt(next.at),
        subject: to,
        flag: null,
        hit: true,
        name: subjectName(this.i.locale(), to),
      };
      const { photos, km } = this.round();
      this.sounds.play('click');
      this.sounds.play('fits', 0, 0.1);
      this.patch({ play: next, phase: 'photo', photos: photos + 1, km: km + next.km, shot });
      if (isDone(next)) return this.finishTask();
      this.showBanner(to === next.task.parcel?.from ? 'parcelBanner' : 'hitBanner');
      this.later(STOP_TIME, () => this.nextLeg(next));
    });
  }
  /** From one country over the border into the next. */
  private cross(play: HopPlay, tap: Place) {
    const from = play.path.at(-1)!;
    const to = hopperAt(from, tap);
    if (!to) return this.knock('whiteLine');
    if (to === from) return this.knock('hereAlready');
    const next = hopTo(play, to);
    if (next === play) return this.knock('notNextDoor');
    this.day.hold('photo');
    this.sounds.play('fly', 0);
    this.patch({ phase: 'fly', said: null });
    this.goAlong(play.at, next.at, () => {
      const { photos, km } = this.round();
      this.sounds.play('click');
      this.patch({ play: next, km: km + next.km });
      if (!isDone(next)) return this.nextLeg(next);
      const spot = spotAt(next.at);
      const flag = hasFlag(to) ? to : null;
      const subject = flag ? null : residentAt(next.at, spot);
      const name = say(COUNTRIES[to].name, this.i.locale());
      this.sounds.play('fits', 0, 0.1);
      this.patch({
        phase: 'photo',
        photos: photos + 1,
        shot: { place: next.at, spot, subject, flag, hit: true, name },
      });
      this.finishTask();
    });
  }
  /** The balloon goes from one stop to the next, and the globe turns under it. */
  private goAlong(from: Place, to: Place, then: () => void) {
    const start = this.view();
    const { zoom } = this.stage();
    const seconds = zoom === 'europe' ? HOPS : TOURS;
    this.turning.stop();
    this.flying.start(this.calm() ? 0 : seconds, (share) => {
      this.flight.set({ from, to, share });
      // Close up all of the way is in the picture.
      if (zoom === 'europe') return;
      const under = holdView(onTheWay(from, to, share), 'world');
      // It is caught up with in the first third of the way.
      const near = Math.min(1, share * 3);
      this.view.set({
        lat: start.lat + (under.lat - start.lat) * near,
        lon: wrap(start.lon + wrap(under.lon - start.lon) * near),
      });
    });
    this.later(this.calm() ? 0.3 : seconds + 0.1, then);
  }
  private nextLeg(play: TourPlay | HopPlay) {
    clearTimeout(this.stepTimer);
    this.flight.set({ from: play.at, to: play.at, share: 1 });
    if (!isStranded(play)) {
      this.patch({ phase: 'seek', shot: null, said: isTour(play) ? 'nextStop' : 'nextBorder' });
      this.day.release('photo');
      this.armIdle();
      return isTour(play) ? this.focus('app-globe-stops button') : this.focusGlobe();
    }
    // Nothing that is left can be reached: back to the start, with a full tank or a new pass.
    this.patch({ phase: 'fly', shot: null, said: isTour(play) ? 'stranded' : 'passFull' });
    this.sounds.play('empty');
    this.later(isTour(play) ? 1.6 : 2.6, () => {
      const again = refill(play);
      this.showBanner(isTour(play) ? 'gasBanner' : 'passBanner');
      this.sounds.play('fill', 0, 0.6);
      this.goAlong(play.at, again.at, () => {
        this.patch({ play: again, phase: 'seek' });
        this.flight.set({ from: again.at, to: again.at, share: 1 });
        this.day.release('photo');
        this.armIdle();
      });
    });
  }

  /** The travel guide marks three places; one of them is right. */
  protected openGuide() {
    const { play } = this.round();
    if (isTour(play) || this.locked() || play.guide) return;
    this.sounds.play('guide');
    this.patch({ play: isHop(play) ? showNeighbours(play) : openGuide(play), said: null });
    if (!isHop(play)) this.showTips();
    this.armIdle();
  }
  /** Turns the globe until at least one of the marks is in sight; close up, until all are. */
  private showTips() {
    const tips = this.order()?.guide ?? [];
    if (this.stage().zoom === 'europe' && tips.length) {
      const middle = (values: readonly number[]) => (Math.min(...values) + Math.max(...values)) / 2;
      const lat = middle(tips.map(({ at }) => at.lat));
      return this.turnTo({ lat, lon: middle(tips.map(({ at }) => at.lon)) }, 0.9);
    }
    const seen = tips.map(({ at }) => show(at, this.view(), this.layout()).front);
    if (!tips.length || seen.some((front) => front > 0.25)) return;
    const { at } = tips[seen.indexOf(Math.max(...seen))]!;
    this.turnTo(viewOf(at, this.stage().zoom), 0.9);
  }

  private nightFalls() {
    this.chain.add(false);
    this.sounds.play('night');
    this.showBanner('nightBanner');
    this.patch({ late: true });
  }

  // ---- From task to task --------------------------------------------------------------------------------

  private finishTask() {
    const round = this.round();
    const { play } = round;
    const clean = isClean(play);
    const inTime = this.timed() && this.day.total() > 0 && !round.late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.day.stop();
    this.day.release('photo');
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    this.showBanner(isTour(play) ? 'tourBanner' : isHop(play) ? 'capThere' : 'hitBanner');
    this.sounds.play('done', round.at, 0.55);
    this.patch({
      clean: [...round.clean, clean],
      quick: round.quick + (inTime ? 1 : 0),
      score:
        round.score + DONE_POINTS + (clean ? CLEAN_POINTS : 0) + (inTime ? DAY_POINTS : 0) + extra,
    });
    if (this.guide.add() >= GUIDED_PHOTOS) this.learning.set(false);
    this.focus('.after .primary');
    // There is something to read about it first.
    this.later(ALBUM_TIME, () => this.goOn());
  }
  /** On to the next photo, by itself or because the child has seen enough. */
  protected goOn() {
    const { at, tasks, phase, play } = this.round();
    if (phase === 'party') return this.finish();
    if (phase !== 'photo' || !isDone(play)) return;
    if (this.coachOpen()) {
      this.endAfterCoach = true;
      return;
    }
    if (at + 1 >= tasks.length) return this.party();
    const next = tasks[at + 1]!;
    this.patch({ at: at + 1, ...this.taskOf(next) });
    if (next.kind === 'tour') this.turnTo(viewOf(next.from, 'world'), 0.9);
    else if (next.kind === 'order') {
      if (next.goal.kind === 'case') this.turnTo(viewOf(next.goal.from, 'world'), 0.9);
      const { to } = this.flight();
      this.flying.start(this.calm() || !to ? 0 : 0.7, (share) =>
        this.flight.set(share < 1 ? { from: null, to, share: 1 - share } : PARKED),
      );
    }
    this.beginTask();
  }

  /** Once round the whole world; then the finish card comes. */
  private party() {
    this.patch({ phase: 'party', shot: null });
    this.day.clear();
    this.sounds.play('party', 0, 0.2);
    this.focus('.after .primary');
    const from = this.view();
    const { zoom } = this.stage();
    if (!this.calm()) {
      const place = (share: number): Place => ({
        lat: from.lat * (1 - share * 0.6) + Math.sin(share * 9) * 8,
        lon: wrap(from.lon + share * 330),
      });
      this.flying.start(PARTY, (share) => {
        const at = place(share);
        if (zoom === 'world') this.view.set({ lat: from.lat, lon: at.lon });
        this.flight.set(
          zoom === 'world'
            ? { from: at, to: at, share: 0.5 }
            : { from: null, to: goFrom(EUROPE_VIEW, share * 420, 900), share: 1 },
        );
      });
    }
    this.later(PARTY * 0.75, () => {
      if (this.coachOpen()) this.endAfterCoach = true;
      else this.finish();
    });
  }

  protected finish() {
    clearTimeout(this.stepTimer);
    this.flying.stop();
    const round = this.round();
    if (round.phase !== 'party' || round.complete) return;
    this.patch({ complete: true });
    this.levelCompletion.record();
    const result = this.scores.finish(this.levelId(), round.score);
    this.newBest.set(result.best);
    this.newPhoto.set(result.first);
    // The winner's fanfare by stars, then the new best and the new photo.
    let after = this.music.win(this.stars()) / 1000;
    if (result.best) {
      this.sounds.play('best', 0, after);
      after += 0.9;
    }
    if (result.first) this.sounds.play('album', 0, after);
    requestAnimationFrame(() => this.outcome()?.nativeElement.focus({ preventScroll: true }));
  }

  // ---- Keys --------------------------------------------------------------------------------------------

  /** On the globe the arrows turn it, and Enter lands in its middle. */
  protected onGlobeKey(event: KeyboardEvent) {
    const step = this.stage().zoom === 'europe' ? 4 : 12;
    const way = {
      ArrowUp: [step, 0],
      ArrowDown: [-step, 0],
      ArrowLeft: [0, -step],
      ArrowRight: [0, step],
    }[event.key];
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (way) {
      event.preventDefault();
      if (this.locked()) return;
      this.turned.set(true);
      const { lat, lon } = this.view();
      this.turning.stop();
      this.view.set(holdView({ lat: lat + way[0]!, lon: lon + way[1]! }, this.stage().zoom));
      this.armIdle();
    } else if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
      event.preventDefault();
      if (this.round().phase === 'photo') this.closePhoto();
      else this.tapAt(this.view());
    }
  }
  protected onKey(event: KeyboardEvent) {
    this.usesKeys.set(true);
    if (event.repeat || !this.started() || this.coachOpen() || this.round().complete) return;
    const target = event.target instanceof Element ? event.target : null;
    if (event.key === 'Enter' && this.round().phase === 'party' && !target?.closest('button, a'))
      this.finish();
  }
  /** What lies under the mark in the middle, for somebody who cannot see it. */
  protected readonly under = computed(() =>
    this.usesKeys() && this.round().phase === 'seek' && !this.tour()
      ? this.t('youAre', { at: atText(this.i.locale(), { spot: spotAt(this.view()) }) }) +
        (this.stage().grid === 'fields'
          ? ` ${this.t('fieldHere', { f: fieldName(fieldOf(this.view())) })}`
          : '')
      : '',
  );

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, play, said, shot } = this.round();
    const locale = this.i.locale();
    if (phase === 'party') return this.t('statusParty');
    const parcel = isTour(play) && play.task.parcel;
    if (said) return this.t(said, parcel ? { name: subjectName(locale, parcel.from) } : {});
    if (phase === 'fly') return this.t('onTheWay');
    if (isHop(play)) {
      const { to } = play.task;
      if (phase === 'photo') return factText(locale, { kind: 'country', country: to });
      if (play.guide) return this.t('guideNext');
      return this.t('ask.trip');
    }
    if (isTour(play)) {
      if (phase === 'photo' && shot?.subject)
        return factText(locale, { kind: 'landmark', landmark: shot.subject as Landmark });
      return this.t(parcel ? 'ask.parcel' : 'ask.tour');
    }
    const { goal } = play.task;
    const last = play.landings.at(-1);
    if (last?.hit) return factText(locale, goal);
    if (phase === 'seek' && play.guide)
      return this.t(play.guide.some(({ name }) => name) ? 'guideNames' : 'guideMarks');
    if (last) return missText(locale, play, (km) => this.i.format(km));
    if (play.task.stray) return this.t(play.aboard ? 'ask.home' : 'ask.stray');
    return this.t(this.stage().pins ? 'ask.pins' : `ask.${goal.kind}`);
  });

  // ---- The finish card and the album -----------------------------------------------------------------

  protected readonly result = computed(() => {
    const { clean, tasks, km } = this.round();
    const stars = this.stars();
    const { tours, borders, cases } = this.stage();
    const trips = tours || borders || cases;
    return {
      tile: (tours ? 'tileCleanTour' : borders ? 'tileCleanTrip' : 'tileClean') as GlobeMessageKey,
      clean: `${clean.filter(Boolean).length}/${tasks.length}`,
      km: this.i.format(Math.round(km / 100) * 100),
      title: (stars < 3 ? 'allDone' : 'perfectRound') as GlobeMessageKey,
      help: (['oneStar', trips ? 'twoStarsTrip' : 'twoStars', 'threeStars'] as const)[stars - 1]!,
    };
  });
  protected shotOf(stage: number) {
    return albumShot(stage);
  }
  protected photoName(stage: number) {
    return subjectName(this.i.locale(), ALBUM[stage - 1]!);
  }
  protected photoTells(stage: number) {
    return say(SUBJECTS[ALBUM[stage - 1]!].fact!, this.i.locale());
  }
  /** The photo of every level, or the number of a level still to play. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return this.levelLinks.map(({ stage, position }) => {
      const mine = found.includes(`globe-${stage}`);
      const values = { n: position, name: this.photoName(stage) };
      return { stage, position, mine, label: this.t(mine ? 'albumMine' : 'albumFree', values) };
    });
  });
  /** The photo of the album that is telling something. */
  protected readonly openPhoto = linkedSignal<number | null>(() => {
    this.stage();
    return null;
  });
  protected tellPhoto(stage: number) {
    this.sounds.play('hello', stage);
    this.openPhoto.update((open) => (open === stage ? null : stage));
  }

  // ---- Helpers ------------------------------------------------------------------------------------

  private firstView(zoom: 'world' | 'europe'): View {
    if (zoom === 'europe') return EUROPE_VIEW;
    const { play } = untracked(this.round);
    if (isTour(play)) return holdView(play.at, 'world');
    const { goal } = play.task as OrderTask;
    return goal.kind === 'case' ? holdView(goal.from, 'world') : FIRST_VIEW;
  }
  private beginTask() {
    this.idle.set(false);
    clearTimeout(this.idleTimer);
    this.day.stop();
    const { play } = this.round();
    if (isTour(play) || isHop(play)) this.flight.set({ from: play.at, to: play.at, share: 1 });
    this.day.start(this.timed() ? daySeconds(this.pace(), play.task) : 0);
    this.armIdle();
    if (isTour(play)) this.focus('app-globe-stops button');
    else this.focusGlobe();
  }
  private calm() {
    const view = this.host.nativeElement.ownerDocument.defaultView;
    return this.motion.calm() || !!view?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  }
  private patch(change: Partial<Round>) {
    this.round.update((round) => ({ ...round, ...change }));
  }
  private later(seconds: number, then: () => void) {
    clearTimeout(this.stepTimer);
    this.stepTimer = setTimeout(then, seconds * 1000);
  }
  /** After a quiet spell without a move, the travel guide hops. */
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
    this.day.hold('coach');
    this.music.pause();
    this.coachOpen.set(true);
  }
  protected closeCoach() {
    if (!this.coachOpen()) return;
    this.coachOpen.set(false);
    this.music.resume();
    this.day.release('coach');
    this.armIdle();
    this.focus('.help');
    if (!this.endAfterCoach) return;
    this.endAfterCoach = false;
    this.goOn();
  }

  private showBanner(key: GlobeMessageKey) {
    clearTimeout(this.bannerTimer);
    this.banner.set(key);
    this.bannerTimer = setTimeout(() => this.banner.set(null), BANNER_TIME);
  }
  private stopTimers() {
    this.turning.stop();
    this.flying.stop();
    clearTimeout(this.stepTimer);
    clearTimeout(this.bannerTimer);
    clearTimeout(this.idleTimer);
  }
  private focusGlobe() {
    this.focus('.surface');
  }
  private focus(selector: string) {
    requestAnimationFrame(() =>
      this.host.nativeElement
        .querySelector<HTMLElement>(`${selector}:not([disabled])`)
        ?.focus({ preventScroll: true }),
    );
  }

  private taskOf(task: Task) {
    return {
      number: ++trips,
      play: startOf(task),
      phase: 'seek',
      said: null,
      shot: null,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openRound(this.stage());
    return {
      ...this.taskOf(tasks[0]!),
      tasks,
      at: 0,
      photos: 0,
      found: [],
      clean: [],
      quick: 0,
      km: 0,
      score: 0,
      complete: false,
    };
  }
}
