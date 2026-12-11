import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { privacyText } from './privacy-text';

/** The privacy notice for parents and teachers, linked from Home and Settings. */
@Component({
  selector: 'app-privacy',
  imports: [RouterLink, Icon],
  template: `<article class="privacy-page" aria-labelledby="privacy-title">
    <a class="back-link" routerLink="/"><ui-icon kind="back" />{{ text().back }}</a>
    <h1 id="privacy-title">{{ text().title }}</h1>
    <p class="intro">{{ text().intro }}</p>
    @for (section of text().sections; track section.heading) {
      <section>
        <h2>{{ section.heading }}</h2>
        @for (paragraph of section.paragraphs; track $index) {
          <p>{{ paragraph }}</p>
        }
        @if (section.list; as list) {
          <ul>
            @for (item of list; track $index) {
              <li>{{ item }}</li>
            }
          </ul>
        }
        @for (paragraph of section.after ?? []; track $index) {
          <p>{{ paragraph }}</p>
        }
      </section>
    }
    <p class="updated">{{ text().updated }}</p>
  </article>`,
  styles: `
    :host {
      display: block;
    }
    .privacy-page {
      max-width: 760px;
      margin: auto;
      padding: 24px 32px 56px;
      line-height: 1.55;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
    }
    h1 {
      margin: 24px 0 12px;
    }
    h2 {
      font-size: 22px;
      margin: 32px 0 8px;
    }
    p,
    li {
      max-width: 68ch;
    }
    ul {
      padding-left: 1.3em;
    }
    li + li {
      margin-top: 6px;
    }
    .intro {
      font-size: 19px;
    }
    .updated {
      margin-top: 40px;
      font-size: 15px;
      color: var(--muted);
    }
    @media (max-width: 600px) {
      .privacy-page {
        padding: 16px 20px 40px;
      }
    }
  `,
})
export class Privacy {
  private readonly i = inject(LocaleService);
  protected readonly text = computed(() => privacyText[this.i.locale()]);
}
