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
import { FlapPicture, NutPicture, NutsTurns, PartPicture } from './nuts-art';
import type { FrameRun, NutFrame } from './nuts-frame';
import {
  basketsOf,
  type Help,
  helpFor,
  inBag,
  isFixed,
  letGo,
  lineUp,
  type NutPlay,
  startPlay,
  touch,
} from './nuts-game';
import { landingOf, nutLayout, project, rollTime, spotOf } from './nuts-layout';
import type { Part, PartId, Parts, Way } from './nuts-machine';
import { nutsText, type NutsMessageKey } from './nuts-messages';
import { NutsScene } from './nuts-scene';
import {
  builds,
  EMPTY_TRAY,
  lines,
  NUT_KINDS,
  type NutFilm,
  type NutKind,
  type NutTask,
  type TaskKind,
  watches,
} from './nuts-stages';

/** Where the finger is: on a place, on a place at the bottom, on a part of the tray, on a nut of the bag, on
    the flap. */
type Finger =
  | { readonly place: number }
  | { readonly spot: number }
  | { readonly part: PartId }
  | { readonly nut: NutKind }
  | 'go';
/** One picture of a film. */
export interface DemoStep {
  readonly caption: NutsMessageKey;
  readonly ms: number;
  readonly play: NutPlay;
  readonly help: Help | null;
  readonly run: FrameRun | null;
  readonly mood: NutFrame['mood'];
  readonly hand: PartId | null;
  readonly finger?: Finger;
}

const PART_IDS: readonly PartId[] = ['board', 'switch', 'cross'];
const L = -1;
const R = 1;
const board = (way: Way): Part => ({ id: 'board', way });
const tips = (way: Way): Part => ({ id: 'switch', way });
const cross: Part = { id: 'cross', way: L };
const mushroom: Part = { id: 'mushroom', way: L };
const owl: Part = { id: 'owl', way: R };
const twin: Part = { id: 'twin', way: L };
const task = (
  kind: TaskKind,
  rows: number,
  parts: Parts,
  more: Partial<Omit<NutTask, 'kind' | 'rows' | 'parts'>> = {},
): NutTask => ({
  kind,
  rows,
  parts,
  tray: EMPTY_TRAY,
  nuts: ['hazel'],
  gold: 0,
  want: 0,
  turns: 0,
  baskets: [],
  shares: [],
  stays: false,
  ...more,
});
const turns = (count: number, ...kinds: readonly NutKind[]): readonly NutKind[] =>
  Array.from({ length: count }, (_, n) => kinds[n % kinds.length]!);
/** The small machines of the films. Each film plays the game itself on one of them. */
const TASKS: Readonly<Record<NutFilm, NutTask>> = {
  catch: task('catch', 3, [board(R), board(R), board(L), board(L), board(R), board(L)]),
  cross: task('catch', 3, [board(R), board(L), cross, board(R), board(L), cross]),
  lead: task('lead', 2, [null, null, null], {
    tray: { ...EMPTY_TRAY, board: 2 },
    baskets: [null, 'acorn', null],
    nuts: ['acorn'],
  }),
  switch: task('catch', 2, [tips(L), board(L), board(R)]),
  sort: task('sort', 2, [null, board(L), board(R)], {
    tray: { ...EMPTY_TRAY, switch: 1 },
    nuts: turns(4, 'hazel', 'walnut'),
    baskets: ['hazel', null, 'walnut'],
  }),
  count: task('count', 2, [tips(L), board(L), tips(L)], { nuts: turns(4, 'walnut'), want: 2 }),
  share: task('share', 2, [null, board(L), null], {
    tray: { ...EMPTY_TRAY, switch: 2 },
    nuts: turns(4, 'acorn'),
    shares: [2, 1, 1],
  }),
  mushroom: task('catch', 3, [board(R), board(L), mushroom, board(R), board(R), board(L)]),
  owl: task('lead', 3, [null, owl, null, null, null, null], {
    tray: { ...EMPTY_TRAY, board: 3 },
    baskets: [null, 'acorn', null, null],
    nuts: ['acorn'],
  }),
  fix: task('fix', 3, [board(L), board(L), board(R), board(L), board(L), board(L)], {
    turns: 1,
    baskets: [null, null, 'hazel', null],
  }),
  twins: task('catch', 3, [tips(L), twin, twin, board(L), board(L), board(R)]),
  order: task('order', 2, [tips(L), board(L), board(R)], {
    nuts: ['acorn', 'hazel', 'acorn'],
    baskets: ['acorn', null, 'hazel'],
  }),
  many: task('many', 2, [tips(L), board(L), board(R)], {
    nuts: turns(5, 'hazel'),
    want: 2,
    shares: [2, null, null],
  }),
};

