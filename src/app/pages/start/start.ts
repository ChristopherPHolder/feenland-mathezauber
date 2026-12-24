import { TreasureOpening } from '../../shared/treasure-opening';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Avatar, AVATAR_KINDS, type AvatarKind, Icon } from '@feenland/ui';
import {
  grownUpEntryText,
  type GrownUpEntryKey,
} from '../../core/accounts/grown-up-entry-messages';
import { type FamilyMember, FamilyPlayers } from '../../core/accounts/family-players';
import { GrownUps } from '../../core/accounts/grown-ups';
import { needsName } from '../../core/accounts/guest-saves';
import { loginText, type LoginMessageKey } from '../../core/accounts/login-messages';
import { PlayerAccounts } from '../../core/accounts/player-accounts';
import { LocaleService } from '../../core/locale';
import { defaultAvatar } from '../../core/players/player-colours';
import { safeNext } from '../../core/players/player-guard';
import { playerText, type PlayerMessageKey } from '../../core/players/player-messages';
import { Players } from '../../core/players/players';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

/**
 * The start screen (issue #514). The first time, it welcomes the child with three ways in: log
 * in, create an account (for a grown-up) or play as a guest, plus a small "just try it". Saves
 * from before players existed wait behind the guest choice, so nobody is pushed into typing a
 * name. Once players exist on the device it asks who is playing. Whatever page was asked for
 * (`?next=`) opens once someone is chosen.
 */
