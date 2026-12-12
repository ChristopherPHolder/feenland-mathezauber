import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Avatar, Icon } from '@feenland/ui';
import { loginText, type LoginMessageKey } from '../../core/accounts/login-messages';
import { type BringOffer, PlayerAccounts } from '../../core/accounts/player-accounts';
import { LocaleService } from '../../core/locale';
import { defaultAvatar } from '../../core/players/player-colours';
import { parseAvatar } from '../../core/players/player-storage';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

/**
 * A child who just logged in for the first time on a device with guests, into an account with
 * no stars yet (issue #514): shown, not told. The guest's avatar with a star, an arrow, and the
 * child's avatar; yes brings the guest's saves into the account and the guest becomes this
 * child, no keeps both. With several guests the child first taps the one that is them.
 */
@Component({
  selector: 'app-bring-stars',
  imports: [AvatarPicturePipe, Avatar, Icon],
  template: `@if (guest(); as guest) {
      <h1 id="bring-title" tabindex="-1" #title>{{ t('bringTitle') }}</h1>
      <div class="move" role="group" aria-labelledby="bring-title">
        <figure>
          <span class="face">
            <ui-avatar
              [spec]="guest.avatar ?? fallback(guest.colour)"
              [picture]="(guest.avatar ?? fallback(guest.colour) | avatarPicture)()"
            />
            <span class="badge" aria-hidden="true"><ui-icon kind="star" /></span>
          </span>
          <figcaption>{{ t('bringFrom', { name: guest.name || t('earlierStars') }) }}</figcaption>
        </figure>
        <span class="arrow" aria-hidden="true"><ui-icon kind="arrow" /></span>
        <figure>
          <span class="face"
            ><ui-avatar
              [spec]="accountAvatar() ?? guest.avatar ?? fallback(guest.colour)"
              [picture]="
                (accountAvatar() ?? guest.avatar ?? fallback(guest.colour) | avatarPicture)()
              "
          /></span>
          <figcaption>{{ t('bringTo', { name: offer().player.name }) }}</figcaption>
        </figure>
      </div>
      <p class="feedback" role="alert">{{ problem() ? t(problem()!) : '' }}</p>
      <p class="sr-only" role="status">{{ busy() ? t('bringBusy') : '' }}</p>
      <div class="choices">
        <button
          type="button"
          class="button primary yes"
          [disabled]="busy()"
          (click)="bring(guest.id)"
        >
          <ui-icon kind="star" />{{ t('bringYes') }}
        </button>
        <button type="button" class="button secondary" [disabled]="busy()" (click)="skip()">
          {{ t('bringNo') }}
        </button>
      </div>
    } @else {
      <h1 id="bring-title" tabindex="-1" #title>{{ t('bringWhich') }}</h1>
      <ul class="guests">
        @for (candidate of offer().guests; track candidate.id) {
          <li>
            <button type="button" class="guest" (click)="picked.set(candidate.id)">
              <ui-avatar
                [spec]="candidate.avatar ?? fallback(candidate.colour)"
                [picture]="(candidate.avatar ?? fallback(candidate.colour) | avatarPicture)()"
              />
              <span>{{ candidate.name || t('earlierStars') }}</span>
            </button>
          </li>
        }
      </ul>
      <div class="choices">
        <button type="button" class="button secondary" [disabled]="busy()" (click)="skip()">
          {{ t('bringNone') }}
        </button>
      </div>
    }`,
  styles: `
    :host {
      display: block;
    }
    h1 {
      margin: 0 0 var(--space-large);
      font-size: clamp(28px, 4.4vw, 42px);
      line-height: 1.15;
      text-align: center;
    }
    h1:focus {
      outline: none;
    }
    .move {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-medium);
      align-items: center;
      justify-content: center;
      margin-bottom: var(--space-medium);
    }
    figure {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-small);
      max-width: 220px;
      margin: 0;
      text-align: center;
    }
    figcaption {
      font-size: 18px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .face {
      position: relative;
      display: block;
      width: clamp(110px, 24vw, 170px);
    }
    .face ui-avatar {
      display: block;
      width: 100%;
    }
    .badge {
      position: absolute;
      right: -4px;
      bottom: -4px;
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: var(--sun);
      box-shadow: var(--shadow-rest);
    }
    .badge ui-icon,
    .arrow ui-icon {
      width: 30px;
      height: 30px;
    }
    .arrow {
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: var(--paper);
    }
    .feedback {
      min-height: 1.5em;
      margin: 0 0 var(--space-small);
      color: var(--pink-deep);
      font-size: 18px;
      font-weight: 600;
      text-align: center;
    }
    .choices {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-medium);
      justify-content: center;
    }
    .yes {
      min-height: 72px;
      font-size: 21px;
    }
    .choices .button ui-icon {
      width: 26px;
      height: 26px;
      margin-right: 8px;
    }
    .guests {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 200px));
      gap: var(--space-medium);
      justify-content: center;
      margin: 0 0 var(--space-large);
      padding: 0;
      list-style: none;
    }
    .guest {
      display: flex;
      flex-direction: column;
      gap: var(--space-small);
      align-items: center;
      width: 100%;
      min-height: 160px;
      padding: var(--space-compact);
      border: 3px solid transparent;
      border-radius: var(--radius-surface);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
      color: var(--ink);
      font: inherit;
      font-size: 19px;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
    .guest:hover {
      border-color: var(--pink);
    }
    .guest:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    .guest ui-avatar {
      width: 100px;
    }
  `,
})
export class BringStars {
  readonly offer = input.required<BringOffer>();
  /** Where the app goes once the child plays. */
  readonly next = input('/');
  private readonly i = inject(LocaleService);
  private readonly accounts = inject(PlayerAccounts);
  protected readonly picked = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly problem = signal<'offline' | 'failed' | null>(null);
  protected readonly guest = computed(() => {
    const guests = this.offer().guests;
    const id = this.picked() ?? (guests.length === 1 ? guests[0]?.id : null);
    return guests.find((candidate) => candidate.id === id) ?? null;
  });
  protected readonly accountAvatar = computed(() => parseAvatar(this.offer().player.avatar));
  private readonly title = viewChild<ElementRef<HTMLElement>>('title');

  constructor() {
    // The question's heading takes the focus, so a screen reader starts there.
    afterNextRender(() => this.title()?.nativeElement.focus());
  }

  protected t(key: LoginMessageKey, values: Record<string, string | number> = {}) {
    return loginText(this.i.locale(), key, values);
  }

  protected fallback(colour: Parameters<typeof defaultAvatar>[0]) {
    return defaultAvatar(colour);
  }

  protected async bring(guestId: string) {
    this.busy.set(true);
    this.problem.set(null);
    const outcome = await this.accounts.bringGuest(this.offer(), guestId, this.next());
    if (outcome === 'ok') return; // The app restarts as this child, stars and all.
    this.busy.set(false);
    if (outcome === 'offline') this.problem.set('offline');
    else await this.skip();
  }

  /** Both stay: the child plays as their account, the guest keeps its own stars. */
  protected async skip() {
    this.busy.set(true);
    await this.accounts.signIn(this.offer().token, this.offer().player, this.next());
  }
}
