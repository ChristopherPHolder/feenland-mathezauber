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
import { TurtleTile } from './turtle-art';
import { settlers, type TurtleFrame } from './turtle-frame';
import { joinsOf } from './turtle-game';
import {
  coveredBy,
  fallsOf,
  type Field,
  lay,
  type Land,
  type Place,
  regionsOf,
  settled,
  type Shell,
  type Spot,
  type Tile,
} from './turtle-land';
import { layoutFor, spotBox } from './turtle-layout';
import { turtleText, type TurtleMessageKey } from './turtle-messages';
import { TurtleScene } from './turtle-scene';
import type { TurtleStage } from './turtle-stages';

/** The films: animals that hop out at once, fields times houses, the neighbour, and what is new. */
export type DemoKind = 'add' | 'times' | 'rival' | NonNullable<TurtleStage['film']>;
export const demoOf = ({
  film,
  harvest,
  rival,
}: Pick<TurtleStage, 'film' | 'harvest' | 'rival'>): DemoKind =>
  film ?? (rival ? 'rival' : harvest === 'add' ? 'add' : 'times');

/** One picture of a film. */
export interface DemoStep {
  readonly caption: TurtleMessageKey;
  readonly ms: number;
  readonly shell: Shell;
  readonly rival?: Shell;
  readonly offer: readonly Tile[];
  /** The tile in the hand, and where it hovers. */
  readonly picked?: number;
  readonly place?: Place;
  /** A tile of the row, the button, a spot of the shell, or nowhere. */
  readonly finger: number | 'lay' | { readonly spot: number } | null;
  /** Animals on every field of landscapes with a house. */
  readonly out?: boolean;
  /** The landscape that is counted. */
  readonly counting?: Land;
  readonly sum?: TurtleMessageKey;
  readonly walk?: boolean;
}

const field = (land: Land, houses = 0): Field => ({ land, houses });
const tile = (id: number, one: Field, two: Field): Tile => ({ id, halves: [one, two] });
const WOOD = field('forest');
const LAKE = field('lake');
const MEADOW = field('meadow');

/** The film's shell: four by three, a wood on the left and a lake on the right. */
const START: Shell = {
  cols: 4,
  rows: 3,
  spots: [
    ...[null, null, null, null],
    ...[field('forest', 1), null, null, field('lake', 1)],
    ...[null, null, null, null],
  ],
};
const OFFER = [tile(1, WOOD, LAKE), tile(2, MEADOW, LAKE), tile(3, WOOD, WOOD)];
const HOUSED = [tile(1, LAKE, MEADOW), tile(2, WOOD, field('forest', 1)), tile(3, MEADOW, WOOD)];
/** The next one that drifts in. */
const NEXT = tile(4, LAKE, WOOD);
const swapped = (offer: readonly Tile[], index: number) =>
  offer.map((one, n) => (n === index ? NEXT : one));

/** The film's shell with other fields on it from the start. */
const shellWith = (at: Readonly<Record<number, Spot>>, guests?: Shell['guests']): Shell => ({
  cols: 4,
  rows: 3,
  spots: Array.from({ length: 12 }, (_, spot) => at[spot] ?? null),
  ...(guests && { guests }),
});
/** Takes the first tile of the row, holds it over its place and lays it. */
function layFirst(
  shell: Shell,
  one: Tile,
  place: Place,
  caption: TurtleMessageKey,
  out = false,
): { readonly steps: readonly DemoStep[]; readonly after: Pick<DemoStep, 'shell' | 'offer'> } {
  const offer = [one, OFFER[1]!, tile(3, LAKE, WOOD)];
  const base = { shell, offer, out };
  const [spot] = coveredBy(shell, place)!;
  return {
    steps: [
      { ...base, caption: 'capPick', ms: 1500, finger: 0 },
      { ...base, caption, ms: 2100, picked: 0, place, finger: { spot } },
      { ...base, caption: 'capLay', ms: 1200, picked: 0, place, finger: 'lay' },
    ],
    after: { shell: lay(shell, one, place), offer: swapped(offer, 0) },
  };
}

