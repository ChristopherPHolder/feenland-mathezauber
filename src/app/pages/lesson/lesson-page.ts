import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Emblem, Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { localQuestion, questionWords } from '../../core/practice';
import { lessonGameLink, lessonGames, suggestedGame } from '../../core/schoolbook/lesson-games';
import { lessonById } from '../../core/schoolbook/syllabus';
import { GameHeader } from '../../shared/game-header';

/**
 * A school-book lesson: its book pages and the games it can be played in. Every game asks the
 * lesson's own questions; the suggested one changes from lesson to lesson.
 */
@Component({
  selector: 'app-lesson-page',
  imports: [RouterLink, Emblem, Icon, GameHeader],
  template: `
    @if (lesson(); as lesson) {
      <app-game-header
        [title]="i.t(lesson.title)"
        [detail]="i.t('zahlenreiseChapter') + ' · ' + i.t('bookPages', { pages: lesson.pages })"
        [anchor]="lesson.id"
      />
      <section class="lesson" aria-labelledby="game-title">
        <p class="example" aria-hidden="true">{{ example() }}</p>
        <h2 class="pick">{{ i.t('lessonPickGame') }}</h2>
        <ul class="games">
          @for (entry of games(); track entry.game) {
            <li>
              <a
                class="game"
                [class.suggested]="entry.game === suggested()"
                [routerLink]="link(entry.game)"
              >
                <span class="emblem"><ui-emblem [id]="entry.chapter" /></span>
                <span class="name">{{ i.t(entry.title) }}</span>
                @if (entry.game === suggested()) {
                  <span class="badge">{{ i.t('lessonSuggested') }}</span>
                }
                <span class="go" aria-hidden="true"><ui-icon kind="play" /></span>
              </a>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
      min-height: 100dvh;
      background: var(--world-ground, #e2e8f5);
    }
    .lesson {
      display: grid;
      gap: 16px;
      max-width: 880px;
      margin: 0 auto;
      padding: 16px 16px 40px;
    }
    .example {
      margin: 8px 0 0;
      font-size: 40px;
      font-weight: 600;
      text-align: center;
      font-variant-numeric: tabular-nums;
      color: var(--ink);
    }
    .pick {
      margin: 0;
      font-size: 22px;
      color: var(--ink);
    }
    .games {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
      gap: 14px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .game {
      position: relative;
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 14px;
      min-height: 96px;
      padding: 14px 18px;
      border: 3px solid transparent;
      border-radius: var(--radius-pill);
      background: var(--cream);
      color: var(--ink);
      text-decoration: none;
      box-shadow: var(--shadow-rest);
      transition: transform 0.15s;
    }
    .game:hover {
      transform: translateY(-2px);
    }
    .game:focus-visible {
      outline: 3px solid var(--ink);
      outline-offset: 3px;
    }
    .suggested {
      border-color: var(--pink-deep);
    }
    .emblem {
      font-size: 44px;
      line-height: 1;
    }
    .name {
      font-size: 20px;
      font-weight: 600;
      line-height: 1.2;
    }
    .badge {
      position: absolute;
      top: -12px;
      left: 18px;
      padding: 2px 10px;
      border-radius: 999px;
      background: var(--pink-deep);
      color: #fff;
      font-size: 14px;
      font-weight: 600;
    }
    .go {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--pink-deep);
      color: #fff;
    }
  `,
})
export class LessonPage {
  protected readonly i = inject(LocaleService);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly lesson = computed(() => lessonById(this.params()?.get('id')));
  protected readonly games = computed(() => {
    const lesson = this.lesson();
    return lesson ? lessonGames(lesson.id) : [];
  });
  protected readonly suggested = computed(() => {
    const lesson = this.lesson();
    return lesson ? suggestedGame(lesson.id) : 'castle';
  });
  protected readonly example = computed(() => {
    const lesson = this.lesson();
    return lesson
      ? localQuestion(
          lesson.example,
          questionWords((key) => this.i.t(key)),
        )
      : '';
  });
  protected link(game: Parameters<typeof lessonGameLink>[1]) {
    return lessonGameLink(this.lesson()!.id, game);
  }
}
