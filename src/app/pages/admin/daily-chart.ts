import { Component, computed, ElementRef, input, linkedSignal, viewChildren } from '@angular/core';
import type { UsageDay } from '../../core/analytics/usage-report';
import { count, dayLabel, isWeekend, minutes } from './usage-format';

/** Round tick values from 0 past `max`: steps of 1, 2 or 5 times a power of ten. */
export function niceTicks(max: number, aim = 4): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / aim;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? power * 10;
  const ticks: number[] = [];
  for (let value = 0; value < max + step; value += step) ticks.push(value);
  return ticks;
}

/**
 * Visits per day as columns: the dark part played a level, the light part only looked around.
 * Weekends sit on a warm band. Pointing at, tapping or arrowing to a day shows its numbers above
 * the chart; the same numbers are in the table underneath.
 */
@Component({
  selector: 'app-daily-chart',
  template: `
    @let day = days()[selected()];
    @if (day) {
      <p class="readout" aria-hidden="true">
        <strong>{{ label(day, true) }}</strong>
        @if (day.visitors !== null) {
          <span
            ><b>{{ n(day.visitors) }}</b> unique
            {{ day.visitors === 1 ? 'visitor' : 'visitors' }}</span
          >
        }
        <span
          ><b>{{ n(day.visits) }}</b> {{ day.visits === 1 ? 'visit' : 'visits' }}</span
        >
        @if (players()[selected()]; as signedIn) {
          <span>{{ n(signedIn) }} signed-in {{ signedIn === 1 ? 'player' : 'players' }}</span>
        }
        <span><i class="key is-played"></i>{{ n(day.playingVisits) }} played a level</span>
        <span><i class="key is-looked"></i>{{ n(looked(day)) }} only looked</span>
        <span>{{ n(day.finished) }} rounds finished</span>
        <span>{{ time(day.playMinutes) }} playing</span>
      </p>
    }
    <div class="plot">
      <div class="grid" aria-hidden="true">
        @for (tick of ticks(); track tick) {
          <span class="tick" [style.bottom.%]="(tick / top()) * 100"
            ><span>{{ n(tick) }}</span></span
          >
        }
      </div>
      <div
        class="columns"
        role="group"
        aria-label="Visits per day. Arrow keys move between days."
        [style.grid-template-columns]="'repeat(' + days().length + ', minmax(0, 1fr))'"
      >
        @for (d of days(); track d.date; let i = $index) {
          <button
            #column
            type="button"
            class="column"
            [class.is-weekend]="weekend(d)"
            [class.is-selected]="i === selected()"
            [tabindex]="i === selected() ? 0 : -1"
            [attr.aria-label]="describe(d)"
            [attr.aria-pressed]="i === selected()"
            (pointerenter)="selected.set(i)"
            (focus)="selected.set(i)"
            (click)="selected.set(i)"
            (keydown)="move($event, i)"
          >
            @if (d.visits > 0) {
              <span class="stack" [style.height.%]="(d.visits / top()) * 100">
                @if (looked(d) > 0) {
                  <span class="part is-looked" [style.flex-grow]="looked(d)"></span>
                }
                @if (d.playingVisits > 0) {
                  <span class="part is-played" [style.flex-grow]="d.playingVisits"></span>
                }
              </span>
            }
          </button>
        }
      </div>
      <div
        class="axis"
        aria-hidden="true"
        [style.grid-template-columns]="'repeat(' + days().length + ', minmax(0, 1fr))'"
      >
        @for (d of days(); track d.date; let i = $index) {
          @let label = axisLabel(d, i);
          <span [class.is-weekend]="weekend(d)"
            >{{ label[0] }}<small>{{ label[1] }}</small></span
          >
        }
      </div>
    </div>
    <p class="legend" aria-hidden="true">
      <span><i class="key is-played"></i>Played a level</span>
      <span><i class="key is-looked"></i>Only looked around</span>
      <span><i class="key is-weekend"></i>Weekend</span>
    </p>
    <details>
      <summary>Show the numbers as a table</summary>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Visits per day, as a table">
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Unique visitors</th>
              <th scope="col">Visits</th>
              @if (players().length) {
                <th scope="col">Signed-in players</th>
              }
              <th scope="col">Played a level</th>
              <th scope="col">Finished</th>
              <th scope="col">Lost</th>
              <th scope="col">Left mid-round</th>
              <th scope="col">Playing time</th>
            </tr>
          </thead>
          <tbody>
            @for (d of days(); track d.date) {
              <tr [class.is-weekend]="weekend(d)">
                <th scope="row">{{ label(d) }}</th>
                <td>{{ d.visitors === null ? '–' : n(d.visitors) }}</td>
                <td>{{ n(d.visits) }}</td>
                @if (players().length) {
                  <td>{{ n(players()[$index] ?? 0) }}</td>
                }
                <td>{{ n(d.playingVisits) }}</td>
                <td>{{ n(d.finished) }}</td>
                <td>{{ n(d.lost) }}</td>
                <td>{{ n(d.quit) }}</td>
                <td>{{ time(d.playMinutes) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </details>
  `,
  styleUrls: ['./daily-chart.css', './usage-table.css'],
})
export class DailyChart {
  readonly days = input.required<readonly UsageDay[]>();
  /** Signed-in players who finished a round, per day; empty without the accounts database. */
  readonly players = input<readonly number[]>([]);
  /** The day whose numbers show above the chart: the latest until another is picked. */
  protected readonly selected = linkedSignal(() => Math.max(0, this.days().length - 1));
  protected readonly ticks = computed(() =>
    niceTicks(Math.max(0, ...this.days().map((day) => day.visits))),
  );
  protected readonly top = computed(() => this.ticks()[this.ticks().length - 1] || 1);
  private readonly columns = viewChildren<ElementRef<HTMLButtonElement>>('column');

  protected readonly n = count;
  protected readonly time = minutes;
  protected readonly weekend = (day: UsageDay) => isWeekend(day.weekday);
  protected readonly looked = (day: UsageDay) => Math.max(0, day.visits - day.playingVisits);
  protected readonly label = (day: UsageDay, long = false) => dayLabel(day.date, day.weekday, long);

  protected describe(day: UsageDay) {
    const visitors = day.visitors === null ? '' : `${count(day.visitors)} unique visitors, `;
    return `${dayLabel(day.date, day.weekday, true)}: ${visitors}${count(day.visits)} visits, ${count(day.playingVisits)} played a level, ${count(day.finished)} rounds finished.`;
  }

  /** Every day when there are few; otherwise every few days, always including the last. */
  protected axisLabel(day: UsageDay, index: number): readonly [string, string] {
    const total = this.days().length;
    const every = total <= 8 ? 1 : total <= 16 ? 2 : total <= 31 ? 5 : 14;
    if ((total - 1 - index) % every !== 0) return ['', ''];
    const [weekday, date, month] = dayLabel(day.date, day.weekday).split(' ');
    // A week shows the weekday over the date; longer periods show only the date.
    return every === 1 ? [weekday, `${date} ${month}`] : [`${date}`, month];
  }

  protected move(event: KeyboardEvent, index: number) {
    const last = this.days().length - 1;
    const next =
      event.key === 'ArrowRight'
        ? Math.min(last, index + 1)
        : event.key === 'ArrowLeft'
          ? Math.max(0, index - 1)
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    this.selected.set(next);
    this.columns()[next]?.nativeElement.focus();
  }
}
