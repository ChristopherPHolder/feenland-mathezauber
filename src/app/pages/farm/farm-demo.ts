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
import { FarmBeast, FarmGood } from './farm-art';
import type { FarmFrame } from './farm-frame';
import { FarmLabels, givenBy, partsOf } from './farm-labels';
import { layoutFor, project, shapeOf } from './farm-layout';
import { farmText, type FarmMessageKey } from './farm-messages';
import { type Beast, buy, type Farm, minus, type Offer, type Pile, sleep } from './farm-rules';
import { FarmScene } from './farm-scene';
import type { FarmStage } from './farm-stages';

/** The films: hens and eggs, an animal that is paid for with something else, and the fox. */
export type DemoKind = 'order' | 'chain' | 'match';
export const demoOf = ({ kind, stall }: Pick<FarmStage, 'kind' | 'stall'>): DemoKind =>
  kind === 'match' ? 'match' : stall.some(({ beast }) => beast === 'cow') ? 'chain' : 'order';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: FarmMessageKey;
  readonly ms: number;
  readonly farms: readonly Farm[];
  readonly trucks: readonly (Pile | null)[];
  /** The finger is on the animal at the stall, on "good night", or on the first truck. */
  readonly finger?: 'buy' | 'night' | 'truck';
  readonly mood?: FarmFrame['mood'];
  /** The first truck has just been filled, and by whom. */
  readonly by?: 0 | 1;
}

const at = (beast: Beast, egg: number): Offer => ({ beast, price: [egg, 0, 0] });
/** What is for sale in each film. */
export const DEMO_OFFER: Readonly<Record<DemoKind, Offer>> = {
  order: at('hen', 2),
  chain: at('cow', 4),
  match: at('hen', 3),
};
const farm = (herd: readonly Beast[], ...goods: Pile): Farm => ({ goods, herd, places: 4 });

export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  if (kind === 'match') {
    const [mine, theirs] = [farm(['hen', 'hen'], 6, 0, 0), farm(['hen', 'goose'], 7, 0, 0)];
    const trucks: readonly Pile[] = [[5, 0, 0], [7, 0, 0]]; // prettier-ignore
    const less = { ...mine, goods: minus(mine.goods, trucks[0]!) };
    const after = { ...theirs, goods: minus(theirs.goods, trucks[1]!) };
    const one = [null, trucks[1]!];
    const evening = { farms: [less, after], trucks: [null, null] };
    return [
      { caption: 'capFox', ms: 2200, farms: [mine, theirs], trucks },
      { caption: 'capTap', ms: 1500, farms: [mine, theirs], trucks, finger: 'truck' },
      { caption: 'capFull', ms: 2400, farms: [less, theirs], trucks: one, mood: 'full', by: 0 },
      { caption: 'capNight', ms: 1300, farms: [less, theirs], trucks: one, finger: 'night' },
      { caption: 'capFoxTurn', ms: 2500, ...evening, mood: 'full', by: 1 },
      { caption: 'capFoxTurn', ms: 1100, ...evening, mood: 'night' },
      { caption: 'capFirst', ms: 2600, farms: evening.farms.map(sleep), trucks: [[8, 0, 0], [6, 0, 0]] }, // prettier-ignore
    ];
  }
  const chain = kind === 'chain';
  const start = chain ? farm(['hen', 'hen'], 4, 0, 0) : farm(['hen'], 2, 0, 0);
  const order: Pile = chain ? [0, 2, 0] : [6, 0, 0];
  const trucks = [order];
  const more = buy(start, DEMO_OFFER[kind]);
  const steps: DemoStep[] = [
    { caption: chain ? 'capMilk' : 'capWant', ms: 2000, farms: [start], trucks },
    { caption: chain ? 'capCow' : 'capHen', ms: 1500, farms: [start], trucks, finger: 'buy' },
    { caption: chain ? 'capCow' : 'capHen', ms: 1300, farms: [more], trucks },
    { caption: 'capNight', ms: 1200, farms: [more], trucks, finger: 'night' },
  ];
  let now = more;
  const nights = chain ? 2 : 3;
  for (let n = 1; n <= nights; n++) {
    const dark: FarmMessageKey = n > 1 ? 'capAgain' : 'capNight';
    if (n > 1) steps.push({ caption: 'capAgain', ms: 700, farms: [now], trucks, finger: 'night' });
    steps.push({ caption: dark, ms: 900, farms: [now], trucks, mood: 'night' });
    now = sleep(now);
    if (n === 1)
      steps.push({ caption: chain ? 'capGives' : 'capMore', ms: 1700, farms: [now], trucks }); // prettier-ignore
    else
      steps.push({ caption: n < nights ? 'capAgain' : 'capFull', ms: 900, farms: [now], trucks });
  }
  const rest = { ...now, goods: minus(now.goods, order) };
  steps.push({ caption: 'capFull', ms: 2500, farms: [rest], trucks: [null], mood: 'full', by: 0 });
  return steps;
}
/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 278, scene: 212 } as const;

export function demoFrame({ farms, trucks, mood, by }: DemoStep): FarmFrame {
  const chain = trucks[0]?.[1] || farms[0]!.herd.includes('cow');
  return {
    number: 0,
    farms,
    places: farms[0]!.places,
    trays: chain ? [1, 1, 0] : [1, 0, 0],
    trucks,
    leaves: by === undefined ? null : { n: 1, truck: by, who: by },
    nights: 0,
    late: false,
    gone: null,
    noes: 0,
    mood: mood ?? 'play',
    glad: by ?? 0,
  };
}

const SUMMARY: Readonly<Record<DemoKind, FarmMessageKey>> = {
  order: 'summaryOrder',
  chain: 'summaryChain',
  match: 'summaryMatch',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-farm-demo',
  imports: [FarmBeast, FarmGood, FarmLabels, FarmScene, FilmCaption, FilmControls],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <div class="scene">
          <app-farm-scene [frame]="frame()" [width]="stage.width" [height]="stage.scene" />
          <app-farm-labels [frame]="frame()" [at]="layout()" />
        </div>
        <div class="desk">
          <span class="card" [class.pressed]="step().finger === 'buy'">
            <app-farm-beast [kind]="offer().beast" />
            <span class="price">
              @for (part of price(); track part.good) {
                {{ part.count }}<app-farm-good [kind]="part.good" />
              }
            </span>
            <span class="gives">
              <svg viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" /></svg>
              +{{ gives().count }}<app-farm-good [kind]="gives().good" />
            </span>
          </span>
          <span class="night" [class.pressed]="step().finger === 'night'">
            <svg viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" /></svg>
          </span>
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
  styleUrl: './farm-demo.css',
})
export class FarmDemo {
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
  protected readonly frame = computed(() => demoFrame(this.step()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly offer = computed(() => DEMO_OFFER[this.kind()]);
  protected readonly price = computed(() => partsOf(this.offer().price));
  protected readonly gives = computed(() => givenBy(this.offer().beast));
  protected readonly layout = computed(() =>
    layoutFor(STAGE.width, STAGE.scene, shapeOf(this.frame())),
  );
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const low = STAGE.scene + 34;
    if (finger === 'buy') return `96px ${low}px`;
    if (finger === 'night') return `308px ${low}px`;
    if (finger !== 'truck') return `372px ${STAGE.height + 30}px`;
    const at = this.layout();
    const { x, z } = at.trucks[0]!;
    const spot = project(at, x, 0.3, z);
    return `${spot.x - 8}px ${spot.y + 4}px`;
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

  protected t(key: FarmMessageKey) {
    return farmText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
