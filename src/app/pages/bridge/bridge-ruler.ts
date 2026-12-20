import { Component, computed, input } from '@angular/core';
import { amountText, type Ruler, rulerFlag, rulerNumber } from './bridge-levels';

/** Pixels from the ruler's left edge to its first mark (and from its last mark to its right edge). */
export const RULER_CAP = 10;

/** The smallest and the largest the numbers are printed, in pixels. */
const SMALLEST_NUMBER = 11;
const LARGEST_NUMBER = 16;
/** A thinned ruler keeps its numbers a little smaller, so it still reads as a ruler. */
const LARGEST_THINNED = 14;
/** How wide a digit of the number font is, as a share of the font size. */
const DIGIT_WIDTH = 0.62;
/** Pixels of air between two numbers. */
const NUMBER_GAP = 3;
/** When numbers would touch, only every 2nd, 5th or 10th stays: the ones that read naturally. */
const THINNINGS = [1, 2, 5, 10] as const;
/** A metre flag in the number row ("1 m") is about this wide; its neighbours keep clear of it. */
const ROW_FLAG_WIDTH = 30;
/** Under this many pixels a step is too narrow for a hop of its own. */
const SMALLEST_HOP = 10;
/** How long the hops take to appear, at most, and how far apart two of them start. */
const HOPS_SECONDS = 2.8;
const HOP_STAGGER = 0.24;

export interface RulerMark {
  readonly step: number;
  /** Pixels from the host's left edge. */
  readonly x: number;
  readonly size: 'short' | 'mid' | 'long';
  readonly pulse: boolean;
}

export interface RulerNumber {
  readonly step: number;
  readonly x: number;
  readonly text: string;
  readonly pulse: boolean;
  /** A whole metre on the measuring tape, printed in red like on a real one. */
  readonly whole: boolean;
}

export interface RulerFlag {
  readonly step: number;
  readonly x: number;
  readonly text: string;
  /** Printed in the number row (no number stands at this mark) or as a tab on the ruler's rim. */
  readonly place: 'row' | 'rim';
}

/** How the numbers of a ruler are printed: how big, and which of them stay. */
export interface NumberPlan {
  readonly size: number;
  /** A number stays at every this many steps. */
  readonly every: number;
}

/**
 * Picks the largest number size that fits between two neighbouring numbers. When even the
 * smallest size would make them touch, every 2nd, 5th or 10th number stays instead; the zero
 * always does.
 */
export function planNumbers(ruler: Ruler, step: number, first: number, last: number): NumberPlan {
  for (const thinning of THINNINGS) {
    const every = ruler.numberEvery * thinning;
    let digits = 1;
    for (let at = Math.ceil(first / every) * every; at <= last; at += every) {
      const value = rulerNumber(ruler, at);
      if (value !== null) digits = Math.max(digits, String(value).length);
    }
    const fits = (every * step - NUMBER_GAP) / (digits * DIGIT_WIDTH);
    // Where the numbers start again after a flag, the flag takes a number's place in the row.
    const clear =
      ruler.numbers !== 'restart' ||
      every * step >=
        ROW_FLAG_WIDTH / 2 + (digits * DIGIT_WIDTH * SMALLEST_NUMBER) / 2 + NUMBER_GAP;
    if ((fits >= SMALLEST_NUMBER && clear) || thinning === THINNINGS[THINNINGS.length - 1]) {
      const largest = thinning === 1 ? LARGEST_NUMBER : LARGEST_THINNED;
      return { size: Math.max(SMALLEST_NUMBER, Math.min(largest, Math.floor(fits))), every };
    }
  }
  return { size: SMALLEST_NUMBER, every: ruler.numberEvery };
}

/**
 * A ruler drawn in the DOM so its numbers stay sharp at any size: the school ruler under Benno's
 * log, the fine steel one for millimetres and the yellow measuring tape for metres.
 *
 * It shows the steps from `first` to `last` of `ruler`, `step` pixels apart. The host is
 * `RULER_CAP + (last - first) * step + RULER_CAP` wide and as high as the page sets it
 * (`rulerHeight` in bridge-layout; 40 px when it sets none), so the page puts it at
 * `left = x(first) - RULER_CAP`. Marks grow from the `edge` that touches what is measured: `top`
 * under the log, `bottom` for the ruler lying on the deck over a gap. Hints draw outside that
 * edge, over the thing being measured.
 */