export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  if (kind === 'join') {
    const start = shellWith({ 4: field('forest', 1), 7: field('forest', 1) });
    const { steps, after } = layFirst(
      start,
      tile(1, WOOD, WOOD),
      { at: 5, turn: 0 },
      'capJoin',
      true,
    );
    const rest = { ...after, finger: null, out: true };
    return [
      ...steps,
      { ...rest, caption: 'capHouses', ms: 1900, counting: 'forest' },
      { ...rest, caption: 'capTimes', ms: 2800, counting: 'forest', sum: 'capSum' },
    ];
  }
  if (kind === 'guest') {
    const start = shellWith({ 4: field('forest', 1), 7: WOOD }, { 6: 'forest' });
    const { steps, after } = layFirst(
      start,
      tile(1, WOOD, WOOD),
      { at: 5, turn: 0 },
      'capGuestPlace',
    );
    const rest = { ...after, finger: null };
    return [
      { ...steps[0]!, caption: 'capGuest', ms: 2300, finger: { spot: 6 } },
      ...steps,
      { ...rest, caption: 'capBuilds', ms: 2200, counting: 'forest' },
      { ...rest, caption: 'capTimes', ms: 2600, counting: 'forest', out: true, sum: 'capSum' },
    ];
  }
  if (kind === 'rainbow') {
    const start = shellWith({ 4: field('forest', 2), 5: 'rainbow', 9: field('lake', 1) });
    const { steps, after } = layFirst(start, tile(1, WOOD, LAKE), { at: 6, turn: 1 }, 'capRainbow');
    const rest = { ...after, finger: null, out: true };
    return [
      ...steps,
      { ...rest, caption: 'capIsWood', ms: 2600, counting: 'forest', sum: 'capSumWood' },
      { ...rest, caption: 'capIsLake', ms: 2800, counting: 'lake', sum: 'capSumLake' },
    ];
  }
  if (kind === 'river') {
    const start = shellWith({ 4: field('lake', 1), 5: LAKE, 1: MEADOW });
    const { steps, after } = layFirst(start, tile(1, LAKE, LAKE), { at: 6, turn: 0 }, 'capRiver');
    return [
      { ...steps[0]!, caption: 'capWish', ms: 2300, finger: null },
      ...steps,
      { ...after, caption: 'capPrize', ms: 2800, finger: null, sum: 'capTen' },
    ];
  }
  if (kind === 'times') {
    const place: Place = { at: 5, turn: 0 };
    const third: Place = { at: 8, turn: 0 };
    const first = lay(START, HOUSED[1]!, place);
    const offer = swapped(HOUSED, 1);
    const full = lay(first, tile(9, WOOD, MEADOW), third);
    return [
      { caption: 'capPick', ms: 1700, shell: START, offer: HOUSED, finger: 1 },
      {
        caption: 'capPlace',
        ms: 1700,
        shell: START,
        offer: HOUSED,
        picked: 1,
        place,
        finger: { spot: 5 },
      },
      {
        caption: 'capLay',
        ms: 1300,
        shell: START,
        offer: HOUSED,
        picked: 1,
        place,
        finger: 'lay',
      },
      { caption: 'capHouses', ms: 1900, shell: full, offer, finger: null, counting: 'forest' },
      {
        caption: 'capTimes',
        ms: 2300,
        shell: full,
        offer,
        finger: null,
        counting: 'forest',
        out: true,
      },
      {
        caption: 'capSum',
        ms: 2600,
        shell: full,
        offer,
        finger: null,
        counting: 'forest',
        out: true,
        sum: 'capSum',
      },
    ];
  }
  const away: Place = { at: 1, turn: 0 };
  const place: Place = { at: 5, turn: 0 };
  const next = lay(START, OFFER[0]!, place);
  const offer = swapped(OFFER, 0);
  if (kind === 'rival') {
    const theirs = lay(START, offer[2]!, { at: 0, turn: 0 });
    const left = offer.map((one, n) => (n === 2 ? tile(5, MEADOW, LAKE) : one));
    const base = { rival: START, offer: OFFER, shell: START } as const;
    return [
      { ...base, caption: 'capPick', ms: 1600, finger: 0 },
      { ...base, caption: 'capPlace', ms: 1500, picked: 0, place, finger: { spot: 5 } },
      { ...base, caption: 'capLay', ms: 1200, picked: 0, place, finger: 'lay' },
      { ...base, caption: 'capRival', ms: 1500, shell: next, offer, finger: null },
      {
        caption: 'capRival',
        ms: 1600,
        shell: next,
        rival: theirs,
        offer: left,
        finger: null,
      },
      {
        caption: 'capBigger',
        ms: 2400,
        shell: next,
        rival: theirs,
        offer: left,
        finger: null,
        out: true,
      },
    ];
  }
  return [
    { caption: 'capPick', ms: 1700, shell: START, offer: OFFER, finger: 0, out: true },
    {
      caption: 'capPick',
      ms: 1100,
      shell: START,
      offer: OFFER,
      picked: 0,
      place: away,
      finger: { spot: 1 },
      out: true,
    },
    {
      caption: 'capPlace',
      ms: 1900,
      shell: START,
      offer: OFFER,
      picked: 0,
      place,
      finger: { spot: 5 },
      out: true,
    },
    {
      caption: 'capLay',
      ms: 1300,
      shell: START,
      offer: OFFER,
      picked: 0,
      place,
      finger: 'lay',
      out: true,
    },
    { caption: 'capHop', ms: 2600, shell: next, offer, finger: null, out: true },
  ];
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 214 } as const;

