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
import { FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFilm } from '../../shared/demo-film';
import { WeaverBead } from './weaver-bead';
import { rowOf, type BeadId } from './weaver-beads';
import { weaverDemoText, type WeaverDemoKey } from './weaver-demo-text';
import { looksOf, slotsOf, stairsOf, type Progress, type WeaverFrame } from './weaver-frame';
import { loomFor, placeRibbon, project } from './weaver-layout';
import { type DemoKind } from './weaver-stages';
import { clothRow, trayOf, type Task } from './weaver-tasks';
import { WeaverScene } from './weaver-scene';
import { WeaverSigns } from './weaver-signs';

/** One picture of a film: how far the ribbon is, and where the finger points. */
export interface DemoStep extends Progress {
  readonly caption: WeaverDemoKey;
  readonly ms: number;
  /** Waiting, on a thing in the basket, on a bead of the ribbon, or on the frame's buttons. */
  readonly finger: 'rest' | { readonly pick: number } | { readonly bead: number } | 'more' | 'go';
}

/** The film's task. Every pattern in it is made up and fixed. */
export const DEMO_TASKS: Readonly<Record<DemoKind, Task>> = {
  next: {
    kind: 'next',
    unit: ['berry', 'shell'],
    shown: 4,
    blanks: 2,
    tray: ['star', 'berry', 'shell'],
  },
  holes: {
    kind: 'holes',
    unit: ['leaf', 'leaf', 'star'],
    length: 8,
    blanks: [2, 6],
    tray: ['star', 'drop', 'leaf'],
  },
  mend: {
    kind: 'mend',
    unit: ['leaf', 'star'],
    length: 6,
    at: 3,
    wrong: 'leaf',
    tray: ['star', 'leaf', 'drop'],
  },
  piece: { kind: 'piece', unit: ['heart', 'heart', 'drop'], shown: 7 },
  twin: {
    kind: 'twin',
    above: ['berry', 'berry', 'drop', 'berry', 'berry', 'drop'],
    below: ['star', 'star', 'leaf', 'star', 'star', 'leaf'],
    shown: 4,
    tray: ['leaf', 'star', 'berry'],
  },
  mirror: {
    kind: 'mirror',
    half: ['bloom', 'nut', 'leaf'],
    blanks: [3, 4, 5],
    tray: ['bloom', 'leaf', 'nut'],
  },
  swap: {
    kind: 'mirror',
    half: ['leaf', 'berry', 'star'],
    blanks: [3, 4, 5],
    swap: ['berry', 'star'],
    tray: ['star', 'berry', 'leaf'],
  },
  bunch: {
    kind: 'bunch',
    form: 'one',
    beads: [1, 2, 3]
      .flatMap((size): BeadId[] => ['star', ...Array<BeadId>(size).fill('leaf')])
      .concat('star'),
    shown: 7,
    tray: ['drop', 'leaf', 'star'],
  },
  build: { kind: 'build', start: 1, step: 2, shown: 3 },
  rule: {
    kind: 'rule',
    op: 'add',
    by: 3,
    terms: [2, 5, 8, 11, 14, 17],
    shown: 4,
    options: [
      [12, 14, 15],
      [15, 18, 17],
    ],
  },
  turns: {
    kind: 'rule',
    op: 'turns',
    by: 5,
    terms: [3, 8, 6, 11, 9, 14, 12],
    shown: 5,
    options: [
      [7, 14, 10],
      [19, 13, 12],
    ],
  },
  double: {
    kind: 'rule',
    op: 'double',
    by: 0,
    terms: [2, 4, 8, 16, 32],
    shown: 3,
    options: [
      [12, 16, 10],
      [24, 18, 32],
    ],
  },
  grow: {
    kind: 'rule',
    op: 'grow',
    by: 1,
    terms: [1, 2, 4, 7, 11, 16],
    shown: 4,
    options: [
      [10, 11, 12],
      [15, 17, 16],
    ],
  },
  place: {
    kind: 'place',
    unit: ['leaf', 'star'],
    shown: 5,
    target: 10,
    tray: ['leaf', 'star', 'nut'],
  },
  count: {
    kind: 'count',
    unit: ['star', 'leaf'],
    bead: 'star',
    shown: 5,
    target: 10,
    options: [3, 5, 6],
  },
  meet: { kind: 'meet', top: 2, bottom: 3, fill: ['drop', 'bloom'], shown: 4, options: [8, 6, 9] },
};

const SUMMARY: Readonly<Record<DemoKind, WeaverDemoKey>> = {
  next: 'summaryNext',
  holes: 'summaryHoles',
  mend: 'summaryMend',
  piece: 'summaryPiece',
  twin: 'summaryTwin',
  mirror: 'summaryMirror',
  swap: 'summarySwap',
  bunch: 'summaryBunch',
  build: 'summaryBuild',
  rule: 'summaryRule',
  turns: 'summaryTurns',
  double: 'summaryDouble',
  grow: 'summaryGrow',
  place: 'summaryPlace',
  count: 'summaryCount',
  meet: 'summaryMeet',
};

