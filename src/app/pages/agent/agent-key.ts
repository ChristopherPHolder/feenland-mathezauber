import { Component, computed, input, output } from '@angular/core';
import { ToyPicture } from '../../shared/toys/toy-picture';
import { ALPHABET, DRAWINGS, type Mark, numberOf, SIZE } from './agent-code';
import type { Task } from './agent-game';
import { type Layout, paperOf } from './agent-layout';
import { AgentMark } from './agent-mark';
import { AgentWheel } from './agent-wheel';

/** Where each letter stands in the four drawings, and the lines between them. */
const PLACES = DRAWINGS.map((letters, drawing) =>
  [...letters].map((letter, n) => {
    if (drawing > 1) return { letter, ...[{ x: 50, y: 20 }, { x: 20, y: 50 }, { x: 80, y: 50 }, { x: 50, y: 80 }][n]! }; // prettier-ignore
    return { letter, x: 17 + (n % 3) * 33, y: 17 + Math.floor(n / 3) * 33 };
  }),
);
const GRID = 'M34 3V97M66 3V97M3 34H97M3 66H97';
const CROSS = 'M6 6L94 94M94 6L6 94';

/** The key to the message: a paper beside the machine, or the wheel. */
@Component({
  selector: 'app-agent-key',
  imports: [AgentMark, AgentWheel, ToyPicture],
  template: `
    @switch (paper()) {
      @case ('corners') {
        <span class="drawings" [style.--cols]="wide() ? 4 : 2">
          @for (drawing of drawings; track $index) {
            <svg viewBox="0 0 100 100" [class.dim]="away($index)">
              <path [attr.d]="$index < 2 ? grid : cross" />
              @for (one of drawing; track one.letter) {
                <text [attr.x]="one.x" [attr.y]="one.y">{{ one.letter }}</text>
              }
              @if ($odd) {
                @for (one of drawing; track one.letter) {
                  <circle [attr.cx]="one.x" [attr.cy]="one.y + 12" r="2.800" />
                }
              }
            </svg>
          }
        </span>
      }
      @case ('alphabet') {
        <span class="alphabet" [style.--cols]="columns()" [style.--size.px]="size()">
          @for (letter of letters; track letter) {
            <span
              class="one"
              [class.dim]="keep() && !keep()!.includes(letter)"
              [class.start]="letter === before()"
              ><b>{{ letter }}</b
              ><i>{{ $index + 1 }}</i></span
            >
          }
        </span>
      }
      @case ('wheel') {
        <app-agent-wheel
          [turn]="turn()"
          [width]="at().key.w"
          [height]="at().key.h"
          [turns]="task().kind.way === 'set'"
          [keep]="keep()"
          [lit]="lit()"
          (turned)="turned.emit($event)"
        >
          <span class="note">
            @if (task().clue; as clue) {
              @if (task().kind.clue === 'pair') {
                <b class="secret">{{ clue.code }}</b
                ><i class="is">=</i><b class="real">{{ clue.real }}</b>
              } @else {
                <b class="real">{{ clue.real }}</b
                ><i class="dots">– – –</i>
              }
            } @else if (task().kind.way === 'set') {
              <i class="ask">?</i>
            } @else {
              <b class="secret">{{ sample.code }}</b
              ><i class="is">=</i><b class="real">{{ real() }}</b>
            }
          </span>
          <span class="note" small>
            @if (task().clue; as clue) {
              @if (task().kind.clue === 'pair') {
                <b class="secret">{{ clue.code }}</b
                ><b class="real">{{ clue.real }}</b>
              } @else {
                <b class="real">{{ clue.real }}</b
                ><i class="dots">– –</i>
              }
            } @else if (task().kind.way === 'set') {
              <i class="ask">?</i>
            }
          </span>
        </app-agent-wheel>
      }
      @case ('known') {
        @for (known of known(); track known.toy) {
          <span class="known" [style.--n]="known.cells.length" [class.apart]="!aligned()">
            <span class="what">
              <app-toy-picture [toy]="known.toy" />
              @if (!aligned()) {
                <strong>{{ known.text }}</strong>
              }
            </span>
            <span class="cells">
              @for (cell of known.cells; track $index) {
                <span class="cell" [class.dim]="cell.dim">
                  <app-agent-mark [mark]="cell.mark" />
                  @if (aligned()) {
                    <b>{{ cell.letter }}</b>
                  }
                </span>
              }
            </span>
          </span>
        }
      }
    }
  `,
  styleUrl: './agent-key.css',
  host: {
    'aria-hidden': 'true',
    '[class]': "'is-' + paper()",
    '[style.left.px]': 'at().key.x',
    '[style.top.px]': 'at().key.y',
    '[style.width.px]': 'at().key.w',
    '[style.height.px]': 'at().key.h',
  },
})
export class AgentKey {
  readonly task = input.required<Task>();
  readonly at = input.required<Pick<Layout, 'key' | 'beside'>>();
  readonly turn = input(0);
  /** The place whose letter is looked for now; the lamp helps with that one. */
  readonly place = input(0);
  readonly lamp = input(false);
  readonly turned = output<number>();

