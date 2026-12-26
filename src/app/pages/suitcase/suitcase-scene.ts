import { Component, computed, input } from '@angular/core';
import { DragonFace, TimeFigure } from '@feenland/ui';
import { dragonById, DRAGONS } from '../../core/dragons/dragons';
import { SuitcaseCaseArt } from './suitcase-case-art';
import type { SuitcaseFrame } from './suitcase-frame';
import { project, type SuitcaseLayout } from './suitcase-layout';
import { SuitcaseSticker } from './suitcase-sticker';
import { ThingPicture } from './suitcase-thing-picture';

/**
 * The packing room drawn flat, wherever 3D is missing. It shares the 3D world's layout, so the
 * buttons over the things fit both. Decorative only: the game's buttons and live text carry the
 * meaning.
 */
@Component({
  selector: 'app-suitcase-scene',
  imports: [DragonFace, SuitcaseCaseArt, SuitcaseSticker, ThingPicture, TimeFigure],
  template: `
    <div class="room" [style.height.px]="floor().y">
      <div
        class="window"
        [style.left.px]="window().x"
        [style.top.px]="window().y"
        [style.width.px]="window().size"
      >
        <app-suitcase-sticker [trip]="frame().trip" />
      </div>
      @if (frame().timed) {
        <span class="rope" [style.left.px]="ropeAt().x" [style.top.px]="ropeAt().y"></span>
        <div
          class="balloon"
          [class.is-off]="gone() === 1"
          [style.left.px]="ropeAt().x"
          [style.top.px]="ropeAt().y"
          [style.width.px]="window().size * 0.42"
          [style.--gone]="gone()"
        >
          <ui-time-figure kind="balloon" [class.is-tearing]="gone() > 0.72 && gone() < 1" />
        </div>
      }
      <div class="dusk" [style.opacity]="gone() * 0.32"></div>
    </div>
    <div class="bed" [style.top.px]="floor().y" [style.width.px]="roomRight()"></div>
    @for (plank of planks(); track plank) {
      <div
        class="plank"
        [style.left.px]="layout().shelf.x"
        [style.width.px]="layout().shelf.w"
        [style.top.px]="plank"
      ></div>
    }
    <app-suitcase-case-art
      class="case"
      [open]="frame().open"
      [golden]="frame().golden"
      [style.left.px]="caseBox().x"
      [style.top.px]="caseBox().y"
      [style.width.px]="caseBox().w"
    />
    <div
      class="dragon"
      [class.is-sneezing]="frame().sneezes % 2 === 1"
      [style.left.px]="caseBox().x + caseBox().w * 1.02"
      [style.top.px]="floor().y - caseBox().w * 0.5"
      [style.font-size.px]="caseBox().w * 0.25"
    >
      <ui-dragon-face [colors]="dragon()" />
    </div>
    @if (gone() === 1) {
      <svg
        class="card"
        viewBox="0 0 52 36"
        [style.left.px]="caseBox().x + caseBox().w * 0.7"
        [style.top.px]="caseBox().y + caseBox().w * 0.5"
        [style.width.px]="caseBox().w * 0.26"
      >
        <rect x="1" y="1" width="50" height="34" rx="3" fill="#fffaf0" stroke="#d9c7ae" />
        <rect x="5" y="5" width="42" height="26" fill="#8fd0f2" />
        <path d="M5 31q16-12 42 0z" fill="#6fbf5f" />
        <circle cx="29" cy="14" r="7" fill="#ff6f91" />
        <rect x="27" y="23" width="4" height="4" fill="#b9783f" />
      </svg>
    }
    @for (one of things(); track one.id) {
      <app-thing-picture
        class="thing"
        [class.is-packed]="one.packed"
        [class.is-shown]="one.shown"
        [thing]="one.id"
        [style.left.px]="one.x"
        [style.top.px]="one.y"
        [style.width.px]="one.size"
      />
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      display: block;
      overflow: hidden;
      background: #c98f5d;
    }
    :host > * {
      position: absolute;
    }
    .room {
      inset: 0 0 auto;
      background: linear-gradient(#f3dfef, #fbeedd);
    }
    .window {
      position: absolute;
      translate: -50% 0;
    }
    /* The balloon hangs on its rope at the window; its foot is the rope's end. */
    .rope {
      position: absolute;
      width: 3px;
      height: 30px;
      translate: 0 -100%;
      background: #c89a5c;
    }
    .balloon {
      position: absolute;
      transform: translate(-46%, calc(-100% - 8px - var(--gone) * 12px));
      transform-origin: 50% 100%;
      transition: transform 0.3s linear;
    }
    .balloon.is-off {
      transform: translate(60%, -420%) rotate(16deg);
      opacity: 0;
      transition:
        transform 1.2s cubic-bezier(0.6, 0, 0.9, 0.5),
        opacity 0.2s 1s;
    }
    .balloon ui-time-figure {
      display: block;
      /* It fills up with the time that is gone. */
      scale: calc(0.6 + var(--gone) * 0.55);
      transform-origin: 50% 100%;
    }
    .dusk {
      position: absolute;
      inset: 0;
      background: #e8905c;
    }
    .card {
      rotate: -8deg;
    }
    .bed {
      left: 0;
      bottom: 0;
      background: linear-gradient(#8fa9e8, #6f89d0);
    }
    .plank {
      height: 8px;
      border-radius: 4px;
      background: #8a5a34;
    }
    .case {
      aspect-ratio: 200 / 150;
    }
    .thing {
      transition:
        left 0.5s ease,
        top 0.5s ease,
        width 0.5s ease,
        opacity 0.2s ease 0.35s;
    }
    .thing.is-packed {
      opacity: 0;
    }
    .thing.is-shown {
      z-index: 2;
    }
    @media (prefers-reduced-motion: no-preference) {
      .balloon ui-time-figure {
        animation: tug 1.6s ease-in-out infinite alternate;
      }
      .balloon .is-tearing {
        animation: tug 0.22s ease-in-out infinite alternate;
      }
      .card {
        animation: flutter-in 1.6s 0.5s ease-in-out backwards;
      }
    }
    @keyframes tug {
      from {
        transform: rotate(calc(-4deg - var(--gone) * 9deg));
      }
      to {
        transform: rotate(calc(4deg + var(--gone) * 9deg));
      }
    }
    @keyframes flutter-in {
      from {
        opacity: 0;
        transform: translateY(-160px) rotate(50deg);
      }
      40% {
        opacity: 1;
        transform: translate(-34px, -100px) rotate(-40deg);
      }
      70% {
        transform: translate(26px, -40px) rotate(24deg);
      }
    }
    :host-context(.calm-motion) .thing,
    :host-context(.calm-motion) .balloon {
      transition: none;
    }
    :host-context(.calm-motion) .balloon ui-time-figure,
    :host-context(.calm-motion) .card {
      animation: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .thing,
      .balloon,
      .balloon.is-off {
        transition: none;
      }
    }
  `,
})
export class SuitcaseScene {
  readonly frame = input.required<SuitcaseFrame>();
  readonly layout = input.required<SuitcaseLayout>();

