# Players

Issue #514. A device holds several players; whoever plays has their saves in the usual
`feenland.*` keys, so no game knows players exist.

- **Start screen** (`/start`, `pages/start`): the first time it offers three ways in, _Log in_,
  _Create an account_ and _Play as a guest_, plus a small _Just try it_; once players exist it
  asks _Who's playing?_. The player guard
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
- **Older saves**: a device with saves but no registry becomes one unnamed guest
  (`Players.unclaimed`). It never forces a name form: the welcome screen still offers its three
  ways in, its guest button turns into _Keep playing as a guest_ (`/start/new?setup=1`, which
  names it and plays on with its saves), and a child who logs in instead is offered to bring
  those stars along. Nothing is lost.
- **Just try it** plays as `trial`: its saves live in the keys while it lasts and are wiped when
  the child picks a player or closes the tab (a session-storage mark). Finish cards show the
  stars as not kept.

## Accounts on the device

A child who logs in (`/start/login`) becomes a player on the device like any other, so the games
still know nothing about accounts. Code: `core/accounts` (`player-accounts.ts`, `saves-sync.ts`,
`play-history.ts`, `account-storage.ts`); screens: `pages/start` (`kid-login.ts`,
`class-device.ts`, and the log in and log out parts of `start.ts` and `my-player.ts`). The server
side is [accounts.md](accounts.md).

- **Log in.** A username, typed or scanned from the login card's QR code (`BarcodeDetector` with
  the camera where the browser has it; typing everywhere else), then three of the twelve
  pictures in order (`ui-login-picture`). The third picture sends the login. A wrong try clears
  the pictures with a shake and "Not quite! Try again."; a lockout (`429`) shows a short break
  with the minutes and rests the pictures until it is over. No connection says so and keeps
  the child where they are.
- **Same id everywhere.** The logged-in player's id on the device is their id on the server.
  A guest upgraded later (`POST /api/groups/:id/kids` with `id`) keeps its background id, so
  nothing moves: `PlayerAccounts.signIn(token, player)` links the player in place and their
  saves upload.
- **The link.** `PlayerProfile.account` holds `{ playerId, username, kind, tokenKey }`. The
  registry is version 2 since this; a version 1 registry reads as version 2 with no player
  linked and is written back as version 2. A start never overwrites a registry of a later
  version. If an older tab writes the registry without the link, the next start mends it from
  the token's key.
- **Where the token lives.** In a per-player **device key**, `feenland.device.account.<id>`,
  never in the player's saves. Device keys never move into a bundle and never sync, and only
  the playing player's key is ever read, so a token cannot reach another player, the trial or
  the server's saves. Removing or logging out a player deletes their key. The same key keeps
  the player's sync state (below). Chosen over keeping the token inside the bundle because the
  bundle is exactly what the sync uploads.
- **Log out** (My player) sends what is left, revokes the token (`POST /api/players/logout`)
  and **removes the local copy**: the saves are on the server, and a shared tablet should not
  keep a child's player for anyone to tap. Logging in again brings everything back. Without a
  connection logging out waits ("Some stars still need to be sent"), so no star is lost. A
  token the server stopped accepting (a grown-up signed the device out) keeps the player and
  their unsent changes and asks them to log in again.
- **My player** for a linked child shows the username and changes only their look (avatar and
  colour, also sent with `PATCH /api/players/me`); a grown-up changes name, age and the rest.

### Keeping a guest's progress everywhere

Every guest's progress lives on the device, and none of it is ever lost on the way into an
account: the guest **becomes** the account's player, under its own background id. Code:
`core/accounts/guest-upgrade.ts` (`GuestUpgrade`), `guest-saves.ts`, `bringGuest` in
`player-accounts.ts`; screens: the _Keep my progress everywhere_ panel in My player, a small
_Keep my stars everywhere_ link in "Who's playing?" (the playing guest only, never a pop-up),
`/account/keep` (accounts.md) and `pages/start/bring-stars.ts`.

- **Who may go.** Guests only (`guestsOf`): never the trial, never a linked player. A guest from
  older saves who has no name yet (`setUp: false`) names themselves first (`needsName`). Not on a
  classroom device.
- **A grown-up keeps a guest's progress** (`GuestUpgrade.upgrade(guestId, groupId)`):
  `POST /api/groups/:id/kids` with the guest's `id`, name, look and the details the server takes
  (age only 4–11), then `POST /api/kids/:id/token`, then `PlayerAccounts.linkHere`: the token goes
  into the guest's device key and the same player gets its account link, keeping its id, place
  and saves. Then every save goes up at once (`uploadSaves`: from the live keys while the guest
  plays, else from its bundle, in pushes the server takes) and the record notes what the server
  has, so the first sync sends nothing twice and never takes the empty server as newer. A save
  that did not make it stays a change and goes with the next sync.
- **Safe to fail.** Nothing on the device changes until the server has the kid and a token, so
  going offline midway leaves the guest as it was. Trying again after the server made the kid
  gets `409 id_taken`; when that id is in one of the grown-up's own groups the kid is picked up
  again (with a fresh picture password, since the first was never shown) instead of made twice.
  An id the grown-up cannot see is `taken`, and nothing changes.
