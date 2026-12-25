import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { pieceSizes, TICKS } from './fractions';
import { PicnicFood } from './picnic-food';
import { BoardPoint, strokeCuts } from './picnic-knife';
import { Food, roundFood } from './picnic-levels';

/** How far outside the rim the round marks sit, in drawing units of a 100-wide pie. */
const RING = 54;
/** How far a finger moves, in pixels, before a press becomes a knife stroke instead of a tap. */
const STROKE_START = 10;
/** A click this soon after a knife stroke ends belongs to the stroke, not to a mark. */
const AFTER_STROKE_MS = 500;

interface Stroke {
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  readonly path: BoardPoint[];
  live: boolean;
}

/**
 * The food to cut, with a tap target at every cut mark: around the rim of a pie or cake, and as
 * a tall band at every mark along a bar or ribbon. Tapping a mark cuts there; tapping a cut
 * takes it away. A finger can also cut like a knife: a swipe from the middle of a pie out to the
 * rim (or across it), or down across a bar, cuts at the nearest mark, with the knife line shown
 * while the finger moves. Given cuts (and a pie's top cut) are drawn but not offered. It only
 * shows and reports cuts; the game keeps them.
 */
@Component({
  selector: 'app-picnic-cutter',
  imports: [PicnicFood],
  host: {
    '[class.round]': 'round()',
    '[class.slicing]': 'knife().length > 0',
    '[class.wobble-a]': 'wobble() > 0 && wobble() % 2 === 1',
    '[class.wobble-b]': 'wobble() > 0 && wobble() % 2 === 0',
    '[attr.data-food]': 'food()',
    '[class.fine]': 'ticks() > 12',
    '[class.over]': 'over()',
  },
  template: `<div
    #board
    class="board"
    role="group"
    [attr.aria-label]="groupLabel()"
    [attr.aria-describedby]="describedBy()"
    (pointerdown)="press($event)"
    (pointermove)="slide($event)"
    (pointerup)="lift($event)"
    (pointercancel)="drop()"
  >
    <app-picnic-food
      class="food"
      [food]="food()"
      [sizes]="sizes()"
      [marked]="marked()"
      [over]="over()"
    />
    @if (round()) {
      <svg class="marks" viewBox="-12 -12 124 124" aria-hidden="true">
        <line class="given" x1="50" y1="50" x2="50" y2="6" />
        @for (mark of given(); track mark) {
          <line class="given" x1="50" y1="50" [attr.x2]="spot(mark).x" [attr.y2]="spot(mark).y" />
        }
        @for (mark of knife(); track mark) {
          <line
            class="knife"
            x1="50"
            y1="50"
            [attr.x2]="spot(mark, 56).x"
            [attr.y2]="spot(mark, 56).y"
          />
        }
      </svg>
    } @else {
      @for (mark of knife(); track mark) {
        <span class="knife-line" aria-hidden="true" [style.left.%]="place(mark).left"></span>
      }
    }
    @for (mark of marks(); track mark) {
      <button
        type="button"
        class="mark"
        [class.cut]="cuts().includes(mark)"
        [class.aimed]="knife().includes(mark)"
        [attr.aria-pressed]="cuts().includes(mark)"
        [attr.aria-label]="labels()[mark - 1]"
        [style.left.%]="place(mark).left"
        [style.top.%]="place(mark).top"
        [style.--turn]="mark / ticks() + 'turn'"
        [disabled]="disabled()"
        (click)="toggle.emit(mark)"
      >
        <span class="notch"></span>
      </button>
    }
  </div>`,
  styleUrl: './picnic-cutter.css',
})
export class PicnicCutter {
  readonly food = input.required<Food>();
  readonly cuts = input.required<readonly number[]>();
  readonly preset = input<readonly number[]>([]);
  /** Cut marks round the rim or along the strip. */
  readonly ticks = input(TICKS);
  /** One label per mark, 1 … 11: "Cut at mark 3". */
  readonly labels = input.required<readonly string[]>();
  readonly groupLabel = input('');
  readonly describedBy = input<string | null>(null);
  readonly disabled = input(false);
  /** The food itself is seen in the 3D picture under the marks. */
  readonly over = input(false);
  /** Where a point of the window is on the board, when the board does not lie straight. */
  readonly locate = input<((x: number, y: number) => BoardPoint) | null>(null);
  /** Goes up after each uneven share, to shake the pieces. */
  readonly wobble = input(0);
  /** The smallest and the biggest piece after an uneven share, until the next cut. */
  readonly marked = input<readonly [number, number] | null>(null);
  /** A mark was tapped (cut it, or take its cut away) or a knife stroke cut there. */
  readonly toggle = output<number>();

