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
import { TOY_NAMES } from '../../shared/toys/toy-names';
import { ToyPicture } from '../../shared/toys/toy-picture';
import { askText } from './xray-ask';
import { bodyOf } from './xray-bodies';
import { XrayDemo } from './xray-demo';
import type { Dot } from './xray-draw';
import { frameOf, LEAVES, LOOKS_AT, needsOf, PARTY } from './xray-frame';
import {
  cardsOf,
  choose,
  CLEAN_POINTS,
  guess,
  helpFor,
  isAnswer,
  isBlind,
  isClean,
  LIGHT_POINTS,
  lightSize,
  lightStart,
  type Outcome,
  parseXrayPace,
  partsOf,
  PATIENT_POINTS,
  sideAt,
  startPlay,
  starsFor,
  type Target,
  targetAt,
  taskSeconds,
  warmth,
  XRAY_PACES,
  type XrayPace,
  type XrayPlay,
} from './xray-game';
import { GUIDE_KEY, GUIDED_PATIENTS, IDLE_GUIDE } from './xray-guide';
import { inside, toScreen, toSheet, xrayLayout } from './xray-layout';
import { TOTAL_STAGES } from './xray-levels';
import { xrayText, type XrayMessageKey } from './xray-messages';
import { XRAY_MUSIC } from './xray-music';
import type { PartId, PatientId } from './xray-parts';
import { XrayPatient } from './xray-patient';
import { photoOf, XrayBone, XrayPicture } from './xray-picture';
import { XrayScene } from './xray-scene';
import { XrayScores } from './xray-scores';
import { XraySounds } from './xray-sounds';
import { openClinic, SIDED, xrayStage, xrayStages, type XrayTask } from './xray-stages';
import { PART_WORDS, PATIENT_NAMES } from './xray-words';
import type { XrayState } from './xray-world';

interface Said {
  readonly key: XrayMessageKey;
  readonly values?: Readonly<Record<string, string | number>>;
  /** Words from the table of parts: where something is. */
  readonly where?: PartId;
}
interface Round {
  /** A number of its own for every fresh patient. */
  readonly number: number;
  readonly tasks: readonly XrayTask[];
  readonly at: number;
  readonly play: XrayPlay;
  /** The child looks; the patient is well; it goes home; all of them are well. */
  readonly phase: 'play' | 'done' | 'turn' | 'party';
  /** Where the light is, on the patient's sheet. */
  readonly light: Dot;
  /** What was said last. */
  readonly said: Said | null;
  /** A part that was tapped by mistake: it is red for a moment. */
  readonly wrong: PartId | null;
  /** The doctor sleeps: no bonus for this patient any more. */
  readonly late: boolean;
  /** For every patient so far: right at the first go, and without help? */
  readonly clean: readonly boolean[];
  /** So many were helped while the light was bright. */
  readonly bright: number;
  readonly score: number;
  readonly complete: boolean;
}

const PACE_KEY = 'feenland.xray-pace.v1';
const BANNER_TIME = 1500;
/** The band speeds up for the last seconds before the doctor has to rest (at most a third). */
const HURRY_SECONDS = 8;
/** How long something is said over a question that has to be read again. */
const SAYS = 3600;
const WRONG_TIME = 1400;
/** A finger that moves this far (pixels) moves the light; one that does not is a tap. */
const DRAGS = 9;
/** From one press of an arrow key to the next, on the sheet. */
const KEY_STEP = 7;

let numbers = 0;

