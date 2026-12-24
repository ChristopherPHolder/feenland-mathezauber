import { DOCUMENT } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormRoot } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Avatar, Loader } from '@feenland/ui';
import { USERNAME_PATTERN, type Kid } from '../../core/accounts/accounts-api';
import { GrownUpApi, type KidChange, type PairingCode } from '../../core/accounts/grown-up-api';
import { PlayerAccounts } from '../../core/accounts/player-accounts';
import { LocaleService } from '../../core/locale';
import { avatarLook } from '../../core/players/player-colours';
import { loadable } from '../../shared/loadable';
import { accountTranslator, errorMessage, shortDate, shortTime } from './account-text';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { FreshPatterns } from './fresh-patterns';
import { emptyKidForm, KidFields, kidSchema, type KidForm, toKidFields } from './kid-fields';
import { PatternPicture } from './pattern-picture';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

type Failure = ReturnType<typeof errorMessage>;

function formOf(kid: Kid): KidForm {
  const text = (value: number | string | null) => (value === null ? '' : String(value));
  return {
    name: kid.name,
    username: kid.username ?? '',
    age: text(kid.age),
    gender: text(kid.gender),
    classYear: text(kid.classYear),
    birthMonth: text(kid.birthMonth),
  };
}

/**
 * One kid, for the grown-ups who run their family or classroom: change their details, make a
 * new pattern lock, connect or sign out devices, download their data, or remove them.
 */
