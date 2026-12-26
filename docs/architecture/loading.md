# Loading: what a child sees while something is on its way

Rule: **there is never an empty box, a frozen page or an old picture.** Every wait shows the same
loader, in the colours of the place, and fades into what was waited for.

## The layers

| Wait                      | What shows                                                                                    | Where                                             |
| ------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| The app itself            | The splash in `index.html`, until the first page shows                                        | `core/boot-splash.ts`                             |
| A page's code             | The route shell's `app-route-loader`; for games a small 3D scene when the wait is long enough | `shared/loading/`                                 |
| A 3D scene                | `app-scene-cover` over the stage, until the world has drawn its first picture                 | `shared/three/three-stage.ts`, `scene-cover.ts`   |
| The map, Today            | The clouds (`.veil`) with the loader; the panel with Play works at once                       | `shared/archipelago/map-page.css`                 |
| An answer from the server | `<p class="loading" role="status"><ui-loader />…</p>`                                         | the account pages, `.loading` in `src/styles.css` |

The picture is always `ui-loader` from `@feenland/ui`. Its colours are the `--loader-*` properties
of the route's tone (`.is-route-tone[data-tone]` in `src/styles.css`), which everything inside the
game inherits.

## A 3D scene

`ThreeStage` covers itself, so a game does nothing for it. The order matters: the cover is painted
first, then the world is built and gets its state, then the graphics card compiles the shaders of
its first frame in the background (`Stage.warmUp`), and only with the first picture (`Stage.drawn`)
does `ready` flip and the cover fade. So the loader keeps moving and the page answers taps.

Whatever hosts a world without `ThreeStage` (the race, the route loader) waits for `drawn` itself.

Building still blocks the page. A game's world is small enough for that; a big one builds itself
in steps: override `Stage.prepare()` and run a generator through `inSteps()` (`three/in-steps.ts`),
as the map of all games does. A world with something new to show later on compiles it on the spot,
so what is hidden at first should already be in the scene: hidden things are compiled too.

The flat scene inside the stage shows where there is no WebGL, when the world fails, or when it
takes longer than `[hold]` (8 s). `[hold]="0"` is for a stage over a picture that is already
there (Home).

What a game puts over its stage (labels, handles) lies under the cover. A page that stacks things
differently sets `--scene-cover-layer`.

**No time passes behind a cover.** `countdown()` holds by itself. A game with a clock of its own
asks `SceneLoading.active()` in its tick. A round that starts by showing something for a moment
(a rocket, the 3-2-1 of a race, the first beat) starts it with `whenSceneShows()`. Help, pause and skip cancel a start that
still waits (`whenSceneShows.cancel()`), and playing on goes through the gate again. Test it with
`behindLoader()` from `src/app/testing/loading-scene.ts`.

## Loading ahead

- `PagePreload` (`core/page-preload.ts`) fetches a page's code when a finger or pointer comes near
  its link, and for the pick on the map, today's stop and Home's two ways on. It finds the page
  through the static `load` of the route shell, so **every new route shell needs one** (a spec
  checks it).
- `earlyWorld()` wraps a game's `loadWorld`, so its 3D world downloads while the level card is
  open. By the time the child presses Start, only the building is left.
- `warmThree` fetches Three.js once the first page stands.

None of it runs when the device asks to save data.

## When it takes very long

After 8 s the route loader says so and offers to load again or go to the other games: a game
hides the app's menu, so without this a child would be stuck. A file that cannot be fetched at all
is handled by `core/stale-build.ts` and the offline notice ([offline](offline.md)).

## Checking a change

`vp dev` loads every `@defer` block at once, so look at a production build. Slow the network down
over CDP, or hold the file back with Playwright's `page.route`, and look at frames, not at the end
result. `scripts/verify-route-handover.cjs` measures layout shift from the tap to the game.

## What the start download holds

The first page of any visit fetches one bundle: Angular, the menu, and what the menu knows of every
level (`game-catalog.ts`). Its size limit in `vite.config.ts` fails the build. So a game keeps its
**levels** (ids, names, groups, examples, how many turns) in one file and whatever **makes puzzles**
(rounds, choices, checks) in another that only the game imports. The catalog and the game's score
store import the first. Where the two were one file, the puzzle file re-exports the levels, so the
game itself still imports from one place:
`race-levels.ts` and `race-questions.ts`, `firework-stages.ts` and `firework-levels.ts`,
`star-stages.ts` and `star-levels.ts`,
`comparison-levels.ts` and `comparison.ts`, `duel-levels.ts` and `duel.ts`. In the Gem Mine, the
Mushroom Drums, the Potion Cauldron and the Treasure Lock (`mine-levels.ts` and `mine-math.ts` and so
on) the puzzle file adds its rules to each level's card with `...card(3)`, so no name stands twice.

The newest and smallest form is `core/level-cards.ts`: `<game>-cards.ts` holds one short row for each
level (number, example, skill) and makes the catalog's levels with `levelsFrom`. The game's own file
gives the rules by number and joins the two with `stagesFrom`, which fails when a level has no rules.
Use it for a new game, and for an old one when you add levels to it: `bridge-cards.ts` and
`bridge-levels.ts` show how. Ten games moved to it for issue #908, which took 65 kB off the start.

The notice on the old address (`shared/move-notice.ts`) is in a `@defer` that only loads there.

A page that is in `app.routes.ts` without a route shell comes with everything it shows. The lesson
page alone once brought the drawings of all games, 54 kB. `page-preload.spec.ts` now fails for a
route without a shell. The dragons' names are apart from the hatchery's other words for the same
reason (`dragon-names.ts`).

To see what is in there: `vp build --sourcemap --outDir <somewhere else>`, and add up the sources of
the files that `index.html` asks for.

The school book has [the same split](../schoolbook.md#what-the-start-download-holds).
