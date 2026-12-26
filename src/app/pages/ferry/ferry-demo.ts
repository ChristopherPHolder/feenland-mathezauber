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
import type { FerryFrame } from './ferry-frame';
import { harbourView, NO_WORK, signText, type Work } from './ferry-frames';
import { FerryIcon } from './ferry-icon';
import { FerryLabels } from './ferry-labels';
import type { DemoKind } from './ferry-levels';
import { ferryText, type FerryMessageKey } from './ferry-messages';
import { FerryScene } from './ferry-scene';
import { asksOf, byNight, type Ask, type Task } from './ferry-tasks';

/** One picture of a film: how far the turn is, and which button the finger is on. */
export interface DemoStep {
  readonly caption: FerryMessageKey;
  readonly ms: number;
  readonly work: Work;
  /** The place of a button in the row; null while the finger waits. */
  readonly finger: number | null;
  /** The ferries as they would sail if nothing changed: the last one is not full. */
  readonly peek?: true;
}

/** The film's crowds: small, fixed, and never the numbers of a level. */
export const DEMO_TASKS: Readonly<Record<DemoKind, Task>> = {
  board: { kind: 'board', n: 12, seats: 5 },
  trips: { kind: 'trips', n: 17, seats: 5 },
  home: { kind: 'home', n: 12, seats: 5 },
  share: { kind: 'share', n: 11, ferries: 3 },
  pick: { kind: 'pick', n: 12, boats: [4, 5, 8], rest: 0 },
  leave: { kind: 'pick', n: 14, boats: [4, 5, 8], rest: 2 },
  crowd: { kind: 'crowd', n: 17, seats: 5, trips: 3, rest: 2 },
  fleet: { kind: 'fleet', n: 10, boats: [3, 4] },
  fill: { kind: 'fill', n: 13, seats: 5 },
  cargo: { kind: 'trips', n: 13, seats: 6, cargo: 2 },
  moon: { kind: 'moon', n: 9, boats: [4, 5, 8], trips: 2 },
  fair: { kind: 'share', n: 11, ferries: 3, night: true },
  gaps: { kind: 'crowd', n: 13, seats: 5, trips: 3, rest: 0, empty: 2 },
  docks: { kind: 'fleet', n: 12, boats: [2, 4], docks: 4 },
};
const SUMMARY: Readonly<Record<DemoKind, FerryMessageKey>> = {
  board: 'summaryBoard',
  trips: 'summaryTrips',
  home: 'summaryHome',
  share: 'summaryShare',
  pick: 'summaryPick',
  leave: 'summaryPick',
  crowd: 'summaryCrowd',
  fleet: 'summaryFleet',
  fill: 'summaryFill',
  cargo: 'summaryCargo',
  moon: 'summaryMoon',
  fair: 'summaryFair',
  gaps: 'summaryGaps',
  docks: 'summaryDocks',
};

/** The film's pictures for each kind of level. The last one is where the film rests. */
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const step = (
    caption: FerryMessageKey,
    ms: number,
    finger: DemoStep['finger'] = null,
    work: Partial<Work> = {},
  ): DemoStep => ({ caption, ms, finger, work: { ...NO_WORK, ...work } });
  const solved = true;
  switch (kind) {
    case 'board':
      return [
        step('capCrowd', 1900),
        step('capFull', 1900, 0, { sent: [5] }),
        step('capOneMore', 2200, 0, { sent: [5, 5] }),
        step('capTooFew', 2300, 1, { sent: [5, 5] }),
        step('capTooFew', 2000, null, { sent: [5, 5], solved }),
      ];
    case 'trips':
      return [
        step('capHowMany', 2000),
        step('capTable', 2300, 2),
        step('capWho', 1500, null, { answered: { full: 3 } }),
        step('capWho', 1900, 2, { answered: { full: 3 } }),
        step('capFull', 2600, null, { answered: { full: 3, wait: 2 }, solved }),
      ];
    case 'home':
      return [
        step('capNight', 2300),
        step('capLast', 2500, 2),
        step('capDone', 2600, null, { answered: { all: 3 }, solved }),
      ];
    case 'share':
      return [
        step('capSame', 2100),
        step('capSame', 1900, 2),
        step('capOver', 1500, null, { answered: { each: 3 } }),
        step('capOver', 1900, 2, { answered: { each: 3 } }),
        step('capDeal', 3000, null, { answered: { each: 3, wait: 2 }, solved }),
      ];
    case 'pick':
    case 'leave': {
      const caption = kind === 'pick' ? 'capFits' : 'capLeave';
      return [
        step(kind === 'pick' ? 'capChoose' : 'capLeave', 2600),
        step(caption, 2300, 0),
        step(caption, 2600, null, { answered: { ferry: 4 }, solved }),
      ];
    }
    case 'crowd':
      return [
        step('capOut', 2300),
        step('capAll', 2600, 0),
        step('capAll', 2600, null, { answered: { count: 17 }, solved }),
      ];
    case 'fleet':
      return [
        step('capMixed', 2000),
        step('capMixed', 1500, 1, { sent: [4] }),
        step('capMixed', 1700, 1, { sent: [4, 4] }),
        step('capSwap', 2100, 2, { sent: [4] }),
        step('capFull', 1500, 0, { sent: [4, 3] }),
        step('capDone', 2400, 0, { sent: [4, 3, 3], solved }),
      ];
    case 'fill':
      return [
        step('capFull', 2000),
        { ...step('capGapSeen', 2700), peek: true },
        { ...step('capGapAsk', 2300, 1), peek: true },
        step('capDone', 3400, null, { answered: { need: 2 }, solved }),
      ];
    case 'cargo':
      return [
        step('capCrates', 2500),
        step('capHowMany', 2300, 2),
        step('capWho', 1300, null, { answered: { full: 3 } }),
        step('capWho', 1800, 1, { answered: { full: 3 } }),
        step('capCratesFull', 2800, null, { answered: { full: 3, wait: 1 }, solved }),
      ];
    case 'moon':
      return [
        step('capMoons', 2600),
        step('capJustRight', 2500, 1),
        step('capDone', 2800, null, { answered: { ferry: 5 }, solved }),
      ];
    case 'fair':
      return [
        step('capNight', 2100),
        step('capSame', 1900, 2),
        step('capOver', 1700, null, { answered: { each: 3 } }),
        step('capSpread', 2300, 1, { answered: { each: 3 } }),
        step('capSpread', 3200, null, { answered: { each: 3, more: 2 }, solved }),
      ];
    case 'gaps':
      return [
        step('capEmptyLast', 2600),
        step('capMinus', 2600, 0),
        step('capMinus', 2600, null, { answered: { count: 13 }, solved }),
      ];
    case 'docks':
      return [
        step('capDocks', 2300),
        step('capDocks', 1300, 1, { sent: [4] }),
        step('capDocks', 1300, 1, { sent: [4, 4] }),
        step('capDockFree', 2300, 1, { sent: [4, 4, 4] }),
        step('capDockFree', 1700, 2, { sent: [4, 4] }),
        step('capMixed', 1500, 0, { sent: [4, 4, 2] }),
        step('capDone', 2400, 0, { sent: [4, 4, 2, 2], solved }),
      ];
  }
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 190 } as const;

