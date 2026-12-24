# Navigation and the games hub

Scoluna has one rule for getting around: **every game and every level is open, all the time**. Nothing is locked behind progress, no route guard checks mastery, and no screen asks a child to "unlock" anything. Progress only decorates what is already playable: stars, best scores and the "Your next step" badge.

## Screens

| Route                   | Screen            | What it does                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`                     | Home              | Hero with **Today's adventure**, an **All games** button, one card per game with its own Play button and an "All levels" link, and the cumulative journey counts.                                                                                                                                                                                |
| `/today`                | Today's adventure | Three stops picked for this child and the story they lead to (see [Today's adventure](#todays-adventure)); `/today?page=<number>` reads a page.                                                                                                                                                                                                  |
| `/sky`                  | Starry sky        | One star per fact to know by heart, in four skies (+ − × ÷). A star turns to gold once its sum was right on several days. Home links to it; see [facts](facts.md).                                                                                                                                                                               |
| `/games`                | Games map         | A 3D archipelago with one island per game (see [The games map](#the-games-map)); `/games?game=<chapter-id>` is that game's level map. The same games can be shown as a list, one section per game and one card per level. Either way a chapter id (`#compare-crocodile`) or a level id (`#crocodile-3`) as the fragment lands on the right spot. |
| `/book`                 | School book       | The Zahlenreise 2 school book, chapter by chapter (the hub's page with only the book; the hub leaves it out). Games opened from it lead back to it and on to its next card; see `docs/schoolbook.md`.                                                                                                                                            |
| `/adventure/<level-id>` | A game            | The game itself. Each game opens with the shared game header (see below).                                                                                                                                                                                                                                                                        |
| `/complete/<level-id>`  | Completion        | Shown only after a game recorded a real result; today only the fairy castle links here, as its campaign finale. Offers Next adventure, Play again, All games and Home.                                                                                                                                                                           |
| `/settings`             | Settings          | Language and notes. Its back link returns to the screen it was opened from.                                                                                                                                                                                                                                                                      |

## How a level ends

Every game ends a level on its own finish card (its score tiles, keepsakes and the way on). The moment that card appears, the winnings open over it by themselves: `app-level-winnings` (`src/app/shared/level-winnings.ts`) reads the result the game just recorded through `levelCompletion` and shows `ui-winnings-dialog` with the stars won and not won and the awards (Adventure completed, Mastery earned, the game's chapter award, sums that just turned to gold). Continue closes it and puts focus back on the card. A game adds it with one line inside its finish card, `<app-level-winnings [levelId]="levelId()" />`; it stays shut when the round could not be saved. Magic Walls has its own full-screen star celebration instead.

The shared site header (Home · Games · School book · Dragons · Settings gear) is shown on every screen except inside a game. Game routes declare `data: { focusedGame: true }` in `app.routes.ts`, and the shell reads that flag from the activated route instead of matching URLs.

Hiding the header must not move the page. The header, `<main>` and the footer share one grid (`app-root` in `src/styles.css`), and `<main>` starts in the header's own row as a subgrid, with the page placed in the row below. When a game takes the whole screen, only the new page moves up into the header's place, and new content does not count as a layout shift. Before, `<main>` itself moved up by the header's height on every tap into a game, a layout shift of about 0.1 (#401). `scripts/verify-route-handover.cjs` checks it against a production build.

### Old links

The earlier world map and its drill-down (`/worlds`, `/worlds/:id`, `/worlds/:worldId/chapters/:chapterId`) are gone. Those URLs redirect to the hub: a world link lands on that world's first game, a chapter link on that chapter's section. Bookmarks keep working and nothing has to be re-learned.

## Today's adventure

`/today` (`src/app/pages/today`, issue #618) answers "what shall I play?": a trail of three islands, each one level of a different game, and at its end the island with the story. Finishing all three finds one page of a picture story with the child's own avatar in it: first "The sleeping moon", then "The little cloud", 24 pages each. A finished story can be read again from the trail. To add a story, append it to `STORIES` in `src/app/core/adventure/story-length.ts` and write its pages next to `little-cloud.ts`; the store counts pages through all the stories, so nobody loses one.

- **The plan** (`core/adventure/plan-adventure.ts`) is pure: a warm-up the child can already do, something new, and another go at a level without three stars. When a level would bring back three or more tricky facts that are due ([facts](facts.md)), it takes that third place, though never two days running in the same game. Where one of those is missing, a fitting level takes its place. `level-years.ts` says how hard each game is in school years; a **new game needs its row there** (a spec fails without it). The child's age says where to start, and three levels done well move it on. Games of the last days rest.
- **The day.** `AdventureStore` keeps the same stops all day (`feenland.adventure.v1`, a save like any other). It never counts days in a row, nothing runs out, and a day without playing only leaves the next page waiting. Please keep it that way: no streaks.
- **Picked for you** (issue #637). Levels a grown-up picked (`core/adventure/picks.ts`, `/account/groups/:group/practice`) take the second and third stop, never the first, so a day is never only what somebody else chose. They also find their way onto a trail that is there already, as long as its stops are not played. When the day is done, the panel offers up to two more. After a week a pick is gone, played or not: nothing is ever overdue and no counter asks for it.
- **How a stop is done.** The finish card's `app-level-winnings` tells the store, so a stop also counts when the level was opened from somewhere else. For a stop its button says "On with the adventure" and leads back to the trail, or straight to the new page after the last one. A game opened from the school book follows the book instead.
- **The pictures** (`story-world.ts`) are 3D dioramas built from the map's landmarks, described in `story.ts` beside the words in all four languages. Without WebGL the emblem of the place shows instead.

## The games map

`/games` opens a map (`src/app/pages/games/map`, issue #612): every game is an island with its own landmark, and the School book and the dragons have an island too. A tap picks an island, and the panel (at the bottom, or at the right side on wide screens) says what it is and offers Play and its levels. "All levels", or a second tap on the island, dives into the game's level map: one island per topic, a stone per level with its number and stars, and a treasure at the end of the path. The player's own avatar flies to whatever is picked.

- **Nothing needs dragging.** Drag, flick, pinch, mouse wheel and the + and − buttons move the map; the arrows beside Play walk through every island or level without touching it.
- **The buttons are real.** The 3D world (`map-world.ts` in `src/app/shared/archipelago`, shared with Today's adventure) only draws. `MapView` is the camera without Three.js: the world copies it and the page places its buttons with the same numbers, so names, stones and stars are DOM text that a screen reader, a keyboard and AXE can use. A button that gets the keyboard focus is flown into view.
- **The address.** Opening a level map is a navigation, so the browser's back button climbs out of it. Picking an island or a stone only rewrites the current address, so coming back from a game lands on the same spot.
- **The list** (`games.ts`) is one tap away for anyone who prefers it, is remembered per device (`GamesViewChoice`), and shows wherever WebGL is missing. `/book` always uses it. Both draw the same `GameCards`.
- **A new game** appears on the map by itself, on a free island at the front with a signpost. In `src/app/shared/archipelago`, give it its place in `world-layout.ts`, its ground and what stands about there in `climates.ts`, and its scene in `scenes/`; `layouts.spec.ts` fails until it has all three.
- **An island is its game's own world, not an object on a lawn** (issue #641). A scene fills the island: its people and buildings from the game, painted ground (`patch`, `band`), and props from `props.ts`. No two islands share a ground or a set of props, and a child should be able to name the game with the label covered. The hero stands at the front left and the name lies over the front, so what tells the game apart stands behind that. The same scene is used on the level map, on today's trail and in the story pictures, which look from lower down.
- **Cost.** Each island is one mesh and the shadows are drawn once per map, so a frame stays light on an old tablet. Calm motion stops the water, the boat, the clouds and every flight.

## Topics inside a game

Each game's levels are grouped into topics (`Level.group` in the catalog, a message key such as `castleAdding` or `crocTimes`). The list shows them as a row of tabs (`role="tablist"`) above the level cards:

- The selected topic is the one holding the recommended level, else the first topic with an unplayed level, else the first topic. Tapping a tab changes it; arrow keys, Home and End move along the row and select as they go.
- Every topic's cards are rendered. Unselected panels are `hidden="until-found"`, so find-in-page still finds them and opens their tab (`beforematch`).
- A link to a level (`/games#crocodile-7`) opens that level's topic first, so the card it lands on is visible.
- Levels are listed easiest first. Level ids never change: new levels got new ids (`crocodile-8`, `practice-30-12`, wall level 5 …) and were slotted into the order, so the number on a card is its position, not its id.

Magic walls keeps its own list (`levels` in `number-wall.ts`, each with a `group` in its rules); the hub turns it into cards the same way.

## Inside a game

Every game shows `GameHeader` (`src/app/shared/game-header.ts`) above its menu:

- **All games** on the left, a link to `/games` with the game's own anchor, so leaving a game puts the child back on the card they came from. A game opened from the school book shows **School book** there instead and returns to the book's card.
- The game title, with an optional detail line (the crocodile shows "Level 3 of 6 · Add first, then compare").
- An optional sound toggle on the right. Games whose sound lives in a pause menu (the castle) leave it out.

Switching levels never requires leaving the game:

- **The Hungry Crocodile** has a level strip 1–14 on its intro (two rows of seven on a phone); the current level is marked with `aria-current="page"`.
- **Magic walls** lists its eleven levels on the intro and also accepts `?level=n` (`/adventure/number-wall?level=3`) so the hub can open a level directly.
- **The Unicorn Rainbow Race** has five race routes (`/adventure/unicorn-race-1` … `-5`); its intro lists all five as cards with the current one marked `aria-current="page"`, and the finish offers the next race directly. The Stable (the horse creator) is a phase of the race page, not a route: it opens once on a child's first visit and again from their horse in the intro line-up (the ✏️ badge); Done goes back to the intro with focus on that horse.
- **The Treasure Lock** has nine level routes (`/adventure/treasure-lock-1` … `-9`); its intro has a level strip 1–9, numbered by position (level 8, halving back, shows as 7), with the current level marked `aria-current="page"`, and the finish offers the next level.
- **The Firework Show** has twelve level routes (`/adventure/fireworks-1` … `-12`); its intro has a level strip 1–12 with the current level marked `aria-current="page"`, and the finish offers the next level.
- **The Potion Cauldron** has eight level routes (`/adventure/potion-1` … `-8`); its intro has a level strip 1–8 with the current level marked `aria-current="page"`, and the finish offers the next level.
- **The Fairy Bakery** has twelve level routes (`/adventure/bakery-1` … `-12`); its intro has a level strip 1–12 with the current level marked `aria-current="page"`, and the finish offers the next level.
- **The Mushroom Drums** has twelve level routes (`/adventure/drums-1` … `-12`); its intro has a level strip 1–12 in two rows of six with the current level marked `aria-current="page"`, the pause dialog can go back to the intro, and the finish offers the next level.
- **The Star Catcher** has twelve level routes (`/adventure/star-catcher-1` … `-12`); its intro has a level strip 1–12 with the current level marked `aria-current="page"`, and the finish offers the next level.
- **The Mountain Gondola** has twelve level routes (`/adventure/gondola-1` … `-12`); its intro has a level strip 1–12 with the current level marked `aria-current="page"`, and the finish offers the next level.
- **The Fairy Picnic** has twelve level routes (`/adventure/picnic-1` … `-12`); its intro has a level strip 1–12 with the current level marked `aria-current="page"`, and the finish offers the next level.
- **The Giant’s Scales** has twelve level routes (`/adventure/scales-1` … `-12`); its intro has a level strip 1–12 in two rows of six on a phone with the current level marked `aria-current="page"`, and the finish offers the next level.
- **The Fairy Market** has twelve level routes (`/adventure/market-1` … `-12`); its intro has a level strip 1–12 and a how-to film with the current level marked `aria-current="page"`, the hero's shelf of bought treats with a room button ("Mia's room": the hero is the player, see `docs/architecture/players.md`), a piggy-bank chip that opens the hero's piggy bank as a modal dialog (wish list, jar, "how much more?", sticker and wish books, unwrapping), and the finish shows a receipt, the round's pocket money with save or spend, and offers the next level (and "Put it in your room" when the trip added treats to the room). The level card's Shop Day button swaps the card for the hero's stall in place (no route change; the header detail reads Shop Day): six customers, then the takings and a closing card with Another shop day and Back to levels, which returns focus to the Shop Day button. **The hero's room** (`/adventure/market-room?from=market-N`) is the hero's treehouse room, decorated with what they bought; its bar has the usual way back to the games hub plus "To the market", which returns to level N (level 1 without `from`).
- **The Meadow Count** has ten level routes (`/adventure/meadow-1` … `-10`); its intro has a level strip 1–10 with the current level marked `aria-current="page"` and Fern's field guide of stickers, and the finish shows Fern's notebook page with the child's chart and offers the next level.
- **Dragon Duels** has eight level routes (`/adventure/dragon-duel-1` … `-8`), one per sprite; its intro opens with the sprite book, eight sprite cards that link to their duels with the current one marked `aria-current="page"`, the best stars per sprite, a crown for three and a medal for a won rematch, the child's hatched dragons to pick from, and the finish offers the next duel.
- **The Clock Tower** has fourteen level routes (`/adventure/clock-1` … `-14`, ids stay fixed while the strip numbers them by position); its intro has a level strip 1–14 with the current level marked `aria-current="page"`, the tower balcony of woken friends, and the finish shows Pip's day planner and offers the next level.
- **The Glass Workshop** has thirteen level routes (`/adventure/glass-1` … `-13`; `glass-13`, building from views, sits at position 11); its intro has a level strip 1–13 with the current level marked `aria-current="page"`, and the finish (the customer's thank-you note) offers the next level.
- **The Gem Mine** has thirteen level routes (`/adventure/mine-1` … `-13`; `mine-13`, the thousand, is slotted eleventh); its intro has a level strip 1–13 with the current level marked `aria-current="page"`, the film and Moss's treasure room, and the finish shows the order book and offers the next level, which stays in reach at the bottom of the screen on phones.
- **The Hundred Garden** has thirteen level routes (`/adventure/garden-1` … `-13`); its intro has a level strip 1–13 (two rows of 44 px pills on a phone) with the current level marked `aria-current="page"`, the film, the fireflies' pace and Momo's jar with one lantern per level, and the finish shows the whole lit garden and offers the next level. On a phone held sideways the intro and the finish scroll; Start stays at the bottom of the screen.
- **Beaver Bridge** has eleven level routes (`/adventure/bridge-1` … `-11`); its intro has a level strip 1–11 with the current level marked `aria-current="page"`, the film, the rain cloud's pace and the lodge's lanterns, one per level, and the finish offers the next level.
- **The Story Theatre** has fourteen level routes (`/adventure/theatre-1` … `-14`); its intro has a level strip 1–14 (two rows on a phone) with the current level marked `aria-current="page"`, the film, the audience's patience and the foyer's posters, one per level, and the finish shows the programme with every sum of the show and offers the next level.
- **The Pattern Weaver** has twelve level routes (`/adventure/weaver-1` … `-12`); its intro has a level strip 1–12 with the current level marked `aria-current="page"`, the film, the wind's pace and the ways into the festival hall (one blanket per level) and the child's own loom. Hall and loom are views inside the level's route with their own way back, and the finish offers the next level.
- **The Wishing Fair** has twelve level routes (`/adventure/fair-1` … `-12`); its intro has a level strip 1–12 (two rows on a phone) with the current level marked `aria-current="page"`, the film, the lantern's pace and the ways into the child's own fair (one part per level, each a link to its level) and the try-out stall. Both are views inside the level's route with their own way back, and the finish shows the new part of the fair and offers the next level.
- **The Dragon Post** has fourteen level routes (`/adventure/post-1` … `-14`); its intro has a level strip 1–14 (two rows on a phone) with the current level marked `aria-current="page"`, the film, the rain's pace and the stamp album, and the finish shows the round's letters and new stamps and offers the next level.
- **Dragon Meadows** has fourteen level routes (`/adventure/pasture-1` … `-14`); its intro has a level strip 1–14 (two rows on a phone) with the current level marked `aria-current="page"`, the film, the evening sun's pace and the ways to the hillside (one plot per level: a finished meadow to visit, or a free plot that links to its level) and to free building. Both are views inside the level's route with their own way back, and the finish shows the new meadow and offers the next level.
- **Pack My Suitcase** has eighteen level routes (`/adventure/suitcase-1` … `-18`); its intro has a level strip 1–18 with the current level marked `aria-current="page"`, the film, the balloon's pace, the longest list ever and the travel stickers, one per trip, and the finish shows the packing list and offers the next level.
- **Defend the Fairy Castle** keeps its wave path (all twenty waves open) and the picture cards for the thirty practice stages, grouped under a heading per topic. Those stages belong to the castle chapter, so Home shows one castle card and the hub lists them under the castle section.
- Finishing a round offers Next level, Play again and All games.

### After a deploy

A tab left open across a deploy still runs the old build, whose lazy chunks are gone from the server (Cloudflare answers every missing file with `index.html`). Without help, a tap on All games or any other page would change the URL and then show nothing. `core/stale-build.ts` catches that failure, both a route shell's `@defer` block (Angular's NG0750, through the app's `ErrorHandler`) and a lazy route (the router's navigation error handler), and loads the page afresh from the server. It does this once per URL within 30 seconds, never offline and never without session storage, so a page that truly cannot load does not reload forever. When reloading is no way out (no internet, and the page is not on the device), a dialog says so and leads back to the games; see [playing without internet](architecture/offline.md).

Games handle keys on `document`. A handler that cancels Enter or Space must let a focused link or a button outside the game's own controls keep its action, or All games stops working from the keyboard (see `NumberWallComponent.onKey`).

## Where the data comes from

`game-catalog.ts` (in `src/app`) is the single source: World → Chapter → Level, typed by `core/catalog.ts`. A chapter _is_ a game (it carries an emblem and a description), and its levels are the game's selectable levels. Home and the hub both render straight from `WORLD_CATALOG`, so adding a chapter adds a card on Home and a section in the hub with no template changes.

- `levelState(level, progress)` is `open` or `completed`; there is no locked state.
- `levelStars(level, progress)` is the best star count recorded, `0` until played.
- `nextLevel(catalog, progress)` is the recommendation on the games map and the completion page: the first unplayed level, else the first played but unmastered one.
- `entryLevel(chapter, progress)` is where a game's Play button on Home goes: the first unmastered level, else the first level.
- `results.ts` records a result for any known, non-playtest level. Results still come only from the games themselves, never from a URL.

Game-specific extras on the hub cards come from the games' own stores: the castle's wave count (`CampaignStore`), the crocodile's best points (`CrocodileScores`) and the wall levels' star ratings (`NumberWallStore`).

## Adding a game

1. Add a chapter (id, title, description, emblem) with its levels to `src/app/game-catalog.ts`, and message keys for its titles in all four languages. Give each level an `example` for its hub card (a string, or a function of `t` when it holds words or a division sign), and add the game's score store to `provideLevelBests()` in the same file so the card shows its best points.
2. Add the game's route under `/adventure/...` with `data: { focusedGame: true }`.
3. Put `<app-game-header>` at the top of the game with its title and the chapter id (or level id) as `anchor`.
4. If the hub should show something beyond stars, add a `@case` for the level format in `pages/games/games.html`; the default card already shows the level number, title, example, description and stars.
5. Send the child back with links to `/games` and a fragment, never to a route that filters by progress.
