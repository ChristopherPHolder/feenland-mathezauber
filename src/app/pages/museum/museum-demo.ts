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
import { demoFilm } from '../../shared/demo-film';
import { askText } from './museum-ask';
import { frameOf } from './museum-frame';
import {
  advance,
  answersOf,
  check,
  choose,
  current,
  mostSlots,
  type MuseumPlay,
  pick,
  startPlay,
} from './museum-game';
import { museumLayout, type Target } from './museum-layout';
import { type MuseumMessageKey, museumText } from './museum-messages';
import { MuseumScene } from './museum-scene';
import { MuseumSigns } from './museum-signs';
import type { FilmKind, MuseumTask } from './museum-stages';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: MuseumMessageKey;
  readonly ms: number;
  readonly play: MuseumPlay;
  /** Where the finger is. */
  readonly finger: Target | 'doors' | null;
  /** It carries what lay on the trolley. */
  readonly carries: boolean;
}

/** A hall like those of the levels, always the same one. */
export const DEMO_TASKS: Readonly<Record<FilmKind, MuseumTask>> = {
  gap: { kind: 'gap', row: ['pyramid', 'smartphone'], queue: ['castle'], years: false },
  whose: { kind: 'whose', people: ['stone', 'knight', 'today'], queue: ['shield', 'scooter'] },
  odd: { kind: 'odd', person: 'knight', things: ['visor', 'shield', 'tv', 'castle'], odd: ['tv'] },
  sort: { kind: 'sort', row: ['dino', 'train', 'castle', 'smartphone'] },
  years: { kind: 'gap', row: ['press', 'smartphone'], queue: ['balloon'], years: true },
  first: { kind: 'first', queue: ['radio'] },
  parade: { kind: 'parade', from: 'old', things: ['castle', 'smartphone', 'dino'] },
  job: { kind: 'job', jobs: ['call', 'light', 'air'], queue: ['lamp'] },
  dig: {
    kind: 'dig',
    layers: ['granny', 'knight', 'rome'],
    leads: ['teddy', null, 'amphora'],
    blank: [1],
    queue: ['shield'],
  },
  rope: { kind: 'rope', rope: [1600, 1700, 1800, 1900, 2000], queue: ['balloon'] },
  between: { kind: 'between', after: 'castle', before: 'train', things: ['smartphone', 'caravel', 'dino'] }, // prettier-ignore
  chest: { kind: 'chest', queue: ['radio'], chests: [['camera', 'radio', 'phone']] },
};