/** The film's pictures for each kind of level. The last one is where the film rests. */
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const step = (caption: WeaverDemoKey, ms: number, more: Partial<DemoStep> = {}): DemoStep => ({
    caption,
    ms,
    finger: 'rest',
    filled: 0,
    opened: false,
    size: 1,
    solved: false,
    light: false,
    ...more,
  });
  const pick = (at: number): Pick<DemoStep, 'finger'> => ({ finger: { pick: at } });
  switch (kind) {
    case 'next':
      return [
        step('capSay', 2600),
        step('capNext', 1500, pick(1)),
        step('capGoOn', 1700, { filled: 1, ...pick(2) }),
        step('capWoven', 2600, { filled: 2, solved: true }),
      ];
    case 'holes':
      return [
        step('capMoths', 2200),
        step('capWhole', 2400),
        step('capNext', 1600, pick(0)),
        step('capGoOn', 1600, { filled: 1, ...pick(2) }),
        step('capWoven', 2600, { filled: 2, solved: true }),
      ];
    case 'twin':
      return [
        step('capAbove', 2400),
        step('capUnder', 2300, pick(1)),
        step('capGoOn', 1900, { filled: 1, ...pick(0) }),
        step('capWoven', 2600, { filled: 2, solved: true }),
      ];
    case 'swap':
      return [
        step('capMagic', 2600),
        step('capStarBall', 2200, pick(1)),
        step('capBallStar', 2200, { filled: 1, ...pick(0) }),
        step('capStays', 1900, { filled: 2, ...pick(2) }),
        step('capWoven', 2600, { filled: 3, solved: true }),
      ];
    case 'bunch':
      return [
        step('capBunch', 2400),
        step('capOneMore', 1900, pick(1)),
        step('capOneMore', 1300, { filled: 1, ...pick(1) }),
        step('capFull', 2200, { filled: 2, ...pick(2) }),
        step('capWoven', 2600, { filled: 3, solved: true }),
      ];
    case 'turns':
    case 'grow':
      return [
        step(kind === 'turns' ? 'capTurns' : 'capJump', 2200),
        step(kind === 'turns' ? 'capPlusMinus' : 'capJumpGrows', 2700, { light: true }),
        step('capNumber', 1700, { light: true, ...pick(1) }),
        step('capGoOn', 1700, { light: true, filled: 1, ...pick(2) }),
        step('capWoven', 2600, { light: true, filled: 2, solved: true }),
      ];
    case 'count':
      return [
        step('capHowMany', 2400),
        step('capEach', 2300),
        step('capFive', 2400, pick(1)),
        step('capProof', 3000, { filled: 1, solved: true }),
      ];
    case 'meet':
      return [
        step('capEvery', 2400),
        step('capTop', 2100),
        step('capBottom', 2100),
        step('capBoth', 2000, pick(1)),
        step('capProof', 3000, { filled: 1, solved: true }),
      ];
    case 'mend':
      return [
        step('capTrips', 2400),
        step('capTapWrong', 1700, { finger: { bead: 3 } }),
        step('capRight', 1900, { opened: true, ...pick(0) }),
        step('capWoven', 2600, { opened: true, filled: 1, solved: true }),
      ];
    case 'piece':
      return [
        step('capRound', 2400),
        step('capFrame', 900, { size: 2, finger: 'more' }),
        step('capFrame', 1300, { size: 3, finger: 'more' }),
        step('capStamp', 1300, { size: 3, finger: 'go' }),
        step('capWoven', 2600, { size: 3, solved: true }),
      ];
    case 'mirror':
      return [
        step('capMirror', 2300),
        step('capBeside', 1700, pick(1)),
        step('capOut', 1300, { filled: 1, ...pick(2) }),
        step('capOut', 1300, { filled: 2, ...pick(0) }),
        step('capWoven', 2600, { filled: 3, solved: true }),
      ];
    case 'build':
      return [
        step('capMore', 1900, { size: 5 }),
        step('capTwo', 2200, { size: 5, light: true }),
        step('capBuild', 900, { size: 6, light: true, finger: 'more' }),
        step('capBuild', 1200, { size: 7, light: true, finger: 'more' }),
        step('capWoven', 2600, { size: 7, solved: true, finger: 'go' }),
      ];
    case 'rule':
    case 'double':
      return [
        step('capJump', 1900),
        step(kind === 'double' ? 'capDouble' : 'capThree', 2100),
        step('capNumber', 1500, pick(1)),
        step('capGoOn', 1500, { filled: 1, ...pick(2) }),
        step('capWoven', 2600, { filled: 2, solved: true }),
      ];
    case 'place':
      return [
        step('capFar', 2200),
        step('capPieces', 2400),
        step('capThere', 2000, pick(1)),
        step('capProof', 3000, { filled: 1, solved: true }),
      ];
  }
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 176, tools: 58 } as const;
const PICK = 54;
/** The blanket already has a row, so it is clear where a finished ribbon goes. */
const FIRST_ROW = rowOf(['nut', 'bloom', 'bloom']);

