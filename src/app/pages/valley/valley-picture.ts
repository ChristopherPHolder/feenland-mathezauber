import { Component, computed, inject, input } from '@angular/core';
import { Loader } from '@feenland/ui';
import type { LandId, ThingId } from '../../core/valley/lands';
import type { FriendId } from '../../core/valley/valley';
import { emojiOf, NamedId } from './valley-names';
import { ValleyPictures } from './valley-pictures';

/** A small picture of a thing, a friend or a whole land; `dark` keeps who it is a secret. Decorative. */
@Component({
  selector: 'app-valley-picture',
  imports: [Loader],
  template: `@if (picture(); as src) {
      <img [src]="src" width="192" height="192" alt="" />
    } @else if (pictures.drawing()) {
      <ui-loader />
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
    /* So small, the loader is only its star. */
    ui-loader {
      --loader-size: 0.62em;
      inline-size: 100%;
      block-size: 100%;
      container-type: size;
    }
    :host(.is-dark) img,
    :host(.is-dark) span {
      filter: brightness(0) opacity(0.62);
    }
  `,
  host: { 'aria-hidden': 'true', '[class.is-dark]': 'dark()' },
})
export class ValleyPicture {
  readonly of = input.required<ThingId | FriendId | LandId>();
  readonly dark = input(false);
  protected readonly pictures = inject(ValleyPictures);
  protected readonly picture = computed(() => this.pictures.all()[this.of()]);
  protected readonly emoji = computed(() => {
    return emojiOf(this.of().replace(/-gold$/, '') as NamedId);
  });
}