- **A child's first login on a device with guests** (`logIn` answers `bring`): only when this
  account is not on the device yet, the account has no saves (`GET /api/players/me/saves`), and
  a guest with a name and saves is here. The child sees the guest's creature with a star, an
  arrow and their own creature: _Yes, bring my stars_ uploads that guest's saves to the account,
  the account's player takes the guest's place (`Players.adoptGuest`: same saves or bundle, same
  spot in the list; the guest's look when the account has none) and the app restarts as them.
  With several guests the child first taps the one that is them, or _None of these_. _No,
  thanks_ keeps both. An account that already has progress is never offered this and never
  overwritten: the child simply logs in and the guest stays. Offline, nothing changes.

### Saves sync

Only linked players sync; guests and the trial never do.

- **Push.** Every save of the playing player (`isPlayerKey`, never device keys) is compared
  with a fingerprint of what the server last accepted; a differing save is a change, noted with
  the time it was first seen in that form. Changes go out with `PUT /api/players/me/saves`
  (values are the stored strings; a removed save is `null`) four seconds after a `saved()`
  write, when the page hides or closes (`keepalive`), when the connection comes back, and once a
  minute for saves written outside `saved()`. A failed push stays queued and retries quietly
  (30 s, doubling to 10 minutes).
- **Pull.** On log in and when switching to a linked player (the start screen waits up to five
  seconds, "Getting Mia's stars…"), and once per visit for the playing player. A pull never
  writes into the running app, whose stores read their saves once: it lands in the player's
  inbox, and the next start merges it before Angular boots (`bootAccounts` in `main.ts`).
- **Merge.** Per save, the newer wins: the server's value replaces the device's unless the
  device changed that save later and has not sent it yet. So a first pull into an empty player
  takes everything from the server, and a save the server does not have is uploaded. No union
  of progress yet: two devices changing the same save offline keep the later one.

### Play history

`levelCompletion` (shared) gives every recorded round to `PlayHistory`: level, game (from the
catalog), when the round started (the completion's creation or `reset()`), how long it took and
the stars, plus `correct` and `mistakes` where a game passes them in its outcome (none does yet,
so they are 0). Linked players queue it in their device key (at most 300 waiting) and it goes out
with the next push as `POST /api/players/me/events`; the server counts a resent round once. It
is not the anonymous usage statistics and never shares an id with them.

### Classroom devices

A device a grown-up set up for a class (see accounts.md, "Classroom devices in the app") keeps
`feenland.device.classroom`: the device token and the last class list. "Who's playing?" then
shows the class: a child taps their face, then their pictures. Just try it and new guests are
not offered there. Each child who logs in becomes a player on the device as above.

## The hero

Phase 2 of #514: the player is the hero of the Fairy Market and rides in the Unicorn Race, where
Lumi used to be. With no player (specs, a page opened before the registry exists) the hero is
Lumi again: the fairy in mint and gold, under the name the text gives her.

- **`Hero`** (`core/players/hero.ts`, `@Service`) gives the hero as signals: `name` (null in a
  trial or when blank), `gender`, `words` (both, for text), `avatar` (the player's avatar, a
  default one in their colour, or `LUMI_AVATAR`) and `creature`. `storedHeroLook(storage)` reads
  the same look straight from storage for code that runs before Angular, such as loader scenes.
- **Hero lines** (`core/players/hero-words.ts`): a message about the hero is one string with two
  forms, `heroLine(named, you)`. The named form says `{name}` and picks gendered words with
  `{girl word|boy word}`; the you form talks to the child (you, du, tú, tu). A trial has no
  name, so it always gets the you form; a player who did not say girl or boy gets the named form
  only for lines without a `{…|…}` choice, so the game never guesses. German possessives use
  "von {name}" so names ending in s or x stay right. `LocaleService.messages` and each market
  text function (`marketText(locale, hero, key)` and friends) tell the lines with
  `heroTable`/`heroText`; `heroLineProblems` checks every table in the specs. The market's
  read-aloud says the same words, so it says the player's name.
- **In 2D** the market's shop, the room's flat picture and the piggy bank draw the hero with
  `ui-avatar`.
- **In 3D** `shared/three/hero` builds the avatar as a creature from a world's `Kit`
  (`shared/three/toy-kit.ts`): `buildHero(kit, spec)` gives a fairy (Lumi's model in the
  player's colours: dress = body, hair and wing tint = accent), a unicorn, a dragon or an otter,
  all with the same rig (`root`, `body`, `head`, `hold` for a basket, `gesture()`,
  `animate(t, calm, lively)`, `sit()`) and any of the avatar hats. Fairies and dragons fly; the
  unicorn and the otter ride a little cloud. Shapes are baked per look and shared, so a world
  with two heroes builds them once and frees them with its kit. The market and room worlds take
  the look from their frame (`hero: AvatarSpec`) and rebuild the model only when it changes.
- **Gestures, not limbs.** A world says what the hero does with
  `gesture({ carry, reach, wave, cheer, shrug, speed })` and each creature does it its own way
  (#524). The fairy, dragon and otter use their arms: the otter holds its paws up at its chest
  and the dragon its claws forward when they rest. The unicorn is a real little horse on four
  legs, built from the race pony's shape (`shared/three/horse`: the lofted body, neck and head,
  `buildFace`, and the skinned legs with their stride solver), at `UNICORN_SCALE`: it carries the
  basket on a saddle blanket on its back, trots when `speed` says it travels, lifts and paws a
  forehoof to wave, noses toward the till to reach and rears for a cheer. `fourLegged` tells a
  world to show its side: the market stands it side-on a step further along the counter, the
  room turns it right round to trot where it goes.
- **No second otter.** Olli the otter keeps the market's shop, but when the hero is an otter
  the keeper is Olli the badger (`buildOlli(kit, 'badger')`, and the flat shop's drawing).
- **The race**: `buildRider(kit, spec, RIDER_SCALE)` sits the hero on the player's pony
  (`Pony.saddle`); it holds the mane while running and waves both arms after the finish. A
  unicorn lies on the saddle with its legs folded and tosses its head for the cheer. The
  race loader reads the look with `storedHeroLook`. The pony keeps the name the child gave it in
  the stable (Lumi by default), so the race's text is about the pony, not the hero.
