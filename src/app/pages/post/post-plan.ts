import { Component, computed, input, output } from '@angular/core';
import type { PostFrame } from './post-frame';
import { PostMap } from './post-map';
import { fieldName, onPlan, SIZE, type Field, type Villager } from './post-village';

/**
 * The plan of the village on its sheet of paper. Every house on it is the same roof; where the
 * child looks for a house, each roof is a button. A turned plan lies turned on the desk.
 */
@Component({
  selector: 'app-post-plan',
  imports: [PostMap],
  template: `<div
    class="sheet"
    [style.--turn]="turn() * 90 + 'deg'"
    [class.turned]="turn() !== 0"
    role="group"
    [attr.aria-label]="label()"
  >
    <p class="sr-only">{{ words() }}</p>
    <app-post-map [frame]="frame()" [plan]="true" [turn]="turn()" [mark]="mark()" />
    @if (asks()) {
      @for (house of houses(); track house.who) {
        <button
          type="button"
          class="spot"
          [class.tried]="tried().includes(house.who)"
          [class.found]="found() === house.who"
          [style.grid-column]="house.x + 1"
          [style.grid-row]="house.y + 1"
          [attr.aria-label]="houseLabel().replace('{n}', house.name)"
          [attr.aria-disabled]="tried().includes(house.who)"
          (click)="pick.emit(house.who)"
        ></button>
      }
    }
  </div>`,
  styles: `
    :host {
      display: block;
    }
    .sheet {
      position: relative;
      display: grid;
      grid-template: repeat(5, minmax(0, 1fr)) / repeat(5, minmax(0, 1fr));
      width: 100%;
      aspect-ratio: 1;
      /* The buttons lie on the same fields the drawing has inside its margin. */
      padding: 1.92%;
      box-sizing: border-box;
      border-radius: 14px;
      background: #f4e4bd;
      box-shadow: var(--shadow-rest);
    }
    app-post-map {
      position: absolute;
      inset: 0;
    }
    .spot {
      position: relative;
      min-width: 0;
      margin: 4%;
      padding: 0;
      border: 0;
      border-radius: 12px;
      background: none;
      box-shadow: 0 0 0 3px #7a5a2e99;
      cursor: pointer;
      touch-action: manipulation;
    }
    .spot:hover {
      background: #ffffff55;
    }
    .spot.tried {
      background: #efe9e2cc;
      box-shadow: 0 0 0 2px #bfb2a4;
      cursor: default;
    }
    .spot.found {
      background: #35a34a55;
      box-shadow: 0 0 0 4px var(--success-strong);
    }
    .spot:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: no-preference) {
      .sheet.turned {
        animation: turn-in 0.7s cubic-bezier(0.4, 0, 0.3, 1) both;
      }
    }
    @keyframes turn-in {
      from {
        rotate: calc(var(--turn) * -1);
      }
    }
    :host-context(.calm-motion) .sheet.turned {
      animation: none;
    }
  `,
})
export class PostPlan {
  readonly frame = input.required<PostFrame>();
  readonly turn = input(0);
  readonly mark = input<Field | null>(null);
  readonly label = input.required<string>();
  /** What the drawing shows, square by square, for whoever does not see it. */
  readonly words = input('');
  /** "House {n} on the plan", with the field's name for {n}. */
  readonly houseLabel = input('{n}');
  /** The roofs can be tapped. */
  readonly asks = input(false);
  readonly tried = input<readonly Villager[]>([]);
  readonly found = input<Villager | null>(null);
  readonly pick = output<Villager>();

  protected readonly houses = computed(() =>
    this.frame()
      .village.houses.map(({ who, at }) => {
        const place = onPlan(at, this.turn());
        return { who, ...place, name: fieldName(place) };
      })
      // Read from the back to the front, so the keyboard goes over the plan in order.
      .sort((a, b) => a.y * SIZE + a.x - (b.y * SIZE + b.x)),
  );
}