@Component({
  selector: 'app-start',
  imports: [AvatarPicturePipe, Avatar, Icon, TreasureOpening, RouterLink],
  template: `<section class="start" aria-labelledby="start-title" [attr.aria-busy]="!!fetching()">
    @if (accounts.classroom(); as classroom) {
      <h1 id="start-title">{{ l('classTitle') }}</h1>
      <p class="class-name">{{ l('classOf', { name: classroom.group.name }) }}</p>
      <ul class="players">
        @for (kid of classroom.kids; track kid.id) {
          <li>
            <a
              class="player"
              routerLink="/start/login"
              [queryParams]="kidQuery(kid.username)"
              [attr.aria-label]="l('classPlayAs', { name: kid.name })"
            >
              <ui-avatar
                [spec]="kid.avatar ?? fallback(null)"
                [picture]="(kid.avatar ?? fallback(null) | avatarPicture)()"
              />
              <span class="name">{{ kid.name }}</span>
            </a>
          </li>
        } @empty {
          <li class="empty">{{ l('classEmpty') }}</li>
        }
      </ul>
    } @else if (!players.ready().length && !family.members().length) {
      <app-treasure-opening>
        <header>
          <h1 id="start-title">{{ t('startTitle') }}</h1>
          <p class="ask">{{ t('startQuestion') }}</p>
        </header>
        <div class="choices">
          @if (players.unclaimed()) {
            <p class="kept">{{ t('welcomeKept') }}</p>
          }
          <ul class="ways">
            <li>
              <a class="way" routerLink="/start/login" [queryParams]="nextQuery()">
                <span class="way-icon is-login" aria-hidden="true"><ui-icon kind="lock" /></span>
                <span class="label"
                  ><strong>{{ l('logIn') }}</strong
                  ><small>{{ l('logInHelp') }}</small></span
                >
                <ui-icon kind="arrow" />
              </a>
            </li>
            <li>
              <a class="way" [routerLink]="grownUps.signedIn() ? '/account' : '/account/sign-up'">
                <span class="way-icon is-account" aria-hidden="true"
                  ><ui-icon [kind]="grownUps.signedIn() ? 'play' : 'plus'"
                /></span>
                <span class="label"
                  ><strong>{{ a(grownUps.signedIn() ? 'myAccount' : 'createAccount') }}</strong
                  ><small>{{
                    a(grownUps.signedIn() ? 'signedInHelp' : 'createAccountHelp')
                  }}</small></span
                >
                <ui-icon kind="arrow" />
              </a>
            </li>
            <li>
              <a class="way" routerLink="/start/new" [queryParams]="guestQuery()">
                <span class="way-icon is-guest" aria-hidden="true"><ui-icon kind="play" /></span>
                @if (players.unclaimed()) {
                  <span class="label"
                    ><strong>{{ t('guestKeep') }}</strong
                    ><small>{{ t('guestKeepHelp') }}</small></span
                  >
                } @else {
                  <span class="label"
                    ><strong>{{ t('guest') }}</strong
                    ><small>{{ t('guestHelp') }}</small></span
                  >
                }
                <ui-icon kind="arrow" />
              </a>
            </li>
          </ul>
          <button type="button" class="try" (click)="openTrial()">
            <strong>{{ t('justTry') }}</strong
            ><small>{{ t('justTryHelp') }}</small>
          </button>
        </div>
      </app-treasure-opening>
    } @else {
      <h1 id="start-title">{{ t('whoTitle') }}</h1>
      <ul class="players">
        @for (player of players.players(); track player.id) {
          <li>
            <button
              type="button"
              class="player"
              [class.is-current]="player.id === players.active()"
              [disabled]="!!fetching()"
              (click)="play(player.id)"
              [attr.aria-label]="playerLabel(player)"
            >
              <ui-avatar
                [spec]="player.avatar ?? fallback(player.colour)"
                [picture]="(player.avatar ?? fallback(player.colour) | avatarPicture)()"
              />
              <!-- The space keeps the two apart when the card is read as one line of text. -->
              <span class="name">{{ player.name || t('earlierStars') }}</span
              >&ngsp;
              @if (player.id === players.active()) {
                <span class="now">{{ t('playingNow') }}</span>
              }
            </button>
          </li>
        }
        @for (member of family.notHere(); track member.id) {
          <li>
            <button
              type="button"
              class="player"
              [disabled]="!!fetching()"
              (click)="playFamily(member)"
              [attr.aria-label]="cardLabel(member.name, l('familyLabel'))"
            >
              <ui-avatar [spec]="member.avatar" [picture]="(member.avatar | avatarPicture)()" />
              <span class="name">{{ member.name }}</span
              >&ngsp;
              <span class="family-tag">{{ l('familyLabel') }}</span>
            </button>
          </li>
        }
        <li>
          <a class="player new" routerLink="/start/new" [queryParams]="nextQuery()">
            <span class="plus" aria-hidden="true"><ui-icon kind="plus" /></span>
            <span class="name">{{ t('newPlayer') }}</span>
          </a>
        </li>
        <li>
          <a class="player new" routerLink="/start/login" [queryParams]="nextQuery()">
            <span class="plus" aria-hidden="true"><ui-icon kind="lock" /></span>
            <span class="name">{{ l('logIn') }}</span>
          </a>
        </li>
      </ul>
      <p class="fetching" role="status">
        {{ fetching() ? l('fetching', { name: fetching() }) : '' }}
      </p>
      @if (familyFailure(); as failure) {
        <p class="alert" role="alert">{{ failure }}</p>
      }
      <div class="more">
        @if (players.current()) {
          <a class="button secondary" routerLink="/start/me">{{ t('changeMe') }}</a>
        }
        @if (keepHint(); as guest) {
          <a
            class="grown-up-link"
            routerLink="/account/keep"
            [queryParams]="{ players: guest.id }"
            >{{ l('keepHint') }}</a
          >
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
        @for (kind of kinds; track kind) {
          <button type="button" class="creature" (click)="tryAs(kind)">
            <ui-avatar
              [spec]="trialAvatar(kind)"
              [picture]="(trialAvatar(kind) | avatarPicture)()"
            />
            <span>{{ t('trialAs', { kind: t(kind) }) }}</span>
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
  protected readonly grownUps = inject(GrownUps);
  protected readonly accounts = inject(PlayerAccounts);
  /** The signed-in grown-up's family, offered even when they never played on this device. */
  protected readonly family = inject(FamilyPlayers);
  private readonly router = inject(Router);
  protected readonly familyFailure = signal('');
  /** The name of the linked player whose saves are on their way, while a switch waits. */
  protected readonly fetching = signal('');
  protected readonly kinds = AVATAR_KINDS;
  protected readonly trialDialog = viewChild<ElementRef<HTMLDialogElement>>('trial');
  private readonly next = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((query) => safeNext(query.get('next')))),
    { initialValue: '/' },
  );
  protected readonly nextQuery = computed(() => (this.next() === '/' ? {} : { next: this.next() }));
  /** Playing as a guest picks up the saves from before when there are some, else makes a player. */
  protected readonly guestQuery = computed(() =>
    this.players.unclaimed() ? { ...this.nextQuery(), setup: 1 } : this.nextQuery(),
  );
  /**
   * A quiet way for the playing guest to keep their progress everywhere: one small link beside
   * the grown-ups' link, never a pop-up.
   */
  protected readonly keepHint = computed(() => {
    const player = this.players.current();
    if (!player || player.account || needsName(player) || this.accounts.classroom()) return null;
    return player;
  });

  constructor() {
    // A classroom device shows the class list it last saw, then the current one.
    if (this.accounts.classroom()) void this.accounts.refreshRoster();
    else void this.family.refresh();
  }

  protected t(key: PlayerMessageKey, values: Record<string, string | number> = {}) {
    return playerText(this.i.locale(), key, values);
  }

  /** The ways in for parents and teachers (issue #514). */
  protected a(key: GrownUpEntryKey) {
    return grownUpEntryText(this.i.locale(), key);
  }

  protected l(key: LoginMessageKey, values: Record<string, string | number> = {}) {
    return loginText(this.i.locale(), key, values);
  }

  protected kidQuery(username: string) {
    return { ...this.nextQuery(), username };
  }

  /**
   * "Play as Mia", plus "Playing now" on the current player's card: an accessible name must hold
   * all of the card's visible words (WCAG 2.5.3, label in name).
   */
  protected playerLabel(player: { readonly id: string; readonly name: string }) {
    const name = player.name || this.t('earlierStars');
    return this.cardLabel(name, player.id === this.players.active() ? this.t('playingNow') : '');
  }

  /**
   * What a player card is called. The words on a card with a tag come first and in one piece, so
   * asking for it by voice works in every language (WCAG 2.5.3).
   */
  protected cardLabel(name: string, tag: string) {
    const label = this.t('playAs', { name });
    return tag ? `${name} ${tag}. ${label}` : label;
  }

  protected fallback(colour: Parameters<typeof defaultAvatar>[0]) {
    return defaultAvatar(colour);
  }

  protected trialAvatar(kind: AvatarKind) {
    return defaultAvatar('turquoise', kind);
  }

  protected async play(id: string) {
    const player = this.players.players().find((candidate) => candidate.id === id);
    if (player?.account && this.accounts.needsLogIn(id) && this.family.has(id)) {
      // Signed out on this device, but their grown-up is signed in: no login needed.
      const member = this.family.members().find((candidate) => candidate.id === id);
      if (member) await this.playFamily(member);
      return;
    }
    if (player?.account && this.accounts.needsLogIn(id) && player.account.username) {
      void this.router.navigate(['/start/login'], {
        queryParams: { ...this.nextQuery(), username: player.account.username },
      });
      return;
    }
    if (player?.setUp === false) {
      // Saves from before: they get a name first, then the game.
      void this.router.navigate(['/start/new'], { queryParams: { ...this.nextQuery(), setup: 1 } });
      return;
    }
    if (id === this.players.active()) {
      void this.router.navigateByUrl(this.next());
      return;
    }
    if (!player?.account) {
      this.players.switchTo(id, this.next());
      return;
    }
    this.fetching.set(player.name || '…');
    await this.accounts.switchTo(id, this.next());
  }

  /** A child of the grown-up's family, or the grown-up: signed in here, then plays. */
  protected async playFamily(member: FamilyMember) {
    this.familyFailure.set('');
    this.fetching.set(member.name);
    const outcome = await this.family.playAs(member.id, this.a('thisDevice'), this.next());
    if (outcome === 'ok') return;
    this.fetching.set('');
    this.familyFailure.set(
      this.l(outcome === 'offline' ? 'familyOffline' : 'familyFailed', { name: member.name }),
    );
  }

  protected openTrial() {
    this.trialDialog()?.nativeElement.showModal();
  }

  protected tryAs(kind: AvatarKind) {
    this.trialDialog()?.nativeElement.close();
    const wasNobody = this.players.active() === null;
    this.players.tryIt(this.trialAvatar(kind), this.next());
    if (wasNobody) void this.router.navigateByUrl(this.next());
  }
}
