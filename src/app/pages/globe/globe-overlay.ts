import { Component, input } from '@angular/core';
import type { Label } from './globe-labels';
import type { OverLines } from './globe-over';

/** The lines over the globe: the equator, an atlas, rings, a way and how far the gas reaches. */
@Component({
  selector: 'app-globe-lines',
  template: `
    <svg aria-hidden="true">
      <path class="equator" [attr.d]="lines().equator" />
      <path class="fields-edge" [attr.d]="lines().fields" />
      <path class="fields" [attr.d]="lines().fields" />
      <path class="trail-edge" [attr.d]="lines().trail" />
      <path class="trail" [attr.d]="lines().trail" />
      @for (ring of lines().rings; track $index) {
        <path class="ring-edge" [attr.d]="ring" />
        <path class="ring" [class.old]="!$last" [attr.d]="ring" />
      }
      <path class="reach" [attr.d]="lines().reach" />
    </svg>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .equator {
      stroke: #e0344a;
      stroke-width: 3;
      stroke-dasharray: 9 7;
    }
    .reach {
      stroke: #b34700;
      stroke-width: 4;
      stroke-dasharray: 2 9;
    }
    /* Light round the dark line, so that it is there at night as well. */
    .fields-edge {
      stroke: #fff;
      stroke-opacity: 0.45;
      stroke-width: 3.6;
    }
    .fields {
      stroke: #17365c;
      stroke-opacity: 0.6;
      stroke-width: 1.6;
    }
    /* So far away the suitcase is: the last ring is the brightest. */
    .ring-edge {
      stroke: #6b3d00;
      stroke-width: 8;
    }
    .ring {
      stroke: #ffd400;
      stroke-width: 5;
    }
    .ring.old {
      stroke: #fff0a8;
      stroke-width: 4;
    }
    .trail-edge {
      stroke: #fff;
      stroke-width: 8;
    }
    .trail {
      stroke: #b3202c;
      stroke-width: 4.5;
      stroke-dasharray: 1 8;
    }
  `,
})
export class GlobeLines {
  readonly lines = input.required<OverLines>();
}

/** Names and question marks on the globe. They are for the eyes only: the words below say them. */
@Component({
  selector: 'app-globe-labels',
  template: `
    @for (label of labels(); track label.key) {
      <span
        class="label"
        [class]="label.kind"
        [style.left.px]="label.x"
        [style.top.px]="label.y"
        [style.opacity]="label.fade"
      >
        @if (label.turn !== null) {
          <svg viewBox="0 0 24 24" [style.rotate.rad]="label.turn">
            <path d="M8 4l9 8-9 8" />
          </svg>
        } @else {
          <span [attr.data-text]="label.text"></span>
        }
      </span>
    }
  `,
  host: { 'aria-hidden': 'true' },
  styles: `
    /* The film sets --label: its picture is scaled as a whole. */
    :host {
      position: absolute;
      inset: 0;
      z-index: 1;
      pointer-events: none;
    }
    .label {
      position: absolute;
      translate: -50% -50%;
      padding: 1px 8px 2px;
      border-radius: 10px;
      background: #fffaf0e6;
      color: var(--ink);
      font-size: var(--label, clamp(12px, 3.3cqmin, 19px));
      font-weight: 700;
      line-height: 1.15;
      white-space: nowrap;
    }
    .label span::before {
      content: attr(data-text);
    }
    .label.miss {
      background: #49546ee6;
      color: #fff;
    }
    .label.goal {
      background: #b3202c;
      color: #fff;
      box-shadow: 0 0 0 3px #fff;
    }
    .label.ring {
      background: #5b3200e6;
      color: #fff;
      font-variant-numeric: tabular-nums;
    }
    .label.grid {
      min-width: 1.15em;
      padding: 2px 4px;
      border-radius: 7px;
      background: #17365c;
      color: #fff;
      font-size: var(--label, clamp(15px, 4.2cqmin, 24px));
      text-align: center;
    }
    .label.tip {
      min-width: 1.2em;
      background: #ffd84d;
      box-shadow: 0 0 0 3px #a65c00;
      font-size: var(--label, clamp(15px, 4.4cqmin, 25px));
      text-align: center;
    }
    .label.edge {
      padding: 3px;
      border-radius: 50%;
      background: #ffd84d;
      box-shadow: 0 0 0 3px #a65c00;
    }
    .label.edge svg {
      display: block;
      width: 26px;
      height: 26px;
      fill: none;
      stroke: #7a3d00;
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    @media (prefers-reduced-motion: no-preference) {
      .label.tip {
        animation: tip-in 0.4s cubic-bezier(0.3, 1.8, 0.5, 1) both;
      }
    }
    @keyframes tip-in {
      from {
        scale: 0.2;
      }
    }
    :host-context(.calm-motion) .label.tip {
      animation: none;
    }
  `,
})
export class GlobeLabels {
  readonly labels = input.required<readonly Label[]>();
}
