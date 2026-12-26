import { Component, computed, inject, input } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { bakeryText, BakeryMessageKey } from './bakery-messages';
import type { TrickCard } from './bakery-order';

/**
 * How the film shows a level: cut it (or cut it both ways), add ghost rows, turn it round, count
 * the rows, fill a tray for a number of cookies, or take a mouse's bite away.
 */
export type DemoKind = 'cut' | 'cross' | 'ghost' | 'turn' | 'read' | 'fill' | 'shape' | 'bite';

interface Step {
  readonly caption: BakeryMessageKey;
  readonly ms: number;
}

const GAP = 14;
const R = 5;
const SPLIT = 12;
const X0 = 14;
const Y0 = 14;

/** The film's steps for each kind of level, in order. */
export function demoSteps(kind: DemoKind, pieces: number, ghosts = 1): readonly Step[] {
  const rest = { caption: 'demoOrder', ms: 900 } as const;
  const total = { caption: 'demoTotal', ms: 1700 } as const;
  const baked = { caption: 'demoBaked', ms: 2200 } as const;
  if (kind === 'read') return [rest, { caption: 'demoRows', ms: 2600 }, total, baked];
  if (kind === 'turn')
    return [
      rest,
      { caption: 'demoTurn', ms: 1700 },
      { caption: 'demoRows', ms: 2400 },
      total,
      baked,
    ];
  if (kind === 'ghost')
    return [
      rest,
      { caption: ghosts > 1 ? 'demoGhosts' : 'demoGhost', ms: 1600 },
      { caption: 'demoFull', ms: 1600 },
      { caption: ghosts > 1 ? 'demoNibbles' : 'demoNibble', ms: 1700 },
      total,
      baked,
    ];
  if (kind === 'fill')
    return [
      rest,
      { caption: 'demoFill', ms: 2000 },
      { caption: 'demoFillOn', ms: 2000 },
      { ...baked, ms: 1800 },
    ];
  if (kind === 'shape')
    return [
      rest,
      { caption: 'demoShape', ms: 2200 },
      { caption: 'demoShapeOther', ms: 2200 },
      { ...baked, ms: 1800 },
    ];
  if (kind === 'bite')
    return [
      { ...rest, caption: 'demoMouse' },
      { caption: 'demoFull', ms: 1900 },
      { caption: 'demoBite', ms: 1900 },
      { caption: 'demoLess', ms: 1900 },
      baked,
    ];
  return [
    rest,
    { caption: 'demoKnife', ms: 1700 },
    { caption: 'demoCut', ms: 1500 },
    ...(kind === 'cross' ? [{ caption: 'demoCross' as const, ms: 1700 }] : []),
    ...Array.from({ length: pieces }, () => ({ caption: 'demoPiece' as const, ms: 1500 })),
    total,
    baked,
  ];
}

/**
 * A tiny "how to bake" film in the bakery's own pieces, with made-up numbers that are never the
 * order on screen: the knife slides to the glowing gap, the tray splits, a finger taps each
 * piece's number and then the total, and the tray is baked. Ghost-row levels add a row and let
 * the dragon nibble it; the first levels count rows or turn the tray. It plays once by itself
 * and then waits on the last picture; the button plays it again or pauses it.
 */
