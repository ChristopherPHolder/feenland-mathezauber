import { Component, computed, input } from '@angular/core';
import { qrDrawing } from '../../core/accounts/login-card';

/** A QR code drawn as crisp SVG, with the four-module quiet zone scanners need. */
@Component({
  selector: 'app-qr-code',
  template: `<svg
    [attr.viewBox]="viewBox()"
    role="img"
    [attr.aria-label]="label()"
    shape-rendering="crispEdges"
  >
    <rect [attr.x]="-4" [attr.y]="-4" [attr.width]="side()" [attr.height]="side()" fill="#fff" />
    <path [attr.d]="drawing().path" fill="#000" />
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: auto;
    }
  `,
})
export class QrCode {
  readonly text = input.required<string>();
  readonly label = input.required<string>();
  protected readonly drawing = computed(() => qrDrawing(this.text()));
  protected readonly side = computed(() => this.drawing().size + 8);
  protected readonly viewBox = computed(() => `-4 -4 ${this.side()} ${this.side()}`);
}
