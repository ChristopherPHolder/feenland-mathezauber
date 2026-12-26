import { Component, computed, input } from '@angular/core';
import { AnimalFace } from '../../shared/animals/animal-face';
import type { FriendKind } from './picnic-friends';
import { onPlate } from './picnic-table';
import type { Box } from './picnic-view';

/**
 * The berry basket and the plates. Berries leave the basket and land on every plate at once, in
 * rows of five. The last `later` plates are kept for later and wear a little lid. It only shows;
 * the game deals. In the film it stands by itself; in the picnic every part has its place on the
 * scene, where the 3D picture draws it (`over`) or this does.
 */
@Component({
  selector: 'app-picnic-deal',
  imports: [AnimalFace],
  host: {
    '[style.--plates]': 'plates().length',
    '[class.many]': 'plates().length > 5',
    '[class.placed]': '!!places()',
  },
  template: `
    <div
      class="basket"
      role="img"
      [attr.aria-label]="basketLabel()"
      [style.left.px]="places()?.basket?.left"
      [style.top.px]="places()?.basket?.top"
      [style.width.px]="places()?.basket?.width"
      [style.height.px]="places()?.basket?.height"
    >
      @if (!over()) {
        <svg viewBox="0 0 120 54" aria-hidden="true">
          <path class="handle" d="M22 24q38-34 76 0" />
          <path class="weave" d="M8 22h104l-10 30H18z" />
          @for (berry of basketBerries(); track $index) {
            <circle class="berry" [attr.cx]="berry.x" [attr.cy]="berry.y" r="3.4" />
          }
        </svg>
      }
    </div>
    <ul class="plates">
      @for (plate of plates(); track $index) {
        <li
          class="plate"
          [class.later]="$index >= plates().length - later()"
          [attr.aria-label]="plateLabels()[$index]"
          [style.left.px]="places()?.plates?.[$index]?.left"
          [style.top.px]="places()?.plates?.[$index]?.top"
          [style.width.px]="places()?.plates?.[$index]?.width"
          [style.height.px]="places()?.plates?.[$index]?.height"
        >
          @if (over()) {
            <!-- The plate, its friend and its berries are in the 3D picture. -->
          } @else if ($index >= plates().length - later()) {
            <svg class="lid" viewBox="0 0 32 32" aria-hidden="true">
              <path d="M4 22q12-16 24 0z" />
              <circle cx="16" cy="9" r="2.5" />
            </svg>
          } @else {
            <app-animal-face [kind]="guests()[$index]" />
          }
          @if (!over()) {
            <svg class="dish" viewBox="0 0 60 60" aria-hidden="true">
              <circle class="rim" cx="30" cy="30" r="28" />
              @for (berry of $index < filled() ? plateBerries() : []; track $index) {
                <circle
                  class="berry"
                  [class.new]="$index >= before()"
                  [attr.cx]="berry.x"
                  [attr.cy]="berry.y"
                  r="3.6"
                />
              }
            </svg>
          }
        </li>
      }
    </ul>
  `,
  styleUrl: './picnic-deal.css',
})
export class PicnicDeal {
  readonly total = input.required<number>();
  /** Berries on each plate now, and before the last handful (for the drop-in). */
  readonly dealt = input.required<number>();
  readonly before = input(0);
  /** How many plates have their berries already; the others are still empty. */
  readonly filled = input(Infinity);
  readonly guests = input.required<readonly FriendKind[]>();
  readonly later = input(0);
  readonly basketLabel = input.required<string>();
  readonly plateLabels = input.required<readonly string[]>();
  /** Where everything stands on the scene, in pixels from its corner. */
  readonly places = input<{ readonly plates: readonly Box[]; readonly basket: Box } | null>(null);
  /** The 3D picture already shows it: only the names are laid over it. */
  readonly over = input(false);

  protected readonly plates = computed(() => this.guests().map(() => this.dealt()));
  protected readonly basketBerries = computed(() => {
    const left = this.total() - this.dealt() * this.guests().length;
    // A heap: rows that get shorter toward the top of the basket.
    return Array.from({ length: Math.max(0, left) }, (_, index) => {
      const perRow = 14;
      const row = Math.floor(index / perRow);
      const col = index % perRow;
      return { x: 17 + col * 6.6 + (row % 2) * 3.3, y: 46 - row * 5.4 };
    });
  });
  protected readonly plateBerries = computed(() => {
    const count = this.dealt();
    return Array.from({ length: count }, (_, index) => {
      const { x, y } = onPlate(index, count);
      return { x: 30 + x * 28, y: 30 + y * 28 };
    });
  });
}
