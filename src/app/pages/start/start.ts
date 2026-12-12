import { NgOptimizedImage } from '@angular/common';
import { Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Avatar, AVATAR_CREATURES, type AvatarCreature, Icon } from '@feenland/ui';
import {
  grownUpEntryText,
  type GrownUpEntryKey,
} from '../../core/accounts/grown-up-entry-messages';
import { LocaleService } from '../../core/locale';
import { defaultAvatar } from '../../core/players/player-colours';
import { safeNext } from '../../core/players/player-guard';
import { playerText, type PlayerMessageKey } from '../../core/players/player-messages';
import { Players } from '../../core/players/players';

/**
 * The start screen (issue #514). The first time, it welcomes the child and offers to play as a
 * guest, with a small "just try it" beside it; once players exist on the device it asks who is
 * playing. Whatever page was asked for (`?next=`) opens once someone is chosen.
 */
@Component({
  selector: 'app-start',
  imports: [Avatar, Icon, NgOptimizedImage, RouterLink],
  template: `<section class="start" aria-labelledby="start-title">
    @if (players.players().length === 0) {
      <div class="welcome">
        <div class="art">
          <img ngSrc="/images/feenland.webp" width="1536" height="1024" priority alt="" />
        </div>
        <div class="choices">
          <h1 id="start-title">{{ t('startTitle') }}</h1>
          <p class="ask">
            {{ t('startQuestion') }}
          </p>
          <a class="button primary big" routerLink="/start/new" [queryParams]="nextQuery()">
            <span class="label"
              ><strong>{{ t('guest') }}</strong
              ><small>{{ t('guestHelp') }}</small></span
            ><ui-icon kind="arrow" />
          </a>
          <button type="button" class="try" (click)="openTrial()">
            <strong>{{ t('justTry') }}</strong
            ><small>{{ t('justTryHelp') }}</small>
          </button>
          <div class="grown-ups">
            <a class="button secondary" routerLink="/account/sign-up">
              <span class="label"
                ><strong>{{ a('createAccount') }}</strong
                ><small>{{ a('createAccountHelp') }}</small></span
              >
            </a>
            <a class="grown-up-link" routerLink="/account/sign-in">{{ a('grownUpSignIn') }}</a>
          </div>
        </div>
      </div>
    } @else {
      <h1 id="start-title">{{ t('whoTitle') }}</h1>
      <ul class="players">
        @for (player of players.players(); track player.id) {
          <li>
            <button
              type="button"
              class="player"
              [class.is-current]="player.id === players.active()"
              (click)="play(player.id)"
              [attr.aria-label]="t('playAs', { name: player.name || '…' })"
            >
              <ui-avatar [spec]="player.avatar ?? fallback(player.colour)" />
              <span class="name">{{ player.name || '…' }}</span>
              @if (player.id === players.active()) {
                <span class="now">{{ t('playingNow') }}</span>
              }
            </button>
          </li>
        }
        <li>
          <a class="player new" routerLink="/start/new" [queryParams]="nextQuery()">
            <span class="plus" aria-hidden="true"><ui-icon kind="plus" /></span>
            <span class="name">{{ t('newPlayer') }}</span>
          </a>
        </li>
      </ul>
      <div class="more">
        @if (players.current()) {
          <a class="button secondary" routerLink="/start/me">{{ t('changeMe') }}</a>
        }
        <button type="button" class="try" (click)="openTrial()">
          <strong>{{ t('justTry') }}</strong
          ><small>{{ t('justTryHelp') }}</small>
        </button>
        <a class="grown-up-link" routerLink="/account">{{ a('grownUpsLink') }}</a>
      </div>
    }
    <dialog #trial aria-labelledby="trial-title" aria-describedby="trial-text" closedby="any">
      <h2 id="trial-title">{{ t('trialTitle') }}</h2>
      <p id="trial-text">{{ t('trialText') }}</p>
      <div class="creatures">
        @for (creature of creatures; track creature) {
          <button type="button" class="creature" (click)="tryAs(creature)">
            <ui-avatar [spec]="trialAvatar(creature)" />
            <span>{{ t('trialAs', { creature: t(creature) }) }}</span>
          </button>
        }
      </div>
      <a
        class="button primary"
        routerLink="/start/new"
        [queryParams]="nextQuery()"
        (click)="trialDialog()?.nativeElement?.close()"
        >{{ t('trialMake') }}</a
      >
      <button
        type="button"
        class="button secondary"
        (click)="trialDialog()?.nativeElement?.close()"
      >
        {{ t('cancel') }}
      </button>
    </dialog>
  </section>`,
  styleUrl: './start.css',
})
export class Start {
  protected readonly i = inject(LocaleService);
  protected readonly players = inject(Players);
  private readonly router = inject(Router);
  protected readonly creatures = AVATAR_CREATURES;
  protected readonly trialDialog = viewChild<ElementRef<HTMLDialogElement>>('trial');
  private readonly next = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((query) => safeNext(query.get('next')))),
    { initialValue: '/' },
  );
  protected readonly nextQuery = computed(() => (this.next() === '/' ? {} : { next: this.next() }));

  protected t(key: PlayerMessageKey, values: Record<string, string | number> = {}) {
    return playerText(this.i.locale(), key, values);
  }

  /** The ways in for parents and teachers (issue #514). */
  protected a(key: GrownUpEntryKey) {
    return grownUpEntryText(this.i.locale(), key);
  }

  protected fallback(colour: Parameters<typeof defaultAvatar>[0]) {
    return defaultAvatar(colour);
  }

  protected trialAvatar(creature: AvatarCreature) {
    return defaultAvatar('turquoise', creature);
  }

  protected play(id: string) {
    if (id === this.players.active() && !this.players.needsSetUp()) {
      void this.router.navigateByUrl(this.next());
      return;
    }
    this.players.switchTo(id, this.next());
  }

  protected openTrial() {
    this.trialDialog()?.nativeElement.showModal();
  }

  protected tryAs(creature: AvatarCreature) {
    this.trialDialog()?.nativeElement.close();
    const wasNobody = this.players.active() === null;
    this.players.tryIt(this.trialAvatar(creature), this.next());
    if (wasNobody) void this.router.navigateByUrl(this.next());
  }
}