@Component({
  selector: 'app-bridge-ruler',
  template: `
    <div class="face" [class.is-torn]="torn()">
      @for (band of bands(); track band.from) {
        <span
          class="band"
          [class.is-alt]="band.alt"
          [style.left.px]="band.left"
          [style.width.px]="band.width"
        ></span>
      }
    </div>
    @if (hook()) {
      <span class="hook"></span>
    }
    @for (mark of marks(); track mark.step) {
      <i
        class="mark"
        [class.is-mid]="mark.size === 'mid'"
        [class.is-long]="mark.size === 'long'"
        [class.is-pulse]="mark.pulse"
        [style.left.px]="mark.x"
      ></i>
    }
    @for (number of numbers(); track number.step) {
      <span
        class="number"
        [class.is-pulse]="number.pulse"
        [class.is-whole]="number.whole"
        [style.left.px]="number.x"
        >{{ number.text }}</span
      >
    }
    @if (caption(); as caption) {
      <span class="caption" [style.left.px]="caption.x">{{ caption.text }}</span>
    }
    @for (flag of flagList(); track flag.step) {
      <span
        class="flag"
        [class.is-rim]="flag.place === 'rim'"
        [class.is-pulse]="flags()"
        [style.left.px]="flag.x"
        >{{ flag.text }}</span
      >
    }
    @if (pulseAt(); as halo) {
      <span class="halo" [style.left.px]="halo.x"></span>
    }
    @if (hopArcs(); as arcs) {
      <svg
        class="hops"
        [attr.width]="width()"
        [attr.height]="arcs.height"
        [attr.viewBox]="'0 0 ' + width() + ' ' + arcs.height"
        [style.--stagger.s]="arcs.stagger"
      >
        @for (arc of arcs.paths; track $index) {
          <path class="hop" pathLength="1" [attr.d]="arc" [style.--i]="$index" />
        }
      </svg>
    }
  `,
  styleUrl: './bridge-ruler.css',
  host: {
    'aria-hidden': 'true',
    '[style.width.px]': 'width()',
    '[style.--number.px]': 'plan().size',
    '[class.is-bottom]': "edge() === 'bottom'",
    '[class.is-fine]': "look() === 'fine'",
    '[class.is-tape]': "look() === 'tape'",
    '[class.is-banded]': '!!ruler().band',
  },
})
export class BridgeRuler {
  readonly ruler = input.required<Ruler>();
  /** Pixels per step. */
  readonly step = input.required<number>();
  readonly first = input(0);
  /** The last step shown; the whole ruler when left out. */
  readonly last = input<number | null>(null);
  readonly edge = input<'top' | 'bottom'>('top');
  /** A hint: little hops drawn over every step from `from` to `to`, for the child to count. */
  readonly hops = input<{ readonly from: number; readonly to: number } | null>(null);
  /** A hint: the mark at this step pulses ("the gap starts here"). */
  readonly pulse = input<number | null>(null);
  /** A hint: the decimetre or metre flags pulse. */
  readonly flags = input(false);

  /** The first and the last step shown, kept on the ruler and in order. */
  protected readonly range = computed(() => {
    const span = this.ruler().span;
    const first = Math.max(0, Math.min(span, Math.round(this.first())));
    const last = Math.max(first, Math.min(span, Math.round(this.last() ?? span)));
    return { first, last };
  });
  protected readonly width = computed(() => {
    const { first, last } = this.range();
    return RULER_CAP + (last - first) * this.step() + RULER_CAP;
  });
  /** The school ruler, the fine steel ruler for millimetres, or the measuring tape. */
  protected readonly look = computed(() => {
    const ruler = this.ruler();
    return ruler.step === 1 ? 'fine' : ruler.step >= 100 ? 'tape' : 'school';
  });
  /** A ruler that does not show its zero end was cut off there. */
  protected readonly torn = computed(() => this.range().first > 0);
  /** The measuring tape's metal end hook, at its zero. */
  protected readonly hook = computed(() => this.look() === 'tape' && !this.torn());
  protected readonly plan = computed(() => {
    const { first, last } = this.range();
    return planNumbers(this.ruler(), this.step(), first, last);
  });

  private x(step: number): number {
    return RULER_CAP + (step - this.range().first) * this.step();
  }

  protected readonly marks = computed<RulerMark[]>(() => {
    const ruler = this.ruler();
    const { first, last } = this.range();
    const pulse = this.pulse();
    const marks: RulerMark[] = [];
    for (let step = first; step <= last; step++) {
      marks.push({
        step,
        x: this.x(step),
        size:
          step % ruler.longEvery === 0
            ? 'long'
            : ruler.midEvery && step % ruler.midEvery === 0
              ? 'mid'
              : 'short',
        pulse: step === pulse,
      });
    }
    return marks;
  });

