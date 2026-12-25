import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Emblem, Icon } from '@feenland/ui';
import { AdventureStore, localDay } from '../../core/adventure/adventure-store';
import { type GameForYou, gamesForYou } from '../../core/adventure/games-for-you';
import { ageYear } from '../../core/adventure/level-years';
import { findLevel, levelStars, WORLD_CATALOG } from '../../core/catalog';
import { LocaleService } from '../../core/locale';
import { PlayLog } from '../../core/play-log';
import { Players } from '../../core/players/players';
import { ProgressService } from '../../core/progress';
import { levels as wallLevels } from '../number-wall/number-wall';
import { NumberWallStore } from '../number-wall/number-wall-store';
import { playLabel } from './play-labels';

/**
 * Home's shelf: the games this child played last and new ones that fit, one tap from playing
 * (issue #830). All the other games are on the games map.
 */
@Component({
  selector: 'app-for-you',
  imports: [RouterLink, Emblem, Icon],
  template: `
    <h2 id="for-you-title">{{ i.t('homeForYou') }}</h2>
    <ul>
      @for (game of games(); track game.chapter.id) {
        <li [attr.data-game]="game.chapter.id">
          <a
            [routerLink]="['/adventure', game.level.id]"
            [style.--world-color]="game.world.color"
            [style.--world-ground]="game.world.ground"
          >
            <ui-emblem [id]="game.chapter.id" [fallback]="game.chapter.emblem" />
            @if (game.kind === 'new') {
              <span class="tag is-new">{{ i.t('homeNewGame') }}</span>
            } @else {
              <span class="tag"
                ><ui-icon kind="star" /><span aria-hidden="true"
                  >{{ i.format(game.stars) }}/{{ i.format(game.total) }}</span
                ><span class="sr-only">{{
                  i.t('chapterStars', { n: game.stars, total: game.total })
                }}</span></span
              >
            }
            <strong>{{ i.t(game.chapter.title) }}</strong>
            <span class="go"
              >{{ game.kind === 'new' ? i.t(game.verb) : i.t('homeKeepPlaying')
              }}<ui-icon kind="arrow"
            /></span>
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      margin-top: 24px;
    }
    h2 {
      margin: 0 0 12px;
      font-size: 23px;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 14px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
    a {
      display: grid;
      grid-template-columns: 1fr auto;
      grid-template-rows: auto 1fr auto;
      align-items: start;
      gap: 8px;
      padding: 14px 16px;
      border-radius: var(--radius-panel);
      background: var(--world-ground);
      box-shadow: var(--shadow-panel);
      color: var(--ink);
      text-decoration: none;
      transition: transform 0.15s;
    }
    @media (hover: hover) {
      a:hover {
        transform: translateY(-3px);
      }
    }
    a:active {
      transform: scale(0.97);
    }
    ui-emblem {
      display: grid;
      place-items: center;
      width: 60px;
      height: 60px;
      border-radius: var(--radius-pill);
      background: #ffffffb3;
      font-size: 38px;
      line-height: 1;
    }
    .tag {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 10px;
      border-radius: var(--radius-pill);
      background: #ffffffb3;
      font-size: 14px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .tag ui-icon {
      width: 16px;
      height: 16px;
      color: var(--amber-ink);
      fill: var(--star-fill);
    }
    .is-new {
      background: var(--star-fill);
    }
    strong {
      grid-column: 1 / -1;
      font-size: 20px;
      line-height: 1.2;
      hyphens: auto;
      -webkit-hyphenate-limit-after: 5;
      hyphenate-limit-chars: 10 4 5;
      overflow-wrap: anywhere;
    }
    .go {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      min-height: 24px;
      font-size: 15px;
      line-height: 1.2;
    }
    .go ui-icon {
      flex: none;
      width: 20px;
      height: 20px;
    }
    @media (max-width: 700px) {
      :host {
        margin-top: 12px;
      }
      ul {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      a {
        gap: 6px;
        padding: 12px;
      }
      ui-emblem {
        width: 50px;
        height: 50px;
        font-size: 32px;
      }
      strong {
        font-size: 18px;
      }
    }
    @media (max-width: 360px) {
      a {
        padding: 10px;
        column-gap: 4px;
      }
      ui-emblem {
        width: 44px;
        height: 44px;
        font-size: 28px;
      }
      .tag {
        padding-inline: 7px;
      }
      strong {
        font-size: 17px;
      }
    }
  `,
  host: { role: 'region', 'aria-labelledby': 'for-you-title' },
})
export class ForYou {
  protected readonly i = inject(LocaleService);
  private readonly progress = inject(ProgressService);
  private readonly players = inject(Players);
  private readonly log = inject(PlayLog);
  private readonly adventure = inject(AdventureStore);
  private readonly walls = inject(NumberWallStore);
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly day = localDay(new Date());

  protected readonly games = computed(() => {
    const player = this.players.current();
    return gamesForYou({
      catalog: this.catalog,
      progress: this.progress.progress(),
      played: this.log
        .rounds()
        .map((round) => round.level)
        .reverse(),
      start: ageYear(player?.age ?? null),
      today: this.adventure
        .stops()
        .flatMap((stop) => findLevel(this.catalog, stop.levelId)?.chapter.id ?? []),
      seed: this.day + (player?.id ?? ''),
    }).map((game) => ({ ...game, ...this.tally(game), verb: playLabel(game.chapter) }));
  });

  /** Magic walls is one catalog level with its own levels inside, rated by the wall game. */
  private tally({ chapter }: GameForYou) {
    if (chapter.levels[0]?.format === 'number-wall')
      return {
        total: wallLevels.length * 3,
        stars: wallLevels.reduce((sum, level) => sum + this.walls.rating(level), 0),
      };
    return {
      total: chapter.levels.length * 3,
      stars: chapter.levels.reduce(
        (sum, level) => sum + levelStars(level, this.progress.progress()),
        0,
      ),
    };
  }
}
