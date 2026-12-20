import { Component, computed, input } from '@angular/core';
import { count, percent, seconds } from './usage-format';

/** One game or level and how its rounds ended. */
export interface OutcomeRow {
  readonly key: string;
  readonly name: string;
  /** A second line under the name, like the level's title. */
  readonly detail?: string;
  readonly opened: number;
  readonly finished: number;
  readonly lost: number;
  readonly quit: number;
  readonly avgSeconds: number | null;
  readonly avgStars: number | null;
}

/**
 * Games or levels, most opened first: how often each was opened, and a bar of how its rounds
 * ended (finished, lost, left mid-round) with the counts written beside it.
 */
@Component({
  selector: 'app-outcome-table',
  template: `
    <p class="legend" aria-hidden="true">
      <span><i class="key is-finished"></i>Finished</span>
      <span><i class="key is-lost"></i>Lost</span>
      <span><i class="key is-quit"></i>Left mid-round</span>
    </p>
    <div class="table-wrap" tabindex="0" role="region" [attr.aria-label]="caption()">
      <table>
        <caption class="sr-only">
          {{
            caption()
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col">{{ what() }}</th>
            <th scope="col">Opened</th>
            <th scope="col" class="ends">How rounds ended</th>
            <th scope="col">Avg. time to finish</th>
            <th scope="col">Avg. stars</th>
          </tr>
        </thead>
        <tbody>
          @for (row of shown(); track row.key) {
            @let ended = row.finished + row.lost + row.quit;
            <tr>
              <th scope="row">
                <span class="name">{{ row.name }}</span>
                @if (row.detail) {
                  <span class="detail">{{ row.detail }}</span>
                }
              </th>
              <td class="opened">
                <span class="opens-bar" aria-hidden="true"
                  ><span [style.width.%]="(row.opened / maxOpened()) * 100"></span
                ></span>
                {{ n(row.opened) }}
              </td>
              <td class="ends">
                @if (ended > 0) {
                  <span class="segments" aria-hidden="true">
                    @if (row.finished) {
                      <span class="is-finished" [style.flex-grow]="row.finished"></span>
                    }
                    @if (row.lost) {
                      <span class="is-lost" [style.flex-grow]="row.lost"></span>
                    }
                    @if (row.quit) {
                      <span class="is-quit" [style.flex-grow]="row.quit"></span>
                    }
                  </span>
                  <span class="ends-text">
                    {{ n(row.finished) }} finished
                    @if (row.lost) {
                      · {{ n(row.lost) }} lost
                    }
                    @if (row.quit) {
                      · {{ n(row.quit) }} left ({{ pct(row.quit, ended) }})
                    }
                  </span>
                } @else {
                  <span class="ends-text">No rounds ended yet</span>
                }
              </td>
              <td class="time">{{ time(row.avgSeconds) }}</td>
              <td class="avg-stars">
                @if (row.avgStars !== null) {
                  <span class="stars"><span aria-hidden="true">★</span> {{ row.avgStars }}</span>
                } @else {
                  –
                }
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="empty">Nothing played in this period yet.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styleUrls: ['./usage-table.css', './outcome-table.css'],
})
export class OutcomeTable {
  readonly rows = input.required<readonly OutcomeRow[]>();
  readonly caption = input.required<string>();
  /** The first column's heading: Game or Level. */
  readonly what = input('Game');
  /** Shows only the first rows when set. */
  readonly limit = input<number | null>(null);

  protected readonly shown = computed(() => {
    const limit = this.limit();
    return limit === null ? this.rows() : this.rows().slice(0, limit);
  });
  protected readonly maxOpened = computed(() =>
    Math.max(1, ...this.rows().map((row) => row.opened)),
  );
  protected readonly n = count;
  protected readonly pct = percent;
  protected readonly time = seconds;
}
