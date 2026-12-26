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
import { frameOf } from './hotel-frame';
import { type HotelPlay, pick, put, ring, startPlay } from './hotel-game';
import { hotelLayout } from './hotel-layout';
import { HotelLetter } from './hotel-letter';
import { type HotelMessageKey, hotelText } from './hotel-messages';
import type { Room, Spot } from './hotel-room';
import { HotelScene } from './hotel-scene';
import type { FilmKind } from './hotel-stages';
import { keyOf, type Thing, type ThingKey } from './hotel-things';
import type { Letter, Say } from './hotel-wishes';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: HotelMessageKey;
  readonly ms: number;
  readonly play: HotelPlay;
  /** Where the finger is: at a thing, at a place in the room or at the bell. */
  readonly finger: { readonly thing: ThingKey } | { readonly spot: Spot } | 'bell' | null;
  /** What the finger carries. */
  readonly carries: ThingKey | null;
}

const ROOM: Room = { floor: ['bed', 'table', 'chest'] };
const letterOf = (
  lines: readonly Say[],
  things: readonly Thing[],
  start: Readonly<Record<ThingKey, Spot>> = {},
  room: Room = ROOM,
): Letter => ({
  room,
  guest: 1,
  lines,
  things,
  start: Object.fromEntries(things.map((one) => [keyOf(one), start[keyOf(one)] ?? null])),
});
const paint = (kind: Thing['kind'], color: Thing['color']): Thing => ({ kind, color });

