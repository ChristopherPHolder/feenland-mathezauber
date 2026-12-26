import { Component, computed, input } from '@angular/core';
import type { FairFrame } from './fair-frame';
import { faceSign } from './fair-twists';
import { barRoom, placeTubes, project, stallFor } from './fair-layout';

/** The numbers over the bars: how many each has, and on the dice which sum it counts. */
@Component({
  selector: 'app-fair-labels',
  template: `@for (label of labels(); track $index) {
    <span
      class="label"
      [class.name]="label.name"
      [style.left.px]="label.x"
      [style.top.px]="label.y"
      [style.font-size.px]="label.size"
      >{{ label.text }}</span
    >
  }`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    .label {
      position: absolute;
      translate: -50% -50%;
      padding: 0.08em 0.4em;
      border-radius: var(--radius-pill);
      background: #2a1d52;
      color: #fff;
      font-weight: 700;
      line-height: 1.15;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .label.name {
      background: #ffdf8a;
      color: #2a1d52;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class FairLabels {
  readonly frame = input.required<FairFrame>();
  readonly width = input(0);
  readonly height = input(0);

  protected readonly labels = computed(() => {
    const { tally, kind } = this.frame();
    if (!tally) return [];
    const stall = stallFor(this.width(), this.height(), this.frame().timed);
    const tubes = placeTubes(stall, kind, tally.bars.length);
    const room = barRoom(tally.bars.map((bar) => bar.count));
    const size = Math.max(13, Math.min(26, stall.scale * 0.36));
    return tally.bars.flatMap((bar, n) => {
      const top = tubes.floor + (bar.count / room) * tubes.high + 0.24;
      const count = {
        text: `${bar.count}`,
        ...project(stall, tubes.xs[n], top, 0.3),
        size,
        name: false,
      };
      if (bar.kind) return [count];
      const { mark, number } = bar;
      const text =
        mark === 'hit' ? '✓' : mark ? faceSign(mark) : number === null ? '…' : `${number}`;
      // A long name ("2, 4 …") is as wide as its bar has room.
      const most = ((tubes.xs[1] - tubes.xs[0]) * stall.scale) / (text.length * 0.42 + 0.85);
      return [
        count,
        {
          text,
          ...project(stall, tubes.xs[n], tubes.floor - 0.3, 0.3),
          size: text.length > 3 ? Math.min(size, most) : size,
          name: true,
        },
      ];
    });
  });
}
