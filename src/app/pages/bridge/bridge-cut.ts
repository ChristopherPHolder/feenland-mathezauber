import { Component, input, model } from '@angular/core';

/**
 * STUB (contract only, to be built): the cut mark the child drags along the log. A native range
 * input stretched over the log, with a big handle and a cut line through the log down to the
 * ruler. The host lies over the whole scene (`position: absolute; inset: 0`) and lets taps
 * through everywhere but on its slider. Arrow keys move the mark a step.
 */
@Component({
  selector: 'app-bridge-cut',
  template: ``,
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
}
