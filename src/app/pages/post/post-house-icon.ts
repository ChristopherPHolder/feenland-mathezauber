import { Component, computed, input } from '@angular/core';
import { houseArt, OFFICE_ART } from './post-art';
import type { Villager } from './post-village';

/** One of the village's houses from the front, as it stands on a letter or a choice. */
@Component({
  selector: 'app-post-house',
  template: `<svg viewBox="0 0 100 96" aria-hidden="true">
    @for (part of art(); track $index) {
      <path
        [attr.d]="part.d"
        [attr.fill]="part.fill ?? 'none'"
        [attr.stroke]="part.line"
        [attr.stroke-width]="part.width"
      />
    }
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
  `,
})
export class PostHouse {
  readonly who = input.required<Villager | 'office'>();
  protected readonly art = computed(() => {
    const who = this.who();
    return who === 'office' ? OFFICE_ART : houseArt(who);
  });
}
