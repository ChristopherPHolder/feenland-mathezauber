# Docs

## Product and design

- [Navigation and the games hub](navigation.md): the screens, the open games hub, the shared game header and how to add a game.
- [The memory of facts and the starry sky](facts.md): which sums come back when, in every game, and how they turn to gold.
- [Curriculum and level design](curriculum.md): session-length research, timing per game and the level map of every game.
- [Guides](guides.md): the public pages in four languages that people find by searching, the words we aim for, and how to add one.
- [Product context](../PRODUCT.md) and [design rules](../DESIGN.md) live in the repository root, where the design tooling reads them.
- [Design system](../packages/ui/README.md): the `@feenland/ui` package, what may go in it and how to add a component.
- [Design tokens](../packages/ui/TOKENS.md): how `packages/ui/tokens.json` compiles to `packages/ui/styles/tokens.css`.

## Architecture

- [Layers](architecture/layers.md): the design system, core, shared and pages, which way imports may point, and the crossings still to remove.
- [An expanding world, with durable progress](architecture/expanding-world.md): content IDs, saved progress, locale preferences, results and storage recovery.
- [3D worlds: quality and tools](architecture/three.md): what makes a Three.js world look good and stay fast, the dev inspector (`?three`) and other tools.
- [Loading](architecture/loading.md): what a child sees during every wait, the cover over a 3D scene, clocks that wait, and what is fetched ahead of the tap.
- [Game audio](architecture/audio.md): what the music should be, how to write a score for a new game, how to hear and measure it, and sound effects.
- [Accounts API](architecture/accounts.md): grown-up accounts with Better Auth, families and classrooms, children's usernames and pattern locks, player tokens, save sync, play history and overviews on D1.
- [People admin](architecture/admin.md): the owner's private pages to find accounts, take people out of families and classes, and delete them.
- [Rewards](rewards.md): what a child collects outside the games, the rules every reward keeps, the dragon hatchery and mixed eggs.
- [Anonymous usage statistics](analytics.md): what the app counts without a consent banner, the Worker that stores it, the privacy rules and `vp run stats`.

## Games

- [Defend the Fairy Castle](games/fairy-castle-campaign.md): the twenty-wave campaign, saving, stars, local play and browser checks.
- [The Stable](games/unicorn-race-stable.md): the unicorn race's horse creator, the horse model, where it is drawn, and sparkle specials.
- [Auto pace](games/unicorn-race-flow.md): how the unicorn race sets its rivals from the child's form so races stay close, stretch sums, photo finishes and the balance numbers.

## History

Dated records. They describe the app as it was when they were written.

- [Verification log](history/verification.md): what was checked, when, and at which viewports.
- [Delivery review, October 2026](history/delivery-review-2026-10.md): the first navigation backlog and how each ticket was delivered.

## Screenshots

`screenshots/` holds the images embedded in pull requests and docs. Keep the paths stable: merged PR descriptions link to them.
