import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { gadgetBits } from './agent-pictures';

/** The gadget of a level. */
@Component({
  selector: 'app-agent-gadget',
  imports: [Bits],
  template: `<svg viewBox="-2.050 -4.150 4.100 4.100" aria-hidden="true">
    <g [appBits]="bits()"></g>
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class AgentGadget {
  readonly kind = input.required<number>();
  protected readonly bits = computed(() => gadgetBits(this.kind()));
}
