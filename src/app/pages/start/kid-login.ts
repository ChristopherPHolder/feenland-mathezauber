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
import { Avatar, Icon, PatternLock, startingAvatar } from '@feenland/ui';
import { normaliseUsername } from '../../core/accounts/login-card';
import {
  loginText,
  patternCount,
  patternDotNames,
  type LoginMessageKey,
} from '../../core/accounts/login-messages';
import { PATTERN_MIN_LENGTH, type Pattern } from '../../core/accounts/pattern-lock';
import { type BringOffer, PlayerAccounts } from '../../core/accounts/player-accounts';
import { LocaleService } from '../../core/locale';
import { safeNext } from '../../core/players/player-guard';
import { BringStars } from './bring-stars';
import { CardScanner, canScanCards } from './card-scanner';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

type Problem = 'missing' | 'short' | 'wrong' | 'locked' | 'offline' | 'failed' | null;

/** How long a wrong pattern stays on the grid, dotted and shaking, before it clears. */
const WRONG_MS = 700;

/**
 * Logging in (issues #514, #603). A child gives their username, typed or scanned from their
 * login card, then draws their pattern lock; a grown-up follows the link below to the grown-ups'
 * sign-in. Lifting the finger after four dots or more checks at once; dots tapped one by one
 * (or chosen with a keyboard) go with the Log in button. A wrong try shakes the line and clears
 * it; after five the server asks for a break, and the grid rests until it is over. `?username=`
 * (a login card's QR code, a classroom roster) goes straight to the pattern.
 */
@Component({
  selector: 'app-kid-login',
  imports: [AvatarPicturePipe, Avatar, BringStars, CardScanner, Icon, PatternLock, RouterLink],
  template: `<section class="login" aria-labelledby="login-title">
    <div class="top">
      @if (step() === 'bring') {
        <!-- Logged in already: the child answers the question to go on. -->
      } @else if (step() === 'pattern' && !fromCard()) {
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
      <form class="who" (submit)="toPattern($event)" novalidate>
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
      <div class="draw">
        <div class="hello">
          @if (rosterKid(); as kid) {
            <ui-avatar
              [spec]="kid.avatar ?? fallbackAvatar"
              [picture]="(kid.avatar ?? fallbackAvatar | avatarPicture)()"
            />
          }
          <div>
            <h1 id="login-title" tabindex="-1" #patternTitle>
              {{ rosterKid() ? t('patternHello', { name: rosterKid()!.name }) : t('patternTitle') }}
            </h1>
            <p class="who-am-i">
              <span>{{ username() }}</span>
              @if (!fromCard()) {
                <button type="button" class="link" (click)="otherUser()">{{ t('notYou') }}</button>
              }
            </p>
            <p class="help">{{ t('patternHelp') }}</p>
          </div>
        </div>
        <ui-pattern-lock
          [pattern]="pattern()"
          (patternChange)="changed($event)"
          [label]="t('patternFor', { username: username() })"
          [dotLabels]="dotNames()"
          [disabled]="busy() || problem() === 'locked'"
          [wrong]="shake()"
          (drawn)="drawn($event)"
        />
        <p class="feedback" role="alert">{{ problemText() }}</p>
        <p class="sr-only" role="status">{{ count() }}</p>
        <div class="actions">
          <button
            type="button"
            class="button secondary"
            [disabled]="!pattern().length || busy()"
            (click)="clear()"
          >
            {{ t('startAgain') }}
          </button>
          <button
            type="button"
            class="button primary"
            [disabled]="pattern().length < minLength || busy() || problem() === 'locked'"
            (click)="submit()"
          >
            {{ t('logIn') }}<ui-icon kind="arrow" />
          </button>
        </div>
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
  protected readonly minLength = PATTERN_MIN_LENGTH;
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
  protected readonly step = signal<'who' | 'pattern' | 'bring'>(
    this.username() ? 'pattern' : 'who',
  );
  /** A first login on a device with guests: whether to bring a guest's stars along. */
  protected readonly offer = signal<BringOffer | null>(null);
  protected readonly pattern = signal<Pattern>([]);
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
      case 'short':
        return this.t('patternShort');
      case 'wrong':
        return this.t('wrongPattern');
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
  protected readonly dotNames = computed(() => patternDotNames(this.i.locale()));
  protected readonly count = computed(() => patternCount(this.i.locale(), this.pattern().length));
  private readonly patternTitle = viewChild<ElementRef<HTMLElement>>('patternTitle');
  private readonly usernameInput = viewChild<ElementRef<HTMLInputElement>>('usernameInput');
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
    // The new step's heading or field gets the focus, so a screen reader follows along.
    effect(() => {
      if (this.step() === 'pattern') this.patternTitle()?.nativeElement.focus();
    });
  }

  protected t(key: LoginMessageKey, values: Record<string, string | number> = {}) {
    return loginText(this.i.locale(), key, values);
  }

  protected value(event: Event) {
    return (event.target as HTMLInputElement).value;
  }

  protected toPattern(event?: Event) {
    event?.preventDefault();
    const username = normaliseUsername(this.typed());
    if (!username) {
      this.problem.set('missing');
      this.usernameInput()?.nativeElement.focus();
      return;
    }
    this.username.set(username);
    this.problem.set(null);
    this.pattern.set([]);
    this.step.set('pattern');
  }

  protected scanned(username: string) {
    this.typed.set(username);
    this.toPattern();
  }

  protected otherUser() {
    this.problem.set(null);
    this.pattern.set([]);
    this.step.set('who');
  }

  protected changed(pattern: Pattern) {
    this.pattern.set(pattern);
    if (this.problem() === 'short' || this.problem() === 'wrong') this.problem.set(null);
    this.shake.set(false);
  }

  protected clear() {
    this.changed([]);
  }

  /** A finger lifted: four dots or more go straight to the check. */
  protected drawn(pattern: Pattern) {
    if (pattern.length < PATTERN_MIN_LENGTH) this.problem.set('short');
    else void this.submit();
  }

  protected async submit() {
    const pattern = this.pattern();
    if (this.busy() || this.problem() === 'locked' || pattern.length < PATTERN_MIN_LENGTH) return;
    this.problem.set(null);
    this.busy.set(true);
    const outcome = await this.accounts.logIn(this.username(), pattern, this.next());
    if (outcome.kind === 'ok') return; // The app restarts as this child.
    if (outcome.kind === 'bring') {
      this.offer.set(outcome.offer);
      this.step.set('bring');
      return;
    }
    this.busy.set(false);
    if (outcome.kind !== 'wrong') this.pattern.set([]);
    if (outcome.kind === 'locked') {
      this.lockedMinutes.set(Math.max(1, Math.ceil(outcome.seconds / 60)));
      this.problem.set('locked');
      this.later(() => this.problem.set(null), outcome.seconds * 1000);
      return;
    }
    this.problem.set(outcome.kind === 'error' ? 'failed' : outcome.kind);
    if (outcome.kind === 'wrong') {
      // The wrong line stays a moment, dotted and shaking, then clears for the next try.
      this.shake.set(true);
      this.later(() => {
        if (!this.shake()) return;
        this.shake.set(false);
        this.pattern.set([]);
      }, WRONG_MS);
    }
  }

  private later(work: () => void, ms: number) {
    this.timers.push(setTimeout(work, ms));
  }
}
