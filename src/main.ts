import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { bootAccounts } from './app/core/accounts/account-storage';
import { bootPlayers } from './app/core/players/player-storage';

// Before anything reads a save: put the saves of whoever plays now in place (issue #514).
bootPlayers(storage('localStorage'), storage('sessionStorage'), newId, Date.now());
// Then merge what a linked player's last pull brought from the server.
bootAccounts(storage('localStorage'), Date.now());

bootstrapApplication(App, appConfig).catch((err) => console.error(err));

function storage(area: 'localStorage' | 'sessionStorage'): Storage | undefined {
  try {
    return window[area];
  } catch {
    return undefined;
  }
}

function newId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
