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
import { flowersOf, type JamFrame } from './jam-frame';
import { layoutFor, middleOf, project } from './jam-layout';
import { crawlerOf, type Leaf, moved, readLeaf, without } from './jam-leaf';
import { jamText, type JamMessageKey } from './jam-messages';
import { JamScene } from './jam-scene';
import type { JamStage } from './jam-stages';

/**
 * The films: making room for Rosa, a dewdrop in the way, Benno, who wants to go up, the ladybird,
 * the strawberry that comes first, and the two friends.
 */
export type DemoKind = 'one' | 'dew' | 'two' | 'bird' | 'berry' | 'friends';
export const demoOf = ({ dew, duo, bird, berry, friends }: Omit<JamStage, 'jams'>): DemoKind =>
  friends ? 'friends' : berry ? 'berry' : bird ? 'bird' : duo ? 'two' : dew ? 'dew' : 'one';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: JamMessageKey;
  readonly ms: number;
  readonly leaf: Leaf;
  /** The finger is on this caterpillar. */
  readonly finger?: string;
  readonly lit?: readonly string[];
  /** Somebody crawls over the edge towards the flower. */
  readonly leaves?: string;
  readonly out?: readonly string[];
  readonly hatch?: boolean;
}

const PLANS: Readonly<Record<DemoKind, string>> = {
  one: '...../AAa../..a../..bb.',
  dew: '..o../AAa../..a../.....',
  two: '...aa/AA..B/....B/.....',
  bird: '..aa./AA.x./..bb./.....',
  berry: '...../.AAa./...a./.....*',
  friends: '...../AAst./..st./.....',
};
export const demoLeaf = (kind: DemoKind): Leaf => readLeaf(PLANS[kind]);

export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const leaf = demoLeaf(kind);
  if (kind === 'two') {
    const open = moved(leaf, 'a', 1);
    const alone = without(open, 'B');
    return [
      { caption: 'capTwo', ms: 1900, leaf },
      { caption: 'capBlock', ms: 1700, leaf, lit: ['a'] },
      { caption: 'capSlide', ms: 900, leaf, finger: 'a' },
      { caption: 'capSlide', ms: 1100, leaf: open, finger: 'a' },
      { caption: 'capFree', ms: 1300, leaf: open, leaves: 'B' },
      { caption: 'capFree', ms: 1300, leaf: alone, out: ['B'], leaves: 'A' },
      { caption: 'capFly', ms: 2600, leaf: without(alone, 'A'), out: ['B', 'A'], hatch: true },
    ];
  }
  const end = (last: Leaf): readonly DemoStep[] => [
    { caption: 'capFree', ms: 1500, leaf: last, leaves: 'A' },
    { caption: 'capFly', ms: 2600, leaf: without(last, 'A'), out: ['A'], hatch: true },
  ];
  if (kind === 'bird') {
    const beside = moved(leaf, 'x', 9);
    const away = moved(beside, 'x', 14);
    return [
      { caption: 'capWant', ms: 1900, leaf },
      { caption: 'capBlock', ms: 1500, leaf, lit: ['x'] },
      { caption: 'capBird', ms: 1000, leaf, finger: 'x' },
      { caption: 'capBird', ms: 1000, leaf: beside, finger: 'x' },
      { caption: 'capCorner', ms: 1500, leaf: away, finger: 'x' },
      ...end(away),
    ];
  }
  if (kind === 'berry') {
    const eaten = moved(leaf, 'A', 0);
    const open = moved(eaten, 'a', 2);
    return [
      { caption: 'capBerry', ms: 2000, leaf },
      { caption: 'capBerry', ms: 900, leaf, finger: 'A' },
      { caption: 'capEat', ms: 1900, leaf: eaten, finger: 'A' },
      { caption: 'capSlide', ms: 900, leaf: eaten, finger: 'a' },
      { caption: 'capSlide', ms: 1100, leaf: open, finger: 'a' },
      ...end(open),
    ];
  }
  if (kind === 'friends') {
    const open = moved(leaf, 's', 2);
    return [
      { caption: 'capWant', ms: 1900, leaf },
      { caption: 'capFriends', ms: 2100, leaf, lit: ['s', 't'] },
      { caption: 'capBoth', ms: 1000, leaf, finger: 's' },
      { caption: 'capBoth', ms: 1500, leaf: open, finger: 's' },
      ...end(open),
    ];
  }
  const roomy = kind === 'one' ? moved(leaf, 'b', 3) : leaf;
  const open = moved(roomy, 'a', 2);
  const first: readonly DemoStep[] =
    kind === 'one'
      ? [
          { caption: 'capRoom', ms: 900, leaf, finger: 'b' },
          { caption: 'capRoom', ms: 1100, leaf: roomy, finger: 'b' },
        ]
      : [{ caption: 'capDew', ms: 1900, leaf, finger: 'a' }];
  return [
    { caption: 'capWant', ms: 1900, leaf },
    { caption: 'capBlock', ms: 1700, leaf, lit: ['a'] },
    ...first,
    { caption: 'capSlide', ms: 800, leaf: roomy, finger: 'a' },
    { caption: 'capSlide', ms: 1100, leaf: open, finger: 'a' },
    ...end(open),
  ];
}
/** The butterfly at the end of each film. */
const FLIES: Readonly<Record<DemoKind, number>> = {
  one: 1,
  dew: 7,
  two: 10,
  bird: 15,
  berry: 17,
  friends: 19,
};
/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 278 } as const;

export function demoFrame(kind: DemoKind, step: DemoStep): JamFrame {
  const start = demoLeaf(kind);
  return {
    game: 0,
    start,
    leaf: step.leaf,
    held: step.leaves ? { id: step.leaves, at: step.leaves === 'A' ? 3.7 : -1.2 } : null,
    out: step.out ?? [],
    cocoons: [],
    total: flowersOf(start).length,
    lit: step.lit ?? [],
    calls: [],
    bumps: 0,
    bump: null,
    bitten: false,
    fly: FLIES[kind],
    mood: step.hatch ? 'hatch' : step.leaves ? 'free' : 'play',
  };
}

const SUMMARY: Readonly<Record<DemoKind, JamMessageKey>> = {
  one: 'summaryOne',
  dew: 'summaryDew',
  two: 'summaryTwo',
  bird: 'summaryBird',
  berry: 'summaryBerry',
  friends: 'summaryFriends',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-jam-demo',
  imports: [FilmCaption, FilmControls, JamScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-jam-scene [frame]="frame()" [width]="stage.width" [height]="stage.height" />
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
  styleUrl: './jam-demo.css',
})
export class JamDemo {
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

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly finger = computed(() => {
    const { finger, leaf } = this.step();
    const one = finger && crawlerOf(leaf, finger);
    if (!one) return `372px ${STAGE.height + 30}px`;
    const { x, z } = middleOf(leaf, one);
    const at = project(this.layout(), x, 0.2, z);
    return `${at.x - 8}px ${at.y - 4}px`;
  });
  private readonly layout = computed(() => {
    const leaf = demoLeaf(this.kind());
    return layoutFor(STAGE.width, STAGE.height, leaf, {
      duo: this.kind() === 'two',
      berry: leaf.berry,
    });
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

  protected t(key: JamMessageKey) {
    return jamText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
