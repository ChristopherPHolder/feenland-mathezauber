import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Avatar, Icon, Loader } from '@feenland/ui';
import { GrownUpApi, type Invite } from '../../core/accounts/grown-up-api';
import { GuestUpgrade } from '../../core/accounts/guest-upgrade';
import { PlayerAccounts } from '../../core/accounts/player-accounts';
import { LocaleService } from '../../core/locale';
import { avatarLook } from '../../core/players/player-colours';
import { publicOrigin } from '../../core/site/site';
import { loadable } from '../../shared/loadable';
import { accountTranslator, errorMessage, shortDate } from './account-text';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

type Failure = ReturnType<typeof errorMessage>;

/**
 * One family or classroom: its kids, the ways to add them and print their cards, the progress
 * overview, inviting a co-owner, classroom devices, and deleting it.
 */
@Component({
  selector: 'app-group-page',
  imports: [AvatarPicturePipe, Avatar, ConfirmDialog, Icon, RouterLink, Loader],
  template: `@if (group.value(); as group) {
      <p class="kind">{{ t(group.kind) }}</p>
      <h1>{{ group.name }}</h1>
      <div class="row actions">
        <a class="button primary small" [routerLink]="['/account/groups', group.id, 'add']"
          ><ui-icon kind="plus" />{{ t('addKids') }}</a
        >
        @if (deviceGuests()) {
          <a
            class="button secondary small"
            routerLink="/account/keep"
            [queryParams]="{ group: group.id }"
            ><ui-icon kind="star" />{{ t('keepFromDevice') }}</a
          >
        }
        @if (group.kids.length > 0) {
          <a class="button secondary small" [routerLink]="['/account/groups', group.id, 'cards']">{{
            t('printCards')
          }}</a>
          <a class="button secondary small" [routerLink]="['/account/groups', group.id, 'overview']"
            ><ui-icon kind="star" />{{ t('progress') }}</a
          >
          <a class="button secondary small" [routerLink]="['/account/groups', group.id, 'practice']"
            ><ui-icon kind="book" />{{ t('practiseThisWeek') }}</a
          >
        }
      </div>
      @if (failure(); as failure) {
        <p class="alert" role="alert">{{ t(failure) }}</p>
      }

      <section aria-labelledby="kids-title">
        <h2 id="kids-title">{{ t('kidsTitle') }}</h2>
        @if (group.kids.length === 0) {
          <p>{{ t('noKids') }}</p>
        } @else {
          <ul class="kids">
            @for (kid of group.kids; track kid.id) {
              <li>
                <a
                  class="kid"
                  [routerLink]="['/account/groups', group.id, 'kids', kid.id]"
                  [attr.aria-label]="t('changeKid', { name: kid.name })"
                >
                  <ui-avatar
                    [spec]="look(kid.avatar, kid.colour)"
                    [picture]="(look(kid.avatar, kid.colour) | avatarPicture)()"
                  />
                  <span class="kid-text">
                    <strong>{{ kid.name }}</strong>
                    <span class="username">{{ kid.username }}</span>
                  </span>
                  <ui-icon kind="arrow" />
                </a>
              </li>
            }
          </ul>
        }
      </section>

      <section class="panel" aria-labelledby="owners-title">
        <h2 id="owners-title">{{ t('ownersTitle') }}</h2>
        <ul class="plain">
          @for (owner of group.owners; track $index) {
            <li>
              {{ owner.name }} · {{ t(owner.role === 'owner' ? 'ownerLabel' : 'coOwnerLabel') }}
            </li>
          }
        </ul>
        <h3>{{ t('inviteTitle') }}</h3>
        <p class="help">{{ t('inviteHelp', { group: group.name }) }}</p>
        @if (invite(); as invite) {
          <dl class="invite">
            <dt>{{ t('inviteCode') }}</dt>
            <dd class="username code">{{ invite.code }}</dd>
            <dt>{{ t('inviteLink') }}</dt>
            <dd class="username">{{ inviteLink(invite) }}</dd>
          </dl>
          <p class="help">{{ t('inviteExpires', { date: date(invite.expiresAt) }) }}</p>
          <div class="row">
            <button type="button" class="button secondary small" (click)="copy(invite)">
              {{ t('copyLink') }}
            </button>
            <span role="status">{{ copied() ? t('copied') : '' }}</span>
          </div>
        } @else {
          <button type="button" class="button secondary small" (click)="makeInvite()">
            {{ t('inviteButton') }}
          </button>
        }
      </section>

      @if (group.kind === 'classroom') {
        <section class="panel" aria-labelledby="devices-title">
          <h2 id="devices-title">{{ t('devicesTitle') }}</h2>
          <p class="help">{{ t('devicesHelp') }}</p>
          @if (thisDeviceHere()) {
            <p class="note">{{ t('thisDeviceIs', { group: group.name }) }}</p>
            <button type="button" class="danger-link" (click)="stopThisDevice()">
              {{ t('stopThisDevice') }}
            </button>
          } @else {
            <form class="device-form" (submit)="$event.preventDefault(); useThisDevice()">
              <div class="field">
                <label for="device-label"
                  >{{ t('deviceLabel') }} <span class="optional">{{ t('optional') }}</span></label
                >
                <input
                  id="device-label"
                  type="text"
                  maxlength="60"
                  autocomplete="off"
                  aria-describedby="device-label-help"
                  [value]="deviceLabel()"
                  (input)="deviceLabel.set(value($event))"
                />
                <p class="help" id="device-label-help">{{ t('deviceLabelHelp') }}</p>
              </div>
              <button type="submit" class="button primary small">
                {{ t('useThisDevice', { group: group.name }) }}
              </button>
            </form>
          }
          @if (group.devices.length === 0) {
            <p>{{ t('noDevices') }}</p>
          } @else {
            <ul class="devices">
              @for (device of group.devices; track device.id) {
                <li>
                  <span>
                    <strong>{{ device.label || t('thisDevice') }}</strong>
                    <span class="help">{{
                      device.lastUsedAt
                        ? t('lastUsed', { date: date(device.lastUsedAt) })
                        : t('neverUsed')
                    }}</span>
                  </span>
                  <button
                    type="button"
                    class="danger-link"
                    [attr.aria-label]="
                      t('signOutDevice', { label: device.label || t('thisDevice') })
                    "
                    (click)="removeDevice(device.id)"
                  >
                    {{ t('signOut') }}
                  </button>
                </li>
              }
            </ul>
          }
        </section>
      }

      @if (group.role === 'owner') {
        <button type="button" class="danger-link" (click)="confirm.open()">
          {{ t('deleteGroup', { group: group.name }) }}
        </button>
        <app-confirm-dialog
          #confirm
          [heading]="t('deleteGroupTitle', { group: group.name })"
          [text]="t('deleteGroupText', { group: group.name })"
          [checkLabel]="t('understand')"
          [confirmLabel]="t('deleteForGood')"
          [cancelLabel]="t('cancel')"
          (confirmed)="deleteGroup()"
        />
      }
    } @else if (group.error(); as error) {
      <p class="alert" role="alert">{{ t(errorKey(error)) }}</p>
    } @else {
      <p class="loading" role="status"><ui-loader />{{ t('loading') }}</p>
    }`,
  styleUrl: './account.css',
  styles: `
    .kind {
      margin: 0;
      color: var(--lagoon);
      font-size: 15px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .actions {
      margin: var(--space-medium) 0 var(--space-section);
    }
    .actions ui-icon {
      width: 22px;
      height: 22px;
    }
    h3 {
      margin: var(--space-large) 0 var(--space-small);
      font-size: 19px;
    }
    .kids {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
      gap: var(--space-compact);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .kid {
      display: flex;
      gap: var(--space-compact);
      align-items: center;
      min-height: 72px;
      padding: 10px 14px;
      border-radius: var(--radius-surface);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
      text-decoration: none;
    }
    .kid:hover {
      background: var(--cream);
    }
    .kid ui-avatar {
      flex: none;
      width: 56px;
      border-radius: 50%;
      background: var(--ground);
    }
    .kid-text {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .kid-text strong {
      font-size: 19px;
    }
    .kid-text .username {
      color: var(--muted);
    }
    .kid ui-icon {
      flex: none;
      width: 22px;
      height: 22px;
    }
    .plain {
      margin: 0;
      padding-left: 20px;
      line-height: 1.6;
    }
    .invite {
      display: grid;
      grid-template-columns: max-content 1fr;
      gap: 6px var(--space-medium);
      margin: var(--space-medium) 0 var(--space-small);
    }
    .invite dt {
      font-weight: 600;
    }
    .invite dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    .code {
      font-size: 22px;
      font-weight: 600;
      letter-spacing: 0.08em;
    }
    .device-form {
      max-width: 480px;
      margin: var(--space-medium) 0;
    }
    .devices {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .devices li {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-small) var(--space-medium);
      align-items: center;
      justify-content: space-between;
      padding: var(--space-compact) 0;
      border-top: 1px solid var(--parchment-deep);
    }
    .devices .help {
      display: block;
    }
  `,
})
export class GroupPage {
  protected readonly t = accountTranslator();
  private readonly api = inject(GrownUpApi);
  private readonly router = inject(Router);
  private readonly locale = inject(LocaleService);
  private readonly document = inject(DOCUMENT);
  private readonly accounts = inject(PlayerAccounts);
  private readonly upgrade = inject(GuestUpgrade);
  protected readonly errorKey = errorMessage;
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('group') ?? '')),
    { initialValue: '' },
  );
  protected readonly group = loadable({
    params: () => this.id() || undefined,
    loader: ({ params }) => this.api.group(params),
  });
  protected readonly invite = signal<Invite | null>(null);
  protected readonly copied = signal(false);
  protected readonly deviceLabel = signal('');
  protected readonly failure = signal<Failure | null>(null);
  /** Guests on this device who could join with their progress. */
  protected readonly deviceGuests = computed(() => this.upgrade.ready().length > 0);
  protected readonly thisDeviceHere = computed(
    () => this.accounts.classroom()?.group.id === this.id(),
  );

  protected look(...[avatar, colour]: Parameters<typeof avatarLook>) {
    return avatarLook(avatar, colour);
  }

  protected date(iso: string) {
    return shortDate(this.locale.locale(), iso);
  }

  protected value(event: Event) {
    return (event.target as HTMLInputElement).value;
  }

  protected inviteLink(invite: Invite) {
    const origin = publicOrigin(this.document.location.origin);
    return new URL(`/account/invite/${invite.code}`, origin).toString();
  }

  protected async makeInvite() {
    await this.attempt(async () => this.invite.set(await this.api.invite(this.id())));
  }

  protected async copy(invite: Invite) {
    try {
      await this.document.defaultView?.navigator.clipboard.writeText(this.inviteLink(invite));
      this.copied.set(true);
    } catch {
      // The link is on screen to copy by hand.
    }
  }

  protected async useThisDevice() {
    await this.attempt(async () => {
      const label = this.deviceLabel().trim();
      const device = await this.api.classroomDevice(this.id(), label || undefined);
      // The player side keeps the device token and shows the class in "Who's playing?".
      const paired = await this.accounts.pairDevice(device.deviceToken);
      if (paired !== 'ok') this.failure.set(paired === 'offline' ? 'errOffline' : 'errGeneric');
      this.group.reload();
    });
  }

  protected async removeDevice(deviceId: string) {
    await this.attempt(async () => {
      await this.api.removeClassroomDevice(deviceId);
      this.group.reload();
    });
  }

  /** Only this device forgets the class; its sign-in stays in the list to sign out. */
  protected stopThisDevice() {
    this.accounts.forgetDevice();
  }

  protected async deleteGroup() {
    await this.attempt(async () => {
      await this.api.deleteGroup(this.id());
      if (this.thisDeviceHere()) this.accounts.forgetDevice();
      await this.router.navigateByUrl('/account');
    });
  }

  private async attempt(work: () => Promise<void>) {
    this.failure.set(null);
    try {
      await work();
    } catch (error) {
      this.failure.set(errorMessage(error));
    }
  }
}