export function demoFrame(step: DemoStep): TurtleFrame {
  const { shell, rival = null, offer, picked, place } = step;
  const regions = regionsOf(shell);
  const counted = regions.find(({ land, houses }) => houses && land === step.counting) ?? null;
  const covered = place && coveredBy(shell, place);
  return {
    game: 0,
    shell,
    rival,
    held:
      picked === undefined || !covered
        ? null
        : {
            tile: settled(shell, offer[picked]!, covered),
            place,
            joins: joinsOf(shell, offer[picked]!, place),
          },
    last: [],
    rivalLast: [],
    ...settlers(
      shell,
      regions.filter((region) => step.out && (!step.counting || region === counted)),
    ),
    falls: fallsOf(shell, [{ kind: 'river', land: 'lake' }]),
    counting: counted,
    laid: 0,
    misses: 0,
    cheers: 0,
    gulls: 0,
    mood: step.counting ? 'count' : 'build',
  };
}

const SUMMARY: Readonly<Record<DemoKind, TurtleMessageKey>> = {
  add: 'summaryAdd',
  times: 'summaryTimes',
  rival: 'summaryRival',
  join: 'summaryJoin',
  guest: 'summaryGuest',
  rainbow: 'summaryRainbow',
  river: 'summaryRiver',
};
/** The middles of the three tiles and of the button in the row, in the film's units. */
const TILES = [58, 156, 254];
const BUTTON = 350;

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-turtle-demo',
  imports: [FilmCaption, FilmControls, TurtleScene, TurtleTile],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-turtle-scene [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        @if (step().sum; as sum) {
          <p class="sum">{{ t(sum) }}</p>
        }
        <div class="tools">
          @for (one of step().offer; track one.id) {
            <span
              class="tool"
              [class.picked]="step().picked === $index"
              [class.pressed]="step().finger === $index"
              ><app-turtle-tile [tile]="one"
            /></span>
          }
          <span class="lay" [class.ready]="step().place" [class.pressed]="step().finger === 'lay'">
            <svg viewBox="0 0 24 24"><path d="M12 4v14M5 12l7 7 7-7" /></svg>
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
  styleUrl: './turtle-demo.css',
})
export class TurtleDemo {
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

  protected readonly finger = computed(() => {
    const { finger, shell, rival } = this.step();
    const y = STAGE.height + 34;
    if (finger === null) return `372px ${y + 30}px`;
    if (typeof finger === 'object') {
      const at = layoutFor(STAGE.width, STAGE.height, shell, { rival: !!rival });
      const box = spotBox(at, finger.spot);
      return `${box.x + box.width * 0.5 - 6}px ${box.y + box.height * 0.55}px`;
    }
    return `${(finger === 'lay' ? BUTTON : TILES[finger]!) - 8}px ${y}px`;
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

  protected t(key: TurtleMessageKey) {
    return turtleText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