/** What the loom shows in one picture of the film. */
export function demoFrame(kind: DemoKind, step: DemoStep): WeaverFrame {
  const task = DEMO_TASKS[kind];
  const ribbon = slotsOf(task, step);
  const tower = stairsOf(task, step);
  return {
    ...looksOf(task),
    turn: 0,
    slots: ribbon.slots,
    gapAfter: ribbon.gapAfter ?? tower.gapAfter,
    stairs: tower.stairs,
    light: step.light,
    piece: task.kind === 'piece' ? step.size : 0,
    stamp: task.kind === 'piece' ? 'choose' : 'none',
    clash: [],
    color: 0,
    cloth: step.solved ? [FIRST_ROW, clothRow(task)] : [FIRST_ROW],
    solved: step.solved,
    golden: false,
    finale: false,
    finished: false,
    timer: null,
    gone: false,
    mood: step.solved ? 'happy' : 'wait',
    miss: null,
    misses: 0,
    songs: 0,
  };
}

/**
 * A tiny "how to weave" film on the game's own flat loom, so a child sees the move instead of
 * reading about it: beads take turns, a finger taps the next one in the basket, frames a piece,
 * builds a step. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-weaver-demo',
  imports: [WeaverScene, WeaverSigns, WeaverBead, FilmControls],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-weaver-scene [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        <app-weaver-signs [frame]="frame()" [loom]="loom" />
        <div class="tools">
          @if (tray().length) {
            @if (asked(); as bead) {
              <app-weaver-bead class="asked" [bead]="bead" />
            }
            @for (item of tray(); track $index) {
              <span class="pick" [class.pressed]="pressed($index)">
                <app-weaver-bead [bead]="item.bead" [number]="item.number" />
              </span>
            }
          } @else {
            <span class="key">−</span>
            <span class="go" [class.pressed]="step().finger === 'go'">{{
              t(kind() === 'build' ? 'demoWeave' : 'demoStamp')
            }}</span>
            <span class="key" [class.pressed]="step().finger === 'more'">+</span>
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
      <p class="caption" aria-hidden="true">{{ t(step().caption) }}</p>
      <ui-film-controls
        [count]="steps().length - 1"
        [current]="shown()"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './weaver-demo.css',
})
export class WeaverDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly stage = STAGE;
  protected readonly task = computed(() => DEMO_TASKS[this.kind()]);
  protected readonly steps = computed(() => demoSteps(this.kind()));
  protected readonly summary = computed(() => SUMMARY[this.kind()]);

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
  protected readonly step = computed(() => this.steps()[this.shown()]);
  protected readonly frame = computed(() => demoFrame(this.kind(), this.step()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly tray = computed(() => {
    const step = this.step();
    return trayOf(this.task(), step.filled).map((answer) => ({
      bead: typeof answer === 'number' ? null : (answer satisfies BeadId),
      number: typeof answer === 'number' ? answer : null,
    }));
  });
  protected readonly loom = loomFor(STAGE.width, STAGE.height);
  /** The bead to count, beside the number beads. */
  protected readonly asked = computed(() => {
    const task = this.task();
    return task.kind === 'count' ? task.bead : null;
  });
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const y = STAGE.height + 26;
    if (finger === 'rest') return `356px ${y + 4}px`;
    if (finger === 'more') return `290px ${y}px`;
    if (finger === 'go') return `190px ${y}px`;
    if ('pick' in finger) {
      const count = this.tray().length;
      return `${STAGE.width / 2 + (finger.pick - (count - 1) / 2) * PICK - 10}px ${y}px`;
    }
    const frame = this.frame();
    const bead = placeRibbon(this.loom, frame.slots.length, frame).spots[finger.bead];
    const at = project(this.loom, bead.x, bead.y);
    return `${at.x - 12}px ${at.y - 2}px`;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another level's kind of ribbon: its film starts from the first picture.
    let seen: DemoKind | null = null;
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

  protected t(key: WeaverDemoKey) {
    return weaverDemoText(this.i.locale(), key);
  }
  protected pressed(index: number) {
    const { finger } = this.step();
    return typeof finger === 'object' && 'pick' in finger && finger.pick === index;
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
