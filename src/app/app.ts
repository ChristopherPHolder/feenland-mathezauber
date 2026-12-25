import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';
import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import {
  Event,
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { BootSplash } from './core/boot-splash';
import { LocaleService } from './core/locale';
import { ProgressService } from './core/progress';
import { MotionPreference } from './core/motion';
import { BookTrail } from './core/schoolbook/book-trail';
import { Avatar, Icon } from '@feenland/ui';
import { Hero } from './core/players/hero';
import { Players } from './core/players/players';
import { playerChipText } from './core/players/player-chip-messages';
import { grownUpEntryText } from './core/accounts/grown-up-entry-messages';
import { warmThree } from './shared/three/warm-three';
import { LanguagePicker } from './shared/language-picker';
import { AvatarPicturePipe } from './shared/three/hero/avatar-picture.pipe';
import { MoveNoticeCard } from './shared/move-notice';
import { MoveNotice } from './core/site/move-notice';
import { OfflineNotice } from './shared/offline-notice';
import { moveText } from './core/site/move-messages';
@Component({
  selector: 'app-root',
  imports: [
    AvatarPicturePipe,
    Avatar,
    LanguagePicker,
    NgOptimizedImage,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    Icon,
    MoveNoticeCard,
    OfflineNotice,
  ],
  template: `@if (started()) {
    @if (!focusedGame()) {
      <header class="site-header">
        <a class="wordmark" routerLink="/">
          <img ngSrc="/logo.svg" width="48" height="48" alt="" priority />
          <span class="brand-name">Scoluna</span>
        </a>
        @if (!startScreen()) {
          <nav [attr.aria-label]="i.t('home')">
            <a
              routerLink="/"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              [routerLinkActiveOptions]="{ exact: true }"
              ><ui-icon kind="home" /><span>{{ i.t('home') }}</span></a
            ><a routerLink="/games" routerLinkActive="active" ariaCurrentWhenActive="page"
              ><ui-icon kind="grid" /><span>{{ i.t('games') }}</span></a
            ><a routerLink="/book" routerLinkActive="active" ariaCurrentWhenActive="page"
              ><ui-icon kind="book" /><span>{{ i.t('bookNav') }}</span></a
            ><a routerLink="/hatchery" routerLinkActive="active" ariaCurrentWhenActive="page"
              ><ui-icon kind="egg" /><span>{{ i.t('dragons') }}</span></a
            ><a
              class="settings-link"
              routerLink="/settings"
              [queryParams]="{ returnTo: settingsReturnTarget() }"
              routerLinkActive="active"
              ariaCurrentWhenActive="page"
              ><ui-icon kind="gear" /><span>{{ i.t('settings') }}</span></a
            >
          </nav>
          <a
            class="player-chip"
            [class.is-trying]="players.trying()"
            routerLink="/start"
            [attr.aria-label]="chipLabel()"
          >
            <ui-avatar [spec]="hero.avatar()" [picture]="(hero.avatar() | avatarPicture)()" />
            <span class="player-name" aria-hidden="true">{{ chipName() }}</span>
          </a>
          <a class="grown-ups-chip" routerLink="/account" [attr.aria-label]="grownUpsLabel()"
            ><ui-icon kind="lock"
          /></a>
        } @else {
          <app-language-picker />
        }
      </header>
    }
    <main [class.focused-game]="focusedGame()" #main tabindex="-1">
      @if (move.visible() && !focusedGame()) {
        <app-move-notice (closed)="focusMain()" />
      }
      <router-outlet (activate)="focusMain()" />
      @if (p.saveFailed()) {
        <p class="save-warning" role="status">{{ i.t('saved') }}</p>
      }
    </main>
    @if (!focusedGame()) {
      <footer>
        Scoluna<span>{{ i.t('subtitle') }}</span
        ><!-- A page of its own beside the app (docs/guides.md), so not a router link. -->
        <a [href]="'/' + i.locale() + '/'">{{ i.t('guides') }}</a>
        <a routerLink="/privacy">{{ i.t('privacy') }}</a>
        @if (move.legacy) {
          <button class="move-link" type="button" (click)="openMove()">
            {{ moveLink() }}
          </button>
        }
      </footer>
    }
    <app-offline-notice [playing]="focusedGame()" />
  }`,
})
export class App {
  protected readonly i = inject(LocaleService);
  protected readonly p = inject(ProgressService);
  protected readonly players = inject(Players);
  /** The chip's face: a player who has not made an avatar yet gets one in their colour. */
  protected readonly hero = inject(Hero);
  /** On the old address, the notice that the app moved to scoluna.com (issue #597). */
  protected readonly move = inject(MoveNotice);
  protected readonly moveLink = computed(() => moveText(this.i.locale(), 'footerLink'));
  private readonly moveCard = viewChild(MoveNoticeCard);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  /** The player chip in the header leads to "Who's playing?" (issue #514). */
  protected readonly chipName = computed(() =>
    this.players.trying()
      ? playerChipText(this.i.locale(), 'trialBadge')
      : (this.players.current()?.name ?? ''),
  );
  protected readonly chipLabel = computed(() =>
    this.players.trying()
      ? playerChipText(this.i.locale(), 'chipTrial')
      : playerChipText(this.i.locale(), 'chipLabel', { name: this.chipName() }),
  );
  /** The way for parents and teachers to their families and classrooms (issue #514). */
  protected readonly grownUpsLabel = computed(() =>
    grownUpEntryText(this.i.locale(), 'grownUpsLink'),
  );
  /** Created at start so a saved calm-motion choice applies before any game draws. */
  private readonly motion = inject(MotionPreference);
  private readonly splash = inject(BootSplash);
  /**
   * The shell waits behind the index.html splash for the first navigation, so a game never
   * flashes the header before it takes the whole screen. The splash itself stays up until the
   * page has loaded inside its route shell (core/boot-splash).
   */
  protected readonly started = toSignal(
    this.router.events.pipe(
      filter(settles),
      take(1),
      map(() => true),
    ),
    { initialValue: false },
  );
  /** Game routes declare `focusedGame` so the shell steps aside and the game fills the screen. */
  protected readonly focusedGame = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => {
        let route = this.router.routerState.snapshot.root;
        while (route.firstChild) route = route.firstChild;
        return route.data['focusedGame'] === true;
      }),
    ),
    { initialValue: false },
  );
  /**
   * The start screens keep the child on them until someone is chosen: no nav to wander off. The
   * grown-up pages have their own way back, and may be open with nobody playing.
   */
  protected readonly startScreen = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url.startsWith('/start') || this.router.url.startsWith('/account')),
    ),
    { initialValue: false },
  );
  protected settingsReturnTarget() {
    return this.router.url.startsWith('/settings') ? '/' : this.router.url;
  }
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  constructor() {
    // Created at start, so a game reloaded mid-round from the school book still leads back to it.
    inject(BookTrail);
    afterRenderEffect(() => {
      const main = this.main()?.nativeElement;
      if (main) this.splash.dismissWhenPageShows(main);
    });
    // Whatever page opened first, fetch Three.js while the child looks at it, so a game's 3D
    // loading scene is ready to show the moment they tap.
    const document = inject(DOCUMENT);
    afterNextRender(() => warmThree(document));
  }
  protected openMove() {
    this.move.open();
    afterNextRender(() => this.moveCard()?.focus(), { injector: this.injector });
  }
  protected focusMain() {
    this.main()?.nativeElement.focus({ preventScroll: true });
  }
}

/** A navigation is over: it showed a page, failed, changed nothing, or was stopped for good. */
function settles(event: Event) {
  return (
    event instanceof NavigationEnd ||
    event instanceof NavigationError ||
    event instanceof NavigationSkipped ||
    (event instanceof NavigationCancel &&
      event.code !== NavigationCancellationCode.Redirect &&
      event.code !== NavigationCancellationCode.SupersededByNewNavigation)
  );
}
