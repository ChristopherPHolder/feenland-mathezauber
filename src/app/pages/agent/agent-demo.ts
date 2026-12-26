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
import type { Locale } from '../../core/messages';
import { MotionPreference } from '../../core/motion';
import { seeded } from '../../core/random';
import { demoFilm } from '../../shared/demo-film';
import type { AgentFrame } from './agent-frame';
import { nextTask, readWith, type Task } from './agent-game';
import { AgentKey } from './agent-key';
import { layoutFor, shapeOf } from './agent-layout';
import { AgentMark } from './agent-mark';
import { agentText, type AgentMessageKey } from './agent-messages';
import { AgentScene } from './agent-scene';
import type { AgentStage, Kind } from './agent-stages';
import { AgentStrip } from './agent-strip';
import { picksOf, placesOf } from './agent-view';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: AgentMessageKey;
  readonly ms: number;
  /** So many letters are found, and the wheel stands so far. */
  readonly full: number;
  readonly turn: number;
  /** The finger is on one of the letters, on "turn on" or on "read". */
  readonly finger?: number | 'on' | 'read';
  readonly open?: boolean;
}

const CAPTIONS: Readonly<Record<string, AgentMessageKey>> = {
  signs: 'capSigns',
  corners: 'capCorners',
  numbers: 'capNumbers',
  sums: 'capSums',
  jumps: 'capJumps',
  wheel: 'capWheel',
  pair: 'capPair',
  first: 'capFirst',
  none: 'capNone',
};
export const captionOf = ({ way, code, clue }: Kind): AgentMessageKey =>
  way === 'write' ? 'capWrite' : way === 'crack' ? 'capCrack' : CAPTIONS[clue ?? code]!;

/** The film of a level shows its first kind of message, with a short word. */
export function demoTask({ kinds }: Pick<AgentStage, 'kinds'>, locale: Locale): Task {
  const kind = kinds[0]!;
  const short = (one: Task) => one.word.text.length <= Math.max(3, kind.long[0]);
  let best = nextTask(kind, locale, [], seeded(1));
  for (let seed = 2; seed < 14 && !short(best) && kind.way !== 'crack'; seed++) {
    const one = nextTask(kind, locale, [], seeded(seed));
    if (one.word.text.length < best.word.text.length) best = one;
  }
  return best;
}
/** So many letters is the wheel turned in a film. */
const TURNS = 4;
export function demoSteps(task: Task): readonly DemoStep[] {
  const { kind, wanted, picks, turn } = task;
  const caption = captionOf(kind);
  const all = wanted.length;
  if (kind.way === 'set') {
    const from = turn - TURNS;
    return [
      { caption: 'capLook', ms: 1500, full: 0, turn: from },
      ...Array.from({ length: TURNS }, (_, n): DemoStep => ({ caption, ms: n ? 480 : 1300, full: 0, turn: from + n, finger: 'on' })), // prettier-ignore
      { caption, ms: 1100, full: 0, turn },
      { caption: 'capRead', ms: 1200, full: 0, turn, finger: 'read' },
      { caption: 'capRead', ms: 700, full: all, turn },
      { caption: 'capOut', ms: 3000, full: all, turn, open: true },
    ];
  }
  return [
    { caption: 'capLook', ms: 1500, full: 0, turn },
    ...wanted.flatMap((id, n): DemoStep[] => [
      { caption, ms: n ? 850 : 1700, full: n, turn, finger: picks.indexOf(id) },
      { caption, ms: 450, full: n + 1, turn, finger: picks.indexOf(id) },
    ]),
    { caption: 'capOut', ms: 3000, full: all, turn, open: true },
  ];
}
/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 300, scene: 222 } as const;

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-agent-demo',
  imports: [AgentKey, AgentMark, AgentScene, AgentStrip, FilmCaption, FilmControls],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <div class="scene" inert>
          <app-agent-scene
            [frame]="frame()"
            [shape]="shape()"
            [width]="stage.width"
            [height]="stage.scene"
          />
          <app-agent-strip
            [places]="places()"
            [at]="layout()"
            [writes]="task().kind.way === 'write'"
          />
          <app-agent-key
            [task]="task()"
            [at]="layout()"
            [turn]="step().turn"
            [place]="step().full"
          />
        </div>
        <div class="desk">
          @if (task().kind.way === 'set') {
            <span class="turn">
              <svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 1 3 6.200M4 6v6h6" /></svg>
            </span>
            <span class="turn" [class.pressed]="step().finger === 'on'">
              <svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 0-3 6.200M20 6v6h-6" /></svg>
            </span>
            <span class="read" [class.pressed]="step().finger === 'read'">{{ t('read') }}</span>
          } @else {
            @for (pick of picks(); track pick.id) {
              <span
                class="pick"
                [class.writes]="task().kind.way === 'write'"
                [class.pressed]="step().finger === $index"
                [style.width.px]="wide()"
              >
                @if (pick.sign; as sign) {
                  <app-agent-mark [mark]="sign" />
                }
                <b>{{ pick.letter }}</b>
              </span>
            }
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
    <p class="sr-only">{{ captions().join(' ') }}</p>
  `,
  styleUrl: './agent-demo.css',
})
export class AgentDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The level whose first message is shown. */
  readonly kind = input.required<AgentStage>();

  protected readonly stage = STAGE;
  protected readonly task = computed(() => demoTask(this.kind(), this.i.locale()));
  protected readonly steps = computed(() => demoSteps(this.task()));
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

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly shape = computed(() => shapeOf(this.task()));
  protected readonly layout = computed(() => layoutFor(STAGE.width, STAGE.scene, this.shape()));
  protected readonly frame = computed<AgentFrame>(() => {
    const { word, wanted } = this.task();
    const { full, turn, open } = this.step();
    return {
      number: 0,
      toy: word.toy,
      full: wanted.map((_, n) => n < full),
      noes: 0,
      turns: full + turn,
      mood: open ? 'open' : 'play',
      caught: [],
      light: null,
      late: false,
    };
  });
  protected readonly places = computed(() => {
    const task = this.task();
    const { full, turn } = this.step();
    return placesOf(this.i.locale(), {
      task,
      found: task.wanted.map((id, n) => (n < full ? id : null)),
      active: task.kind.way === 'set' ? -1 : full,
      tries: task.kind.clue === 'none' ? readWith(task, turn) : null,
    });
  });
  protected readonly picks = computed(() =>
    picksOf(this.i.locale(), { task: this.task(), active: this.step().full, lamp: false }),
  );
  protected readonly wide = computed(() => {
    const count = this.task().picks.length;
    return Math.min(56, (380 - 5 * (count - 1)) / count);
  });
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const low = STAGE.scene + 44;
    if (finger === 'on') return `172px ${low}px`;
    if (finger === 'read') return `306px ${low}px`;
    if (finger === undefined) return `372px ${STAGE.height + 30}px`;
    const count = this.task().picks.length;
    const [wide, gap] = [this.wide(), 5];
    const left = (STAGE.width - count * wide - (count - 1) * gap) / 2;
    return `${(left + finger * (wide + gap) + wide / 2 - 8).toFixed(1)}px ${low}px`;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: Task | null = null;
    effect(() => {
      const kind = this.task();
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

  protected t(key: AgentMessageKey) {
    return agentText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
