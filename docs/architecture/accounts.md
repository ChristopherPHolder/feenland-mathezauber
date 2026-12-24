# Accounts API

The server half of players and accounts (issue #514, phases 3 and 4): grown-up accounts,
families and classrooms, children's profiles with usernames and pattern locks, device
sign-in, save sync, play history and overviews. It runs in the app's Worker
(`src/worker/index.ts`) on the D1 database `fun-math-accounts` (EU jurisdiction).

```
Grown-up (Better Auth user) ── owner / co-owner ──► play_group (family | classroom)
   └─ own adult player (plays along, never counted)        └─ group_member ──► player (child)
                                                                                 ├─ player_token (hashed)
                                                                                 ├─ save_doc (key → value, rev)
                                                                                 └─ play_event
play_group ──► device_token (classroom device: reads the roster only)
```

## Principles

- **Children are not Better Auth users.** They never have an email address or a typed password.
  A child signs in with a username and a pattern lock, a pairing code, or because a
  grown-up signed them in on a device. Each of those hands out a **player token** for exactly
  one profile.
- **Tokens** are 32 random bytes, base64url (43 characters), sent as
  `Authorization: Bearer <token>`. The database keeps only their SHA-256 hash. They do not
  expire; they are revoked on logout, by a grown-up (per device), or with the profile.
- **Grown-ups reach a child only through a group they own or co-own.** Anything else is a 404,
  so an id from another family reveals nothing. The one exception is the site's owner, whose
  people admin is kept apart from this API ([admin.md](admin.md)).
- **Collect as little as possible.** Sessions keep no IP address or user agent (a Better Auth
  database hook drops them). Pairing-code lockouts key on a SHA-256 of the client IP, never the
  IP itself. Better Auth's own sign-in rate limits use the IP as a short-lived key.
- The statistics id from `docs/analytics.md` is never a player id and is never linked to one.

## Code

| File (`src/worker/accounts/`)              | Holds                                                               |
| ------------------------------------------ | ------------------------------------------------------------------- |
| `router.ts`                                | The route table, who may call each route, JSON errors               |
| `context.ts`                               | Request context, the three guards (grown-up, player, device)        |
| `auth.ts`                                  | The Better Auth configuration                                       |
| `*-handlers.ts`                            | Endpoints: groups, kids, me (own player, account), players          |
| `*-db.ts`                                  | All SQL: players, groups, access (tokens, codes, lockout), sync     |
| `players.ts`                               | Multi-table player operations: views, new children, issuing tokens  |
| `validation.ts`                            | Pure request validation; every limit is a named constant            |
| `tokens.ts`, `patterns.ts`, `usernames.ts` | Pure: tokens and hashes, pattern locks, usernames                   |
| `testing/`                                 | node:sqlite D1 stand-in and the spec harness (not in the app build) |

`src/app/core/accounts/accounts-api.ts` is shared with the app: the avatar
parts (the same lists as `AvatarSpec` in `@feenland/ui`; `accounts-api.spec.ts` keeps them
equal), colours, and the `Kid`, `Player` and `SaveDoc` shapes. Offer exactly those choices; the
Worker validates against the same lists. `src/app/core/accounts/pattern-lock.ts` is shared too:
the pattern lock's rules (what a pattern is, the dot a move jumps, a random pattern).

## Data model

`migrations/0001_accounts.sql` creates Better Auth's tables (`user`, `session`, `account`,
`verification`, `rateLimit`) and these. Times are epoch milliseconds in the database and ISO
8601 strings in the API.

