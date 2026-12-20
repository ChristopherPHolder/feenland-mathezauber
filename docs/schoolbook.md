# School book: Zahlenreise 2

The class works through **Zahlenreise 2** (Veritas, Austria, 2nd grade): Erarbeitungsteil 1 (pages 7–100) and Erarbeitungsteil 2 (pages 111–203). The school book has its own page, `/book` (the **School book** item in the site menu), which follows that book chapter by chapter, so a parent can open the pages the class is doing this week and practise exactly that. The games hub leaves the book out.

## How it is organised

- **Chapters** are the book's own division: each one ends with a Mathe-Check (pages 21, 41, 68, 84, 116, 134, 150, 165, 180, 197), and chapter 11 is "Fit für die 3. Klasse" (198–203). On the book page each chapter is a topic tab of the _Zahlenreise 2_ section.
- **Lessons** follow the table of contents. A lesson covers one topic, sometimes two or three pages that belong together, and its card shows the book pages. Ids are `zr2-<first page>` and never change (progress uses them).
- **Practice levels** come before each lesson: 321 of them, four to seven per lesson, so the book has 389 levels (more than five per lesson). Each one practises one or two kinds of the lesson's exercises from particular pages (the 2 times table: lay and count on p. 31, double and swap, the Nachbaraufgaben on p. 32, which times fact gives 14). Their ids are `zr2-<lesson page>-<n>`, numbered in book order, and their cards show their own pages. The lesson card follows them and mixes everything, as before. A Mathe-Check lesson gets one practice level per topic of the check.
- A lesson or practice level plays as a castle battle of ten questions, drawn fresh from its plan every time.
- The hungry crocodile plays a lesson at `/lesson/<id>/crocodile`: twelve snacks that compare the lesson's own worked-out sums with a number close to their result or with another of its sums. Only short sides go on a lily pad (three numbers at most), and every comparison passes the same `beyond()` check as a castle question. Lessons with no sums to work out (pages 18, 19, 33, 74, 113, 177) stay with the other games. Halves read the pond's way, `½ von 16 €`.
- In the Unicorn Rainbow Race (`/lesson/<id>/race`) a lesson is one plain race against the three friends: about twelve sums, drawn round after round from the lesson (Relaxed asks its easy round, Fast its hard one, Auto picks by the child's form). The rivals run at the star cup's pace in every scenery and the track is 210 units, so the race balance simulation gives about 80 s and a near coin flip at Normal (`race-lesson.ts`). In Auto the rivals are set from the child's form, kept per lesson ([Auto pace](games/unicorn-race-flow.md)). Sparkles go to the Stable; the stars count on the lesson's card.

## What a lesson may ask

`core/schoolbook/knowledge.ts` records, page by page, what the book has taught: the number range, which kinds of plus and minus (crossing a ten or not, with whole tens, two-digit numbers, …), which times tables and which divisors, halving and doubling, and from page 47 one step in the Hunderterfeld (± 1, ± 10, even across a ten, as in 40 − 1 or 69 + 1). A lesson may only ask what is taught on or before its first page. A child on the 2 times table (pages 31–32) never sees 3 × 5, and sums to 100 do not cross a ten before page 140.

A lesson plan can narrow this further, or widen it where the book does (pages 26–30 multiply small pictures before any table, so that lesson allows products to 20).

## How correctness is checked

`schoolbook.spec.ts` checks every playable lesson the same way. It draws 400 questions from each of the lesson's formats, then checks that:

1. every question is true with its answer, read by an independent parser (`statement.ts`) that understands units, place value, patterns, rounding and ink-blot digits;
2. it has exactly one right answer (all whole numbers up to the lesson's range are tried);
3. it asks nothing beyond the lesson's page: every +, −, × and ÷ step is classified and compared with the knowledge, and every number stays in range;
4. the lesson has at least its `distinct` count of different questions, so playing it again is not the same ten questions (30 at least for a practice level);
5. easy, medium and hard rounds each fill a battle without repeats.

## Writing a lesson plan

Plans live in `core/schoolbook/chapters/chapter-NN.ts`, keyed by lesson id. A plan is a list of formats (one kind of exercise each, like `7 × 2 = □`, `□ × 2 = 14` or `16 = □ × 2`) and a `distinct` minimum. Formats marked `'medium'` or `'hard'` are left out of easier rounds. Questions use the castle's English form (`×`, `÷`, `Half of`, `T`/`O`/`H` for place value); the screen shows them the way the child's school writes them (`7 · 2`, `35 : 5`, `4 Z 7 E` in German).

Rules for plans:

- Follow the book's pages: the formats should be the exercises on those pages (number houses, walls written as missing numbers, neighbour facts, key facts, swap facts, fill up to the next ten, units, …), not one format repeated.
- Aim for at least ten times the exercises on the book pages. Most lessons have a `distinct` of 150 or more; a single times table has fewer possible facts, so its lesson mixes more formats.
- A question has one answer. `0 × □ = 0` has eleven and fails the spec.
- Mathe-Check lessons mix the chapter's formats.

Practice levels live in `chapters/chapter-NN-steps.ts` (`LessonStep` in `steps.ts`): an id, the pages, an example, a title in all four languages (German in the book's words: Malreihe, Nachbaraufgaben, Schlüsselaufgaben, …) and a plan. A plan mostly reuses its lesson's formats and adds the book's exercises the lesson plan has no format for, with a comment naming the page and exercise. It asks what its lesson may ask, unless its plan narrows that to its own page. The specs also check that every lesson's practice levels are numbered from 1 in book order and sit just before it, that they stay inside the chapter's pages, and that there are five levels for every lesson of the book. On the book page a lesson's card is filed at its last page (`Lesson.bookPage`), so it comes after its practice levels and the other games' levels for the same pages.

## Lesson map

| Chapter                    | Lessons (book pages)                                                                                                                                                                                                               |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 · p. 7–21                | Rechnen bis 10 (7–8) · ZR 20 (9–10) · Rechnen mit Größen (12–13) · Über/Unter 10 (14–15) · Über und unter 10 (16) · Zehnerschritte (18) · Gemischte Zehnerzahlen (19) · Mathe-Check 1 (21)                                         |
| 2 · p. 22–41               | Stibitzgeschichten (22) · Vergleichen (23–25) · Mal und Malnehmen (26–30) · Malreihe 2 (31–32) · Bündeln (33) · Reine Zehner (34–37) · Rechnen bis 100 mit Euro (38–39) · Mathe-Check 2 (41)                                       |
| 3 · p. 42–68               | Malreihe 10 (42–44) · Gemischte Zehnerzahlen (45–46) · Hunderterfeld (47–48) · Plus/Minus bis 100 (49–50) · Malreihe 5 (60) · Längenmaße (61–66) · Mathe-Check 3 (67–68)                                                           |
| 4 · p. 69–84               | Malreihe 1 (69) · Malreihe 0 (71) · ohne Zehnerüberschreitung (72–73) · Ergänzen (74) · ± reine Zehner (75–76) · Verteilen und Teilen (79–82) · Mathe-Check 4 (84)                                                                 |
| 5 · p. 85–116              | Aufteilen (85–88) · Malnehmen und Teilen (89–90) · Nachbar-, Schlüssel-, Tauschaufgaben (92–94) · Malreihe 4 (95–96) · Gemischte Malreihen (97–100) · nächster Zehner (112) · Ergänzen auf 100 (113–114) · Mathe-Check 5 (115–116) |
| 6 · p. 117–134             | Geld (117–119) · Malreihe 3 (120–121) · Mal und Teilen (122–125) · Zeit (129–132) · Mathe-Check 6 (133–134)                                                                                                                        |
| 7 · p. 135–150             | gemischte Zehner ohne Überschreitung (135–136) · reine Zehner minus (137–139) · Zehnerüberschreitung (140–143) · Gewichte kg/dag (144–148) · Mathe-Check 7 (149–150)                                                               |
| 8 · p. 151–165             | Verdoppeln (151–153) · Halbieren (154–156) · Malreihe 6 (157–158) · Malreihe 8 (159–161) · Kopfrechnen, Muster, Klecksaufgaben (162–164) · Mathe-Check 8 (165)                                                                     |
| 9 · p. 166–180             | Zehnerunterschreitung (166–167) · gemischte Zehner mit Überschreitung (168–169) · Unterschied (170–171) · Malreihe 9 (174–175) · Malreihe 7 (176) · Runden (177–178) · Mathe-Check 9 (179–180)                                     |
| 10 · p. 181–197            | Einmaleins-Strategien, Mal und Teilen (182–185) · Rechenwege (186–190) · Zahlenraum bis 1000 (191–195) · Mathe-Check 10 (196–197)                                                                                                  |
| 11 · Fit für die 3. Klasse | the whole year mixed: Teil 1 (198–199) · Teil 2 (200–201) · Teil 3 (202–203)                                                                                                                                                       |

## The book's pages in the other games

Many pages are not sums to work out (clock times, money, weights, charts, shapes, number walls, place value), and the times tables are best drilled by derivation. Each chapter tab ends with **"Diese Seiten in anderen Spielen"**: existing game levels that fit the chapter's pages. A card names the game, the level and the book pages, opens that level directly, and shows the level's own stars and best score.

- The links live in `core/schoolbook/book-links.ts` as `{ chapter, pages, levelId }`, one comment each on why it fits. A magic-walls level is `number-wall-<n>` and opens `/adventure/number-wall?level=n`.
- A linked card's element id is `zr2-link-<levelId>`, so `/games#clock-1` still lands on the clock tower's own card, and older hub links to book cards (`/games#zr2-…`) are redirected to `/book`. Links never carry the recommendation, and a chapter tab's level count and stars count only its lessons.
- A level is linked in one chapter only, and only when everything it asks is taught by the **last** page it names. `book-links.spec.ts` plays 40 rounds of every linked level and reads each sum with the lesson checker (`beyond` against `knowledgeAt`): plus and minus kinds, times tables and sharing rows, halving, number range. It adds what is not a sum: the clock's minute marks by page (o'clock from 128, half past from 130, quarters from 131, nothing finer, no "how long" or "hours later"), whole euros before page 117, kg only on the scales (the book has no g, ml or dials), no diagonal mirror lines, parallelograms or tower plans and views in the Glass Workshop, and single steps on the hundred square (± 1, ± 10) from page 47 in the Hundred Garden.
- Left out on purpose: the castle's own path stages (the lessons are castle battles already), fractions (Fairy Picnic), and levels that would only repeat a lesson's sums in another game.

The pages without a fitting level yet are listed in #471, with follow-ups for dag (#461), lengths and the ruler (#462), the calendar (#463), word problems (#464), Knobelvierecke (#465), Logicals (#466), cents (#467) and solids (#469). The hundred square (#468) has its game since December 2026: the Hundred Garden's levels are linked to pages 47–48, 67 and 200, and the spec reads every blank, arrow and riddle as one step on the square (± 1, ± 10), which the book teaches from page 47; the slanted steps of `garden-7` (± 11, ± 9) are not in the book and stay unlinked.

| Chapter tab | Linked levels                                                                                                                                                                                                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | `meadow-1` (7) · `number-wall-5` (8) · `gondola-4` (14) · `gondola-5` (15) · `glass-1`, `meadow-2` (17) · `star-catcher-4` (18) · `mine-1`, `market-1` (19)                                                                                                                                         |
| 2           | `dragon-duel-7` (22) · `crocodile-1` (23–25) · `crocodile-3`, `crocodile-4` (25) · `meadow-3`, `meadow-4` (38) · `market-2`, `market-6`, `market-8`, `market-9` (39)                                                                                                                                |
| 3           | `crocodile-2`, `star-catcher-5` (46) · `garden-1`, `garden-2`, `garden-11` (47) · `garden-3`, `garden-5`, `garden-6` (48) · `glass-5`, `glass-6` (53) · `glass-9` (58) · `bakery-1`, `dragon-duel-6`, `unicorn-race-7`, `crocodile-13` (60) · `garden-4`, `garden-9`, `garden-10`, `garden-12` (67) |
| 4           | `drums-4`, `dragon-duel-5`, `crocodile-6` (75–76) · `drums-7` (76) · `meadow-5`, `meadow-6`, `meadow-8` (77) · `unicorn-race-21`, `crocodile-16` (81–82)                                                                                                                                            |
| 5           | `bakery-2` (94) · `bakery-5` (95–96)                                                                                                                                                                                                                                                                |
| 6           | `market-3`, `market-5` (119) · `bakery-3`, `unicorn-race-8` (120–121) · `clock-1` (128) · `clock-2` (130) · `clock-3`, `clock-4` (131) · `clock-8`, `clock-9` (128, 131)                                                                                                                            |
| 7           | `mine-5` (140) · `gondola-7` (140–141) · `star-catcher-9` (141) · `treasure-lock-4` (143) · `scales-1` (144) · `scales-3` (144–145) · `scales-7` (146) · `scales-8`, `scales-9` (147)                                                                                                               |
| 8           | `treasure-lock-6` (151–152, 157) · `treasure-lock-8`, `unicorn-race-20`, `crocodile-15` (154–156) · `treasure-lock-9` (151–157) · `star-catcher-7` (46, 156) · `bakery-4` (157) · `bakery-7` (157–158) · `bakery-6` (159–160)                                                                       |
| 9           | `gondola-8` (166) · `gondola-11` (167, 169) · `mine-6` (168) · `mine-9` (169) · `star-catcher-10` (168–169) · `bakery-8` (174–175) · `bakery-9` (176) · `number-wall-4`, `number-wall-10` (179)                                                                                                     |
| 10          | `glass-2` (181) · `bakery-10`, `bakery-11`, `unicorn-race-22`, `crocodile-17` (182–185) · `drums-10`, `drums-11` (184) · `mine-2` (192–193) · `mine-3` (194–195)                                                                                                                                    |
| 11          | `unicorn-race-19`, `unicorn-race-15`, `dragon-duel-8`, `bakery-12` (198–203) · `garden-8`, `garden-13` (200)                                                                                                                                                                                        |

## Staying in the book

A game opened from `/book` belongs to the book until the child leaves the games (`core/schoolbook/book-trail.ts`). Every page change passes through `bookTrailGuard`, a `canActivateChild` on the parent of all routes, so the games' own links need no changes:

- **Back**: the game bar's back link reads "School book" and returns to `/book#<card id>`, and every other way to the hub (the castle's back link, a finish card's All games) is redirected there too.
- **On**: once the game has recorded a result, its way to another level (Next level, the crocodile's next lesson) goes to the next card of the same chapter instead, in whatever game that card plays. After the chapter's last card it goes back to the book.
- **Stay**: a card plays the one level its pages teach, so the child cannot change it. Every game hides its own level picker while a book card is played (`<ui-level-row *appOutsideBook>`, the race's track list too; `shared/outside-book.ts`), and before the round ends any way to another level (a typed address, an old link) lands back on the card. Opened from the hub, the same game keeps its picker. A new game with a level picker must put `*appOutsideBook` on it.
- The winnings dialog's main button reads "Next in the book" (or "Back to the book" after the last card) and goes there; a second button, "Stay here", closes it onto the finish card. The magic walls have no winnings dialog, so their summary shows the same link first.
- The chapter's cards and their order come from `bookChapters` (`core/schoolbook/book-stops.ts`), the same order the book page shows (`book-trail.spec.ts` checks both agree).
- Going back in the browser is never redirected. A page outside the games (the book itself, home, the hub) ends the trail; a games hub card that happens to be a book card never starts one.