@Component({
  selector: 'app-xray',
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
    ToyPicture,
    XrayBone,
    XrayDemo,
    XrayPatient,
    XrayPicture,
    XrayScene,
  ],
  providers: [XraySounds, GameMusic],
  templateUrl: './xray.html',
  styleUrls: ['./xray.css', './xray-play.css', './xray-desk.css', './xray-motion.css'],
  host: { '(document:keydown)': 'onKey($event)' },
})
export class XrayClinic {
  /** Patients helped one after the other in bright light make the bonus grow. */
  protected readonly chain = new TimeChain();
  protected readonly clockBase = LIGHT_POINTS;
  protected readonly i = inject(LocaleService);
  private readonly p = inject(ProgressService);
  protected readonly sounds = inject(XraySounds);
  private readonly music = inject(GameMusic);
  protected readonly scores = inject(XrayScores);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);

  protected readonly total = TOTAL_STAGES;
  protected readonly starSlots = [1, 2, 3];
  protected readonly photoOf = photoOf;
  protected readonly stage = computed(() => xrayStage(this.params()?.get('id')) ?? xrayStages[0]!);
  /** The number in the level's id. Its words and its photo go by it. */
  protected readonly number = computed(() => this.stage().stage);
  /** Where it stands in the row of levels. */
  protected readonly position = computed(() => xrayStages.indexOf(this.stage()) + 1);
  protected readonly levelId = computed(() => `xray-${this.number()}`);
  protected readonly levelLinks = xrayStages.map(({ stage }, n) => ({
    stage,
    position: n + 1,
    route: ['/adventure', `xray-${stage}`],
  }));
  protected readonly nextLink = computed(() => this.levelLinks[this.position()]?.route ?? null);

  protected readonly film = computed(() => this.stage().film);
  protected readonly round = linkedSignal<Round>(() => this.fresh());
  protected readonly started = linkedSignal<boolean>(() => {
    this.stage();
    return false;
  });
  protected readonly pace = saved(PACE_KEY, parseXrayPace, { format: 'text' });
  protected readonly timed = computed(() => this.pace() !== 'off');
  private readonly clock = countdown(() => this.rests());
  protected readonly secondsLeft = this.clock.secondsLeft;
  protected readonly timeShare = this.clock.share;
  protected readonly banner = signal<XrayMessageKey | null>(null);
  protected readonly newBest = signal(false);
  protected readonly newOne = signal(false);

  protected readonly coachOpen = signal(false);
  /** For the first patients on a device a finger shows how the light is moved. */
  private readonly guide = guideCounter(GUIDE_KEY);
  private readonly learning = signal(this.guide.count() < GUIDED_PATIENTS);
  /** The child has moved the light in this round. */
  private readonly moved = signal(false);
  /** The child has waited a while without a move. */
  private readonly idle = signal(false);

  protected readonly play = computed(() => this.round().play);
  protected readonly task = computed(() => this.play().task);
  private readonly toys = computed(() => TOY_NAMES[this.i.locale()]);
  private readonly words = computed(() => PART_WORDS[this.i.locale()]);
  private readonly names = computed(() => PATIENT_NAMES[this.i.locale()]);
  protected readonly locked = computed(() => this.round().phase !== 'play');
  protected readonly stars = computed((): 1 | 2 | 3 =>
    this.round().clean.length ? starsFor(this.round().clean) : 1,
  );
  /** In some levels there are cards or a picture on the desk: there it is always high enough for them. */
  protected readonly tall = computed(() =>
    this.stage().tasks.some((task) => 'cards' in task || task.kind === 'same'),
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

  /** The patients of the round. */
  protected readonly beads = computed(() => {
    const { tasks, at, phase } = this.round();
    const done = phase === 'play' ? at : at + 1;
    return tasks.map((_, n) => ({ done: n < done, now: n === done }));
  });

  // ---- The scene and what lies over it -------------------------------------------------------

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  /** The scene's size in pixels; 0 until measured, which lays it out at the default size. */
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly showsTrack = computed(() => this.timed() && this.round().phase !== 'party');
  /** On a phone held sideways the time track runs in the bar on top, and the patient has its room. */
  protected readonly tracked = computed(() => {
    const { width, height } = this.size();
    const view = this.host.nativeElement.ownerDocument.defaultView;
    const sideways = !!width && width > height && !!view && view.innerHeight <= 520;
    return this.timed() && !(sideways && view.innerWidth > view.innerHeight);
  });
  /** How awake the doctor is: 1 without a clock, and 0 when it had to rest. */
  private readonly awake = computed(() =>
    !this.timed() ? 1 : this.round().late ? 0 : this.clock.total() ? this.timeShare() : 1,
  );
  protected readonly frame = computed(() => {
    const { number, play, phase, light, wrong, late, tasks } = this.round();
    const { kind } = play.task;
    return frameOf(play, {
      number,
      // A resting doctor only shows what was tapped by mistake.
      light: { at: isBlind(play.task) && !wrong ? lightStart(play.task) : light, r: lightSize(play.task, this.awake()) }, // prettier-ignore
      warm: play.helped && (kind === 'things' || kind === 'crack') ? warmth(play, light) : null,
      wrong,
      tired: late,
      sleepy: phase === 'play' || late ? 1 - this.awake() : 0,
      mood:
        phase === 'done' ? 'glad' : phase === 'turn' ? 'leaves' : phase === 'party' ? 'party' : 'play', // prettier-ignore
      guests: phase === 'party' ? [...new Set(tasks.map(({ patient }) => patient))].slice(-4) : [],
    });
  });
  protected readonly layout = computed(() =>
    xrayLayout(this.size().width, this.size().height, needsOf(this.frame(), this.tracked())),
  );
  protected readonly view = computed<XrayState>(() => {
    const { near, mood, tired, sleepy, light } = this.frame();
    return { near, mood, tired, sleepy, light, timed: this.tracked() };
  });
  protected readonly loadWorld = earlyWorld<XrayState>(() =>
    import('./xray-world').then((m) => m.XrayWorld),
  );

  /**
   * Whoever plays with the keys goes from place to place: the light comes along, and Enter taps.
   * Fingers and mice never meet these buttons.
   */
  protected readonly spots = computed(() => {
    const { task, out } = this.play();
    const at = this.layout();
    const spot = (key: string, place: Dot, target: Target, label: string) => {
      const [x, y] = toScreen(at, place);
      return { key, place, target, label, x, y };
    };
    if (task.kind === 'things')
      return task.things.flatMap(({ toy, at: place }, n) =>
        out.has(n)
          ? []
          : [spot(toy, place, { on: 'thing', n }, this.t('thing', { name: this.toys()[toy] }))],
      );
    if (task.kind === 'cast')
      return task.casts.map((n, i) => {
        const { at: place } = bodyOf(task.patient).cracks[n]!;
        return spot(`cast ${n}`, place, { on: 'cast', n }, this.t('castSpot', { n: i + 1 }));
      });
    if (task.kind === 'side')
      return SIDED.flatMap((part) => {
        const { hits } = bodyOf(task.patient).bones.find(({ id }) => id === part)!;
        const [x, y] = hits[Math.floor(hits.length / 4)]!;
        const { name } = this.words()[part];
        // Where it is in the picture, and not whose left that is.
        return [Math.min(x, 120 - x), Math.max(x, 120 - x)].map(
          (at, n) =>
          spot(`${part} ${n ? 'high' : 'low'}`, [at, y], { on: 'part', part, side: sideAt(at, task.behind) }, this.t(n ? 'spotRight' : 'spotLeft', { name })), // prettier-ignore
        );
      });
    const parts = partsOf(task).map(({ id, hits }) => {
      const [x, y] = hits[Math.floor(hits.length / 2)]!;
      return spot(id, [x, y], { on: 'part', part: id }, this.words()[id].name);
    });
    if (task.kind === 'crack') {
      const { at: place } = bodyOf(task.patient).cracks[task.crack]!;
      parts.push(spot('crack', place, { on: 'crack' }, this.t('crack')));
    }
    return parts.sort((one, other) => one.y - other.y);
  });

  /** The cards: animals, things or bones. */
  protected readonly cards = computed(() => {
    const { task, struck, solved } = this.play();
    return cardsOf(task).map((id) => {
      const gone = struck.includes(id);
      const name = this.cardName(task, id);
      return {
        id,
        gone,
        right: solved && isAnswer(task, id),
        animal: task.kind === 'who' ? (id as PatientId) : null,
        toy: task.kind === 'shadow' ? (id as ToyId) : null,
        bone: task.kind === 'gap' ? { patient: task.patient, part: id as PartId } : null,
        // What a thing or a bone is called is told when the right one is found.
        name: task.kind === 'who' ? name : '',
        label: this.t(gone ? 'cardGone' : 'card', { name }),
      };
    });
  });
  private cardName({ kind }: XrayTask, id: string): string {
    if (kind === 'shadow') return this.toys()[id as ToyId];
    return kind === 'gap' ? this.words()[id as PartId].name : this.names()[id as PatientId][0];
  }
  protected readonly cardsLabel = computed(() => {
    const { kind } = this.task();
    return this.t(kind === 'shadow' ? 'askShadow' : kind === 'gap' ? 'askGap' : 'cardsLabel');
  });
  /** same: the bones of the child, and what they are called. */
  protected readonly mine = computed(() => {
    const task = this.task();
    if (task.kind !== 'same') return null;
    const name = task.mine.map((part) => this.words()[part].name).join(', ');
    return { parts: task.mine, label: this.t('mine', { name }) };
  });
  protected readonly whole = { patient: 'child' } as const;
  /** things: what is out already, and how many are still inside. */
  protected readonly tray = computed(() => {
    const { task, out } = this.play();
    if (task.kind !== 'things') return [];
    const found = [...out].map((n) => task.things[n]!.toy);
    const many = task.things.filter(({ food }) => !food).length;
    return Array.from({ length: many }, (_, n) => ({
      n,
      toy: found[n] ?? null,
      name: found[n] ? this.toys()[found[n]] : '',
    }));
  });
  /** What was tapped already, with its name: that is how the names are learnt. */
  protected readonly notes = computed(() => {
    const { task, tried, step } = this.play();
    const { phase } = this.round();
    if (task.kind === 'things' || cardsOf(task).length) return [];
    const note = (part: PartId, right: boolean) => ({
      part,
      right,
      name: this.words()[part].name,
    });
    const right =
      task.kind === 'way'
        ? task.stations.slice(0, step)
        : 'part' in task && phase !== 'play'
          ? [task.part]
          : [];
    return [...right.map((part) => note(part, true)), ...tried.map((part) => note(part, false))];
  });
  /** The first time, or as long as nothing happened: what to do with the light. */
  protected readonly how = computed(() => {
    const { task } = this.play();
    if (task.kind === 'things' || this.notes().length || this.locked()) return null;
    return this.t(isBlind(task) ? 'howBlind' : 'how');
  });

  /** The finger that shows how: from the light to the patient and back. */
  protected readonly shows = computed(() => {
    const { at, phase, light } = this.round();
    if (at || phase !== 'play' || !this.learning() || this.moved() || isBlind(this.task())) return null; // prettier-ignore
    const from = toScreen(this.layout(), light);
    const to = toScreen(this.layout(), [60, 66]);
    return { x: from[0], y: from[1], dx: to[0] - from[0], dy: to[1] - from[1] };
  });

  protected readonly reward = computed(() => {
    const { phase, complete, clean } = this.round();
    if (phase !== 'party' || complete) return null;
    const stars = this.stars();
    const cheer = `rewardStars${stars}` as XrayMessageKey;
    return { stars, cheer: this.t(cheer), points: this.t('rewardPatients', { n: clean.length }) };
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
  private wrongTimer?: ReturnType<typeof setTimeout>;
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
        if (level === 0) this.music.play(XRAY_MUSIC, 0);
        else if (level !== null) this.music.intensity(level);
      });
    });
    // Only the child's own looking counts: the doctor waits while a patient goes home.
    effect(() => {
      const waits = this.round().phase !== 'play';
      untracked(() => (waits ? this.clock.hold('turn') : this.clock.release('turn')));
    });
    // The patient follows the scene's size, like the camera does.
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

  protected t(key: XrayMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return xrayText(this.i.locale(), key, values);
  }
  protected levelKey(stage: number) {
    return `xray${stage}` as MessageKey;
  }
  protected tipKey(stage: number) {
    return `tip${stage}` as XrayMessageKey;
  }
  protected photoName(stage: number) {
    const { patient, part } = photoOf(stage);
    return part ? this.words()[part].name : this.names()[patient][0];
  }
  protected tells(stage: number) {
    return this.t(`tells${stage}` as XrayMessageKey);
  }
  protected readonly paceOptions = computed(() =>
    XRAY_PACES.map(({ id, label }) => ({
      id,
      title: this.t(label),
      detail:
        id === 'off'
          ? this.t('paceUnlimited')
          : this.t('paceSeconds', { n: taskSeconds(id, this.round().tasks[0]!) }),
    })),
  );

  protected selectPace(pace: XrayPace) {
    this.pace.set(pace);
    if (this.started() && pace === 'off') {
      this.clock.clear();
      // What was said about the rest does not count any more.
      if (this.round().late) this.patch({ late: false, said: null });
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
    this.moved.set(false);
    this.started.set(true);
    this.music.play(XRAY_MUSIC, 1);
    this.sounds.play('start');
    this.search();
    this.focus('.glass');
  }

  // ---- The light under a finger or a mouse ---------------------------------------------------------

  private drag: { id: number; from: Dot; grab: Dot; moves: boolean; touch: boolean } | null = null;

  private at(event: PointerEvent): Dot {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    return toSheet(this.layout(), [event.clientX - box.left, event.clientY - box.top]);
  }
  protected down(event: PointerEvent) {
    if (this.locked() || this.drag || event.button > 0) return;
    const place = this.at(event);
    const { light } = this.round();
    const touch = event.pointerType !== 'mouse';
    if (isBlind(this.task())) {
      // There is no light to move: a tap is a tap.
      this.drag = { id: event.pointerId, from: [event.clientX, event.clientY], grab: [0, 0], moves: false, touch }; // prettier-ignore
      return;
    }
    const within = Math.hypot(place[0] - light[0], place[1] - light[1]) <= this.frame().light.r + 2;
    // A finger beside the light calls it; one in the light takes it along.
    if (!within) this.shine(place);
    const grab: Dot = within ? [light[0] - place[0], light[1] - place[1]] : [0, 0];
    this.drag = { id: event.pointerId, from: [event.clientX, event.clientY], grab, moves: !within, touch }; // prettier-ignore
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }
  protected move(event: PointerEvent) {
    if (this.locked() || isBlind(this.task())) return;
    const { drag } = this;
    if (!drag) {
      if (event.pointerType === 'mouse') this.shine(this.at(event));
      return;
    }
    if (drag.id !== event.pointerId) return;
    if (!drag.moves) {
      const [x, y] = drag.from;
      if (Math.hypot(event.clientX - x, event.clientY - y) < DRAGS) return;
      drag.moves = true;
    }
    // The hand must not cover what the light shows: under a finger it slides up a little.
    const above = drag.touch ? -this.frame().light.r * 0.8 : 0;
    drag.grab = [drag.grab[0] * 0.86, drag.grab[1] * 0.86 + above * 0.14];
    const [x, y] = this.at(event);
    this.shine([x + drag.grab[0], y + drag.grab[1]]);
  }
  protected up(event: PointerEvent) {
    const { drag } = this;
    if (!drag || drag.id !== event.pointerId) return;
    this.drag = null;
    if (drag.moves || this.locked()) return;
    this.tapAt(this.at(event));
  }
  protected lost(event: PointerEvent) {
    if (this.drag?.id === event.pointerId) this.drag = null;
  }
  protected shine(to: Dot) {
    if (this.locked() || isBlind(this.task())) return;
    this.moved.set(true);
    this.armIdle();
    this.patch({ light: inside(this.layout(), to) });
  }
  private tapAt(place: Dot) {
    this.armIdle();
    const target = targetAt(this.play(), place);
    if (isBlind(this.task())) this.patch({ light: place });
    if (target) return this.tap(target);
    this.sounds.play('nothing');
  }

  // ---- What a tap brings ---------------------------------------------------------------------------------

  protected tap(target: Target) {
    if (this.locked()) return;
    this.armIdle();
    this.took(choose(this.play(), target), target);
  }
  protected pick(card: string) {
    if (this.locked()) return;
    this.armIdle();
    const out = guess(this.play(), card);
    if (out.result === 'none') return;
    if (out.result === 'solved') return this.took(out);
    this.sounds.play('miss');
    this.patch({ play: out.play });
    this.say(this.missedCard(out.play.task, card));
  }
  private missedCard({ kind }: XrayTask, card: string): Said {
    if (kind === 'shadow')
      return { key: 'missShadow', values: { name: this.toys()[card as ToyId] } };
    if (kind === 'who')
      return { key: 'missWho', values: { the: this.names()[card as PatientId][1] } };
    const { the, many } = this.words()[card as PartId];
    return { key: many ? 'missParts' : 'missPart', values: { the } };
  }
  private took({ play, result }: Outcome, target?: Target) {
    const { task } = play;
    const part = target?.on === 'part' ? target.part : null;
    const the = part ? this.words()[part].the : '';
    const many = !!part && !!this.words()[part].many;
    const thing = target?.on === 'thing' && task.kind === 'things' ? task.things[target.n]! : null;
    const name = thing ? this.toys()[thing.toy] : '';
    switch (result) {
      case 'none':
        return;
      case 'solved':
        return this.solved(play, thing ? { key: 'rightThing', values: { name } } : this.praise(play)); // prettier-ignore
      case 'found':
        this.sounds.play('found', thing ? play.out.size : play.step);
        this.patch({ play });
        return this.say(thing ? { key: 'rightThing', values: { name } } : { key: 'foundPart', values: { the } }, 1700); // prettier-ignore
      case 'known':
        this.sounds.play('nothing');
        return this.say({ key: 'missKnown' });
      case 'food':
        return this.missed(play, { key: 'missFood', values: { name } });
      case 'healthy':
        return this.missed(play, { key: 'missBone' }, part);
      case 'later':
        return this.missed(play, { key: 'missLater' }, part);
      case 'wrongWay': {
        const air = task.kind === 'way' && task.way === 'air';
        return this.missed(play, { key: air ? 'missAir' : 'missFoodWay', values: { the } }, part);
      }
      case 'cracked':
        return this.missed(play, { key: 'missCast' });
      case 'otherSide':
        return this.missed(play, { key: 'missSide' });
      case 'other':
        return this.missed(play, { key: many ? 'missParts' : 'missPart', values: { the } }, part);
    }
  }
  private praise({ task }: XrayPlay): Said {
    switch (task.kind) {
      case 'crack':
        return { key: 'rightCrack' };
      case 'who':
        return { key: 'rightWho', values: { the: this.names()[task.patient][1] } };
      case 'way':
        return { key: task.way === 'air' ? 'rightAir' : 'rightFood' };
      case 'shadow':
        return { key: 'rightThing', values: { name: this.toys()[task.things[0]!.toy] } };
      case 'cast':
        return { key: 'rightCast' };
      case 'side':
        return { key: 'rightSide' };
      case 'part':
      case 'gap':
      case 'same':
      case 'does': {
        const { the, many } = this.words()[task.part];
        return { key: many ? 'rightParts' : 'rightPart', values: { the } };
      }
      default:
        return { key: 'doneBanner' };
    }
  }
  private missed(play: XrayPlay, said: Said, part: PartId | null = null) {
    this.sounds.play('miss');
    clearTimeout(this.wrongTimer);
    this.patch({ play, wrong: part });
    this.wrongTimer = setTimeout(() => this.patch({ wrong: null }), WRONG_TIME);
    this.say(said);
  }
  /** The patient is well: a moment to look at it, and then the next one. */
  private solved(play: XrayPlay, said: Said) {
    const { late, score, bright, clean } = this.round();
    const right = isClean(play);
    const inTime = this.timed() && this.clock.total() > 0 && !late;
    const extra = this.timed() ? this.chain.add(inTime) : 0;
    this.clock.stop();
    this.rest();
    clearTimeout(this.sayTimer);
    clearTimeout(this.wrongTimer);
    this.sounds.play(play.task.kind === 'crack' ? 'plaster' : 'right', clean.length);
    if (this.guide.add() >= GUIDED_PATIENTS) this.learning.set(false);
    this.patch({
      play,
      said,
      wrong: null,
      phase: 'done',
      clean: [...clean, right],
      bright: bright + (inTime ? 1 : 0),
      score: score + PATIENT_POINTS + (right ? CLEAN_POINTS : 0) + (inTime ? LIGHT_POINTS : 0) + extra, // prettier-ignore
    });
    this.showBanner(inTime ? 'goodBanner' : 'doneBanner');
    if (inTime) this.sounds.play('bright', 0, 0.7);
    this.later(LOOKS_AT + (play.task.kind === 'way' ? 0.8 : 0), () => this.next());
  }
  private next() {
    const { at, tasks } = this.round();
    const task = tasks[at + 1];
    if (!task) return this.party();
    this.sounds.play('next');
    this.patch({ phase: 'turn' });
    this.later(LEAVES, () => {
      this.patch({ at: at + 1, ...this.opened(task) });
      this.search();
    });
  }

  // ---- Help and the tired doctor ----------------------------------------------------------------------

  protected ask() {
    if (this.locked()) return;
    this.sounds.play('help');
    this.armIdle();
    const play = helpFor(this.play());
    const { task, step } = play;
    this.patch({ play });
    switch (task.kind) {
      case 'things':
      case 'crack':
        return this.say({ key: 'helpWarm' }, 6000);
      case 'who':
        return this.say({ key: 'helpWho' }, 6000);
      case 'shadow':
        return this.say({ key: 'helpShadow' }, 6000);
      case 'gap':
        return this.say({ key: 'helpGap' }, 6000);
      case 'cast':
        return this.say({ key: 'helpCast' }, 6000);
      case 'side':
        return this.say({ key: 'helpSide' }, 6000);
      default: {
        const where = task.kind === 'way' ? task.stations[step]! : task.part;
        return this.say({ key: 'ask', where }, 7000);
      }
    }
  }
  /** The time is up: the doctor has to rest, and the light stays small. */
  private rests() {
    this.chain.add(false);
    this.sounds.play('yawn');
    this.showBanner('lateBanner');
    this.patch({ late: true });
    this.say({ key: 'late' });
  }

  /** The end: all patients come back once more; then the finish card comes. */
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

  /** Keys: the arrows move the light, and Enter taps in the middle of it. */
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
    const { key } = event;
    const { phase, light } = this.round();
    if (target?.closest('button:not(.spot), a')) return;
    if (key === 'Enter' && !event.repeat) {
      if (phase === 'party') return this.finish();
      if (phase === 'play' && !target?.closest('button')) {
        event.preventDefault();
        if (!isBlind(this.task())) this.tapAt(light);
      }
      return;
    }
    const by: Dot | undefined = (
      {
        ArrowLeft: [-KEY_STEP, 0],
        ArrowRight: [KEY_STEP, 0],
        ArrowUp: [0, -KEY_STEP],
        ArrowDown: [0, KEY_STEP],
      } as Readonly<Record<string, Dot>>
    )[key];
    if (!by || phase !== 'play') return;
    event.preventDefault();
    this.shine([light[0] + by[0], light[1] + by[1]]);
  }

  // ---- Status and help text ---------------------------------------------------------------------

  protected readonly statusText = computed(() => {
    const { phase, said } = this.round();
    if (phase === 'party') return this.t('statusParty');
    if (said) return said.where ? this.words()[said.where].where : this.t(said.key, said.values);
    return askText(this.i.locale(), this.play());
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
    const title: XrayMessageKey = stars === 3 ? 'perfectRound' : 'allDone';
    const help: XrayMessageKey = stars === 3 ? 'threeStars' : stars === 2 ? 'twoStars' : 'oneStar';
    return { clean: `${clean.filter(Boolean).length}/${clean.length}`, title, help };
  });
  /** The photo of every level, or its empty frame. */
  protected readonly album = computed(() => {
    const found = this.scores.found();
    return this.levelLinks.map(({ stage, position }) => {
      const mine = found.includes(`xray-${stage}`);
      const values = { n: position, name: this.photoName(stage) };
      return { stage, position, mine, label: this.t(mine ? 'albumMine' : 'albumFree', values) };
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
    // The place that was tapped with the keys has gone home with its patient.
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

  /** Opens "how to play". The doctor waits while the film is open. */
  protected openCoach() {
    if (!this.started() || this.coachOpen()) return;
    this.rest();
    this.drag = null;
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

  private showBanner(key: XrayMessageKey) {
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
    clearTimeout(this.wrongTimer);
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

  private opened(task: XrayTask) {
    return {
      number: ++numbers,
      play: startPlay(task),
      phase: 'play',
      light: lightStart(task),
      said: null,
      wrong: null,
      late: false,
    } as const satisfies Partial<Round>;
  }
  private fresh(): Round {
    const tasks = openClinic(this.stage(), Math.random);
    return {
      ...this.opened(tasks[0]!),
      tasks,
      at: 0,
      clean: [],
      bright: 0,
      score: 0,
      complete: false,
    };
  }
}
