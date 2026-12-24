import { Component, DestroyRef, computed, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Icon, Loader } from '@feenland/ui';
import { GrownUpApi } from '../../core/accounts/grown-up-api';
import { PlayerAccounts } from '../../core/accounts/player-accounts';
import { GrownUps } from '../../core/accounts/grown-ups';
import { safeNext } from '../../core/players/player-guard';
import { Players } from '../../core/players/players';
import { AccountHome } from './account-home';
import { accountTranslator } from './account-text';
import { AddKids } from './add-kids';
import { AuthForm } from './auth-form';
import { GroupPage } from './group-page';
import { InviteAccept } from './invite-accept';
import { KeepProgress } from './keep-progress';
import { KidPage } from './kid-page';
import { LoginCards } from './login-cards';
import { NewGroup } from './new-group';
import { DeviceProgress } from './device-progress';
import { PracticePage } from './practice-page';
import { ProgressOverview } from './progress-overview';

/** The grown-up pages, named by the route's `data.account`. */
export type AccountPageName =
  | 'home'
  | 'sign-in'
  | 'sign-up'
  | 'new-group'
  | 'keep'
  | 'invite'
  | 'group'
  | 'add-kids'
  | 'kid'
  | 'cards'
  | 'overview'
  | 'practice'
  | 'progress';

const SIGNED_OUT_PAGES: readonly AccountPageName[] = ['sign-in', 'sign-up'];
/** What the player on this device can do is on the device, so it needs no sign-in (issue #620). */
const OPEN_PAGES: readonly AccountPageName[] = ['progress'];

/**
 * The frame around every grown-up page: a way back, signing out, and the sign-in gate. A page
 * that needs a grown-up shows the sign-in form in its place and carries on once signed in.
 */
@Component({
  selector: 'app-account-page',
  imports: [
    AccountHome,
    AddKids,
    AuthForm,
    DeviceProgress,
    GroupPage,
    Icon,
    InviteAccept,
    KeepProgress,
    KidPage,
    LoginCards,
    NewGroup,
    PracticePage,
    ProgressOverview,
    RouterLink,
    Loader,
  ],
  template: `<div class="account" [class.is-cards]="page() === 'cards'">
    <div class="top">
      <a class="ui-pill" [routerLink]="back().link"
        ><ui-icon kind="back" /><span>{{ t(back().label) }}</span></a
      >
      @if (grownUps.user(); as user) {
        <button type="button" class="ui-pill sign-out" (click)="signOut()">
          {{ t('signOut') }}
        </button>
      }
    </div>
    @switch (view()) {
      @case ('loading') {
        <p class="loading" role="status"><ui-loader />{{ t('loading') }}</p>
      }
      @case ('gate') {
        <app-auth-form [next]="here()" [continuing]="true" />
      }
      @default {
        @switch (page()) {
          @case ('sign-in') {
            <app-auth-form [next]="next()" />
          }
          @case ('sign-up') {
            <app-auth-form [signUp]="true" [next]="next()" />
          }
          @case ('home') {
            <app-account-home />
          }
          @case ('new-group') {
            <app-new-group />
          }
          @case ('keep') {
            <app-keep-progress />
          }
          @case ('invite') {
            <app-invite-accept />
          }
          @case ('group') {
            <app-group-page />
          }
          @case ('add-kids') {
            <app-add-kids />
          }
          @case ('kid') {
            <app-kid-page />
          }
          @case ('cards') {
            <app-login-cards />
          }
          @case ('progress') {
            <app-device-progress />
          }
          @case ('practice') {
            <app-practice-page />
          }
          @case ('overview') {
            <app-progress-overview />
          }
        }
      }
    }
  </div>`,
  styles: `
    :host {
      display: block;
    }
    .account {
      max-width: 1080px;
      margin: 0 auto;
      padding: var(--space-small) 20px var(--space-section);
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-compact);
      justify-content: space-between;
      margin-bottom: var(--space-large);
    }
    .loading {
      color: var(--muted);
      font-size: 19px;
    }
    @media print {
      .top {
        display: none;
      }
      .account {
        max-width: none;
        padding: 0;
      }
    }
  `,
})
export class AccountPage {
  protected readonly t = accountTranslator();
  protected readonly grownUps = inject(GrownUps);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly page = toSignal(
    this.route.data.pipe(map((data) => (data['account'] as AccountPageName | undefined) ?? 'home')),
    { initialValue: 'home' as AccountPageName },
  );
  protected readonly next = toSignal(
    this.route.queryParamMap.pipe(map((query) => safeNext(query.get('next') ?? '/account'))),
    { initialValue: '/account' },
  );
  private readonly params = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(GrownUpApi);
  private readonly accounts = inject(PlayerAccounts);
  private readonly players = inject(Players);

  /** Signed-out pages need no session; every other page waits for one. */
  protected readonly view = computed(() => {
    const status = this.grownUps.status();
    if (OPEN_PAGES.includes(this.page())) return 'page';
    if (SIGNED_OUT_PAGES.includes(this.page())) return status === 'signed-in' ? 'loading' : 'page';
    if (status === 'unknown') return 'loading';
    return status === 'signed-in' ? 'page' : 'gate';
  });

  protected readonly back = computed(() => {
    const group = this.params().get('group');
    switch (this.page()) {
      case 'home':
        return this.players.active() === null || this.players.needsSetUp()
          ? { link: '/start', label: 'choosePlayer' as const }
          : { link: '/', label: 'backToAdventure' as const };
      case 'sign-in':
      case 'sign-up':
        return { link: '/', label: 'backToAdventure' as const };
      case 'keep': {
        // Back where the grown-up came from: the group, the child's own page, or home.
        const from = this.query().get('group');
        if (from) return { link: `/account/groups/${from}`, label: 'back' as const };
        return this.players.current()
          ? { link: '/start/me', label: 'back' as const }
          : { link: '/account', label: 'back' as const };
      }
      case 'progress':
        return { link: this.players.current() ? '/start/me' : '/start', label: 'back' as const };
      case 'new-group':
      case 'invite':
      case 'group':
        return { link: '/account', label: 'back' as const };
      default:
        return { link: `/account/groups/${group ?? ''}`, label: 'back' as const };
    }
  });

  constructor() {
    void this.grownUps.ready();
    // A grown-up who is already signed in skips the sign-in and sign-up pages.
    effect(() => {
      if (SIGNED_OUT_PAGES.includes(this.page()) && this.grownUps.status() === 'signed-in') {
        // Explicit destinations (including admin) and classroom devices stay in management.
        if (this.page() === 'sign-in' && !this.query().has('next') && !this.accounts.classroom()) {
          untracked(() => void this.playAfterLogin());
        } else {
          void this.router.navigateByUrl(this.next(), { replaceUrl: true });
        }
      }
    });
  }

  private async playAfterLogin() {
    try {
      const { token, player } = await this.api.ownPlayerToken(this.t('ownPlayerTitle'));
      if (this.destroyRef.destroyed) return;
      await this.accounts.signIn(token, player, '/');
    } catch {
      // The session is valid even if player setup failed. Allow a retry from the account.
      if (!this.destroyRef.destroyed)
        await this.router.navigateByUrl('/account', { replaceUrl: true });
    }
  }

  protected here() {
    return this.router.url;
  }

  protected async signOut() {
    await this.grownUps.signOut();
    await this.router.navigateByUrl('/account/sign-in');
  }
}
