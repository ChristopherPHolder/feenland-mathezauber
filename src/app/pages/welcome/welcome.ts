import { afterNextRender, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type AdventureKey, adventureText } from '../../core/adventure/adventure-messages';
import { AdventureStore } from '../../core/adventure/adventure-store';
import { TreasureOpening } from '../../shared/treasure-opening';
import { Chapter, entryLevel, levelStars, WORLD_CATALOG } from '../../core/catalog';
import { FactMemory } from '../../core/facts/fact-memory';
import { type FactMessageKey, factText } from '../../core/facts/fact-messages';
import { LocaleService } from '../../core/locale';
import { PagePreload } from '../../core/page-preload';
import { MessageKey } from '../../core/messages';
import { ProgressService } from '../../core/progress';
import { Avatar, DragonFace, Emblem, Icon } from '@feenland/ui';
import { Players } from '../../core/players/players';
import { playerText } from '../../core/players/player-messages';
import { defaultAvatar } from '../../core/players/player-colours';
import { levels as wallLevels } from '../number-wall/number-wall';
import { NumberWallStore } from '../number-wall/number-wall-store';
import { DragonPortraits } from '../../shared/dragon-portraits';
import { dragonById, STAGES } from '../../core/dragons/dragons';
import { togetherText } from '../../core/together';
import { treasureCardText } from '../../core/treasure-card';
import { TogetherPicture } from '../../shared/together-picture';
import { EggIcon } from '../../shared/egg-icon';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { TripStore } from '../../core/valley/trip-store';
import { ValleyStore } from '../../core/valley/valley-store';
import { VoyageStore } from '../../core/valley/voyage-store';
import { valleyCardText } from '../../core/valley/valley-card';
import { ValleyEmblem } from '../../shared/valley-emblem';
import { hatcheryText } from '../../core/dragons/hatchery-messages';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';
const playLabels: Readonly<Record<string, MessageKey>> = {
  'fairy-defense': 'fairyPlay',
  crocodile: 'crocodilePlay',
  'number-wall': 'numberWallPlay',
  'unicorn-race': 'racePlay',
  'treasure-lock': 'lockPlay',
  potions: 'potionPlay',
  bakery: 'bakeryPlay',
  drums: 'drumsPlay',
  'star-catcher': 'starCatcherPlay',
  fireworks: 'fireworksPlay',
  gondola: 'gondolaPlay',
  meadow: 'meadowPlay',
  picnic: 'picnicPlay',
  'glass-workshop': 'glassPlay',
  scales: 'scalesPlay',
  market: 'marketPlay',
  clock: 'clockPlay',
  'dragon-duel': 'duelPlay',
  'gem-mine': 'minePlay',
  garden: 'gardenPlay',
  bridge: 'bridgePlay',
  'pattern-weaver': 'weaverPlay',
  'wishing-fair': 'fairPlay',
  'dragon-meadows': 'pasturePlay',
  suitcase: 'suitcasePlay',
  theatre: 'theatrePlay',
  post: 'postPlay',
  express: 'expressPlay',
  'penguin-ferry': 'ferryPlay',
  'flying-carpets': 'carpetPlay',
  'deep-dive': 'divePlay',
  'turtle-land': 'turtlePlay',
  'caterpillar-jam': 'jamPlay',
  'washing-day': 'washPlay',
  'who-is-awake': 'awakePlay',
  'runaway-planets': 'planetsPlay',
  'sleepy-robots': 'robotsPlay',
  'meerkat-dig': 'digPlay',
  lake: 'lakePlay',
  calendar: 'calPlay',
};
/** Games that share a level format with another game get their verb by chapter. */
const chapterPlayLabels: Readonly<Record<string, MessageKey>> = {
  'zahlenreise-2': 'zahlenreisePlay',
};
@Component({
  selector: 'app-welcome',
  imports: [
    AvatarPicturePipe,
    Avatar,
    RouterLink,
    TreasureOpening,
    Icon,
    Emblem,
    EggIcon,
    DragonFace,
    TogetherPicture,
    ValleyEmblem,
  ],
  template: ` <section class="home" aria-labelledby="welcome-title">
    <app-treasure-opening>
      <header>
        @if (hello(); as hello) {
          <p class="hello">
            <ui-avatar [spec]="hello.avatar" [picture]="(hello.avatar | avatarPicture)()" />{{
              hello.text
            }}
          </p>
        }
        <p class="greeting">{{ i.t('welcome') }}</p>
        <h1 id="welcome-title">Sco<span>luna</span></h1>
      </header>
      <div class="adventure-actions">
        <p class="intro">{{ i.t('intro') }}</p>
        <a class="button primary" routerLink="/today"
          ><span class="play" aria-hidden="true"
            ><ui-icon [kind]="adventure.finished() ? 'book' : 'play'" /></span
          ><span
            >{{ today('title') }}<small>{{ todayHelp() }}</small></span
          ><ui-icon kind="arrow"
        /></a>
        <a class="button secondary" routerLink="/games"
          ><ui-icon kind="grid" />{{ i.t('allGames') }}</a
        >
      </div>
    </app-treasure-opening>
    <div class="contents">
      <a
        class="hatchery-card valley-card"
        routerLink="/valley"
        [class.is-ready]="valley.waiting().length > 0 || trips.back() || voyage.ready()"
      >
        <app-valley-emblem class="valley-art" />
        <span class="hatchery-copy">
          <strong>{{ valleyText(i.locale(), 'title') }}</strong>
          @for (line of valleyLines(); track $index) {
            <span>{{ line }}</span>
          }
        </span>
        <span class="hatchery-go"
          >{{ valleyText(i.locale(), 'open') }}<ui-icon kind="arrow"
        /></span>
      </a>
      <a
        class="hatchery-card"
        routerLink="/hatchery"
        [class.is-ready]="hatchery.ready() || hatchery.chests() > 0"
      >
        <span class="hatchery-art" aria-hidden="true">
          @if (homeDragon(); as dragon) {
            @if (portraits.pictures()[dragon.id]; as picture) {
              <img [src]="picture" width="256" height="256" alt="" />
            } @else if (!hatchery.hatching()) {
              <ui-dragon-face
                class="hatchery-egg"
                [colors]="dragon"
                [form]="hatchery.stage(dragon)"
              />
            }
          }
          @if (hatchery.hatching()) {
            <app-egg-icon class="hatchery-egg" [dragon]="hatchery.egg()" [warmth]="eggWarmth()" />
          }
        </span>
        <span class="hatchery-copy">
          @if (hatchery.hatching()) {
            <strong>{{ h('homeTitle') }}</strong>
            <span>{{
              hatchery.ready()
                ? h('homeReady')
                : h('warmth', {
                    n: i.format(hatchery.progress()),
                    total: i.format(hatchery.needed()),
                  })
            }}</span>
            <small>{{
              hatchery.favorite()
                ? h('homeFavorite', { name: hatchery.name(hatchery.favorite()!) })
                : h('homeNoDragon')
            }}</small>
          } @else if (hatchery.raising(); as dragon) {
            <strong>{{ h('growTitle', { name: hatchery.name(dragon) }) }}</strong>
            <span>{{
              hatchery.ready()
                ? h('growReadyTitle', { name: hatchery.name(dragon) })
                : h('growth', {
                    n: i.format(hatchery.progress()),
                    total: i.format(hatchery.needed()),
                  })
            }}</span>
            <small>{{ h(stages[hatchery.stage(dragon)]) }}</small>
          } @else {
            <strong>{{ h('allGrand') }}</strong>
            @if (hatchery.needed(); as needed) {
              <span>{{
                h('chestPoints', {
                  n: i.format(hatchery.progress()),
                  total: i.format(needed),
                })
              }}</span>
            } @else {
              <small>{{ h('allGrandHelp') }}</small>
            }
          }
          @if (hatchery.growing() && !hatchery.hatchery().nest) {
            <span><span aria-hidden="true">🥚</span> {{ h('homeMix') }}</span>
          }
          @if (hatchery.chests()) {
            <span><span aria-hidden="true">🗝️</span> {{ h('chestWaiting') }}</span>
          }
        </span>
        <span class="hatchery-go">{{ h('homeAction') }}<ui-icon kind="arrow" /></span>
      </a>
      <a class="hatchery-card sky-card" routerLink="/sky">
        <span class="sky-art" aria-hidden="true"><ui-icon kind="star" /></span>
        <span class="hatchery-copy">
          <strong>{{ f('title') }}</strong>
          <span>{{ goldStars() }}</span>
        </span>
        <span class="hatchery-go">{{ f('open') }}<ui-icon kind="arrow" /></span>
      </a>
      <a class="hatchery-card treasure-card" routerLink="/treasures">
        <span class="treasure-art" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="hatchery-copy">
          <strong>{{ treasureText(i.locale(), 'title') }}</strong>
          <span>{{ treasureText(i.locale(), 'help') }}</span>
        </span>
        <span class="hatchery-go"
          >{{ treasureText(i.locale(), 'open') }}<ui-icon kind="arrow"
        /></span>
      </a>
      <a class="hatchery-card together-card" routerLink="/together">
        <app-together-picture class="together-art" />
        <span class="hatchery-copy">
          <strong>{{ togetherText(i.locale(), 'title') }}</strong>
          <span>{{ togetherText(i.locale(), 'invite') }}</span>
        </span>
        <span class="hatchery-go">{{ i.t('play') }}<ui-icon kind="arrow" /></span>
      </a>
      <section class="games" aria-labelledby="games-title">
        <h2 id="games-title">{{ i.t('homeGames') }}</h2>
        <ul class="game-list">
          @for (game of games(); track game.chapter.id) {
            <li
              class="game-card"
              [attr.data-game]="game.chapter.id"
              [style.--world-color]="game.color"
              [style.--world-ground]="game.ground"
            >
              <span class="game-emblem"
                ><ui-emblem [id]="game.chapter.id" [fallback]="game.chapter.emblem"
              /></span>
              <div class="game-copy">
                <h3 [id]="'game-' + game.chapter.id">{{ i.t(game.chapter.title) }}</h3>
                <p>{{ i.t(game.chapter.description) }}</p>
                <p class="game-meta">
                  <ui-icon kind="star" />{{
                    i.t('chapterStars', { n: game.stars, total: game.total })
                  }}
                </p>
              </div>
              <div class="game-actions">
                <a
                  class="button primary game-link"
                  [routerLink]="['/adventure', game.entry]"
                  [attr.aria-describedby]="'game-' + game.chapter.id"
                  >{{ i.t(game.play) }}<ui-icon kind="arrow"
                /></a>
                <a
                  class="levels-link"
                  [routerLink]="game.shelf"
                  [queryParams]="game.query"
                  [fragment]="game.chapter.id"
                  >{{ i.t('allLevelsCount', { n: game.levels }) }}<ui-icon kind="arrow"
                /></a>
              </div>
            </li>
          }
        </ul>
      </section>
      <section class="journey" aria-labelledby="journey-title">
        <h2 id="journey-title">{{ i.t('journey') }}</h2>
        <dl>
          <div>
            <dt><ui-icon kind="star" />{{ i.t('mastered') }}</dt>
            <dd>{{ i.format(p.progress().mastered.length) }}</dd>
          </div>
          <div>
            <dt><ui-icon kind="cup" />{{ i.t('chapters') }}</dt>
            <dd>{{ i.format(p.progress().chapters.length) }}</dd>
          </div>
          <div>
            <dt><ui-icon kind="egg" />{{ i.t('dragonsHatched') }}</dt>
            <dd>{{ i.format(hatchery.found()) }}</dd>
          </div>
        </dl>
      </section>
      <p class="invitation">{{ i.t('invitation') }}</p>
    </div>
  </section>`,
  styleUrl: './welcome.css',
})
export class Welcome {
  protected readonly i = inject(LocaleService);
  protected readonly p = inject(ProgressService);
  protected readonly togetherText = togetherText;
  protected readonly treasureText = treasureCardText;
  protected readonly hatchery = inject(HatcheryStore);
  protected readonly valley = inject(ValleyStore);
  protected readonly trips = inject(TripStore);
  protected readonly voyage = inject(VoyageStore);
  protected readonly valleyText = valleyCardText;
  /** What there is to do in the Dragon Valley, and who lives there. */
  protected readonly valleyLines = computed(() => {
    const locale = this.i.locale();
    const text = (key: Parameters<typeof valleyCardText>[1], n = 0) =>
      valleyCardText(locale, key, this.i.format(n));
    const traveller = this.trips.back() && dragonById(this.trips.out()?.dragon ?? null);
    if (!this.valley.valley().started) return [text('start')];
    const seeds = this.valley.seeds();
    const friends = this.valley.friends().length;
    const todo = traveller
      ? valleyCardText(locale, 'back', this.hatchery.name(traveller))
      : this.valley.waiting().length
        ? text('waiting')
        : this.voyage.ready()
          ? text('ship')
          : seeds
            ? text(seeds === 1 ? 'seed' : 'seeds', seeds)
            : '';
    const home = friends ? text(friends === 1 ? 'friend' : 'friends', friends) : '';
    return [todo, home].filter(Boolean);
  });
  protected readonly adventure = inject(AdventureStore);
  protected readonly todayHelp = computed(() => {
    const n = this.adventure.done();
    if (this.adventure.finished()) return this.today('allDone');
    return n
      ? this.today('stopsDone', { n, total: this.adventure.stops().length })
      : this.today('start');
  });
  private readonly players = inject(Players);
  /** "Hi Mia!" with Mia's avatar, for the player who is playing (issue #514). */
  protected readonly hello = computed(() => {
    const player = this.players.current();
    if (!player?.name) return null;
    return {
      avatar: player.avatar ?? defaultAvatar(player.colour),
      text: playerText(this.i.locale(), 'greeting', { name: player.name }),
    };
  });
  protected readonly portraits = inject(DragonPortraits);
  protected readonly eggWarmth = computed(() => this.hatchery.progress() / this.hatchery.needed());
  protected readonly stages = STAGES;
  /** The favourite waits on Home; once the book is complete, the dragon growing up does. */
  protected readonly homeDragon = computed(() =>
    this.hatchery.hatching()
      ? this.hatchery.favorite()
      : (this.hatchery.raising() ?? this.hatchery.favorite()),
  );
  private readonly pages = inject(PagePreload);
  constructor() {
    this.adventure.open();
    // The two ways on from here are fetched once this page stands.
    afterNextRender(() => {
      this.pages.soon('/today');
      this.pages.soon('/games');
    });
    if (this.hatchery.favorite()) this.portraits.load();
  }
  protected today(key: AdventureKey, values?: Record<string, string | number>) {
    return adventureText(this.i.locale(), key, values);
  }
  private readonly facts = inject(FactMemory);
  protected readonly goldStars = computed(() => {
    const n = this.facts.gold();
    if (!n) return this.f('homeNone');
    return n === 1 ? this.f('homeGoldOne') : this.f('homeGold', { n: this.i.format(n) });
  });
  protected f(key: FactMessageKey, values?: Record<string, string | number>) {
    return factText(this.i.locale(), key, values);
  }
  protected h(
    key: Parameters<typeof hatcheryText>[1],
    values: Record<string, string | number> = {},
  ) {
    return hatcheryText(this.i.locale(), key, values);
  }
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly walls = inject(NumberWallStore);
  /** One card per game, straight from the catalog: adding a chapter adds a card. */
  protected readonly games = computed(() =>
    this.catalog.flatMap((world) =>
      world.chapters.map((chapter: Chapter) => {
        const { levels, stars } = this.tally(chapter);
        return {
          chapter,
          color: world.color,
          ground: world.ground,
          entry: entryLevel(chapter, this.p.progress())?.id ?? chapter.levels[0]?.id,
          play:
            chapterPlayLabels[chapter.id] ?? playLabels[chapter.levels[0]?.format ?? ''] ?? 'play',
          // A game's levels are a map of their own on the hub; the school book is its own page.
          shelf: world.id === 'school' ? '/book' : '/games',
          query: world.id === 'school' ? null : { game: chapter.id },
          levels,
          total: levels * 3,
          stars,
        };
      }),
    ),
  );
  /**
   * Levels and earned stars of a game, as the games hub shows them. Magic walls is one
   * catalog level with its own levels inside, each rated by the wall game's store.
   */
  private tally(chapter: Chapter) {
    if (chapter.levels[0]?.format === 'number-wall')
      return {
        levels: wallLevels.length,
        stars: wallLevels.reduce((sum, level) => sum + this.walls.rating(level), 0),
      };
    return {
      levels: chapter.levels.length,
      stars: chapter.levels.reduce((sum, level) => sum + levelStars(level, this.p.progress()), 0),
    };
  }
}
