import { Component, input } from '@angular/core';
import type { Tool } from './dig-frame';

/** The brush and the little flag, for the buttons and the films. */
@Component({
  selector: 'app-tool-picture',
  template: `
    <svg viewBox="0 0 40 40" aria-hidden="true">
      @if (tool() === 'brush') {
        <path class="wood" d="M23 17L33.5 6.5" />
        <path class="metal" d="M15.5 16.5l8 8 3.5-3.5-8-8z" />
        <path class="hair" d="M15.5 16.5l8 8c-2.5 5-9 10.5-17.5 10.5 1-8.5 4.5-15 9.5-18.5z" />
        <path class="line" d="M14 24l-3 6M19 27.5l-4 4" />
      } @else {
        <path class="hill" d="M5 35q9-8 20 0z" />
        <path class="pole" d="M13 33V6" />
        <path class="cloth" d="M14.5 6.5L34 14l-19.5 8z" />
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
    }
    path {
      stroke: #3a2a20;
      stroke-width: 1.8;
      stroke-linejoin: round;
      stroke-linecap: round;
      fill: none;
    }
    .wood {
      stroke: #a5673a;
      stroke-width: 6;
    }
    .metal {
      fill: #b9c4d6;
    }
    .hair {
      fill: #fbe3ae;
    }
    .hill {
      fill: #f0cb84;
    }
    .pole {
      stroke: #6b4420;
      stroke-width: 3;
    }
    .cloth {
      fill: #e0454f;
    }
  `,
})
export class ToolPicture {
  readonly tool = input.required<Tool>();
}