interface Film {
  readonly letter: Letter;
  /** What is said while the child reads. */
  readonly reads: readonly HotelMessageKey[];
  readonly take: HotelMessageKey;
  readonly moves: readonly (readonly [ThingKey, Spot])[];
}
/** A letter like those of the levels, always the same one. */
export const FILMS: Readonly<Record<FilmKind, Film>> = {
  put: {
    letter: letterOf(
      [{ t: 'put', thing: { kind: 'teddy' }, claim: { rel: 'on', piece: 'bed' }, way: 0 }],
      [{ kind: 'apple' }, { kind: 'teddy' }, { kind: 'key' }],
    ),
    reads: ['capRead'],
    take: 'capTake',
    moves: [['teddy', 'on bed']],
  },
  beside: {
    letter: letterOf(
      [{ t: 'put', thing: { kind: 'hat' }, claim: { rel: 'between', piece: 'bed', other: 'table' }, way: 0 }], // prettier-ignore
      [{ kind: 'hat' }, { kind: 'cup' }, { kind: 'lamp' }],
    ),
    reads: ['capRead'],
    take: 'capTake',
    moves: [['hat', 'gap 1']],
  },
  not: {
    letter: letterOf(
      [{ t: 'notThis', thing: paint('hat', 'blue'), other: paint('hat', 'red'), claim: { rel: 'on', piece: 'table' } }], // prettier-ignore
      [paint('hat', 'red'), { kind: 'apple' }, paint('hat', 'blue')],
    ),
    reads: ['capRead', 'capNot'],
    take: 'capTake',
    moves: [['blue hat', 'on table']],
  },
  about: {
    letter: letterOf(
      [{ t: 'about', thing: paint('ball', 'red'), claim: { rel: 'under', piece: 'bed' } }],
      [paint('ball', 'green'), paint('ball', 'red'), { kind: 'lamp' }],
    ),
    reads: ['capRead', 'capIt'],
    take: 'capTake',
    moves: [['red ball', 'under bed']],
  },
  need: {
    letter: letterOf(
      [{ t: 'need', thing: { kind: 'book' }, claim: { rel: 'on', piece: 'bed' } }],
      [{ kind: 'umbrella' }, { kind: 'cake' }, { kind: 'book' }],
    ),
    reads: ['capRead', 'capNeed'],
    take: 'capTake',
    moves: [['book', 'on bed']],
  },
  all: {
    letter: letterOf(
      [{ t: 'allKind', kind: 'cup', claim: { rel: 'on', piece: 'table' } }],
      [paint('cup', 'red'), { kind: 'key' }, paint('cup', 'blue'), paint('cup', 'yellow')],
    ),
    reads: ['capRead'],
    take: 'capAll',
    moves: [
      ['red cup', 'on table'],
      ['blue cup', 'on table'],
      ['yellow cup', 'on table'],
    ],
  },
  chat: {
    letter: letterOf(
      [
        { t: 'chat', n: 0 },
        { t: 'put', thing: { kind: 'lamp' }, claim: { rel: 'on', piece: 'table' }, way: 0 },
      ],
      [{ kind: 'lamp' }, { kind: 'teddy' }, { kind: 'apple' }],
    ),
    reads: ['capChat', 'capWish'],
    take: 'capTake',
    moves: [['lamp', 'on table']],
  },
  fix: {
    letter: letterOf(
      [
        { t: 'put', thing: { kind: 'hat' }, claim: { rel: 'on', piece: 'bed' }, way: 0 },
        { t: 'put', thing: { kind: 'ball' }, claim: { rel: 'under', piece: 'table' }, way: 0 },
      ],
      [{ kind: 'hat' }, { kind: 'ball' }],
      { hat: 'on bed', ball: 'in chest' },
    ),
    reads: ['capCheck'],
    take: 'capFix',
    moves: [['ball', 'under table']],
  },
  sofa: {
    letter: letterOf(
      [
        { t: 'put', thing: { kind: 'teddy' }, claim: { rel: 'behind', piece: 'sofa' }, way: 0 },
        { t: 'put', thing: { kind: 'ball' }, claim: { rel: 'before', piece: 'sofa' }, way: 0 },
      ],
      [{ kind: 'ball' }, { kind: 'cup' }, { kind: 'teddy' }],
      {},
      { floor: ['table', 'sofa', 'chest'] },
    ),
    reads: ['capRead', 'capSofa'],
    take: 'capTake',
    moves: [
      ['teddy', 'behind sofa'],
      ['ball', 'before sofa'],
    ],
  },
  neither: {
    letter: letterOf(
      [{ t: 'neither', thing: paint('hat', 'yellow'), others: [paint('hat', 'red'), paint('hat', 'blue')], claim: { rel: 'on', piece: 'table' } }], // prettier-ignore
      [paint('hat', 'red'), paint('hat', 'yellow'), paint('hat', 'blue')],
    ),
    reads: ['capRead', 'capNeither'],
    take: 'capTake',
    moves: [['yellow hat', 'on table']],
  },
  same: {
    letter: letterOf(
      [{ t: 'same', thing: { kind: 'key' }, other: { kind: 'lamp' } }],
      [{ kind: 'cake' }, { kind: 'key' }, { kind: 'lamp' }, { kind: 'hat' }],
      { lamp: 'on table', hat: 'on bed' },
    ),
    reads: ['capRead', 'capSame'],
    take: 'capTake',
    moves: [['key', 'on table']],
  },
  blot: {
    letter: letterOf(
      [{ t: 'blot', thing: { kind: 'hat' }, claim: { rel: 'under', piece: 'bed' } }],
      [{ kind: 'cup' }, { kind: 'hat' }, { kind: 'apple' }],
    ),
    reads: ['capBlot', 'capBlotNext'],
    take: 'capTake',
    moves: [['hat', 'under bed']],
  },
  swap: {
    letter: letterOf(
      [{ t: 'swap', thing: { kind: 'hat' }, other: { kind: 'ball' } }],
      [{ kind: 'hat' }, { kind: 'ball' }, { kind: 'lamp' }],
      { hat: 'on bed', ball: 'in chest', lamp: 'on table' },
    ),
    reads: ['capRead', 'capSwap'],
    take: 'capTake',
    moves: [
      ['hat', 'in chest'],
      ['ball', 'on bed'],
    ],
  },
  ps: {
    letter: letterOf(
      [
        { t: 'once', thing: { kind: 'teddy' }, claim: { rel: 'on', piece: 'bed' }, way: 0 },
        { t: 'ps', sort: 'place', thing: { kind: 'teddy' }, claim: { rel: 'in', piece: 'chest' } },
      ],
      [{ kind: 'apple' }, { kind: 'teddy' }, { kind: 'key' }],
    ),
    reads: ['capRead', 'capEnd', 'capPs'],
    take: 'capTake',
    moves: [['teddy', 'in chest']],
  },
  if: {
    letter: letterOf(
      [{ t: 'if', piece: 'tub', thing: { kind: 'ball' }, claim: { rel: 'in', piece: 'chest' }, other: { rel: 'under', piece: 'bed' } }], // prettier-ignore
      [{ kind: 'ball' }, { kind: 'cake' }, { kind: 'umbrella' }],
    ),
    reads: ['capRead', 'capIf'],
    take: 'capTake',
    moves: [['ball', 'under bed']],
  },
};

