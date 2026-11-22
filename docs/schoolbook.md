# School book: Zahlenreise 2

The class works through **Zahlenreise 2** (Veritas, Austria, 2nd grade): Erarbeitungsteil 1 (pages 7–100) and Erarbeitungsteil 2 (pages 111–203). The school-book section of the games hub follows that book chapter by chapter, so a parent can open the pages the class is doing this week and practise exactly that.

## How it is organised

- **Chapters** are the book's own division: each one ends with a Mathe-Check (pages 21, 41, 68, 84, 116, 134, 150, 165, 180, 197), and chapter 11 is "Fit für die 3. Klasse" (198–203). On the hub each chapter is a topic tab of the _Zahlenreise 2_ game.
- **Lessons** follow the table of contents. A lesson covers one topic, sometimes two or three pages that belong together, and its card shows the book pages. Ids are `zr2-<first page>` and never change (progress uses them).
- A lesson plays as a castle battle of ten questions, drawn fresh from the lesson's plan every time.
- A lesson can also be a Dragon Duel (`/lesson/zr2-31/duel`): a new sprite each chapter, with ordinary energy (about fifteen right answers), asks the lesson's questions with four near-miss choices. Its sum level picks the lesson's easy, medium or hard round, so a quick child reaches the hard formats; no question comes twice until the lesson has run out of new ones. The stars go to the lesson's card.

## What a lesson may ask

`core/schoolbook/knowledge.ts` records, page by page, what the book has taught: the number range, which kinds of plus and minus (crossing a ten or not, with whole tens, two-digit numbers, …), which times tables and which divisors, halving and doubling, and from page 47 one step in the Hunderterfeld (± 1, ± 10, even across a ten, as in 40 − 1 or 69 + 1). A lesson may only ask what is taught on or before its first page. A child on the 2 times table (pages 31–32) never sees 3 × 5, and sums to 100 do not cross a ten before page 140.

A lesson plan can narrow this further, or widen it where the book does (pages 26–30 multiply small pictures before any table, so that lesson allows products to 20).

## How correctness is checked

`schoolbook.spec.ts` checks every playable lesson the same way. It draws 400 questions from each of the lesson's formats, then checks that:

1. every question is true with its answer, read by an independent parser (`statement.ts`) that understands units, place value, patterns, rounding and ink-blot digits;
2. it has exactly one right answer (all whole numbers up to the lesson's range are tried);
3. it asks nothing beyond the lesson's page: every +, −, × and ÷ step is classified and compared with the knowledge, and every number stays in range;
4. the lesson has at least its `distinct` count of different questions, so playing it again is not the same ten questions;
5. easy, medium and hard rounds each fill a battle without repeats.

## Writing a lesson plan

Plans live in `core/schoolbook/chapters/chapter-NN.ts`, keyed by lesson id. A plan is a list of formats (one kind of exercise each, like `7 × 2 = □`, `□ × 2 = 14` or `16 = □ × 2`) and a `distinct` minimum. Formats marked `'medium'` or `'hard'` are left out of easier rounds. Questions use the castle's English form (`×`, `÷`, `Half of`, `T`/`O`/`H` for place value); the screen shows them the way the child's school writes them (`7 · 2`, `35 : 5`, `4 Z 7 E` in German).

Rules for plans:

- Follow the book's pages: the formats should be the exercises on those pages (number houses, walls written as missing numbers, neighbour facts, key facts, swap facts, fill up to the next ten, units, …), not one format repeated.
- Aim for at least ten times the exercises on the book pages. Most lessons have a `distinct` of 150 or more; a single times table has fewer possible facts, so its lesson mixes more formats.
- A question has one answer. `0 × □ = 0` has eleven and fails the spec.
- Mathe-Check lessons mix the chapter's formats.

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

Pages without sums to work out are practised in other games: shapes and solids (17, 51–59, 172–173) in the Glass Workshop, charts and tally lists (7, 38, 77–78, 138) in the Meadow Count, clock times (128–131) in the Clock Tower, money (117–119) in the Fairy Market, weights in the Giant's Scales, and Rechenmauern (8, 179) in Magic Walls.