@Component({
  selector: 'app-bakery-demo',
  imports: [FilmCaption],
  template: `
    <div class="film" [attr.data-kind]="kind()" aria-hidden="true">
      <svg [attr.viewBox]="'0 0 ' + box().width + ' ' + box().height">
        <g class="tray" [class.turning]="turned()">
          @for (piece of pieces(); track $index) {
            <rect
              class="dough"
              [class.done]="baked()"
              [attr.x]="piece.x"
              [attr.y]="piece.y"
              [attr.width]="piece.width"
              [attr.height]="piece.height"
              rx="6"
            />
          }
          @for (dot of dots(); track $index) {
            <circle
              [attr.cx]="dot.x"
              [attr.cy]="dot.y"
              [attr.r]="R"
              [class.ghost]="dot.ghost"
              [class.gone]="dot.gone"
              [class.empty]="dot.empty"
              [class.lit]="dot.lit"
              [class.baked]="baked()"
              [style.--d]="dot.delay + 's'"
            />
          }
          @if (mouse(); as at) {
            <g class="mouse" [attr.transform]="'translate(' + at.x + ' ' + at.y + ')'">
              <path d="M12 4q12-4 8 8" />
              <ellipse cx="4" cy="4" rx="11" ry="8" />
              <circle cx="-3" cy="-5" r="4.5" />
              <circle cx="5" cy="-6" r="4.5" />
              <circle class="eye" cx="-3" cy="3" r="1.4" />
            </g>
          }
          @if (across(); as at) {
            <line
              class="glow"
              [attr.x1]="at"
              [attr.x2]="at"
              [attr.y1]="Y0 - 4"
              [attr.y2]="rowY().at(-1)! + 4"
            />
          }
          @if (knife(); as knife) {
            <g class="knife" [style.transform]="'translateY(' + knife.y + 'px)'">
              <line [attr.x1]="X0 - 8" [attr.x2]="knife.x2" y1="0" y2="0" />
              <rect [attr.x]="X0 - 22" y="-5" width="16" height="10" rx="4" />
            </g>
          }
          @if (glow(); as glow) {
            <line
              class="glow"
              [attr.x1]="X0 - 4"
              [attr.x2]="glow.x2"
              [attr.y1]="glow.y"
              [attr.y2]="glow.y"
            />
          }
        </g>
        @for (piece of named(); track $index) {
          <rect
            class="tag"
            [attr.x]="piece.x - 8 - piece.text.length * 6"
            [attr.y]="piece.y - 13"
            [attr.width]="16 + piece.text.length * 12"
            height="26"
            rx="13"
          />
          <text class="line tag-text" [attr.x]="piece.x" [attr.y]="piece.y + 6">
            {{ piece.text }}
          </text>
        }
        @for (line of lines(); track $index) {
          <text class="line" [class.answer]="line.answer" [attr.x]="textX()" [attr.y]="line.y">
            {{ line.text }}
          </text>
        }
        @if (finger(); as finger) {
          <path
            class="finger"
            [style.transform]="'translate(' + finger.x + 'px, ' + finger.y + 'px) scale(0.55)'"
            d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
          />
        }
      </svg>
    </div>
    <div class="controls">
      <ol class="steps" aria-hidden="true">
        @for (n of numbers(); track n) {
          <li [class.on]="step() === n" [class.done]="step() > n">{{ n }}</li>
        }
      </ol>
      <button
        type="button"
        class="replay"
        [attr.aria-label]="t(playing() ? 'demoPause' : 'demoReplay')"
        [title]="t(playing() ? 'demoPause' : 'demoReplay')"
        (click)="toggle()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @if (playing()) {
            <path d="M8 5v14M16 5v14" />
          } @else {
            <path d="M7 4v16l13-8z" />
          }
        </svg>
      </button>
    </div>
    <p class="caption" aria-hidden="true">
      <ui-film-caption [text]="t(steps()[step()].caption)" [all]="captions()" />
    </p>
    <p class="sr-only">{{ summary() }}</p>
  `,
  styleUrl: './bakery-demo.css',
})
export class BakeryDemo {
  private readonly i = inject(LocaleService);
  readonly card = input.required<TrickCard>();
  readonly kind = input<DemoKind>('cut');

