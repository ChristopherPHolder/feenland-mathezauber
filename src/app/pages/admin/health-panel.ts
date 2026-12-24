import { Component, computed, input } from '@angular/core';
import type { UsageError, UsageFallback, UsageVersion } from '../../core/analytics/usage-report';
import {
  browser,
  count,
  device,
  fallback,
  timeLabel,
  version,
  type UsageNames,
} from './usage-format';

/** What went wrong: errors, 3D worlds that fell back to 2D, and each version since it shipped. */
@Component({
  selector: 'app-health-panel',
  template: `
    <div class="health">
      <div class="block errors">
        <h3>Errors</h3>
        @if (errors().length) {
          <div class="table-wrap" tabindex="0" role="region" aria-label="Errors">
            <table>
              <caption class="sr-only">
                Errors, most frequent first
              </caption>
              <thead>
                <tr>
                  <th scope="col">Error</th>
                  <th scope="col">Where</th>
                  <th scope="col">Browser</th>
                  <th scope="col">Version</th>
                  <th scope="col">Times</th>
                  <th scope="col">Last</th>
                </tr>
              </thead>
              <tbody>
                @for (error of errors(); track $index) {
                  <tr>
                    <th scope="row" class="message">{{ error.detail || '(no message)' }}</th>
                    <td class="left where">{{ names().page(error.page) }}</td>
                    <td class="left browser">{{ browserName(error.browser) }}</td>
                    <td class="left app">
                      <code>{{ short(error.app) }}</code>
                    </td>
                    <td class="times">{{ n(error.count) }}</td>
                    <td class="when">{{ when(error.last) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <p class="ok"><span aria-hidden="true">✓</span> No errors in this period.</p>
        }
      </div>
      <div class="block">
        <h3>3D shown as 2D</h3>
        @if (fallbacks().length) {
          <ul role="list">
            @for (item of fallbacks(); track $index) {
              <li class="two">
                <span
                  >{{ why(item.why) }}
                  <span class="muted"
                    >{{ deviceName(item.device) }} · {{ browserName(item.browser) }}</span
                  ></span
                >
                <strong>{{ n(item.count) }}</strong>
              </li>
            }
          </ul>
        } @else {
          <p class="ok"><span aria-hidden="true">✓</span> Every 3D world ran in 3D.</p>
        }
      </div>
      <div class="block">
        <h3>Versions</h3>
        @if (versions().length) {
          <ul role="list">
            @for (item of versions(); track item.app) {
              <li>
                <span
                  ><code>{{ short(item.app) }}</code></span
                >
                <span class="muted">from {{ when(item.firstSeen) }}</span>
                <strong
                  >{{ n(item.visits) }} {{ item.visits === 1 ? 'visit' : 'visits' }}
                  @if (item.errors) {
                    <span class="bad"
                      >· {{ n(item.errors) }} {{ item.errors === 1 ? 'error' : 'errors' }}</span
                    >
                  }
                </strong>
              </li>
            }
          </ul>
        } @else {
          <p class="muted">No visits yet.</p>
        }
      </div>
    </div>
  `,
  styleUrls: ['./usage-table.css', './health-panel.css'],
})
export class HealthPanel {
  readonly errors = input.required<readonly UsageError[]>();
  readonly fallbacks = input.required<readonly UsageFallback[]>();
  readonly versions = input.required<readonly UsageVersion[]>();
  readonly names = input.required<UsageNames>();
  readonly timeZone = input.required<string>();

  protected readonly n = count;
  protected readonly short = version;
  protected readonly why = fallback;
  protected readonly browserName = browser;
  protected readonly deviceName = device;
  private readonly zone = computed(() => this.timeZone());
  protected when(iso: string) {
    return timeLabel(iso, this.zone());
  }
}