export function demoSteps(kind: FilmKind): readonly DemoStep[] {
  const { letter, reads, take, moves } = FILMS[kind];
  const steps: DemoStep[] = [];
  let play = startPlay(letter);
  const show = (
    caption: HotelMessageKey,
    ms: number,
    finger: DemoStep['finger'] = null,
    carries: ThingKey | null = null,
  ) => steps.push({ caption, ms, play, finger, carries });
  for (const caption of reads) show(caption, 2600);
  for (const [thing, spot] of moves) {
    show(take, 1000, { thing });
    play = pick(play, thing);
    show('capPut', 1100, { spot }, thing);
    play = put(play, thing, spot);
    show('capPut', 600);
  }
  show('capRing', 1300, 'bell');
  play = ring(play).play;
  show('capGlad', 3000);
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The room takes the upper part, the letter the lower one. */
export const SCENE_HIGH = 268;
const KINDS = Object.keys(FILMS);

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-hotel-demo',
  imports: [FilmCaption, FilmControls, HotelLetter, HotelScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-hotel-scene class="in-film" [frame]="frame()" [layout]="layout()" [carry]="carry()" />
        <div class="desk">
          <app-hotel-letter
            quiet
            [letter]="step().play.letter"
            [marks]="step().play.marks"
            [face]="step().play.solved ? 'glad' : 'calm'"
          />
          <span class="bell" [class.on]="step().finger === 'bell'">
            <svg viewBox="0 0 32 32">
              <path d="M4 24a12 12 0 0 1 24 0zM2 28h28M16 12V8M12.500 7h7" />
            </svg>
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
        [count]="shot(steps().length - 1)"
        [current]="shot(shown())"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t('film') }}</p>
  `,
  styleUrl: './hotel-demo.css',
})
export class HotelDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<FilmKind>();

  protected readonly steps = computed(() => demoSteps(this.kind()));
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
      guestMood: play.solved ? 'glad' : 'out',
    });
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly layout = computed(() => {
    const { room, things } = FILMS[this.kind()].letter;
    return hotelLayout(STAGE.width, SCENE_HIGH, { room, things: things.length, timed: false });
  });
  /** Where the finger points, in pixels of the film. */
  private readonly point = computed((): readonly [number, number] => {
    const { finger } = this.step();
    const { tray, spots } = this.layout();
    if (!finger) return [STAGE.width - 30, STAGE.height + 30];
    if (finger === 'bell') return [STAGE.width - 58, STAGE.height - 60];
    const lying = 'thing' in finger ? this.frame().things.find((one) => one.key === finger.thing)! : null; // prettier-ignore
    const spot = 'spot' in finger ? finger.spot : lying!.spot;
    const { x, y, size } = spot ? spots[spot]! : tray[lying!.n]!;
    return [x, y - size * 0.5];
  });
  protected readonly finger = computed(() => {
    const [x, y] = this.point();
    return `${x - 15}px ${y}px`;
  });
  protected readonly carry = computed(() => {
    const { carries } = this.step();
    if (!carries) return null;
    const [x, y] = this.point();
    return { key: carries, x, y };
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
  protected t(key: HotelMessageKey) {
    return hotelText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