| Table           | Key                   | Notes                                                                                                                       |
| --------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `player`        | `id`                  | `kind` child or adult; adults have `owner_user_id`, children a unique `username`. `save_rev` is the last save revision.     |
| `play_group`    | `id`                  | `kind` family or classroom, `name` 1–40                                                                                     |
| `group_owner`   | `group_id, user_id`   | `role` owner or co-owner                                                                                                    |
| `group_member`  | `group_id, player_id` | A child can be in several groups                                                                                            |
| `player_token`  | `hash`                | Public `id` for revoking; `kind` player (pattern login) or device (grown-up or code); `label`, `last_used_at`, `revoked_at` |
| `device_token`  | `id`                  | Classroom device for one group; `hash` unique                                                                               |
| `pairing_code`  | `code`                | 6 digits, 10 minutes, single use                                                                                            |
| `group_invite`  | `code`                | 10 characters, 7 days, single use                                                                                           |
| `save_doc`      | `player_id, key`      | `value` text ≤ 256 kB or NULL (removed), `rev`                                                                              |
| `play_event`    | `id`                  | Unique on `(player_id, started_at, game, level)`, so a resent round counts once                                             |
| `login_attempt` | `key`                 | `user:<username>` or `code:<ip hash>`: failures and `locked_until`                                                          |

Foreign keys cascade: deleting a player deletes its tokens, codes, saves and play history;
deleting a group deletes its memberships, owners, invites and devices.

### Pattern locks

Since issue #603 a child logs in with a **pattern lock**, as on an Android phone: a 3 × 3 grid
of dots numbered 0–8 row by row,

```
0 1 2
3 4 5
6 7 8
```

and a pattern is the dots drawn through, in order: 4 to 9 different dots, such as `[4, 0, 8, 5]`.
A straight move over a dot not used yet takes that dot on the way (0 → 2 is `0, 1, 2`; 0 → 8 is
`0, 4, 8`), so `[0, 2, …]` is not a pattern (`isPattern` in `pattern-lock.ts`); a move over a
dot already used, or a knight's move such as 0 → 5, takes nothing. Tapping dots one by one
builds the same pattern as drawing through them.

