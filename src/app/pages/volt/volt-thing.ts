import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { THING_BITS, type ThingId } from './volt-things';

/** A thing that can be laid into the gap, on its card. */
@Component({
  selector: 'app-volt-thing',
  imports: [Bits],
  template: `<svg viewBox="-7.500 -5.500 15 11" aria-hidden="true">
    <g [appBits]="bits()"></g>
  </svg>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
      min-height: 0;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class VoltThing {
  readonly thing = input.required<ThingId>();
  protected readonly bits = computed(() => THING_BITS[this.thing()]);
}
