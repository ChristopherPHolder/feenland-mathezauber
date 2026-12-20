import { Component, input } from '@angular/core';
import type { BridgeFrame } from './bridge-frame';

/**
 * STUB (contract only, to be built): the flat river scene, shown until the 3D world is up and
 * wherever WebGL is missing. It draws the same things from the same frame with `project` from
 * bridge-layout; the page lays the DOM rulers, sign and cut mark over it.
 */
@Component({
  selector: 'app-bridge-scene',
  template: ``,
  host: { 'aria-hidden': 'true' },
})
export class BridgeScene {
  readonly frame = input.required<BridgeFrame>();
}
