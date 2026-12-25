import { Component, input } from '@angular/core';
import type { Bit } from './bits';

/** A list of simple shapes, drawn flat. */
@Component({
  selector: 'g[appBits]',
  template: `
    @for (bit of bits(); track $index) {
      @switch (bit.kind) {
        @case ('box') {
          <svg:rect
            [attr.x]="bit.x - bit.w / 2"
            [attr.y]="bit.y - bit.h / 2"
            [attr.width]="bit.w"
            [attr.height]="bit.h"
            [attr.rx]="bit.r"
            [attr.fill]="bit.color"
            [attr.transform]="turned(bit)"
          />
        }
        @case ('ball') {
          <svg:ellipse
            [attr.cx]="bit.x"
            [attr.cy]="bit.y"
            [attr.rx]="bit.w / 2"
            [attr.ry]="bit.h / 2"
            [attr.fill]="bit.color"
            [attr.transform]="turned(bit)"
          />
        }
        @case ('shape') {
          <svg:polygon
            [attr.points]="bit.points!.join(' ')"
            [attr.fill]="bit.color"
            [attr.transform]="turned(bit)"
          />
        }
        @case ('line') {
          <svg:line
            [attr.x1]="bit.x"
            [attr.y1]="bit.y"
            [attr.x2]="bit.w"
            [attr.y2]="bit.h"
            [attr.stroke]="bit.color"
            [attr.stroke-width]="bit.r"
            stroke-linecap="round"
          />
        }
      }
    }
  `,
})
export class Bits {
  readonly bits = input.required<readonly Bit[]>({ alias: 'appBits' });
  protected turned({ turn, x, y }: Bit) {
    return turn ? `rotate(${turn} ${x} ${y})` : null;
  }
}
