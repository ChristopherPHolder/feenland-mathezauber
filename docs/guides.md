# Guides: the pages people find by searching

Public pages for parents and teachers at `/de/`, `/en/`, `/fr/` and `/es/`. Each one answers something people type into a search engine ("Zahlenmauern", "bridging through 10"), gives them a worksheet to print, and leads into the game that practises it.

## Why they exist

Until December 2026 a search engine could find nothing here. Every address answered with the same empty app page, every title was "Scoluna", there was one address for four languages, and a crawler was sent to the start screen like any new child. A search for the name itself did not find the site.

The guides are finished HTML files beside the app. They need no JavaScript to be read, each language has its own address, and the games stay as they are.

## What we try to rank for

Read from Google's own suggestions in December 2026 (de-AT, de-DE, en-GB, en-US, fr, es). Suggestions say that people search for something, not how often. Search Console will show the real numbers.

- **Not** "math games", "Mathespiele kostenlos" or "jeux de maths" on their own. Large portals hold those. The home pages use the words, but we do not count on them.
- **The names schools use for one idea.** These are precise, a game of ours fits each of them exactly, and few pages offer explanation, worksheet and game together.
- **German first.** The Austrian and German school words are searched a lot and served poorly, and the games follow that curriculum.
- **Printing.** "Arbeitsblatt", "zum Ausdrucken", "à imprimer" and "para imprimir" turn up beside nearly every topic, so every topic page has a worksheet generator.

| Page (`id`)      | German                        | English                        | French                                | Spanish                       |
| ---------------- | ----------------------------- | ------------------------------ | ------------------------------------- | ----------------------------- |
| `number-walls`   | Zahlenmauern, Rechenmauern    | number walls, number pyramids  | pyramide additive, pyramide de calcul | pirámides numéricas           |
| `make-ten`       | verliebte Zahlen              | number bonds to 10             | compléments à 10                      | amigos del 10                 |
| `crossing-ten`   | Zehnerübergang                | bridging through 10            | passage de la dizaine                 | sumar pasando por el 10       |
| `times-tables`   | Einmaleins                    | times tables                   | tables de multiplication              | tablas de multiplicar         |
| `greater-less`   | größer kleiner Krokodil       | greater than crocodile         | plus grand plus petit crocodile       | mayor que menor que cocodrilo |
| `telling-time`   | Uhr lernen                    | telling the time               | apprendre à lire l'heure              | aprender la hora              |
| `remainders`     | Teilen mit Rest               | division with remainders       | division avec reste                   | división con resto            |
| `hundred-chart`  | Hunderterfeld, Hundertertafel | hundred chart puzzles          | tableau des nombres                   | tabla del 100                 |
| `subitizing`     | Blitzblick                    | subitising                     | reconnaître les quantités             | subitización                  |
| `money`          | Rechnen mit Geld              | (none: the game pays in euros) | rendre la monnaie                     | juegos de dinero              |
| `area-perimeter` | Umfang und Fläche             | area and perimeter             | aire et périmètre                     | área y perímetro              |
| `rounding`       | Runden                        | rounding numbers               | arrondir un nombre                    | redondear números             |
| `zahlenreise`    | Zahlenreise 2                 |                                |                                       |                               |

Three articles say why the games are the way they are (`practice-time`, `timers-and-pressure`, `why-no-answers`), and `about` says who makes them and how the pages are written.

## The rules for a page

Google's guidance is plain: many pages made for search engines, with nothing of their own to offer, count as spam, however they were written. So:

1. **One page per question a person really has.** Never one page per level, number or town.
2. **Something to take away** that is not on the next site: our worksheet, our game, or a decision we made and can explain.
3. **Every claim is true and can be checked.** Research and curricula are linked to the source we read. Where the evidence is thin, the page says so. No invented reviews, numbers of players or quotes.
4. **Write each language for its own readers.** Use the words of their schools and their notation (17 : 5 = 3 R 2, 17 ÷ 5 = 3 remainder 2). Leave out what only makes sense elsewhere.
5. **Titles and descriptions promise what the page holds.**
6. The page about a schoolbook stays honest: we have nothing to do with the publisher, and offer no solutions and nothing printed in the book.
7. The pages are written and translated with the help of AI, and `about` says so. Someone who speaks the language should read a page before it is called finished.

## How it is built

Everything is in `guides/`:

- `content/<language>/<id>.md`: the text, with title, description and address (`slug`) at the top. `markdown.ts` reads a small part of Markdown on purpose. Links: `guide:<id>` for another guide, `play:/adventure/…` for a game. Slots: `{{sheet}}`, `{{topics}}`, `{{articles}}`, `{{games}}`.
- `pages.ts`: which pages there are, and the game, picture and worksheet of each.
- `games.ts`: every game with its name and what it practises, in four languages.
- `worksheets.ts`: the twelve kinds of worksheet. The build draws the first sheet into the page, and the same file draws new ones in the browser.
- `images/`: a picture of each game per language, taken by `scripts/guide-pictures.cjs`.
- `render.ts` and `style.css`: the page. `plugin.ts` puts it all into the build, with `sitemap.xml`; `vp dev` serves the pages too.

`guides.spec.ts` checks the links, levels, pictures, translations, lengths and the answers of the worksheets.

A link into the game carries `?lang=` (the app opens in the language of the guide, unless one was picked before) and `utm_source=guide` with the language and page, so the [usage statistics](analytics.md#utm-campaigns) show which guides lead to played levels. Reading a guide is not counted.

### Add or change a page

1. Add the page to `pages.ts` and write `content/<language>/<id>.md`. A language may be left out: the page then has no version there.
2. Change `updated` when the text really changed, never just to look fresh. It feeds the sitemap.
3. Do not change a `slug` once it is live. If you must, redirect the old one in `public/_redirects`.
4. Run `vp test run guides`, look at the page on a phone, and print its worksheet.

A new **game** needs its line in `games.ts` (the spec fails without it). The home pages say how many games there are, and the spec checks that too.

## After a deploy with new pages

- `vpx scripts/index-now.ts` tells Bing and others which pages are new. Google does not take part in IndexNow.
- **Google Search Console** (once, by the owner of the domain): add `scoluna.com` as a domain property, confirm it with a DNS record at Cloudflare, and submit `https://scoluna.com/sitemap.xml`. Do the same in Bing Webmaster Tools, which can import it from there.
- After a few weeks, look at **Performance → Queries**. Pages that are seen but not clicked need a better title. Words with a page around place 8 to 20 are worth improving first. A word with many views and no page of ours is the next page.
- New sites are often slow to be trusted. Links from people who use the games (a school's list of links, a teachers' forum, a directory of free learning games) help more than another ten pages.
