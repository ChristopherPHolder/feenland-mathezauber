import { Component, computed, input, model, output, signal } from '@angular/core';

/**
 * The dots of the grid, 0–8 row by row, and where their centres sit in the 300 × 300 drawing.
 */
const DOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;
const centre = (dot: number) => ({ x: (dot % 3) * 100 + 50, y: Math.floor(dot / 3) * 100 + 50 });
/** How close to a dot's centre a finger counts as touching it, in drawing units (a cell is 100). */
const REACH = 40;
/** A click this soon after a finger left the grid came from that finger: already handled. */
const POINTER_CLICK_MS = 800;

/**
 * The pattern after the finger reaches `dot`, as on an Android phone: a dot already used is
 * passed over; a straight move over an unused dot (0 → 2 over 1) takes that dot first. The
 * accounts API checks patterns by the same rule (`src/app/core/accounts/pattern-lock.ts`; a spec
 * keeps the two equal).
 */
export function patternWithDot(pattern: readonly number[], dot: number): readonly number[] {
  if (!Number.isInteger(dot) || dot < 0 || dot > 8 || pattern.includes(dot)) return pattern;
  const last = pattern.at(-1);
  if (last !== undefined) {
    const [a, b] = [centre(last), centre(dot)];
    const middle = ((a.y + b.y) / 2 - 50) / 100;
    const column = ((a.x + b.x) / 2 - 50) / 100;
    if (Number.isInteger(middle) && Number.isInteger(column)) {
      const between = middle * 3 + column;
      if (between !== last && between !== dot && !pattern.includes(between)) {
        return [...pattern, between, dot];
      }
    }
  }
  return [...pattern, dot];
}

/**
 * The kids' pattern lock: a 3 × 3 grid of big dots. A finger draws a line through them (the
 * grid captures the pointer, so the line follows outside it too); lifting after a drawn line
 * emits `drawn`. Each dot is also a button, so tapping dots one by one, a keyboard or a switch
 * builds the same pattern; the caller offers the clear and submit buttons and the spoken
 * progress. `display` shows a pattern without taking input: the line with each dot's number in
 * order, the first one marked, for grown-up pages and printed login cards.
 */
@Component({
  selector: 'ui-pattern-lock',
  template: `@if (display()) {
      <svg
        class="picture"
        viewBox="0 0 300 300"
        [attr.role]="label() ? 'img' : null"
        [attr.aria-label]="label() || null"
        [attr.aria-hidden]="label() ? null : 'true'"
      >
        <polyline class="line" [attr.points]="points()" />
        @for (dot of dots; track dot) {
          @let order = pattern().indexOf(dot);
          <circle
            class="mark"
            [class.is-on]="order >= 0"
            [class.is-first]="order === 0"
            [attr.cx]="place(dot).x"
            [attr.cy]="place(dot).y"
            [attr.r]="order >= 0 ? 30 : 13"
          />
          @if (order >= 0) {
            <text class="number" [attr.x]="place(dot).x" [attr.y]="place(dot).y">
              {{ order + 1 }}
            </text>
          }
        }
      </svg>
    } @else {
      <div
        class="pad"
        role="group"
        [attr.aria-label]="label() || null"
        [class.is-drawing]="drawing()"
        [class.is-wrong]="wrong()"
        (pointerdown)="down($event)"
        (pointermove)="move($event)"
        (pointerup)="up($event)"
        (pointercancel)="cancel($event)"
        (lostpointercapture)="cancel($event)"
      >
        <svg class="lines" viewBox="0 0 300 300" aria-hidden="true">
          <polyline class="line" [attr.points]="points()" />
          @if (reach(); as reach) {
            <line
              class="line reaching"
              [attr.x1]="reach.from.x"
              [attr.y1]="reach.from.y"
              [attr.x2]="reach.to.x"
              [attr.y2]="reach.to.y"
            />
          }
        </svg>
        @for (dot of dots; track dot) {
          <button
            type="button"
            class="dot"
            [class.is-on]="pattern().includes(dot)"
            [class.is-last]="pattern().at(-1) === dot"
            [attr.aria-label]="dotLabels()[dot] ?? dot + 1"
            [attr.aria-pressed]="pattern().includes(dot)"
            [disabled]="disabled()"
            (click)="tap(dot, $event)"
          >
            <span class="ring"><span class="core"></span></span>
          </button>
        }
      </div>
    }`,
  styles: `
    :host {
      display: block;
      width: 100%;
      max-width: 420px;
    }
    .pad {
      position: relative;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      grid-template-rows: repeat(3, minmax(0, 1fr));
      aspect-ratio: 1;
      border-radius: var(--radius-panel, 24px);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
      /* The finger draws; the page must not scroll or select text under it. */
      touch-action: none;
      -webkit-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
    }
    .lines {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .line {
      fill: none;
      stroke: var(--pink);
      stroke-width: 14;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .reaching {
      stroke-opacity: 0.55;
    }
    .is-wrong .line {
      stroke: var(--pink-deep);
      stroke-dasharray: 2 22;
    }
    .is-wrong {
      animation: shake 0.5s ease-in-out;
    }
    .dot {
      position: relative;
      display: grid;
      place-items: center;
      min-width: 0;
      min-height: 0;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: none;
      color: inherit;
      cursor: pointer;
      touch-action: none;
    }
    .dot:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: -6px;
    }
    .dot:disabled {
      cursor: default;
    }
    .ring {
      display: grid;
      place-items: center;
      width: 46%;
      aspect-ratio: 1;
      border: 3px solid transparent;
      border-radius: 50%;
      transition:
        transform 0.15s,
        border-color 0.15s;
    }
    .core {
      width: 40%;
      aspect-ratio: 1;
      border-radius: 50%;
      background: var(--muted);
      transition: background-color 0.15s;
    }
    .is-on .ring {
      border-color: var(--pink);
      background: var(--pink-ground);
      transform: scale(1.08);
    }
    .is-on .core {
      background: var(--pink);
    }
    .is-last .ring {
      transform: scale(1.18);
    }
    .dot:disabled .core {
      background: #8a9bb0;
    }
    .dot:disabled.is-on .core {
      background: var(--pink);
    }
    .picture {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 1;
      print-color-adjust: exact;
    }
    .mark {
      fill: var(--muted);
    }
    .mark.is-on {
      fill: var(--pink);
      stroke: var(--paper);
      stroke-width: 4;
    }
    .mark.is-first {
      fill: var(--ink);
    }
    .number {
      fill: var(--paper);
      font: 700 34px var(--font-sans, sans-serif);
      text-anchor: middle;
      dominant-baseline: central;
    }
    @keyframes shake {
      20%,
      60% {
        transform: translateX(-10px);
      }
      40%,
      80% {
        transform: translateX(10px);
      }
    }
  `,
})
export class PatternLock {
  /** The dots in order, 0–8 row by row. Drawing and taps change it; the caller may clear it. */
  readonly pattern = model<readonly number[]>([]);
  /** Shows the pattern as a picture instead of taking one. */
  readonly display = input(false);
  /** The grid's name (drawing), or the picture's description (display); empty hides a picture. */
  readonly label = input('');
  /** Each dot's spoken name, in dot order, such as "Dot 1, top left". */
  readonly dotLabels = input<readonly string[]>([]);
  readonly disabled = input(false);
  /** The last try was wrong: the line turns dotted and the grid shakes. */
  readonly wrong = input(false);
  /** A finger drew through at least two dots and lifted: the pattern it left. */
  readonly drawn = output<readonly number[]>();

