import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import {
  foxBits,
  goodBits,
  pigBits,
  placeBits,
  rosetteBits,
  truckBits,
  wareBits,
} from './farm-pictures';
import type { Beast, Good, Ware } from './farm-rules';

const styles = `
  :host,
  svg {
    display: block;
    width: 100%;
  }
`;

/** An animal, looking at the child, or a piece of fence. */
@Component({
  selector: 'app-farm-beast',
  imports: [Bits],
  template: `<svg [attr.viewBox]="box()" aria-hidden="true"><g [appBits]="bits()"></g></svg>`,
  styles,
})
export class FarmBeast {
  readonly kind = input.required<Ware | Beast>();
  protected readonly bits = computed(() => wareBits(this.kind()));
  protected readonly box = computed(() => BOXES[this.kind()]);
}
const BOXES: Readonly<Record<Ware | Beast, string>> = {
  hen: '-1.900 -3.700 3.800 3.800',
  goose: '-2.150 -4.200 4.300 4.300',
  cow: '-2.200 -4.400 4.400 4.400',
  sheep: '-1.850 -3.650 3.700 3.700',
  chick: '-1.900 -3.500 3.800 3.800',
  pullet: '-1.900 -3.600 3.800 3.800',
  fence: '-2.150 -3.300 4.300 4.300',
};

/** An egg, a bottle of milk or a ball of wool; or a place with straw. */
@Component({
  selector: 'app-farm-good',
  imports: [Bits],
  template: `<svg viewBox="-.560 -.560 1.120 1.120" aria-hidden="true">
    <g [appBits]="bits()"></g>
  </svg>`,
  styles,
})
export class FarmGood {
  readonly kind = input.required<Good | 'place'>();
  protected readonly bits = computed(() => {
    const kind = this.kind();
    return kind === 'place' ? placeBits() : goodBits(kind);
  });
}

/** The rosette of a level. */
@Component({
  selector: 'app-farm-rosette',
  imports: [Bits],
  template: `<svg viewBox="-2.050 -4.550 4.100 4.800" aria-hidden="true">
    <g [appBits]="bits()"></g>
  </svg>`,
  styles,
})
export class FarmRosette {
  readonly kind = input.required<number>();
  protected readonly bits = computed(() => rosetteBits(this.kind()));
}

const TRUCK = truckBits('#3f9a6a');
@Component({
  selector: 'app-farm-truck',
  imports: [Bits],
  template: `<svg viewBox="-3.100 -3.100 6.200 3.200" aria-hidden="true">
    <g [appBits]="bits"></g>
  </svg>`,
  styles,
})
export class FarmTruck {
  protected readonly bits = TRUCK;
}

const FACES = [pigBits(), foxBits()];
/** The head of the child's farmer, or of the fox. */
@Component({
  selector: 'app-farm-face',
  imports: [Bits],
  template: `<svg viewBox="-1.500 -4.650 3 3" aria-hidden="true"><g [appBits]="bits()"></g></svg>`,
  styles,
})
export class FarmFace {
  readonly fox = input(false);
  protected readonly bits = computed(() => FACES[this.fox() ? 1 : 0]!);
}
