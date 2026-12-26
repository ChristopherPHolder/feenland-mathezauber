import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { ALPHABET, SIZE, unlock, wheelTurn } from './agent-code';

const STEP = 360 / SIZE;
/** Smaller than this a ring cannot be read any more: then there are two straight rulers. */
export const RING_FROM = 186;

/**
 * The letter wheel: outside the letters of the code, inside the real ones. The inner wheel turns. On a
 * low screen the same letters stand on two straight rulers, one below the other.
 */
@Component({
  selector: 'app-agent-wheel',
  template: `
    @if (ring()) {
      <svg
        viewBox="-100 -100 200 200"
        class="ring"
        [class.turns]="turns()"
        (pointerdown)="grab($event)"
        (pointermove)="drag($event)"
        (pointerup)="drop()"
        (pointercancel)="drop()"
      >
        <circle r="99" fill="#e8b04a" />
        <circle r="96" fill="#1d2446" />
        <circle r="75" fill="#e8b04a" />
        <circle r="73" fill="#fff8e4" />
        <circle r="50" fill="#e8b04a" />
        <circle r="47.500" fill="#2f8f8a" />
        @for (letter of letters; track letter; let n = $index) {
          <g class="code" [class.lit]="lit().codes.includes(letter)" [class.dim]="dim(letter)">
            <circle [attr.cx]="spots[n]!.x * 85.5" [attr.cy]="spots[n]!.y * 85.5" r="10" />
            <text [attr.x]="spots[n]!.x * 85.5" [attr.y]="spots[n]!.y * 85.5">
              {{ letter }}
            </text>
          </g>
        }
        <g class="disc" [style.rotate.deg]="angle()">
          @for (letter of letters; track letter; let n = $index) {
            <g class="real" [style.translate]="places[n]">
              <g
                class="upright"
                [class.lit]="lit().reals.includes(letter)"
                [class.dim]="dimReal(letter)"
                [style.rotate.deg]="-angle()"
              >
                <circle r="8.600" />
                <text>{{ letter }}</text>
              </g>
            </g>
          }
        </g>
      </svg>
      <span class="note"><ng-content /></span>
    } @else {
      <span class="side"><ng-content select="[small]" /></span>
      <span
        class="rulers"
        [style.--cols]="columns()"
        (pointerdown)="grab($event)"
        (pointermove)="drag($event)"
        (pointerup)="drop()"
        (pointercancel)="drop()"
      >
        @for (letter of letters; track letter) {
          <span class="pair" [class.dim]="dim(letter)">
            <b [class.lit]="lit().codes.includes(letter)">{{ letter }}</b>
            <i [class.lit]="lit().reals.includes(real(letter))">{{ real(letter) }}</i>
          </span>
        }
      </span>
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      line-height: 1;
      user-select: none;
    }
    :host(.is-flat) {
      grid-template-columns: auto minmax(0, 1fr);
      gap: 6px;
      padding: 5px 7px;
    }
    .ring {
      width: 100%;
      height: 100%;
      filter: drop-shadow(0 4px 8px #0006);
    }
    .ring.turns {
      cursor: grab;
      touch-action: none;
    }
    text {
      font-size: 14px;
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: central;
      fill: #ffe9a8;
    }
    circle {
      stroke: none;
    }
    .code circle,
    .real circle {
      fill: none;
    }
    .real text {
      font-size: 12.5px;
      fill: #2a2140;
    }
    .code.lit circle {
      fill: #ffd23e;
    }
    .code.lit text {
      fill: #2a2140;
    }
    .real .lit circle {
      fill: #ffb928;
    }
    .dim {
      opacity: 0.22;
    }
    .note {
      position: absolute;
      display: grid;
      place-items: center;
      pointer-events: none;
    }
    .rulers {
      display: grid;
      grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
      gap: 4px 1px;
      width: 100%;
      height: 100%;
      touch-action: none;
    }
    .pair {
      display: grid;
      grid-template-rows: 1fr 1fr;
      border-radius: 5px;
      overflow: hidden;
      font-size: clamp(13px, 4.4cqw, 19px);
      font-weight: 700;
      text-align: center;
    }
    b,
    i {
      display: grid;
      place-items: center;
      font-weight: 700;
      font-style: normal;
    }
    b {
      background: #1d2446;
      color: #ffe9a8;
    }
    i {
      background: #fff8e4;
      color: #2a2140;
    }
    b.lit,
    i.lit {
      background: #ffd23e;
      color: #2a2140;
    }
    @media (prefers-reduced-motion: no-preference) {
      .disc,
      .upright {
        transition: rotate 0.16s linear;
      }
    }
    :host-context(.calm-motion) .disc,
    :host-context(.calm-motion) .upright {
      transition: none;
    }
  `,
  host: { 'aria-hidden': 'true', '[class.is-flat]': '!ring()' },
})
export class AgentWheel {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** So many letters on; it may go round more than once. */
  readonly turn = input.required<number>();
  readonly width = input.required<number>();
  readonly height = input.required<number>();
  /** The child may turn it. */
  readonly turns = input(false);
  /** Only these letters of the code are bright. */
  readonly keep = input<readonly string[] | null>(null);
  readonly lit = input<{ readonly codes: readonly string[]; readonly reals: readonly string[] }>({ codes: [], reals: [] }); // prettier-ignore
  /** Turned on by so many letters. */
  readonly turned = output<number>();

  protected readonly letters = ALPHABET;
  protected readonly spots = ALPHABET.map((_, n) => {
    const turn = ((n * STEP - 90) * Math.PI) / 180;
    return { x: Math.cos(turn), y: Math.sin(turn) };
  });
  protected readonly places = this.spots.map(({ x, y }) => `${(x * 62).toFixed(2)}px ${(y * 62).toFixed(2)}px`); // prettier-ignore
  protected readonly ring = computed(() => Math.min(this.width(), this.height()) >= RING_FROM);
  protected readonly columns = computed(() => (this.width() > 620 && this.height() < 130 ? 26 : 13)); // prettier-ignore
  protected readonly angle = computed(() => this.turn() * STEP);
  private readonly held = signal<{ readonly at: number; readonly x: number } | null>(null);

  protected real(code: string) {
    return unlock(code, wheelTurn(this.turn()));
  }
  protected dim(code: string) {
    return !!this.keep() && !this.keep()!.includes(code);
  }
  protected dimReal(letter: string) {
    const keep = this.keep();
    return !!keep && !keep.some((code) => this.real(code) === letter);
  }

  private angleOf({ clientX, clientY }: PointerEvent): number {
    const { left, top, width, height } = this.host.nativeElement.getBoundingClientRect();
    return (Math.atan2(clientY - top - height / 2, clientX - left - width / 2) * 180) / Math.PI;
  }
  protected grab(event: PointerEvent) {
    if (!this.turns()) return;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.held.set({ at: this.angleOf(event), x: event.clientX });
  }
  protected drag(event: PointerEvent) {
    const held = this.held();
    if (!held) return;
    const column = this.width() / (this.columns() + 2);
    const now = this.angleOf(event);
    // The short way round.
    const by = this.ring() ? ((((now - held.at + 180) % 360) + 360) % 360) - 180 : ((event.clientX - held.x) / column) * STEP; // prettier-ignore
    const steps = Math.trunc(by / STEP);
    if (!steps) return;
    this.held.set({ at: held.at + steps * STEP, x: held.x + steps * column });
    this.turned.emit(steps);
  }
  protected drop() {
    this.held.set(null);
  }
}
