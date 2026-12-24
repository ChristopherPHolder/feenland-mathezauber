import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Avatar, Icon, Loader } from '@feenland/ui';
import { GrownUpApi } from '../../core/accounts/grown-up-api';
import { type FamilyMember, FamilyPlayers } from '../../core/accounts/family-players';
import { GrownUps } from '../../core/accounts/grown-ups';
import { GuestUpgrade } from '../../core/accounts/guest-upgrade';
import { LocaleService } from '../../core/locale';
import { Players } from '../../core/players/players';
import { defaultAvatar } from '../../core/players/player-colours';
import { loadable } from '../../shared/loadable';
import { accountTranslator, errorMessage } from './account-text';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

/**
 * A grown-up's home: their families and classrooms, making a new one, joining one by invite,
 * their own player to play along with, and their account.
 */
@Component({
  selector: 'app-account-home',
  imports: [
    AvatarPicturePipe,
    Avatar,
    ConfirmDialog,
    FormField,
    FormRoot,
    Icon,
    RouterLink,
    Loader,
  ],
  template: `<h1>{{ t('homeTitle', { name: grownUps.user()?.name ?? '' }) }}</h1>
    <section class="panel" aria-labelledby="own-title">
      <h2 id="own-title">{{ t('playTitle') }}</h2>
      <p class="help">{{ t('playHelp') }}</p>
      @if (family.members().length) {
        <ul class="members">
          @for (member of family.members(); track member.id) {
            <li class="own">
              <ui-avatar [spec]="member.avatar" [picture]="(member.avatar | avatarPicture)()" />
              <div class="who">
                <p class="own-name">{{ member.name }}</p>
                @if (member.kind === 'adult') {
                  <p class="help">{{ t('ownPlayerHelp') }}</p>
                }
              </div>
              @if (players.current()?.id === member.id) {
                <p class="note" role="status">{{ t('playingNow') }}</p>
              } @else {
                <button
                  type="button"
                  class="button primary small"
                  [disabled]="busy()"
                  (click)="play(member)"
                >
                  {{
                    member.kind === 'adult'
                      ? t('playAlong')
                      : t('playAsName', { name: member.name })
                  }}
                </button>
              }
            </li>
          }
        </ul>
      } @else if (loadingFamily()) {
        <p class="loading" role="status"><ui-loader />{{ t('loading') }}</p>
      }
      @if (ownFailure(); as failure) {
        <p class="alert" role="alert">{{ t(failure) }}</p>
      }
    </section>

    <p class="lead">{{ t('homeLead') }}</p>
    @if (groups.error(); as error) {
      <p class="alert" role="alert">{{ t(errorKey(error)) }}</p>
    }
    @if (groups.value(); as list) {
      @if (list.length === 0) {
        <p>{{ t('noGroups') }}</p>
      } @else {
        <ul class="groups">
          @for (group of list; track group.id) {
            <li>
              <a class="group" [routerLink]="['/account/groups', group.id]">
                <span class="kind">{{ t(group.kind) }}</span>
                <strong>{{ group.name }}</strong>
                <span class="meta"
                  >{{
                    group.kids.length === 1 ? t('kidsOne') : t('kidsMany', { n: group.kids.length })
                  }}
                  · {{ t(group.role === 'owner' ? 'roleOwner' : 'roleCoOwner') }}</span
                >
                <ui-icon kind="arrow" />
              </a>
            </li>
          }
        </ul>
      }
    } @else if (groups.isLoading()) {
      <p class="loading" role="status"><ui-loader />{{ t('loading') }}</p>
    }
    <div class="new">
      <a
        class="button secondary new-kind"
        routerLink="/account/new"
        [queryParams]="{ kind: 'family' }"
      >
        <span
          ><strong>{{ t('newFamily') }}</strong
          ><small>{{ t('newFamilyHelp') }}</small></span
        ><ui-icon kind="plus" />
      </a>
      <a
        class="button secondary new-kind"
        routerLink="/account/new"
        [queryParams]="{ kind: 'classroom' }"
      >
        <span
          ><strong>{{ t('newClassroom') }}</strong
          ><small>{{ t('newClassroomHelp') }}</small></span
        ><ui-icon kind="plus" />
      </a>
    </div>

    @if (deviceGuests().length > 0) {
      <section class="panel" aria-labelledby="device-title">
        <h2 id="device-title">{{ t('keepDeviceTitle') }}</h2>
        <div class="faces" aria-hidden="true">
          @for (guest of deviceGuests(); track guest.id) {
            <ui-avatar
              [spec]="guest.avatar ?? guestAvatar(guest.colour)"
              [picture]="(guest.avatar ?? guestAvatar(guest.colour) | avatarPicture)()"
            />
          }
        </div>
        <p>{{ t('keepDeviceHelp', { names: guestNames() }) }}</p>
        <a class="button primary small" routerLink="/account/keep"
          ><ui-icon kind="star" />{{ t('keepTitle') }}</a
        >
      </section>
    }
    <section class="panel" aria-labelledby="join-title">
      <h2 id="join-title">{{ t('joinTitle') }}</h2>
      <p class="help">{{ t('joinHelp') }}</p>
      <form class="join" [formRoot]="join">
        <div class="field">
          <label for="join-code">{{ t('joinLabel') }}</label>
          <input
            id="join-code"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            [formField]="join.code"
            [attr.aria-invalid]="join.code().touched() && join.code().invalid() ? 'true' : null"
            [attr.aria-describedby]="joinError() ? 'join-error' : null"
          />
          @if (joinError(); as error) {
            <p class="error" id="join-error" role="alert">{{ t(error) }}</p>
          }
        </div>
        <button type="submit" class="button primary small">{{ t('joinButton') }}</button>
      </form>
    </section>

    @if (admin.value()) {
      <section class="panel" aria-labelledby="admin-title">
        <h2 id="admin-title">{{ t('adminTitle') }}</h2>
        <p class="help">{{ t('adminHelp') }}</p>
        <div class="row admin">
          <a class="button secondary small" routerLink="/admin/usage"
            ><ui-icon kind="grid" />{{ t('usageStatsOpen') }}</a
          >
          <a class="button secondary small" routerLink="/admin/people"
            ><ui-icon kind="list" />{{ t('adminPeopleOpen') }}</a
          >
        </div>
      </section>
    }
    <section class="panel" aria-labelledby="me-title">
      <h2 id="me-title">{{ t('accountTitle') }}</h2>
      <p>{{ t('signedInAs', { email: grownUps.user()?.email ?? '' }) }}</p>
      @if (deleteFailure(); as failure) {
        <p class="alert" role="alert">{{ t(failure) }}</p>
      }
      <button type="button" class="danger-link" (click)="confirm.open()">
        {{ t('deleteAccount') }}
      </button>
    </section>
    <app-confirm-dialog
      #confirm
      [heading]="t('deleteAccountTitle')"
      [text]="t('deleteAccountText')"
      [checkLabel]="t('understand')"
      [confirmLabel]="t('deleteForGood')"
      [cancelLabel]="t('cancel')"
      (confirmed)="deleteAccount()"
    />`,
  styleUrl: './account.css',
  styles: `
    .groups {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
      gap: var(--space-medium);
      margin: 0 0 var(--space-large);
      padding: 0;
      list-style: none;
    }
    .group {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 2px var(--space-compact);
      align-items: center;
      min-height: 100%;
      padding: var(--space-roomy);
      border-radius: var(--radius-panel);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
      text-decoration: none;
    }
    .group:hover {
      background: var(--cream);
    }
    .group > * {
      grid-column: 1;
    }
    .group ui-icon {
      grid-column: 2;
      grid-row: 1 / span 3;
      width: 24px;
      height: 24px;
    }
    .kind {
      color: var(--lagoon);
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .group strong {
      font-size: 22px;
      overflow-wrap: anywhere;
    }
    .meta {
      color: var(--muted);
      font-size: 15px;
    }
    .new {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
      gap: var(--space-medium);
      margin-bottom: var(--space-section);
    }
    .faces {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-small);
      margin-bottom: var(--space-compact);
    }
    .faces ui-avatar {
      width: 56px;
      border-radius: 50%;
      background: var(--ground);
    }
    .new-kind {
      justify-content: space-between;
      text-align: left;
    }
    .new-kind strong,
    .new-kind small {
      display: block;
    }
    .new-kind small {
      margin-top: 2px;
      color: var(--muted);
      font-size: 15px;
      font-weight: 400;
    }
    .new-kind ui-icon {
      flex: none;
      width: 24px;
      height: 24px;
    }
    .join {
      display: flex;
      flex-wrap: wrap;
      gap: 0 var(--space-compact);
      align-items: flex-end;
      margin-top: var(--space-medium);
    }
    .join .field {
      flex: 1 1 220px;
      max-width: 360px;
    }
    .join button {
      margin-bottom: var(--space-roomy);
    }
    .members {
      display: grid;
      gap: var(--space-medium);
      margin: var(--space-medium) 0 0;
      padding: 0;
      list-style: none;
    }
    .own {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-compact) var(--space-medium);
      align-items: center;
    }
    .who {
      flex: 1 1 180px;
    }
    .own ui-avatar {
      flex: none;
      width: 72px;
      border-radius: 50%;
      background: var(--paper);
    }
    .own p {
      margin: 0;
    }
    .admin {
      margin-top: var(--space-medium);
    }
    .own-name {
      font-size: 20px;
      font-weight: 600;
    }
  `,
})
export class AccountHome {
  protected readonly t = accountTranslator();
  protected readonly grownUps = inject(GrownUps);
  private readonly api = inject(GrownUpApi);
  private readonly router = inject(Router);
  protected readonly players = inject(Players);
  private readonly locale = inject(LocaleService);
  protected readonly errorKey = errorMessage;
  protected readonly guestAvatar = defaultAvatar;

