# Scoluna logo

The Scoluna icon is a golden crescent moon, a four-point star and an open book on a round night
sky. The book stands for learning, the moon for the name and the star for discovery and
reward. The icon has no lettering: the name **Scoluna** always sits outside it, as in the site
header.

## Files

| File                 | Use                                                                       |
| -------------------- | ------------------------------------------------------------------------- |
| `public/logo.svg`    | The master. Header, boot splash and every app icon are made from it.      |
| `public/favicon.svg` | The small cut for 16–32 px: one-piece book and a larger star.             |
| `public/icons/*.png` | App icons, rendered by `node scripts/build-icons.cjs` (needs Playwright). |

Run the icon script again whenever `public/logo.svg` changes; never scale up an old PNG. It
writes three kinds:

- `icon-<n>.png`: the round logo with transparent corners (`purpose: any`).
- `icon-maskable-<n>.png`: a full-bleed night-colour square with the artwork scaled to 0.78,
  so the moon stays inside Android's 80% safe circle.
- `apple-touch-icon.png`: opaque, artwork at 0.9. iOS paints transparent pixels black, so it
  must not have any.

## Construction

The canvas is 512 × 512 and the background is the full circle (r = 256).

- Moon: circle A (centre 224, 198, r 176) minus a larger circle B through the two horns, set
  150 units to the upper right. The lower horn ends behind the top page, so the moon rises
  out of the book.
- Star: four points joined by quadratic curves, centred at (352, 146), 100 wide and 132 tall.
- Book: two page layers, mirrored about x = 256, with outer edges at 75° and 60°. The
  dark gap between the layers is the page edge.

## Colours

| Role       | HEX       | RGB           |
| ---------- | --------- | ------------- |
| Night sky  | `#21094F` | 33, 9, 79     |
| Moon gold  | `#FFC400` | 255, 196, 0   |
| Page cream | `#FFF6D6` | 255, 246, 214 |

Gold and cream on the night sky both pass WCAG AA for graphics (well over 3:1).

## Use

- Keep the icon round and flat: no outlines, shadows on the artwork, gradients or added
  symbols. A soft drop shadow under the whole disc (as on the boot splash) is fine.
- Smallest size: 16 px with `favicon.svg`, 24 px with `logo.svg`.
- Leave clear space of at least a quarter of the disc's width around it.
- Do not put the name, numbers or a mascot inside the circle.
