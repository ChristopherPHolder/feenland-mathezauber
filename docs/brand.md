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

| Role       | HEX       | RGB           |
| ---------- | --------- | ------------- |
| Night sky  | `#210949` | 33, 9, 73     |
| Moon gold  | `#FFC400` | 255, 196, 0   |
| Page cream | `#FFF6D6` | 255, 246, 214 |

Gold and cream on the night sky both pass WCAG AA for graphics (well over 3:1).

## Use

- Keep the icon round and flat: no outlines, shadows on the artwork, gradients or added
  symbols. A soft drop shadow under the whole disc (as on the boot splash) is fine.
- Smallest size: 16 px.
- Leave clear space of at least a quarter of the disc's width around it.
- Do not put the name, numbers or a mascot inside the circle.
