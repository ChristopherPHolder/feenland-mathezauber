# Anonymous usage statistics

The app counts how it is played without a consent banner. That only works because the
statistics are anonymous and nothing is stored on or read from the device for them. Every
change here has to keep it that way. Issue #509 has the reasoning.

## How it works

```
app (core/analytics/usage-analytics.ts)
  │  sendBeacon, batches of up to 20 events, every 4 s and when the page is hidden
  ▼
POST /api/events  (src/worker/index.ts, the only path that runs the Worker)
  │  parseUsageBatch drops unknown events and fields, clamps numbers
  ▼
Workers Analytics Engine, dataset fun_math_usage (free tier, kept 3 months)
```

- `wrangler.jsonc` sends only `/api/*` to the Worker (`run_worker_first`). Every other request
  is still a static file or the app's `index.html`.
- `src/app/core/analytics/usage-events.ts` is the schema. The app and the Worker share it, so
  the Worker stores only what is listed there.
- `UsageAnalytics.start()` runs from `app.config.ts`. Nothing is sent in development, in tests
  (`isDevMode()`), when the browser sends Global Privacy Control or Do Not Track, from automated
  browsers (`navigator.webdriver`, such as Playwright checks), or after a parent switches
  **Anonymous statistics** off in Settings.
- **Testing never counts** (the rule is in `AGENTS.md`). Opening the first page with `?test`
  switches the statistics off in that browser, like the Settings switch, for checks on a real
  phone or tablet. The Worker keeps events only from the live hosts (`USAGE_HOSTS` in
  `src/worker/index.ts`): local servers and Cloudflare preview URLs are dropped, and a new domain
  must be added there. It also drops Headless Chrome, Electron previews (T3 Code, Claude) and
  requests that are not from a browser (curl, scripts), so preview checks and agents never show
  up as visits.

## What is recorded

Every batch carries a random **visit id** that lives in memory for one open tab, plus the app
version (commit), the UI language and a device class (phone, tablet or desktop, from the
pointer type and the window size). The Worker adds the country Cloudflare reports and the
browser family (chrome, safari, firefox, edge, other). It never stores the IP address or the
user agent.

| Event          | Sent by                                                           | Fields                                       |
| -------------- | ----------------------------------------------------------------- | -------------------------------------------- |
| `visit`        | app start                                                         | entry page, referrer domain, installed (0/1) |
| `page`         | every navigation                                                  | path (route and level ids only)              |
| `level_open`   | navigating to `/adventure/<level>` or a lesson game               | game (catalog chapter id), level             |
| `level_finish` | `CompletionService.finish`                                        | stars, mastered (0/1), active seconds        |
| `level_lost`   | `GameMusic.lose()`, `nearly()`, `timeUp()`                        | lose / nearly / time-up, active seconds      |
| `level_quit`   | leaving a level mid-round after 3+ active seconds                 | active seconds                               |
| `setting`      | music, effects, calm motion or language switched during the visit | `music:off`, `language:de`…                  |
| `render_2d`    | `app-three-stage` could not run its 3D world                      | no-webgl / world-failed / context-lost       |
| `error`        | the app's `ErrorHandler`                                          | name and message, URLs removed, 120 chars    |

The Number Wall records progress itself, so it reports its finish (with the world's rating as
stars) and its start straight to `UsageAnalytics`. A lost race records its result and then
plays the losing fanfare: a loss within 3 seconds of a finish turns that finish into the loss,
so each round has exactly one outcome.

**Rounds.** A round starts when a level opens and again when the game's music first goes to
intensity 1 (`GameMusic.play(…, 1)` or `intensity(1)`), so time spent in a level's menu is not
counted. It ends with a finish or a loss. Active time counts only while the page is visible.

### Unique visitors

The dashboard shows how many different devices came on a day (`src/worker/daily-visitors.ts`),
without an id on the device:

1. The first request of a Vienna day makes a random key and deletes yesterday's key and hashes.
2. Each batch of events is hashed: SHA-256 of the key, the IP address (IPv6: its /64 network) and
   the user agent. Only the hash is kept, in D1 (`visitor_key`, `visitor_seen`,
   `migrations/0002_daily_visitors.sql`).
3. A hash that is new today adds one `visitor` row to Analytics Engine: no visit id, no hash, only
   the host. An app left open overnight counts again the next day with its first event.

It is an estimate. Devices of the same model on one network count as one, so **a class on the
school's Wi-Fi with identical iPads is one visitor**; a child on two devices is two. Unique visitors
of several days can't be added up into a week, because nothing connects the days. Next to it the
dashboard shows **signed-in players** per day, counted exactly from the synced rounds in D1.

Counting began on `VISITORS_SINCE` (`usage-report.ts`); earlier days show a dash.

## Rules for new code

- Never send anything a child typed (horse, dragon or room names), individual answers, saved
  progress, or anything else that could recognise a child or a device on another day. The daily
  hash above stays in D1, for its one day; never write it to Analytics Engine or join it to a visit.
