# @feenland/ui

The Scoluna design system: the tokens, the base styles and the dumb components every screen
is built from. The app imports it as `@feenland/ui` (a path in `tsconfig.json`, resolved by
Vite through `resolve.tsconfigPaths`); it is not published to npm.

```ts
import { GameBar, Icon, SoundToggle, StarRating } from '@feenland/ui';
```

## What belongs here

A component belongs in `@feenland/ui` when it only presents: it gets everything through
`input()`, `model()` and content projection, and reports through `output()`. It never decides
anything about the game, the player or the page.

| Allowed                                   | Not allowed (lint fails)                          |
| ----------------------------------------- | ------------------------------------------------- |
| `@angular/core` components and directives | `inject()`, `@Injectable`, `@Service`             |
| `@angular/common` pipes and directives    | `@angular/router`: project a link from the caller |
| Other files in `packages/ui`              | `@angular/forms`, `three`                         |
| Tokens through `var(--name)`              | Anything in `src/app`, or `@feenland/*` by name   |

So text arrives already translated (`StarRating`'s `label`, `SoundToggle`'s `onLabel`), links
arrive projected (`GameBar`'s `[uiGameBarBack]` slot), and state belongs to the caller
(`SoundToggle` emits `toggle`; the game flips its own flag). The rules are enforced by
`no-restricted-imports` overrides in `vite.config.ts`, and the app may only import the package
through `@feenland/ui`, never by a relative path.

Selectors use the `ui-` prefix, so a template shows at a glance which parts are the design
system's. Global classes the package defines carry the prefix too (`ui-pill`), apart from the
long-standing base classes listed below.

## Contents

| Path                     | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tokens.json`            | The token source: colours, spacing, radii, shadows, type. See [TOKENS.md](TOKENS.md).                                                                                                                                                                                                                                                                                                                                                                                    |
| `styles/tokens.css`      | Generated from `tokens.json` by `vp run tokens`. Never edit by hand.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `styles/base.css`        | Reset, type, focus ring, `.button` `.primary` `.secondary`, `.panel`, `.lead`, `dialog`, `.sr-only`, `.ui-pill`, and the reduced/calm motion rules.                                                                                                                                                                                                                                                                                                                      |
| `src/avatar.ts`          | `ui-avatar`: a player's flat portrait from their `AvatarSpec` (a child as a fairy with wings or a dragon rider with a baby dragon), or a `picture` instead; `cheer` bounces. Spec and art in `src/avatar/`.                                                                                                                                                                                                                                                              |
| `src/pattern-lock.ts`    | `ui-pattern-lock`: the kids' pattern lock, a 3 × 3 grid of dots drawn with a finger (pointer capture) or tapped as buttons; `model()` of the dots in order, `drawn` when a line lifts; `display` shows a pattern as a numbered picture for grown-up pages and print.                                                                                                                                                                                                     |
| `src/icon.ts`            | `ui-icon`: the line icons (`IconKind`).                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/loader.ts`          | `ui-loader`: the app's one loading picture, a twinkling star with hopping dots and a labelled pill; `bare` keeps only the pill; colours `--loader-*`, size `--loader-size`.                                                                                                                                                                                                                                                                                              |
| `src/coach-dialog.ts`    | `ui-coach-dialog`: the full-screen "how to play" dialog around a projected demo film, with one button; emits `done` (also on Escape).                                                                                                                                                                                                                                                                                                                                    |
| `src/reward-burst.ts`    | `ui-reward-burst`: the glow, sparkles and cheer card over a board after a win, with bonus tags and points; `tone` plain, gold, rainbow or big.                                                                                                                                                                                                                                                                                                                           |
| `src/dragon-face.ts`     | `ui-dragon-face`: a flat dragon face in given colours; bigger horns for each evolved `form`.                                                                                                                                                                                                                                                                                                                                                                             |
| `src/emblem.ts`          | `ui-emblem`: a game's or world's illustrated emblem, by catalog id, with an emoji fallback.                                                                                                                                                                                                                                                                                                                                                                              |
| `src/star-rating.ts`     | `ui-star-rating`: three star slots and one spoken label.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/winnings-dialog.ts` | `ui-winnings-dialog`: how a level went, over its finish card: stars won and not won, award chips and Continue; emits `done` (also on Escape).                                                                                                                                                                                                                                                                                                                            |
| `src/game-bar.ts`        | `ui-game-bar`: the way out, title and actions above a game. Beside a board, in a container named `game-bar` of at most 420 px, it goes as compact as on a phone.                                                                                                                                                                                                                                                                                                         |
| `src/play-bar.ts`        | `ui-play-bar`: the row above every game's play area: projected progress, the game's chips, the score chip (a sparkle or coin icon and the number; the word is only read out), extra buttons and the "?" help on the far right; one row on a phone. Tint the "?" with `--play-bar-accent`.                                                                                                                                                                                |
| `src/time-track.ts`      | `ui-time-track`: the round's timer, across the top of every timed game's board: the game's `figure` (a wave, an ant, a cloud, in `src/time-figure.ts`) races to the prize, the points for being in time; it warms up at half time, shakes and lights the board's edge from the last quarter, and `state` says whether it ran out or was beaten. Emits `off` from its cross. `timeTrackRoom()` (`src/time-track-room.ts`) says how many pixels a scene keeps free for it. |
| `src/film-caption.ts`    | `ui-film-caption`: the caption under a demo film; it always keeps the room of the film's tallest caption, so the page never moves while the film plays. Give it the current `text` and `all` the captions, inside the film's own caption element (every game).                                                                                                                                                                                                           |
| `src/film-controls.ts`   | `ui-film-controls`: the numbered step dots and round play/pause button under a demo film; the caller owns the film and flips it on `toggle` (market, Magic Walls; the other demos still copy it).                                                                                                                                                                                                                                                                        |
| `src/fraction.ts`        | `ui-fraction`: a stacked fraction (numerator over a bar over the denominator) that screen readers hear as words.                                                                                                                                                                                                                                                                                                                                                         |
| `src/sound-toggle.ts`    | `ui-sound-toggle`: the round speaker button.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/coach-dialog.ts`    | `ui-coach-dialog`: the "how to play" modal with a game's demo film projected inside (market, dragon duels, scales, gondola, clock, picnic, mine, meadow, garden, bridge, suitcase, theatre, fair, calendar, pasture).                                                                                                                                                                                                                                                    |
| `src/pace-chooser.ts`    | `ui-pace-chooser`: the "do you want a timer?" radio cards of every game's start screen: a heading, three or four cards (the game's own picture from a projected `<ng-template>`, title, detail, optional badge) and a help line; all on one row, shrunk to picture and title on a phone.                                                                                                                                                                                 |
| `src/level-row.ts`       | `ui-level-row`: the numbered level row at the top of every game's start screen. The game projects one link or button per level (class `ui-level`, the current one with `aria-current="page"` or `aria-pressed="true"`, in the app pink); the row wraps into balanced lines, and `ui-level-badge` puts a small badge in a corner.                                                                                                                                         |
| `src/collection-row.ts`  | `ui-collection-row`: what a player has collected in one game (the village, the forest band, the night sky), last on its start screen under the start button: a title, a count line, the game's projected list of slots and an optional note.                                                                                                                                                                                                                             |
| `src/number-pad.ts`      | `ui-number-pad`: the number pad in rows of five, with Delete and OK (gondola, market, clock, mine, meadow, garden).                                                                                                                                                                                                                                                                                                                                                      |
| `src/reward-burst.ts`    | `ui-reward-burst`: the glow, sparkles and points card after a right answer, tinted with `--burst-*` (market, scales, clock, picnic, mine, meadow, garden, bridge, suitcase, theatre, fair, calendar, pasture).                                                                                                                                                                                                                                                           |
| `src/index.ts`           | The public API. Export every new component here.                                                                                                                                                                                                                                                                                                                                                                                                                         |

