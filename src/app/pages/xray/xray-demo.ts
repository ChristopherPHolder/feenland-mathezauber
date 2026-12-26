import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FilmCaption, FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { seeded } from '../../core/random';
import { demoFilm } from '../../shared/demo-film';
import type { ToyId } from '../../shared/toys/toy-list';
import { ToyPicture } from '../../shared/toys/toy-picture';
import { askText } from './xray-ask';
import { bodyOf } from './xray-bodies';
import type { Dot } from './xray-draw';
import { frameOf, needsOf } from './xray-frame';
import {
  cardsOf,
  choose,
  goals,
  guess,
  isAnswer,
  lightSize,
  lightStart,
  startPlay,
  type Target,
  targetAt,
  type XrayPlay,
} from './xray-game';
import { toScreen, xrayLayout } from './xray-layout';
import { xrayText, type XrayMessageKey } from './xray-messages';
import type { PartId, PatientId } from './xray-parts';
import { XrayPatient } from './xray-patient';
import { XrayBone, XrayPicture } from './xray-picture';
import { XrayScene } from './xray-scene';
import { type FilmKind, openClinic, type TaskSpec, type XrayTask } from './xray-stages';
import { PATIENT_NAMES } from './xray-words';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: XrayMessageKey;
  readonly ms: number;
  readonly play: XrayPlay;
  readonly light: Dot;
  /** The finger holds the light, taps in it, or is on a card. */
  readonly finger: Dot | 'card' | null;
}

const TASKS: Readonly<Record<FilmKind, TaskSpec>> = {
  things: { kind: 'things', many: 1 },
  food: { kind: 'things', many: 1, food: 1 },
  part: { kind: 'part', from: 'firstBones' },
  crack: { kind: 'crack' },
  who: { kind: 'who', cards: 3 },
  way: { kind: 'way', way: 'food' },
  does: { kind: 'does', from: 'organJobs' },
  shadow: { kind: 'shadow', cards: 3 },
  cast: { kind: 'cast', casts: 3 },
  gap: { kind: 'gap', cards: 3, outline: true },
  side: { kind: 'side' },
  same: { kind: 'same', limbs: true },
  blind: { kind: 'part', from: 'blindOrgans', blind: true },
};
/** Which one it has to be, where the film talks about it. */
const WANTS: Partial<Record<FilmKind, (task: XrayTask) => boolean>> = {
  who: ({ patient }) => patient === 'elephant',
  gap: ({ patient, ...task }) => patient === 'child' && 'part' in task && task.part === 'hand',
  cast: ({ patient }) => patient === 'dog',
  side: (task) => task.kind === 'side' && task.part === 'hand' && task.side === 'left',
  same: ({ patient, ...task }) => patient === 'dog' && 'part' in task && task.part === 'frontLeg',
  blind: (task) => 'part' in task && task.part === 'heart',
};
/** A patient like those of the levels, always the same one. */
export function demoTask(kind: FilmKind): XrayTask {
  for (let seed = 7; ; seed++) {
    const [task] = openClinic({ tasks: [TASKS[kind]] }, seeded(seed));
    if (WANTS[kind]?.(task!) ?? true) return task!;
  }
}
/** Where the light looks at the elephant: the head, the back and a leg. */
const LOOKS: readonly Dot[] = [
  [92, 44],
  [56, 46],
  [40, 84],
  [90, 60],
];

