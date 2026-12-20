import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import type { BridgeFrame } from './bridge-frame';

/** STUB (contract only, to be built): Benno's river in 3D. */
export class BridgeWorld extends Stage implements StateWorld<BridgeFrame> {
  setState(frame: BridgeFrame) {
    void frame;
  }
  protected update() {}
}
