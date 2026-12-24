import { Component, computed, input } from '@angular/core';
import { CLOTHS, DISC, rowParts, TILE } from './weaver-beads';

const COLUMN = 100;
const ROW = 104;
const HEM = 26;

/**
 * A woven blanket hanging from its rod: one band of beads per row, a hem, and tassels. It draws
 * what the child wove; a blanket that is not woven yet is only a rod with loose threads.
 */
@Component({
  selector: 'app-weaver-blanket',
  template: `<svg [attr.viewBox]="viewBox()" aria-hidden="true">
    @if (rows(); as woven) {
      <rect
        class="cloth"
        x="0"
        y="0"
        [attr.width]="width()"
        [attr.height]="height()"
        rx="16"
        [attr.fill]="colors().edge"
      />
      @for (row of parts(); track $index; let r = $index) {
        <rect
          x="14"
          [attr.y]="hem + r * rowStep"
          [attr.width]="width() - 28"
          [attr.height]="rowStep - 8"
          rx="10"
          [attr.fill]="colors().band"
        />
        @for (part of row; track $index; let c = $index) {
          <path
            [attr.transform]="
              'translate(' +
              (c + 0.5) * columnStep +
              ' ' +
              (hem + (r + 0.46) * rowStep) +
              ') scale(.8)'
            "
            [attr.d]="part.path"
            [attr.fill]="part.color"
            stroke="#fff8e8"
            stroke-width="9"
            stroke-linejoin="round"
          />
        }
      }
      <path class="tassels" [attr.d]="tassels()" [attr.stroke]="colors().edge" />
    } @else {
      <path class="threads" [attr.d]="threads()" />
    }
    <rect class="rod" x="-34" y="-16" [attr.width]="width() + 68" height="30" rx="15" />
    <circle class="knob" cx="-34" cy="-1" r="24" />
    <circle class="knob" [attr.cx]="width() + 34" cy="-1" r="24" />
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .rod {
      fill: #a86c38;
      stroke: #6a3f1a;
      stroke-width: 6;
    }
    .knob {
      fill: #f2b84a;
      stroke: #6a3f1a;
      stroke-width: 6;
    }
    .cloth {
      stroke: #00000024;
      stroke-width: 5;
    }
    .tassels {
      fill: none;
      stroke-width: 14;
      stroke-linecap: round;
    }
    .threads {
      fill: none;
      stroke: #a58d6b;
      stroke-width: 9;
      stroke-linecap: round;
      stroke-dasharray: 26 22;
    }
  `,
})
export class WeaverBlanket {
  /** Its rows of bead letters, first at the top; null while it is not woven. */
  readonly rows = input.required<readonly string[] | null>();
  /** Which of the ribbon colours. */
  readonly color = input(0);
  /** Show only the first beads of each row, and the first rows, for a small picture. */
  readonly columns = input(12);
  readonly most = input(9);
  /** Keep the shape of this many rows, so a row of blankets lines up. */
  readonly hold = input(0);

  protected readonly hem = HEM;
  protected readonly rowStep = ROW;
  protected readonly columnStep = COLUMN;
  protected readonly colors = computed(() => CLOTHS[this.color() % CLOTHS.length]);
  protected readonly width = computed(() => this.columns() * COLUMN);
  private readonly shown = computed(() => (this.rows() ?? []).slice(0, this.most()));
  protected readonly height = computed(() => this.shown().length * ROW + HEM * 2 - 8);
  protected readonly viewBox = computed(() => {
    const tall = Math.max(this.height(), this.hold() * ROW + HEM * 2);
    return `-64 -30 ${this.width() + 128} ${tall + 90}`;
  });
  protected readonly parts = computed(() =>
    this.shown().map((row) =>
      rowParts(row.slice(0, this.columns())).map((part) => {
        if (part.kind === 'bead') return { path: part.look.path, color: part.look.color };
        if (part.kind === 'gap') return { path: 'M0 0', color: 'none' };
        const look = part.kind === 'disc' ? DISC : TILE;
        return { path: look.path, color: look.color };
      }),
    ),
  );
  protected readonly tassels = computed(() => {
    const y = this.height() + 4;
    return Array.from(
      { length: this.columns() * 2 },
      (_, n) => `M${(n + 0.5) * (COLUMN / 2)} ${y}v${n % 2 ? 34 : 44}`,
    ).join('');
  });
  protected readonly threads = computed(() => {
    const long = Math.max(3, this.hold()) * ROW * 0.72;
    return Array.from(
      { length: this.columns() },
      (_, n) => `M${(n + 0.5) * COLUMN} 26v${Math.round(long * (0.8 + 0.2 * Math.sin(n * 2.4)))}`,
    ).join('');
  });
}
