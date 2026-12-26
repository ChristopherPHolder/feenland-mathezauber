import {
  afterNextRender,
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
import { LocaleService } from '../../core/locale';
import { RobotPart } from './robots-art';
import { canFlip, freeOf, type RobotPlay } from './robots-game';
import { benchLayout } from './robots-layout';
import { robotsText, type RobotsMessageKey } from './robots-messages';
import { extentOf, poseCells, sizeOf } from './robots-parts';

/**
 * The bench: every part lies in a place of its own. Tap one to take it, tap it again to turn it, or
 * pull it into the belly. A part in the belly leaves its shadow on the bench.
 */
@Component({
  selector: 'app-robots-bench',
  imports: [RobotPart],
  template: `
    <ul #bench role="list" class="bench" [attr.aria-label]="t('tray')">
      @for (slot of slots(); track slot.piece) {
        <li [style.left.px]="slot.x" [style.top.px]="slot.y" [style.width.px]="slot.size">
          <button
            type="button"
            class="part"
            [attr.data-piece]="slot.inside ? null : slot.piece"
            [class.held]="slot.piece === held()"
            [class.gone]="slot.inside"
            [class.pulled]="slot.piece === pulled()"
            [class.calls]="calls() && slot.first"
            [class.stiff]="stiff() && slot.piece === held()"
            [attr.aria-label]="slot.label"
            [attr.aria-pressed]="slot.piece === held()"
            [disabled]="disabled() || slot.inside"
            (click)="chosen.emit(slot.piece)"
          >
            <svg [attr.viewBox]="slot.box" aria-hidden="true">
              <g [appRobotPart]="slot.part" [pose]="slot.pose" [rusty]="slot.rusty" />
            </svg>
          </button>
        </li>
      }
    </ul>
    @if (play().task.freedom !== 'still') {
      <div class="tools">
        <button
          type="button"
          class="tool turn"
          [class.calls]="stuck() && turns() && !flips()"
          [disabled]="disabled() || !turns()"
          [attr.aria-label]="t('turn')"
          (click)="turned.emit()"
        >
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M25 11a11 11 0 1 0 2 7" />
            <path class="tip" d="M27.500 4v8.500H19z" />
          </svg>
        </button>
        @if (play().task.freedom === 'flip') {
          <button
            type="button"
            class="tool flip"
            [class.calls]="stuck() && flips()"
            [disabled]="disabled() || !flips()"
            [attr.aria-label]="t('flip')"
            (click)="flipped.emit()"
          >
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 4v24" stroke-dasharray="3 4" />
              <path class="left" d="M12 9v14H3z" />
              <path class="tip" d="M20 9v14h9z" />
            </svg>
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 8px;
      min-width: 0;
      min-height: 0;
    }
    .bench {
      position: relative;
      flex: 1 1 0;
      min-width: 0;
      margin: 0;
      padding: 0;
      border-radius: var(--radius-tile);
      background: linear-gradient(#d9a066, #c98a4e);
      box-shadow: inset 0 0 0 2px #9b6233;
      list-style: none;
    }
    li {
      position: absolute;
      aspect-ratio: 1;
    }
    .part {
      display: block;
      width: 100%;
      height: 100%;
      padding: 0;
      border: 0;
      border-radius: 14px;
      background: none;
      cursor: grab;
      touch-action: none;
      -webkit-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
    }
    .part svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
      pointer-events: none;
    }
    .part.held {
      background: #fff8e8;
      box-shadow: 0 0 0 3px var(--focus);
    }
    .part.gone {
      cursor: default;
    }
    .part.gone svg {
      opacity: 0.22;
      filter: brightness(0);
    }
    .part.pulled svg {
      opacity: 0.2;
    }
    .tools {
      display: flex;
      flex: none;
      flex-direction: column;
      justify-content: center;
      gap: 8px;
    }
    .tool {
      flex: 0 1 74px;
      display: grid;
      place-items: center;
      width: 62px;
      min-height: 44px;
      padding: 0;
      border: 0;
      border-radius: 16px;
      background: #dff3ef;
      box-shadow: inset 0 0 0 2px #2f7471;
      cursor: pointer;
    }
    .tool:disabled {
      opacity: 0.45;
      cursor: default;
    }
    .tool svg {
      width: 40px;
      fill: none;
      stroke: #1d5552;
      stroke-width: 3.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .tool .tip {
      fill: #1d5552;
    }
    .tool .left {
      fill: #9fd4cc;
    }
    .part:focus-visible,
    .tool:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 2px;
    }
    /* On a sideways screen the tools stand side by side under the bench. */
    @media (orientation: landscape) {
      :host {
        flex-direction: column;
        gap: 6px;
      }
      .tools {
        flex-direction: row;
      }
      .tool {
        flex: 1 1 0;
      }
    }
    @media (orientation: landscape) and (max-height: 520px) {
      .tool svg {
        width: 34px;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .calls {
        animation: hop 1.6s ease-in-out infinite;
      }
      .stiff svg {
        animation: stiff 0.36s ease-in-out;
      }
    }
    @keyframes stiff {
      20%,
      60% {
        transform: rotate(-7deg);
      }
      40%,
      80% {
        transform: rotate(7deg);
      }
    }
    @keyframes hop {
      0%,
      60%,
      100% {
        transform: none;
      }
      72% {
        transform: translateY(-9px);
      }
      86% {
        transform: translateY(-3px);
      }
    }
    :host-context(.calm-motion) .calls,
    :host-context(.calm-motion) .stiff svg {
      animation: none;
    }
  `,
})
export class RobotsBench {
  private readonly i = inject(LocaleService);
  readonly play = input.required<RobotPlay>();
  readonly held = input<number | null>(null);
  /** This one is on the finger just now. */
  readonly pulled = input<number | null>(null);
  /** It is time to take one. */
  readonly calls = input(false);
  /** The held part did not fit the way it lies. */
  readonly stuck = input(false);
  /** Somebody tries to turn the held part, but it is rusty. */
  readonly stiff = input(false);
  readonly disabled = input(false);
  readonly chosen = output<number>();
  readonly turned = output();
  readonly flipped = output();

  private readonly bench = viewChild.required<ElementRef<HTMLElement>>('bench');
  private readonly size = signal({ width: 0, height: 0 });
  protected readonly flips = computed(() => {
    const held = this.held();
    return held !== null && canFlip(this.play(), held);
  });

  protected readonly turns = computed(() => {
    const held = this.held();
    return held !== null && freeOf(this.play(), held) !== 'still';
  });

  private readonly reaches = computed(() =>
    this.play().task.pieces.map(({ part, pose }) => {
      const { width, height } = extentOf(poseCells(part, pose));
      return Math.max(width, height);
    }),
  );
  protected readonly slots = computed(() => {
    const { task, poses, at } = this.play();
    const { width, height } = this.size();
    const { slots, cell } = benchLayout(width, height, this.reaches());
    const first = at.findIndex((here) => !here);
    return slots.map((slot, piece) => {
      const { part, rusty } = task.pieces[piece]!;
      const reach = slot.size / cell;
      return {
        ...slot,
        piece,
        part,
        rusty,
        pose: poses[piece]!,
        inside: !!at[piece],
        first: piece === first,
        box: `${-reach / 2} ${-reach / 2} ${reach} ${reach}`,
        label: robotsText(this.i.locale(), rusty ? 'partRusty' : 'partOnBench', {
          name: this.t(`part.${part}`),
          n: sizeOf(part),
        }),
      };
    });
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry)
          this.size.set({ width: entry.contentRect.width, height: entry.contentRect.height });
      });
      observer.observe(this.bench().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
  protected t(key: RobotsMessageKey) {
    return robotsText(this.i.locale(), key);
  }
}
