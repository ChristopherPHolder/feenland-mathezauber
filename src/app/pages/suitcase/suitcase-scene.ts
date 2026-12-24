import { Component, computed, input } from '@angular/core';
import { DragonFace } from '@feenland/ui';
import { DRAGONS } from '../../core/dragons/dragons';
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
  imports: [DragonFace, SuitcaseCaseArt, SuitcaseSticker, ThingPicture],
  template: `
    <div class="room" [style.height.px]="floor().y">
      <div class="window" [style.left.px]="window().x" [style.width.px]="window().size">
        <app-suitcase-sticker [trip]="frame().trip" />
      </div>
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
      top: 6%;
      translate: -50% 0;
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
    :host-context(.calm-motion) .thing {
      transition: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .thing {
        transition: none;
      }
    }
  `,
})
export class SuitcaseScene {
  readonly frame = input.required<SuitcaseFrame>();
  readonly layout = input.required<SuitcaseLayout>();

  protected readonly dragon = computed(
    () => DRAGONS.find((one) => one.id === this.frame().dragon) ?? DRAGONS[0],
  );
  protected readonly floor = computed(() => project(this.layout().lens, { x: 0, y: 0, z: 0 }));
  protected readonly roomRight = computed(() =>
    this.layout().beside ? this.layout().room.w : this.layout().width,
  );
  private readonly unit = computed(() => this.layout().unit);
  protected readonly window = computed(() => ({ x: this.floor().x, size: this.unit() * 1.5 }));
  protected readonly caseBox = computed(() => {
    const w = this.unit() * 1.9;
    return { x: this.floor().x - w / 2, y: this.floor().y - w * 0.68, w };
  });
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
      if (this.frame().shown === one.id) {
        const big = this.unit() * 1.2;
        return {
          ...one,
          packed: false,
          shown: true,
          x: this.floor().x - big / 2,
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