`index.html` loads `styles/tokens.css`, then `styles/base.css`, then the app's own
`src/styles.css`, so the app can build on the base and never the other way round.

## Calm motion

Components animate freely, and the base styles still them in two cases: the system asks for
reduced motion, or the app puts `calm-motion` on `<html>` (the Settings switch). Component
styles can opt out of a decoration with `:host-context(.calm-motion)`.

## Game start screens

Every game's start screen is built the same way, so the way out, the title and the egg stand in
the same place from game to game:

- The page is at most `var(--start-width)` wide (1080 px), with `var(--page-gutter)` at the sides
  (or the safe-area inset when larger). A game sets both only while its start screen shows, e.g.
  `:host:has(.panel.intro)` and `.game:has(.panel.intro)`; its play layout keeps its own width.
- From the top: `ui-level-row`, the film and the level's trick, `ui-pace-chooser`, the start
  button, and last `ui-collection-row`.

## Adding a component

1. Write it in `src/` with a `ui-` selector, inputs and outputs only. Inline styles are fine;
   read colours from tokens.
2. Export it from `src/index.ts`.
3. Give it a spec next to it when it has behaviour (a fallback, a label, an emitted event).
4. If an app component already does the same job, make that one a thin wrapper around the new
   component, the way `src/app/shared/game-header.ts` wraps `GameBar` and `SoundToggle`.
