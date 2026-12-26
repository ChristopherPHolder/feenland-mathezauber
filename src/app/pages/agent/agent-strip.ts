import { Component, computed, input, output } from '@angular/core';
import type { Mark } from './agent-code';
import type { Layout } from './agent-layout';
import { AgentMark } from './agent-mark';

/** One place of the message: how it is written, and what the child has put there. */
export interface Place {
  readonly mark: Mark;
  /** A letter, or a sign when the child writes the message. */
  readonly found: Mark | null;
  /** Something wrong was put here a moment ago: it shakes and falls out. */
  readonly wrong: Mark | null;
  readonly now: boolean;
  /** The lamp shines on it. */
  readonly lit: boolean;
  readonly label: string;
}

/** The message in the machine: above how it is written, below a flap for every letter. */
@Component({
  selector: 'app-agent-strip',
  imports: [AgentMark],
  template: `
    @for (place of places(); track $index) {
      <button
        type="button"
        class="place"
        [class.now]="place.now"
        [class.plain]="place.mark.kind === 'letter' && writes()"
        [attr.data-n]="$index"
        [attr.aria-current]="place.now ? 'true' : null"
        [disabled]="!free() || !!place.found"
        (click)="selects.emit($index)"
      >
        <span class="sr-only">{{ place.label }}</span>
        <app-agent-mark class="mark" [mark]="place.mark" />
        <span class="flap" [class.full]="place.found" [class.lit]="place.lit" aria-hidden="true">
          @if (place.wrong; as wrong) {
            <span class="wrong"><app-agent-mark [mark]="wrong" /></span>
          } @else if (place.found; as found) {
            <app-agent-mark [mark]="found" />
          }
        </span>
      </button>
    }
  `,
  styles: `
    :host {
      position: absolute;
      z-index: 1;
      display: flex;
    }
    .place {
      flex: 1 1 0;
      display: grid;
      grid-template-rows: 0.92fr 1fr;
      gap: 3%;
      min-width: 0;
      padding: 0 1.5%;
      border: 0;
      border-radius: 12px;
      background: none;
      color: #ffe9a8;
      font: inherit;
      cursor: pointer;
    }
    .place[disabled] {
      cursor: default;
      color: #ffe9a8;
    }
    .place:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 0;
      box-shadow: 0 0 0 2px #fff;
    }
    .mark {
      padding: 2%;
    }
    /* A real letter is always dark on cream, and a secret sign light on dark. */
    .plain .mark {
      margin: 5%;
      border-radius: 18%;
      background: #fff8e4;
      color: #2a2140;
    }
    .flap {
      display: grid;
      min-height: 0;
      margin: 0 3% 5%;
      border-radius: 18%;
      background: #0d1230;
      box-shadow: inset 0 0 0 2px #56608f;
      color: #2a2140;
    }
    .flap.full {
      background: #fff8e4;
      box-shadow: 0 2px 0 #b8a988;
    }
    .plain .flap.full {
      background: #35406f;
      color: #ffe9a8;
      box-shadow: 0 2px 0 #0d1230;
    }
    .flap.lit {
      background: #ffd23e;
    }
    .now .flap {
      box-shadow:
        inset 0 0 0 3px #ffd23e,
        0 0 12px 2px #ffd23e99;
    }
    .now .mark {
      color: #fff;
    }
    .plain.now .mark {
      color: #2a2140;
      box-shadow: 0 0 0 3px #ffd23e;
    }
    .wrong {
      display: grid;
      border-radius: 18%;
      background: #ffd9d6;
      color: #8f1d1d;
    }
    @media (prefers-reduced-motion: no-preference) {
      .full app-agent-mark {
        animation: flip 0.3s ease-out both;
      }
      .wrong {
        animation: falls 0.9s ease-in both;
      }
      .now .flap {
        animation: waits 1.2s ease-in-out infinite alternate;
      }
    }
    @keyframes flip {
      from {
        transform: scaleY(0);
      }
    }
    @keyframes falls {
      0%,
      16%,
      32% {
        transform: translateX(-7%);
      }
      8%,
      24%,
      40% {
        transform: translateX(7%);
      }
      55% {
        transform: none;
        opacity: 1;
      }
      100% {
        transform: translateY(70%) rotate(18deg);
        opacity: 0;
      }
    }
    @keyframes waits {
      to {
        box-shadow:
          inset 0 0 0 3px #ffd23e,
          0 0 18px 6px #ffd23ecc;
      }
    }
    :host-context(.calm-motion) .full app-agent-mark,
    :host-context(.calm-motion) .wrong,
    :host-context(.calm-motion) .now .flap {
      animation: none;
    }
  `,
  host: {
    role: 'group',
    '[style.left.px]': 'box().x',
    '[style.top.px]': 'box().y',
    '[style.width.px]': 'box().w',
    '[style.height.px]': 'box().h',
  },
})
export class AgentStrip {
  readonly places = input.required<readonly Place[]>();
  readonly at = input.required<Pick<Layout, 'strip'>>();
  /** The child may choose which letter to look for. */
  readonly free = input(false);
  /** The message is still in real letters, and the child puts signs below them. */
  readonly writes = input(false);
  readonly selects = output<number>();
  protected readonly box = computed(() => this.at().strip);
}
