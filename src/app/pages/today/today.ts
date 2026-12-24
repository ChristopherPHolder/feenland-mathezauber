import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { AdventureStore } from '../../core/adventure/adventure-store';
import { StoryReader } from './story-reader';
import { TodayTrail } from './today-trail';

/**
 * Today's adventure: the trail of three stops, or, with `?page=<number>`, the story they lead
 * to. A page that was not found yet cannot be asked for: the address falls back to the last one.
 */
@Component({
  selector: 'app-today',
  imports: [StoryReader, TodayTrail],
  template: `@if (page(); as page) {
      <app-story-reader [page]="page" />
    } @else {
      <app-today-trail />
    }`,
  styles: ':host { display: block; }',
})
export class Today {
  private readonly adventure = inject(AdventureStore);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly page = computed(() => {
    const asked = Number(this.query()?.get('page') ?? 0);
    return Number.isInteger(asked) && asked > 0 ? Math.min(asked, this.adventure.pages()) : 0;
  });

  constructor() {
    this.adventure.open();
  }
}
