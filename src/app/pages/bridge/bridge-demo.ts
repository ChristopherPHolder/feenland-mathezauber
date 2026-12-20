import { Component, input } from '@angular/core';
import type { DemoKind } from './bridge-levels';

/** STUB (contract only, to be built): the short film on the level card and behind "?". */
@Component({
  selector: 'app-bridge-demo',
  template: ``,
})
export class BridgeDemo {
  readonly kind = input.required<DemoKind>();
}