  protected readonly dragon = computed(() => dragonById(this.frame().dragon) ?? DRAGONS[0]);
  protected readonly floor = computed(() => project(this.layout().lens, { x: 0, y: 0, z: 0 }));
  protected readonly roomRight = computed(() =>
    this.layout().beside ? this.layout().room.w : this.layout().width,
  );
  private readonly unit = computed(() => this.layout().unit);
  protected readonly window = computed(() => {
    const { room } = this.layout();
    const top = this.floor().y - room.y;
    return { x: this.floor().x, y: room.y + top * 0.06, size: this.unit() * 1.5 };
  });
  protected readonly caseBox = computed(() => {
    const w = this.unit() * 1.9;
    return { x: this.floor().x - w / 2, y: this.floor().y - w * 0.68, w };
  });
  /** The share of the time gone; the balloon is off at 1. */
  protected readonly gone = computed(() => 1 - (this.frame().timer ?? 1));
  /** Where the balloon is tied: the right end of the window's sill. */
  protected readonly ropeAt = computed(() => ({
    x: this.window().x + this.window().size * 0.36,
    y: this.window().y + this.window().size * 0.95,
  }));
  /** The boards the things stand on, one per shelf row. */
  protected readonly planks = computed(() => [
    ...new Set(this.layout().cells.map((cell) => cell.footY)),
  ]);
  protected readonly things = computed(() => {
    const { cells, scale } = this.layout();
    const box = this.caseBox();
    const size = this.unit() * scale;
    return this.frame().things.map((one) => {
      const cell = cells[one.cell];
      const { shown, pair } = this.frame();
      const side = pair ? pair.indexOf(one.id) : -1;
      if (shown === one.id || side >= 0) {
        const big = this.unit() * (side >= 0 ? 1 : 1.2);
        // Two things that change places are held up side by side.
        const middle = this.floor().x + (side >= 0 ? (side - 0.5) * this.unit() * 1.5 : 0);
        return {
          ...one,
          packed: false,
          shown: true,
          x: middle - big / 2,
          y: box.y - big * 0.55,
          size: big,
        };
      }
      return one.packed
        ? { ...one, shown: false, x: this.floor().x - size / 2, y: box.y + box.w * 0.3, size }
        : { ...one, shown: false, x: cell.footX - size / 2, y: cell.footY - size, size };
    });
  });
}
