# Players

Issue #514. A device holds several players; whoever plays has their saves in the usual
`feenland.*` keys, so no game knows players exist.

- **Start screen** (`/start`, `pages/start`): the first time it offers _Play as a guest_ and a
  small _Just try it_; once players exist it asks _Who's playing?_. The player guard
  (`core/players/player-guard.ts`) sends every other page there until someone is chosen, then
  continues to the page that was asked for (`?next=`).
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
  all with the same rig (`root`, `body`, `head`, shoulder and hip pivots, `hold` for a basket,
  `animate(t, calm, lively)`, `sit()`) and any of the avatar hats. Fairies and dragons fly; the
  unicorn and the otter ride a little cloud. Shapes are baked per look and shared, so a world
  with two heroes builds them once and frees them with its kit. The market and room worlds take
  the look from their frame (`hero: AvatarSpec`) and rebuild the model only when it changes.
- **The race**: `buildRider(kit, spec, RIDER_SCALE)` sits the hero on the player's pony
  (`Pony.saddle`); it holds the mane while running and waves both arms after the finish. The
  race loader reads the look with `storedHeroLook`. The pony keeps the name the child gave it in
  the stable (Lumi by default), so the race's text is about the pony, not the hero.
