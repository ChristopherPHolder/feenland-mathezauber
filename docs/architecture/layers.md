# Layers

The code is split into layers, and each layer may only import from the layers below it.

```
src/app/pages/<game>   one folder per screen or game: its route, components, rules, 3D world
        │
src/app/shared         app widgets several pages use: GameHeader, EggChip, game audio, route loaders, the 3D stage
        │
src/app/core           domain and services: catalog, progress, results, locale, messages, the dragon egg
        │
@feenland/ui           packages/ui: tokens, base styles, dumb presentational components
```

| Layer          | Holds                                                             | May import                       |
| -------------- | ----------------------------------------------------------------- | -------------------------------- |
| `@feenland/ui` | Tokens, base CSS, components with inputs/outputs only             | Angular core and common          |
| `core`         | Pure domain logic and root services. No components.               | Nothing in the app               |
| `shared`       | Smart widgets reused across pages; wires `@feenland/ui` to `core` | `core`, `@feenland/ui`           |
| `pages/<game>` | One feature. Everything only this game uses stays in its folder.  | `shared`, `core`, `@feenland/ui` |

`src/app` itself (`app.config.ts`, `app.routes.ts`, `game-catalog.ts`) is the composition root
above all layers: it assembles the games' level lists into the catalog and provides it to core
as `WORLD_CATALOG`. Lint keeps `core` and `shared` from importing a page or the app root.

`@feenland/ui` is the design system. [Its README](../../packages/ui/README.md) says what may go
in and how to add a component. Lint (`no-restricted-imports` in `vite.config.ts`) keeps it free
of app code, services, routing and 3D, and keeps the app from importing it by path.

## Smart and dumb

A dumb component renders what it is given: inputs in, outputs out, no injected services. The
design-system components are all dumb. A smart component injects services (locale, progress,
the router, a store) and hands plain values to dumb ones. `shared/game-header.ts` is the
pattern: it reads the locale, links to the games hub and shows the dragon egg, and leaves the
layout to `ui-game-bar` and `ui-sound-toggle`.

## Building blocks in core and shared

Reach for these before writing the same thing again in a game folder:

- **`core/saved.ts`**: `saved(key, parse)` gives a signal kept in device storage. It reads once,
  writes on every `set`/`update`, never throws, and reports a failed write through `saveFailed`.
  A game's save is then just its pure `parseX(stored: unknown)` function, which turns `null` or
  anything malformed into an empty save. Keep the version inside the stored value.
- **`core/guide-counter.ts`**: counts finished turns so the "tap here next" hop stops after the
  first few.
- **`shared/sound-effects.ts`**: extend `SoundEffects` for a game's synthesised sounds. It owns
  the game's channel on the shared audio engine, the sound button, `schedule(cue, delay)` and
  `silence()`; the game only draws each cue with the shared synth, in its tune's key.
- **`shared/game-music.ts`**: `GameMusic` plays the game's tune and its winner's fanfare, sad
  trombone and other shared moments; `follow(timer, …)` lets a round timer hurry the band and
  tick its last seconds. See [Game audio](audio.md).
- **`shared/countdown.ts`**: `countdown(onEnd)` is a round timer (candle, kiln, lantern). It
  holds by itself while the tab is hidden, holds for named reasons such as an open help film,
  and calls `onEnd` once.
- **`shared/demo-film.ts`**: `demoFilm(durations)` plays a game's wordless demo film: it starts
  once rendered, steps through its shots, rests on the last and replays from the start.
- **`shared/sequence.ts`**: `Sequence` does one thing after the other in a turn (a flight, a
  landing, the next visitor). There is only one next thing; `hold()` keeps it waiting while the
  help is open and `release()` goes on with what was left of its time.
- **`shared/animals`**: the animal friends more than one game shows. `ANIMALS` and their looks,
  their names in every language (`ANIMAL_NAMES`), and `app-animal-face`, the drawn head;
  `shared/three/animals/critter.ts` builds the same animal in 3D (picnic, bridge).
- **`shared/level-completion.ts`**: `levelCompletion(levelId, outcome)` records a finished round,
  opens the reward screen and reports a failed save. A game only supplies how its stars and
  mastery are worked out.

## Enforced by lint

`no-restricted-imports` overrides in `vite.config.ts` keep the arrows pointing down:

- `core/` and `shared/` never import a page or the app root.
- A page never imports another page's folder. What two games share moves to `shared/` (the
  3D dragon model, its portraits, the egg chip) or `core/` (the dragon egg's rules and store).
- Home (`welcome`), the games hub (`games`) and the completion screen summarise other games on
  purpose and are the only exceptions; specs may also wire pages together.

## Repeated per-game pieces

Each new game has copied the same building blocks from the last one. They are candidates for
`@feenland/ui` (presentation) and `core` (logic):

| Piece                                | Copies                                                                               | Destination                                                                                                                                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `*-guide.ts` "tap here next" counter | bakery, drums, fireworks, gondola, potions, star-catcher (identical but for the key) | `core/guide-counter.ts` exists (market, scales, clock, picnic, glass, mine, meadow, garden, bridge, weaver, suitcase, theatre, fair, calendar, pasture use it); move the rest over           |
| `*-coach.ts` demo-film dialog        | bakery, crocodile, fireworks, potions                                                | `ui-coach-dialog` exists (market, dragon duels, scales, gondola, clock, picnic, glass, mine, meadow, garden, bridge, weaver, suitcase, theatre, fair, calendar, pasture); move the rest over |
| `*-reward.ts` / `.css` burst card    | bakery, fireworks, gondola, lock, potions, star-catcher (~160 lines of CSS each)     | `ui-reward-burst` exists (market, scales, clock, picnic, glass, mine, meadow, garden, bridge, weaver, theatre, fair, calendar, pasture use it); move the rest over                           |
| local `.sr-only` rules               | about 20 stylesheets                                                                 | the global `.sr-only` in `base.css`                                                                                                                                                          |
