import { Component, computed, inject, input } from '@angular/core';
import type { LandId, ThingId } from '../../core/valley/lands';
import type { FriendId } from '../../core/valley/valley';
import { emojiOf, NamedId } from './valley-names';
import { ValleyPictures } from './valley-pictures';

/** A small picture of a thing, a friend or a whole land; `dark` keeps who it is a secret. Decorative. */
@Component({
  selector: 'app-valley-picture',
  template: `@if (picture(); as src) {
      <img [src]="src" width="192" height="192" alt="" />
    } @else {
      <span>{{ emoji() }}</span>
    }`,
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
      inline-size: 1em;
      block-size: 1em;
      line-height: 1;
    }
    img {
      inline-size: 100%;
      block-size: 100%;
    }
    span {
      font-size: 0.72em;
    }
    :host(.is-dark) {
      filter: brightness(0) opacity(0.62);
    }
  `,
  host: { 'aria-hidden': 'true', '[class.is-dark]': 'dark()' },
})
export class ValleyPicture {
  readonly of = input.required<ThingId | FriendId | LandId>();
  readonly dark = input(false);
  private readonly pictures = inject(ValleyPictures);
  protected readonly picture = computed(() => this.pictures.all()[this.of()]);
  protected readonly emoji = computed(() => {
    return emojiOf(this.of().replace(/-gold$/, '') as NamedId);
  });
}
