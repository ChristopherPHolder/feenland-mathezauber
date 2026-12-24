import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { startLocale } from './app/core/locale';
import { loadMessages } from './app/core/messages';
import { reloadFresh } from './app/core/stale-build';
import { bootPlayers, hasAccounts } from './app/core/players/player-storage';

// Before anything reads a save: put the saves of whoever plays now in place (issue #514).
bootPlayers(storage('localStorage'), storage('sessionStorage'), newId, Date.now());

// Then, on a device where someone logged in, merge what their last pull brought from the server.
// Guests never download that code.
const local = storage('localStorage');
const accountsReady = hasAccounts(local)
  ? import('./app/core/accounts/account-storage')
      .then(({ bootAccounts }) => bootAccounts(local, Date.now()))
      .catch(() => undefined)
  : Promise.resolve();

// The words of the child's language come in a file of their own; nothing can show before them.
void accountsReady
  .then(messagesReady)
  .then(() => bootstrapApplication(App, appConfig))
  .catch((err) => console.error(err));

async function messagesReady() {
  const locale = startLocale(window);
  try {
    await loadMessages(locale);
  } catch (error) {
    // The file is gone when a deploy lands between the page and its words: open the new build.
    reloadFresh(document, Date.now());
    throw error;
  }
}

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