  protected readonly R = R;
  protected readonly X0 = X0;
  protected readonly Y0 = Y0;
  private readonly ghosts = computed(() =>
    this.kind() === 'ghost' ? Math.max(1, -(this.card().parts[1] ?? 0)) : 0,
  );
  private readonly cuts = computed(() => this.kind() === 'cut' || this.kind() === 'cross');
  /** The rows of each piece the film cuts into; the ghost and read films keep one tray. */
  private readonly parts = computed(() => {
    const { rows, parts } = this.card();
    return this.cuts() && parts.length > 1 && parts.every((p) => p > 0) ? parts : [rows];
  });
  protected readonly steps = computed(() =>
    demoSteps(this.kind(), this.parts().length, this.ghosts()),
  );
  private readonly film = demoFilm(() => this.steps().map((s) => s.ms));
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() => this.steps().map((step) => this.t(step.caption)));
  /** The words for a screen reader: the knife's story, or the steps of a film without a knife. */
  protected readonly summary = computed(() =>
    ['fill', 'shape', 'bite'].includes(this.kind())
      ? this.captions().join('. ')
      : this.t('demoSummary'),
  );
  protected readonly step = this.film.step;
  protected readonly playing = this.film.playing;
  protected readonly numbers = computed(() =>
    this.steps()
      .map((_, index) => index)
      .slice(1),
  );
  private readonly name = computed(() => this.steps()[this.step()].caption);
  private readonly at = (caption: BakeryMessageKey) =>
    this.steps().findIndex((step) => step.caption === caption);
  protected readonly baked = computed(() => this.name() === 'demoBaked');
  protected readonly turned = computed(
    () => this.kind() === 'turn' && this.step() >= this.at('demoTurn'),
  );
  /** The other tray with as many cookies, for the any-shape film. */
  private readonly other = computed(() => {
    const { rows, cols } = this.card();
    return rows === 2 ? { rows: 3, cols: (rows * cols) / 3 } : { rows: 2, cols: (rows * cols) / 2 };
  });
  /** How far the tray is filled so far, in the films that build one. */
  private readonly filled = computed(() => {
    const { rows, cols } = this.card();
    const step = this.step();
    if (this.kind() === 'fill') return { rows: [1, 5, rows][step] ?? rows, cols };
    if (this.kind() !== 'shape') return null;
    return step === 0 ? { rows: 1, cols: 1 } : step === 1 ? { rows, cols } : this.other();
  });
  /** Rows and columns as the tray lies now: the turn film swaps them. */
  private readonly shape = computed(() => {
    const { rows, cols } = this.card();
    if (this.kind() === 'fill') return { rows: rows + 2, cols };
    if (this.kind() === 'shape') return { rows: 4, cols: Math.max(cols, this.other().cols) };
    return this.turned() ? { rows: cols, cols: rows } : { rows, cols };
  });
  private readonly split = computed(() => this.cuts() && this.step() >= this.at('demoCut'));
  /** The cut from top to bottom, for a tray cut both ways. */
  private readonly crossed = computed(
    () => this.kind() === 'cross' && this.step() >= this.at('demoCross'),
  );
  private readonly ghostShown = computed(() => this.kind() === 'ghost' && this.step() >= 1);
  private readonly nibbled = computed(() => this.kind() === 'ghost' && this.step() >= 3);

  /** Where each row's dots sit, with the pieces pulled apart after the cut. */
  protected readonly rowY = computed(() => {
    const parts = this.parts();
    const ys: number[] = [];
    let y = Y0;
    parts.forEach((part, index) => {
      for (let row = 0; row < part; row++) ys.push(y + row * GAP);
      y += part * GAP + (this.split() && index < parts.length - 1 ? SPLIT : 0);
    });
    if (this.kind() === 'turn' || this.filled())
      return Array.from({ length: this.shape().rows }, (_, r) => Y0 + r * GAP);
    for (let ghost = 0; ghost < this.ghosts(); ghost++) ys.push(Y0 + ys.length * GAP);
    return ys;
  });
  private readonly colX = computed(() =>
    Array.from(
      { length: this.shape().cols },
      (_, col) => X0 + col * GAP + (this.crossed() && col >= this.card().across![0] ? SPLIT : 0),
    ),
  );
  /** The line the second cut runs along, glowing until it is made. */
  protected readonly across = computed(() =>
    this.kind() === 'cross' && this.split() && !this.crossed()
      ? X0 + this.card().across![0] * GAP - GAP / 2
      : null,
  );
  protected readonly mouse = computed(() => {
    const { bite, rows, cols } = this.card();
    return bite ? { x: X0 + (cols - 1) * GAP, y: Y0 + (rows - 1) * GAP } : null;
  });
  protected readonly dots = computed(() => {
    const rows = this.rowY();
    const firstGhost = this.ghosts() ? rows.length - this.ghosts() : rows.length;
    const counting = this.name() === 'demoRows';
    const filled = this.filled();
    const { bite, rows: height, cols: width } = this.card();
    return rows.flatMap((y, row) =>
      this.colX().map((x, col) => ({
        x,
        y,
        ghost: row >= firstGhost,
        gone: row >= firstGhost && (!this.ghostShown() || this.nibbled()),
        empty: filled
          ? row >= filled.rows || col >= filled.cols
          : !!bite && row >= height - bite.rows && col >= width - bite.cols,
        lit: counting,
        delay: row * 0.45,
      })),
    );
  });
  protected readonly pieces = computed(() => {
    const { cols } = this.shape();
    const rows = this.rowY();
    const width = cols * GAP + 6;
    if (!this.split()) {
      const ghostOff = this.kind() === 'ghost' && (!this.ghostShown() || this.nibbled());
      const last = rows.length - 1 - (ghostOff ? this.ghosts() : 0);
      return [
        { x: X0 - GAP / 2 - 3, y: Y0 - GAP / 2 - 3, width, height: rows[last] - rows[0] + GAP + 6 },
      ];
    }
    let start = 0;
    const strips = this.parts().map((part) => {
      const top = rows[start];
      const bottom = rows[start + part - 1];
      start += part;
      return { x: X0 - GAP / 2 - 3, y: top - GAP / 2 - 3, width, height: bottom - top + GAP + 6 };
    });
    if (!this.crossed()) return strips;
    const [left, right] = this.card().across!;
    return strips.flatMap((strip) => [
      { ...strip, width: left * GAP + 6 },
      { ...strip, x: strip.x + left * GAP + SPLIT, width: right * GAP + 6 },
    ]);
  });
  /** Just big enough for the tray at its tallest (turned, split or with a ghost row) and the sums. */
  protected readonly box = computed(() => {
    const { rows, cols } = this.card();
    const tall = Math.max(
      this.filled() ? this.shape().rows : rows + this.ghosts(),
      this.kind() === 'turn' ? cols : 0,
    );
    const split = (this.parts().length - 1) * SPLIT;
    const sums = Y0 + 6 + 4 * 22;
    return {
      width: this.textX() + 112,
      height: Math.max(Y0 + tall * GAP + split, sums),
    };
  });
  /** The sums start just right of the tray at its widest (turned, the rows lie across). */
  protected readonly textX = computed(() => {
    const { rows, cols } = this.card();
    const wide = this.filled()
      ? this.shape().cols
      : this.kind() === 'turn'
        ? Math.max(rows, cols)
        : cols;
    return X0 + wide * GAP + (this.kind() === 'cross' ? SPLIT : 0) + 22;
  });

  private readonly cutGap = computed(() => {
    const parts = this.parts();
    if (parts.length < 2) return null;
    return Y0 + parts[0] * GAP - GAP / 2;
  });
  protected readonly knife = computed(() => {
    const gap = this.cutGap();
    if (!this.cuts() || gap === null || this.split()) return null;
    const moving = this.name() === 'demoKnife';
    return { y: moving ? gap : Y0 + GAP / 2, x2: X0 + this.shape().cols * GAP };
  });
  protected readonly glow = computed(() => {
    const gap = this.cutGap();
    if (!this.cuts() || gap === null || this.split()) return null;
    return { y: gap, x2: X0 + this.shape().cols * GAP };
  });

  /** On a tray cut both ways, how many cookies each named piece has: two pieces at a time. */
  protected readonly named = computed(() => {
    const { across } = this.card();
    if (!this.crossed() || !across) return [];
    const first = this.at('demoPiece');
    return this.pieces().flatMap((piece, index) => {
      const row = Math.floor(index / across.length);
      if (this.step() < first + row) return [];
      return {
        x: piece.x + piece.width / 2,
        y: piece.y + piece.height / 2,
        text: `${this.parts()[row] * across[index % across.length]}`,
      };
    });
  });

  /** The sums written beside the tray, one line per step done. */
  protected readonly lines = computed(() => {
    const { rows, cols } = this.card();
    const step = this.step();
    const out: { text: string; y: number; answer: boolean }[] = [];
    const add = (text: string, answer = false) =>
      out.push({ text, y: Y0 + 6 + out.length * 22, answer });
    const { bite, across } = this.card();
    if (this.kind() === 'fill') {
      add(`? × ${cols} = ${rows * cols}`);
      if (step >= 1) add(`5 × ${cols} = ${5 * cols}`);
      if (step >= 2) add(`${rows} × ${cols} = ${rows * cols}`, true);
      return out;
    }
    if (this.kind() === 'shape') {
      const { rows: a, cols: b } = this.other();
      add(`? × ? = ${rows * cols}`);
      if (step >= 1) add(`${rows} × ${cols} = ${rows * cols}`, true);
      if (step >= 2) add(`${a} × ${b} = ${rows * cols}`, true);
      return out;
    }
    if (bite) {
      const [full, gone] = [rows * cols, bite.rows * bite.cols];
      if (step >= 1) add(`${rows} × ${cols} = ${full}`);
      if (step >= 2) add(`${bite.rows} × ${bite.cols} = ${gone}`);
      if (step >= 3) add(`${full} − ${gone} = ${full - gone}`, true);
      return out;
    }
    const shape = this.shape();
    out.push({ text: `${shape.rows} × ${shape.cols} = ?`, y: Y0 + 6, answer: false });
    const parts = this.parts();
    if (this.kind() === 'cross' && across) {
      // Their numbers stand on the pieces, so beside the tray there is only the sum of them.
      const [a, b, c, d] = parts.flatMap((part) => across.map((side) => part * side));
      if (step >= this.at('demoTotal')) {
        add(`${a} + ${b}`);
        add(`+ ${c} + ${d}`);
        add(`= ${rows * cols}`, true);
      }
    } else if (this.kind() === 'cut') {
      parts.forEach((part, index) => {
        if (step >= this.at('demoCut') + index + 1) add(`${part} × ${cols} = ${part * cols}`);
        else if (this.split()) add(`${part} × ${cols} = ?`);
      });
      if (step >= this.at('demoTotal'))
        add(`${parts.map((p) => p * cols).join(' + ')} = ${rows * cols}`, true);
    } else if (this.kind() === 'ghost') {
      const [full, gone] = [(rows + this.ghosts()) * cols, this.ghosts() * cols];
      if (step >= this.at('demoFull')) add(`${rows + this.ghosts()} × ${cols} = ${full}`);
      if (step >= this.at('demoTotal')) add(`${full} − ${gone} = ${rows * cols}`, true);
    } else {
      if (step >= this.at('demoRows'))
        add(
          Array.from({ length: shape.rows }, (_, r) => (r + 1) * shape.cols)
            .slice(0, 4)
            .join(', ') + (shape.rows > 4 ? ' …' : ''),
        );
      if (step >= this.at('demoTotal')) add(`${shape.rows} × ${shape.cols} = ${rows * cols}`, true);
    }
    return out;
  });

  /** Where the finger points: the knife, a piece's line, the ghost row or the total. */
  protected readonly finger = computed(() => {
    const name = this.name();
    const lines = this.lines();
    if (name === 'demoKnife' || name === 'demoCut') {
      const gap = this.cutGap();
      return gap === null ? null : { x: X0 - 26, y: gap - 4 };
    }
    const filled = this.filled();
    if (filled && name !== 'demoBaked' && name !== 'demoOrder')
      return {
        x: X0 + (filled.cols - 1) * GAP - 8,
        y: this.rowY()[filled.rows - 1] - 2,
      };
    if (name === 'demoCross') return { x: this.colX()[this.card().across![0]] - 18, y: Y0 + 20 };
    if (name === 'demoGhost' || name === 'demoGhosts')
      return { x: X0 + GAP, y: this.rowY().at(-1)! - 4 };
    if (
      name === 'demoPiece' ||
      name === 'demoFull' ||
      name === 'demoTotal' ||
      name === 'demoBite' ||
      name === 'demoLess'
    ) {
      const tag = name === 'demoPiece' ? this.named().at(-2) : undefined;
      if (tag) return { x: tag.x + 14, y: tag.y };
      const line = lines.at(-1)!;
      return { x: this.textX() + 60, y: line.y - 6 };
    }
    return null;
  });

  protected t(key: BakeryMessageKey) {
    return bakeryText(this.i.locale(), key);
  }

  protected toggle() {
    this.film.toggle();
  }
}
