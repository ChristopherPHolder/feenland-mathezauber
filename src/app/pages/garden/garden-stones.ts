import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Box, DEFAULT_SIZE, GardenPose, poseFor, stoneQuad } from './garden-layout';

/** One stone of the cut-out as the overlay places it. */
interface PlacedStone {
  readonly stone: number;
  readonly blank: boolean;
  readonly selected: boolean;
  readonly name: string;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Where a stone's tap target goes: the upright box inside the stone's square on screen. Seen
 * at a tilt a square is wider at the front than at the back, so the boxes around two
 * neighbours would overlap along their slanted shared edge; the boxes inside never do.
 */
export function stoneTarget(pose: GardenPose, stone: number, width: number, height: number): Box {
  const [backLeft, backRight, frontRight, frontLeft] = stoneQuad(pose, stone, width, height, 0.5);
  const left = Math.max(backLeft.x, frontLeft.x);
  const right = Math.min(backRight.x, frontRight.x);
  const top = Math.max(backLeft.y, backRight.y);
  const bottom = Math.min(frontLeft.y, frontRight.y);
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * The tap targets of a cut-out (or of the whole garden), laid exactly over its stones in the
 * scene behind. The scene
 * (3D or flat) draws the stones and their numbers; this layer is see-through and only carries
 * the buttons, their names for screen readers, the focus ring and the "tap here" halo. Both
 * stand on `poseFor` and `stoneQuad` from `garden-layout.ts`, so they agree to the pixel.
 *
 * Give it the same box as the scene: it measures itself.
 */
@Component({
  selector: 'app-garden-stones',
  template: `<div class="stones" role="group" [attr.aria-label]="label()">
    @for (place of placed(); track place.stone) {
      @if (place.blank) {
        <button
          type="button"
          class="stone-target"
          [class.is-guided]="guided()"
          [attr.data-stone]="place.stone"
          [attr.aria-label]="place.name"
          [attr.aria-pressed]="roving() ? null : place.selected"
          [attr.tabindex]="roving() ? (place.stone === tabStop() ? 0 : -1) : null"
          [disabled]="disabled()"
          (focus)="focused.set(place.stone)"
          [style.left.%]="place.left"
          [style.top.%]="place.top"
          [style.width.%]="place.width"
          [style.height.%]="place.height"
          (click)="pick.emit(place.stone)"
        ></button>
      } @else {
        <span
          class="stone-shown"
          role="img"
          [attr.data-stone]="place.stone"
          [attr.aria-label]="place.name"
          [style.left.%]="place.left"
          [style.top.%]="place.top"
          [style.width.%]="place.width"
          [style.height.%]="place.height"
        ></span>
      }
    }
  </div>`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      display: block;
      pointer-events: none;
    }
    .stones {
      position: absolute;
      inset: 0;
    }
    .stone-target,
    .stone-shown {
      position: absolute;
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    .stone-target {
      border: 0;
      border-radius: 22%;
      background: none;
      touch-action: manipulation;
      pointer-events: auto;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    .stone-target[disabled] {
      cursor: default;
    }
    .stone-target:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: -2px;
    }
    /* The first cut-outs (and after six quiet seconds): the stones to write wear a gold ring. */
    .stone-target.is-guided:not([disabled]) {
      box-shadow:
        inset 0 0 0 4px var(--gold),
        0 0 14px 2px #ffd94f99;
    }
    @media (prefers-reduced-motion: no-preference) {
      .stone-target.is-guided:not([disabled]) {
        animation: ring 1.2s ease-in-out 0.9s infinite backwards;
      }
    }
    @keyframes ring {
      0% {
        opacity: 0;
      }
      50% {
        opacity: 1;
        scale: 0.92;
      }
      100% {
        opacity: 1;
      }
    }
    :host-context(.calm-motion) .stone-target.is-guided {
      animation: none;
    }
  `,
})
export class GardenStones {
  /** The stones the scene's camera frames: the overlay stands on the same pose. */
  readonly focus = input.required<readonly number[]>();
  /** The stones of the cut-out, in counting order. */
  readonly cells = input.required<readonly number[]>();
  /** Stones whose number shows: they are named by it and cannot be tapped. */
  readonly shown = input.required<readonly number[]>();
  readonly selected = input<number | null>(null);
  readonly disabled = input(false);
  /** Ring the blank stones: "tap one of these". */
  readonly guided = input(false);
  /**
   * The whole garden is one tab stop: the stones are picked, not pressed in turn, and the page
   * moves the focus between them with the arrow keys.
   */
  readonly roving = input(false);
  /** The group's name, e.g. "The stones of the cut-out". */
  readonly label = input.required<string>();
  /** A stone's accessible name: its number when shown, where it lies when blank. */
  readonly stoneName = input.required<(stone: number, blank: boolean) => string>();
  /** The time track lies across the top, so the garden stands lower. */
  readonly timed = input(false);
  readonly pick = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly size = signal({ width: 0, height: 0 });
  /** The stone that last had the focus. */
  protected readonly focused = signal<number | null>(null);
  /** The one stone Tab stops at: the one last focused while it is blank, else the first blank. */
  protected readonly tabStop = computed(() => {
    const blank = this.placed().filter((place) => place.blank);
    const last = this.focused();
    return (blank.find((place) => place.stone === last) ?? blank[0])?.stone ?? null;
  });

  protected readonly placed = computed<PlacedStone[]>(() => {
    const width = this.size().width || DEFAULT_SIZE.width;
    const height = this.size().height || DEFAULT_SIZE.height;
    const focus = this.focus();
    if (!focus.length) return [];
    const pose = poseFor(focus, width, height, this.timed());
    const shown = this.shown();
    const name = this.stoneName();
    return this.cells().map((stone) => {
      const box = stoneTarget(pose, stone, width, height);
      const blank = !shown.includes(stone);
      return {
        stone,
        blank,
        selected: stone === this.selected(),
        name: name(stone, blank),
        left: (box.left / width) * 100,
        top: (box.top / height) * 100,
        width: (box.width / width) * 100,
        height: (box.height / height) * 100,
      };
    });
  });

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      // The laid-out box, untouched by page transitions that scale the view.
      this.size.set({ width: this.host.offsetWidth, height: this.host.offsetHeight });
      if (typeof ResizeObserver === 'undefined') return;
      // The fractional box, as the scene's canvas reports it to its own camera.
      const observer = new ResizeObserver(([entry]) => {
        if (entry)
          this.size.set({ width: entry.contentRect.width, height: entry.contentRect.height });
      });
      observer.observe(this.host);
      destroy.onDestroy(() => observer.disconnect());
    });
  }
}
