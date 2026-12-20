import { NgOptimizedImage } from '@angular/common';
import { Component, computed, ElementRef, inject, input, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  maxLength,
  FormRoot,
  minLength,
  required,
  type FieldTree,
} from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { GrownUps, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '../../core/accounts/grown-ups';
import { safeNext } from '../../core/players/player-guard';
import { accountTranslator, errorMessage } from './account-text';

interface Credentials {
  name: string;
  email: string;
  password: string;
}

/**
 * Sign up or sign in for grown-ups: email and a password of at least eight characters. The
 * fields carry the autocomplete hints password managers need, and errors show once a field
 * was left or the form was sent.
 */
@Component({
  selector: 'app-auth-form',
  imports: [FormField, FormRoot, NgOptimizedImage, RouterLink],
  template: `<div class="auth">
    <div class="auth-copy">
      <h1 id="auth-title">{{ t(signUp() ? 'signUpTitle' : 'signInTitle') }}</h1>
      <p class="lead">
        {{ continuing() ? t('signInToContinue') : t(signUp() ? 'signUpLead' : 'signInLead') }}
      </p>
      <form class="panel" [formRoot]="credentials" aria-labelledby="auth-title">
        @if (failure(); as failure) {
          <p class="alert" role="alert">{{ t(failure) }}</p>
        }
        @if (signUp()) {
          <div class="field">
            <label for="auth-name">{{ t('nameLabel') }}</label>
            <input
              id="auth-name"
              type="text"
              autocomplete="name"
              enterkeyhint="next"
              [formField]="credentials.name"
              [attr.aria-invalid]="shows(credentials.name) ? 'true' : null"
              [attr.aria-describedby]="shows(credentials.name) ? 'auth-name-error' : null"
            />
            @if (shows(credentials.name)) {
              <p class="error" id="auth-name-error">{{ t('nameRequired') }}</p>
            }
          </div>
        }
        <div class="field">
          <label for="auth-email">{{ t('emailLabel') }}</label>
          <input
            id="auth-email"
            type="email"
            autocomplete="username"
            spellcheck="false"
            enterkeyhint="next"
            [formField]="credentials.email"
            [attr.aria-invalid]="shows(credentials.email) ? 'true' : null"
            [attr.aria-describedby]="shows(credentials.email) ? 'auth-email-error' : null"
          />
          @if (shows(credentials.email)) {
            <p class="error" id="auth-email-error">
              {{ t(credentials.email().value().trim() ? 'emailInvalid' : 'emailRequired') }}
            </p>
          }
        </div>
        <div class="field">
          <label for="auth-password">{{ t('passwordLabel') }}</label>
          <input
            id="auth-password"
            [type]="reveal() ? 'text' : 'password'"
            [attr.autocomplete]="signUp() ? 'new-password' : 'current-password'"
            spellcheck="false"
            autocapitalize="off"
            enterkeyhint="done"
            [formField]="credentials.password"
            [attr.aria-invalid]="shows(credentials.password) ? 'true' : null"
            [attr.aria-describedby]="passwordHint() ? 'auth-password-help' : null"
          />
          @if (passwordHint(); as hint) {
            <p [class]="shows(credentials.password) ? 'error' : 'help'" id="auth-password-help">
              {{ hint }}
            </p>
          }
          <label class="reveal">
            <input type="checkbox" [checked]="reveal()" (change)="reveal.set(!reveal())" />
            {{ t('showPassword') }}
          </label>
        </div>
        <button
          type="submit"
          class="button primary"
          [attr.aria-disabled]="credentials().submitting() ? 'true' : null"
        >
          {{ t(signUp() ? 'signUpButton' : 'signInButton') }}
        </button>
      </form>
      <p class="switch">
        {{ t(signUp() ? 'haveAccount' : 'noAccount') }}
        <a
          class="text-link"
          [routerLink]="signUp() ? '/account/sign-in' : '/account/sign-up'"
          [queryParams]="nextQuery()"
          >{{ t(signUp() ? 'signInButton' : 'startCreateAccount') }}</a
        >
      </p>
    </div>
    <img
      class="auth-picture"
      ngSrc="/images/treasure-dragons.webp"
      width="1536"
      height="1024"
      alt=""
    />
  </div>`,
  styleUrl: './account.css',
  styles: `
    /* The form beside the Scoluna picture, so a wide screen looks finished; phones get the
       form alone. */
    .auth {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 0.8fr);
      gap: clamp(32px, 5vw, 64px);
      align-items: center;
    }
    .auth-picture {
      width: 100%;
      max-width: 420px;
      height: auto;
      justify-self: center;
      border-radius: 48% 48% 24px 24px;
      box-shadow: var(--shadow-rest);
    }
    @media (max-width: 699px) {
      .auth {
        grid-template-columns: minmax(0, 1fr);
      }
      .auth-picture {
        display: none;
      }
    }
    form {
      max-width: 520px;
    }
    .reveal {
      display: inline-flex;
      gap: var(--space-small);
      align-items: center;
      align-self: flex-start;
      min-height: 44px;
      font-weight: 400;
    }
    .reveal input {
      width: 22px;
      height: 22px;
      margin: 0;
      accent-color: var(--pink);
    }
    .switch {
      font-size: 17px;
    }
  `,
})
export class AuthForm {
  /** Sign up instead of sign in. */
  readonly signUp = input(false);
  /** Where to go once signed in; a page that needed a sign-in passes itself. */
  readonly next = input('/account');
  /** Shown in place of a page that needs a grown-up. */
  readonly continuing = input(false);

  protected readonly t = accountTranslator();
  private readonly grownUps = inject(GrownUps);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly reveal = signal(false);
  protected readonly failure = signal<ReturnType<typeof errorMessage> | null>(null);
  protected readonly nextQuery = computed(() =>
    safeNext(this.next()) === '/account' ? {} : { next: this.next() },
  );

  private readonly model = signal<Credentials>({ name: '', email: '', password: '' });
  protected readonly credentials = form(
    this.model,
    (path) => {
      required(path.name, { when: () => this.signUp() });
      maxLength(path.name, 60);
      required(path.email);
      email(path.email);
      required(path.password);
      minLength(path.password, MIN_PASSWORD_LENGTH);
      maxLength(path.password, MAX_PASSWORD_LENGTH);
    },
    {
      submission: {
        action: async () => {
          this.failure.set(null);
          const { name, email, password } = this.model();
          try {
            if (this.signUp()) await this.grownUps.signUp({ name, email, password });
            else await this.grownUps.signIn({ email, password });
            // AccountPage owns navigation, including starting the grown-up player.
          } catch (error) {
            this.failure.set(errorMessage(error));
          }
          return undefined;
        },
        onInvalid: () => this.focusFirstError(),
      },
    },
  );

  protected readonly passwordHint = computed(() => {
    const field = this.credentials.password();
    // The length rule only helps while choosing a password; signing in needs no hint.
    if (!this.shows(this.credentials.password)) {
      return this.signUp() ? this.t('passwordHelp', { n: MIN_PASSWORD_LENGTH }) : '';
    }
    return field.value()
      ? this.t('passwordShort', { n: MIN_PASSWORD_LENGTH })
      : this.t('passwordRequired');
  });

  protected shows(field: FieldTree<string>) {
    const state = field();
    return state.touched() && state.invalid();
  }

  private focusFirstError() {
    // After the next render, which marks the fields that need fixing.
    setTimeout(() =>
      this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    );
  }
}