  protected readonly groups = loadable({ loader: () => this.api.groups() });
  /** Only the owner (`ADMIN_USER_IDS`) is offered the private admin pages (issue #608). */
  protected readonly admin = loadable({ loader: () => this.api.isAdmin() });
  /** Guests playing on this device, whose progress the grown-up can keep in a group. */
  protected readonly deviceGuests = inject(GuestUpgrade).ready;
  protected readonly guestNames = computed(() =>
    new Intl.ListFormat(this.locale.locale(), { type: 'conjunction' }).format(
      this.deviceGuests().map((guest) => guest.name),
    ),
  );
  /** The grown-up's own player and every child of their families, to play as on this device. */
  protected readonly family = inject(FamilyPlayers);
  protected readonly loadingFamily = signal(true);
  protected readonly busy = signal(false);
  protected readonly ownFailure = signal<ReturnType<typeof errorMessage> | null>(null);
  protected readonly deleteFailure = signal<ReturnType<typeof errorMessage> | null>(null);
  protected readonly joinError = signal<ReturnType<typeof errorMessage> | 'joinRequired' | null>(
    null,
  );

  private readonly joinModel = signal({ code: '' });
  protected readonly join = form(
    this.joinModel,
    (path) => {
      required(path.code);
    },
    {
      submission: {
        action: async () => {
          this.joinError.set(null);
          try {
            const group = await this.api.acceptInvite(this.joinModel().code.trim());
            await this.router.navigate(['/account/groups', group.id]);
          } catch (error) {
            this.joinError.set(errorMessage(error));
          }
          return undefined;
        },
        onInvalid: () => this.joinError.set('joinRequired'),
      },
    },
  );

  constructor() {
    void this.family.refresh().finally(() => this.loadingFamily.set(false));
  }

  /** Signs the member in on this device; the app restarts on the home page, playing as them. */
  protected async play(member: FamilyMember) {
    this.ownFailure.set(null);
    this.busy.set(true);
    const outcome = await this.family.playAs(member.id, this.t('thisDevice'), '/');
    this.busy.set(false);
    if (outcome !== 'ok') this.ownFailure.set(outcome === 'offline' ? 'errOffline' : 'errGeneric');
  }

  protected async deleteAccount() {
    this.deleteFailure.set(null);
    try {
      await this.grownUps.deleteAccount();
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.deleteFailure.set(errorMessage(error));
    }
  }
}