export function demoSteps(kind: NutFilm): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  let play = startPlay(TASKS[kind]);
  let after: NutPlay = play;
  let hand: PartId | null =
    play.task.kind === 'lead' ? 'board' : play.task.tray.switch ? 'switch' : null;
  let runs = 0;
  const show = (caption: NutsMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({ caption, ms, play, help: null, run: null, mood: 'play', hand, ...more });
  /** The squirrel runs there. */
  const stand = (caption: NutsMessageKey, spot: number, more: Partial<DemoStep> = {}) => {
    const finger = { spot };
    show(caption, 700, { ...more, finger });
    play = { ...play, spot };
    show(caption, 900, { ...more, finger });
  };
  /** A tap on a place of the machine. */
  const tap = (caption: NutsMessageKey, place: number, ms = 750) => {
    const finger = { place };
    show(caption, 650, { finger });
    play = touch(play, place, hand).play;
    if (hand && !play.tray[hand]) hand = null;
    show(caption, ms, { finger });
  };
  /** One more nut on the branch. */
  const add = (caption: NutsMessageKey, nut: NutKind) => {
    const finger = { nut };
    show(caption, 550, { finger });
    play = lineUp(play, nut);
    show(caption, 550, { finger });
  };
  const go = (rolling: NutsMessageKey, then: NutsMessageKey, ms = 1500) => {
    show('capGo', 700, { finger: 'go' });
    const next = letGo(play);
    const { rolls, until } = next.run;
    const run = { id: ++runs, rolls, until };
    const time = rollTime(play.task.rows, until) * 1000 + 100;
    show(rolling, time, { run, finger: 'go' });
    show(then, ms, { run, mood: 'glad' });
    after = next.play;
  };
  switch (kind) {
    case 'catch':
      show('capWhere', 1700);
      show('capFollow', 1100, { help: { ...helpFor(play, true), places: [0] } });
      show('capFollow', 1100, { help: helpFor(play, true) });
      show('capFollow', 1100, { help: { ...helpFor(play, true), places: [0, 2, 4] } });
      stand('capStand', 2);
      go('capGo', 'capCaught', 1800);
      break;
    case 'cross':
      show('capWhere', 1700);
      show('capFollow', 1100, { help: { ...helpFor(play, true), places: [0] } });
      show('capCross', 1500, { help: helpFor(play, true) });
      show('capCross', 1500, { help: { ...helpFor(play, true), places: [0, 2, 5] } });
      stand('capStand', 3);
      go('capGo', 'capCaught', 1800);
      break;
    case 'lead':
      show('capGoal', 1800);
      tap('capPut', 0, 900);
      tap('capPut', 1, 900);
      tap('capTip', 1, 1200);
      go('capGo', 'capWorks', 1800);
      break;
    case 'switch':
      show('capWhere', 1500);
      stand('capStand', 0);
      go('capSwitch', 'capSwitch', 1000);
      play = startPlay({ ...play.task, stays: true }, after.parts);
      show('capOther', 1700);
      stand('capOther', 2);
      go('capGo', 'capCaught', 1700);
      break;
    case 'sort':
      show('capSort', 1900);
      show('capSort', 500, { finger: { part: 'switch' } });
      tap('capSwitch', 0, 1100);
      go('capTurns', 'capWorks', 1700);
      break;
    case 'count':
      show('capCount', 1900);
      show('capHalf', 1500, { help: { ...helpFor(play, false), places: [0] } });
      show('capHalf', 1700, { help: helpFor(play, true) });
      stand('capStand', 0);
      go('capGo', 'capCaught', 1700);
      break;
    case 'share':
      show('capShare', 1900);
      show('capShare', 500, { finger: { part: 'switch' } });
      tap('capHalf', 0);
      tap('capHalf', 2);
      go('capGo', 'capWorks', 1700);
      break;
    case 'mushroom':
      show('capWhere', 1600);
      show('capFollow', 1100, { help: { ...helpFor(play, true), places: [0] } });
      show('capBounce', 2000, { help: helpFor(play, true) });
      stand('capStand', 2);
      go('capBounce', 'capCaught', 1800);
      break;
    case 'owl':
      show('capGoal', 1500);
      show('capOwl', 1700, { help: { ...helpFor(play, false), places: [1] } });
      tap('capAround', 0);
      tap('capAround', 0);
      tap('capAround', 2);
      tap('capAround', 4);
      go('capGo', 'capWorks', 1800);
      break;
    case 'fix':
      show('capGoal', 1600);
      show('capWrong', 1100, { help: { ...helpFor(play, true), places: [0] } });
      show('capWrong', 1700, { help: helpFor(play, true) });
      tap('capTurn', 0, 1500);
      go('capGo', 'capWorks', 1800);
      break;
    case 'twins':
      show('capWhere', 1300);
      stand('capStand', 0);
      go('capRope', 'capRope', 1500);
      play = startPlay({ ...play.task, stays: true }, after.parts);
      show('capRopeTwo', 1900, { help: { ...helpFor(play, false), places: [1, 2] } });
      stand('capStand', 3);
      go('capGo', 'capCaught', 1700);
      break;
    case 'order':
      show('capOrder', 1900);
      show('capSwitch', 1300, { help: { ...helpFor(play, false), places: [0] } });
      add('capRow', 'acorn');
      add('capRow', 'hazel');
      add('capRow', 'acorn');
      go('capTurns', 'capWorks', 1700);
      break;
    case 'many':
      show('capMany', 2100);
      add('capAdd', 'hazel');
      add('capAdd', 'hazel');
      add('capAdd', 'hazel');
      show('capHalfOnly', 1700, { help: helpFor(play, true) });
      go('capGo', 'capWorks', 1700);
      break;
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The oak takes the upper part, the desk the lower one. */
export const SCENE_HIGH = 330;

export function demoFrame({ play, help, run, mood }: DemoStep): NutFrame {
  const { task: one, parts, nuts, turned, spot } = play;
  const { kind, rows, gold } = one;
  return {
    game: 1,
    rows,
    parts,
    fixed: parts.map((_, place) => isFixed(play, place)),
    pegs: builds(one),
    nuts,
    slots: one.nuts.length,
    turned,
    awake: null,
    gold: kind === 'catch' ? gold : null,
    baskets: basketsOf(one),
    squirrel: spot,
    stands: watches(one),
    cursor: null,
    help,
    run,
    gusts: 0,
    near: null,
    gone: null,
    mood,
  };
}

const SUMMARY: Readonly<Record<NutFilm, NutsMessageKey>> = {
  catch: 'summaryCatch',
  cross: 'summaryCross',
  lead: 'summaryLead',
  switch: 'summarySwitch',
  sort: 'summarySort',
  count: 'summaryCount',
  share: 'summaryShare',
  mushroom: 'summaryMushroom',
  owl: 'summaryOwl',
  fix: 'summaryFix',
  twins: 'summaryTwins',
  order: 'summaryOrder',
  many: 'summaryMany',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-nuts-demo',
  imports: [FilmCaption, FilmControls, FlapPicture, NutPicture, NutsScene, NutsTurns, PartPicture],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-nuts-scene [frame]="frame()" [width]="stage.width" [height]="sceneHigh" />
        <div class="desk">
          @if (parts().length) {
            <div class="tray">
              @for (one of parts(); track one.id) {
                <span class="part" [class.on]="step().hand === one.id"
                  ><app-nuts-part [part]="one.id" /><b>{{ one.left }}</b></span
                >
              }
            </div>
          } @else if (bag().length) {
            <div class="tray">
              @for (one of bag(); track one.id) {
                <span class="part nut"
                  ><app-nuts-kind [kind]="one.id" /><b>{{ one.badge }}</b></span
                >
              }
            </div>
          } @else if (kind() === 'fix') {
            <app-nuts-turns class="part" [left]="1 - step().play.turned.length" />
          }
          <span class="go" [class.on]="!!step().run"><app-nuts-flap />{{ t('go') }}</span>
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
  styleUrl: './nuts-demo.css',
})
export class NutsDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<NutFilm>();

  protected readonly stage = STAGE;
  protected readonly sceneHigh = SCENE_HIGH;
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
  protected readonly frame = computed(() => demoFrame(this.step()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  private readonly task = computed(() => TASKS[this.kind()]);
  protected readonly parts = computed(() => {
    const { tray } = this.step().play;
    return PART_IDS.filter((id) => this.task().tray[id]).map((id) => ({ id, left: tray[id] }));
  });
  protected readonly bag = computed(() => {
    const { play } = this.step();
    if (!lines(play.task)) return [];
    return NUT_KINDS.filter((id) => play.task.nuts.includes(id)).map((id) => ({
      id,
      badge: play.task.kind === 'many' ? '+' : inBag(play, id),
    }));
  });
  private readonly layout = computed(() => nutLayout(STAGE.width, SCENE_HIGH, this.task().rows));
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const { rows, tray } = this.task();
    const place = (x: number, y: number) => `${x - 15}px ${y}px`;
    if (finger === undefined) return place(STAGE.width - 40, STAGE.height + 30);
    const making = PART_IDS.some((id) => tray[id]) || !watches(this.task());
    if (finger === 'go') return place(making ? 390 : 300, SCENE_HIGH + 42);
    if ('part' in finger) return place(130, SCENE_HIGH + 42);
    if ('nut' in finger) {
      const n = this.bag().findIndex(({ id }) => id === finger.nut);
      return place(this.bag().length > 1 ? 112 + n * 100 : 162, SCENE_HIGH + 42);
    }
    const { x, y } = project(
      this.layout(),
      'place' in finger ? spotOf(finger.place) : landingOf(rows, finger.spot),
    );
    return place(x, 'place' in finger ? y + 4 : y - 14);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: NutFilm | null = null;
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
  protected t(key: NutsMessageKey) {
    return nutsText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
