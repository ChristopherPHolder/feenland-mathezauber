# Players

Issue #514. A device holds several players; whoever plays has their saves in the usual
`feenland.*` keys, so no game knows players exist.

- **Start screen** (`/start`, `pages/start`): the first time it offers _Play as a guest_ and a
  small _Just try it_; once players exist it asks _Who's playing?_. The player guard
  (`core/players/player-guard.ts`) sends every other page there until someone is chosen, then
  continues to the page that was asked for (`?next=`). The grown-up pages (`/account`, see
  `accounts.md`) and the privacy page open without a player.
- **Making a player** (`/start/new`): name, age, girl or boy, favourite colour, avatar
  (`ui-avatar-builder`). **My player** (`/start/me`) changes them and removes a player.
- **Saves move at start-up** (`core/players/player-storage.ts`, called from `main.ts` before
  Angular boots): a switch packs the current player's keys into `feenland.player.<id>` and
  unpacks the next player's. Device keys stay put: the registry `feenland.players`, language,
  calm motion, the statistics switch, the drum calibration and playtest switches. A switch
  restarts the app, so every store reads the new player's save from scratch.
- **Background id**: each player gets a random id when created (`crypto.randomUUID`); it stays
  theirs and is the id an account will keep when the guest is upgraded. It is never the
  anonymous statistics id.
- **Older saves**: a device with saves but no registry becomes one guest player, who is asked
  for a name and avatar (`/start/new?setup=1`); nothing is lost.
- **Just try it** plays as `trial`: its saves live in the keys while it lasts and are wiped when
  the child picks a player or closes the tab (a session-storage mark). Finish cards show the
  stars as not kept.