  protected readonly numbers = computed<RulerNumber[]>(() => {
    const ruler = this.ruler();
    const { first, last } = this.range();
    const { every } = this.plan();
    const pulse = this.pulse();
    const numbers: RulerNumber[] = [];
    for (let step = Math.ceil(first / every) * every; step <= last; step += every) {
      const value = rulerNumber(ruler, step);
      if (value === null) continue;
      numbers.push({
        step,
        x: this.x(step),
        text: String(value),
        pulse: step === pulse,
        whole: this.look() === 'tape' && step > 0 && rulerFlag(ruler, step) !== null,
      });
    }
    return numbers;
  });

  protected readonly flagList = computed<RulerFlag[]>(() => {
    const ruler = this.ruler();
    const { first, last } = this.range();
    const flags: RulerFlag[] = [];
    if (!ruler.band) return flags;
    for (let step = first; step <= last; step++) {
      const flag = rulerFlag(ruler, step);
      if (!flag) continue;
      flags.push({
        step,
        x: this.x(step),
        text: amountText([flag]),
        place: rulerNumber(ruler, step) === null ? 'row' : 'rim',
      });
    }
    return flags;
  });

  /** The decimetres or metres as stripes of two shades. */
  protected readonly bands = computed(() => {
    const ruler = this.ruler();
    const { first, last } = this.range();
    if (!ruler.band) return [];
    const every = ruler.band.every;
    const bands: { from: number; left: number; width: number; alt: boolean }[] = [];
    for (let from = Math.floor(first / every) * every; from < last; from += every) {
      const start = Math.max(first, from);
      const end = Math.min(last, from + every);
      // The stripes reach under the end caps, so the ruler's ends take the shade of their band.
      const left = start === first ? 0 : this.x(start);
      const right = end === last ? this.width() : this.x(end);
      bands.push({ from, left, width: right - left, alt: (from / every) % 2 === 1 });
    }
    return bands;
  });

  /** "cm" between the zero and the next number, where there is room for it. */
  protected readonly caption = computed(() => {
    const { first, last } = this.range();
    const { size, every } = this.plan();
    if (first > 0 || every > last) return null;
    const room = every * this.step() - 2 * size * DIGIT_WIDTH - NUMBER_GAP;
    return room >= 22 ? { x: this.x(every / 2), text: 'cm' } : null;
  });

  protected readonly pulseAt = computed(() => {
    const step = this.pulse();
    const { first, last } = this.range();
    return step !== null && step >= first && step <= last ? { x: this.x(step) } : null;
  });

  /**
   * One little arc per step, drawn outside the measuring edge, each a moment after the last. On
   * the fine ruler a millimetre is too narrow for a hop of its own on a small screen: there the
   * hops go to the next whole centimetre, then centimetre by centimetre, then the rest.
   */
  protected readonly hopArcs = computed(() => {
    const hops = this.hops();
    if (!hops) return null;
    const ruler = this.ruler();
    const { first, last } = this.range();
    const from = Math.max(first, Math.min(hops.from, hops.to));
    const to = Math.min(last, Math.max(hops.from, hops.to));
    if (to <= from) return null;
    const step = this.step();
    const big = step < SMALLEST_HOP && ruler.longEvery > 1 ? ruler.longEvery : 1;
    const stops = [from];
    for (let at = from; at < to;) {
      const next = Math.floor(at / big) * big + big;
      // A whole centimetre in one hop where one fits, single steps before and after it.
      at = at % big === 0 && next <= to ? next : at + 1;
      stops.push(at);
    }
    const height = Math.round(Math.max(7, Math.min(16, step * big * 0.7)));
    const below = this.edge() === 'bottom';
    // Arcs bulge away from the ruler: up over the log, down into the gap.
    const base = below ? 1 : height - 1;
    const paths: string[] = [];
    for (let index = 0; index + 1 < stops.length; index++) {
      const a = this.x(stops[index]) + 1;
      const b = this.x(stops[index + 1]) - 1;
      const rise = Math.max(4, Math.min(height - 2, (b - a) * 0.7));
      const peak = below ? base + 2 * rise : base - 2 * rise;
      paths.push(`M${a} ${base}Q${(a + b) / 2} ${peak} ${b} ${base}`);
    }
    return { paths, height, stagger: Math.min(HOP_STAGGER, HOPS_SECONDS / paths.length) };
  });
}