- Never keep an analytics id in cookies, localStorage, sessionStorage or IndexedDB. The one
  stored value is the parent's opt-out, `feenland.statistics-off`.
- A page's path never carries an id of a person or a group: `anonymousPage` in `usage-events.ts`
  turns `/account/groups/<id>/kids/<id>` into `/account/groups/id/kids/id`, in the app and again
  in the Worker. A new route with such an id must be covered there.
- Only report setting **changes** made during a visit, never the stored choices.
- A new event or field goes into `usage-events.ts`, this page, the privacy notice
  (`pages/privacy/privacy-text.ts`, all four languages) and the report in
  `src/worker/admin/usage-report.ts`, which feeds both the dashboard and `vp run stats`.

## Reading the numbers

### The private dashboard

`/admin/usage` (issue #591) shows the last 7, 30 or 90 days in Vienna time: highlights in plain
sentences, visits per day, how far visits get, when they come, every game's outcomes, devices
and languages, the grown-up accounts' counts, errors and versions. Only admins get a link to it:
the **Admin** panel of `/account` (issue #608), shown when `GET /api/admin/access` answers
`{ "admin": true }`. That check uses the same rule as the report; the button is a shortcut, and
the report's own `404` stays the protection. The other admin page, `/admin/people`, manages
accounts and shares nothing with the statistics ([admin.md](architecture/admin.md)).

- **Who can see it.** `GET /api/admin/usage` (`src/worker/admin/admin-usage.ts`) answers only a
  grown-up signed in through Better Auth whose user id is in the `ADMIN_USER_IDS` Worker secret
  (comma-separated). Everyone else, signed in or not, gets the same `404` as an unknown path.
  The page carries `noindex`, and the answer is `Cache-Control: private, no-store`.
- **The token.** The Worker reads Analytics Engine with the `CLOUDFLARE_ANALYTICS_TOKEN`
  secret. The token stays in the Worker and never reaches the browser. Without it the page says
  the statistics aren't connected.
- **Accounts.** The report counts rows in D1 (grown-ups, kids, groups, synced rounds). No
  names, emails or usernames leave the database.
- **Your own visits.** The page's **Count visits from this device** switch is the same opt-out
  as **Anonymous statistics** in Settings. Switch it off on your own devices.

Set it up once:

```sh
wrangler secret put CLOUDFLARE_ANALYTICS_TOKEN   # the token below
wrangler secret put ADMIN_USER_IDS               # your grown-up account's user id
```

The user id is `SELECT id FROM "user" WHERE email = '…'` in the `fun-math-accounts` database
(`wrangler d1 execute fun-math-accounts --remote --command "…"`). For `vp dev`, put both
secrets, with `BETTER_AUTH_SECRET`, in the gitignored `.dev.vars`.

### In the terminal

```sh
CLOUDFLARE_ANALYTICS_TOKEN=… vp run stats                  # last 7 days
CLOUDFLARE_ANALYTICS_TOKEN=… vpx scripts/usage-stats.ts --days 30
```

It prints the same report as the dashboard, as tables.

The token is a Cloudflare API token with **Account → Account Analytics → Read**, made at
<https://dash.cloudflare.com/profile/api-tokens>. The wrangler login cannot read this API.

In the dataset, blobs are: 1 event, 2 page, 3 game, 4 level, 5 detail, 6 visit, 7 app version,
8 language, 9 device, 10 country, 11 browser, 12 production hostname. Doubles are: 1 seconds, 2 stars, 3 count. Weight
counts by `_sample_interval`, because Cloudflare samples at high volume.

## Limits

These statistics count visits, not people. A child who plays on Monday and Tuesday is two
visits, and nobody can tell they are the same child. Returning players, retention and players
across devices need accounts (planned for later, kept separate from the statistics) or consent.

## Domain migration

Compare visits on both production hosts. Before the hostname field was added, only the
workers.dev host could record events. The www address redirects before the app loads.

```sql
SELECT blob12 AS hostname, SUM(_sample_interval) AS visits
FROM fun_math_usage
WHERE blob1 = 'visit' AND timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY hostname
```

## UTM campaigns

Share a link such as
`https://scoluna.com/?utm_source=facebook&utm_medium=social&utm_campaign=homeschool_quest&utm_content=gameplay_video`.
Use a different campaign label for each group and content label for each creative.
Use public campaign labels only, never personal details. Use up to 64 letters, digits,
spaces, underscores or hyphens, beginning with a letter or digit. Use consistent casing.

The opening visit stores source, medium, campaign, content and term in blobs 13–17
respectively. Missing fields are blank. The app reads these five labels once before
routing and never persists them on the device. Existing opt-outs apply.
The owner dashboard groups by the full combination and counts visits that opened
or finished at least one level in the selected period. These are visits, not unique
people or raw link clicks. Untagged and historical visits remain in overall totals.

Links from the [guides](guides.md) use `utm_source=guide`, the language as medium and the page as campaign.
Reading a guide is not counted: those pages run no analytics.
