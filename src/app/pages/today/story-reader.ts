import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Emblem, Icon } from '@feenland/ui';
import { type AdventureKey, adventureText } from '../../core/adventure/adventure-messages';
import { AdventureStore } from '../../core/adventure/adventure-store';
import { STORY_PAGES, storyPlace } from '../../core/adventure/story-length';
import { LocaleService } from '../../core/locale';
import { Hero } from '../../core/players/hero';
import { ThreeStage, type WorldLoader } from '../../shared/three/three-stage';
import { storyPage } from './story';
import type { StoryState } from './story-world';

const loadWorld: WorldLoader<StoryState> = () => import('./story-world').then((m) => m.StoryWorld);

/** The story, one page at a time: a picture with the child's hero in it, and its words. */
@Component({
  selector: 'app-story-reader',
  imports: [Emblem, Icon, RouterLink, ThreeStage],
  template: `
    <app-three-stage class="picture" [world]="loadWorld" [state]="state()" [hold]="8000">
      <ui-emblem class="flat" [id]="emblem()" />
    </app-three-stage>
    <div class="top">
      <a class="ui-pill" routerLink="/today" [attr.aria-label]="t('toTrail')">
        <ui-icon kind="back" /><span class="ui-pill-label">{{ t('toTrail') }}</span>
      </a>
      <h1 #title tabindex="-1">{{ t(place().id) }}</h1>
    </div>
    <article>
      <div aria-live="polite">
        <p class="number">{{ t('pageOf', { n: place().page, total: place().pages }) }}</p>
        <p class="words">{{ words() }}</p>
        @if (page() === place().last) {
          <p class="end">{{ t('theEnd') }}</p>
        }
      </div>
      <div class="turn">
        @if (place().page > 1) {
          <a
            class="step"
            routerLink="/today"
            [queryParams]="{ page: page() - 1 }"
            [attr.aria-label]="t('previousPage')"
            replaceUrl
            ><ui-icon kind="arrow" class="is-back"
          /></a>
        }
        @if (page() < adventure.pages()) {
          <a
            class="step is-next"
            routerLink="/today"
            [queryParams]="{ page: page() + 1 }"
            [attr.aria-label]="t('nextPage')"
            replaceUrl
            ><ui-icon kind="arrow"
          /></a>
        } @else if (page() < total) {
          <p class="waits">{{ t(page() === place().last ? 'newStory' : 'nextWaits') }}</p>
        }
      </div>
    </article>
  `,
  styleUrl: './story-reader.css',
  host: { '[attr.data-sky]': 'scene().sky' },
})
export class StoryReader {
  /** The page to show, counted from 1 through all the stories. */
  readonly page = input.required<number>();
  protected readonly adventure = inject(AdventureStore);
  private readonly i = inject(LocaleService);
  private readonly hero = inject(Hero);
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
  protected readonly loadWorld = loadWorld;
  protected readonly total = STORY_PAGES;
  private readonly content = computed(() => storyPage(this.page()));
  protected readonly place = computed(() => storyPlace(this.page()));
  protected readonly scene = computed(() => this.content().scene);
  /** Without 3D the picture is the emblem of the place, or the story's own. */
  protected readonly emblem = computed(() => {
    const { place } = this.scene();
    return place === 'sea' || place === 'book' ? this.place().id : place;
  });
  protected readonly words = computed(() => this.content().text[this.i.locale()]);
  protected readonly state = computed<StoryState>(() => ({
    page: this.page(),
    scene: this.scene(),
    avatar: this.hero.avatar(),
  }));

  constructor() {
    const document = inject(DOCUMENT);
    const injector = inject(Injector);
    // The button that opened the story, or turned to its first or last page, left with that page.
    effect(() => {
      this.page();
      afterNextRender(
        () => {
          if (!document.activeElement || document.activeElement === document.body)
            this.title().nativeElement.focus({ preventScroll: true });
        },
        { injector },
      );
    });
  }

  protected t(key: AdventureKey, values?: Record<string, string | number>) {
    return adventureText(this.i.locale(), key, values);
  }
}
