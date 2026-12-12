import { DOCUMENT } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Avatar, Icon, LOGIN_PICTURES, LoginPicture, startingAvatar } from '@feenland/ui';
import { PICTURE_PASSWORD_LENGTH } from '../../core/accounts/accounts-api';
import { normaliseUsername } from '../../core/accounts/login-card';
import { loginText, type LoginMessageKey } from '../../core/accounts/login-messages';
import { type BringOffer, PlayerAccounts } from '../../core/accounts/player-accounts';
import { LocaleService } from '../../core/locale';
import { safeNext } from '../../core/players/player-guard';
import { BringStars } from './bring-stars';
import { CardScanner, canScanCards } from './card-scanner';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

type Problem = 'missing' | 'wrong' | 'locked' | 'offline' | 'failed' | null;

/**
 * Logging in (issue #514). A child gives their username, typed or scanned from their login
 * card, then their three pictures in order from the twelve; a grown-up follows the link below
 * to the grown-ups' sign-in. After the third picture it checks at once. A
 * wrong try clears the pictures with a gentle shake; after five the server asks for a break,
 * and the pictures rest until it is over. `?username=` (a login card's QR code, a classroom
 * roster) goes straight to the pictures.
 */
@Component({
  selector: 'app-kid-login',
  imports: [AvatarPicturePipe, Avatar, BringStars, CardScanner, Icon, LoginPicture, RouterLink],
  template: `<section class="login" aria-labelledby="login-title">
    <div class="top">
      @if (step() === 'bring') {
        <!-- Logged in already: the child answers the question to go on. -->
      } @else if (step() === 'pictures' && !fromCard()) {
        <button type="button" class="ui-pill" (click)="otherUser()">
          <ui-icon kind="back" /><span>{{ t('back') }}</span>
        </button>
      } @else {
        <a class="ui-pill" routerLink="/start" [queryParams]="nextQuery()"
          ><ui-icon kind="back" /><span>{{ t('back') }}</span></a
        >
      }
    </div>
    @if (step() === 'bring' && offer()) {
      <app-bring-stars [offer]="offer()!" [next]="next()" />
    } @else if (step() === 'who') {
      <h1 id="login-title">{{ t('loginTitle') }}</h1>
      <form class="who" (submit)="toPictures($event)" novalidate>
        <label for="login-username">{{ t('usernameLabel') }}</label>
        <input
          #usernameInput
          id="login-username"
          name="username"
          type="text"
          autocomplete="username"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint="next"
          required
          [value]="typed()"
          (input)="typed.set(value($event))"
          [attr.aria-invalid]="problem() === 'missing'"
          aria-describedby="login-username-help login-problem"
        />
        <p class="help" id="login-username-help">{{ t('usernameHelp') }}</p>
        <p class="problem" id="login-problem" role="alert">
          {{ problem() === 'missing' ? t('usernameMissing') : '' }}
        </p>
        <div class="actions">
          @if (scanning()) {
            <app-card-scanner
              [label]="t('scanCard')"
              [title]="t('scanTitle')"
              [closeLabel]="t('scanClose')"
              [noCamera]="t('scanNoCamera')"
              (scanned)="scanned($event)"
              (unavailable)="scanning.set(false)"
            />
          }
          <button type="submit" class="button primary">
            {{ t('next') }}<ui-icon kind="arrow" />
          </button>
        </div>
      </form>
      @if (!accounts.classroom()) {
        <a class="grown-up" routerLink="/account/sign-in">{{ t('grownUpLogIn') }}</a>
      }
    } @else {
      <div class="hello">
        @if (rosterKid(); as kid) {
          <ui-avatar
            [spec]="kid.avatar ?? fallbackAvatar"
            [picture]="(kid.avatar ?? fallbackAvatar | avatarPicture)()"
          />
        }
        <div>
          <h1 id="login-title" tabindex="-1" #picturesTitle>
            {{ rosterKid() ? t('picturesHello', { name: rosterKid()!.name }) : t('picturesTitle') }}
          </h1>
          <p class="who-am-i">
            <span>{{ username() }}</span>
            @if (!fromCard()) {
              <button type="button" class="link" (click)="otherUser()">{{ t('notYou') }}</button>
            }
          </p>
        </div>
      </div>
      <div class="tray">
        <ol
          class="slots"
          [class.is-shaking]="shake()"
          [attr.aria-label]="t('picturesFor', { username: username() })"
        >
          @for (slot of slots; track slot) {
            <li [class.is-filled]="chosen()[slot] !== undefined">
              @if (chosen()[slot] !== undefined) {
                <ui-login-picture
                  [picture]="pictures[chosen()[slot]!]!"
                  [label]="t(pictures[chosen()[slot]!]!)"
                />
              } @else {
                <span class="sr-only">{{ t('pictureSlot', { n: slot + 1 }) }}</span>
              }
            </li>
          }
        </ol>
        <button
          type="button"
          class="undo"
          [disabled]="!chosen().length || busy()"
          [attr.aria-label]="t('undo')"
          (click)="undo()"
        >
          <ui-icon kind="back" />
        </button>
      </div>
      <p class="feedback" role="alert">{{ problemText() }}</p>
      <p class="sr-only" role="status">{{ t('picturesChosen', { n: chosen().length }) }}</p>
      <div class="pad" role="group" aria-labelledby="login-title">
        @for (picture of pictures; track picture; let id = $index) {
          <button
            type="button"
            class="picture"
            [disabled]="busy() || problem() === 'locked'"
            [attr.aria-label]="t(picture)"
            (click)="pick(id)"
          >
            <ui-login-picture [picture]="picture" />
          </button>
        }
      </div>
    }
  </section>`,
  styleUrl: './kid-login.css',
})
export class KidLogin {
  protected readonly i = inject(LocaleService);
  protected readonly accounts = inject(PlayerAccounts);
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;
  protected readonly pictures = LOGIN_PICTURES;
  protected readonly slots = Array.from({ length: PICTURE_PASSWORD_LENGTH }, (_, n) => n);
  protected readonly fallbackAvatar = startingAvatar('girl');
  protected readonly next = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((query) => safeNext(query.get('next')))),
    { initialValue: '/' },
  );
  protected readonly nextQuery = computed(() => (this.next() === '/' ? {} : { next: this.next() }));

  /** The username came with the link (a card or the class list): no going back to typing it. */
  protected readonly fromCard = signal(!!normaliseUsername(this.query.get('username') ?? ''));
  protected readonly typed = signal(this.query.get('username') ?? '');
  protected readonly username = signal(normaliseUsername(this.typed()) ?? '');
  protected readonly step = signal<'who' | 'pictures' | 'bring'>(
    this.username() ? 'pictures' : 'who',
  );
  /** A first login on a device with guests: whether to bring a guest's stars along. */
  protected readonly offer = signal<BringOffer | null>(null);
  protected readonly chosen = signal<readonly number[]>([]);
  protected readonly busy = signal(false);
  protected readonly problem = signal<Problem>(null);
  protected readonly shake = signal(false);
  private readonly lockedMinutes = signal(0);
  protected readonly scanning = signal(canScanCards(this.view));
  protected readonly rosterKid = computed(
    () => this.accounts.classroom()?.kids.find((kid) => kid.username === this.username()) ?? null,
  );
  protected readonly problemText = computed(() => {
    switch (this.problem()) {
      case 'wrong':
        return this.t('wrongPictures');
      case 'locked':
        return this.lockedMinutes() === 1
          ? this.t('lockedMinute')
          : this.t('lockedMinutes', { n: this.lockedMinutes() });
      case 'offline':
        return this.t('offline');
      case 'failed':
        return this.t('failed');
      default:
        return '';
    }
  });
  private readonly picturesTitle = viewChild<ElementRef<HTMLElement>>('picturesTitle');
  private readonly usernameInput = viewChild<ElementRef<HTMLInputElement>>('usernameInput');
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
    // The new step's heading or field gets the focus, so a screen reader follows along.
    effect(() => {
      if (this.step() === 'pictures') this.picturesTitle()?.nativeElement.focus();
    });
  }

  protected t(key: LoginMessageKey, values: Record<string, string | number> = {}) {
    return loginText(this.i.locale(), key, values);
  }

  protected value(event: Event) {
    return (event.target as HTMLInputElement).value;
  }

  protected toPictures(event?: Event) {
    event?.preventDefault();
    const username = normaliseUsername(this.typed());
    if (!username) {
      this.problem.set('missing');
      this.usernameInput()?.nativeElement.focus();
      return;
    }
    this.username.set(username);
    this.problem.set(null);
    this.chosen.set([]);
    this.step.set('pictures');
  }

  protected scanned(username: string) {
    this.typed.set(username);
    this.toPictures();
  }

  protected otherUser() {
    this.problem.set(null);
    this.chosen.set([]);
    this.step.set('who');
  }

  protected undo() {
    this.chosen.update((chosen) => chosen.slice(0, -1));
  }

  protected async pick(id: number) {
    if (this.busy() || this.problem() === 'locked') return;
    if (this.problem() !== null) this.problem.set(null);
    const chosen = [...this.chosen(), id].slice(0, PICTURE_PASSWORD_LENGTH);
    this.chosen.set(chosen);
    if (chosen.length < PICTURE_PASSWORD_LENGTH) return;
    this.busy.set(true);
    const outcome = await this.accounts.logIn(this.username(), chosen, this.next());
    if (outcome.kind === 'ok') return; // The app restarts as this child.
    if (outcome.kind === 'bring') {
      this.offer.set(outcome.offer);
      this.step.set('bring');
      return;
    }
    this.busy.set(false);
    this.chosen.set([]);
    if (outcome.kind === 'locked') {
      this.lockedMinutes.set(Math.max(1, Math.ceil(outcome.seconds / 60)));
      this.problem.set('locked');
      this.later(() => this.problem.set(null), outcome.seconds * 1000);
      return;
    }
    this.problem.set(outcome.kind === 'error' ? 'failed' : outcome.kind);
    if (outcome.kind === 'wrong') {
      this.shake.set(true);
      this.later(() => this.shake.set(false), 600);
    }
  }

  private later(work: () => void, ms: number) {
    this.timers.push(setTimeout(work, ms));
  }
}
