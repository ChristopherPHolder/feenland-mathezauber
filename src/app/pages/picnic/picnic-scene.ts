import { Component, computed, input } from '@angular/core';
import { AnimalFace } from '../../shared/animals/animal-face';
import { PicnicFood } from './picnic-food';
import { PicnicMeasure } from './picnic-measure';
import type { PicnicFrame } from './picnic-frame';

/**
 * The flat picnic: the meadow, the blanket with the guests behind it, the food in the middle,
 * the ant line marching in from the right to a big biscuit and the friends who joined on a little back blanket.
 * It is what devices without WebGL (and the tests) see in place of the 3D picnic.
 */
@Component({
  selector: 'app-picnic-scene',
  imports: [AnimalFace, PicnicFood, PicnicMeasure],
  host: {
    'aria-hidden': 'true',
    '[class.golden]': 'frame().golden',
    '[class.served]': 'frame().served',
    '[class.close]': '!!frame().close',
    '[class.finished]': 'frame().finished',
  },
  template: `
    <div class="sky"></div>
    <div class="hill"></div>
    @if (frame().joined.length) {
      <div class="joined">
        @for (friend of frame().joined; track friend) {
          <app-animal-face [kind]="friend" />
        }
      </div>
    }
    <!-- The two blankets of a comparison are the game's own answers, drawn over this. -->
    @if (frame().close !== 'pair') {
      <div class="guests">
        @for (guest of frame().guests; track $index) {
          <app-animal-face [kind]="guest" [class.munch]="frame().served" [style.--i]="$index" />
        }
      </div>
      <div class="blanket">
        <div class="foods">
          @for (food of frame().foods; track $index) {
            @if (food.covered) {
              <span class="cloth"></span>
            } @else if (!frame().close) {
              <!-- Close up the game lays the food here itself, with the marks to cut at. -->
              <app-picnic-food
                class="food"
                [class.strip]="food.food === 'bar' || food.food === 'ribbon'"
                [food]="food.food"
                [sizes]="food.sizes"
                [shaded]="food.shaded"
                [second]="food.second ?? []"
                [gone]="food.gone ?? []"
                [apart]="frame().served"
              />
            }
          }
          @if (frame().measure; as measure) {
            <app-picnic-measure class="food" [unit]="measure.unit" [share]="measure.share" />
          }
          @if (frame().berries; as berries) {
            <svg class="basket" viewBox="0 0 60 40">
              <path d="M4 14h52l-6 24H10z" />
              @for (b of berryDots(); track $index) {
                <circle [attr.cx]="b.x" [attr.cy]="b.y" r="3" />
              }
            </svg>
          }
        </div>
      </div>
    }
    @if (frame().ants !== null) {
      <div
        class="ants"
        [class.hurry]="(frame().ants ?? 0) > 0.75"
        [class.parade]="frame().crumbGone && !frame().served"
        [style.--walk]="frame().ants"
      >
        <svg class="biscuit" viewBox="0 0 48 30">
          <ellipse class="biscuit-side" cx="24" cy="18" rx="22" ry="11" />
          <ellipse class="biscuit-top" cx="24" cy="13" rx="22" ry="11" />
          <path class="biscuit-drops" d="M13 11h.1M22 7h.1M33 10h.1M18 17h.1M29 17h.1M38 14h.1" />
        </svg>
        <div class="line">
          @for (ant of antSlots; track ant) {
            <svg class="ant" viewBox="0 0 34 24" [style.--i]="ant">
              <path class="ant-legs" d="M12 15l-4 7M16 15v7M20 15l4 7M6 7l-4-5M9 6l-1-5" />
              <circle cx="27" cy="13" r="6" />
              <circle cx="17" cy="14" r="4" />
              <circle cx="8" cy="11" r="6" />
              <circle class="ant-white" cx="5.5" cy="9.5" r="2.4" />
              <circle class="ant-eye" cx="4.8" cy="9.7" r="1.1" />
            </svg>
          }
        </div>
      </div>
    }
    @if (frame().golden) {
      <svg class="spoon" viewBox="0 0 24 60">
        <ellipse cx="12" cy="12" rx="10" ry="12" />
        <rect x="9" y="22" width="6" height="36" rx="3" />
      </svg>
    }
    @if (frame().served) {
      <div class="hearts">
        @for (h of [0, 1, 2]; track h) {
          <span class="heart" [style.--i]="h">♥</span>
        }
      </div>
    }
  `,
  styleUrl: './picnic-scene.css',
})
export class PicnicScene {
  readonly frame = input.required<PicnicFrame>();
  protected readonly antSlots = [0, 1, 2, 3, 4];
  protected readonly berryDots = computed(() => {
    const left = Math.min(30, this.frame().berries?.basket ?? 0);
    return Array.from({ length: left }, (_, index) => ({
      x: 10 + (index % 10) * 4.4,
      y: 32 - Math.floor(index / 10) * 6,
    }));
  });
}
