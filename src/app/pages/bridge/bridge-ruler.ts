import { Component, input } from '@angular/core';
import type { Ruler } from './bridge-levels';

/** Pixels from the ruler's left edge to its first mark (and from its last mark to its right edge). */
export const RULER_CAP = 10;

/**
 * STUB (contract only, to be built): a ruler drawn in the DOM so its numbers stay sharp.
 *
 * It shows the steps from `first` to `last` of `ruler`, `step` pixels apart. The host is
 * `RULER_CAP + (last - first) * step + RULER_CAP` wide and as high as the page sets it
 * (`rulerHeight` in bridge-layout), so the page puts it at `left = x(first) - RULER_CAP`.
 * Marks grow from the `edge` that touches what is measured: `top` under the log, `bottom` for
 * the ruler lying on the deck over a gap.
 */
@Component({
  selector: 'app-bridge-ruler',
  template: ``,
  host: { 'aria-hidden': 'true' },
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
}