@Component({
  selector: 'app-kid-page',
  imports: [
    AvatarPicturePipe,
    Avatar,
    ConfirmDialog,
    FormRoot,
    KidFields,
    PatternPicture,
    RouterLink,
    Loader,
  ],
  template: `@if (kid(); as kid) {
      <div class="title">
        <ui-avatar [spec]="look(kid)" [picture]="(look(kid) | avatarPicture)()" />
        <div>
          <h1>{{ kid.name }}</h1>
          <p class="username">{{ kid.username }}</p>
        </div>
      </div>
      <p class="row">
        <a
          class="button secondary small"
          [routerLink]="['/account/groups', ids().group, 'practice']"
          [queryParams]="{ kid: kid.id }"
          >{{ t('practiseThisWeek') }}</a
        >
      </p>
      @if (failure(); as failure) {
        <p class="alert" role="alert">{{ t(failure) }}</p>
      }

      <form class="panel" [formRoot]="profile" aria-labelledby="profile-title">
        <h2 id="profile-title">{{ t('profileTitle') }}</h2>
        <app-kid-fields [fields]="profile" [withUsername]="true" idPrefix="kid" />
        <div class="row">
          <button
            type="submit"
            class="button primary small"
            [attr.aria-disabled]="profile().submitting() ? 'true' : null"
          >
            {{ t('save') }}
          </button>
          <span role="status">{{ saved() ? t('saved') : '' }}</span>
        </div>
      </form>

      <section class="panel" aria-labelledby="pattern-title">
        <h2 id="pattern-title">{{ t('patternTitle') }}</h2>
        @if (pattern(); as pattern) {
          <p>{{ t('patternHelp', { name: kid.name }) }}</p>
          <div class="pattern"><app-pattern-picture [pattern]="pattern" /></div>
          <div class="row">
            <a
              class="button secondary small"
              [routerLink]="['/account/groups', ids().group, 'cards']"
              [queryParams]="{ new: kid.id }"
              >{{ t('printCard') }}</a
            >
            <button type="button" class="button secondary small" (click)="resetPattern()">
              {{ t('resetPattern') }}
            </button>
          </div>
        } @else {
          <p>{{ t('patternUnknown', { name: kid.name }) }}</p>
          <button type="button" class="button secondary small" (click)="resetPattern()">
            {{ t('resetPattern') }}
          </button>
        }
      </section>

      <section class="panel" aria-labelledby="connect-title">
        <h2 id="connect-title">{{ t('connectTitle') }}</h2>
        @if (pairing(); as pairing) {
          <p>{{ t('connectHelp', { name: kid.name }) }}</p>
          <p class="code">
            <span class="sr-only">{{ t('codeLabel') }}: </span
            ><span class="username">{{ pairing.code }}</span>
          </p>
          <p class="help">{{ t('codeExpires', { time: time(pairing.expiresAt) }) }}</p>
        } @else {
          <p>{{ t('connectHelp', { name: kid.name }) }}</p>
        }
        <div class="row">
          <button type="button" class="button secondary small" (click)="makeCode()">
            {{ t('makeCode') }}
          </button>
          <button type="button" class="button secondary small" (click)="playHere(kid)">
            {{ t('playHere', { name: kid.name }) }}
          </button>
        </div>
      </section>

      <section class="panel" aria-labelledby="devices-title">
        <h2 id="devices-title">{{ t('kidDevicesTitle') }}</h2>
        @if (tokens.value(); as tokens) {
          @if (tokens.length === 0) {
            <p>{{ t('noKidDevices') }}</p>
          } @else {
            <ul class="devices">
              @for (token of tokens; track token.id) {
                <li>
                  <span>
                    <strong>{{
                      token.label || t(token.kind === 'player' ? 'tokenPattern' : 'tokenDevice')
                    }}</strong>
                    <span class="help">{{
                      token.lastUsedAt
                        ? t('lastUsed', { date: date(token.lastUsedAt) })
                        : t('neverUsed')
                    }}</span>
                  </span>
                  <button
                    type="button"
                    class="danger-link"
                    [attr.aria-label]="
                      t('signOutDevice', {
                        label:
                          token.label ||
                          t(token.kind === 'player' ? 'tokenPattern' : 'tokenDevice'),
                      })
                    "
                    (click)="revoke(token.id)"
                  >
                    {{ t('signOut') }}
                  </button>
                </li>
              }
            </ul>
          }
        }
      </section>

      <section class="panel" aria-labelledby="export-title">
        <h2 id="export-title">{{ t('exportTitle') }}</h2>
        <p>{{ t('exportHelp', { name: kid.name }) }}</p>
        <button type="button" class="button secondary small" (click)="download(kid)">
          {{ t('exportButton', { name: kid.name }) }}
        </button>
      </section>

      <section class="panel" aria-labelledby="detach-title">
        <h2 id="detach-title">{{ t('detachKidTitle', { name: kid.name }) }}</h2>
        <p>{{ t('detachKidHelp', { name: kid.name }) }}</p>
        <button type="button" class="button secondary small" (click)="detachDialog.open()">
          {{ t('detachKid', { name: kid.name }) }}
        </button>
      </section>
      <app-confirm-dialog
        #detachDialog
        [heading]="t('detachKidConfirm', { name: kid.name })"
        [text]="t('detachKidText', { name: kid.name })"
        [confirmLabel]="t('detachKid', { name: kid.name })"
        [cancelLabel]="t('cancel')"
        (confirmed)="detach()"
      />

      <button type="button" class="danger-link" (click)="confirm.open()">
        {{ t('removeKid', { name: kid.name }) }}
      </button>
      <app-confirm-dialog
        #confirm
        [heading]="t('removeKidTitle', { name: kid.name })"
        [text]="t('removeKidText', { name: kid.name })"
        [checkLabel]="t('understand')"
        [confirmLabel]="t('removeForGood')"
        [cancelLabel]="t('cancel')"
        (confirmed)="remove()"
      />
    } @else if (group.error(); as error) {
      <p class="alert" role="alert">{{ t(errorKey(error)) }}</p>
    } @else if (group.hasValue()) {
      <p class="alert" role="alert">{{ t('errNotFound') }}</p>
    } @else {
      <p class="loading" role="status"><ui-loader />{{ t('loading') }}</p>
    }`,
  styleUrl: './account.css',
  styles: `
    .title {
      display: flex;
      gap: var(--space-medium);
      align-items: center;
      margin-bottom: var(--space-large);
    }
    .title ui-avatar {
      flex: none;
      width: 88px;
      border-radius: 50%;
      background: var(--paper);
    }
    .title p {
      margin: 0;
      color: var(--muted);
      font-size: 19px;
    }
    form {
      max-width: 720px;
    }
    .pattern {
      margin-bottom: var(--space-medium);
    }
    .code {
      margin: 0;
      font-size: 40px;
      font-weight: 600;
      letter-spacing: 0.12em;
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
export class KidPage {
  protected readonly t = accountTranslator();
  private readonly api = inject(GrownUpApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly locale = inject(LocaleService);
  private readonly document = inject(DOCUMENT);
  private readonly fresh = inject(FreshPatterns);
  private readonly accounts = inject(PlayerAccounts);
  protected readonly errorKey = errorMessage;
  protected readonly ids = toSignal(
    this.route.paramMap.pipe(
      map((params) => ({ group: params.get('group') ?? '', kid: params.get('kid') ?? '' })),
    ),
    { initialValue: { group: '', kid: '' } },
  );
  protected readonly group = loadable({
    params: () => this.ids().group || undefined,
    loader: ({ params }) => this.api.group(params),
  });
  /** The kid, as the server or the last save says. */
  private readonly updated = signal<Kid | null>(null);
  protected readonly kid = computed(
    () =>
      this.updated() ?? this.group.value()?.kids.find((kid) => kid.id === this.ids().kid) ?? null,
  );
  protected readonly tokens = loadable({
    params: () => this.ids().kid || undefined,
    loader: ({ params }) => this.api.kidTokens(params),
  });
  protected readonly pattern = computed(() => this.fresh.all().get(this.ids().kid) ?? null);
  protected readonly pairing = signal<PairingCode | null>(null);
  protected readonly saved = signal(false);
  protected readonly failure = signal<Failure | null>(null);

  private readonly model = signal<KidForm>(emptyKidForm());
  protected readonly profile = form(this.model, kidSchema, {
    submission: {
      action: async () => {
        const kid = this.kid();
        this.saved.set(false);
        if (!kid) return undefined;
        const fields = toKidFields(this.model());
        if (fields.username && !USERNAME_PATTERN.test(fields.username)) {
          this.failure.set('errUsername');
          return undefined;
        }
        const change: KidChange = {
          name: fields.name,
          age: fields.age,
          gender: fields.gender,
          classYear: fields.classYear,
          birthMonth: fields.birthMonth,
          ...(fields.username && fields.username !== kid.username
            ? { username: fields.username }
            : {}),
        };
        await this.attempt(async () => {
          this.updated.set(await this.api.updateKid(kid.id, change));
          this.saved.set(true);
        });
        return undefined;
      },
    },
  });

  constructor() {
    // The form starts from the kid once they are loaded, and again after a save.
    effect(() => {
      const kid = this.kid();
      if (kid) this.model.set(formOf(kid));
    });
  }

  protected look(kid: Kid) {
    return avatarLook(kid.avatar, kid.colour);
  }

  protected date(iso: string) {
    return shortDate(this.locale.locale(), iso);
  }

  protected time(iso: string) {
    return shortTime(this.locale.locale(), iso);
  }

  protected async resetPattern() {
    await this.attempt(async () => {
      const kidId = this.ids().kid;
      this.fresh.remember(kidId, await this.api.resetPattern(kidId));
    });
  }

  protected async makeCode() {
    await this.attempt(async () => this.pairing.set(await this.api.pairingCode(this.ids().kid)));
  }

  protected async playHere(kid: Kid) {
    await this.attempt(async () => {
      const signedIn = await this.api.kidToken(kid.id, this.t('thisDevice'));
      // The app restarts on the home page, playing as the kid.
      await this.accounts.signIn(signedIn.token, signedIn.player, '/');
    });
  }

  protected async revoke(tokenId: string) {
    await this.attempt(async () => {
      await this.api.revokeKidToken(this.ids().kid, tokenId);
      this.tokens.reload();
    });
  }

  protected async download(kid: Kid) {
    await this.attempt(async () => {
      const data = await this.api.exportKid(kid.id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = this.document.createElement('a');
      link.href = url;
      link.download = `scoluna-${kid.username ?? kid.id}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  /** Lets go of the kid without deleting them: off this grown-up's groups and this device. */
  protected async detach() {
    await this.attempt(async () => {
      const { group, kid } = this.ids();
      await this.api.detachKid(kid);
      this.fresh.forget(kid);
      await this.accounts.forgetHere(kid);
      await this.router.navigate(['/account/groups', group]);
    });
  }

  protected async remove() {
    await this.attempt(async () => {
      const { group, kid } = this.ids();
      await this.api.removeKid(kid);
      this.fresh.forget(kid);
      await this.router.navigate(['/account/groups', group]);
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
