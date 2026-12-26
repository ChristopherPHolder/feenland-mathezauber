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
import { type Cell, cellOf, cellsOf, crossings, unitsOf } from './popup-cross';
import { frameOf, needsOf } from './popup-frame';
import {
  isDone,
  left,
  pickStrip,
  place,
  type PopupPlay,
  put,
  startPlay,
  tapCell,
  touch,
} from './popup-game';
import { cellButton, pictureButton, popupLayout } from './popup-layout';
import { popupText, type PopupMessageKey } from './popup-messages';
import { hasRiddle, RIDDLES } from './popup-riddles';
import { PopupScene } from './popup-scene';
import { VERSES } from './popup-verses';
import {
  type FilmKind,
  openPage,
  type PageSpec,
  type PopupPage,
  popupStages,
} from './popup-stages';

type Finger =
  | { readonly on: 'key'; readonly letter: string }
  | { readonly on: 'cell'; readonly cell: Cell }
  | { readonly on: 'picture'; readonly n: number }
  | { readonly on: 'strip'; readonly n: number };
/** One picture of a film. */
export interface DemoStep {
  readonly caption: PopupMessageKey;
  readonly ms: number;
  readonly play: PopupPlay;
  readonly lit: ReadonlySet<Cell>;
  readonly finger?: Finger;
}

/** The small pages of the films: made like those of the levels, in the words of every language. */
const PAGES: Readonly<Record<FilmKind, PageSpec>> = {
  write: { kind: 'write', words: 1, to: 0.1 },
  cross: { kind: 'write', words: 2, to: 0.16 },
  mend: { kind: 'mend', words: 1, from: 0.1, to: 0.4, extra: 2 },
  blot: { kind: 'write', words: 2, to: 0.2, blots: 1 },
  place: { kind: 'place', words: 3, to: 0.3 },
  read: { kind: 'write', words: 1, to: 0.3, extra: 1, reads: 'riddle' },
  label: { kind: 'place', words: 2, to: 0.35, labels: true },
  vowels: { kind: 'write', words: 1, from: 0.4, to: 0.7, vowels: true },
  swap: { kind: 'swap', words: 1, to: 0.25, swaps: 1 },
  parts: { kind: 'write', words: 1, to: 1, extra: 2, parts: true },
  find: { kind: 'find', words: 2, to: 0.4 },
  rhyme: { kind: 'write', words: 1, to: 0.35, extra: 1, reads: 'verse' },
};
export const demoPage = (kind: FilmKind, locale: Locale): PopupPage =>
  openPage(PAGES[kind], locale, new Set(), seeded(5));