The server draws a random four-dot pattern (`randomPattern`, 1,624 drawable ones) when a child
is created or reset and returns it **only in that response**, for the login card. It is stored
in `player.picture_hash` (named for the picture passwords before #603) as
`pbkdf2-sha256$<iterations>$<salt>$<hash>` (WebCrypto PBKDF2-SHA-256, 20,000 iterations,
16-byte salt) of the text `pattern:4-0-8-5`. The `pattern:` prefix means the hash of an old
picture password can never match a pattern: those simply stopped working (no child had used
one yet), and a grown-up makes a new pattern on the child's page.

With so few patterns the hash alone cannot protect a child: the **lockout** does. Five failed
tries for a username lock it for 15 minutes (`429 { "error": "locked", "retryAfter": <s> }`
plus a `Retry-After` header), even for the right pattern. An unknown username fails and locks
the same way, so usernames cannot be probed. A grown-up's reset lifts the lock. Pairing codes
lock the same way per client network.

### Usernames

A creature word and three digits (`otter-427`), unique, drawn when a child is created. A
grown-up may change one to any free `^[a-z]+-[0-9]{2,4}$` (≤ 30 characters).

## Conventions

- Bodies are JSON (`Content-Type: application/json`, else 415) up to 64 kB (saves: 1 MB), else 413.
- Errors are `{ "error": "<code>" }`, sometimes with details (`id`, `field`, `retryAfter`).
  Validation errors are 400 and name the field: `invalid_name`, `invalid_age`, `invalid_avatar`…
- Requests that change something and carry an `Origin` header must come from the app's own
  origin (403 `cross_origin`). No response carries `Access-Control-Allow-Origin`, and all are
  `Cache-Control: no-store`.
- Unknown body fields are ignored, never stored.
- 401 `sign_in_required` (no grown-up session), `token_required` / `invalid_token` (bearer).
  503 `accounts_unavailable` until `BETTER_AUTH_SECRET` is set.

Types used below: **Kid** and **Player** are in `accounts-api.ts`.

```jsonc
// Kid
{ "id": "…uuid", "name": "Mia", "username": "otter-427", "age": 7, "gender": "girl",
  "colour": "pink", "readAloud": true, "birthMonth": 5, "classYear": 2,
  "avatar": { "v": 2, "kind": "fairy", "figure": "girl", "skin": "#f7d0b4", "hair": "braid", … },
  "createdAt": "2026-12-07T09:00:00.000Z", "lastPlayedAt": null }
// Player = Kid + kind and groups
{ …Kid, "kind": "child", "groups": [{ "id": "…", "kind": "classroom", "name": "Class 2b" }] }
```

Profile fields: `name` 1–30 characters; `age` 4–11; `gender` `girl` | `boy` | null; `colour`
one of `red orange yellow green turquoise blue purple pink` | null; `readAloud` boolean;
`birthMonth` 1–12; `classYear` 1–4; `avatar` (≤ 1 kB) or null: the child the player made,
`{ v: 2, kind: fairy|rider, figure: girl|boy, hair, glasses, top, bottom, shoes, cape, held,
hat, wings, dragon, freckles, gear }` with every part from its list in `accounts-api.ts` and
the colours (`skin`, `eyes`, `hairColour`, `topColour`, `bottomColour`, `shoesColour`,
`capeColour`, `wingColour`, `dragonColour`) as `#rrggbb`, stored lower case. A client a little
older may leave out `cape`, `capeColour`, `gear` and `held` (no cape, the top's colour, no
gear, empty hands). A first-version avatar from a client that is not updated (`{ creature:
fairy|unicorn|dragon|otter, body, accent, hat: none|flower|crown|wizard|bow|cap|star }`) is
still accepted and stored as given; clients read either version with `readAvatar`.

## Grown-up endpoints (Better Auth session cookie)

### Better Auth: `/api/auth/*`

Email and password, at least 8 characters, no email verification yet (no email sender). The
app uses Better Auth's client or plain `fetch` with cookies:

```http
POST /api/auth/sign-up/email   { "name": "Anna", "email": "anna@example.com", "password": "…" }
POST /api/auth/sign-in/email   { "email": "anna@example.com", "password": "…" }
POST /api/auth/sign-out
GET  /api/auth/get-session     → { "session": {…}, "user": { "id", "name", "email", … } } | null
```

Passkeys and email sign-in links come later as Better Auth plugins in `auth.ts` (`plugins`),
once the app has its own domain and an email sender; the rest of the API does not change.

### Groups

| Method and path                       | Body                                   | Response                                                                                     |
| ------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------- |
| `GET /api/groups`                     |                                        | `{ groups: [{ id, kind, name, role, createdAt, kids: Kid[] }] }`                             |
| `POST /api/groups`                    | `{ kind, name }`                       | 201 group (as above, `role: "owner"`, `kids: []`)                                            |
| `GET /api/groups/:id`                 |                                        | group + `owners: [{ name, role }]` + `devices: [{ id, label, createdAt, lastUsedAt }]`       |
| `PATCH /api/groups/:id`               | `{ name }`                             | group                                                                                        |
| `DELETE /api/groups/:id`              |                                        | 204. Owner only (403 `owner_only`). Deletes the kids in no other group, with all their data. |
| `POST /api/groups/:id/kids`           | `{ kids: [...] }`                      | 201 `{ kids: [{ ...Kid, pattern: [a, b, c, d] }] }`                                          |
| `POST /api/groups/:id/invites`        |                                        | `{ code, expiresAt }` (7 days, single use)                                                   |
| `POST /api/invites/:code`             |                                        | the group, now with `role: "co-owner"`; 404 `invite_not_found`                               |
| `POST /api/groups/:id/device`         | `{ label? }`                           | `{ id, deviceToken, group: { id, name } }`                                                   |
| `DELETE /api/devices/:id`             |                                        | 204                                                                                          |
| `GET /api/groups/:id/overview?days=7` |                                        | see below                                                                                    |
| `GET /api/groups/:id/practice`        |                                        | `{ kids: [{ id, name, picks: [{ level, until, played }] }] }`, see below                     |
| `PUT /api/groups/:id/practice`        | `{ kids: { <kid id>: [<level id>] } }` | the same; up to 6 levels per kid, a kid not named keeps theirs                               |

Owners and co-owners may do everything except delete the group. Adding kids takes 1–40 per
call (a pasted class list):

```jsonc
POST /api/groups/:id/kids
{ "kids": [
  { "name": "Mia", "age": 7, "gender": "girl", "classYear": 2 },
  { "id": "0b6f4f3e-5d1a-4c1e-9e2b-6a7d8c9e0f12", "name": "Leo" }   // upgrading a guest
] }
→ 201 { "kids": [{ "id": "…", "name": "Mia", "username": "otter-427", …, "pattern": [4, 0, 8, 5] }, …] }
```

`id` is optional. A UUID that is not in use becomes the player's id, so a guest from a device
keeps its background id and its saves upload under it. An id in use is
`409 { "error": "id_taken", "id": "…" }` and nothing is created.

**Practise this week** (issue #637). A grown-up's picks are one of the child's synced saves,
`feenland.picks.v1` (`{ version: 1, picks: [{ level, by: <group id>, at: <ms> }] }`,
`src/app/core/accounts/practice-picks.ts`). The Worker writes it (`practice-handlers.ts`), so
picks need no table of their own, reach every device with the next pull and are part of the
export; the app only reads it. Each group sees and changes its own picks only. A pick ends seven
days after it was made, and one that stays when the list changes keeps its day. `played` means a
round of that level in the play history since then.

The overview counts only the group's **children** (a grown-up's own player is never in a group):

```jsonc
GET /api/groups/:id/overview?days=7          // days 1–90, default 7
{ "from": "…", "to": "…", "days": 7,
  "kids": [{ "id": "…", "name": "Mia", "avatar": {…},
             "seconds": 240, "rounds": 3, "stars": 5,       // stars: sum of each level's best
             "levels": [{ "game": "bakery", "level": "bakery-2", "rounds": 2, "seconds": 120,
                          "correct": 18, "mistakes": 1, "bestStars": 3,
                          "lastPlayedAt": "…" }] }] }      // most recent first
```

Every child of the group is listed, also with no rounds in the window. With `&stars=1` each kid also
has `savedStars`, the best stars per level from their saved progress (`{ "bakery-2": 3 }`), whenever
they were won. The skill report uses them where the history has no counted answers.

### Kids

| Method and path                        | Body                                                                       | Response                                                                                    |
| -------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `PATCH /api/kids/:id`                  | `{ name?, username?, age?, gender?, classYear?, birthMonth?, readAloud? }` | Kid; 409 `username_taken`                                                                   |
| `DELETE /api/kids/:id`                 |                                                                            | 204: leaves all of this grown-up's groups; deleted with all data if in no group             |
| `POST /api/kids/:id/detach`            |                                                                            | 204: leaves this grown-up's groups; never deleted, saves and login card stay (#610)         |
| `POST /api/kids/:id/pattern`           |                                                                            | `{ pattern: [a, b, c, d] }`: a new random pattern lock, lifts a lockout                     |
| `GET /api/kids/:id/export`             |                                                                            | `{ format: "feenland-player", version: 1, exportedAt, player, saves: SaveDoc[], events }`   |
| `POST /api/kids/:id/token`             | `{ label? }`                                                               | `{ token, player }`: signs the kid in on this device                                        |
| `GET /api/kids/:id/tokens`             |                                                                            | `{ tokens: [{ id, kind, label, createdAt, lastUsedAt }] }`                                  |
| `DELETE /api/kids/:id/tokens/:tokenId` |                                                                            | 204: signs that device out                                                                  |
| `POST /api/kids/:id/pairing`           |                                                                            | `{ code: "123456", expiresAt }` (10 minutes, single use, while the maker still has the kid) |

### The grown-up's own player and the account

| Method and path             | Body         | Response                                                           |
| --------------------------- | ------------ | ------------------------------------------------------------------ |
| `GET /api/me/player`        |              | Player (`kind: "adult"`, `username: null`), made on the first call |
| `POST /api/me/player/token` | `{ label? }` | `{ token, player }` to play along on this device                   |
| `DELETE /api/account`       |              | 204, clears the session cookie                                     |

Deleting an account deletes the grown-up, their sessions, their own player, and every group
they own. A group that has a co-owner is **passed to the longest-standing co-owner** instead
of deleted, so a second parent or co-teacher keeps it. Deleted groups take the children who
are in no other group with them.

## Player endpoints (Bearer player token)

```jsonc
POST /api/players/login  { "username": "otter-427", "pattern": [4, 0, 8, 5], "label": "iPad 3" }
                     or  { "code": "123456", "label": "Mia's tablet" }
→ 200 { "token": "…43 chars…", "player": Player }
→ 401 { "error": "wrong_login" } | { "error": "wrong_code" }
→ 429 { "error": "locked", "retryAfter": 900 }
```

| Method and path                         | Body                                                            | Response                        |
| --------------------------------------- | --------------------------------------------------------------- | ------------------------------- |
| `POST /api/players/logout`              |                                                                 | 204, revokes this token         |
| `GET /api/players/me`                   |                                                                 | Player                          |
| `PATCH /api/players/me`                 | `{ avatar?, colour?, readAloud?, pattern?: { current, next } }` | Player                          |
| `GET /api/players/me/saves?since=<rev>` |                                                                 | `{ docs: SaveDoc[], rev }`      |
| `PUT /api/players/me/saves`             | `{ docs: [{ key, value }] }`                                    | `{ rev, docs: [{ key, rev }] }` |
| `POST /api/players/me/events`           | `{ events: [...] }`                                             | 204                             |

`PATCH /api/players/me` changes only what a child owns. `name`, `username`, `age`, `gender`,
`classYear` and `birthMonth` are refused with `403 { "error": "grown_up_only", "field": … }`.
Changing the pattern lock needs the current one (`403 wrong_pattern`, counted towards the
lockout); a pattern that is not one (too short, a dot twice, a jumped dot) is
`400 invalid_pattern`, in a login too.

### Sync

```jsonc
PUT /api/players/me/saves
{ "docs": [{ "key": "feenland.bakery.v1", "value": "{\"stars\":3}" },
           { "key": "feenland.room", "value": null }] }          // null: the key was removed
→ { "rev": 7, "docs": [{ "key": "feenland.bakery.v1", "rev": 7 }, { "key": "feenland.room", "rev": 7 }] }

GET /api/players/me/saves?since=5
→ { "docs": [{ "key": "feenland.room", "value": null, "rev": 7, "updatedAt": "…" }], "rev": 7 }
```

- `value` is the **text** local storage holds (a string), or `null` for a removed key. Anything
  else is 400 `invalid_value`.
- Keys match `^feenland\.[a-zA-Z0-9._-]{1,80}$`. At most 200 docs per push, 256 kB per value,
  1 MB per body, 500 keys per player (413 `too_many_keys`).
- Each push takes the player's next revision, and every key it writes gets that revision, in
  one transaction. Pull with the last `rev` you saw as `since`; omit it to get everything.
- Last write wins per key. The client merges (union, highest value) before it pushes.

### Play history

```jsonc
POST /api/players/me/events
{ "events": [{ "game": "bakery", "level": "bakery-2", "startedAt": "2026-12-07T08:59:00Z",
               "seconds": 60, "correct": 9, "mistakes": 1, "stars": 2 }] }
→ 204
```

Up to 100 events per call. `startedAt` is an ISO string or epoch milliseconds, from 2025 up to
a day ahead. `game` matches `^[a-z0-9][a-z0-9-]{0,39}$`, `level` `^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$`;
`seconds` ≤ 6 h, `correct` and `mistakes` ≤ 10,000, `stars` 0–3. A round sent twice (same
player, game, level and `startedAt`) is stored once. The player's `lastPlayedAt` moves to the
latest round's end.

## Classroom device endpoint (Bearer device token)

```jsonc
GET /api/devices/roster
→ { "group": { "id": "…", "name": "Class 2b" },
    "kids": [{ "id": "…", "name": "Mia", "username": "otter-427", "avatar": {…} }] }
```

A device token reads only this. A kid then signs in with `POST /api/players/login` (username
from the roster plus their pattern) and gets their own player token.

## The grown-up pages (client)

Parents and teachers manage everything under `/account` (`src/app/pages/account`). The pages
share one route shell (`account-routes.ts`, `account-route.ts`); their code loads together in
its `@defer` block, and `data.account` names the page. The player guard lets `/account*` open
with nobody playing, and the app header hides the game nav there, as on the start screens.

| Route                                      | Page                                                                         |
| ------------------------------------------ | ---------------------------------------------------------------------------- |
| `/account/sign-up`, `/account/sign-in`     | Email and password (8–128 characters), Signal Forms, autofill hints          |
| `/account`                                 | Families and classrooms, join by invite code, own player, delete account     |
| `/account/new?kind=family\|classroom`      | Make a group, then on to adding kids                                         |
| `/account/keep`                            | Keep guests' progress: pick guests and a group (or make one), see cards      |
| `/account/invite/:code`                    | Accept a co-owner invite (the link the group page shows)                     |
| `/account/groups/:group`                   | Kids, invite a co-owner, classroom devices, delete the group                 |
| `/account/groups/:group/add`               | One kid with optional details, or (classroom) a pasted list of names         |
| `/account/groups/:group/kids/:kid`         | Change details, new pattern lock, pairing code, devices, export              |
| `/account/groups/:group/cards`             | Printable login cards (`?new=<id>,<id>` for just the kids added)             |
| `/account/groups/:group/overview`          | Progress table (7, 30 or 90 days), skill report and levels per kid           |
| `/account/groups/:group/practice?kid=<id>` | Practise this week: pick levels for one kid or everyone, see who played them |
| `/account/progress`                        | Skill report of the player on this device; needs no sign-in                  |

Every other page (except `/account/progress`) shows the sign-in form in its place until a grown-up is signed in, then
carries on.

- **Session**: `core/accounts/grown-ups.ts` (`GrownUps`) calls Better Auth's REST endpoints with
  `fetch` and `credentials: 'same-origin'`; `status()` is `unknown` until the first
  `get-session` answers. It never stores anything: the cookie is HTTP-only.
- **API client**: `core/accounts/grown-up-api.ts` (`GrownUpApi`) is a thin typed client for the
  grown-up routes above; `accounts-http.ts` turns every failure into an `AccountsError`
  (`status`, the server's `code`, `retryAfter`), with status 0 and `offline` without a network.
- **Login cards**: the QR code carries `loginCardUrl(origin, username)` (see "The app's side"
  below), never a token, so a lost card opens only the pattern step, which the lockout
  protects. `qrDrawing` (`core/accounts/qr-drawing.ts`, kept apart so the kid log-in does not
  load `uqr`) draws it as one SVG path; the pattern is `app-pattern-picture`, a `ui-pattern-lock`
  in `display` mode: the line with each dot numbered in order, the first one dark so a child
  knows where to begin, and the pattern in words for screen readers. Patterns are only ever in
  the responses that make them (adding a kid, a reset), so the pages keep them in memory
  (`FreshPatterns`) until the tab closes; any other card offers to make a new one. The cards
  have print CSS (two per row, cut lines, no app header).
- **Playing on this device**: "Play along on this device" (own player,
  `POST /api/me/player/token`) and "Let Mia play on this device" (`POST /api/kids/:id/token`)
  hand the token to `PlayerAccounts.signIn`, which restarts the app as that player.
- **Keeping guests' progress** (`keep-progress.ts`, `/account/keep?players=<id>,<id>&group=<id>`):
  the guests on this device (`GuestUpgrade.guests`; a guest without a name is shown but waits)
  and the grown-up's groups or _A new family_ / _A new classroom_. Each guest goes through
  `GuestUpgrade.upgrade` in turn (players.md, "Keeping a guest's progress everywhere"); the
  page then shows each one's username and pattern lock (kept in `FreshPatterns`), _Print
  login cards_ (`cards?new=`) and _Back to playing_, which restarts the app so the sync starts.
  A failure names the guest, changes nothing for it, and _Try again_ retries only those. Reached
  from My player, the "Who's playing?" hint, the home page's _Already playing on this device_, a
  group's _Add players from this device_, and right after making a group when guests are here.
- **Classroom devices**: "Use this device for Class 2b" makes a device token and passes it to
  `PlayerAccounts.pairDevice`, the same check `/start/device` runs; "Stop using this device"
  forgets it on this device only (the device's sign-in stays in the list to sign out).
- **Entry points**: the welcome screen offers _Log in_, _Create an account_ and _Play as a
  guest_ (plus a small _Just try it_); the log-in page links grown-ups to `/account/sign-in`;
  "Who's playing?" links to `/account`; the header has a grown-ups button beside the player
  chip (hidden on phones, where the chip leads to "Who's playing?"). Those few strings are in
  `core/accounts/grown-up-entry-messages.ts`, so the pages' own strings
  (`account-messages.ts`) stay out of the first download.
- **Specs**: `pages/account/account.spec.ts` drives the pages through the router with `fetch`
  mocked (`core/accounts/testing-fetch.ts`).

## The app's side

The player side of the app (kid login, sync, play history, classroom devices) is described in
[players.md](players.md), "Accounts on the device". What other screens need from it:

- **Signing a child in** with a token from anywhere (`POST /api/kids/:id/token`,
  `POST /api/me/player/token`, an upgraded guest): `PlayerAccounts.signIn(token, player, next)`
  in `src/app/core/accounts/player-accounts.ts`. It makes the server player a player on the
  device under the same id, keeps the token in that player's device key, pulls their saves and
  restarts the app as them at `next`. A guest whose id the server took (`id` in
  `POST /api/groups/:id/kids`) keeps its saves, which then upload.
- **Login cards.** The QR code holds `loginCardUrl(origin, username)` from
  `src/app/core/accounts/login-card.ts`: `https://<app>/start/login?username=otter-427`. The app's
  scanner reads it (or a bare username), and a phone's own camera opens the same page with the
  username filled in. The pattern is drawn by `ui-pattern-lock` from `@feenland/ui`, which keeps
  its own copy of the jumped-dot rule (the design system cannot import the app); a spec checks
  it against `pattern-lock.ts`.
- **Classroom devices in the app.** After `POST /api/groups/:id/device`, send the device to
  `/start/device#token=<deviceToken>` (a link, or a QR code of that URL). The fragment never
  reaches a server or a referrer; `?token=` works too. The page checks the token with
  `GET /api/devices/roster`, keeps it in the device key `feenland.device.classroom`, removes it
  from the address and history, and from then on "Who's playing?" lists the class. A 401 on a
  later roster fetch forgets the device; `/start/device` also lets a grown-up stop using the
  device for the class.

## Running it

```sh
# The secret (once per environment; any 32+ random bytes)
openssl rand -base64 32 | npx wrangler secret put BETTER_AUTH_SECRET

# Migrations: local for development, remote after review
npx wrangler d1 migrations apply fun-math-accounts --local
npx wrangler d1 migrations apply fun-math-accounts --remote

# Local development: put BETTER_AUTH_SECRET=<random> in .dev.vars (git-ignored), then
npm run dev
```

A new migration is a new numbered file in `migrations/` (`0002_….sql`); never edit one that has
been applied. When a Better Auth plugin adds tables or columns (passkeys, magic links), generate
them with `getMigrations` from `better-auth/db/migration` against a scratch database and copy
the SQL into the new migration.

## Tests

The specs (`src/worker/accounts/*.spec.ts`) run the real handlers and the real Better Auth
against real SQLite: `testing/sqlite-d1.ts` is a D1 stand-in over `node:sqlite` with every
migration applied, which refuses the values D1 refuses. `testing/harness.ts` signs grown-ups up
through the Worker and calls the API with a clock the spec can move (lockouts, expiries).