export function demoSteps(kind: FilmKind): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  const task = demoTask(kind);
  let play = startPlay(task);
  let light = lightStart(task);
  const show = (caption: XrayMessageKey, ms: number, finger: DemoStep['finger'] = null) =>
    steps.push({ caption, ms, play, light, finger });
  /** The finger takes the light there. */
  const slides = (caption: XrayMessageKey, to: Dot, ms = 1100) => {
    light = to;
    show(caption, ms, to);
  };
  const taps = (caption: XrayMessageKey, at: Dot, after: XrayMessageKey, ms: number) => {
    show(caption, 900, at);
    const target: Target | null = targetAt(play, at);
    if (target) play = choose(play, target).play;
    show(after, ms, play.solved ? null : at);
  };
  /** The finger is on the right card, and then it was right. */
  const picks = (after: XrayMessageKey) => {
    show('capCard', 1500, 'card');
    play = guess(
      play,
      cardsOf(task).find((card) => isAnswer(task, card))!,
    ).play;
    show(after, 2600);
  };
  const [goal] = goals(play);
  switch (kind) {
    case 'things':
      show('capSlide', 900, light);
      slides('capSlide', [44, 40]);
      slides('capThere', goal!, 1500);
      taps('capTap', goal!, 'capOut', 2400);
      break;
    case 'food': {
      const food = task.kind === 'things' ? task.things.find((one) => one.food)! : null;
      show('capSlide', 900, light);
      slides('capFood', food!.at, 2100);
      slides('capThere', goal!, 1500);
      taps('capTap', goal!, 'capOut', 2400);
      break;
    }
    case 'part':
    case 'does':
      show('capAsk', 2600);
      slides('capSlide', [56, 44], 1200);
      slides('capSlide', goal!, 1300);
      taps('capPart', goal!, 'capYes', 2600);
      break;
    case 'crack': {
      const [one, other] = bodyOf(task.patient).cracks.filter(({ at }) => at !== goal);
      show('capSlide', 900, light);
      slides('capSlide', one?.at ?? [60, 30]);
      slides('capSlide', other?.at ?? [60, 60]);
      slides('capCrack', goal!, 1600);
      taps('capTap', goal!, 'capPlaster', 2400);
      break;
    }
    case 'who':
      show('capScreen', 1500, light);
      for (const look of LOOKS) slides('capScreen', look);
      picks('capWho');
      break;
    case 'shadow':
      show('capSlide', 900, light);
      slides('capSlide', [44, 40]);
      slides('capShadow', goal!, 2200);
      picks('capOut');
      break;
    case 'cast': {
      const { casts, healed } = task as Extract<XrayTask, { kind: 'cast' }>;
      const { cracks } = bodyOf(task.patient);
      show('capUnder', 1300, light);
      for (const n of casts.filter((one) => one !== healed))
        slides('capStill', cracks[n]!.at, 1700);
      slides('capHealed', goal!, 1900);
      taps('capHealed', goal!, 'capOff', 2600);
      break;
    }
    case 'gap':
      show('capSlide', 900, light);
      slides('capSlide', [58, 54]);
      slides('capMissing', goal!, 2000);
      picks('capFits');
      break;
    case 'side':
      show('capAsk', 2400);
      slides('capFaces', [60, 26], 2200);
      slides('capOther', goal!, 1800);
      taps('capPart', goal!, 'capYes', 2600);
      break;
    case 'same':
      show('capMine', 2600);
      slides('capSlide', [56, 60], 1300);
      slides('capSlide', goals(play)[4]!, 1300);
      taps('capPart', goals(play)[4]!, 'capSame', 2800);
      break;
    case 'blind':
      show('capAsk', 2200);
      show('capBlind', 1900);
      taps('capKnow', goal!, 'capYes', 3000);
      break;
    case 'way': {
      const captions: readonly XrayMessageKey[] = ['capFirst', 'capThen', 'capMore'];
      const { stations } = task as Extract<XrayTask, { kind: 'way' }>;
      stations.forEach((_, n) => {
        const spots = goals(play);
        const at = spots[Math.floor(spots.length / 2)]!;
        const caption = captions[Math.min(n, 2)]!;
        slides(caption, at, n < 2 ? 1200 : 800);
        const last = n === stations.length - 1;
        taps(caption, at, last ? 'capWay' : caption, last ? 3000 : 700);
      });
      break;
    }
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The patient takes the upper part, the desk the lower one. */
export const SCENE_HIGH = 300;

const SUMMARY: Readonly<Record<FilmKind, XrayMessageKey>> = {
  things: 'filmThings',
  food: 'filmFood',
  part: 'filmPart',
  crack: 'filmCrack',
  who: 'filmWho',
  way: 'filmWay',
  does: 'filmDoes',
  shadow: 'filmShadow',
  cast: 'filmCast',
  gap: 'filmGap',
  side: 'filmSide',
  same: 'filmSame',
  blind: 'filmBlind',
};
/** Another film is another patient. */
const KINDS = Object.keys(SUMMARY);

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-xray-demo',
  imports: [FilmCaption, FilmControls, ToyPicture, XrayBone, XrayPatient, XrayPicture, XrayScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-xray-scene [layout]="layout()" />
        <app-xray-patient [frame]="frame()" [layout]="layout()" />
        <div class="desk">
          @for (one of cards(); track one.id) {
            <div class="card" [class.right]="one.right" [style.left.px]="one.x">
              @if (one.animal; as animal) {
                <app-xray-picture [patient]="animal" />
                {{ one.name }}
              } @else if (one.toy; as toy) {
                <app-toy-picture [toy]="toy" />
              } @else if (one.bone; as bone) {
                <app-xray-bone [patient]="bone.patient" [part]="bone.part" />
              }
            </div>
          } @empty {
            <div class="says">
              @if (mine(); as mine) {
                <app-xray-picture patient="child" [photo]="whole" [lit]="mine" />
              }
              <p class="sentence">{{ sentence() }}</p>
            </div>
          }
        </div>
        <svg class="finger" viewBox="0 0 28 37" [style.translate]="finger()">
          <path
            d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
          />
        </svg>
      </div>
    </div>
    <div class="controls">
      <ui-film-caption
        class="caption"
        aria-hidden="true"
        [all]="captions()"
        [text]="t(step().caption)"
      />
      <ui-film-controls
        [count]="shot(steps().length - 1)"
        [current]="shot(shown())"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './xray-demo.css',
})
export class XrayDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<FilmKind>();

  protected readonly steps = computed(() => demoSteps(this.kind()));
  protected readonly summary = computed(() => SUMMARY[this.kind()]);
  protected readonly captions = computed(() => [
    ...new Set(this.steps().map(({ caption }) => this.t(caption))),
  ]);

  /** The device asks for less motion (the Settings switch is `MotionPreference`). */
  private readonly reduced = signal(false);
  protected readonly calm = computed(() => this.motion.calm() || this.reduced());
  private readonly player = demoFilm(() => this.steps().map((step) => step.ms), {
    autoplay: false,
  });
  /** Under calm motion the film is a row of stills: this is the one on screen. */
  private readonly still = signal(0);
  protected readonly playing = computed(() => !this.calm() && this.player.playing());
  protected readonly shown = computed(() =>
    Math.min(this.calm() ? this.still() : this.player.step(), this.steps().length - 1),
  );
  protected readonly step = computed(() => this.steps()[this.shown()]!);
  protected readonly frame = computed(() => {
    const { play, light } = this.step();
    return frameOf(play, {
      number: KINDS.indexOf(this.kind()),
      light: { at: light, r: lightSize(play.task, 1) },
      mood: play.solved ? 'glad' : 'play',
    });
  });
  protected readonly sentence = computed(() => askText(this.i.locale(), this.step().play));
  protected readonly cards = computed(() => {
    const { task, solved } = this.step().play;
    const cards = cardsOf(task);
    return cards.map((id, n) => ({
      id,
      animal: task.kind === 'who' ? (id as PatientId) : null,
      toy: task.kind === 'shadow' ? (id as ToyId) : null,
      bone: task.kind === 'gap' ? { patient: task.patient, part: id as PartId } : null,
      name: task.kind === 'who' ? PATIENT_NAMES[this.i.locale()][id as PatientId][0] : '',
      answer: isAnswer(task, id),
      right: solved && isAnswer(task, id),
      x: STAGE.width / 2 + (n - (cards.length - 1) / 2) * 140,
    }));
  });
  protected readonly whole = { patient: 'child' } as const;
  protected readonly mine = computed(() => {
    const { task } = this.step().play;
    return task.kind === 'same' ? task.mine : null;
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly layout = computed(() =>
    xrayLayout(STAGE.width, SCENE_HIGH, needsOf(this.frame(), false)),
  );
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const point = (x: number, y: number) => `${x - 15}px ${y}px`;
    if (!finger) return point(STAGE.width - 40, STAGE.height + 30);
    if (finger === 'card') {
      const card = this.cards().find(({ answer }) => answer)!;
      return point(card.x, SCENE_HIGH + 60);
    }
    const [x, y] = toScreen(this.layout(), finger);
    return point(x, y + 4);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: FilmKind | null = null;
    effect(() => {
      const kind = this.kind();
      if (seen !== null && seen !== kind) {
        this.still.set(0);
        untracked(() => {
          if (!this.calm()) this.player.replayFrom(0);
        });
      }
      seen = kind;
    });
    // Calm motion switched on while the film runs: it stops where it is, as a still.
    effect(() => {
      if (!this.calm()) return;
      untracked(() => {
        this.still.set(this.player.step());
        if (this.player.playing()) this.player.toggle();
      });
    });
    afterNextRender(() => {
      const element = this.film().nativeElement;
      const view = element.ownerDocument.defaultView;
      const query = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
      this.reduced.set(!!query?.matches);
      const onMotion = () => this.reduced.set(!!query?.matches);
      query?.addEventListener?.('change', onMotion);

      const measure = (width: number) => {
        if (width > 0) this.scale.set(width / STAGE.width);
      };
      measure(element.getBoundingClientRect().width);
      const sizes =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(([entry]) => measure(entry?.contentRect.width ?? 0));
      sizes?.observe(element);

      // Scrolled out of view the film holds, and plays on when it is back.
      let held = false;
      const views =
        typeof IntersectionObserver === 'undefined'
          ? undefined
          : new IntersectionObserver(([entry]) => {
              const visible = entry?.isIntersecting ?? true;
              if (!visible && this.player.playing()) {
                held = true;
                this.player.toggle();
              } else if (visible && held) {
                held = false;
                if (!this.calm()) this.player.play();
              }
            });
      views?.observe(this.host.nativeElement);

      if (!this.calm()) this.player.play();
      destroyRef.onDestroy(() => {
        query?.removeEventListener?.('change', onMotion);
        sizes?.disconnect();
        views?.disconnect();
      });
    });
  }

  /** What happens under one caption is one dot, however much happens. */
  protected shot(step: number) {
    const steps = this.steps();
    return steps.filter(({ caption }, n) => n && n <= step && caption !== steps[n - 1]!.caption)
      .length;
  }
  protected t(key: XrayMessageKey) {
    return xrayText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