  protected readonly drawings = PLACES;
  protected readonly grid = GRID;
  protected readonly cross = CROSS;
  protected readonly letters = ALPHABET;
  protected readonly paper = computed(() => paperOf(this.task()));
  /** An example of how to read the wheel: outside the secret letter, inside the real one. */
  protected readonly sample = { code: 'A' };
  protected readonly real = computed(() => ALPHABET[(((0 - this.turn()) % SIZE) + SIZE) % SIZE]!);
  protected readonly wide = computed(() => this.at().key.w > this.at().key.h * 1.6);
  protected readonly aligned = computed(() => this.task().known.length === 1);

  private readonly target = computed(() => this.task().word.text[this.place()] ?? 'A');
  protected away(drawing: number) {
    return this.lamp() && !DRAWINGS[drawing]!.includes(this.target());
  }
  /** Six letters in a row, among them the right one: enough to search, too many to guess. */
  protected readonly keep = computed<readonly string[] | null>(() => {
    const { kind, code } = this.task();
    if (!this.lamp() || kind.way !== 'read') return null;
    const mark = code[this.place()];
    const letter = mark?.kind === 'letter' ? mark.letter : this.target();
    const shift = (this.place() * 2 + code.length) % 6;
    const from = numberOf(letter) - 1 - shift;
    if (kind.code === 'wheel') return Array.from({ length: 6 }, (_, n) => ALPHABET[(from + n + SIZE) % SIZE]!); // prettier-ignore
    const first = Math.max(0, Math.min(SIZE - 6, from));
    return ALPHABET.slice(first, first + 6);
  });
  /** In a chain of jumps: the letter to start from. */
  protected readonly before = computed(() => {
    const { kind, word } = this.task();
    const n = this.place();
    return this.lamp() && kind.code === 'jumps' && n ? word.text[n - 1]! : null;
  });
  /** With the lamp on, the two letters of the note shine on the wheel: they have to meet. */
  protected readonly lit = computed(() => {
    const { clue } = this.task();
    if (!this.lamp() || !clue) return { codes: [], reals: [] };
    return { codes: [clue.code], reals: [clue.real] };
  });

  /** As many columns as give the largest letters. */
  protected readonly columns = computed(() => {
    const { w, h } = this.at().key;
    const room = (cols: number) => Math.min((w - 16) / cols, ((h - 12) / Math.ceil(SIZE / cols)) * 0.74); // prettier-ignore
    return [13, 9, 7, 6, 5].reduce((best, cols) => (room(cols) > room(best) ? cols : best));
  });
  protected readonly size = computed(() => {
    const { w, h } = this.at().key;
    const cols = this.columns();
    return Math.min((w - 16) / cols, ((h - 12) / Math.ceil(SIZE / cols)) * 0.74);
  });

  protected readonly known = computed(() => {
    const { known, code } = this.task();
    const used = new Set(code.map((mark) => (mark.kind === 'sign' ? mark.sign : -1)));
    return known.map(({ word, signs }) => ({
      toy: word.toy,
      text: word.text,
      cells: signs.map((sign, n) => ({
        mark: { kind: 'sign', sign } satisfies Mark,
        letter: word.text[n]!,
        // The lamp leaves only the signs that the message needs.
        dim: this.lamp() && !used.has(sign),
      })),
    }));
  });
}