  protected readonly dots = DOTS;
  protected readonly place = centre;
  /** The finger's spot while it draws, in drawing units. */
  private readonly finger = signal<{ readonly x: number; readonly y: number } | null>(null);
  protected readonly drawing = computed(() => this.finger() !== null);
  protected readonly points = computed(() =>
    this.pattern()
      .map((dot) => `${centre(dot).x},${centre(dot).y}`)
      .join(' '),
  );
  /** The loose end of the line, from the last dot to the finger. */
  protected readonly reach = computed(() => {
    const finger = this.finger();
    const last = this.pattern().at(-1);
    return finger && last !== undefined ? { from: centre(last), to: finger } : null;
  });

  /** The stroke a finger draws now: its pointer and the dots it touched. */
  private stroke: { readonly id: number; touched: Set<number> } | null = null;
  /** Whether the last stroke was a tap: then the next touch goes on from the pattern. */
  private tapping = true;
  private lastLift = Number.NEGATIVE_INFINITY;

  protected down(event: PointerEvent) {
    if (this.disabled() || this.stroke || event.button !== 0) return;
    const pad = event.currentTarget as HTMLElement;
    pad.setPointerCapture?.(event.pointerId);
    // After a drawn line a new touch starts over, as on a phone; dots tapped one by one add up.
    if (!this.tapping) this.pattern.set([]);
    this.stroke = { id: event.pointerId, touched: new Set() };
    this.follow(event, pad);
  }

  protected move(event: PointerEvent) {
    if (this.stroke?.id !== event.pointerId) return;
    this.follow(event, event.currentTarget as HTMLElement);
  }

  protected up(event: PointerEvent) {
    const stroke = this.stroke;
    if (stroke?.id !== event.pointerId) return;
    this.end(event);
    this.tapping = stroke.touched.size < 2;
    if (!this.tapping) this.drawn.emit(this.pattern());
  }

  protected cancel(event: PointerEvent) {
    if (this.stroke?.id === event.pointerId) this.end(event);
  }

  protected tap(dot: number, event: MouseEvent) {
    // A finger's click lands after its stroke, which took the dot already.
    if (event.detail > 0 && event.timeStamp - this.lastLift < POINTER_CLICK_MS) return;
    this.tapping = true;
    this.pattern.update((pattern) => patternWithDot(pattern, dot));
  }

  private end(event: PointerEvent) {
    this.stroke = null;
    this.lastLift = event.timeStamp;
    this.finger.set(null);
  }

  private follow(event: PointerEvent, pad: HTMLElement) {
    const box = pad.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    const x = ((event.clientX - box.left) / box.width) * 300;
    const y = ((event.clientY - box.top) / box.height) * 300;
    this.finger.set({ x, y });
    const column = Math.floor(x / 100);
    const row = Math.floor(y / 100);
    if (column < 0 || column > 2 || row < 0 || row > 2) return;
    const dot = row * 3 + column;
    const spot = centre(dot);
    if (Math.hypot(x - spot.x, y - spot.y) > REACH) return;
    this.stroke?.touched.add(dot);
    this.pattern.update((pattern) => patternWithDot(pattern, dot));
  }
}
