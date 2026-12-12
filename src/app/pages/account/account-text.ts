import { inject } from '@angular/core';
import { accountText, type AccountMessageKey } from '../../core/accounts/account-messages';
import { AccountsError } from '../../core/accounts/accounts-http';
import { LocaleService } from '../../core/locale';

export type AccountTranslate = (
  key: AccountMessageKey,
  values?: Record<string, string | number>,
) => string;

/** The grown-up pages' strings in the app's language; call it in a field initializer. */
export function accountTranslator(): AccountTranslate {
  const locale = inject(LocaleService);
  return (key, values = {}) => accountText(locale.locale(), key, values);
}

/** What to tell a grown-up when a request failed. */
export function errorMessage(error: unknown): AccountMessageKey {
  if (!(error instanceof AccountsError)) return 'errGeneric';
  switch (error.code) {
    case 'offline':
      return 'errOffline';
    case 'accounts_unavailable':
      return 'errUnavailable';
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'errExists';
    case 'INVALID_EMAIL_OR_PASSWORD':
    case 'INVALID_PASSWORD':
    case 'INVALID_EMAIL':
      return 'errWrongLogin';
    case 'username_taken':
      return 'errUsernameTaken';
    case 'invalid_username':
      return 'errUsername';
    case 'invite_not_found':
      return 'errInvite';
    case 'owner_only':
      return 'errOwnerOnly';
    case 'not_found':
      return 'errNotFound';
    case 'id_taken':
      return 'errIdTaken';
  }
  if (error.status === 429) return 'errTooMany';
  if (error.status === 503) return 'errUnavailable';
  return 'errGeneric';
}

/** A date for grown-ups, such as "12 Dec 2026". */
export function shortDate(locale: string, iso: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));
}

export function shortTime(locale: string, iso: string): string {
  return new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(new Date(iso));
}
