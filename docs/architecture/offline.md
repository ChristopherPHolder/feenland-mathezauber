# Playing without internet

Children play in cars, trains and holiday houses. Every game a device has opened once also works without internet, and a switch in Settings ("Take all games along") packs all of them for a journey (issue #640).

## The rule

**With internet, the network always wins.** A launch opens the newest deploy, exactly as before. The stored copy answers only when the network fails, has a server error or stays silent for 4 seconds. Offline play can therefore never keep a family on an old version.

| Request                    | Answer                                                                        |
| -------------------------- | ----------------------------------------------------------------------------- |
| A page                     | Network first, else the stored page                                           |
| `/assets/*`, `/sounds/*`   | The stored copy first: these names change with their content                  |
| Pictures, fonts, models    | Network first, else the stored copy: their names stay the same                |
| The [guides](../guides.md) | Never stored. Without internet the browser says so, the app does not stand in |
| `/api/*`                   | Never touched. Accounts and statistics know nothing about this                |

## The parts

- **`public/offline-worker.js`** is the service worker. It is written by hand and has no dependencies, so it can be read in one sitting.
- **`scripts/offline-manifest.ts`** writes `/offline.json` during the build: every chunk with the source file it belongs to, what it needs and what it may load later, and a hash for each public file.
- **`src/app/core/offline/offline.ts`** starts the worker 5 seconds after the app, so the first page is never slowed down, and knows whether there is internet.
- **`src/app/shared/offline-notice.ts`** shows a short note when the internet goes (never over a game), and a dialog when a child opens a game that is not on the device.
- **`src/app/pages/settings/offline-settings.ts`** is the switch, with its progress.

## After a deploy

Chunks get new names with every deploy. The worker remembers what a device has used by **source file** (`src/app/pages/clock/clock.ts`), not by chunk name. After each start it reads the new `/offline.json`, fetches the new build's version of everything used, and only when all of it is there does the stored page change to the new build. If the internet goes in the middle, the old page stays with its old files. One build back is kept for a tab that is still open on it.

A device always keeps Home and everything the menu leads to, opened or not: the games map and list, Today's adventure, the hatchery, the starry sky, Settings and the start page (`ALWAYS` in the manifest script, about 125 kB). "Choose another game" can therefore never lead to one more missing page. With the browser's data saver on, nothing extra is fetched unless all games were asked for.

Nothing is stored in development, or on the old `workers.dev` address.

## Switching it off

Service workers outlive the code that started them, so there is a way out. Build with `offline({ off: true })` in `vite.config.ts` and deploy: `/offline.json` then only says `off`, and each worker deletes its files and removes itself at the next start.

## Trying it

`vp dev` has no worker. Build, serve `dist/client` with a server that answers unknown paths with `index.html`, open a game, wait a few seconds and stop the server. Changes to the worker need care around deploys: serve two different builds after each other and check that the second one opens at once, and that a game opened in the first still works offline in the second. `offline-worker.spec.ts` runs the real worker file against a pretend network and covers both.