export function demoSteps(kind: FilmKind, locale: Locale): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  const page = demoPage(kind, locale);
  let play = startPlay(page);
  const show = (caption: PopupMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({ caption, ms, play, lit: new Set(), ...more });
  /** Letter for letter, until the word is there. */
  const writes = (caption: PopupMessageKey, n: number) => {
    const slot = page.slots[n]!;
    for (const [k, letter] of unitsOf(slot).entries()) {
      if (play.letters.has(cellOf(slot, k))) continue;
      show(caption, k ? 420 : 620, { finger: { on: 'key', letter } });
      play = put(play, letter)!.play;
      show(caption, 240, { finger: { on: 'key', letter } });
    }
  };
  /** The finger on a square, and what comes of it. */
  const taps = (caption: PopupMessageKey, cell: Cell) => {
    show(caption, 900, { finger: { on: 'cell', cell } });
    play = touch(play, cell).play;
    show(caption, 700, { finger: { on: 'cell', cell } });
  };
  const ends = () => show('capJumps', 2400);
  const twice = crossings(page.slots);
  switch (kind) {
    case 'write':
      show('capLook', 1900);
      writes('capTap', 0);
      ends();
      break;
    case 'read':
      show('capRead', 3400);
      show('capLook', 1500);
      writes('capTap', 0);
      ends();
      break;
    case 'rhyme':
      show('capRhyme', 4200);
      writes('capTap', 0);
      ends();
      break;
    case 'vowels':
      show('capGone', 2200);
      writes('capBack', 0);
      ends();
      break;
    case 'parts':
      show('capParts', 1900);
      writes('capPart', 0);
      ends();
      break;
    case 'swap': {
      show('capShaken', 2200);
      const off = cellsOf(page.slots[0]!).filter(
        (cell, k) => play.letters.get(cell) !== page.slots[0]!.text[k],
      );
      for (const cell of off) taps('capSwap', cell);
      ends();
      break;
    }
    case 'find':
      show('capHidden', 2200);
      page.slots.forEach((slot, n) => {
        const cells = cellsOf(slot);
        taps('capFirst', cells[0]!);
        taps('capLast', cells.at(-1)!);
        if (n < page.slots.length - 1) show('capLast', 1300);
      });
      ends();
      break;
    case 'cross': {
      show('capLook', 1500);
      writes('capTap', play.active!);
      show('capJumps', 1700);
      const next = play.active!;
      show('capShared', 2000, { lit: twice });
      writes('capNext', next);
      ends();
      break;
    }
    case 'blot': {
      const blot = page.clues.indexOf('blot');
      show('capBlot', 1800, { finger: { on: 'picture', n: blot } });
      writes('capKnown', 1 - blot);
      show('capKnown', 1500);
      show('capHelps', 2000, { lit: twice });
      writes('capHelps', blot);
      ends();
      break;
    }
    case 'mend': {
      const [cell] = [...page.misprints.keys()];
      show('capWrong', 2600);
      show('capTapIt', 700, { finger: { on: 'cell', cell: cell! } });
      play = tapCell(play, cell!);
      show('capTapIt', 900, { finger: { on: 'cell', cell: cell! } });
      const slot = page.slots[0]!;
      const letter = slot.text[cellsOf(slot).indexOf(cell!)]!;
      show('capBetter', 900, { finger: { on: 'key', letter } });
      play = put(play, letter)!.play;
      ends();
      break;
    }
    case 'label':
    case 'place': {
      const [first, then]: [PopupMessageKey, PopupMessageKey] =
        kind === 'label' ? ['capReadWord', 'capPicture'] : ['capCount', 'capPlace'];
      show(first, 1500);
      for (const n of page.strips) {
        show(first, 700, { finger: { on: 'strip', n } });
        play = pickStrip(play, n);
        show(first, 700, { finger: { on: 'strip', n } });
        // Not where two words cross: this place and no other.
        const cells = cellsOf(page.slots[n]!);
        const cell = cells.find((one) => !twice.has(one)) ?? cells[0]!;
        show(then, 900, { finger: { on: 'cell', cell } });
        play = place(play, n, n).play;
        show(isDone(play) ? 'capJumps' : then, isDone(play) ? 2400 : 900);
      }
      break;
    }
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The book takes the upper part, the letters the lower one. */
export const SCENE_HIGH = 290;
const KEY = 50;
const GAP = 7;
const ACROSS = 9;

const SUMMARY: Readonly<Record<FilmKind, PopupMessageKey>> = {
  write: 'filmWrite',
  cross: 'filmCross',
  mend: 'filmMend',
  blot: 'filmBlot',
  place: 'filmPlace',
  read: 'filmRead',
  label: 'filmLabel',
  vowels: 'filmVowels',
  swap: 'filmSwap',
  parts: 'filmParts',
  find: 'filmFind',
  rhyme: 'filmRhyme',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-popup-demo',
  imports: [FilmCaption, FilmControls, PopupScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-popup-scene
          [frame]="frame()"
          [width]="stage.width"
          [height]="sceneHigh()"
          [style.height.px]="sceneHigh()"
        />
        <div class="desk" [class.bare]="bare()">
          @if (sentence(); as sentence) {
            <p class="sentence">{{ sentence }}</p>
          }
          @for (one of keys(); track one.letter) {
            <span
              class="key"
              [class.none]="!one.count"
              [style.width.px]="wide()"
              [style.left.px]="one.x"
              [style.top.px]="one.y"
              >{{ one.letter }}</span
            >
          }
          @for (one of strips(); track one.n) {
            <span
              class="strip"
              [class.picked]="one.picked"
              [class.done]="one.done"
              [style.left.px]="one.x"
              [style.top.px]="one.y"
              >{{ one.text }}</span
            >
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
  styleUrl: './popup-demo.css',
})
export class PopupDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<FilmKind>();

  protected readonly stage = STAGE;
  protected readonly steps = computed(() => demoSteps(this.kind(), this.i.locale()));
  private readonly page = computed(() => this.steps()[0]!.play.page);
  /** Everything happens in the book: it gets the whole picture. */
  protected readonly bare = computed(() => /^(swap|find)$/.test(this.page().kind));
  protected readonly sceneHigh = computed(() => (this.bare() ? STAGE.height : SCENE_HIGH));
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
    const { play, lit } = this.step();
    const land = popupStages.find(({ film }) => film === this.kind())!.stage;
    return frameOf(play, { page: 1, land, lit, mood: isDone(play) ? 'glad' : 'play' });
  });
  protected readonly sentence = computed(() => {
    const { toy } = this.page().slots[0]!;
    const locale = this.i.locale();
    if (this.kind() === 'rhyme') return VERSES[locale][toy] ?? null;
    return this.kind() === 'read' && hasRiddle(toy) ? RIDDLES[locale][toy] : null;
  });
  /** Parts of words need broader tiles. */
  protected readonly wide = computed(() => (this.kind() === 'parts' ? KEY * 2 : KEY));
  /** The letters in the desk, in one row or two: their middles. */
  protected readonly keys = computed(() => {
    const { play } = this.step();
    const { piles } = play.page;
    const wide = this.wide();
    const most = wide > KEY ? 5 : ACROSS;
    const rows = Math.ceil(piles.length / most);
    const across = Math.ceil(piles.length / rows);
    const top = (this.sentence() ? 46 : 0) + 8;
    const high = STAGE.height - SCENE_HIGH - top - 8;
    return piles.map(({ letter }, n) => {
      const row = Math.floor(n / across);
      const inRow = Math.min(across, piles.length - row * across);
      return {
        letter,
        count: left(play, letter),
        x: STAGE.width / 2 + ((n % across) - (inRow - 1) / 2) * (wide + GAP),
        y: top + high / 2 + (row - (rows - 1) / 2) * (KEY + GAP),
      };
    });
  });
  protected readonly strips = computed(() => {
    const { page, solved, picked } = this.step().play;
    return page.strips.map((n, k) => ({
      n,
      text: page.slots[n]!.text,
      done: solved[n]!,
      picked: picked === n,
      x: STAGE.width / 2 + (k - (page.strips.length - 1) / 2) * 172,
      y: (STAGE.height - SCENE_HIGH) / 2,
    }));
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  private readonly layout = computed(() =>
    popupLayout(STAGE.width, this.sceneHigh(), needsOf(this.frame(), false)),
  );
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const point = (x: number, y: number) => `${x - 15}px ${y}px`;
    if (!finger) return point(STAGE.width - 40, STAGE.height + 30);
    if (finger.on === 'key') {
      const key = this.keys().find(({ letter }) => letter === finger.letter)!;
      return point(key.x, SCENE_HIGH + key.y + 6);
    }
    if (finger.on === 'strip') {
      const strip = this.strips().find(({ n }) => n === finger.n)!;
      return point(strip.x, SCENE_HIGH + strip.y + 8);
    }
    const at = this.layout();
    if (finger.on === 'picture') {
      const { x, y } = pictureButton(at, finger.n);
      return point(x, y + 8);
    }
    const [cx, cy] = finger.cell.split(',').map(Number);
    const { x, y } = cellButton(at, cx!, cy!);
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
  protected t(key: PopupMessageKey) {
    return popupText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
