# Scoluna logo

The Scoluna icon is a golden crescent moon, a four-point star and an open book on a round night
sky. The book stands for learning, the moon for the name and the star for discovery and
reward. The icon has no lettering: the name **Scoluna** always sits outside it, as in the site
header.

## Files

| File                 | Use                                                                         |
| -------------------- | --------------------------------------------------------------------------- |
| `public/logo.svg`    | The master: the approved artwork from issue #599, unchanged.                |
| `public/favicon.svg` | The same artwork for the browser tab; it stays legible at 16, 24 and 32 px. |
| `public/icons/*.png` | App icons, rendered by `node scripts/build-icons.cjs` (needs Playwright).   |

The approved original is kept at `docs/branding/scoluna-logo.svg`. Do not redraw the artwork;
change it only from a new approved file.

Run the icon script again whenever `public/logo.svg` changes; never scale up an old PNG. It
writes three kinds:

- `icon-<n>.png`: the round logo with transparent corners (`purpose: any`).
- `icon-maskable-<n>.png`: a full-bleed night-colour square with the artwork scaled to 0.78,
  so the moon stays inside Android's 80% safe circle.
- `apple-touch-icon.png`: opaque, artwork at 0.9. iOS paints transparent pixels black, so it
  must not have any.

## Colours

| Role       | HEX       | RGB           | Token        |
| ---------- | --------- | ------------- | ------------ |
| Night sky  | `#210949` | 33, 9, 73     | `night-sky`  |
| Moon gold  | `#FFC400` | 255, 196, 0   | `moon-gold`  |
| Page cream | `#FFF6D6` | 255, 246, 214 | `page-cream` |

Gold and cream on the night sky both pass WCAG AA for graphics (well over 3:1).

## Use

- Keep the icon round and flat: no outlines, shadows on the artwork, gradients or added
  symbols. A soft drop shadow under the whole disc (as on the boot splash) is fine.
- Smallest size: 16 px.
- Leave clear space of at least a quarter of the disc's width around it.
- Do not put the name, numbers or a mascot inside the circle.

## The name

The platform is **Scoluna** in every language, written as one word with a capital S. Maths
is its first subject; reading, science and languages can join later. It was called Feenland
Mathezauber until December 2026 (issue #597). In copy, Scoluna is also the world the stories
happen in ("the hungriest crocodile in Scoluna"). The welcome heading colours "luna" gold.

Shared links show `public/images/share/scoluna-share.jpg` (1200 × 630), rendered by
`node scripts/build-share-image.cjs` from the logo, Fredoka and the older fairyland painting.
Every page sets `<link rel="canonical">` to its scoluna.com address (`core/site`), and
`public/robots.txt` keeps the account, admin, API and move pages out of search results.

Outreach material (logo PNGs, the share image, English and German screenshots) is in
[`docs/branding/press-kit`](branding/press-kit/README.md).

The old name stays only where changing it would break something or rewrite history:

- internal identifiers: the `@feenland/ui` package, `feenland.*` storage keys (renaming them
  would lose every saved game), the `__FEENLAND_BUILD__` define, the `fun-math` Worker, D1
  database and Analytics Engine dataset, and the `fun-math` package name in the root
  `package.json`;
- the `feenland-player` format tag inside a grown-up's player export (old exports must still
  read); the downloaded file itself is named `scoluna-<username>.json`;
- `public/images/feenland.webp` and the image-generation prompts in `public/images/**`;
- history: `docs/history/` and older screenshots.

The GitHub repository is `ChristopherPHolder/scoluna` since 25 December 2026; it was
`feenland-mathezauber`. GitHub redirects the old address for links, issues and `git`, as long as
no new repository takes the old name. Never create one.

## The move to scoluna.com

scoluna.com is the live address; `www` redirects to it. The old address,
`fun-math.chris-holder.workers.dev`, keeps working until **21 January 2027**
(`RETIREMENT_DATE` in `core/site/move-notice.ts`), a full month after the notice went up.

Only on the old address, the app shows a "We've moved to scoluna.com!" notice on the home page,
the start screen and the games hub. It never appears in a game, a login or the grown-up pages.
"Remind me later" hides it for a day; the footer link brings it back on any page.

- A device without saves gets "Go to Scoluna", which opens the same page at the new address.
- A device with players or saves leads with "Keep my progress". Browser storage belongs to one
  address, so the old address packs every player, their saves, linked players' login tokens
  and the device settings, and opens `scoluna.com/move` with them in the link's fragment. The
  fragment never reaches a server. The move page clears it from the address bar, shows who is
  coming and writes them in only after a yes (`core/site/move-package.ts`). A device that
  already plays on scoluna.com keeps its players and gains the missing ones. Nothing on the
  old address is deleted, so a failed move can simply be tried again.
- A family with a guest can instead keep the progress in a grown-up's account
  (`/account/keep`) and sign in on scoluna.com.
- Links that outlive the page always point at scoluna.com, even when made on the old address:
  printed login cards (their QR codes) and group invites (`publicOrigin` in `core/site`).
  Accounts live in one database for both addresses, so they work on either.
- Grown-up sessions are cookies of one address: a grown-up signs in once more on scoluna.com.

After the retirement date: redirect ordinary pages to scoluna.com while `/move` and the notice
stay reachable, compare legacy visits in the usage dashboard (both hosts count), and switch
the workers.dev address off by hand only when nothing depends on it. Switching it off also
ends the redirects.