export function demoFrame(kind: DemoKind, { work, peek }: DemoStep): FerryFrame {
  const task = DEMO_TASKS[kind];
  const view = harbourView(task, work);
  return {
    ...view,
    ...(peek && task.kind === 'fill' ? { convoy: byNight(task.n, task.seats), moored: false } : {}),
    turn: 0,
    called: null,
    mood: work.solved ? 'happy' : 'wait',
    misses: 0,
    passenger: null,
    tide: null,
  };
}
interface Tool {
  readonly width: number;
  readonly text?: string;
  readonly seats?: number;
  readonly back?: boolean;
}
const GAP = 5;

/**
 * A tiny "how to play" film on the game's own flat harbour, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-ferry-demo',
  imports: [FerryIcon, FerryLabels, FerryScene, FilmCaption, FilmControls],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-ferry-scene [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        <app-ferry-labels
          [frame]="frame()"
          [sign]="sign()"
          [width]="stage.width"
          [height]="stage.height"
        />
        <div class="tools">
          @for (tool of tools(); track $index) {
            <span
              class="tool"
              [style.width.px]="tool.width"
              [class.worded]="tool.text && tool.text.length > 3"
              [class.pressed]="step().finger === $index"
            >
              @if (tool.seats) {
                <app-ferry-icon [seats]="tool.seats" />
              }
              @if (tool.back) {
                <svg viewBox="0 0 24 24">
                  <path d="M9 6L4 11l5 5M4 11h10a5.5 5.5 0 0 1 0 11h-3" />
                </svg>
              }
              {{ tool.text }}
            </span>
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
  styleUrl: './ferry-demo.css',
})
export class FerryDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly stage = STAGE;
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
  protected readonly frame = computed(() => demoFrame(this.kind(), this.step()));
  protected readonly sign = computed(() =>
    signText(DEMO_TASKS[this.kind()], this.frame(), this.step().work.solved),
  );

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  /** The row under the harbour: the same buttons as the game's own. */
  protected readonly tools = computed<readonly Tool[]>(() => {
    const task = DEMO_TASKS[this.kind()];
    const { work } = this.step();
    const asks = asksOf(task);
    const ask: Ask = asks.find((one) => work.answered[one] === undefined) ?? asks.at(-1)!;
    switch (ask) {
      case 'call':
        return [
          { width: 176, seats: 5, text: this.t('board') },
          { width: 176, text: this.t('othersWait') },
        ];
      case 'ferry':
      case 'send': {
        const boats = 'boats' in task ? task.boats : [];
        const ferries = boats.map((seats) => ({ width: 84, seats }));
        return ask === 'send' ? [...ferries, { width: 84, back: true }] : ferries;
      }
      case 'count':
        return [
          { width: 110, text: this.step().finger === null && !work.solved ? '?' : `${task.n}` },
        ];
      default:
        return Array.from({ length: 10 }, (_, n) => ({
          width: 33,
          text: `${ask === 'wait' ? n : n + 1}`,
        }));
    }
  });

  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const y = STAGE.height + 26;
    if (finger === null) return `366px ${y + 14}px`;
    const tools = this.tools();
    const all = tools.reduce((sum, { width }) => sum + width + GAP, -GAP);
    const before = tools.slice(0, finger).reduce((sum, { width }) => sum + width + GAP, 0);
    const tool = tools[finger]!;
    return `${(STAGE.width - all) / 2 + before + tool.width / 2 - 8}px ${y}px`;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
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

  protected t(key: FerryMessageKey) {
    return ferryText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
