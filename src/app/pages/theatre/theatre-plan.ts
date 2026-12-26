import { Component, computed, input } from '@angular/core';
import { playOf } from './theatre-plays';
import type { Told } from './theatre-rounds';
import type { Happening, Plan } from './theatre-sums';

/** The things a plan is made of: one, or two after each other. */
export function planParts(plan: Plan): readonly Happening[] {
  return plan.split('-') as Happening[];
}

/**
 * What can happen in a story, as a small picture without words: two groups coming together, a
 * few going away, two rows side by side, the same in every ring, one pile dealt onto plates. The
 * amounts are always the same and belong to no story.
 */
@Component({
  selector: 'app-theatre-plan',
  template: `@for (part of parts(); track $index) {
    @if ($index) {
      <svg class="then" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12h13m-6-6l6 6l-6 6" />
      </svg>
    }
    <svg class="picture" viewBox="0 0 120 72" aria-hidden="true">
      @switch (part) {
        @case ('together') {
          <rect class="ring" x="34" y="6" width="52" height="60" rx="16" />
          <g class="one">
            <circle cx="13" cy="24" r="8" />
            <circle cx="13" cy="46" r="8" />
          </g>
          <g class="two"><circle cx="107" cy="35" r="8" /></g>
          <path class="arrow" d="M25 35h14m-6-6l6 6l-6 6M95 35H81m6-6l-6 6l6 6" />
          <g class="one">
            <circle cx="52" cy="24" r="8" />
            <circle cx="52" cy="46" r="8" />
          </g>
          <g class="two"><circle cx="70" cy="35" r="8" /></g>
        }
        @case ('away') {
          <rect class="ring" x="6" y="6" width="62" height="60" rx="16" />
          <g class="one">
            <circle cx="24" cy="24" r="8" />
            <circle cx="24" cy="48" r="8" />
          </g>
          <circle class="gone" cx="50" cy="24" r="8" />
          <circle class="gone" cx="50" cy="48" r="8" />
          <path class="arrow" d="M64 36h26m-8-7l8 7l-8 7" />
          <g class="two">
            <circle cx="106" cy="24" r="8" />
            <circle cx="106" cy="48" r="8" />
          </g>
        }
        @case ('compare') {
          <g class="one">
            <circle cx="14" cy="20" r="8" />
            <circle cx="37" cy="20" r="8" />
            <circle cx="60" cy="20" r="8" />
            <circle cx="83" cy="20" r="8" />
            <circle cx="106" cy="20" r="8" />
          </g>
          <g class="two">
            <circle cx="14" cy="50" r="8" />
            <circle cx="37" cy="50" r="8" />
          </g>
          <path class="arrow" d="M52 50h60m-7-7l7 7l-7 7M59 43l-7 7l7 7" />
        }
        @case ('unknown') {
          <rect class="ring" x="6" y="12" width="44" height="48" rx="12" />
          <g class="one">
            <circle cx="20" cy="28" r="7" />
            <circle cx="36" cy="28" r="7" />
            <circle cx="28" cy="46" r="7" />
          </g>
          <rect class="nobody" x="62" y="12" width="52" height="48" rx="12" />
          <path class="ask" d="M80 28q0-9 9-9t9 8q0 6-9 9v5M89 49v.5" />
        }
        @case ('start') {
          <rect class="ring" x="28" y="8" width="64" height="56" rx="14" />
          <g class="one">
            <circle cx="46" cy="24" r="8" />
            <circle cx="74" cy="24" r="8" />
            <circle cx="46" cy="48" r="8" />
            <circle cx="74" cy="48" r="8" />
          </g>
        }
        @case ('groups') {
          @for (x of [21, 60, 99]; track x) {
            <rect class="ring" [attr.x]="x - 17" y="10" width="34" height="52" rx="14" />
            <g class="one">
              <circle [attr.cx]="x" cy="25" r="8" />
              <circle [attr.cx]="x" cy="47" r="8" />
            </g>
          }
        }
        @case ('share') {
          <g class="one">
            <circle cx="42" cy="10" r="7" />
            <circle cx="60" cy="10" r="7" />
            <circle cx="78" cy="10" r="7" />
          </g>
          <path
            class="arrow"
            d="M44 24L24 40m0-9v9h9M60 24v16m-6-6l6 6l6-6M76 24l20 16m-9 0h9v-9"
          />
          @for (x of [20, 60, 100]; track x) {
            <ellipse class="ring" [attr.cx]="x" cy="60" rx="17" ry="8" />
            <g class="one"><circle [attr.cx]="x" cy="55" r="7" /></g>
          }
        }
      }
    </svg>
  }`,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      min-width: 0;
    }
    .picture {
      flex: 1 1 0;
      min-width: 0;
      max-width: 120px;
      height: auto;
    }
    .then {
      flex: 0 0 18px;
      width: 18px;
      fill: none;
      stroke: #5a5470;
      stroke-width: 3.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .one {
      fill: #6b3fc0;
    }
    .two {
      fill: #e07a1f;
    }
    .ring {
      fill: #fff7e2;
      stroke: #b08a4a;
      stroke-width: 2.5;
    }
    .nobody {
      fill: #fff;
      stroke: #c4285f;
      stroke-width: 2.5;
      stroke-dasharray: 6 5;
    }
    .ask {
      fill: none;
      stroke: #c4285f;
      stroke-width: 5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .gone {
      fill: none;
      stroke: #a99cc4;
      stroke-width: 2.5;
      stroke-dasharray: 4 4;
    }
    .arrow {
      fill: none;
      stroke: #2a1b14;
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class TheatrePlan {
  /** A plan, or for the film the picture of how a story starts. */
  readonly plan = input.required<Plan | 'start'>();
  protected readonly parts = computed(() => this.plan().split('-') as (Happening | 'start')[]);
}

/** One box of a strip picture; null is the part nobody knows. */
export interface Strip {
  readonly value: number | null;
  /** Share of the picture's width. */
  readonly width: number;
  readonly tone: 'one' | 'two' | 'gap';
}

/**
 * The parts of a story as strips of paper: what belongs together lies under each other, and the
 * part nobody knows has a "?". The strips are never drawn to scale, so they show how the numbers
 * belong together and not what comes out.
 */
export function stripsOf(story: Told): readonly (readonly Strip[])[] | null {
  const play = playOf(story.play);
  const { a, b } = story.numbers;
  const strip = (value: number | null, width: number, tone: Strip['tone']): Strip => ({
    value,
    width,
    tone,
  });
  const whole = (all: number | null, first: number | null, second: number | null) => [
    [strip(all, 1, 'gap')],
    [strip(first, 0.58, 'one'), strip(second, 0.42, 'two')],
  ];
  const shape = play.shape === 'extra' || play.shape === 'gap' ? play.base! : play.shape;
  switch (shape) {
    case 'join':
    case 'parts':
    case 'beforeAway':
      return whole(null, a, b);
    case 'away':
      return whole(a, null, b);
    case 'gone':
    case 'came':
      return whole(a, b, null);
    case 'beforeJoin':
      return whole(a, null, b);
    case 'diff':
      return [[strip(a, 1, 'one')], [strip(b, 0.6, 'two'), strip(null, 0.4, 'gap')]];
    case 'more':
      return [[strip(null, 1, 'one')], [strip(a, 0.6, 'two'), strip(b, 0.4, 'gap')]];
    case 'less':
      return [[strip(a, 1, 'one')], [strip(null, 0.6, 'two'), strip(b, 0.4, 'gap')]];
    case 'times':
      return [[strip(null, 1, 'gap')], Array.from({ length: b }, () => strip(a, 1 / b, 'one'))];
    case 'part':
      return [[strip(a, 1, 'gap')], Array.from({ length: b }, () => strip(null, 1 / b, 'one'))];
    case 'groups':
      return [[strip(null, 1, 'gap')], Array.from({ length: a }, () => strip(b, 1 / a, 'one'))];
    case 'sharing':
      return [[strip(a, 1, 'gap')], Array.from({ length: b }, () => strip(null, 1 / b, 'one'))];
    default:
      // Packing would show how many there are, a rest does not come out, and two steps do not
      // fit in one picture.
      return null;
  }
}

@Component({
  selector: 'app-theatre-strips',
  template: `@for (row of rows(); track $index) {
    <span class="row">
      @for (strip of row; track $index) {
        <span
          class="strip"
          [attr.data-tone]="strip.tone"
          [style.flex-basis.%]="strip.width * 100"
          >{{ strip.value ?? '?' }}</span
        >
      }
    </span>
  }`,
  styles: `
    :host {
      display: grid;
      gap: 4px;
      max-width: 300px;
    }
    .row {
      display: flex;
      gap: 3px;
    }
    .strip {
      flex: 0 1 auto;
      display: grid;
      place-items: center;
      min-width: 0;
      height: 26px;
      border-radius: 7px;
      box-shadow: inset 0 0 0 2px #2a1b1433;
      color: #2a1b14;
      font-size: 17px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .strip[data-tone='one'] {
      background: #d9c8ff;
    }
    .strip[data-tone='two'] {
      background: #ffd7ac;
    }
    .strip[data-tone='gap'] {
      background: #fff;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class TheatreStrips {
  readonly rows = input.required<readonly (readonly Strip[])[]>();
}
