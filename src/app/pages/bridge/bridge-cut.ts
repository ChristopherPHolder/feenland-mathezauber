import { Component, computed, input, model } from '@angular/core';

/** How wide the slider's grab area is, in pixels: its centre is the cut mark. */
export const CUT_THUMB = 48;
/** The grab area is at least this high, however thin the log is on a small screen. */
const MIN_HEIGHT = 44;
/** The handle on the log: never thinner than this, never taller. */
const HANDLE = { least: 24, most: 50 } as const;
/** How far PageUp and PageDown move the mark, in steps. */
const PAGE = 5;

/**
 * The cut mark the child drags along the log. A native range input stretched over the log, so
 * dragging, tapping, the arrow keys and screen readers all work as on any slider, with a
 * handle on the log and a cut line through it down to the ruler's marks. The handle stays on
 * the log so it hides neither Benno behind it nor the numbers under it.
 *
 * The host lies over the whole scene (`position: absolute; inset: 0`) and lets taps through
 * everywhere but on its slider. The input is half a grab area wider than the ruler on both
 * sides, so the middle of its thumb is exactly at `zero + value * step`.
 */
@Component({
  selector: 'app-bridge-cut',
  template: `
    <input
      type="range"
      class="slider"
      min="0"
      step="1"
      [max]="span()"
      [value]="value()"
      [disabled]="disabled()"
      [attr.aria-label]="label()"
      [attr.aria-valuetext]="valueText() || null"
      [style.left.px]="box().left"
      [style.width.px]="box().width"
      [style.top.px]="box().top"
      [style.height.px]="box().height"
      (input)="slide($event)"
      (keydown)="key($event)"
      (pointerdown)="press($event)"
      (pointermove)="drag($event)"
      (pointerup)="release($event)"
      (pointercancel)="release($event)"
    />
    <span
      class="line"
      [style.left.px]="x()"
      [style.top.px]="line().top"
      [style.height.px]="line().height"
    ></span>
    <span
      class="handle"
      [style.left.px]="x()"
      [style.top.px]="handle().middle"
      [style.width.px]="handle().width"
      [style.height.px]="handle().height"
    >
      <svg viewBox="0 0 48 24" aria-hidden="true">
        <path class="arrow" d="M9 6 3 12l6 6zM39 6l6 6-6 6z" />
        <path class="tooth" d="M17 5h6v11q0 3-3 3t-3-3zM25 5h6v11q0 3-3 3t-3-3z" />
      </svg>
    </span>
  `,
  styleUrl: './bridge-cut.css',
  host: {
    '[class.is-golden]': 'golden()',
    '[class.is-disabled]': 'disabled()',
  },
})
export class BridgeCut {
  /** The cut mark's place, in steps. */
  readonly value = model.required<number>();
  /** Steps across the ruler: the mark goes from 0 to here. */
  readonly span = input.required<number>();
  /** Pixel x of step 0 and pixels per step, from the scene's left edge (`overlayFor().log`). */
  readonly zero = input.required<number>();
  readonly step = input.required<number>();
  /** Pixel y of the log's top and of the ruler's top edge: the cut line runs between them. */
  readonly top = input.required<number>();
  readonly bottom = input.required<number>();
  readonly label = input.required<string>();
  /** What a screen reader hears for the value, like "7 cm". */
  readonly valueText = input('');
  readonly disabled = input(false);
  readonly golden = input(false);

  /** Pixel x of the cut mark, from the scene's left edge. */
  protected readonly x = computed(() => this.zero() + this.value() * this.step());

  /** The range input's box: the ruler's width plus half a grab area either side. */
  protected readonly box = computed(() => {
    const band = Math.max(0, this.bottom() - this.top());
    const height = Math.max(MIN_HEIGHT, band + 8);
    return {
      left: this.zero() - CUT_THUMB / 2,
      width: this.span() * this.step() + CUT_THUMB,
      top: (this.top() + this.bottom()) / 2 - height / 2,
      height,
    };
  });

  /** The cut line: from just over the log down to the ruler's marks. */
  protected readonly line = computed(() => ({
    top: this.top() - 5,
    height: Math.max(0, this.bottom() - this.top()) + 5,
  }));

  /** The handle lies on the log: a pill on a thin log, nearly round on a thick one. */
  protected readonly handle = computed(() => {
    const band = Math.max(0, this.bottom() - this.top());
    const height = Math.max(HANDLE.least, Math.min(HANDLE.most, band - 6));
    return {
      middle: (this.top() + this.bottom()) / 2,
      height,
      width: Math.max(CUT_THUMB, height * 1.25),
    };
  });

  private pointer: number | null = null;

  protected slide(event: Event) {
    this.move(Number((event.target as HTMLInputElement).value));
  }

  /** Arrows move the mark a step, PageUp and PageDown five, Home and End to the ruler's ends. */
  protected key(event: KeyboardEvent) {
    if (this.disabled() || event.altKey || event.ctrlKey || event.metaKey) return;
    const value = this.value();
    const next: Record<string, number> = {
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      PageUp: value + PAGE,
      PageDown: value - PAGE,
      Home: 0,
      End: this.span(),
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    this.move(next[event.key]);
  }

  /**
   * A touch anywhere on the log brings the mark there and drags it on, also in browsers whose
   * range input only follows a finger that starts on the thumb.
   */
  protected press(event: PointerEvent) {
    if (this.disabled() || (event.pointerType === 'mouse' && event.button !== 0)) return;
    // A finger keeps sending its moves here by itself; a mouse is followed by the native slider.
    this.pointer = event.pointerId;
    this.moveTo(event);
  }

  protected drag(event: PointerEvent) {
    if (this.pointer === event.pointerId && !this.disabled()) this.moveTo(event);
  }

  protected release(event: PointerEvent) {
    if (this.pointer === event.pointerId) this.pointer = null;
  }

  private moveTo(event: PointerEvent) {
    const input = event.currentTarget as HTMLInputElement;
    const left = input.getBoundingClientRect().left;
    const value = this.move((event.clientX - left - CUT_THUMB / 2) / this.step());
    // The native thumb goes there at once, so the slider's own drag starts from the same place.
    input.value = String(value);
  }

  private move(to: number): number {
    const value = Math.max(0, Math.min(this.span(), Math.round(to)));
    if (!Number.isFinite(value)) return this.value();
    if (value !== this.value()) this.value.set(value);
    return value;
  }
}
