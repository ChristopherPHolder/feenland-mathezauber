import { Component, computed, input } from '@angular/core';
import type { UsageFunnelStep } from '../../core/analytics/usage-report';
import { count, percent } from './usage-format';

const STEPS: Record<UsageFunnelStep['step'], { label: string; help: string }> = {
  opened: { label: 'Opened the app', help: 'Every visit' },
  explored: { label: 'Went past the first screen', help: 'Opened a second page' },
  played: { label: 'Opened a level', help: 'Started a game' },
  finished: { label: 'Finished a level', help: 'Got to the end of a round' },
};

/**
 * How far visits get, as bars against all visits, with what share stops between two steps.
 * Every number is written out, so the bars are only there to see the shape.
 */
@Component({
  selector: 'app-funnel-chart',
  template: `<ol class="funnel" role="list">
    @for (row of rows(); track row.step; let first = $first) {
      @if (!first && row.lost > 0) {
        <li class="drop" aria-hidden="true">
          <span class="arrow">↓</span> {{ row.lostShare }} stop here ({{ n(row.lost) }})
        </li>
      }
      <li class="step">
        <div class="text">
          <span class="label">{{ row.label }}</span>
          <span class="help">{{ row.help }}</span>
        </div>
        <div class="bar" aria-hidden="true">
          <span [style.width.%]="row.width"></span>
        </div>
        <p class="numbers">
          <strong>{{ n(row.visits) }}</strong>
          <span>{{ row.share }} of visits</span>
        </p>
      </li>
    }
  </ol>`,
  styles: `
    :host {
      display: block;
    }
    .funnel {
      display: grid;
      gap: 4px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .step {
      display: grid;
      grid-template-columns: minmax(150px, 1.1fr) 2fr auto;
      align-items: center;
      gap: var(--space-compact);
      min-height: 52px;
    }
    .text {
      display: grid;
    }
    .label {
      color: var(--ink);
      font-size: 16px;
      font-weight: 600;
    }
    .help {
      color: var(--muted);
      font-size: 13px;
    }
    .bar {
      height: 20px;
      border-radius: 4px;
      background: #eef3fa;
    }
    .bar span {
      display: block;
      height: 100%;
      min-width: 3px;
      border-radius: 4px;
      background: #257de0;
    }
    .numbers {
      display: grid;
      justify-items: end;
      min-width: 92px;
      margin: 0;
    }
    .numbers strong {
      color: var(--ink);
      font-size: 20px;
      font-weight: 600;
    }
    .numbers span {
      color: var(--muted);
      font-size: 13px;
    }
    .drop {
      margin: 2px 0 8px;
      padding-left: 4px;
      color: #8a3b12;
      font-size: 13px;
      font-weight: 600;
    }
    .arrow {
      display: inline-block;
      width: 16px;
      text-align: center;
    }
    @media (max-width: 520px) {
      .step {
        grid-template-columns: 1fr auto;
      }
      .bar {
        grid-column: 1 / -1;
        grid-row: 2;
      }
    }
  `,
})
export class FunnelChart {
  readonly steps = input.required<readonly UsageFunnelStep[]>();
  protected readonly n = count;
  protected readonly rows = computed(() => {
    const steps = this.steps();
    const all = steps[0]?.visits ?? 0;
    return steps.map((step, i) => {
      const before = i > 0 ? steps[i - 1].visits : step.visits;
      const lost = Math.max(0, before - step.visits);
      return {
        ...step,
        ...STEPS[step.step],
        width: all > 0 ? (step.visits / all) * 100 : 0,
        share: percent(step.visits, all),
        lost,
        lostShare: percent(lost, before),
      };
    });
  });
}
