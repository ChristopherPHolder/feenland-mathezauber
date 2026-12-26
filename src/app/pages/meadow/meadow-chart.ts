import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { MeadowCritter } from './meadow-critter';
import { ChartKind, pictureCount, Species, tallyGroups } from './meadow-stages';
import { meadowText, MeadowMessageKey } from './meadow-messages';

export interface ChartChange {
  readonly index: number;
  readonly value: number;
}

const CHART_NAMES: Record<ChartKind, MeadowMessageKey> = {
  tally: 'chartTally',
  picture: 'chartPicture',
  bar: 'chartBar',
};

/**
 * Fern's signboard as the child sees and draws it: a tally, a picture chart or a bar chart.
 *
 * To read, the picture is hidden from screen readers and a table carries the same numbers,
 * under the chart's name. To draw, each bar is a slider (drag it, tap the height, or use the
 * arrow keys) and each picture row has buttons; their labels name the creature, and the page
 * checks the chart against the tally. Help lights rows and draws the gap between two bars,
 * never a number.
 */
@Component({
  selector: 'app-meadow-chart',
  imports: [MeadowCritter],
  templateUrl: './meadow-chart.html',
  styleUrl: './meadow-chart.css',
  host: {
    '[attr.data-chart]': 'chart()',
    '[class.is-drawing]': 'draw()',
    '[class.many-ticks]': 'ticks().length > 9',
  },
})
export class MeadowChart {
  private readonly i = inject(LocaleService);
  readonly kinds = input.required<readonly Species[]>();
  readonly values = input.required<readonly number[]>();
  readonly chart = input.required<ChartKind>();
  readonly scale = input(1);
  /** The top of the bar axis; also how many picture slots a row has room for. */
  readonly top = input(10);
  readonly draw = input(false);
  readonly highlight = input<readonly number[]>([]);
  readonly gap = input(false);
  /** Rows the last check found off, to give them a little shake. */
  readonly wrong = input<readonly number[]>([]);
  /** The bar behind the leaf: neither the picture nor the table says its number. */
  readonly covered = input(-1);
  readonly change = output<ChartChange>();

  protected readonly name = computed(() =>
    this.t('chartName', {
      chart: this.t(CHART_NAMES[this.chart()]),
      names: this.kinds()
        .map((kind) => this.t(`${kind}s` as MeadowMessageKey))
        .join(', '),
    }),
  );
  protected readonly ticks = computed(() =>
    Array.from({ length: this.top() / this.scale() + 1 }, (_, i) => i * this.scale()),
  );
  protected readonly rows = computed(() =>
    this.kinds().map((kind, index) => {
      const covered = index === this.covered();
      const value = covered ? 0 : (this.values()[index] ?? 0);
      const pictures = pictureCount(value, this.scale());
      return {
        kind,
        index,
        value,
        covered,
        label: this.t(kind),
        lit: this.highlight().includes(index),
        wrong: this.wrong().includes(index),
        tally: tallyGroups(value),
        whole: Array.from({ length: pictures.whole }, (_, i) => i),
        half: pictures.half,
        share: Math.min(1, value / this.top()),
      };
    }),
  );
  /** For the gap marker: the shorter of the two lit bars sets the line the taller one rises from. */
  protected readonly gapLine = computed(() => {
    if (!this.gap() || this.highlight().length !== 2) return null;
    const [a, b] = this.highlight().map((index) => this.values()[index] ?? 0);
    const low = Math.min(a, b);
    const high = Math.max(a, b);
    return {
      low: low / this.top(),
      high: high / this.top(),
      tall: this.highlight()[a >= b ? 0 : 1],
    };
  });
  protected readonly slots = computed(() => Math.ceil(this.top() / this.scale()));

  private drag: { index: number; track: HTMLElement } | null = null;

  protected t(key: MeadowMessageKey, values: Record<string, string | number> = {}) {
    return meadowText(this.i.locale(), key, values);
  }

  protected format(n: number) {
    return this.i.format(n);
  }

  // ---- Picture rows -------------------------------------------------------------------------
  protected addPicture(index: number) {
    const value = this.values()[index] ?? 0;
    const next = Math.floor(value / this.scale()) * this.scale() + this.scale();
    if (next <= this.top()) this.change.emit({ index, value: next + (value % this.scale()) });
  }

  protected removePicture(index: number) {
    const value = this.values()[index] ?? 0;
    if (value >= this.scale()) this.change.emit({ index, value: value - this.scale() });
    else if (value > 0) this.change.emit({ index, value: 0 });
  }

  protected toggleHalf(index: number) {
    const value = this.values()[index] ?? 0;
    const half = this.scale() / 2;
    const hasHalf = value % this.scale() !== 0;
    this.change.emit({ index, value: hasHalf ? value - half : value + half });
  }

  // ---- Bars ---------------------------------------------------------------------------------
  protected barDown(event: PointerEvent, index: number) {
    const track = event.currentTarget as HTMLElement;
    event.preventDefault();
    track.focus({ preventScroll: true });
    track.setPointerCapture?.(event.pointerId);
    this.drag = { index, track };
    this.barTo(event);
  }

  protected barMove(event: PointerEvent) {
    if (this.drag) this.barTo(event);
  }

  protected barUp() {
    this.drag = null;
  }

  private barTo(event: PointerEvent) {
    if (!this.drag) return;
    const box = this.drag.track.getBoundingClientRect();
    if (!box.height) return;
    const share = 1 - (event.clientY - box.top) / box.height;
    const value = Math.max(0, Math.min(this.top(), Math.round(share * this.top())));
    if (value !== this.values()[this.drag.index])
      this.change.emit({ index: this.drag.index, value });
  }

  protected barKey(event: KeyboardEvent, index: number) {
    const value = this.values()[index] ?? 0;
    const moves: Record<string, number> = {
      ArrowUp: value + 1,
      ArrowRight: value + 1,
      ArrowDown: value - 1,
      ArrowLeft: value - 1,
      PageUp: value + this.scale(),
      PageDown: value - this.scale(),
      Home: 0,
      End: this.top(),
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(this.top(), moves[event.key]));
    if (next !== value) this.change.emit({ index, value: next });
  }
}
