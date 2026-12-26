# Players

Issue #514. A device holds several players; whoever plays has their saves in the usual
`feenland.*` keys, so no game knows players exist.

- **Start screen** (`/start`, `pages/start`): the first time it offers three ways in, _Log in_,
  _Create an account_ and _Play as a guest_, plus a small _Just try it_; once players exist it
  asks _Who's playing?_. The player guard
  (`core/players/player-guard.ts`) sends every other page there until someone is chosen, then
  continues to the page that was asked for (`?next=`). The grown-up pages (`/account`, see
  `accounts.md`) and the privacy page open without a player.
- **Making a player** (`/start/new`): name, age, girl or boy, favourite colour, avatar (the
  avatar creator, `pages/start/avatar-creator`). **My player** (`/start/me`) changes them and removes a player.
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
  the camera where the browser has it; typing everywhere else), then their **pattern lock**
  (`ui-pattern-lock`, issue #603): a line drawn through at least four of nine dots. Lifting the
  finger sends the login; dots tapped one by one (a keyboard, a switch, a screen reader) go
  with _Log in_, and a live region counts the dots. A wrong try leaves the line dotted and
  shaking a moment, then clears it with "Not quite! Try again."; a lockout (`429`) shows a
  short break with the minutes and rests the grid until it is over. No connection says so and
  keeps the child where they are.
- **Changing the pattern.** On My player a child with an account draws the pattern they have
  now, a new one, and the new one again (`change-pattern.ts`, `OwnPattern`, `PATCH
  /api/players/me` with `pattern: { current, next }`). A wrong current pattern counts towards
  the lockout and starts the three steps over.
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
  again (with a fresh pattern lock, since the first was never shown) instead of made twice.
  An id the grown-up cannot see is `taken`, and nothing changes.
- **A child's first login on a device with guests** (`logIn` answers `bring`): only when this
  account is not on the device yet, the account has no saves (`GET /api/players/me/saves`), and
  a guest with a name and saves is here. The child sees the guest's avatar with a star, an
  arrow and their own avatar: _Yes, bring my stars_ uploads that guest's saves to the account,
  the account's player takes the guest's place (`Players.adoptGuest`: same saves or bundle, same
  spot in the list; the guest's look when the account has none) and the app restarts as them.
  With several guests the child first taps the one that is them, or _None of these_. _No,
  thanks_ keeps both. An account that already has progress is never offered this and never
  overwritten: the child simply logs in and the guest stays. Offline, nothing changes.

### Saves sync

Only linked players sync; guests and the trial never do.

- **Push.** Every save of the playing player (`isSyncedKey`: never device keys, and never
  `feenland.this-device.*`, which a player keeps for one device only, like the birthday in the
  Calendar House) is compared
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

`levelCompletion` (shared) is the one way a game reports a finished round, and
`src/app/play-history.spec.ts` checks that every game uses it. It gives `PlayHistory` the level, the
game (from the catalog), when the round started (the completion's creation or `reset()`), how long
it took, the stars and how many tasks were right (`correct`) or not (`mistakes`) **on the first
try**. A task counts once, however many wrong taps it took, and tasks a round brings back do not
count again. `recordPlay()` records without touching stars or progress: a lost castle battle or
duel (0 stars), a castle campaign wave, a Magic Walls set. Rounds from before December 2026 may
have 0 for both counts; that means "not counted", never "all wrong".

Every round goes two ways:

- into the **play log** on the device (`core/play-log.ts`, `feenland.play-log.v1`: the last 300
  rounds), for guests too. It is an ordinary save, so a linked player's log syncs;
- for linked players also into their device key (at most 300 waiting), from where it goes out with
  the next push as `POST /api/players/me/events`; the server counts a resent round once.

It is not the anonymous usage statistics and never shares an id with them.

### Skill report

`skillReport` (`core/skills/`, issue #620) turns those rounds into what a child can do, is getting
there with and finds tricky, per skill: the maths ones, and memory (Pack My Suitcase).

- `skillOf(level)` maps every level of the catalog to one skill (`skills.ts`; `lesson-skills.ts` for
  the school book). The spec fails for a level without one, so a new level needs a skill.
- It counts the last 30 days. From 10 tasks on it judges by the share right on the first try: 80 %
  can do, 55 % getting there, below that tricky. With fewer tasks it goes by the best stars on at
  least two levels, and otherwise says it is too early.
- A tricky skill links to its played level that went worst.
- Below it, the map (`skill-map.ts`, issue #872) shows every skill in six areas with how it is
  going, including the ones never tried, and one level per area to try next: the skill schools
  teach first among the untried ones about as hard as what the child manages (`childYear`), at its
  easiest level. A new skill needs a place in `SKILL_AREAS`; the spec fails without one.
- Grown-ups see it per kid under `/account/groups/:group/overview`, and for the player on this
  device, guests included and without signing in, under `/account/progress` (linked from the
  player page and Settings).

### A signed-in grown-up's family

While a grown-up is signed in on the device (Better Auth cookie), `FamilyPlayers`
(`core/accounts/family-players.ts`, #602) loads their groups and their own player. "Who's
playing?" then also shows every child of their **families** (not classrooms) who is not a player
on the device yet, marked "In your family", and it replaces the welcome screen when the device has
no players. One tap asks for a token (`POST /api/kids/:id/token`, or `/api/me/player/token` for
the grown-up) and signs that player in as above, with no login. A family child whose token on the
device is gone is signed in the same way instead of being sent to the kid login. The account home
lists the same players under "Who plays on this device?".

### Classroom devices

A device a grown-up set up for a class (see accounts.md, "Classroom devices in the app") keeps
`feenland.device.classroom`: the device token and the last class list. "Who's playing?" then
shows the class: a child taps their face, then draws their pattern. Just try it and new guests are
not offered there. Each child who logs in becomes a player on the device as above.

## The hero

Phase 2 of #514: the player is the hero of the Fairy Market and rides in the Unicorn Race, where
Lumi used to be, and defends the fairy castle in place of its painted fairy (#541). With no player (specs, a page opened before the registry exists) the hero is
the starting fairy (`LUMI_AVATAR`, `startingAvatar('girl')`), under the name the text gives
her.

- **The avatar** (`AvatarSpec` in `@feenland/ui`, `packages/ui/src/avatar/spec.ts`) is a child
  who looks like the player: a **fairy** with wings, who flies, or a **dragon rider** with their
  baby dragon, who rides a little cloud with the dragon beside them. The avatar creator lets a
  child pick girl or boy, skin, eyes, hair and its colour, freckles, glasses, clothes, a cape,
  something to hold, a hat, and the wings or the dragon and their colours. It is a small JSON
  spec (`v: 2`), never an image; `readAvatar` reads any stored one, turning a first-version
  creature avatar (fairy, unicorn, dragon or otter in two colours) into a child and filling in
  parts an older save lacks. `ui-avatar` draws it flat (a head-and-shoulders portrait, or a
  `picture` such as a render of the 3D model); `defaultAvatar(colour, kind)` dresses the
  starting fairy or rider in a favourite colour.
- **`Hero`** (`core/players/hero.ts`, `@Service`) gives the hero as signals: `name` (null in a
  trial or when blank), `gender`, `words` (both, for text), `avatar` (the player's avatar, a
  default one in their colour, or `LUMI_AVATAR`) and `kind`. `storedHeroLook(storage)` reads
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
- **In 3D** the avatar is a rigged, animated child (`Person` in
  `shared/three/hero/person/person.ts`) put together from the avatar kit
  (`public/models/avatar/kit.glb`, fetched once by `avatarKit()` in
  `shared/three/hero/rig/avatar-kit.ts`; see `scripts/avatar-kit/README.md` for its sources and
  how it is built). The kit's parts all fit one skeleton and are coloured through a palette
  texture, so the spec's hair, top, legs and hat pick parts and its colours repaint one small
  texture. The face (eyes, brows, mouth), wings, wand, lantern and the smaller hats are made in
  code on top. `Person.base` picks the loop underneath (idle, walk, fly, sit), `blend` lays
  gestures over it by weight and `once` plays a clip through. See [3D worlds](three.md) for
  the lighting and the inspector.
- **In a world** `shared/three/hero` wraps that person: `buildHero(kit, spec)` gives a rig (`root`, `body`, `head`, `hold` for a basket, `gesture()`,
  `animate(t, calm, lively)`, `sit()`, `dispose()`, `tip(out)` for where a spell leaves the
  wand's star or the hand, `loaded` once the person is there) wearing everything the spec says. A fairy
  flies on her wings; a rider rides a little cloud with their baby dragon beside them.
  Shapes come from the kit and are shared, so a world with two heroes builds them once and
  frees them with its kit; `dispose()` frees what the kit does not own (the baby dragon), so a
  world calls it when it replaces or drops the hero. Until the kit has arrived the hero is
  empty; it appears by itself when the fetch ends. The market, room and castle worlds take the
  look from their frame (`hero: AvatarSpec`) and rebuild the model only when it changes; the
  race and castle loading scenes read it from storage with `storedHeroLook`.
- **Gestures, not limbs.** A world says what the hero does with
  `gesture({ carry, reach, wave, cheer, shrug, cast, speed })`: carry the basket, reach for the
  till, wave, cheer, shrug after a slip, cast a spell (the kit's spell clip), travel.
- **Olli** the otter keeps the market's shop. (`buildOlli(kit, 'badger')` can still make Olli
  the badger.)
- **The race**: `buildRider(kit, spec, RIDER_SCALE)` sits the hero on the player's pony
  (`Pony.saddle`), without the cloud or the baby dragon; they hold the mane while running and
  wave both arms after the finish. The race loader reads the look with `storedHeroLook`. The
  pony keeps the name the child gave it in the stable (Lumi by default), so the race's text is about the pony, not the hero.
