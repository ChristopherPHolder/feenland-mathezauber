import { Component, input } from '@angular/core';
import type { Change } from './usage-format';

/** One headline number of the usage dashboard. */
export interface StatTile {
  readonly label: string;
  readonly value: string;
  /** A short line under the value, like `55% of visits`. */
  readonly detail?: string;
  /** Compared with the period before; `goodWhenUp` colours it. */
  readonly change?: Change & { readonly goodWhenUp: boolean; readonly against: string };
  /** One value per day, drawn as a small line; the table views carry the numbers. */
  readonly trend?: readonly number[];
}

/** Points for a sparkline 100 wide and 28 high. */
export function sparkPoints(values: readonly number[]): { x: number; y: number }[] {
  if (values.length === 0) return [];
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? 100 / (values.length - 1) : 0;
  return values.map((value, i) => ({
    x: Math.round(i * step * 10) / 10,
    y: Math.round((26 - (value / max) * 24) * 10) / 10,
  }));
}

/** The dashboard's row of headline numbers, each with a trend line and a comparison. */
@Component({
  selector: 'app-stat-tiles',
  template: `<ul class="tiles" role="list">
    @for (tile of tiles(); track tile.label) {
      <li class="tile">
        <p class="label">{{ tile.label }}</p>
        <p class="value">{{ tile.value }}</p>
        @if (tile.detail) {
          <p class="detail">{{ tile.detail }}</p>
        }
        @if (tile.change; as c) {
          <p
            class="change"
            [class.is-good]="c.direction !== 'flat' && (c.direction === 'up') === c.goodWhenUp"
            [class.is-bad]="c.direction !== 'flat' && (c.direction === 'up') !== c.goodWhenUp"
          >
            <span aria-hidden="true">{{
              c.direction === 'up' ? '▲' : c.direction === 'down' ? '▼' : '•'
            }}</span>
            {{ c.text }} <span class="against">{{ c.against }}</span>
          </p>
        }
        @if (tile.trend && tile.trend.length > 1) {
          @let points = spark(tile.trend);
          @let end = points[points.length - 1];
          <svg
            class="spark"
            viewBox="0 0 100 28"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <polyline [attr.points]="line(points)" />
            <!-- Zero-length lines with round caps stay round when the drawing stretches. -->
            <line
              class="ring"
              [attr.x1]="end.x"
              [attr.y1]="end.y"
              [attr.x2]="end.x"
              [attr.y2]="end.y"
            />
            <line
              class="dot"
              [attr.x1]="end.x"
              [attr.y1]="end.y"
              [attr.x2]="end.x"
              [attr.y2]="end.y"
            />
          </svg>
        }
      </li>
    }
  </ul>`,
  styles: `
    :host {
      display: block;
    }
    .tiles {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
      gap: var(--space-compact);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    /* Five tiles fill their rows (3 + 2 on an iPad) instead of leaving one alone. */
    .tiles:has(> :nth-child(5)) {
      display: flex;
      flex-wrap: wrap;
    }
    .tiles:has(> :nth-child(5)) .tile {
      flex: 1 1 150px;
    }
    @media (min-width: 700px) {
      .tiles:has(> :nth-child(5)) .tile {
        flex-basis: 200px;
      }
    }
    .tile {
      display: grid;
      align-content: start;
      gap: 2px;
      min-height: 150px;
      padding: var(--space-medium) var(--space-medium) var(--space-small);
      border: 1px solid #17255514;
      border-radius: var(--radius-tile);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
    }
    p {
      margin: 0;
    }
    .label {
      color: var(--muted);
      font-size: 15px;
      font-weight: 600;
    }
    .value {
      color: var(--ink);
      font-size: clamp(30px, 4vw, 38px);
      font-weight: 600;
      line-height: 1.15;
    }
    .detail {
      color: var(--muted);
      font-size: 14px;
    }
    .change {
      margin-top: 4px;
      color: var(--muted);
      font-size: 14px;
      font-weight: 600;
    }
    .change span[aria-hidden] {
      font-size: 11px;
    }
    .change.is-good {
      color: var(--success-strong);
    }
    .change.is-bad {
      color: #a8341a;
    }
    .against {
      color: var(--muted);
      font-weight: 400;
    }
    .spark {
      width: 100%;
      height: 34px;
      margin-top: auto;
      overflow: visible;
    }
    .spark polyline {
      fill: none;
      stroke: #a9b4c4;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      vector-effect: non-scaling-stroke;
    }
    .spark line {
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
    }
    .spark .ring {
      stroke: var(--paper);
      stroke-width: 12;
    }
    .spark .dot {
      stroke: #257de0;
      stroke-width: 8;
    }
  `,
})
export class StatTiles {
  readonly tiles = input.required<readonly StatTile[]>();

  protected spark(values: readonly number[]) {
    return sparkPoints(values);
  }

  protected line(points: readonly { x: number; y: number }[]) {
    return points.map((p) => `${p.x},${p.y}`).join(' ');
  }
}