export function demoSteps(kind: FilmKind): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  const task = DEMO_TASKS[kind];
  let play = startPlay(task);
  const show = (
    caption: MuseumMessageKey,
    ms: number,
    finger: DemoStep['finger'] = null,
    carries = false,
  ) =>
    // prettier-ignore
    steps.push({ caption, ms, play, finger, carries });
  const guest: Target = { on: 'guest' };
  /** The finger takes the thing from the trolley to its place. */
  const brings = (caption: MuseumMessageKey, on: 'gap' | 'slot') => {
    const n = answersOf(play)[0]!;
    show(caption, 900, guest);
    show(caption, 1100, { on, n }, true);
    play = choose(play, n).play;
  };
  switch (kind) {
    case 'gap':
      show('capRolls', 1500);
      show('capThink', 2200);
      brings('capGap', 'gap');
      show('capSign', 2800);
      break;
    case 'years':
      show('capYear', 2000);
      show('capNumber', 2200);
      brings('capGap', 'gap');
      show('capUnwrap', 2800);
      break;
    case 'whose':
      show('capWhose', 2200);
      brings('capGive', 'slot');
      show('capRight', 1300);
      play = advance(play)!;
      show('capWhose', 1700);
      brings('capGive', 'slot');
      show('capRight', 2200);
      break;
    case 'first':
      show('capFirstYear', 2300);
      show('capFirst', 2600);
      brings('capGive', 'slot');
      show('capRight', 2600);
      break;
    case 'parade':
      for (const caption of ['capOldest', 'capNext'] as const) {
        show(caption, 2200);
        const n = answersOf(play)[0]!;
        show('capTap', 900, { on: 'slot', n });
        play = choose(play, n).play;
        show(caption === 'capOldest' ? 'capRight' : 'capOrder', 1600);
        play = advance(play) ?? play;
      }
      break;
    case 'job':
      show('capOld', 1800);
      show('capJob', 2600);
      brings('capGive', 'slot');
      show('capLight', 2800);
      break;
    case 'dig':
      show('capDug', 1800);
      show('capDeep', 2300);
      show('capLayer', 2300);
      brings('capGive', 'slot');
      show('capRight', 2800);
      break;
    case 'rope':
      show('capFirstYear', 2000);
      show('capKnots', 2600);
      brings('capGive', 'slot');
      show('capRight', 2600);
      break;
    case 'between': {
      show('capBoard', 2200);
      show('capMiddle', 2800);
      const n = answersOf(play)[0]!;
      show('capTap', 1000, { on: 'slot', n });
      play = choose(play, n).play;
      show('capRight', 3000);
      break;
    }
    case 'chest':
      show('capChest', 2000);
      show('capNewest', 2600);
      show('capFirst', 2600);
      brings('capGive', 'slot');
      show('capRight', 2600);
      break;
    case 'odd':
      show('capRoom', 2600);
      show('capOdd', 1900, { on: 'slot', n: answersOf(play)[0]! });
      play = choose(play, answersOf(play)[0]!).play;
      show('capNotYet', 3000);
      break;
    case 'sort':
      show('capSwapped', 2600);
      show('capSwap', 900, { on: 'slot', n: 1 });
      play = pick(play, 1);
      show('capSwap', 1300, { on: 'slot', n: 2 });
      play = pick(play, 2);
      show('capSwap', 1100);
      show('capOpen', 1300, 'doors');
      play = check(play).play;
      show('capOrder', 2800);
      break;
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The hall takes the upper part, the desk the lower one. */
export const SCENE_HIGH = 344;

const SUMMARY: Readonly<Record<FilmKind, MuseumMessageKey>> = {
  gap: 'filmGap',
  whose: 'filmWhose',
  odd: 'filmOdd',
  sort: 'filmSort',
  years: 'filmYears',
  first: 'filmFirst',
  parade: 'filmParade',
  job: 'filmJob',
  dig: 'filmDig',
  rope: 'filmRope',
  between: 'filmBetween',
  chest: 'filmChest',
};
/** Another film is another hall. */
const KINDS = Object.keys(SUMMARY);

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-museum-demo',
  imports: [FilmCaption, FilmControls, MuseumScene, MuseumSigns],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-museum-scene class="in-film" [frame]="frame()" [layout]="layout()" [carry]="carry()" />
        <app-museum-signs class="in-film" [frame]="frame()" [layout]="layout()" [carry]="carry()" />
        <div class="desk">
          <p class="sentence">{{ sentence() }}</p>
          @if (sorts()) {
            <span class="doors">{{ t('open') }}</span>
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
  styleUrl: './museum-demo.css',
})
export class MuseumDemo {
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
    const { play } = this.step();
    return frameOf(play, {
      number: KINDS.indexOf(this.kind()),
      mood: play.solved ? 'glad' : 'play',
    });
  });
  protected readonly sorts = computed(() => this.kind() === 'sort');
  protected readonly sentence = computed(() =>
    askText(this.i.locale(), this.step().play, (n) => this.i.format(n)),
  );

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly layout = computed(() =>
    museumLayout(STAGE.width, SCENE_HIGH, {
      kind: this.frame().kind,
      slots: this.frame().slots.length,
      most: mostSlots(DEMO_TASKS[this.kind()]),
      timed: false,
    }),
  );
  /** Where the finger points, in pixels of the film. */
  private readonly point = computed((): readonly [number, number] => {
    const { finger } = this.step();
    const { gaps, slots, guest } = this.layout();
    if (!finger) return [STAGE.width - 30, STAGE.height + 30];
    if (finger === 'doors') return [STAGE.width - 110, SCENE_HIGH + 40];
    if (finger.on === 'guest') return [guest.x, guest.y - guest.size * 0.45];
    if (finger.on === 'gap') return [gaps[finger.n]!.x, gaps[finger.n]!.y];
    const { x, y, size } = slots[finger.n]!;
    const field = this.layout().fields[finger.n];
    return field ? [field.x + field.w / 2, field.y + field.h * 0.6] : [x, y - size * 0.4];
  });
  protected readonly finger = computed(() => {
    const [x, y] = this.point();
    return `${x - 15}px ${y}px`;
  });
  protected readonly carry = computed(() => {
    const { carries, play } = this.step();
    const { guest } = this.frame();
    if (!carries || !guest || !current(play)) return null;
    const [x, y] = this.point();
    return { key: guest.key, x, y };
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
  protected t(key: MuseumMessageKey) {
    return museumText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