  protected readonly round = computed(() => roundFood(this.food()));
  protected readonly sizes = computed(() =>
    pieceSizes(this.round() ? 'round' : 'strip', this.cuts(), this.ticks()).map(
      (size) => size / this.ticks(),
    ),
  );
  protected readonly marks = computed(() =>
    Array.from({ length: this.ticks() - 1 }, (_, index) => index + 1).filter(
      (mark) => !this.preset().includes(mark),
    ),
  );
  protected readonly given = computed(() => this.preset().filter((mark) => mark > 0));
  /** Where the knife would cut if the finger lifted now. */
  protected readonly knife = signal<readonly number[]>([]);

  private readonly board = viewChild.required<ElementRef<HTMLElement>>('board');
  private stroke: Stroke | null = null;
  private strokeEnded = -Infinity;

  constructor() {
    // The click that follows a knife stroke must not also toggle the mark under the finger.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const swallow = (event: Event) => {
      if (event.timeStamp - this.strokeEnded > AFTER_STROKE_MS) return;
      this.strokeEnded = -Infinity;
      event.stopPropagation();
      event.preventDefault();
    };
    host.addEventListener('click', swallow, true);
    inject(DestroyRef).onDestroy(() => host.removeEventListener('click', swallow, true));
  }

  protected spot(mark: number, radius = 44) {
    const angle = (mark / this.ticks()) * Math.PI * 2 - Math.PI / 2;
    return { x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius };
  }

  /** Where a mark's tap target sits, in percent of the board. */
  protected place(mark: number) {
    if (this.round()) {
      const angle = (mark / this.ticks()) * Math.PI * 2 - Math.PI / 2;
      // The board is the pie's box widened by 12 units each side (124 wide).
      return {
        left: ((50 + Math.cos(angle) * RING + 12) / 124) * 100,
        top: ((50 + Math.sin(angle) * RING + 12) / 124) * 100,
      };
    }
    return { left: (4 + (112 * mark) / this.ticks()) / 1.2, top: 50 };
  }

  // ---- The knife --------------------------------------------------------------------------------

  protected press(event: PointerEvent) {
    if (this.disabled() || event.button > 0) return;
    this.stroke = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      path: [this.point(event)],
      live: false,
    };
  }

  protected slide(event: PointerEvent) {
    const stroke = this.stroke;
    if (!stroke || event.pointerId !== stroke.pointer) return;
    stroke.path.push(this.point(event));
    if (!stroke.live) {
      if (Math.hypot(event.clientX - stroke.x, event.clientY - stroke.y) < STROKE_START) return;
      stroke.live = true;
      // Keep the moves coming once the finger leaves the board, and the click off the marks.
      const board = this.board().nativeElement;
      if (board.setPointerCapture) board.setPointerCapture(event.pointerId);
    }
    this.knife.set(this.aimed(stroke.path));
  }

  protected lift(event: PointerEvent) {
    const stroke = this.stroke;
    if (!stroke || event.pointerId !== stroke.pointer) return;
    this.stroke = null;
    this.knife.set([]);
    if (!stroke.live) return;
    stroke.path.push(this.point(event));
    this.strokeEnded = event.timeStamp;
    if (this.disabled()) return;
    // A stroke only adds cuts; taking one away is a tap on it.
    for (const mark of this.aimed(stroke.path))
      if (!this.cuts().includes(mark)) this.toggle.emit(mark);
  }

  protected drop() {
    this.stroke = null;
    this.knife.set([]);
  }

  private aimed(path: readonly BoardPoint[]) {
    return strokeCuts(this.round(), path, this.ticks()).filter(
      (mark) => !this.preset().includes(mark),
    );
  }

  private point(event: PointerEvent): BoardPoint {
    const locate = this.locate();
    if (locate) return locate(event.clientX, event.clientY);
    const box = this.board().nativeElement.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) / (box.width || 1),
      y: (event.clientY - box.top) / (box.height || 1),
    };
  }
}
