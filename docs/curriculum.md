# Curriculum and level design

Scoluna has 1,012 selectable levels across fifty-eight games (plus the castle's twenty waves and six heats per race track). Every level practises one thing, takes about two to four minutes, and sits in a topic inside its game. Inside each game, levels are listed easiest first.

## How long a level should be

The research on session length for young children is thin. This is what it supports:

- **Short, frequent sessions beat long ones.** Practitioner guidance for primary maths points to about 10–15 minutes a day, split into calm, short sessions. Fluency programmes ask for about 10 minutes, at least three times a week. ([Brilliant parent guide](https://brilliant.org/practice/guides/how-long-should-a-child-practice-math/), [Math Fact Lab](https://mathfactlab.helpscoutdocs.com/article/49-suggested-amount-of-student-usage), [Mathnasium](https://www.mathnasium.com/math-centers/woodbridge/news/effective-daily-math-routine))
- **Spacing helps.** Distributed practice for maths facts is studied directly, for example massed versus short and long distributed practice ([Oklahoma State](https://openresearch.okstate.edu/entities/publication/f6a09b20-c244-4d7a-b05b-681bf3159d5d)), and the general finding is that spread-out practice helps.
- **Attention is the stopping cue.** The common rule of thumb is two to three minutes of attention per year of age, so 14–21 minutes for a seven-year-old. It is an estimate, not a measured result. Guidance also says to stop when answers become rushed or frustration rises.
- **One goal per chunk.** Microlearning guidance for children, mostly from education publishers, suggests 5–15 minute sessions with one clear objective each ([Twinkl](https://www.twinkl.com/news/buzzwords-in-education-2024-microlearning), [Night Zookeeper](https://www.nightzookeeper.com/blog/articles/what-is-microlearning)).

**What we built from this:** a level is a 2–4 minute chunk with one skill, so a 10–15 minute sitting is three to five levels, often across games. Finishing always counts, and stars reward care, not speed.

## Timing per game

These estimates assume a seven-year-old answering steadily, animations included.

| Game                  | One level is                                                                                         | Estimate                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Defend the Castle     | a battle of 10 questions (`STAGE_QUESTIONS`)                                                         | 10 × (8–15 s + spell) ≈ 2–3 min                                                                                               |
| The Hungry Crocodile  | 15 snacks (plain numbers), 12 (one sum), 10 (two sums or tables)                                     | 15 × 6 s ≈ 1.5–2.5 min; 10 × 15 s ≈ 2.5–3.5 min                                                                               |
| Magic walls           | 8 two-brick walls, 5–6 three-row walls or puzzles, 4 walls of four or five rows                      | 8 × 15 s ≈ 2 min … 4 × 60 s ≈ 4 min                                                                                           |
| Unicorn Rainbow Race  | one heat (six per track)                                                                             | 60–90 s per heat; two or three heats in a sitting                                                                             |
| The Treasure Lock     | 6 chests of 2–6 hops each, a second try, the big chest last                                          | 6–7 × 20–30 s ≈ 2–3.5 min                                                                                                     |
| The Potion Cauldron   | 6 potions of 2–5 bottles, the big cauldron last                                                      | 6 × 20–40 s ≈ 2–4 min                                                                                                         |
| The Firework Show     | 12 fireworks and the grand finale, then the show                                                     | 12 × 8–12 s + finale and show ≈ 2–3 min                                                                                       |
| The Star Catcher      | 10 stars (8 on sum levels) and a 3-star finale                                                       | 13 × 6–10 s ≈ 1.5–2.5 min; 11 × 15–20 s ≈ 2.5–3.5 min                                                                         |
| The Mushroom Drums    | 3 verses of 6–10 drums plus a 4-drum solo, about 28 answers                                          | 28 × 2.5–4 s + demos and titles ≈ 2–3.5 min                                                                                   |
| The Fairy Bakery      | 6 trays and the party cake (cut, two pieces, a total)                                                | 7 × 25–35 s ≈ 3–4 min; level 1 (no cut) ≈ 2 min; level 20 ≈ 5 min                                                             |
| The Mountain Gondola  | 8–10 cabins (8 on two-digit levels), the big summit cabin last                                       | 10 × 12–15 s ≈ 2.5 min; 8 × 18–25 s ≈ 3 min                                                                                   |
| The Fairy Picnic      | 6 shares and the big cake (cut, name, compare, join or deal)                                         | 7 × 15–30 s ≈ 2–3.5 min                                                                                                       |
| The Giant’s Scales    | 6 recipe lines and the feast dish (weigh, read, pour or compare)                                     | 7 × 20–30 s ≈ 2.5–3.5 min; level 1 ≈ 1.5 min                                                                                  |
| The Fairy Market      | 6–7 treats and the big buy (two questions a treat on level 5)                                        | 7 × 15–25 s ≈ 2–3 min; spree 7 × 25–35 s ≈ 3–4 min                                                                            |
| The Meadow Count      | 2 counts of 8–21 creatures with chart and 3–4 questions, 1 read                                      | count 30–50 s + chart 20 s + 3 × 10 s, ×2, + 40 s ≈ 3–4 min                                                                   |
| Dragon Duels          | one duel: 33–46 sprite energy, 2–5 a hit (15–19 sums), boss 50                                       | 16 × 7–10 s + attacks ≈ 2.3 min; boss 22 sums ≈ 3.7 min                                                                       |
| The Clock Tower       | 8 events and the midnight bell, up to 2 missed times again                                           | 9 × 12–20 s ≈ 2–3 min; how long and visitors ≈ 3–4 min                                                                        |
| The Glass Workshop    | 5 windows, towers or solids and a showpiece (fewer on the piece levels)                              | 6 × 20–35 s ≈ 2.5–3.5 min; pieces ≈ 3.5–4 min (child model)                                                                   |
| The Gem Mine          | 6 orders and the royal order, plus up to 2 missed orders again                                       | 7 × 15–20 s ≈ 2 min building; 7 × 25–35 s ≈ 3–4 min                                                                           |
| The Hundred Garden    | 5–7 cut-outs, 7 ways, 9–10 finds, 6–7 families or 9 mixed turns, up to 2 again                       | 8 × 15–25 s ≈ 2–3.5 min; finds 10 × 10 s ≈ 2 min                                                                              |
| Beaver Bridge         | 6 gaps and the long last gap (measure, cut, the piece flies)                                         | 7–9 × 15–30 s ≈ 2–4.5 min                                                                                                     |
| The Pattern Weaver    | 6 ribbons and the festival ribbon, plus up to 2 kinds again                                          | 7–9 × 12–30 s ≈ 2–4 min (estimate, no child model yet)                                                                        |
| The Story Theatre     | 5 stories and the grand finale, plus up to 2 kinds again                                             | 6–8 × 20–35 s ≈ 2.5–4.5 min (estimate, no child model yet)                                                                    |
| The Wishing Fair      | 6 guests and the big wish (4 or 5 on the ways levels), up to 2 again                                 | 7–9 × 12–25 s ≈ 2–3.5 min (estimate, no child model yet)                                                                      |
| The Dragon Post       | 5–7 letters and the express letter, plus up to 2 kinds again                                         | 6–10 × 12–30 s ≈ 2–4 min (estimate, no child model yet)                                                                       |
| The Calendar House    | 6 visitors and the big feast, plus up to 2 kinds again                                               | 7–9 × 12–25 s ≈ 2–3.5 min (estimate, no child model yet)                                                                      |
| Dragon Meadows        | 4–7 dragons and the big order, plus up to 2 kinds again                                              | 5–10 × 15–35 s ≈ 2–4 min (estimate, no child model yet)                                                                       |
| The Riddle Express    | 4–6 riddles, the last one the big one, plus up to 2 kinds again                                      | 5–8 × 20–45 s ≈ 2–4.5 min (estimate, no child model yet)                                                                      |
| The Lantern Lake      | up to 3 lakes (one big one on three levels), about 9 lanterns of the child's                         | 9 × 12–20 s and the rival's turns ≈ 3–4 min (simulated turns, estimated pace)                                                 |
| The Penguin Ferry     | 4–5 crowds and the special passenger's, plus up to 2 kinds again                                     | 5–8 × 15–30 s ≈ 2–4 min (estimate, no child model yet)                                                                        |
| The Flying Carpets    | 4–6 carpets, the last one the special one, plus up to 2 kinds again                                  | 5–8 × 20–40 s ≈ 2–4.5 min (estimate, no child model yet)                                                                      |
| The Deep Dive         | 5–7 dives, the last one finds the animal of the level, plus up to 2 kinds again                      | 5–9 × 12–30 s ≈ 2–4 min (estimate, no child model yet)                                                                        |
| Turtle Land           | one land of 3–12 tiles, then 1–6 sums; on the last four levels with a neighbour                      | 3–12 × 8–15 s and 1–6 × 8 s ≈ 1–4 min (land sizes from the child model in `turtle-balance.spec.ts`, seconds are an estimate)  |
| Caterpillar Jam       | 3–4 leaves, each solved in 1–13 moves                                                                | 3–4 × 10–70 s ≈ 1–4 min (moves counted by `jam-leaf.spec.ts`, seconds are an estimate)                                        |
| Washing Day           | 2–3 washes, each with 1–9 socks in the basket and up to 8 to rehang                                  | 2–3 × 15–100 s ≈ 1–4 min (rules checked by `wash-stages.spec.ts`, seconds are an estimate)                                    |
| Who Is Still Awake?   | 2–3 searches, each 4–7 questions and up to 19 lights to put out                                      | 2–3 × 40–80 s ≈ 2–4 min (rules checked by `awake-stages.spec.ts`, seconds are an estimate)                                    |
| The Runaway Planets   | 2–3 skies, rows of rings or trips, each 2–8 moves                                                    | 2–3 × 30–80 s ≈ 1.5–4 min (moves counted by `planets-stages.spec.ts`, seconds are an estimate)                                |
| The Sleepy Robots     | 2–3 robots, each 2–7 parts to turn, flip and fit                                                     | 2–3 × 20–90 s ≈ 1–3.5 min (rules checked by `robots-stages.spec.ts`, seconds are an estimate)                                 |
| The Meerkat Dig       | 2–3 walls of 16 to 64 squares, read from their numbers                                               | 2–3 × 20–100 s ≈ 1–4 min (rules checked by `dig-stages.spec.ts`, seconds are an estimate)                                     |
| Around the World      | 5–6 photos with a flight each, or 3 tours of three stops                                             | 5–6 × 15–40 s ≈ 1.5–4 min (rules checked by `globe-stages.spec.ts`, seconds are an estimate)                                  |
| Snow Dogs             | 6 calls, 3 small finds, 2 fields of long things, 2 matches, 6 fences or 6 twins                      | 6 × 10–20 s, 3 × 30–60 s or 2 × 60–120 s ≈ 1–4 min (rules checked by `snow-game.spec.ts`, seconds are an estimate)            |
| The Nut Machine       | 4–8 nuts to catch, 4 or 5 ways to build or mend, or 3 or 4 machines for up to 8 nuts                 | 4–8 × 10–30 s or 3 × 40–90 s ≈ 1–4 min (rules checked by `nuts-stages.spec.ts`, seconds are an estimate)                      |
| The Butterfly Ball    | 4–6 trios to complete or find, or one or two gardens with 3 to 9 trios                               | 4–6 × 10–40 s, 6 × 15–35 s against Nox ≈ 1.5–4 min (rules checked by `ball-stages.spec.ts`, seconds are an estimate)          |
| The Picky Monsters    | 5 monsters with 6–9 things each, 5–6 with 2–3 test bites, or 3 pairs                                 | 5 × 25–50 s or 3 × 45–80 s ≈ 2–4 min (rules checked by `picky-stages.spec.ts`, seconds are an estimate)                       |
| The Pop-up Book       | 5 words, 3–4 crosswords of 2–4 words, or 3 pages of 4–5 words to fit in                              | 5 × 15–30 s, 3–4 × 40–80 s or 3 × 40–60 s ≈ 1.5–5 min (rules checked by `popup-game.spec.ts`, seconds are an estimate)        |
| The X-ray Clinic      | 5–8 patients: 1–3 things to find, one bone or organ, 3–4 cards, or 3–5 places on the way of an apple | 5–8 × 10–30 s ≈ 1.5–4 min (seconds are an estimate)                                                                           |
| The Little Wilderness | 4–5 places: who has to live here, one or two changes, a food chain, or what happens without a kind   | 4–5 × 15–50 s ≈ 1.5–4 min (rules checked by `wild-stages.spec.ts`, seconds are an estimate)                                   |
| The Dark Doll's House | 4–6 houses: lay the cables, find what conducts, say which lamps will shine, or find what is wrong    | 4–6 × 15–40 s ≈ 1.5–4 min (rules checked by `volt-game.spec.ts`, seconds are an estimate)                                     |
| The Time Museum       | 6–7 things to put in their place, 4–5 halls with something wrong in them, or 3–4 muddled rows        | 6–7 × 10–25 s, 4–5 × 15–35 s or 3–4 × 30–60 s ≈ 1.5–4 min (rules checked by `museum-stages.spec.ts`, seconds are an estimate) |
| The Ghost Hotel       | 4–5 letters of 1–5 sentences                                                                         | 4–5 × 20–90 s ≈ 2–5 min (rules checked by `hotel-stages.spec.ts`, seconds are an estimate)                                    |
| Wet Paint!            | 3–4 towns of 4–13 streets                                                                            | 3–4 × 20–90 s ≈ 2–5 min (rules checked by `paint-stages.spec.ts`, seconds are an estimate)                                    |
| The Sunbeam Palace    | 4–6 halls with 1–6 mirrors                                                                           | 4–6 × 15–60 s ≈ 2–4 min (rules checked by `ray-stages.spec.ts`, seconds are an estimate)                                      |
| The Music Box         | 4–6 machines with 2–9 cogs                                                                           | 4–6 × 15–45 s ≈ 2–4 min (rules checked by `cog-stages.spec.ts`, seconds are an estimate)                                      |
| The Bathtub Harbour   | 5 rounds with 3–6 things, pieces or animals                                                          | 5 × 15–40 s ≈ 2–3 min (rules checked by `tub-boards.spec.ts`, seconds are an estimate)                                        |
| The Wandering Library | 4–5 books with 1–2 pushes each, or a match of 18–23 turns                                            | 4–5 × 15–40 s ≈ 2–3 min, a match ≈ 3–5 min (rules and balance checked by `maze-game.spec.ts`, seconds are an estimate)        |
| The Growing Farm      | 3 trucks of 3–7 nights each, or a match of 10–11 days                                                | 3 × 30–70 s ≈ 2–4 min, a match ≈ 4–5 min (rules and balance checked by `farm-game.spec.ts`, seconds are an estimate)          |
| Agent Chameleon       | 5 messages of 3–7 letters, or 4 where the key has to be found out                                    | 5 × 15–40 s or 4 × 30–70 s ≈ 1.5–4 min (rules checked by `agent-game.spec.ts`, seconds are an estimate)                       |
| Pack My Suitcase      | 4–5 lists, each one or two things longer (up to 12 on endless trips)                                 | 4 × 15–35 s ≈ 1.5–2.5 min; long trips ≈ 3–4 min                                                                               |

The race heats stay at 60–90 seconds because their pace is tuned by simulation (see the race balance notes), and in Auto the rivals follow the child's own form so every race is close ([Auto pace](games/unicorn-race-flow.md)). A track's six heats are its sub-levels.

Round lengths are data, not code paths: `snacks` on each crocodile stage, `walls` in each wall level's rules, and `STAGE_QUESTIONS` for the castle.

## Level map

Ids never change once shipped, because progress and bookmarks use them. New levels got new ids and were slotted into the list by difficulty. The number on a card is its position, not its id.

### Defend the Fairy Castle: 40 stages (`core/practice.ts`)

| Topic               | Stages, easiest first                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Castle waves        | the twenty-wave making-ten campaign                                                                                                  |
| Tens and ones       | 17 = 10 + □ (to 20) · 24 = □ + 4 (to 30) · 68 = 60 + □ (to 100)                                                                      |
| Adding              | make ten 7 + □ = 10 · to 10 · to 20 · across ten to 20 · across ten to 30 · to 100 · across ten to 100                               |
| Taking away         | to 10 · to 20 · across ten 13 − □ = 6 · to 30 · find the starting number □ − 8 = 12 · to 100                                         |
| Times 2 to 5 and 10 | the 2 · the 10 · the 5 times table · ×2 ×5 ×10 mixed · the 3 · the 4 times table · ×3 ×4 mixed · tables to 30 · missing factor to 30 |
| Times 6 to 9        | the 6 · the 7 · the 8 · the 9 times table · ×6 ×7 ×8 ×9 mixed · every table · missing factor to 100                                  |
| Sharing             | half of 14 · half of 48 · ÷2 ÷5 ÷10 (35 ÷ 5) · ÷3 ÷4 · ÷6 ÷7 ÷8 ÷9 · times and sharing (□ × 6 = 42, 42 ÷ 6)                          |
| Mixed magic         | mixed to 30 · mixed to 100                                                                                                           |

The times tables come one at a time, in the order schools teach them, so a child who knows ×2, ×3 and ×4 can see exactly which table comes next and practise it on its own before the mixed stage. A single-table stage asks its table in both orders (6 × 4 and 4 × 6): easy from 1 × to 6 ×, medium from 2 × to 10 ×, hard from 5 × to 10 ×.

Easy, medium and hard stay a separate, remembered choice. For the row-based table stages that mix several rows, easy keeps to ×2…×6 of each row and hard to ×5…×10, and both orders (4 × 7 and 7 × 4) appear. Sharing stages use the same rows and limits, so every division is exact and every half is of an even number.

German and French schools write division with a colon, so `localQuestion` (castle) and `raceSumText` (race) show `35 : 5` and the localized "half of" in those languages. Questions are generated in English form and translated only for display.

### The Hungry Crocodile: 20 levels (`pages/crocodile/comparison.ts`)

| Topic             | Levels, easiest first                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| Compare numbers   | to 10 · to 20 · to 100 · to 1000 (408 ○ 480) · under the leaf (57 ○ 6🍃)                               |
| Work it out first | sums to 10 · sums to 20 · differences to 10 · differences to 20 · two sums to 20                       |
| Up to 100         | the big number buffet (40 + 8 ○ 50) · two calculations to 100 (30 + 15 ○ 50 − 4)                       |
| Times tables      | ×2 ×5 ×10 against a number (5 × 3 ○ 12) · tables to 30 (4 × 5 ○ 3 × 7) · tables to 100 (6 × 7 ○ 8 × 5) |
| Sharing           | halves (½ of 16 ○ 7) · share by 2, 5 and 10 (30 ÷ 5 ○ 7) · times or sharing (4 × 3 ○ 24 ÷ 2)           |
| Look twice        | metres, grams and hours (3100 g ○ 3 kg) · look, don't work it out (30 + 22 ○ 31 + 22)                  |

On a halving side the screen shows a ½ tile, the word "of" in the child's language and a number; the Halves level adds the "forgot to halve" trap (½ of 16 ○ 10). Every division is a times-table fact backwards.

Three levels (`clever-snacks.ts`) cannot be solved by comparing what is written. Under the leaf a digit is covered, and the answer holds whatever digit is there; the leaf blows away when Kiki has eaten. Metres, grams and hours puts the bigger number on the smaller side (90 min ○ 1 h). Look, don't work it out gives two calculations that share a part, so the different part decides, and with − the other way round.

Every level has its own hat.

A snack the child needed help with, or lost to the heron, swims back two snacks later with its sides swapped (`snack-return.ts`, at most three per round, never after the big fish), so a round only ends once each comparison has been seen through on a first try or the cap is reached. While Kiki shakes her head after a wrong pick, further taps are ignored, so tapping all three answers in a row does not get through a snack.

### Magic walls: 20 levels (`pages/number-wall/number-wall.ts`)

| Topic              | Levels, easiest first                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Two-brick walls    | tiny walls to 10 · the top brick to 20 · a bottom brick missing · twin bricks (both bottom bricks hold the same number) · walls of whole tens to 100                                 |
| Three rows         | build it up (only the bottom row given) · one brick missing · two missing · whole tens to 100 · always 100 (down from the top with tens and fives) · two missing with numbers to 100 |
| Wall puzzles       | the wrong brick (find it, then put it right) · which place? (swap loose bricks until the wanted number is at the top)                                                                |
| Four rows and more | a tall tower (build it up) · three gaps to 50 · the giant wall to 100 · the sky-high wall (five rows, up to four gaps)                                                               |
| Times walls        | times walls (two rows, tables to 10) · tall times walls (three rows, up and down) · the master wall (twins, a wrong brick, swapping, times and five rows in turn)                    |

Every wall is checked to have exactly one solution. Missing-brick patterns are `top`, `bottom`, `any`, `buildUp`, `mixed` (one bottom brick plus others) and `down` (never the top). A level's `plan` changes the rules from one wall of the run to the next, so a level can grow, or mix kinds like the master wall.

The kinds that came with levels 12 to 20 (issue #908) each show what is new on the wall itself, in 3D and in the flat scene, and open with a short film once per device:

- **Twins** are violet, wear a bow each and have = between them. They are one answer: tapping, typing and laying go for both. In a wall of three rows the outer brick beside them is hidden too, so being twins is the only way in.
- **The wrong brick**: every brick can be tapped. The spec tries every other single repair of thousands of walls to prove that only one brick can be wrong. The first miss says that the tapped brick is right, the next ones name three bricks that do not fit together, never which of the three it is.
- **Which place?** has no keypad. Tapping two loose bricks swaps them and the sums above change at once; the wanted number hangs on a sign over the wall and stands in the card beside the one there now. Every order that shows it is accepted. A swap that brings the goal no nearer costs the prize for no mistakes, nothing else.
- **Times walls** are blue, with the times sign between their bricks. Adding instead of multiplying and taking away instead of sharing are known slips with help of their own.

The troll's time follows `effortOf(wall)`, which counts a wall in gaps: a wrong brick is worth three, loose bricks one each, and a wall of five rows one more than its gaps.

### Unicorn Rainbow Race: 22 tracks (`pages/unicorn-race/race-questions.ts`)

| Cup (topic)              | Tracks, easiest first                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Meadow · up to 20        | make ten 6 + ? = 10 · adding to 10 · taking away within 10 · plus and minus to 20                                                          |
| Sky · up to 100          | doubles · halves (half of 18) · across ten 8 + 5, 13 − 6 · plus and minus to 100 · two-digit, no carrying                                  |
| Starlight · times tables | ×2 ×5 ×10 · ×3 ×4 · share by 2, 5, 10 (35 ÷ 5) · missing factor · ×6 ×7 ×8 ×9                                                              |
| Castle · missing numbers | missing numbers · hard tables to 9 × 9 (7 × 8, 6 × ? = 54) · two-digit across a ten 37 + 25 · sharing to 100 (42 ÷ 6) · castle cup (mixed) |
| Rainbow · everything     | every table to 10 × 10 · carrying, filling up to a ten 46 + ? = 80 and halves · grand prix (all of it, 63 ÷ 9)                             |

A cup's keepsake needs three of its tracks finished, so the keepsakes children already earned stay theirs now that cups have four or five tracks. Maths that is slower than the rest of its cup gets an `ease` on its track (sharing to 100 has 0.9, the hard tables 0.93, both with a shorter length), so the rivals stay a fair race. Later cups have slower sums, so their tracks are shorter in units (200–220 against the sky cup's 220) to keep every heat inside 60–90 seconds for a child who needs about four seconds a sum. The shadow's par is set for Normal; Relaxed gives it 30% more time and Fast 30% less. Auto, the pace a child races at unless one of the three is picked, sets the rivals and the shadow from her time over par instead, and may ask stretch sums from the harder end of a track's skill; see [Auto pace](games/unicorn-race-flow.md).

### The Treasure Lock: 20 levels (`pages/treasure-lock/lock-puzzles.ts`)

| Topic                | Levels, easiest first                                                                                                                                                                                                                                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hops to 20           | hops of five +5 +5 −1 → 9 · threes and twos +3 +3 +2 → 8 · back from 20: 20 −5 −5 +1 → 11 · fours and one back +4 +4 −1 → 7                                                                                                                                                                                                            |
| Tens tricks          | tens and ones +10 +10 +1 → 21 · the nine trick +10 +10 −1 → 19 · hopping back 50 −10 −1 → 39 · twenties +20 +20 +5 +1 → 46 · up or down from 45 · quarter hops +25 +25 −10 → 40 · nearly ten +11 +11 +9 → 31                                                                                                                           |
| Doubling and halving | doubling magic 1 +1 ×2 ×2 → 8 · halving back 40 ÷2 ÷2 → 10 · dragon hops 1 +1 ×3 ×3 → 18 · treasure master +10 ×2 ×2 −1 → 39 · ones into tens +1 +1 +1 ×10 −1 → 29 · double and halve 40 ×2 +10 ÷2 → 45 · double and back 7 ×2 ×2 −5 → 23 · halves and thirds 90 ÷3 ÷2 −1 → 14 · the thorny crown +25 ×2 −10 +1 → 41, with five thorns |

Every lock is checked by the solver in `lock-puzzles.ts`, which picks targets whose fewest hops fall in the level's `par` range, so a round never asks for more hops than its level allows. The ÷2 spell only works on an even number and ÷3 on a number of the three times table; on any other the button is greyed out with a line saying why, and the solver follows the same rule. Halving levels, and the one with thirds, only pick locks where a ÷ spell is part of every fewest-hops way, thorns included. A gem lies on any number from which the keyhole can still be reached within one hop more than the fewest (`gemSpots`), so it is as often a hop off the best way as on it and never gives away a stop.

The same solver tells the game when Pip has hopped somewhere the keyhole can't be reached from (past it with only + spells, 1 short when +2 is the smallest hop, or behind a thorn). The status then says so and "Back to the start" lights up, without naming any hop. Before the big chest, the lock that won the fewest keys (if any won fewer than three) comes back once, and the better of the two tries counts for that chest. A try that wins keys back flashes the chest's slot in the HUD, and the reward card shows the old and new key counts ("1 → 3").

On the doubling and halving levels (`plan: true`) the child plans first: spells go on a scroll that holds the fewest hops plus two, and one cast hops Pip through them all (`runPlan`). The plan is only checked on casting, so no spell is greyed out while planning. A plan that misses leaves Pip where it ended, shows the numbers it landed on, and costs one key (`lockKeys`); after two misses the child may hop that lock one spell at a time, for one key. The level card plays a short film on a made-up dial (`lock-demo.ts`), and the ? button replays it during play.

### The Potion Cauldron: 20 levels (`pages/potions/potion-puzzles.ts`)

| Topic                  | Levels, easiest first                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plus and minus         | plus or minus? 9 − 4 → 5 · three bottles 8 + 5 − 3 → 10 · four little bottles · friends of ten 27 + 3 − 10 → 20 · fives and tens 35 + 25 − 20 → 40 · big bottles 48 − 23 + 17 → 42 · five bottles with + and −                                                                                                                                    |
| Times potions          | times potions 2 × 5 + 3 → 13 · no plus 4 × 6 − 5 → 19 · four bottles 3 × 4 + 2 − 1 → 13 · times twice 3 × 5 + 2 × 9 → 33 · three candles: +, − and ×, each once                                                                                                                                                                                   |
| Sharing and all spells | sharing potions 12 ÷ 3 + 2 → 6 · share and take away 24 ÷ 4 − 2 → 4 · times, then share 6 × 4 ÷ 3 → 8 · potion master with all four spells 8 ÷ 2 × 3 + 1 → 13 · three spells, no plus 18 ÷ 3 × 5 − 7 → 23 · five bottles 10 ÷ 2 × 6 + 3 − 1 → 32 · four candles: all four spells, each once · Olli’s surprise shelf, every potion of another kind |

On the candle levels (`once: true`) every spell can be cast one time only in a potion; its button goes out, and undoing the mix lights it again. The solver counts the spells that are left, so a mix that uses one up too early fizzles like any other dead end. "Times twice" only takes potions that cannot be brewed with a single ×. The surprise shelf borrows its six potions from six other levels (`mixed`), and Olli's hint is the one for the kind on the shelf.

A potion is built by mixing random bottles with random spells, so it always brews, and the solver in `potion-puzzles.ts` then checks it: the potion never equals one of its bottles, and a level's `needs` spells (− for three bottles and friends of ten, × for the times levels, ÷ for sharing, × or ÷ for the master and five bottles) must be part of every recipe. Friends of ten puts two bottles that make a full ten (7 and 3, or 27 and 3) beside tens bottles and asks for a round number; since adding everything never brews it, the two friends have to be mixed into a ten or taken away together. Five bottles is the top challenge: the first mixes are forgiving, but only a plan that works backwards from the cauldron gets the last bottles right (a child mixing at random fizzles about 16 times a potion there, against about 3 on friends of ten). The built recipe keeps to table facts (no ×1, nothing past 10 × 10, sharing only within the tables), though a child may brew a potion any way that works. A bottle never goes empty or below zero, never holds more than the level's limit, and only shares evenly; a bottle the chosen spell cannot pour in is greyed out with a line saying why.

A potion brewed after a fizzle comes back before the big cauldron with the same bottles and a new number (`encorePotion`), at most twice a round. Brewing it without a fizzle wins one star back for the potion it came back for; encores add no stars of their own, so a round still counts six potions.

### The Fairy Bakery: 20 levels (`pages/bakery/bakery-stages.ts`)

| Topic             | Levels, easiest first                                                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Friendly trays    | read the tray (×2, ×5, ×10, 2–5 rows, no cut) · turn it round 5 × 7 = 7 × 5                                                                   |
| One more row      | ×3 = ×2 + a row 3 × 6 = 2 × 6 + 6 · ×6 = ×5 + a row 6 × 7 = 5 × 7 + 7                                                                         |
| Doubling          | ×4 = double ×2 · ×8 = double ×4 (up to three cuts) · ×6 = double ×3                                                                           |
| Fill the tray     | how many rows? ? × 4 = 24, fill the rows · any tray you like ? × ? = 24, then a second shape for a bonus                                      |
| Ghost rows        | ×5 = half of ×10, five ghost rows · ×9 = ×10 − a row, with one ×4 = ×5 − a row order · ×8 = ×10 − two rows, with one ×3 = ×5 − two rows order |
| Big trays         | ×7 = ×5 + ×2 · nearly a square 7 × 6 = 6 × 6 + 6 · your choice (×3, ×4, ×6–×9 up to 60) · a mouse was here 6 × 7 − 2 × 3                      |
| Baker’s challenge | area model, all facts to 100 · master baker (missed facts first, then the hardest; needs ★★★)                                                 |
| Giant trays       | past ten rows 14 × 6 = 10 × 6 + 4 × 6 (11–16 rows, up to 120) · cut both ways 13 × 12, four pieces (11–14 by 11–14)                           |

The levels with the ids 13–20 came later (issue #908) and stand where they belong; the numbers below are the ones a child sees.

The bakery is the "derive" step between the friendly facts and recall: the child cuts a tray along a gap into trays they know, names each piece from four choices, then types the total. Any cut along a gap is right; the level's trick only decides which gap glows and which cut earns the clever-trick bonus. Trays fade from cookies (1–6) to cookies with labelled sides and 5 × 5 blocks (7–16, 19) to a bare area model (17, 18 and 20, with a "Show the cookies" switch). From level 13 most baked trays can be cut another way for a bonus, and both sums then show side by side (35 + 7 = 42 and 30 + 12 = 42). From level 3 every tray with a knife offers "I know it!": the child may say the total from memory for a bonus and a star on its slot, and a slip hands the knife back. The master baker (level 18) is the step to recall: every tray starts on the number pad, only trays said from memory count towards its stars, and a tray that needed the knife counts as missed. A fact the child slipped on comes back two orders later in the same round and early in the next round of any bakery level whose range includes it, and in the other games that ask it ([the memory of facts](facts.md)). Help never shows a product: it names the rows' pattern, restates the child's own piece values, and then shows a recipe card with other numbers.

Levels 8 and 9 turn the question round: the order says how many cookies, and the child fills an empty tray by tapping a row, dragging its corner or with + and −. "Any tray you like" only asks for numbers with at least two shapes on a 10 × 10 tray; the same tray turned round is not another one, and the second tray can be skipped. On level 16 a mouse has eaten a corner (at most half of the rows and columns): first the full tray, then the bite, then the difference. The giant trays stay out of the 10 × 10 menu board and the memory of facts. "Cut both ways" needs a second cut across the first, which gives the four pieces of the written multiplication.

### The Firework Show: 20 levels (`pages/fireworks/firework-levels.ts`)

| Topic          | Levels, easiest first                                                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| First sparks   | dice sparks 1–6 · little groups 1–5 (lines, triangles, squares, small clusters) · only the stars (stars among round sparks, count the stars)   |
| Fives and tens | five and more 5 + 3 = 8 · ten-frames 1–10 · make ten (count the empty spaces, 0–9) · behind the cloud (7 in all, 3 glow, how many are hidden?) |
| Two bursts     | two dice 4 + 3 = 7 · ten and more 10 + 4 = 14 · one after the other (the second rocket rises when the first burst is gone)                     |
| Doubles        | mirror doubles to 10 + 10 · double and one more 6 + 7 · doubles both ways (one more, one less, doubles)                                        |
| More and fewer | in and out of the cloud (a cloud covers the burst, then sparks fall out or fly in) · the longer row (how many more? 7 − 4 = 3)                 |
| Big pictures   | twenty-frames and rows of five, 11–20, with a shorter look · find the ten (three bursts, two of them make ten) · same bursts (3 × 4)           |
| Grand show     | rows of ten, 21–59 (tap the tens, then the ones) · the grand show, every pattern mixed to 20                                                   |

The ids are in the order the levels were made, so the strip runs 1, 2, 13, 3, 4, 5, 14, 6, 7, 15, 8, 9, 10, 16, 17, 11, 18, 19, 20, 12 (`firework-stages.ts`).

The game trains conceptual subitizing: seeing a number as groups instead of counting by ones. Patterns follow the arrangement order from Clements (1999): dice faces, then five- and ten-frames, two groups side by side, doubles as mirror images, near doubles and twenty-frames. Every pattern is rotated, mirrored and recoloured (and jittered a little from level 3), so no picture becomes memorised, and the same picture, answer or colour never comes twice in a row. Two-burst fireworks differ by place and spark shape (round and star), never by colour alone; a near double "one less" shows the missing spark as a hollow ring.

A firework that asks something of its own shows it as a picture sign in the corner of the sky (`firework-sign.ts`), and the status line asks the same in words. The cloud in "behind the cloud" always has the same size, so it says nothing about what it hides. Fireworks in two steps (one after the other, in and out of the cloud) tell their story on their own clock (`firework-story.ts`), which the 3D world, the flat sky and the film share; the pad opens when the question can be answered, and a second try or a peek plays the whole story again. The film on the start card always shows the level's own kind of firework.

Only the look is timed, never the answer. Three remembered paces set how long a burst glows (Gentle glow 3 s with free peeks, Glow 2 s, Pop 1.5 s); within a round the look gets 0.2 s shorter after three first looks in a row and 0.3 s longer after a miss or a peek, kept inside the pace's range (2.5–4 s, 1.5–2.5 s, 1–2 s). Two-burst fireworks glow 0.4 s longer, three bursts, equal bursts and rows of ten 0.7 to 1 s longer. The twenty-frames start a little shorter and the grand show at the pace's shortest look, and the grand show needs three stars to master.

A show fills the whole screen: the sky, the harbour town and the lake lie behind the bars, and the camera frames what the deck with the spark pad leaves free (measured, `SkyRoom`). The harbour is built up by the round itself: every firework sends a paper lantern in its colour out on the lake and lights more windows, up to the finale. Nothing that could be counted by mistake stands in the burst area, and banners appear over the water. The flat scene draws the same place.

### The Star Catcher: 20 levels (`pages/star-catcher/star-levels.ts`)

| Topic           | Levels, easiest first                                                                                                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Small bridges   | numbers to 10, every post numbered · find the middle (only 0, 5, 10 written) · bridge to 20, teens past the middle                                                                                                                          |
| Bridges to 100  | tens with 50 as the middle · small numbers with every ten written · neighbours of a ten (59, 61) · only the ends written · a piece of the bridge that does not start at 0 (40 to 60)                                                        |
| Sums in the sky | the frog's jumps, each from where the last one landed (+ 5 from 8) · sums and differences within 20 (8 + 5) · tens sums and 47 + 5 · estimate two-digit sums (38 + 25 is about 60) · tables (6 × 7)                                         |
| Big bridges     | bridge to 1000 with 500 as the middle · what do the posts count? (only the ends written, steps of 2, 5, 20, 25 or 50) · mystery bridge, the far end hidden, count steps of 10 or 100 · the telescope (347 on 0–1000, then again on 300–400) |
| Special bridges | below zero (−10 to 10) · parts of one (3/4 on a bridge from 0 to 1) · a new bridge every time (every star another kind)                                                                                                                     |

The generator spreads a round's numbers across the bridge, one from each equal slice, because feedback works by adding local reference points. The level numbers in this section are the ids (`star-catcher-5`); 13–20 came later and stand between the others. Levels 5 and 11 put at least 30% of their stars in the squash zone (11–30 and 100–250), where children squeeze big numbers toward 0, and level 11 starts with three hundreds. Level 6 adds two pairs either side of a ten (59 then 61) against left-digit bias. No number repeats within a round until a small pool (1–9, the nine tens) runs out, and then never twice in a row. Stars avoid the last 3% at either end except on levels 1–2. Sum levels make sure every result stays on the bridge. The catch and golden windows are shares of the bridge (±10%/±3% on the small bridges down to ±7%/±2%), and from the third miss on a star the catch window widens by half its size each time, up to a quarter of the bridge each way, so a child is never stuck; the star is still only caught where its number belongs. A miss says which way and whether it was nearly there (within two catch windows) or far off, and leaves a mark on the bridge where that try landed, so the child can close in between tries; nothing ever marks the star's own spot. On a level that already has three stars Nova takes her small net: catch and golden windows are 65% as wide (`SMALL_NET`) and every catch with it adds 5 points before the doublings. It is only for the first try of each star; after a miss the big net is back for that star. With a pace on, the stardust meter flickers and the trail sputters in the last quarter of the fall, with a soft sound at 75% and 90%. A star that took more than one try comes back once, two stars later and before the finale, as a close neighbour (within 6% of the bridge, in the level's own steps; a sum gets a new sum), up to two per round. From level 5 on, about one star in five is another item type: where did it land (pick the number of an unlabelled star), which is further (two numbers either side of a landmark), and on levels 6–7 a middle star.

Levels 13–20 (`star-special.ts`) each change the bridge itself. On 13 fog hides where the piece goes on; each star brings another piece, never the one before. On 14 a frog sits on its number and jumps with each caught star, about half of the jumps over the ten and never straight back. On 15 stars carry tables from 2 × 3 to 9 × 10, and a pair compares two products. On 16 the boards between the ends are blank; steps of ten are left out because children guess them. On 17 every number comes twice, roughly on the long bridge and at once again on its hundred through the telescope, and the finale zooms once more, to its ten; a star that comes back never parts a number from its close-up. On 18 about three in four stars are below zero, the catch window is narrow enough (±4.5%) to leave out the post next door, and a landed star always offers its mirror number (−4 or 4). On 19 fractions have up to eight parts, the first two are halves and quarters, about one in five goes by a second name (2/4), and a caught star lights its parts of the bridge. Pairs there compare one part each (1/3 or 1/4) or one part missing (2/3 or 3/4). On 20 every star brings its own bridge with that level's window, help and pace; nine kinds, never the same twice running. The order in the list is 1–7, 13, 14, 8–10, 15, 11, 16, 12, 17–20.

### The Mountain Gondola: 20 levels (`pages/gondola/gondola-stages.ts`)

| Topic             | Levels, easiest first                                                                                                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fill the cabin    | one empty seat 9 + 4 → 10 + 3 · two empty seats 8 + 5 · sevens and sixes 7 + 6 · either order 5 + 8 → 8 + 5 · in your head 8 + 7                                                                          |
| Down the mountain | back to ten 13 − 5 → 10 − 2 · take from the ten 13 − 9 → 1 + 3 · up and down, mixed 8 + 6 and 14 − 6 · the little tour 8 + 5 → − 6 → + 7                                                                  |
| Bigger mountains  | bigger mountain up 47 + 6 → 50 + 3 · bigger mountain down 43 − 6 → 40 − 3 · tens and a bridge 38 + 25 → 40 + 23 · tens and a bridge down 63 − 25 · over the hundred 94 + 8 · back below a hundred 103 − 6 |
| Clever tricks     | the express 34 + 9 → 44 − 1 · express both ways 63 − 9 → 53 + 1 · who got on? 28 + □ = 35 · the grand tour to 100 · mountain master (mixed, numbers only)                                                 |

Every cabin holds ten, in two rows of five. Every item crosses a ten (the generator filters for it), no item repeats in a round, and the last cabin is a big summit cabin from a harder pool that pays double. Single-digit levels play 8 or 10 cabins with four answer buttons; levels 1 and 2 have only 8 different sums, so they play 8. Two-digit levels play 8 cabins with a number pad laid out in fives. The split must fill the cabin exactly (or, from level 6, take everything from a full ten; from level 10, send the express): a wrong split bounces a bunny off or jams the door, and after two slips Gusti shows a picture card with other numbers. The levels up to 20 show bunnies, the bigger mountains show full tens as "10" cabins, and the clever tricks and the head sums show numbers with a split diagram and a "Show the bunnies" button. Within a level, three quick first-try turns in a row bring a snow tarp over the cabins until the next miss. Eight levels came in December 2026 (`gondola-13` to `-20`); they stand where they fit, so the number a child sees is the place in the list. On a tour every cabin starts with the last answer, which the sum shows only as an arrow: the child remembers it, can read it off the cabins, and sees it in the sum after a slip; a missed sum comes back right before the summit cabin, so the thread breaks only once. The missing number is found in the same two steps (28 to 30, then on to 35, so 2 and 5 is 7): the buttons go to 9 whatever the group, the split diagram keeps its top empty, and stopping after either part gets its own hint. Reading a plus as a minus is named too. Over the hundred the ten full cabins on the cable are the hundred. Every finished level adds one of twenty buildings to the summit village. Level 10 asks for +9 and +8 rather than the issue's +11, because +11 only crosses a ten after a number ending in 9. Round stars come from first-try splits (three for 75%, two for half), and the master level needs three to be mastered.

### The Fairy Picnic: 20 levels (`pages/picnic/picnic-stages.ts`)

| Topic           | Levels, easiest first                                                                                                                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fair halves     | halves (cut in two, and "is it fair?") · quarters (halve the halves) · thirds and sixths · eighths (halve the quarters)                                                                                                       |
| Name the piece  | one of many ½ ⅓ ¼ ⅙ ⅛ · more than one piece ¾ ⅔ ⅝ · ribbons (fractions of a length, fifths and tenths too)                                                                                                                    |
| Who gets more?  | more friends, smaller slices ⅓ > ⅙ (pictures, then under a cloth) · same size? ½ = 2⁄4, ⅓ = 2⁄6 · same size or same number (⅝ and ⅜, ¾ and ⅜) · more or less than a half? ⅝ > ½                                               |
| Pieces together | a whole is all the pieces 4⁄4, and what is left · pieces together 2⁄8 + 3⁄8 · pieces eaten up 5⁄8 − 2⁄8                                                                                                                       |
| Sharing groups  | berries for everyone (½ ⅓ ¼ of a group to 24) · bigger baskets (to 60) · some for later ¾ of 12 · a litre, an hour, a metre (½ litre = 500 ml, ¾ hour = 45 minutes) · one plate, whole basket (¼ is 3, so the basket held 12) |
| The big picnic  | picnic master (everything mixed; needs ★★★)                                                                                                                                                                                   |

The picnic is the first fractions game and leads with cutting and sharing objects, not number lines (a fraction number-line game showed no transfer in a 2022 randomised trial). Pies, cakes, honey bars and ribbons have twelve cut marks, so every cut task (2, 3, 4 or 6 friends) snaps to a fair answer and an unfair one is always possible; a pie keeps its top cut, so n friends take n − 1 cuts, the same as a bar. A cut is a tap on a mark or a finger slid like a knife (from the middle of a pie to its rim, right across it for two cuts at once, or down across a bar), snapping to the nearest mark. Quarters start halved on their first two shares ("halve the halves"). Naming offers four fractions that are real slips (the shares the other way round, one piece more or fewer, a neighbour unit fraction) and never one that is the same amount as the answer; picking a plate always offers the share cut unfairly, the wrong number of pieces and the wrong jam. Comparisons on level 7 are unit fractions only, the last three under a cloth so the child reasons from the number of friends; level 8 mixes three equal pairs with three pairs that only look alike, and offers "the same". Berries are dealt in handfuls to every plate at once (1 or 2 each, 5 and 10 on the bigger baskets), so a share is always fair and the question is what one plate, or the friends' plates when some are kept for later, holds. Help names what to look at, never the answer: the smallest and biggest piece side by side after an unfair cut, and marked on the food itself until the next cut, the bottom or top number after a wrong name, "More friends, so each slice is …" for the child to finish after a unit comparison, and "count one plate" after a wrong group answer. A right unit comparison says why ("fewer friends, bigger slices"), and the 3D picnic seats each blanket's own friends round its pie and hands every one of them a slice. On every other share the guests sit round the blanket with a plate each, and the slices land on the plates and get eaten in bites. The first slip on a share brings a share like it back two shares later as a "second helping" (the same friends, fraction or kind of comparison with a new food or new numbers), never in place of the cake. Eighths are cut on a pie or cake with sixteen marks, from quarters, then from halves, then from the whole. "Same size or same number" keeps either the bottom or the top number the same, so the child has to look at both. In "Pieces together" the pieces always have the same size; two friends' pieces lie side by side in two colours, and one wrong answer always adds the bottom numbers too (2⁄8 + 3⁄8 = 5⁄16), which the help meets with "The pieces stay the same size". The rest of a whole is never as much as was eaten. Fractions of measures use a lemonade jug, a clock and a one-metre ribbon and only fractions that come out whole; the wrong answers are one part, the other parts, the bottom number read as an amount and an hour read as 100 minutes (issue #315). Fractions are always stacked (`ui-fraction`) and spoken as words in all four languages.

Three more levels (issue #908). **More or less than a half?** (`picnic-18`) puts one plate next to half a cake, so a child compares with a half instead of counting pieces. **Pieces eaten up** (`picnic-19`) takes some pieces away from a named share, all of one size. **One plate, whole basket** (`picnic-20`) turns the question round: one plate holds a third, how many were in the basket? The other plates fill at the end, so the child sees why. A lion, a cow and a penguin join as the new friends.

### The Giant’s Scales: 20 levels (`pages/scales/scales-levels.ts`)

| Topic           | Levels, easiest first                                                                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Heavy and light | which is heavier? (by the tilt, then by labelled sacks) · the heaviest of all (three, then four things, weighed two at a time) · level it with blocks (1 and 5)   |
| Kilograms       | kilogram weights 1, 2, 5, 10 kg (fewest weights) · read the scale in kg (marks of 1 or 2)                                                                         |
| Grams           | grams with 100, 200, 500 g, one line a whole 1 kg · read the kitchen scale (marks of 50/100) · half and quarter kilos ¾ kg = 500 g + 250 g                        |
| Both sides      | same on both sides 7 + □ = 4 + 5 · balance puzzles □ + □ = 14 · no weights today (1 pumpkin = 3 honey jars, so 2 pumpkins = ?) · times on the scale 3 × 4 = □ + 2 |
| Pour it         | jugs of 1 l and 0,5 l · millilitres with 1 l, 500 ml and 250 ml jugs · the measuring jug (read ml, then what is missing up to the line)                           |
| The feast       | weights on both pans (2 kg with only 3 kg and 1 kg) · giant’s feast: every kind mixed, three stars to master it                                                   |
| Dekagrams       | lay 82 dag with 50 to 1 dag weights · fill up to a kilogram 72 dag + □ = 1 kg · the recipe: equal boxes, twice as much, what is left of 1 kg                      |

A round is six recipe lines and a feast dish that pays double. The beam is the only feedback: Bramble holds it level while the child puts weights on, and when they tap Weigh it swings (a damped spring, past level and back) toward the heavier side, with the help line naming the side that went down, never how much is missing. A wrong mystery-box number is swapped onto the pan as a weight of that number, so the tilt answers it. A wrong dial reading only says to count the marks from 0 to the first number; dials always point at an unnumbered mark. Pouring says over or under the line. Generators are checked by tests to always be solvable with the weights or jugs offered, within twelve pieces; the fewest-weights bonus uses an exact coin-change solver. Equations stay within 20 and mystery-box scales within 40 kg. Amounts are written with the locale's decimal comma (1,5 l in de, es and fr) and 1000 g shows as 1 kg. The dekagram levels follow pages 145–148 of the school book (1 kg = 100 dag, the unit Austrian kitchens and markets use): whole tens first, one line a whole kilogram, and a feast dish that takes five weights or two steps. They stand after the feast, because children elsewhere never meet the unit, and the feast does not mix them in. Round stars come from first-try lines (three for six of seven, two for four), and three first tries in a row make the pot glow gold and double points until a slip.

Round 2 (issue #908, December 2026) brought the game to twenty levels. In "The heaviest of all" (stage 16, `OrderTask`) the child decides what goes on the pans: two at a time, and one has to come off before the next goes on. The answer row wakes up after one weighing fewer than there are things, because before that nobody can know; doing it in exactly that many earns the bonus. "Half and quarter kilos" (stage 17, `parts`) writes the recipe as ¼, ½ and ¾ kg and the weights in grams, and on two lines the other way round. "No weights today" (stage 18, `trade`) hangs up what a big thing weighs in small ones, as pictures; later small ones already lie beside it, and in the end a pumpkin is told in melons and a melon in jars. "The measuring jug" (stage 19, `JugTask`) has marks of 50 or 100 ml, and a red arrow beside them shows the exact height, since water seen from above looks higher than it is. On three lines a pink line asks how much is missing; typing the water or the line itself gets its own hint. "Weights on both pans" (stage 20, `either`) has two to four weights, one of each. The specs prove that no pile on one pan can do it and that at least one weight must lie next to the food. The feast mixes in stages 17, 18 and 19.

### The Fairy Market: 20 levels (`pages/market/market-levels.ts`)

| Topic           | Levels, easiest first                                                                                                                                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Coins and notes | coin by coin (1 € and 2 € up to 10 €) · notes join in (up to 20 €, fewest coins)                                                                                                                                                                                               |
| Enough money?   | can the hero buy it? (purse against price up to 20 €)                                                                                                                                                                                                                          |
| What's left?    | what's left? (purse up to 10 €) · shopping spree (20 €, enough? then what's left)                                                                                                                                                                                              |
| Adding up       | two treats (add two prices up to 20 €, then pay the total) · shopping list (three treats from 20 €: total, then what's left)                                                                                                                                                   |
| Change          | change from 10 € (count up from the price) · change from 20 € (count up through a ten) · the hero at the till (count out change to a customer, fewest coins)                                                                                                                   |
| Plan and save   | party plan (10 €: the cupcake is a need, add up to two wants that fit, then what's left) · the wish jar (save pocket money day by day: how much more is needed?)                                                                                                               |
| Euro and cent   | the small coins (prices under 1 € with 50 to 1 c, fewest coins) · change from 1 € (45 c + □ c = 1 €) · the comma (price 1,40 €, purse 1 € 4 c: enough?) · bakery prices (2,70 € in euros and cents, fewest coins, three stars) · change with cents (3,60 € → 5 €, three stars) |
| Clever shopping | what does one cost? (3 ribbons for 6 €) · the better offer (4 for 8 € or 5 for 15 €, later three offers) · as cheap as possible (fill 8 places from singles and packs, three stars)                                                                                            |

Money is in euro values drawn in the game's own style, whole euros first. The last topic brings in cents: prices under a euro read "45 c", then the tag has a comma (1,40 €) while the purse says 1 € 4 c, so a child has to know which digit is worth what. Coins keep the size order of real ones (5 c is bigger than 10 c) and the smallest three are copper. The purse shows every coin on the coin levels and the first three "enough?" turns, then only a tag with its amount, so the child moves from counting coins to working with numbers. The tray never shows a running total and screen readers hear the coins on it, not their sum, because counting is the skill. Paying too little or too much gets a rule ("Olli needs a little more", "take a coin back"), never an amount; typing the price, the whole purse or purse + price for "what's left" each get their own hint. A missed turn comes back two turns later with a different treat (the spree keeps its order, because its purse carries over). Level 2 pays a bonus for the fewest coins; level 5 refills the purse to 20 € after a treat that costs too much, and needs three stars to be mastered. Adding up shows the list with each price; typing one treat's price or forgetting one treat on a list of three get their own hints, and once the total is right the game says it, since the child found it. Each level card plays a short film with made-up numbers (coins counted onto the tray, a purse against two prices, hops counted up to the purse, a price counted on), and `?` opens it during play while the sun waits; when the turn on screen uses the film's numbers the film shows another set. Change asks for the change as a typed amount (adding the price on, typing the price or typing the note each get a hint that names the rule, never a number); at the till the roles swap: a fox, rabbit, hedgehog or squirrel pays with the smallest note that covers the price, and the hero (the player's avatar) counts the change out of a till drawer that can always make it, with a bonus for the fewest coins. Plan and save brings in the money habits the frameworks ask for at this age: needs before wants (any party plan within the budget is right, so the child chooses; more than the budget or more than two wants get a hint) and waiting and saving for something (the jar fills with the day's pocket money, typing what is in the jar or the whole price get their own hints, and the last day buys the wish). Clever shopping (`market-offers.ts`) compares what one costs: every pack shares out into whole euros, every "best" is the only best one, and twice a round the best offer has not the smallest price, so neither "take the cheap one" nor "take the big one" works. In the last level the child fills places from singles and packs; once a round the single ones are the clever choice, and buying more than needed never costs less. The hints name what to compare (the number, the price, or what one costs), never the offer.

**Change with cents** (`market-20`, issue #908) puts the hero back at the till, now with cents: tens first, then fives, then a 10 € note. The last customers add a small coin of their own (3,20 €, paid with 5 € and 20 c), so the change comes out in whole euros, as shoppers do.

### The Clock Tower: 20 levels (`pages/clock/clock-stages.ts`)

| Topic         | Levels, easiest first                                                                                                                                                                                                                                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Full and half | o'clock 3:00 · half past 3:30 (German "halb vier")                                                                                                                                                                                                                                                                                                                             |
| Quarters      | quarter past and to 3:15 · 3:45 · all the quarters 7:45 · only the short hand 3:00 · 3:30                                                                                                                                                                                                                                                                                      |
| Minutes       | five-minute steps 4:25 · clock to digital 8:40 (type it) · to the minute 2:17 · the clock in the mirror                                                                                                                                                                                                                                                                        |
| Day and night | afternoon times 15:00 (24-hour clock) · morning or evening? 7:00 · 19:00 (read the sky)                                                                                                                                                                                                                                                                                        |
| How long?     | whole hours later 3:30 + 2 h · fast or slow? (the clock is 10 minutes slow) · minutes until 3:40 → 4:15 (time line) · how long ago? 6:15 ← 5:40 (count back) · ready in time 4:15 − 40 min · minutes to hours 90 min = 1 h 30 min · across noon 11:40 → 13:05 (24-hour clock) · a day at the tower 9:30 · 15:00 · 19:00 (who comes first?) · tower master (mixed, three stars) |

When the bell rings, the village does what the clock says: a small scene of the event rises beside the balcony (`clock-moments.ts`, one for each of the thirteen events: the rooster crows, the bakery bakes, the firework show bursts over the tower, and the midnight bell lights every window) and sinks again with the next time. With calm motion it stands there finished. A candle that burnt out puts a nightcap on the sleeping Pip.

The time maths and the spoken wording per language live in `clock-time.ts` and are tested on their own, including German _halb_ (3:30 is "halb vier", 3:25 "fünf vor halb vier"), French _et demie_, _moins le quart_, _midi_ and _minuit_, and Spanish _y media_ and _menos cuarto_. Times not on a five-minute mark are only shown digitally. Each round is eight different events in the order of the day plus the midnight bell, each at an hour that suits it (breakfast in the morning, fireworks in the evening), so the sky makes sense on the 24-hour levels; no clock picture repeats within a round and no two events share a time of day. The kinds of turn a level mixes take turns (set the hands, pick from three, type the digital time, how long), and pick-from-three offers the mix-ups children really make: the hour after (the _halb_ slip), the hands swapped, the quarter the wrong way round, or the other half of the day. Wrong choices keep to the minute words the level teaches (on the o'clock level the hands-swapped slip is "twelve o'clock", never "twenty to one"), and a slip to the next hour gets its own rule: "halfway to the next hour" at half past, "the next hour has not come yet" for quarter to and the other "to" times. "Minutes until" always starts before a full hour so the first hop on the time line goes to it; durations run from 15 minutes to just under two hours. The child builds the hops on the time line: tap where each hop lands (the full hour first, then one whole hour at a time, then the end), type how long that hop is, and add the hops at the end; the pad still takes the total straight away for children who don't need the line. A stop that skips the full hour or more than an hour gets the rule ("hop to the full hour first") and costs nothing; a wrong hop size is a slip and gets a counting rule naming the hop's two ends, never its size. "How long ago?" shows now on the clock and counts back: first back to the full hour, then whole hours, then back to the start. "Across noon" asks the same on the 24-hour clock with every end after 12:00, so midday durations hop over 12:00 to 13:00; it uses the seven events from lunch on and the midnight bell. "Minutes to hours" (`clock-lengths.ts`) mixes four kinds of turn about events that last, each length once a round: name it from three ("90 minutes": an hour and a half), split it (125 min into 2 h 5 min), join it (1 h 20 min into 80 min), and wind the clock on to the end of an event. On the first three the clock is a stopwatch at twelve the child may wind: once round for the long hand is 60 minutes. An hour taken for 100 minutes (1 h 20 min typed as 120) gets its own rule. "A day at the tower" (`clock-visits.ts`) brings three friends to Pip, some times on the 24-hour clock and some with their part of the day ("7:20 in the evening"); the child taps them from first to last. Going by the numbers alone is always wrong, the cards never lie in the right order, and the friends give nothing away, so only the times help. In every second turn all three come within an hour and a half of one another, so the minutes count too. The master level picks three times over, so each classic slip has its turn: half four for half past three, swapped hands, and the other half of the day. The candle burns per kind of turn: picking from three (a time or a length) takes the pace's seconds (Relaxed 40, Normal 25, Fast 15), setting the hands ×1.3, whole hours on, typing and visitors ×1.4, winding on to the end of an event ×1.8, and building hops ×2; the level card shows the level's range. A missed time comes back once before the midnight bell (at most two per round, for half points), and stars come from first tries on the round's own nine times.

Four more levels (issue #908). **Only the short hand** (`clock-17`) takes the long hand away: the short one says the time on its own, and the choices are never closer than half an hour, because nearer it could not be told. The long hand comes back once the time is right. **The clock in the mirror** (`clock-18`) turns the face round; one choice is always what the clock says to a child who forgets the mirror. **Ready in time** (`clock-19`) winds back from the event over the full hour. **Fast or slow?** (`clock-20`) has a tower clock that is 5 to 25 minutes wrong. Their films are in `clock-face-film.ts`.

### Dragon Duels: 20 levels (`pages/dragon-duel/duel-levels.ts`)

| Topic                 | Levels, easiest first                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Meadow sprites        | Pebble Pixie (adding to 10) · Puddle Pixie (taking away within 10) · Acorn Imp (filling up a ten) · Bramble Imp (± to 20) · Buzzy (three numbers)                                                |
| Sky sprites           | Gusty (doubles and near doubles) · Cinder Imp (± tens to 100) · Shelly (± across a ten) · Moon Moth (2, 5, 10 tables) · Captain Pinch (sharing)                                                  |
| Night sprites         | Inky (missing numbers to 100) · Prickle (3, 4, 6–9 tables) · Frost Wisp (missing numbers to 20) · Grumble, the storm sprite (everything mixed, boss)                                             |
| Sprites from far away | Clank (a missing factor) · Flicker (two steps, times first) · Gumdrop (hundreds) · Dash the Comet (times and sharing) · Jumping Jack (everything to 100) · Umbra, the eclipse (everything, boss) |

Each level is one sprite. Questions come from `core/facts/quick-sums.ts`, and every topic has three steps: adding to ten goes from sums of 4 to 8 (never + 1) to sums up to ten to three numbers or the small number first; taking away goes from 6 − 2 to 9 − 4 to a big take-away like 10 − 7; ± to 20 goes from inside the teens to adding across ten to taking across ten; doubles go from 3 + 3 to 8 + 8 and 5 + 6 to 7 + 8 and 7 + 9; tens go from 30 + 40 to 34 + 20 to 83 − 50; the tables go from twos and tens to fives to the big end of all three; missing numbers go from 3 + ? = 8 to 7 + ? = 15 to 15 − ? = 9 and ? − 4 = 9. The twelve sprites from December 2026 (issue #908) have three steps too: filling up goes from 7 + ? = 10 to 14 + ? = 20 to 46 + ? = 50 and 30 + ? = 100; three numbers go from 7 + 3 + 5 to 8 + 6 + 2 (the friends of ten stand apart) to 9 + 7 − 4; ± to 100 goes from 36 + 7 to 34 + 25 to 47 + 28 and 62 − 37; sharing goes from twos, fives and tens to threes and fours to 56 ÷ 7; missing numbers to 100 go from 40 + ? = 70 to 34 + ? = 60 to ? − 25 = 40; the bigger tables go from threes and fours to sixes and nines to 7 × 8; a missing factor goes from 5 × ? = 20 to 3 × ? = 24 to ? ÷ 6 = 7; two steps go from 2 × 5 + 3 to 4 × 6 − 5 to 50 − 6 × 7; hundreds go from 300 + 400 to 450 + 30 to 380 + 50. Grumble mixes the topics of the first eight sprites, Umbra those of the later ones. A duel starts at the sprite's step (Frost, Gumdrop, Dash, Jumping Jack and both bosses one up), climbs a step after two quick first tries in a row and drops one after a slip or a zap. Four choices: up to two are the slips children really make (adding everything for a missing number, 19 for 7 + ? = 12; the next or last answer in a times row or the two numbers added; the ones changed instead of the tens, 36 for 34 + 20; forgetting the ten across ten; the double of either number for a near double), the rest near misses. No sum or its turned-round twin comes back within six sums, and a missed sum comes back once, two sums later, with its choices shuffled. A right answer hits for 2 on the first try and 1 after a miss; a first try within 6 s (stretched by the sprite's `slow`, up to 1.7 for the later sprites) is a critical hit (+1), the sprite's weak-spot element +1, and every third first try in a row is a power hit (+1). Every element is some sprite's weak spot. A wrong answer is struck out and the sum stays until it is solved; after two slips the dragon whispers the sprite's trick in words, never with numbers. With a charge pace (Relaxed 24 s, Normal 15 s, Fast 10 s, times `slow`; Relaxed for a new player) the sprite fills its charge while the child thinks and a wrong answer adds a third; a full charge zaps one of three hearts and the sprite wins back 3 energy, and three zaps send the dragon for a nap (no stars, try again). No zaps stays one tap away. At half energy a boss starts a storm: it charges a quarter faster and its sums step up. Stars: three for no heart lost and at most one slip, two for at most one heart and three slips, else one; three stars master a level. Each newly earned level star adds 5 warmth. A won duel scores points: 100 for the win, 10 per critical hit and, when the sprite zaps, 25 per heart kept; the best duel per sprite (`duel-scores.ts`, its points, hearts and critical hits) shows on the games hub and the intro. The sprite book on the intro shows every sprite: a shadow until it is beaten, then in colour with its best stars, a crown for three stars and a lightning medal for a won rematch. Once any eight are beaten, a rematch brings any sprite back tougher: 1.2 × the energy, its sums a step up from the start, and a storm at half energy for every sprite, not only the bosses (the charge seconds stay the same, the storm still speeds them up). A rematch adds 50 points.

`duel-balance.spec.ts` plays 300 duels per sprite with a child model (first try right 90 %, 80 % and 68 % at the three steps, a little lower on later sprites; 4 s thinking plus 1.6 s per step and up to 2.4 s along the book) and checks the lengths: a typical child needs 2.1–2.4 minutes (14–19 sums) for every sprite and about 3.5 minutes (22 sums) for a boss, about 1.6 minutes with the weak-spot dragon. On Relaxed such a child wins 88–98 % of the duels, 75 % against Grumble and 77 % against Umbra; a strong child (first try 97/92/85 %, 2.6 s) reaches the top step for 37–51 % of the sums. Rematches are where the strong child is tested: at Normal they win 82–91 % of them (the bosses 67 %) and at Fast 25–68 % (Grumble 12 %, Umbra 24 %); a typical child on Relaxed still wins 73–89 % (Grumble 58 %, Umbra 67 %) in about 3 minutes (the bosses 4). Run it with `BALANCE=1` to print the table.

### Play together (`pages/together/tug.ts`)

Not a level but a screen for two children (`/together`, [navigation](navigation.md#play-together)). Each picks one of nine kinds of sums from `core/facts/quick-sums.ts`, shown by an example: 3 + 4 · 9 − 4 · 8 + 5 · 7 + ? = 12 · 34 + 20 · 5 × 6 · 47 + 28 · 7 × 8 · 42 ÷ 7. Within a kind the sums climb and drop a step as in the duels.

- **Fair without a word about it.** A pull is worth more for a child who needs longer, measured by their own pace so far, which starts at the kind's usual time. So a round goes to who is quick and careful for themselves, not to who is older.
- **Slips cost time, never the answer.** The wrong number is struck out, that side sits down for 1.2 s (then 1.8 and 2.4 s) and its next pull is weaker. The right number is not pointed at.
- **Rounds turn round and end.** Who is close to the puddle digs their heels in, and after 45 s all pulls grow. Two won rounds win the match.
- **Together against Grumble.** Grumble pulls as strongly as the two children do, so he fits every pair. He rests, takes a breath and heaves every nine seconds, and two right answers within three seconds of each other are one big pull.

`tug-balance.spec.ts` plays the matches with a child model: two alike children win 40–60 % each, a child two to five times slower still wins 36–64 %, a careless one loses three in four, and tapping at random loses 98 %. A round takes 60–100 s in the middle. Two children who try beat Grumble in more than 85 % of matches, two who guess in fewer than 5 %.

### The Meadow Count: 20 levels (`pages/meadow/meadow-levels.ts`)

| Topic          | Levels, easiest first                                                                                                                                                                                                                                                |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tally          | tally marks (count in bundles of five) · read the tally (Fern's finished tallies to 17) · from few to many (tap them in order)                                                                                                                                       |
| Picture charts | picture chart (1 picture = 1) · two to a picture (1 picture = 2, half pictures) · is Fern right? (true or not) · big herds (1 picture = 10, half = 5)                                                                                                                |
| Bar charts     | bar chart (draw bars from the tally) · read the bars (most, fewest, how many) · who are we? (riddles) · bigger meadow (axes in twos and fives, to 40) · behind the leaf (one bar from the total)                                                                     |
| Questions      | how many more? · altogether · past the line (how many kinds more than 10) · Fern’s mix-up (find and fix the wrong row) · two steps (axes in 2s, 5s and 10s, to 100) · how many times as many · all the same (even shares) · ranger master (mixed; needs three stars) |

The first data game. A round is three pages: two counts and one of Fern's finished sheets to read. On a count, creatures cross the meadow path one by one; each tap on a tally button counts the creature of that kind that has been on the path the longest, and a tap no creature matches adds no mark, so the tally only becomes less exact when a creature slips past. The pace (No rush, Relaxed 3.4 s, Normal 2.5 s, Fast 2.1 s between creatures) is remembered; No rush lets every creature wait in front of Fern until it is counted. Fast was 1.8 s at first, but a child model (one tap at a time, a reaction time that grows with the number of buttons) gave a typical 7-year-old a perfect count only 13–24 % of the time; at 2.1 s it is about 55–70 %. The child then draws the chart from their own tally (picture rows with +, − and a ½ picture, or bars dragged to whole numbers), and Fern's questions are worked out from that tally (`makeQuestions`), so the counting matters; a question a tie can't answer becomes "how many". Sheet numbers always have one clear biggest and one clear smallest, and a count stays at 21 creatures or fewer. Help never shows a number: a wrong chart names the creature to check and lights its tally row, a wrong "how many more" lights both bars with a gap marker, and adding the two or typing the bigger number gets its own hint. On scaled charts, typing the number of pictures, leaving out the half picture or counting the lines of an axis in 2s or 5s each get a rule hint, and while drawing a bar on such an axis the bar shows no number, so the child reads the height off the axis. The first question missed on a page comes back once at the end of that page as a new question of the same kind about other creatures (most and least swap, a missed total asks for a pair). A picture row's label sits in a chip behind a ruled line, so it can't be counted as a picture. Three first-try answers bring the fireflies (double points until a slip). Round stars come from first-try answers and charts: all but one for three, seven in ten for two. About one count in four, a moon moth flutters past for the field guide. In the 3D meadow every creature has its own walk (`meadow-walks.ts`: the frog leaps, the rabbit hops twice and sits up, the hedgehog runs and stops to sniff), so a child can tell them apart by how they move; the page still sends everyone along at an even pace, and a specification keeps the hops to it.

The valley fills the screen during a round (issue #786): the creatures cross behind a row of wooden signs, one per kind, each growing its own tally, and the camera frames whatever the bars and the controls leave free (`MeadowRoom`). The valley (`meadow-scenery.ts`) holds no animal, so nothing in it can be counted by mistake. On a wide picture the creatures come out of one leafy tunnel and go into the other.

Fern’s mix-up (`meadow-11`, round 3 of the game, issue #324) follows the German Klasse 3 _Daten_ goal of spotting a chart that doesn't match its data: on every page Fern draws the chart from a tally (the child's own count first, then her finished tallies) with one row a step off (`mixUp`: one picture, one line of the axis, or one or two on an axis in ones), and the child finds and fixes it with the same −, + and ½ buttons or bar sliders. A wrong check names the rule ("check each row against the tally") and never lights or shakes the wrong row. Two steps (`meadow-12`) follows US 3.MD.3: "How many more frogs and snails together than butterflies?" and "How many fewer …?" (`together`, `fewer`) on bars in 2s, 5s and 10s up to 100. Help names the step that was missed (only the two added, or one creature left out) without its result. Ranger master now has one two-step question and one of Fern's mix-ups. Answers take up to three digits. The level numbers stay as ids: Ranger master keeps `meadow-10` and is still the last card.

Eight more levels (issue #908) ask new things of the same charts. **From few to many** (`meadow-13`) taps the creatures in order, and the right ones keep their place after a slip. **Is Fern right?** (`meadow-15`) shows something she says about the chart, true about half the time and never off by more than two. **Big herds** (`meadow-14`) has 10 to a picture and 5 to half a picture. **Who are we?** (`meadow-16`) is a riddle about the one bar between two others; only one ever fits. **Behind the leaf** (`meadow-17`) hides one bar on the board, on the chart and in its table, and gives the total. **Past the line** (`meadow-18`) never draws its line where a bar ends. **How many times as many?** (`meadow-19`) compares bars that go into each other exactly, and **All the same** (`meadow-20`) shares all of them out evenly, the idea behind the average. `sheetValues` picks numbers that allow these questions (`fits`); on a count they go by the child's own tally, so Fern asks "how many" there when the tally leaves nothing to ask. The cards are in `meadow-levels.ts`, which is part of the first download; the sheets are in `meadow-stages.ts`, which only the game loads.

### The Glass Workshop: 20 levels (`pages/glass/glass-levels.ts`)

| Topic          | Levels, easiest first                                                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Mirror windows | butterfly window (vertical line) · lake reflections (horizontal line) · is it symmetric? · big mirror · mend the window (find the wrong panes) |
| Glass pieces   | first pieces (3–4, no turning) · turn it · flip it (parallelograms, name the shape) · seven-piece puzzle                                       |
| Crystal towers | count the cubes (with hidden ones) · build from the plan · build from the views · which view? · fill the box (how many cubes are missing?)     |
| Glass solids   | flat or solid? · corners, edges, faces · whose print is it? · how many? · who am I?                                                            |
| Master glazier | mirror, spot or line, flip pieces, count, view, one order of solids and a build showpiece (needs three stars for mastery)                      |

A commission is five windows or towers and a showpiece worth double; the turn and flip levels have four and a showpiece (from at least eight outlines each, so a replay brings new windows), the seven-piece level two and a showpiece. `glass-balance.spec.ts` times the piece levels with a child model (choosing, each turn or flip press, carrying, the odd bounce): a seven-piece window takes about 70 s, so the level runs about 3.5 minutes, and four of them ran past 4.5. A tower to build that needed a second go comes back once before the showpiece (at most two per commission; choices never come back, a second go at the same picture would test memory); encores earn points but not stars. Mirror windows come from a pattern book written as their made half and mirrored in code, so every window is symmetric by construction; the first level starts with single-colour windows and finishes with a big three-colour one, and the big-mirror level plays two windows each of a vertical, horizontal and corner-to-corner line. "Is it symmetric?" alternates three windows to compare (one changed cell on the paint side makes the other two lopsided) with "where is the line?", which only uses windows symmetric about exactly one line. Glass pieces are made of quarter cells (each grid cell split by both diagonals), so every piece stays on the grid when it turns by a quarter or flips over; an outline is written as text, its pieces are listed, and the game's solver finds one way to fill it (the spec checks every outline). Level 5 lays the pieces in the tray as they fit, level 6 turns each one, level 7 flips them first (a parallelogram cannot be turned into its mirror image), and level 8 lays them any way. Any way of filling the outline counts, a piece snaps in when it is dropped within 0.85 of a cell of a place where it fits, and a window still counts as a first try after one bounce. Towers have up to three squares each way and four cubes high. On the plan level each tile of the plate pad shows its plan number; on the views level (`glass-13`, slotted at 11) the pad has no numbers, the child builds from a picture from the front and one from the right, and any tower that looks like both counts, so the bigger plates have several right answers; a right tower that differs from the pictures' own shows those squares in gold, as the child's own idea, and only once it is right; a miss names the picture that does not match yet, never a square or a number; counting offers the cubes you can see from the front corner as one of the wrong answers, and the view pictures are drawn from the tower (from above the squares a cube stands on, from the front and the right the tallest stack in each line) with look-alikes from the other side, the turned tower, the mirror image and one stack changed.

The solids (since December 2026, issue #469) are the six of the school book: cube, cuboid, sphere, cylinder, cone and pyramid (`solid-shapes.ts`). Edges, prints and counts are all read off one description of each solid, so they cannot disagree. What schools teach differently is never asked: only the cube, the cuboid and the pyramid have countable corners, edges and faces, and the round solids only answer whether they roll and which flat faces they have; a cone's tip is a tip and never called a corner. The first level sorts things one by one into crates (flat shape or solid; rolls or does not; three crates at the end). "Corners, edges, faces" asks the child to light up every one: each tap lights the part with its number, the solid turns with buttons, a drag or the arrow keys, and the child says "They all glow!" when done, so finding the hidden ones is the task; little rings mark the parts only the first time a kind comes. "Whose print is it?" holds the chosen solid up so that its face lies on the print. Two cuboids are in play: the one with square ends fits the square print, like the cube and the pyramid, the other does not, and every solid that really fits is accepted; next to a rectangle print there is never a second cuboid, nor a cylinder, which rolls out a rectangle. The last two orders ask for all that fit. "How many?" adds the pyramid and asks for the number, with the parts there to light while counting. "Who am I?" tells two or three clues; each riddle has one answer among all six solids. After a mistake the game says where to look (the hidden side, the clue that is not true, the face it now shows), nothing rings the choices left, and every missed order comes back as another one of its kind before the showpiece (a missed showpiece right after itself). The shared projection in `solid-view.ts` places the 3D glass, the flat drawing and the buttons, and `solid-view.spec.ts` checks it against a Three.js camera and that every part in view has room for a fingertip.

**Mend the window** (`glass-19`, issue #908) shows a finished mirror window with some wrong panes; only the panes changed count, and a right pane made wrong hums. **Fill the box** (`glass-20`) puts a tower in a golden box and asks how many cubes are missing to fill it; hidden gaps show when the tower is turned, and the missing cubes drop in once the number is right.

### The Gem Mine: 20 levels (`pages/mine/mine-math.ts`)

| Topic         | Levels, easiest first                                                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bars and gems | bars and gems 47 · crystal blocks 347 · empty bins 406 · ten and a hundred more 357 + 10 · in line 406 < 436 < 463 (`mine-16`) · number riddles 340 < ? < 350 (`mine-19`) |
| Fusing        | fuse the gems 38 + 5 · two carts 38 + 25 · big carts 456 + 278 (one or two fuses) · messy carts 100 + 130 + 15 (`mine-17`)                                                |
| Cracking      | crack a bar 42 − 7 · pay the order 62 − 27 · crack a block 403 − 128 (through a zero, or the bars short) · the missing cart 38 + ? = 63 (`mine-18`)                       |
| A thousand    | a thousand 999 + 1 (`mine-13`: ten blocks fuse into a giant crystal; 1000 − 1 cracks it)                                                                                  |
| On paper      | adding 148 + 235 (`mine-14`) · taking away 452 − 128 (`mine-15`), digit by digit, the carts under a cloth · find the mistake (`mine-20`)                                  |
| Close enough  | which shelf? (nearest 10 for two- and three-digit numbers, then nearest 100, out of four shelves)                                                                         |
| Mine master   | everything mixed, the piles shown as digits (needs three stars for mastery)                                                                                               |

A gem is a one, ten gems fuse into a bar (a ten), ten bars into a crystal block (a hundred) and, on the thousand level, ten blocks into a giant crystal (a thousand). The cart shows its piles like a number: blocks left, bars in the middle, gems right, gems in ten-frames and bars with a gap after five. Building taps the bins (+ and − per pile) and sends the cart; a wrong cart bumps back and only the wrong pile's bin wobbles ("look at the bars"), never a count. Adding pours the second cart in pile by pile, ones first, and the child must tap Fuse for every pile of ten: moving on with ten in a pile is a slip ("ten gems in one pile? They want to become a bar"), and Fuse on fewer than ten is one too. Taking away pays pile by pile; a short pile asks "can a bar help?", and the child taps Crack on the nearest pile above (cracking when there is enough, or skipping a nearer pile, is a slip). The game never fuses or cracks on its own. While adding or taking away, the order scroll shows the sum as a written column that follows the child's own taps: every fuse writes the small carried 1 over the next column, and every crack crosses the digit out and writes the new one over it (403 − 128 becomes 3, 9 and 13 after a block and a bar), so the written method grows out of the gems before Mine master hides them. The answer row stays empty until the child types or the cart is sent.

A sign on the cart shows each pile's piece, in the order of the pads below. On a narrow pad the fuse and crack buttons show the pieces instead of words (ten gems, one bar), and read out the words. The pile to pour next is framed in both carts, and the second cart rolls away once it is empty. The flat mine plays every fuse and crack too (`mine-scene.ts`).

On paper (issue #322) the sum is all there is: a cloth lies over the carts and the child writes it out, one digit under each column, ones first. Adding has an empty box above every column but the ones. When a column makes ten or more, its ones go under the line and the child writes the small 1 above the next column; the next digit is refused until the ten has gone up, and the usual slips each have their own words: the 1 of 13 under the line, the small 1 not counted, a small 1 where no ten was made. Taking away lets the child tap a digit of the first number: it is crossed out, one less is written above it and the column to its right gets ten more, through a zero too (403 − 128). This is the crossing-out method that goes with cracking a bar; Austrian schools also teach adding up (Ergänzungsverfahren), which the game does not show. "That digit is right" is all a right digit says, so nobody is told that a ten is waiting. "Look" lifts the cloth from the column being worked on for a few seconds, as often as the child likes and without costing anything. The keys and the boxes never say where a ten belongs. The film shows 148 + 235 and 452 − 128, or other numbers when those are the order.

Numbers in line (`mine-16`) puts four numbers on the shelves to tap in order, smallest first on even orders and biggest first on odd ones and on the royal order. Each set has a trap: the same three digits in other orders (352, 325, 532, 253), the same hundreds (463, 436, 460, 406), or a number that is shorter (47 beside 407, 470 and 740). The cart shows the number just tapped in blocks, bars and gems, so a wrong tap can be compared ("look at the blocks first; the same? then look at the bars"); nothing marks the next number. A finished line slides into order on the wall.

The four levels of December 2026 (issue #908) each ask for something the others do not. **Messy carts** (`mine-17`): the cart arrives with 11 to 18 in the gems, the bars or both, and the child fuses until it can be read; "count the cart" with ten in a pile is a slip. **The missing cart** (`mine-18`): 38 + ? = 63 on even orders and 63 − ? = 38 on odd ones, always over a ten, two-digit first and up to a round hundred on the royal order; the child builds the missing number in an empty cart. **Number riddles** (`mine-19`): the two tens a number stands between and how many pieces make it (340 < ? < 350, ten pieces: 343), from the fifth order the two hundreds and one more clue (no bars, no gems, as many bars as gems). The specs check that exactly one number fits every riddle. A wrong cart names the clue it misses (between the two, the number of pieces, the last clue), and only the second try wobbles a pile. **Find the mistake** (`mine-20`): Moss did a three-digit sum in the dark, and one digit is wrong: the small 1 not counted, the taken ten forgotten, or the ones taken away the wrong way round. The child taps the column, or "All right" (about one sum in six, never the royal one). Then the small numbers above the sum appear and the digit is put right.

After adding or taking away the child reads the cart: four choices on levels 5 and 8 (the no-fuse and no-crack slips among them, in counting order), the number pad elsewhere. Rounding offers four shelves in a row, four tens (or hundreds) with the number between two of them, so the child first finds the two it sits between and then the nearer one; a guess is right one time in four, and where the right pair sits in the row comes from the number, so the answer is in every spot about equally often. A 5 rolls up. A far shelf bumps the cart back with "which two shelves does the number sit between?", a neighbour with the rule for the deciding pile; neither names a shelf, and no shelf is ever taken away.

Every generator guarantees its level's regrouping, and the tests check it over many seeded rounds: levels 5 and 6 fuse exactly once in the ones and stay under 100, level 7 fuses once in the ones, once in the tens or both (the royal order always twice), level 14 (`mine-14`) goes round a ten in the ones, in the tens and in both, level 15 (`mine-15`) round a bar, a block, both and a block through a zero, always with a three-digit answer, levels 8 and 9 crack exactly one bar, and level 10 always cracks a block, through a zero on every other order and on the royal one. The thousand level (`mine-13`, places 4) adds to exactly 1000 on even orders and the royal one (999 + 1, 970 + 30, 456 + 544: the blocks always fuse) and takes away from 1000 on odd orders (1000 − 1, 1000 − 40, 1000 − 358: the giant crystal always cracks first), with a one-digit, ten or three-digit second number by position; its pads leave out the one pile without a button, so three pads stay readable on a phone. Levels 1–4 and 11 never regroup: level 4's steps stay inside one pile. A round is six orders and the royal crown order (double points); an order missed on the first try comes back once before the royal order (at most two) with new numbers from the same generator position, so it asks for the same regroup but can't be answered from memory, but stars count only the seven first orders (six first tries for three stars, four for two). Three first tries in a row start the mother lode (points double until a slip). The lantern (No rush, Relaxed, Normal, Fast, remembered) burns as long as the order takes: `orderEffort` adds up a typical eight-year-old's seconds for the order's moves (read 4 s, a tap 0.9 s, deciding a pile 1.6 s, a fuse or crack 3.2 s, counting a pile 2.2 s, a digit 1 s, picking a choice 2.6 s), and the oil is 1.8× that + 4 s on Relaxed, 1.25× + 3 s on Normal and 0.95× + 1 s on Fast. The child-model simulation in `mine-pace.spec.ts` (each child their own speed, every move varying on top) checks that on Normal 83–91% of children finish each level's orders with a median 5–8 s spare, Relaxed lets 99% finish and Fast about 40–60%. The level card shows the round's average (about 32 s for 456 + 278 sums on Normal, 14 s for a ten-more step). When it goes out Moss lights a new one and only the 15-point lantern bonus is lost.

### The Hundred Garden: 20 levels (`pages/garden/garden-math.ts`)

| Topic         | Levels, easiest first                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Neighbours    | left and right 34 · 35 · □ · up and down 27 ↓ 37 ↓ □ · corners 45 → □ ↓ □                                                                     |
| Cut-outs      | crosses □ ← 68 → □ · book shapes (L, T, Z, squares) · at the rim 39 · 40 ↓ □                                                                  |
| Tricky pieces | slanted steps 62 ↘ 73 ↘ □ · stones with gaps 34 · · □ · big cut-outs of five to eight stones (needs three stars for mastery)                  |
| Momo's ways   | two or three arrows right and down 32 → → ↓ □ · long ways in the head 71 ↑ ↑ → → → □ · where did Momo start □ → ↓ ↓ 57                        |
| Whole garden  | where does the number live 47 = ? · number riddles 74 ↑ ↑ ↑ ? · sums on the garden 34 + 25 · garden master (finds, ways and cut-outs in turn) |
| Families      | all numbers with 7 ones 7 · 17 · 27 · □ · Momo's jumps 12 · 16 · 20 · □ · secret families 16 · 25 · 34 · □ · two rules at once ▢7 > 40        |

The school book's hundred square (Zahlenreise 2, pp. 47–48, 67 and 200): the cut-outs ("Ausschnitte aus dem Hunderterfeld"), the treasure map's arrow ways and the "3 Zeilen über 74" riddles. The board is the hundred square: 1 top left, 100 bottom right, so a step right is +1, left −1, down +10, up −10 and a slanted step ±11 or ±9. A cut-out is a shape (`SHAPES`, or a grown one for the big levels) laid on the board with one stone showing its number (`given`: the first, the last, the middle or any). The child taps a blank stone and types its number; blanks can be filled in any order, and a stone that is not next to a known one yet is harder on purpose. After a slip `slipRule` names the step from the nearest known neighbour (`wayTo`), a swapped-digits slip gets its own line, and nothing ever shows the number.

A round is `turns` cut-outs with the moon piece last (a `finale` shape, worth double). `createRound` lays the cut-outs on different parts of the board, keeps them clear of each other so the lit garden at the end reads as separate pieces, keeps `inner` levels off the rim and puts `rim` cut-outs against the left or right rim; it retries whole layouts until none touches another, which the spec checks over hundreds of seeds. A missed shape comes back once with new numbers before the moon piece (`MAX_REPEATS` 2); repeats earn half points and no stars. Three clean cut-outs in a row (`GOLDEN_STREAK`) start the moonlight, which doubles points until a slip. The fireflies are the optional pace (`GARDEN_PACES`: a 4 s look, then 14, 9 or 6 s per blank stone): three hover, they leave one by one, and each one left when the cut-out is done is worth 5 points and goes into the jar. Stars come from clean cut-outs (`roundStars`: three quarters for three, half for two); levels 8 and 13 need three stars for mastery.

Levels 9–13 add two more kinds of turn (`GardenTask`; a level lists them in `tasks`, and `taskOf` deals them out in turn with the last kind for the moon piece). A **way** (`placeWay`, `WayRule`) is a start stone and arrows: the card shows "Start at 32" and the arrows as chips, and the child types where Momo lands. It never steps straight back and never onto a stone twice. On level 9 (two or three arrows right and down, `ground: true`) the way's stones light up with the landing stone marked; on levels 10 and 13 (up to six arrows, all four directions) only the start shows and the way is worked out in the head. After the right number Momo runs the way (0.3 s a hop) and every stone turns up its number. A slip names what each arrow changes ("→ is 1 more, ↓ is 10 more", only the directions the way uses), and from the second slip an arrow shows the first step. A **find** (`placeFind`, `FindRule`) shows the whole garden with a few numbers as rulers (the top row and left column on level 11, the four corners after that) and asks for one stone: "Where is 47?", "4 tens and 7 ones", "3 rows above 74", "the number after 40", "the end of row 8" (`ClueKind`; every kind turns up before one repeats). The child taps the stone, with no pad on screen. A wrong stone shows its number and stays shown, and the help says what is already right (`findSlip`: the column, the row, or neither) with the rule, never where the stone is. Fireflies wait `turnSeconds(pace, turnWork(item))`: a find counts as one stone, a way as half its arrows. `litBy` says which stones a finished turn leaves lit, and `withRepeat` brings back a missed turn of the same kind.

Levels 14 and 15 light **families** (`garden-families.ts`, `placeFamily`): "all numbers with 7 ones" (book p. 47), "with 3 tens" (30 sits at the end of the row above), and on level 15 twins, tens and ones that make 7 together, and all numbers between 37 and 43, always over the end of a row. The card shows the rule as a pattern too (▢7, 3▢, ▢ + ▢ = 7), one member glows from the start, and every stone that fits lights at once, so quick fingers never wait; Momo leaps to the last one and the family flashes in a row. Each family makes a picture on the square, so every family starts on a dark garden. Four to nine stones are to find. A wrong stone says its tens and ones, or that it comes before or after the ends; one finger next door is forgiven (`isClean`), from the second slip on the help says how such numbers follow each other and another family of the kind comes back. The fireflies wait as long as for one written stone per three stones to light.

The five levels of December 2026 (issue #908) turn known things round or join two of them. **Stones with gaps** (`garden-16`, shapes `gap…`): no blank stone lies beside the number on show, so the stones in between have to be counted too (34 to 36, 34 to 54); the slip `gap` says so, and a screen reader hears the way from the nearest number (`pathTo`). **Where did Momo start?** (`garden-17`, `WayRule.back`): the arrows and the landing stone are on show, and the way is walked back, the last arrow first and each one the other way round (`walkOf`). **Sums on the garden** (`garden-18`): 34 + 25 is two rows down and five stones to the right, 78 − 23 up and to the left, and 37 + ? = 100; a sum never crosses the end of a row, so the way stays on the garden. **Momo's jumps** (`garden-19`, family `trail`): the first two stones of a sequence glow and its last number stands on the card; the child finds out how far the jump is (3 to 15, never along a row or down a column) and lights the rest. **Two rules at once** (`garden-20`): ones and bigger or smaller than a round ten, tens and even or odd, or two to four more tens than ones; only stones that fit both light. The last three and the gaps have films of their own on the small garden of the find film (`garden-demo-more.ts`).

### Beaver Bridge: 20 levels (`pages/bridge/bridge-levels.ts`)

| Topic          | Levels, easiest first                                                                                                                                                                                                                                                                                                                                    |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Centimetres    | ruler from 0, 2–9 cm · longer logs up to 20 cm · count the marks (numbers only at 5, 10, 15, 20) · not from zero (ruler starts 1–5) · half centimetres (7½ cm) · the broken ruler (the log's own ruler starts at 1–8)                                                                                                                                    |
| Units          | decimetres 1 dm 4 cm = 14 cm · hands and fingers (a hand is 10 cm, a finger 1 cm, a big step 1 m) · fish in a row (4 fish of 3 cm, later two kinds) · metres 1 m 30 cm on a 2 m tape in 10 cm steps · millimetres 2 cm 4 mm = 24 mm                                                                                                                      |
| Master builder | the rest 15 cm = 9 cm + □ · a hole in the middle 18 cm = 5 cm + □ + 6 cm · equal pieces 15 cm = □ + □ + □ · the rest in two units 2 dm = 8 cm + □ · by eye (1 cm off still fits) · other units 30 mm = 3 cm · which log fits (1 dm 4 cm: 140 mm, 104 mm or 5 cm) · two logs together (which two of four make 15 cm) · master builder (needs three stars) |

The first game about lengths, for the school book's pages 61–66 and 200–202 (issue #583). Each gap tells its width (`GapTell`): a ruler lies across it (`ruler`, with `from` the mark at the gap's left edge), a sign names it (`sign`, often in other units than the log's ruler), a sign names the whole gap and a labelled piece already lies in it (`rest`), or nothing at all (`eye`). The child drags the cut mark along the ruler under the log, in whole steps of that ruler, and Benno cuts there; `judge` says fit, short or long. The child makes the length instead of picking one of four, and the gap never starts under the log ruler's zero where it can be elsewhere (`placeGap`), so lining the two up by eye does not answer it.

The design follows the research on the "broken ruler" task: on the NAEP item with an object that does not start at 0, only a fifth to a quarter of US fourth graders were right, and the two errors were reading the end number and counting marks instead of spaces ([Drake 2014](https://files.eric.ed.gov/fulltext/EJ1093323.pdf)). So a ruler that does not start at 0 is a level of its own (level 4) and comes back in the master level, and level 3 prints numbers only at the fives so the steps between have to be counted. The rulers (`RULERS`) are a school ruler of 10, 15 or 20 cm, the same with numbers only at the fives, a 30 cm ruler with a band per decimetre, a fine ruler of 5 cm with every millimetre marked, and a two-metre tape in steps of 10 cm, numbered in centimetres all the way or starting again after each metre flag. In the Austrian curriculum centimetres and decimetres belong to the second school year and millimetres to the third, so the millimetre level comes after decimetres and metres as an extension.

Round 3 (issue #614, December 2026) added three levels where the unit is the hard part. "Hands and fingers" (`body`, stage 12, played after the decimetres) lays drawn hands, fingers and big steps across the gap, each exactly as wide as it counts, so the child turns body measures into a length. There is always more than one kind or number of them: the hint's rule (a hand is about 10 cm) is never the answer. "The rest in two units" (stage 13) puts another unit on the piece than on the sign (2 dm 3 cm and 8 cm, 4 cm and 13 mm, 1 m 50 cm and 8 dm). "Which log fits?" (stage 14) has no cut mark: three lengths are written on logs and one is picked, the only place in the game where an answer is chosen, because the task is to compare units. The wrong lengths are the classic slips (`whichLog`: 1 dm 4 cm as 104 mm, or as 1 + 4 = 5 cm, or the right digits in the wrong unit); a wrong log is cut, seen to be too short or too long, and struck out. Levels keep their ids, so the order on the card differs from the stage numbers.

Round 4 (issue #908, December 2026) brought the game to twenty levels, each with something new to see. "Half centimetres" (stage 15) uses a ruler with a little mark in the middle of every centimetre, and every gap ends on one: a step between whole centimetres and millimetres. "The broken ruler" (stage 16, `logFrom`) breaks the start off the ruler under the log, so the log begins at 4 and has to be cut at 11 for 7 cm: the task of level 4 turned round, from reading to making. "Fish in a row" (stage 17) lays equal fish end to end (`BodyPart.each`), with the length on the first of each kind only, so a length is counted in jumps. "Hole in the middle" (stage 18, `after`) has a labelled piece at each end of the gap, and "equal pieces" (stage 19, `equal`) two to five pieces of one length of which one is missing; the pieces wear an equals sign and stand on pilings of their own. On every level with a piece in the gap a bracket from edge to edge shows that the sign means the whole gap. "Two logs together" (stage 20, `pick`) gives four logs, of which exactly one pair fills the gap (`twoLogs`): the first one tapped is laid along the ruler and can be put back, the second one sends both, and nothing is struck out after a miss, because each log may still belong to the right pair.

A round is six gaps and the long last gap before the lodge, which pays double (`GAPS`, `ROUND_LENGTH`); no gap is asked twice. A gap that took two or more cuts comes back once before the lodge (`withComeback`, at most `MAX_COMEBACKS` a round): the same ruler and rule with another length, marked as a second chance. While the child slides the cut mark, the stretch of the log from its end to the mark is tinted, so the length is seen as the stretch between two marks; no number names it. The bridge is the only feedback: a piece that is too short leaves a hole and drops into the river, one that is too long sticks out and rolls off, and nothing ever shows the length. The help names the rule for the level (`Rule`: read the ruler, count the marks, start where the gap starts, 1 dm is 10 cm, 1 m is 100 cm, 1 cm is 10 mm, both pieces fill the gap, judge by eye), and `slipOf` spots the classic slips so the help can name the right one: the mark at the far end of a ruler that does not start at 0 (`endMark`), the whole gap when a piece already lies in it (`whole`), and a sign's numbers read without their units (`unit`: 2 cm 4 mm cut at 6 or at 24 cm, 30 mm cut at 30). By eye is the only level with a tolerance: one centimetre off still fits, and the exact length earns a bonus. Three first-try cuts in a row give golden teeth (`GOLDEN_STREAK`), which double the points until a slip. The rain cloud is the optional timer and is off unless the child picks a pace (`BRIDGE_PACES`: 50, 32 or 20 s a gap, a little less for a plain ruler and by eye, a quarter more for millimetres); when it arrives it rains and only the 15-point time bonus is lost. Points are 10 a gap, 10 more for a first try and 10 for an exact cut by eye (`mendPoints`). Stars come from first-try cuts (`roundStars`: six of seven for three, four for two), and a second chance cut right first time makes up for the gap it came back for; levels 10 and 11 need three stars for mastery. Each level has its own animal friend who leads the two little hedgehogs over the bridge (`BRIDGE_FRIENDS`, the shared animals of `shared/animals`); once the level is finished the friend stays at the lodge and lights a lantern there (`BridgeScores`), and the start card shows who has come and the outlines of who still waits.

### The Pattern Weaver: 20 levels (`pages/weaver/weaver-levels.ts`, rounds in `weaver-stages.ts`)

| Topic                  | Levels, easiest first                                                                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| What comes next?       | first ribbons AB, AAB, ABB · longer patterns ABC, AABB, ABAC · mend the one wrong bead · holes anywhere in the ribbon, even at its start                                                                                 |
| The piece that repeats | the magic stamp AB–ABC · tricky pieces, where a bead comes twice (ABAC, ABBC) · the same pattern with other beads                                                                                                        |
| Mirror borders         | thread the right half · beads missing on both sides · a magic mirror that also swaps two kinds of bead                                                                                                                   |
| Growing patterns       | bunches that grow or shrink (1, 2, 3 beads) · stairs +1 to +3 tiles a step · number ribbons +2 to +6, −2 to −5 · two jumps in turn (+5, −2) · double and half, mixed with equal jumps · jumps that grow (1, 2, 4, 7, 11) |
| Think ahead            | the bead at place 10 to 20 without threading them all · how many of one bead up to there? · where the stars of two ribbons first meet · master weaver, every kind (needs three stars)                                    |

The first game about patterns (issue #619). A turn is a `Task` (`weaver-tasks.ts`), made from a `Recipe` in the level's `turns`; letters stand for beads, so `AAB` is two of one kind and then another. `next` and `place` read the repeating piece, `mend` changes one bead, `piece` asks for the length of the piece, `mirror` blanks one half or parts of both, `build` and `tall` grow a staircase by the same number of tiles (`tall` asks for a later step without drawing the ones between), and `rule` carries on a number ribbon by adding, by doubling, by two jumps in turn or by jumps that grow. The spec makes thousands of seeded tasks and checks that each has exactly one right answer: enough of the ribbon shows to fix the piece (`smallestPiece`), one bead and only one mends a ribbon (`repairs`), and every tray holds the right answer once.

The wrong answers are the slips children make, and `slipOf` gives each its own line: the same bead again, starting the piece over where the ribbon stops, a mirror read as a copy, a staircase that stays the same height, one jump miscounted, "twice as many steps is twice as many tiles", and the bead right after the ribbon when place 10 was asked. For the stamp, a piece twice as long as needed also weaves the ribbon, so it is no mistake: `judgePiece` says `twice` and the child is asked for a smaller one. A stamp that does not fit is laid along the ribbon for a moment and the beads that clash wobble; nothing marks the right length.

Five kinds look at a pattern from another side. `holes` leaves beads out anywhere, and only where the beads that show still allow one way to fill them (`fillings`). `twin` lays two ribbons one above the other: the lower one follows the upper with beads of its own, so the pattern is seen apart from what it is made of. `bunch` does not repeat at all: each bunch is one bead longer or shorter than the last. `count` asks how many of one bead lie up to a place that is still on the roll, whole pieces and then the rest. `meet` has two ribbons with a star every a and every b beads, and asks for the first place where both have one, which is the least common multiple before anybody calls it that. The magic mirror (`swap`) always differs from a plain mirror and from a copy. Place numbers, the bows of the jumps and the sign over the mirror (`weaver-signs.ts`) are the same in the game and the film. Once such a ribbon is solved, the hidden beads roll out, so the child can count them and check.

A round is six turns and the festival ribbon (`ROUND_LENGTH` 7), which pays double. A missed kind of turn comes back once before it with other beads or numbers (`withComeback`, `MAX_COMEBACKS` 2) and then counts for the turn it stands for, so three stars need six of seven and two need four. The skill report leaves the second chances out. The wind (`WEAVER_PACES`: 50, 30 or 18 s for a middling turn, shared out by kind) only carries off the bonus thread, worth 15 points.

### The Story Theatre: 20 levels (`pages/theatre/theatre-rounds.ts`)

| Topic             | Levels, easiest first                                                                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Together and away | all together to 10 · some go away: how many are left, how many went · stories to 20 · what was there before (start unknown)                                                                                                                 |
| How many more?    | who has more, to 10 · more or fewer to 20, also turned round ("that is 5 more than Mila has") · which question fits this sum? · big numbers to 100                                                                                          |
| Groups            | the same for everyone · sharing out, by people and by plates · plus or times, the same two numbers in two stories · 3 more or 3 times as many · some are left over                                                                          |
| The big show      | two things happen 9 + 4 − 3 · a mixed-up story to put in order · everyone the same, and then some more 3 × 4 + 5 · one number too many · a number is missing · find the story for a sum · the grand premiere (all kinds, needs three stars) |

The first game about word problems (issue #632). A story is a `Play` (`theatre-plays.ts`: who, what, where and its `shape`) with its numbers. The shapes follow the types research on word problems uses ([Carpenter and Moser 1984](https://doi.org/10.2307/748348)): join and part-whole, take away, change unknown (`gone`, `came`), start unknown (`beforeAway`, `beforeJoin`), compare with the difference, the bigger or the smaller amount unknown (`diff`, `more`, `less`), equal groups, and both ways of dividing (`sharing`, `pack`). Start-unknown and turned-round compare stories are the hardest and get their own levels. The child says what happens before choosing a sum, because the sign can be the opposite of the word: in "Kiko took 3 away, 4 are left" things go away and the sum is plus.

The wrong sums (`sumsFor`) are the slips children make: the other signs on the same two numbers, the numbers the wrong way round (3 − 8) and, with a spare number, the sums that use it. The set is the same whatever happens in the story, so the cards never give it away. No story has a 1 in it (every noun stays a plural), no plus or minus story contains its own answer, and `theatre-rounds.spec.ts` acts out thousands of seeded stories by plain counting and checks each against its sum, its one right card and the level's range. Whole sentences are written per play and per language (`theatre-stories-<locale>.ts`); nothing is glued together from nouns.

The levels 15 to 20 came later (issue #908) and stand where they fit in difficulty, so the place in the game is not the number of the level. Each asks for something else before the answer:

- 15 "Which question?" hangs a sum on the stage, and the child picks its question. Both `diff` and `both` plays tell the same two sentences, so only the question decides; the third one cannot be answered from the story at all.
- 16 "So many times as many" sets `times` and `part` beside `more` and `less`, always as a pair with the same two numbers. The board shows a wedge for "3 more" and three equal piles for "3 times".
- 17 "Some are left over" asks one of three things about the same uneven pile: what is left, what each gets, or how many dishes it takes for all. The three answers always differ, and none of them is told or comes from taking away once. Whoever types one of the other two hears that the sum is worked out well and is asked to read the question again.
- 18 "A number is missing": in three of the six stories one number is not told ("some of them roll away"). Then "Nobody can know" is the right thing to say, the child picks the question that finds the number, and only then does it hang on its board.
- 19 "Mixed-up story" lays the four sentences in any order. Each one that is tapped in its turn is acted at once, so the stage shows whether the story makes sense.
- 20 "Everyone, and then some more" has equal groups first and then some who come or go. The cards 3 + 4 + 5 and 3 × 5 + 4 are the slips.

Levels 16 and 17 leave out "What happens in the story?", because for them the sum itself is that choice.

What the puppets do is a script (`theatre-script.ts`): a list of tableaux with the place of every puppet, thing, board and cloth. The 3D stage, the flat stage, the film and the story cards all draw the same tableaux, and the spec counts what a child can see: every number needed hangs on a board, what nobody knows is under the cloth, and at the end the right amount stands there. More than 20 things in one place become a full basket with its number.

A show is five stories in any order and the grand finale (`SCENES` 6), which pays double. A story that took more than one try brings another one of the same shape back before the finale (`withComeback`, `MAX_COMEBACKS` 2), and a second chance won counts for the story it stands for: three stars for five of six, two for three. The skill report leaves second chances out. A first try at a plain sum goes into the memory of facts, but the stories choose their own numbers and never draw due facts. The audience's patience (`THEATRE_PACES`: 70, 45 or 28 s, a quarter more for two steps, a spare number or numbers over 20) runs only once the story has been acted and only carries off the bonus of 15 points.

### The Wishing Fair: 20 levels (`pages/fair/fair-levels.ts`, rounds in `fair-stages.ts`)

| Topic          | Levels, easiest first                                                                                                                                                                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The lucky bag  | certain or impossible · possible, certain or impossible · which bag did these balls come out of? · which is more likely, or the same · two bags (the share counts, not the number of balls) · two balls at once · how many balls to be certain?                   |
| Fair play      | fill the bag to an order · a bag of another size with the same chance · mend the wheel for two or three friends · a wheel with wide and narrow fields · one die and groups of numbers (even, more than 4) · which sum of two dice comes more often                |
| How many ways? | cones from 2 × 2 · cones from 3 × 2 and 3 × 3 · cones with one or two that nobody may have · outfits of three parts · lanterns in a row, where the order counts · pairs in swan boats, where it does not · say how many without building them (needs three stars) |

The first game about chance and about combinations (issue #639). A turn is a `Task` (`fair-tasks.ts`), made from a `Recipe` in the level's `turns`. The words are exact: "certain" only when nothing else can happen, "impossible" only at zero, "more likely" compares counts in one bag and shares between two bags (by cross multiplication, never by rounding). `fair-tasks.spec.ts` makes thousands of seeded tasks and checks that a question has one right answer, that every order can be met with the balls or paint at hand, and that a set of combinations is complete and holds none twice.

An order such as "red more likely, but not certain" can be met in many ways, and every bag that fits counts. The wrong choices are the slips children make: a likely thing called certain, the bag with more red balls although its share is smaller, a combination made twice, the order of the lanterns ignored. After a slip the help shows how to look (the bag sorted by colour, the bars, the pairs of a sum), never the answer.

The kinds that turn a known question round live in `fair-twists.ts`: from the balls back to the bag (each ball went back in, so only a colour a bag lacks rules it out, and "could be both" is a right answer), two balls at once, the worst luck (what comes out stays out; the answer is the length of the unluckiest order), a bag of another size with the same share, a wheel cut into twelve steps with a peg at each, and groups of a die's numbers. The specs work each of them out again by trying everything. After "how many to be certain?" nothing is drawn by chance: the worst luck itself comes out ball by ball.

Draws are random (`core/random.ts`) and know nothing of the child's answer. They come after it, pay no points and never change whether it was right. When ten draws turn out unlike the bag, the game says that this happens. That is also the line to gambling: nothing is bet, bought or lost, stars are for saying and building only, and a lucky draw is just a ball.

A round is six guests and the big wish, which pays double. A guest who needed more than one try brings another one of the same kind back before the big wish (`withComeback`, `MAX_COMEBACKS` 2). A second chance won counts for the stars and is left out of the skill report. The lantern (`FAIR_PACES`: 50, 30 or 18 s for a middling turn, more for building many ways) only carries off the bonus of 15 points. Each finished level switches on one of the twenty parts of the child's own fair, and the try-out stall lets the child fill a bag freely and draw from it.

### The Dragon Post: 20 levels (`pages/post/post-letters.ts`)

| Topic           | Levels, easiest first                                                                                                                                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Learning to fly | straight ahead, then one turn, with every card shown on the map · one turn · two or three turns around a cat · pick up a letter on the way · a mail round: two or three houses in the order of their numbers (15)                                                                      |
| Left and right  | the dragon looks at the child, so its left is on the other side · the turns are missing · no card for one of the two turns, so three the other way (17) · one card is wrong · say where a laid way ends                                                                                |
| Reading a plan  | the village plan · the turned plan · north, east, south and west, with north on another side later (16) · squares with names (B3)                                                                                                                                                      |
| Clever routes   | the shortest way, where the wind carries the dragon a field for free · the rainbow, a slide to the far end of the village (18) · a loop is laid, how many times does it go round? (20) · "do this 3 times" · one card that does three (19) · a round of every kind (needs three stars) |

The game about directions, plans and first programs (issue #645). The child lays a way with picture cards and the dragon flies exactly that, one card at a time, with the card being flown lit. Nothing is corrected in flight, so a wrong way ends somewhere, and the child mends it there. The cards stay on the desk after a miss.

`post-village.ts` holds the 5 × 5 village and the one function that flies a way (`fly`); the game, the film, the hints and the specs all use it. `post-solver.ts` finds the shortest way. `post-letters.ts` makes the letters of a level from its orders, and the specs check thousands of seeded letters: each can be delivered, a way with one wrong card has a mend, "where does it end?" has one right house, and a level's numbers of cards and turns are kept. Any way that arrives counts, also a longer one. Only `post-12` and `post-18` say how short the shortest way is.

The levels are played in the order of `post-levels.ts`; the number in an id only says when a level was made. What a card means can differ from letter to letter (`Rules`): where north is, which three cards the wide one does, and whether houses have to be called at in order. The specs prove for each such letter that the new thing is needed: the rainbow makes the way shorter, there is no room without the wide card, the other houses do not lie on the way, and only one number brings the loop home.

The usual slips are counting the square the dragon starts on, forgetting that a turn does not move it, and mixing up left and right when it flies towards the child. `flightHint` knows them by trying them on the way that was laid, and says where to look, never which card is wrong. After a wrong house the hint does not point at the right one either.

A letter that needed more than one try brings another one of its kind back before the express letter (`MAX_COMEBACKS` 2). A second chance won counts for the stars and is left out of the skill report. The rain (`POST_PACES`: 80, 50 or 32 s for a middling letter) only ends the bonus of 15 points. Each letter delivered brings a stamp for the album, five from each of the eight villagers.

### The Calendar House: 20 levels (`pages/calendar/calendar-tasks.ts`)

| Topic          | Levels, easiest first                                                                                                                                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The week       | yesterday, today, tomorrow · 2 to 6 days on or back · more than a week (7 to 20 days: once round and the rest)                                                                                                                           |
| The year       | the month before and after, and windows without a sign · the n-th month · the four seasons and their months · how long is a month? · dates in numbers (5/11) · birthdays in the order of the year, and whose comes next                  |
| A month's page | find a date on a page where numbers are snowed over · which weekday is it? · the second Tuesday, the last Friday, one week later · every Wednesday, and every 3 days · a page without its weekdays, where one door's is told             |
| CLEVER         | how many sleeps until then? · over the end of the month · a day that does not exist, and the last day of a month · which month is a page without a name? · the secret day two clues agree on · a round of every kind (needs three stars) |

The game about weekdays, months and dates (issue #657, and the school book's pages 126–127, #463). Tilo the dormouse has slept through half the year, so his visitors ask the child which door is theirs. A week is a wheel, a year is a house of twelve windows, a month is a page with a little door for every day. Behind the right door is a thing for the child's own house (four for each month), and a wrong door opens too: something funny jumps out and says which day it is.

`calendar-dates.ts` is the calendar itself, whole numbers without `Date` or time zones, checked against the platform's UTC calendar over 200 years. `calendar-names.ts` is the one place that writes dates ("17. März", "1er mars", the Austrian "Jänner"). `calendar-tasks.ts` makes the questions; every page is true for its year, and nothing depends on today. The specs check thousands of seeded rounds against a second way of counting: one right answer (or every right one counts), wrong cards that are real slips, no question on February's length without both answers.

Round 2 (issue #908, December 2026) brought the game to twenty levels. "Dates in numbers" (stage 15) reads 5/11 both ways; day and month mixed up always lie beside the right date. "Birthdays in a row" (stage 16, `inRow`) has cards with an animal and its date, tapped in the order of the year: mostly the later month has the smaller day, and a card tapped too early is only struck out until the next right one. Its second question asks whose birthday comes next, once over the end of the year. "Every Wednesday" (stage 17) opens a whole column, asks how often a weekday comes in the month, and has Tilo water his flowers every 2 to 6 days, in the end on into the next month. In "The weekdays are gone" (stage 18, `Page.headless`) nothing stands over the columns, so the child counts on from the one door whose weekday is told; no label for a screen reader says it either. "A page without a name" (stage 19, `Page.nameless`) shows only its season and its doors. Season and length together leave one card, because a month of the same season and length is never among them. "The secret day" (stage 20, `secretDay`) gives a weekday and one more clue: between two dates, its last digit, the same digit twice, even or odd. The specs prove that exactly one door fits, and that neither clue is enough alone.

The slips the game is about are counting the day one starts on, stopping at the end of the month, taking a week for eight days, and counting rows instead of the doors of one weekday. After a miss the hint (`calendar-hints.ts`) says where to look, never the answer; what lies between two dates is always called "days later" or "sleeps", so it is clear what is counted. Once the door is found, the way to it is counted out on the doors.

A visitor who needed more than one try comes back with another question of the same kind before the feast (`MAX_COMEBACKS` 2). A second chance won counts for the stars and is left out of the skill report. Tilo's eyes close while the child thinks (`CALENDAR_PACES`: 45, 28 or 17 s for a short question), which only ends the bonus of 15 points.

A child may put in their birthday and up to three family days, without a year. Levels 8 and 9 then ask about one of them. These days are kept under `feenland.this-device.`, a prefix that is never sent to an account (see [Players](architecture/players.md)).

### Dragon Meadows: 20 levels (`pages/pasture/pasture-levels.ts`)

| Topic                              | Levels, easiest first                                                                                                                                                                                                                                          |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Laying grass (area)                | cover a plot and count · whole rows, also under a cloud · a rectangle of 6 to 20 tiles, and another one · the other half across a brook (15) · round the pond, the rock and the tree · slanted corners, two halves make one (16)                               |
| Once all the way round (perimeter) | build the fence piece by piece · how many pieces are missing? · say it before the fence stands · at a stone wall, where one side needs no fence (17)                                                                                                           |
| Inside and around                  | the same tiles, another fence · the same fence, more or fewer tiles · which is bigger, which fence is longer? · the same meadow with every side twice as long (18)                                                                                             |
| Big orders                         | meadows with a corner missing · a lawn with numbers instead of tiles, cut in two · how many rows are under the clouds? (19) · the shortest (and once the longest) fence · the most grass a fence can hold (20) · tiles, fence and a wish at once (three stars) |

The game about area and perimeter (issue #651). The child lays square tiles on a hillside and the fence goes round, so the space inside and the way around are two things to look at, one after the other and then together. A tile is moved with one or two taps and nothing starts over.

`pasture-shapes.ts` holds the geometry: tiles, sides, parts, holes, the walk along a fence. `pasture-tasks.ts` makes the orders from a level's recipes and judges what was laid (`judge`); every shape that fits is right. Its spec solves thousands of generated rounds: every order can be built on its ground with the tiles in the cart, wrong numbers are wrong, and no order comes twice in a round.

- **What counts as fence:** one piece on every side where the grass ends. Sides at the pond stay open, because the dragon drinks there, and no order with a pond says anything about fence. Shapes that are shown never have a hole.
- **Running numbers** of tiles and fence stand under the order only in the riddles (levels 8, 9, 13, 14 and 20, and the meadows to lay at the wall in 17), where trying a shape and seeing both numbers move is the point. In the other levels the child counts.
- **Wrong numbers are real slips:** tiles instead of fence, corners counted twice or left out, only two sides added, a row too few, the part of the fence that stands instead of the missing one. Each has its own rule as a hint (`Help`), which never names a number, a side or a tile.
- An empty cart, bare earth that is left or grass still in the cart is "not finished yet" and no slip.

The numbers 15 to 20 came later (issue #908) and stand where they fit in difficulty, so the place in the game is not the number of the level:

- **The mirror brook (15)** shows one half of the meadow; every tile gets a partner just as far from the water. Only the mirrored tiles are right. A partner that is still missing is "not finished yet" and no slip.
- **Slanted corners (16)** are tiles cut from corner to corner, always an even number of them, so the answer is always a whole number of tiles. Nothing is ever asked about the length of a slanted fence.
- **The stone wall (17)** stands along the back of the plot. `fenceIn` leaves out the sides at the wall, for counting and for laying alike.
- **The dragon has grown (18)** takes the doubled meadow anywhere on the plot, turned or flipped too. The four times as much grass is only named afterwards.
- **Rows under clouds (19)** gives all the tiles or the whole fence. The clouds always cover the same number of rows, so they do not give the answer away.
- **Room for the most grass (20)** takes every meadow with the most tiles its fence can hold; at the wall that can be two different rectangles. The spec compares `mostTiles` with every meadow there is on a small plot.

An order that needed more than one try brings another of its kind back before the big order (`MAX_COMEBACKS` 2). A second chance won counts for the stars and is left out of the skill report. The evening sun (`PASTURE_PACES`: 60, 36 or 22 s for a middling order) only ends the bonus of 15 points. The meadow of the big order stays on the child's hillside, one plot per level, with the dragon that lives there; free building has no order, no points and no stars.

### The Riddle Express: 20 levels (`pages/express/express-riddles.ts`)

| Topic            | Levels, easiest first                                                                                                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| All aboard       | first, last and in the middle · directly in front of or behind, and somewhere behind · between and next to                                                                                                                                                          |
| Tricky clues     | clues that say "not" · "in the first or the last carriage" (14) · five carriages, and the first clue is not the one to start with · exactly one or two carriages between (15) · who sits where with which luggage                                                   |
| Clever comparing | a line from tall to small, without numbers (16) · heights (1 m 40 cm) and weights matched to children · twice or half as heavy (17) · places in a race, second to last, and "you overtake the second" · overtaking and being overtaken, and the race backwards (18) |
| Freight train    | add up the crates on each side · some crates and some sums are there · only the sums, and every answer that fits is right · a fifth sign in the middle, and only one answer (19)                                                                                    |
| Riddle masters   | which clue is not needed? · one passenger is mixed up (20) · the great journey, a riddle of every kind (needs three stars)                                                                                                                                          |

The game about clue puzzles (Logicals) and puzzle squares (issue #663, with #466 and #465). Passengers on the platform say clues, the child seats them, and only sending the train off counts as a try. Seating, taking out and pencilling "not here" cost nothing.

`express-clues.ts` holds the clues as data, `holds` for one clue and one seating, and `solve`, which lists every seating that keeps them all. The generator (`express-riddles.ts`) keeps a set of clues only if exactly one seating is left and leaving out any clue would allow another. In level 12 exactly one clue can go, and that is the question.

The numbers 14 to 20 came later (issue #908) and stand where they fit in difficulty, so the place in the game is not the number of the level. Each has a rule of its own:

- **One passenger is mixed up (20).** Every animal says one clue and one clue is not true. No seating keeps them all, exactly one seating keeps all but one, and two clues always clash openly ("I'm in the first carriage", twice). That is the way in: one of these two is mixed up, so all the others are right. Before the train is right, the game never says who it is.
- **Twice as heavy (17)** always has two pairs of weights where one is twice the other. With one pair the clue would give both away.
- **The sign in the middle (19)** adds the crates at the top left and the bottom right. Four sides alone have several answers, the fifth sign leaves one, and the child gets there by trying and correcting.
- **The big chase (18)** never goes forwards and back by the same number, and the picture beside it only shows where you are.

**How hard a riddle is** is the number of looks at a clue it takes, not the number of carriages. `deduce` solves a riddle as a child does: it takes one clue at a time and never guesses. A look that seats somebody counts one, a look that only rules a carriage out counts two (`effort`). Every stop has its own range, and the spec holds 250 journeys per level to it:

| Level | Looks | Level | Looks | Level | Looks |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 1     | 2–4   | 5     | 5–10  | 12    | 2–9   |
| 2     | 2–6   | 6     | 3–8   | 13    | 2–9   |
| 3     | 2–7   | 7     | 2–7   | 16    | 2–10  |
| 4     | 2–8   | 8     | 1–7   | 17    | 2–8   |
| 14    | 2–9   | 15    | 3–9   |       |       |

The freight wagons are counted by the sums that take away: none in level 9, one to three in level 10, and in level 11 there is no first sum at all, only trying.

- **The engine is the front.** A sign says so on every train, "in front of" means towards the engine, and from level 4 on the engine may stand on the right, so it never means "left".
- **"Directly behind" is not "behind".** The words differ in every language ("somewhere behind the bear"), and the little picture beside each clue shows the gap as dots.
- **Heights and weights** stay with page 149 of the school book: 1 m 15 cm to 1 m 55 cm in fives, 21 to 42 kg, and no step between two of them crosses a ten.
- **Puzzle squares** have sums up to 13, as on page 20, and 0 is allowed. Any crates that give all four sums are right. Some wagons come twice in level 11, and then other crates are wanted.

After a miss the passenger whose clue is not kept speaks up again. The lamp says which clue to look at next, or what "between" means. Neither names a carriage, and nobody is marked as right while the riddle is unsolved.

A riddle that needed more than one try brings another of its kind back before the last stop (`MAX_COMEBACKS` 2). A second chance won counts for the stars and is left out of the skill report. The station clock gives a riddle time by its clues and looks, and when it runs out only the bonus of 15 points is gone. Every journey builds a piece of the child's railway line (two with three stars), 24 pieces from the first station to the terminus.

### The Lantern Lake: 20 levels (`pages/lake/lake-stages.ts`)

| Topic           | Levels, easiest first                                                                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Up to ten       | 1–3 plus 1–3 · 1–5 plus 1–5 · the same, but three in a corner win · the difference of two numbers up to 9 · the same with two rocks in the lake                                                  |
| Up to twenty    | 4–9 plus 4–9 · 11–16 minus 3–8 · 4–9 plus 4–9 on a 5 × 5 lake, four in a row or in a square                                                                                                      |
| Up to a hundred | two-digit numbers plus whole tens · minus whole tens, with rocks · 28 + 6 over the next ten, corners win · two-digit plus two-digit, without crossing                                            |
| Times tables    | times 2, 5 and 10 · times 2 to 5 · times 6 to 9 · sharing, 24 ÷ 4                                                                                                                                |
| Lake masters    | the whole table on one 6 × 6 lake, four in a row · 6 × 40 on a 5 × 5 lake, rows and squares · rocks, corners and three signs in one match · one lake each of plus, minus and times (three stars) |

Nine levels came in December 2026 (issue #908). Their addresses are `lake-12` to `lake-20`, but they stand where they belong by difficulty (`LAKE_ORDER`), and every level shows its place, not its address. What wins (`shape`: a row, a corner, or a row and a square) is drawn as small lamps on the start card, over the desk and in the film, which ends with that very shape. Squares alone were tried and dropped: half the lakes ended in a tie.

The first strategy game (issue #764), after the paper game in which two markers share a row of numbers. Each side has a firefly on a number. On a turn a side moves only its own; the two numbers make a sum, difference or product, and a lantern goes on a pad with it. Three in a row win a lake, and who wins two of three lakes wins the match. So a child works out many sums backwards ("I need the 8, and the other one sits on 3") without being asked to.

- **A slip never costs the turn.** A pad that does not fit shakes the lantern off and stays struck out; only the first-try point is gone. The hint names a way to work it out, never the number.
- **The numbers left behind matter.** From level 5 the two sides have numbers of their own, and they swap from lake to lake, so both kinds are practised.
- **When nothing fits**, the wind blows the other firefly on to the number with the most to choose from (`wind`), so a lake never gets stuck.
- **The rivals** (`lake-mind.ts`) look at the board as a child does, with chances to miss things: whether they see their own row, guard against the other one, pick the best pad and think of the number they leave behind. `lake-balance.spec.ts` plays them against a model of a child: about four matches in five are won against the frog, half against the otter and a third against the owl. `BALANCE=1 npx vp test run src/app/pages/lake/lake-balance.spec.ts --silent=false` prints the table.
- **Stars** are one for playing, one for winning and one for getting at least 80 % of the pads right the first time. A level is mastered by its sums, whoever wins.
- **A friend** can play the moons on the same screen. Then nothing is scored or recorded for anybody, as only one child is signed in.

### The Penguin Ferry: 20 levels (`pages/ferry/ferry-levels.ts`)

| Topic           | Levels, easiest first                                                                                                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full ferries    | send full ferries yourself (2, 3, 5, 10 seats) · how many get full and who waits, with 2, 5 and 10 · with 3 and 4 · how many must still come to fill the last ferry · with 6 to 9 · fish crates take some of the seats |
| Everybody home  | the night ferry takes the rest too · day and night mixed · only so many trips (moons): which ferry is just big enough                                                                                                  |
| Several at once | 2 to 5 ferries with the same number on each · 3 to 6 ferries, more on each · shared fairly at night: how many carry one more                                                                                           |
| The right ferry | which of three leaves nobody behind · which leaves exactly so many · how big was the crowd · how big, if the last ferry has empty seats                                                                                |
| The fleet       | two sizes, nobody left · crowds where the big ferry first does not work · exactly so many ferries · everything mixed (three stars)                                                                                     |

Division with a remainder (issue #772), which no other game taught. The three things a child has to learn about it each have a place of their own:

- **The rest is smaller than the ferry.** A ferry sails only when it is full, so a rest that is too big is one more ferry, and the hint says so.
- **What the rest means depends on the story.** By day it waits; at night it needs a trip of its own. `ferry-6` mixes the two, so the question has to be read. With several ferries at night (`ferry-18`) those left over spread out, one to a ferry, and with a limited number of trips (`ferry-17`) the division gives the size of the ferry.
- **Dividing has two pictures.** The first nine levels fill ferries of a size (how many groups?), the three under “Several at once” put a crowd on a number of ferries (how many in each?). Every ferry of the convoy gets one penguin after the other. Its decks are open and carry no seats that could be counted.

The levels under “The right ferry” run the sum backwards, and in the fleet several answers are right, also where exactly so many ferries have to sail (`ferry-20`: every landing place is drawn on the water and has to get one). Two sizes that cannot carry a crowd are never asked, and in the tricky ones always sending the biggest ferry gets stuck, so a ferry has to be fetched back. Fetching one back costs nothing.

A slip leaves the crowd where it is and says what to look at, never the number. A crowd that needed more than one try brings another of its kind back before the last one (`MAX_COMEBACKS` 2). A second chance won counts for the stars and is left out of the skill report. All levels practise the skill `remainder`, which the parents' report counts with sharing.

### The Flying Carpets: 20 levels (`pages/carpet/carpet-levels.ts`)

| Topic           | Levels, easiest first                                                                                                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fold it!        | small tables in two pieces · fold at five · fold at the ten, 11 to 13, to 19, with 6 to 9                                                                                                                      |
| Clever ways     | which two pieces make the carpet · two carpets sewn together (17 × 4 + 3 × 4 = 20 × 4) · one strip short of whole tens (19 × 6 = 20 × 6 − 6)                                                                   |
| Big carpets     | whole tens from the small sum (30 × 4) · two or three strips off whole tens, on either side (18 × 6, 22 × 6) · half under half (16 × 5 = 8 × 10) · 34 × 5 · up to 98 × 9 · carpets with holes (20 × 8 − 3 × 2) |
| How long is it? | dividing past the table, with ten strips first (84 : 6) · with the tens the child chooses · with knots left over (87 = 14 · 6 + 3)                                                                             |
| Folded twice    | blocks of a hundred (30 × 20) · four pieces (14 × 13) · all the tricks mixed (three stars)                                                                                                                     |

Multiplying and dividing past the small table (issue #796), which no other game taught. A carpet is the array itself: 14 × 6 are 14 strips of 6 knots, and folding it is the distributive law.

- **Every fold is right.** 14 × 6 can be 10 × 6 + 4 × 6 or 7 × 6 + 7 × 6; the game never says that a place is wrong. The ten is just the easiest one, and a golden thread marks it on every carpet. Up to 20 strips a carpet folds after every strip, longer ones only between the tens.
- **The numbers belong to pieces.** Each piece wears its own sum, the piece that is asked for comes forward, and the pad says the sum again (`10 × 6 =`). The two colours are the same on the carpet, on the buttons and on the answer cards.
- **The wrong pairs of level 6 are real slips:** the rest was not multiplied (10 × 6 + 4 × 1), a strip is missing or there twice, or a piece is too short.
- **Dividing is the same picture backwards.** The knots are known and the strips are still rolled up. Any number of tens that fits may be hung up first; too many are the only slip. In level 19 (id) the knots that fill no strip hang beside the others as a strip that is too short.
- **A carpet can change its shape.** In level 17 (id) the right half really moves under the left one, with its own pattern, so a child sees that no knot is lost while 16 × 5 becomes 8 × 10. Sewing two carpets together (id 15) is folding backwards.
- **Holes are areas to take away.** The numbers at the edges of a hole say how many strips and knots are gone. There is wool all round every hole, and two holes never touch, so nothing is taken away twice.

A slip lets the corners of the carpet droop and brings the rule for that step, never the number. A kind that needed more than one try comes back once before the last carpet, with other numbers (`MAX_COMEBACKS` 2). Folding at the ten practises `long-times`, the two dividing levels `long-share`; both count as `partial-products` in the parents' report.

### The Deep Dive: 20 levels (`pages/dive/dive-levels.ts`)

| Topic                | Levels, easiest first                                                                                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Down to a thousand   | read the depth to 1000 · steer to a depth · pump down in hundreds, tens and ones                                                                                                                 |
| Down to ten thousand | read · steer · only four or five steps · the chart in pieces (5 ones, 3 thousands) · pump in thousands · more than nine of a kind (3 hundreds, 14 tens) · too far and back · how far it still is |
| The nearest station  | to thousands and hundreds · to hundreds and tens · all three mixed · everybody who lives nearest to a station                                                                                    |
| Who lives deeper?    | three and four animals in order · with the same digits (4079, 4097, 4709)                                                                                                                        |
| About where?         | a rope without marks to 1000 · to 10,000 · everything mixed (three stars)                                                                                                                        |

Numbers up to 10,000, rounding and estimating (issue #798). The other games stop at 1000 and none of them rounded. The depth rope is a number line that hangs down, so more is always deeper.

- **Reading and steering are the same rope both ways.** Only the ends and the middle carry a number, and a mark that says its own number is never asked for. The step from mark to mark changes (100, 50, 10, 5), so counting in ones does not work.
- **Pumping is place value with the hands.** One stroke is a thousand, a hundred, a ten or a one. Air is counted in strokes: there is always enough for the shortest way and one stroke too far and back. In `dive-8` only the clever way has air enough (190 = 200 − 10).
- **Rounding means the nearest station.** The rope first shows the way between the two stations, later it does not. A depth exactly in the middle is never asked, because that is a rule and not a thought.
- **Not every rope has ten steps** (`dive-17`). With four or five the child has to work out how much one is. These ropes say only the numbers at their ends, as the middle would give the step away.
- **More than nine of a kind** (`dive-18`): "34 tens and 5 ones" or "2 thousands and 13 hundreds". After a slip the chart takes "13 hundreds" apart into ten and three.
- **How far is it still?** (`dive-19`) A pink row of beads runs from the boat to a pink station, down or up, and always past a thousand once the numbers are big. Both depths are written there; what is typed is the way between them. Typing the station's depth gets a hint of its own.
- **Rounding backwards** (`dive-20`): one station and four animals, two or three of which live nearest to it. One that belongs there always begins with another digit (2700 to 3000), and one that begins with the same digit does not (3700). A slip writes the middles between the stations on the rope.
- **A rough guess is right when it is close,** within 7 % of the rope (`CLOSE`). After a slip the middle appears on the rope as help.

A slip says how to look ("how far is it from one mark to the next?"), never the number. A kind that needed more than one try comes back once before the last dive (`MAX_COMEBACKS` 2). Rounding and guessing count as `about` in the skill report, everything else as `large-numbers`.

### Turtle Land: 20 levels (`pages/turtle/turtle-stages.ts`)

| Topic               | Levels, easiest first                                                                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Making it bigger    | two landscapes on 4 × 3 · three on 4 × 4 · four between stones · every landscape is there twice, to be joined; the houses stand on the shell already                                   |
| Fields times houses | the sum is written out: two houses to join · houses come from the sea · animals wait for their landscape and build a house there · a shell of 5 × 5                                    |
| Look for yourself   | the child counts fields and houses · five landscapes and stones · a rainbow that counts for every landscape beside it · up to three houses on a field                                  |
| Matilda's wishes    | no free spot (+10) · a river of lake from the left edge to the right one (+10) · a lake of seven fields and no free spot · a river, no free spot, a rainbow and two who wait, on 6 × 5 |
| Against Hector      | in turns from the same three tiles, against a playful, a careful, a watchful (with rainbow and guests) and a clever turtle (the last needs three stars)                                |

A game about laying double tiles, after board games like Kingdomino and Dragomino (issue #801), with names, pictures and level rules of our own. It is not a row of tasks: one round is one land, and what the child decides early decides the sums at the end. It trains planning ahead (keeping an edge open, giving up a small gain for a big one), seeing which fields hang together, and why it pays to multiply: every house sends one animal to every field of its landscape, so a landscape is worth fields × houses.

- **Every tile that fits may be laid.** There is no wrong place, only better ones. The film and the light round the fields a tile would join show what it does before it is laid.
- **Multiplying grows out of the picture.** In the first topic the animals hop out while the land grows and are only added up at the end. The second topic says "4 fields × 2 houses", from the third on the child finds both numbers in its own land. Landscapes with one house are never asked, and the total only where at most four numbers are added.
- **Joining two landscapes joins their houses too.** 3 × 1 and 2 × 2 become 5 × 3, which is the discovery of the game. The fourth level is made for it: two woods and two lakes with a house each lie at the corners, and the animals double the moment two of them meet.
- **What is new can be seen before it counts.** A guest's house already stands on the tile while it hovers over the right spot, the rainbow lights up with every landscape it belongs to, and a finished river falls over both edges of the shell into the sea. `turtle-balance.spec.ts` checks that somebody who looks gets the river in most lands, and that nobody gets it by chance.
- **Stars are fair for every sea.** The goals are measured with the very tiles of the round: a computer that always takes the best next tile plays them four times, and 90 % of its land brings three stars (`THREE_STARS`). Against Hector the bigger land counts.

A wrong number brings a hint that fits the slip (added instead of multiplied, one house forgotten, miscounted), never the number, and the second one writes out how many fields and houses there are. Sums count as `sums-20` on the first four levels and as `times` after that. The optional gull takes one of the loose tiles away when time is up, never the one in the child's hand, and only its bonus is gone.

`turtle-balance.spec.ts` plays every level with four players. A rough model of a child gets about nine tenths of the land of the player who sets the goals; laying anywhere gets a third. The model wins three quarters of the lands against the playful Hector, about 60 % against the careful, half against the watchful and 43 % against the clever one, and planning ahead wins most.

### Caterpillar Jam: 20 levels (`pages/jam/jam-stages.ts`)

| Topic             | Levels, easiest first                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| Make room         | a leaf of 5 × 5: one or two moves · two or three · a ladybird who crawls every way: 2–4 · three or four |
| Long caterpillars | a leaf of 6 × 6 with caterpillars of three cells: 3–5 moves · 5–6 · a giant of four cells: 6–7 · 6–8    |
| Dewdrops          | drops that nobody can push away: 4–6 moves · 6–8 · 8–10 with narrow lanes                               |
| Strawberry first  | Rosa crawls back to a strawberry before she leaves: 4–6 moves · with dewdrops: 6–8                      |
| Rosa and Benno    | two who want to leave, one to the right and one at the top: 4–6 moves · 6–8 · 8–10                      |
| Two friends       | two caterpillars on one daisy chain move as one: 5–7 moves · with the ladybird: 7–9                     |
| The big knot      | 9–11 moves · 11–13 (the last needs three stars)                                                         |

A sliding-block puzzle after games like Rush Hour (issue #809), with names, pictures and leaves of our own. Every caterpillar crawls only forwards and backwards in its lane, and Rosa's way to her flower has to be free. There is nothing to calculate. It trains thinking backwards from the goal ("who is in the way, and who is in their way?"), planning several steps before the first one, and undoing an idea that did not work. The Memory world's games ask a child to keep things in mind, this one to look ahead; it counts as `logic` in the skill report, with the Riddle Express and the Lantern Lake.

- **Every leaf can be solved, and the game knows how fast.** `solve` in `jam-leaf.ts` looks through all positions, breadth first. `jam-leaf.spec.ts` works out every leaf of every level again and compares it with the number of moves the level promises.
- **One move is one caterpillar, however far it crawls.** Sliding the same one on is still that move, and sliding it back takes the move away again, so trying out costs nothing.
- **The goal leaves room for a detour**: half as many moves again as the shortest way, and one more (`goalFor`). A leaf within its goal counts for the stars, the shortest way brings a few more points.
- **Three rules change what a move is.** The ladybird is one cell big and goes round corners, so the question is where to park her. The strawberry gives Rosa two goals in one lane, one behind her and one in front. The two friends need room for both at once. The specs check that every leaf of such a level needs its rule on the shortest way.
- **There is no wrong answer and no dead end.** Every move can be taken back, one by one or all at once.
- **The lamp thinks along, it does not solve.** It first shows who is in the way, and asked again who moves first on the shortest way from here, never where to. After the second time the leaf counts for the stars only when the child starts it again.

The optional snail eats a corner of the leaf when time is up. Only the bonus goes with it, and the leaf stays as it is.

### Washing Day: 20 levels (`pages/wash/wash-stages.ts`)

| Topic         | Levels, easiest first                                                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rows          | one colour in order up to 10, two colours · four colours · some numbers as dots, up to 9 · from 8 to 20                                                                                     |
| Equal numbers | the same number in 3 or 4 colours · some numbers as sums, up to 18 · rows and equal numbers together                                                                                        |
| Rehanging     | one or two socks have to come down · one to three, long rows are cut · a magic sock that can be any other · two to five, up to 20 · frozen socks that stay, with numbers past 30, 40 and 60 |
| Rows in steps | by 2 · by 10 and 5 · by 3, 4 and 6 · every line has a board and a step of its own                                                                                                           |
| The big wash  | four lines and 3–5 socks to rehang · counted pegs and no spare line · five lines and 4–6 · by 7, then five lines and 5–8 to rehang (needs all three stars)                                  |

A sorting game after tile games like Rummikub (issue #815), with a story, pictures and washes of our own and for one child alone. A sock fits in two ways, by its colour and by its number, and the child has to see both at once. It trains the order of numbers up to 20 and in steps, and above all to give up an arrangement that is right for a better one. The Pattern Weaver asks how one ribbon goes on, this game how everything fits together.

- **Every wash can be hung, and the game knows with how little.** A wash is made from one that hangs. `easiestWay` in `wash-lines.ts` then goes through all the ways to hang it and counts how many socks have to come down; a level only takes washes within its rules. `wash-stages.spec.ts` checks many washes of every level.
- **There is always one line more than it takes**, so there is room to sort, and at most six socks to a line. Only where the pegs are counted (`wash-20`) there is none: every peg needs a sock, and the basket is the place to sort.
- **Six levels bring a rule of their own** (issue #908). Dots and sums (`wash-15`, `wash-16`) show a number in another way, and a screen reader hears the sum, never what it comes to. The magic sock (`wash-17`) fills a gap, goes on with a row or is the colour a set needs; from the third wash on it hangs already and has to be won back. Frozen socks (`wash-18`) cannot be taken down, and one is only frozen when that makes the wash harder. With a board on every line (`wash-19`) the same colour goes on in two steps, so the boards have to be read. Each has its own film, and the status says what is new until the first move.
- **Any right way counts**, not only the one the game was made from.
- **There is no wrong answer and no dead end.** A line that does not go together says that, never which sock is wrong. Every move can be taken back, one by one or all at once.
- **The lamp thinks along.** It first shows one sock that is needed on another line, or one from the basket that is easy to place, and asked again before the next move all who belong on one line. After the second time the wash counts for the stars only when the child starts it again.

The optional cloud brings rain when time is up. Only the bonus goes with it, and the socks hang as they hung.

### Who Is Still Awake?: 20 levels (`pages/awake/awake-stages.ts`)

| Topic             | Levels, easiest first                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Look closely      | 6–8 windows, animals and hats · 8–12, glasses and what somebody holds · twins, only the place of the window counts · 12, pyjamas too, up to five features at once  |
| Ask cleverly      | 12–15 windows · 16 · 16–20, no question to spare · two cards make one question, this or that                                                                       |
| House numbers     | even, bigger than, table of five, up to 20 · tens and ones up to 50 · what the two digits have to do with each other, 10 to 99 · tables of 3, 4, 5 and 10 up to 40 |
| Bigger or smaller | 10 and 20 windows in order · 20 and 50 · 50 and 100, the child sets the number itself · mixed numbers with gaps, up to 50, 100 and 990                             |
| Strange nights    | yes means no, always or with every other answer · all questions in one letter of 4, 5 and 6 cards                                                                  |
| The race          | against a sleepy, then a careful magpie · against a careful, then a clever one (needs all three stars)                                                             |

A questioning game after games like Guess Who (issue #818), with a story, pictures and houses of our own and for one child alone. It trains two things no other game here has: to work out what a yes or a no says about everybody else, and to choose the question that helps most whatever the answer. With house numbers the same thinking meets even and odd, tens and ones and the times tables, and in a street of numbers it becomes the search by halves: seven questions find one of a hundred.

- **Everybody can be found.** `openSearch` takes only houses in which the questions tell everybody apart, and no card lies there that tells nobody apart.
- **The goal is what a clever head needs with bad luck.** `cleverNeeds` always halves as well as possible; the first levels allow one or two questions more. Within the goal a search counts for the stars, and two lights tried too early are forgiven.
- **The child puts the lights out itself.** The game never does it by itself, because that is the thinking. A light that has to stay on stays on, and the child looks at the answer again.
- **The lamp counts, it does not choose.** It shows on every card how many windows say yes and how many no; while an answer is open it says in words whom it sends to sleep.
- **Six levels bring a way to ask of their own** (issue #908). In a house of twins (`awake-15`) the cards show the place: top, ground floor, left half, the ends of a row. With two cards for one question (`awake-16`) a pair always saves a question, or the house is not taken. `awake-17` asks whether the tens digit is the bigger one and whether both digits make more than 9. In the mixed street (`awake-20`) most numbers are small, so half of the biggest number is a poor question and the child looks for the middle of the numbers themselves. On the upside-down night (`awake-18`) the moon stands on its head while yes means no, and a line under the house says so. For the letter (`awake-19`) all questions are chosen before the first answer comes; 30 to 75 of a hundred choices tell every window apart, and whoever chose others writes a second letter. There the lamp counts how many windows can still be mixed up.
- **The race is fair.** A simulated child that asks one of the better third of the questions beats the sleepy magpie more than three times in four and the clever one about as often as not or better (`awake-game.spec.ts`). Losing the race costs its bonus only.

The optional sunrise only takes its bonus with it.

### The Runaway Planets: 14 levels (`pages/planets/planets-stages.ts`)

| Topic               | Levels, easiest first                                                                                    |
| ------------------- | -------------------------------------------------------------------------------------------------------- |
| Around the Sun      | the first four planets · six, with Jupiter and Saturn · all eight, some of them still in place           |
| All eight planets   | 4 to 6 fly off · all eight, after a look first · all eight without a look                                |
| Big and small       | three or four of very different size · nearly alike, and the Sun beside Jupiter and Earth · all eight    |
| Off with the rocket | "the biggest planet", names on the map · without names · "the fifth planet", "between Earth and Jupiter" |
| The great tour      | two or three stops with little fuel · up to four, some of them riddles, not a drop to spare              |

The first game about the world instead of numbers or shapes (issue #823). What it teaches, and in which order, follows what primary schools do: the ESA teaching unit for ages 4 to 10 goes from the names to the order, then to the sizes, then to what each planet is like, and notes that school books rarely show the true sizes side by side ([ESERO, Unsere Planeten](https://ars.electronica.art/esero/files/2017/04/ESERO_A4_Unsere-Planeten_Lehrerteil_002.pdf)). Sizes get a topic of their own because they stay wrong for years: in a Norwegian study nearly half of the middle-school pupils thought planets were bigger than stars, and lessons hardly changed it ([Physics 11, 93](https://physics.aps.org/articles/v11/93)). That is why the Sun once stands beside Jupiter. A sentence for the order is what German schools use too ([DLR](https://www.dlr.de/de/next/schule-und-ausbildung/scienceathome/das-sonnensystem-fur-zu-hause)); ours are our own, one for each language.

- **Learning by putting back, not by a quiz.** Zip the comet sweeps the planets off their paths and the child puts them back. A wrong place answers with what is true there ("Phew, too hot!", or too wide for the ring) and the planet hops back into the box.
- **Only facts that last.** `planets-sky.ts` asks nothing that may change while a child grows up: never how many moons a planet has, and nothing about dwarf planets. Sizes and distances are those of the [NASA fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/index.html).
- **True where it says so.** In the size rows planets are drawn to scale, against each other and against the Sun. In the sky with the paths the planets are not to scale, or most of them would be too small to see and to tap.
- **The tour is a route puzzle.** One path costs one drop of fuel. From level 13 the list is in an order for which the fuel does not last, so the child has to sort the stops first. `shortestTrip` makes sure that it always works out. A rocket that is stuck is filled up by a tanker, and only that trip loses its star.
- **The star map may be read.** It shows the sentence for the order, how many Earths wide a planet is, or the names. Looking costs only a small bonus.

The optional comet comes back when time is up and sweeps the planet that was placed last away again. Every level ends with a card for the child's space album.

### The Sleepy Robots: 20 levels (`pages/robots/robots-stages.ts`)

| Topic                | Levels, easiest first                                                                                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Find the place       | two or three parts that lie the right way round · three · four                                                                                                            |
| Turn them            | two or three parts, turned any way · three · one or two of them are rusty and cannot be turned · four                                                                     |
| Flip them over       | the same with parts that have a left and a right hand · three or four · four with few solutions                                                                           |
| Special robots       | two bellies to share the parts between · squares with a picture that take only the part in the picture · a robot whose two sides are mirror images, with every part twice |
| Big robots           | five parts on 17 to 20 squares · five and six parts on up to 24 squares                                                                                                   |
| Too many parts       | one part is left over, only turning · one or two left over, turning and flipping · two bellies with one or two left over                                                  |
| For master engineers | two left over, of six or seven · the giant: up to seven parts on 25 squares, one of them rusty, with one or two pictures                                                  |

A packing puzzle after games like Katamino, Ubongo and the pentominoes of the maths lesson (issue #822), with a story, parts, bellies and level rules of our own. German primary schools use pentominoes for turning, flipping and filling shapes from the second or third year on ([Uni Regensburg](https://epub.uni-regensburg.de/43806/1/gsum20180333-2.pdf), [Schulentwicklung NRW](https://www.schulentwicklung.nrw.de/materialdatenbank/material/download/1581)). A review of 29 studies found that spatial training also helped a little in maths ([Hawes et al. 2022](https://openresearch.surrey.ac.uk/esploro/outputs/journalArticle/Effects-of-Spatial-Training-on-Mathematics/99783428802346)). But with 17,648 children aged six to eight, training memory for places and reasoning helped maths more than turning shapes and tangrams did ([Judd and Klingberg 2021](https://www.nature.com/articles/s41562-021-01118-4)), and which conditions carry over to maths is still open ([Lowrie and Logan](https://pmc.ncbi.nlm.nih.gov/articles/PMC10299554)). So the game promises practice at turning and fitting, and nothing more.

- **One new thing at a time.** First the parts only have to find their place, then they may be turned, then flipped, and only at the end does the child have to choose which ones to use.
- **Every special robot has a thought of its own.** Rust: the part that cannot move comes first, and the others go round it. Two bellies: count the squares and share the parts out. A picture: begin where you know most. A mirror robot: what is right on the left is right on the right, turned over. The two last topics mix them.
- **Always solvable, never too open.** `robots-solver.ts` cuts every belly into real parts and counts the ways to fill it. A level says how many there may be at most: fewer are harder. No part is a single square, so nothing can be filled up at random.
- **Trying is free.** A part that does not fit stays in the hand, and one in the belly comes out with a tap. Only the small bonus for "almost at the first try" depends on how often that happens.
- **The lamp teaches where to look.** First it lights the square with the fewest choices, which is how good players begin, or makes the part wobble that is in the way. Only the second press says which part goes there, and then that robot brings no star.
- **The hiccup throws out one part, not the work.** When the alarm clock rings the part that went in last is out again and the bonus is gone. It does not count as a mistake.

### The Meerkat Dig: 20 levels (`pages/dig/dig-stages.ts`)

| Topic                      | Levels, easiest first                                                                                                                                                                    |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Count and dig              | one number a line on 4 × 4 · on 5 × 5 · on 5 × 5                                                                                                                                         |
| What is certain?           | 6 × 6, where a long group covers the middle wherever it begins · the same with harder pictures                                                                                           |
| Two and three groups       | two numbers in a line on 5 × 5 · up to three on 5 × 5 · up to three on 6 × 6                                                                                                             |
| Two colours                | the numbers have the colours of their stones, and two colours may touch: 5 × 5 · up to 8 × 6 with up to five groups in a line                                                            |
| Big walls                  | 7 × 7 · 7 × 7 · 8 × 8                                                                                                                                                                    |
| Worn-away numbers          | up to two numbers are missing · three · up to five, but a few stones lie free from the start · four, on up to 8 × 8                                                                      |
| Riddles of the old masters | round numbers count all the stones of a line, wherever they lie · a mirror wall whose right half has lost its numbers · round numbers, missing numbers and free stones together on 8 × 8 |

A picture puzzle after nonograms (issue #826), with a story, pictures and level rules of our own. Publishers of worksheets offer 5 × 5 nonograms for children aged five to seven ([Twinkl](https://www.twinkl.com/resource/novas-nonogram-the-puzzle-pack-volume-12-level-1-difficulty-t-pz-1631103587), [Education.com](https://www.education.com/worksheet/article/nonogram-puzzle-1-reveal-the-picture)), which is where the size of the first walls comes from. We found no classroom study that says nonograms help with anything else, so the game promises practice at reasoning ("this must be a stone, because …") and nothing more.

- **Never a guess.** `dig-lines.ts` reads a wall one line at a time, the way a careful child does, and `dig-stages.spec.ts` holds every picture to it: from the numbers alone, each step is certain in some line. Numbers only wear away as long as that stays true.
- **The special walls keep that promise too.** `readLine` knows two colours, round numbers and mirror walls, and the map uses it as well. A stone lies free only where a child would be stuck without it, and a number becomes round only while the wall can still be read.
- **On a mirror wall one stroke does both halves.** A stone, a flag or a beetle on one side is there on the other side as well, and it counts as one slip.
- **A slip is a beetle, not a cross.** Digging where nothing lies uncovers a beetle, which also tells the child something. One a wall is forgiven, the second costs the wall's star.
- **A done number clears its line.** The rest of its sand trickles down by itself, so the child thinks and does not tidy up.
- **The map teaches where to look.** First it lights the easiest line in which something is certain, or the flag that stands on a stone. Only when it is asked again does it say which square, and then that wall brings no star.
- **The first two walls of a device light their first line by themselves**, so a child who has never seen such a puzzle knows where to begin.
- **The storm buries three stones, not the work.** They are the last three, so the child still knows why they were there. It does not count as a mistake.

### Around the World: 14 levels (`pages/globe/globe-stages.ts`)

| Topic            | Levels, easiest first                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| Turn the globe   | animals that stand on the globe · the poles, the equator, the northern and the southern half              |
| Land and sea     | seven continents with their names · without names · five oceans                                           |
| Who lives where? | well-known animals, nobody stands there any more · less known ones                                        |
| Finding your way | riddles ("the continent south of Europe") · famous places · big countries                                 |
| Europe up close  | countries · capitals · flags                                                                              |
| The great tour   | three stops on one tank of gas: the shortest trip fits, and starting with the nearest stop often does not |

A game about the world, on a globe instead of a flat map (issue #834). The order follows what primary schools teach: in England five- to seven-year-olds name and locate the seven continents and the five oceans, use the four compass directions and learn about hot and cold places by the equator and the poles, with world maps, atlases and globes; the countries of Europe and their major cities come from seven on ([national curriculum](https://www.gov.uk/government/publications/national-curriculum-in-england-geography-programmes-of-study/national-curriculum-in-england-geography-programmes-of-study)). Bavarian primary schools also teach finding one's way with maps and the compass directions in years 3 and 4 ([LehrplanPLUS](https://www.lehrplanplus.bayern.de/fachlehrplan/grundschule/3/hsu)).

- **Landing, not a quiz.** There are no answers to choose from. The child turns the globe and says where to land, and the photo shows what is really there, right or wrong.
- **A miss teaches a place.** It names the land or the sea and shows who lives there. For a place on the map (a country, a capital, something famous) it also says which way to go on and how far, but never the answer.
- **Near is near enough.** `landingFor` lands a finger that comes down beside a small country or a famous place on it. Continents and oceans have to be hit.
- **Only facts that last, and no quarrels.** The coasts are Natural Earth's (public domain, `scripts/globe/atlas.cjs`). Only countries a level can ask for have an outline, all others melt into their continent, and places that two continents share count for both.
- **The guide leaves the thinking to the child.** It marks three places. It writes their names only where the name is not the answer already. A photo with its help does not count as found alone.
- **The tour is a route puzzle.** `globe-stages.spec.ts` holds every tour to it: the best order fits the tank, and another one does not. Whoever runs out of gas starts again with a full tank, and only that tour loses its star.

The optional night takes only its bonus with it. Every level ends with a photo for the child's travel album.

### The Pop-up Book: 14 levels (`pages/popup/popup-stages.ts`)

| Topic                   | Levels, easiest first                                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Write the word          | a short word from exactly its letters · 3 letters too many · letters that are easily mixed up (B, D, P) · long words |
| Words that cross        | 2 words · 3 words · 3 words, and one picture is an ink blot · 4 words with letters too many                          |
| Find the mistake        | one wrong letter in each of 3 words · in each of 4 words that cross                                                  |
| Everything in its place | 4 words are there, where do they go? · 5 words                                                                       |
| Read and write          | a sentence to read instead of a picture · one page of everything                                                     |

The first game about letters (issue #852), after picture crosswords, games with one shared pool of letters and Kriss-Kross puzzles. The words, pictures, riddles and levels are our own. Practising spelling on purpose helps more than spelling by the way, and it helps reading too: that is the result of a [review of 53 studies](https://link.springer.com/article/10.1007/s11145-014-9517-0) by Graham and Santangelo (2014). Those studies were about lessons with a teacher; that a game does the same is our hope and not a finding.

- **The pool is a clue.** All words of a page share the letters on the desk, so what is left over tells something about the words that are missing.
- **One letter for two words.** Whoever knows one word has a letter of the next. The ink blot can be found only like that.
- **Wrong letters look or sound like the right ones.** The letters too many and the misprints come from a table for each language (`popup-words.ts`), because what is easily mixed up is not the same in German and in Spanish. A misprint never makes another word of the game, and it is never where two words cross.
- **Words are capital letters, as in every crossword.** So there is no ß, and French and Spanish have no accents in the squares (Ñ stays). When a word is right, it is shown as it is written, with its accents and small letters.
- **No answer is given away.** The first miss says that something is wrong, the second takes the wrong letters out. The lamp shows letters without their order, which costs the star of that word.
- **There is only one way to fit the words in.** `popup-game.spec.ts` checks it, and that counting the squares alone is not enough.

The optional bookworm eats the bookmark when the time is up. That costs the bonus and not the star. Every level puts a landscape with a tongue twister into the child's book.

### The X-ray Clinic: 14 levels (`pages/xray/xray-stages.ts`)

| Topic                 | Levels, easiest first                                                                                                 |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Swallowed!            | one or two things that nobody should swallow · the same beside food that may stay                                     |
| Bones                 | six bones to find by name · the bone with a crack · arms, legs and pelvis · bones of animals · what is this bone for? |
| Who is it?            | three animals that look very different · four that look alike, without their outline                                  |
| Inside the body       | brain, heart, lungs, stomach, liver and gut · what does each of them do? · a day with everything                      |
| Ways through the body | the way of the food · food or breath, whose way is it?                                                                |

The first game about the body (issue #860), after doctor kits and see-through body books. The pictures, patients and levels are our own. The body is a fixed topic of the first school years (there is [Austrian teaching material on the way of the food](https://www.oesz.at/fileadmin/external_import/oeszatdb42/chawid/028b_dieVerdauung_FokusDaz_Grundschule_Oesz.pdf)), and when children draw what they think is inside them, they know some organs far better than others ([Reiss and Tunnicliffe, 2001](https://discovery-pp.ucl.ac.uk/id/eprint/1490583/1/Reiss2001Students383.pdf)). So the easy levels have the brain and the heart, and gullet, windpipe and gut come later.

- **The hands move a light, and the eyes search.** Only what is in the round light can be seen, so a child has to look at a body part by part, and remember where something was.
- **A wrong tap teaches a name.** The game says what was tapped ("That is the liver.") and keeps the name on the desk. It never says where the right part is. The lamp describes the place, or lets the edge of the light get warmer, and costs the star of that patient.
- **The names come first, and then what the parts do.** The questions about what a part does never contain its name; `xray-messages.spec.ts` checks that in all four languages.
- **The same bones in everybody.** The animals show that a wing, a flipper and a leg have the same bones as an arm, only longer, shorter or bent.
- **Only facts that last.** No disputed numbers, and nobody bleeds, cries or gets a needle.
- **What can be tapped is drawn there.** `xray-bodies.spec.ts` checks the places of all bones and organs, that cracks lie on bones and that things in a tummy lie side by side.

The doctor is a firefly. With the optional clock it gets tired, and its light gets smaller until it has to rest. That costs the bonus and not the star. Every level adds an X-ray photo with something true about that body to the child's collection.

### The Little Wilderness: 14 levels (`pages/wild/wild-stages.ts`)

| Topic                  | Levels, easiest first                                                                                                                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bring in life          | one hunter and what it eats, then three kinds · two and three hunters · chains of four with little room · a hunter that eats two or three a day · two hunters that want the same · a hunter with a choice · a day with everything |
| Food chains            | from the plant to the hunter · the same with somebody who does not live here                                                                                                                                                      |
| What is going on here? | who is hungry without the lost kind? · put it right with one change · of whom will there be more? · with two changes · who notices, in webs with a second food                                                                    |

A game about who lives on whom (issue #865), after board games in which a habitat has to be in balance ([Ecologies Junior](https://whalemuseum.org/products/ecologies-junior-ocean), [Eco Chess](https://www.nsta.org/science-and-children/science-and-children-januaryfebruary-2023/eco-chess)). The pictures, places and rules are our own. Primary school children know a great deal about who eats whom but often think of single pairs, and believe that a change touches only the next in line ([Allen](https://eprints.kingston.ac.uk/38245/1/Allen-M-38245-AAM.pdf), [common student ideas](https://www.cpp.edu/respect/resources/documents_5th/gr5.fw_common_student_ideas.pdf)). So the child does not learn chains by heart: it builds a place, lets a day go by and sees what comes of it.

- **One rule makes the whole game.** Everybody eats, and one of every kind has to be left in the evening. From that alone it follows that a place needs more prey than hunters, and more plants than prey, which is the [food pyramid](https://www.lernhelfer.de/index.php/schuelerlexikon/biologie/artikel/nahrungspyramide).
- **The day is the answer.** Nobody says "wrong": the hungry fox stands there with a hare in its thought bubble, or the meadow is bare. Then everybody is back as before, and the child changes something.
- **It cannot be solved by filling up.** The room is so small that at most one or two more than the fewest fit in. `wild-stages.spec.ts` checks that every place can be solved, that it has to be thought about and that every question about a missing kind has exactly one answer.
- **Nothing cruel to see.** Whoever is eaten is gone with a small hop, nobody dies of hunger, and a kind that was gone comes back at the end of the place.
- **Who eats whom is true.** The kinds in a place really live together, and no two are put there of which one would eat the other without the game saying so. What they eat is made simpler, and the picture under every kind shows it.
- **The lamp shows where to look, and no number.** In a place it points at a hunter and its food, from the top down. Of the cards it takes a wrong one away, or, in a chain, only the stranger.

With the optional clock a rain cloud is on its way. When it arrives it rains, which costs the bonus and not the star. Every level adds a photo with something true about an animal to the child's collection.

### The Dark Doll's House: 14 levels (`pages/volt/volt-stages.ts`)

| Level | Topic              | What there is to do                                                                      |
| ----- | ------------------ | ---------------------------------------------------------------------------------------- |
| 1     | Make light         | Close the circle: one lamp, then two; the first cable is there already                   |
| 2     | What conducts?     | Put things into the gap: find one to three of three to five that let the current through |
| 3     | Make light         | A switch that turns the light on and off, and two that both have to be closed            |
| 4     | Follow the current | Will the lamp go on? A switch is open, or a cable is cut                                 |
| 5     | Follow the current | Why is it dark? A cut cable, a loose end, a broken bulb or an open switch                |
| 6     | What conducts?     | Two to four of five or six things                                                        |
| 7     | Make light         | Two lamps with full strength: each with a way of its own; one of two switches is enough  |
| 8     | Follow the current | Who wants light, and who sleeps? Find the switch of each room                            |
| 9     | Follow the current | A bulb is missing: which lamps shine all the same?                                       |
| 10    | What conducts?     | Find what stops the current                                                              |
| 11    | Make light         | A switch for each lamp                                                                   |
| 12    | Follow the current | A cable is broken inside: the dark rooms say which one                                   |
| 13    | Follow the current | Four rooms with two to four switches                                                     |
| 14    | Make light         | A bit of everything                                                                      |

A game about simple electric circuits (issue #869), after building games in which a circuit is laid by hand ([Circuit Maze](https://legacy.thinkfun.com/products/circuit-maze/)). The houses, pictures and rules are our own. Circuits, conductors and switches are in the primary science lessons of several of our countries ([Forschermappe, Vorarlberg](https://vobs.at/fileadmin/user_upload/images/beitraege/VS-Forschermappe/Thema_Elektrizitaet_Lehrerinformation.pdf)). Young children often believe that one cable from the battery to the lamp is enough, or that the current is used up on its way ([Victoria](https://www.education.vic.gov.au/school/teachers/teachingresources/discipline/science/continuum/Pages/electriccircuit.aspx), [Glauert](https://discovery.ucl.ac.uk/1502790/1/Glauert2009How_children_understand1025.pdf)).

- **The current is worked out, not looked up.** `volt-circuit.ts` solves every circuit a child can lay: how bright each lamp is, which way the current goes in each cable, and whether it runs back without a lamp. So whatever the child builds does what the real one would, and there is more than one right way.
- **The current runs all the way round.** The dots move in the whole circle at the same speed, before the lamp and after it, against the idea that it is used up.
- **The house is the answer.** Nobody says "wrong": the lamp stays dark, both shine weakly, a light stays on although the switch is open, somebody wakes up or the battery gets hot. The cables stay where they are, and the child changes something.
- **Say it first, then see.** In levels 4 and 9 the child marks the rooms before the current is turned on.
- **Things that conduct are clear cases.** A thing is of one material, and its name says so when the picture could mean both. Nothing is asked where grown-ups would argue, such as a pencil or a wet hand.
- **Batteries, never a socket.** The line stands on every start page, and there is no socket in the house.
- **The lamp never points at the answer.** It names what to look at, takes one wrong thing or letter away, and marks the feet of lamps that have no cable yet.

With the optional clock a candle burns down. When it goes out, the bonus is gone and not the star. Every level adds a lamp with something true to tell to the child's collection.

### The Music Box: 14 levels (`pages/cogs/cog-stages.ts`)

| Level | Topic            | What is new                                                           |
| ----- | ---------------- | --------------------------------------------------------------------- |
| 1     | Build with cogs  | The hamster runs already, and what is put up turns at once            |
| 2     | Which way round? | Three to five cogs in a row: who will turn the way of the arrow?      |
| 3     | Which way round? | Six or seven cogs, some that lead nowhere                             |
| 4     | Build with cogs  | The dancer wants to go one way: one big cog or two small ones?        |
| 5     | Build with cogs  | Two dancers share the cogs in the tray                                |
| 6     | Fast and slow    | Who will be the fastest, or the slowest?                              |
| 7     | Fast and slow    | Who will be just as fast as the hamster’s cog, whatever is in between |
| 8     | Fast and slow    | The dancer’s own cog is missing, and it wants to be a hare or a snail |
| 9     | Which way round? | Belts keep the way round, crossed ones change it                      |
| 10    | Build with cogs  | Building behind a belt                                                |
| 11    | Build with cogs  | Three or five cogs in a ring block each other: one has to go          |
| 12    | Fast and slow    | The hamster’s cog goes round so often: and the dancer’s?              |
| 13    | Build with cogs  | The right way round and the right speed at once                       |
| 14    | Build with cogs  | A bit of everything                                                   |

A game about cogs (issue #887), after building sets and gear puzzles that exist for children (such as [Crazy Gears](https://www.commonsensemedia.org/app-reviews/crazy-gears)). The box, the hamster, the dancers, the levels and all rules around them are our own. Cogs belong to primary science: North Rhine-Westphalia has [tasks about them](https://schulentwicklung.nrw.de/materialdatenbank/material/download/1597) for Sachunterricht, Austria has [lessons](https://digi.case.eeducation.at/startseite/getdcepdf/130543.dce.pdf), and building sets have [material for the third and fourth year](https://www.fischertechnik.de/-/media/fischertechnik/fite/service/elearning/lehren/class-set-gears/technika-didaktisches-mat-getriebe-m3-primar-lsungen.ashx).

- **Way before speed.** [Reuter and Leuchter (2021)](https://zendy.io/title/10.1002/tea.21647) looked at what children of five and six know about cogs, and at how play with them helps. So way and speed have levels of their own first, and come together only in level 13.
- **The cogs are real.** Eight, sixteen and twenty-four teeth that go into each other in the picture as they do in the rules (`cog-turn.spec.ts`); a cog’s colour says its size.
- **Think first, then look.** Except in level 1 the hamster waits until the child sends it, or has said who it will be. The machine is the answer.
- **There is a real choice.** Where a way or a speed is asked for, the tray also makes a machine that runs and does not please (`buildBoard` tries out every way to fill the pegs).
- **A miss is where learning begins.** The hamster goes on running, a sentence says who is not happy and why, and every change shows at once.
- **No help shows the answer.** When it is asked who turns which way, only cogs without a dancer show theirs, and at most two of them (`cog-game.spec.ts`).
- **Colours have shapes.** The arrows of the two ways round differ in colour and point in different directions, so nobody has to tell green from purple.

With the optional clock the candles beside the machine burn down. Then it plays in the dark, and only the bonus is gone.

### The Bathtub Harbour: 14 levels (`pages/tub/tub-stages.ts`)

| Level | Topic           | What is new                                                        |
| ----- | --------------- | ------------------------------------------------------------------ |
| 1     | Float or sink?  | Two or three things that float make a way for the mouse            |
| 2     | Float or sink?  | The same shape twice, of two materials                             |
| 3     | Float or sink?  | The crab wants what sinks                                          |
| 4     | Float or sink?  | A big pumpkin floats, a small grape does not: size does not decide |
| 5     | Float or sink?  | A bit of everything, for the mouse and for the crab                |
| 6     | The water rises | One piece lifts the water by as many lines as it has cubes         |
| 7     | The water rises | Two pieces together                                                |
| 8     | The water rises | Kilos are written on the pieces, and they make no difference       |
| 9     | The water rises | Something lies in the glass already, or three pieces are needed    |
| 10    | On the raft     | The same animal, or another one, on the other side                 |
| 11    | On the raft     | Up to three animals sit there already                              |
| 12    | On the raft     | Two animals find their places                                      |
| 13    | On the raft     | Three or four, in an order in which the raft never tips over       |
| 14    | On the raft     | A bit of everything                                                |

A game about floating, displacement and balance (issue #891). Balancing animals on something that rocks is known from wooden games such as [Riff Raff](https://www.majorfun.com/riff-raff/); water that rises with what goes in is as old as the fable of the crow and the jug. The bath, everybody in it, the levels and all rules around them are our own.

- **Material before size.** The teaching units of the [University of Münster](https://www.uni-muenster.de/imperia/md/content/koviu/CD_2018/schwimmensinken_ue1_information.pdf) let second-graders find out that neither size nor weight nor shape decides whether a full body floats, but what it is made of. So the same shapes appear in two materials, and big things that float lie beside small ones that sink. Hollow things (ships, bowls) are left out: they are the unit’s next step.
- **How much water makes way.** [The same units](https://www.uni-muenster.de/imperia/md/content/koviu/CD_2018/schwimmensinken_ue2_information.pdf) go on to the water that is pushed aside: it depends on how big a thing is, not on how heavy. Every cube has edges of ten centimetres and weighs what such a cube of stone, iron or gold weighs, in whole kilos; and a glass two cubes wide shows it line by line.
- **Balance is weight times distance.** The mouse weighs 1, the hedgehog 2, the cat 3 and the pig 4; the places are 1, 2 and 3 away from the mast (`leanOf`). `raftWays` proves that every round has an order in which nobody gets wet.
- **The water answers.** Nothing is just marked wrong: things sink, the ledge gets wet, the raft tips over, and everybody climbs out again.
- **No help shows the answer.** It says something about every thing, line or place, never about one of them (`tub.spec.ts`).

With the optional clock a wind-up shark circles closer. When it is there it only watches, and only the bonus is gone.

### The Wandering Library: 14 levels (`pages/maze/maze-stages.ts`)

| Level | Topic                   | What is new                                                             |
| ----- | ----------------------- | ----------------------------------------------------------------------- |
| 1     | Push the shelves        | A floor of 3 × 3, and only the row in the middle moves                  |
| 2     | Push the shelves        | The column in the middle moves as well                                  |
| 3     | Push the shelves        | 4 × 4, two rows and two columns side by side; the last book takes two   |
| 4     | Push the shelves        | Two pushes that depend on each other                                    |
| 5     | Push the shelves        | 5 × 5; first walk onto a line, then ride along with it                  |
| 6     | The loose piece         | A piece goes in at one end, another one falls out at the other          |
| 7     | The loose piece         | 5 × 5, and the piece has to be turned first                             |
| 8     | The loose piece         | Two pushes: what falls out is the next piece                            |
| 9     | One library, many books | Five books in the same library, each from where the mole stands         |
| 10    | One library, many books | … and every other one takes two pushes                                  |
| 11    | Against the hare        | Turn by turn: push once, then walk; three books, and an easy-going hare |
| 12    | Against the hare        | A hare that gets nearer to its book when it cannot fetch it             |
| 13    | Against the hare        | Four books and a watchful hare                                          |
| 14    | Against the hare        | The whole library, 7 × 7                                                |

A game about thinking ahead (issue #901). Labyrinths with ways that are pushed about are known from the board game [Das verrückte Labyrinth](https://www.lidl.de/p/ravensburger-das-verrueckte-labyrinth/p100383229) by Max J. Kobbert. The library, everybody in it, the levels, the boards and the rules round them are our own.

- **First look, then push.** Every task asks the same question: where will everything be afterwards? Whoever sees it in the head needs one push. The goal leaves room for a try or two (`goalFor`), so guessing costs nothing but the third star.
- **Books that need thinking.** `placeBook` puts a book where it takes exactly so many pushes, and with one push never where more than half of all pushes would do. `lookAhead` proves both.
- **The mole runs by itself.** As soon as a way leads to the book, it goes. Walking by tap is only needed for riding along (level 5) and in a match.
- **A fair hare.** It sees a winning push only with the chance the level gives it, and never what the child cannot see. `maze-game.spec.ts` plays hundreds of matches: a child that finds seven of ten such pushes wins 83, 75, 63 and 45 out of 100 on levels 11 to 14.
- **No help shows the answer.** The first lamp lights all the ways of the mole and of its book. The second shows a line without saying from which end or how to turn the piece, and then the book no longer counts for the stars, unless the child starts it again.

With the optional candle it gets dark when time is up, and only the bonus is gone.

### The Growing Farm: 14 levels (`pages/farm/farm-stages.ts`)

| Level | Topic               | What is new                                                           |
| ----- | ------------------- | --------------------------------------------------------------------- |
| 1     | Hens lay eggs       | One hen; another one costs two eggs and pays for itself in two nights |
| 2     | Hens lay eggs       | Bigger trucks: hens pay for more hens                                 |
| 3     | Hens lay eggs       | A hen costs three eggs                                                |
| 4     | Hens lay eggs       | Hen or goose: dearer, but two eggs a night                            |
| 5     | One helps the other | The truck wants milk, and a cow costs eggs                            |
| 6     | One helps the other | Eggs and milk in one truck                                            |
| 7     | One helps the other | Eggs buy a cow, milk buys a sheep, the sheep gives wool               |
| 8     | One helps the other | The same farm for three trucks: what helps with the next one, too?    |
| 9     | Little room         | Four places, so a goose is worth more than a hen                      |
| 10    | Little room         | Five places for eggs and milk                                         |
| 11    | Little room         | Three goods from six places                                           |
| 12    | Against the fox     | Day by day with a fox who buys and fills trucks, too                  |
| 13    | Against the fox     | Trucks that want eggs, milk or both                                   |
| 14    | Against the fox     | All animals, three trucks and a fox who plans well                    |

A game about investing (issue #904): giving something up today so that there is more every day from tomorrow on. Board games call this engine building, and [Splendor Kids](https://whatsericplaying.com/2026/01/26/splendor-kids/) and [Super Farmer](https://rulespal.com/super-farmer/rulebook) show that children of six and seven can do it. Waiting for something bigger, planning ahead and choosing between two wishes are what teachers of money matters name for this age, before any sums ([CFPB](https://consumerfinance.gov/blog/heres-why-childhood-is-an-important-time-to-learn-about-money), [St. Louis Fed](https://www.stlouisfed.org/open-vault/2019/april/how-teach-kids-money)). The farm, everybody on it, the levels, the prices and the rules are our own.

- **Buying and stopping.** `nextTask` only takes a truck where saving up from the start needs at least one night more than the best plan, on most levels two, and where buying for ever is slower as well. So neither habit is enough. Level 5 is easy on purpose, because the cow is new there.
- **The goal is one night more than the best.** `fastest` tries every way of shopping to find the fewest nights. Nobody has to find the very best plan for three stars; it only pays 15 points more.
- **No dead ends without a word.** Where a yard is full of hens and the truck wants milk, `stuck` notices and the way back to the start hops. Trucks that neither farm can ever fill drive on in a match.
- **A fair fox.** It does what it is allowed to do and nothing else, and plans only with the chance its level gives it. In `farm-game.spec.ts` a child that simply buys for a few days and then saves wins about 82, 58 and 50 of 100 matches on levels 12 to 14; one that plans ahead wins about 80.
- **No help shows the answer.** The lamp shows numbers for the next five mornings, never which animal is better.

With the optional sun the evening comes when time is up. Only the bonus is gone; against the fox the day ends.

### Agent Chameleon: 20 levels (`pages/agent/agent-stages.ts`)

| Level | Topic               | What is new                                                             |
| ----- | ------------------- | ----------------------------------------------------------------------- |
| 1     | Secret signs        | A picture sign for every letter, with the letter below it on the button |
| 2     | Secret signs        | Longer words, nine signs to choose from                                 |
| 3     | Secret signs        | The other way round: letters into signs                                 |
| 4     | Secret signs        | Reading and writing in turns                                            |
| 5     | Secret signs        | The corner code: the lines round a letter are its sign                  |
| 6     | Secret signs        | Corner messages of five to seven letters                                |
| 7     | Numbers and letters | A is 1, B is 2                                                          |
| 8     | Numbers and letters | A sum gives the number                                                  |
| 9     | Numbers and letters | Jumps on and back from the letter found last                            |
| 10    | Numbers and letters | Numbers, sums and jumps in turns                                        |
| 11    | The letter wheel    | Outside the secret letter, inside the real one                          |
| 12    | The letter wheel    | Longer words                                                            |
| 13    | The letter wheel    | The child sets the wheel: one pair of letters is known                  |
| 14    | The letter wheel    | Only the first letter of the word is known                              |
| 15    | The letter wheel    | Nothing is known: turn until a real word stands there                   |
| 16    | The letter wheel    | Every message another clue, or none                                     |
| 17    | Code crackers       | No key: one known word gives the signs of the new one                   |
| 18    | Code crackers       | Two known words, and both are needed                                    |
| 19    | Code crackers       | Words of six to nine letters                                            |
| 20    | Code crackers       | Five messages, five codes                                               |

A game about codes (issue #907): one thing stands for another, always the same one, and a rule can be used forwards and backwards. Books and boxes of secret writing for children start at six with exactly these: signs for letters, the pigpen code, numbers for letters, and the letter wheel ([Melissa & Doug](https://melissaanddoug.com/blogs/living-playfully/6-secret-codes-for-kids), [MomJunction](https://momjunction.com/articles/secret-ciphers-codes-for-kids_00736353)). The attic, the machine, the chameleon, the signs and the levels are our own.

- **The words are names of things with a picture**, 3 to 9 letters, in the child's own language (`shared/toys/toy-words.ts`, as in the Pop-up Book). Codes that need the alphabet from A to Z leave out words with Ä, Ñ and the like.
- **Every message can be read.** `agent-game.spec.ts` reads each kind of message in each language as a child would, with only what is on the screen. The known words of level 17 onwards hold every letter of the new one; from level 18 on neither of them does so alone.
- **Guessing the word is part of it.** Three letters of five often give the rest away, and that is reading, too. A guess that does not fit falls out and counts as a slip.
- **No help shows the answer.** The lamp leaves half of the buttons, six letters of the alphabet, one of the four drawings or the signs that matter.

With the optional torch the attic goes dark when time is up and the key glows on. Only the bonus is gone.

### The Sunbeam Palace: 14 levels (`pages/ray/ray-stages.ts`)

| Level | Topic                       | What is new                                                     |
| ----- | --------------------------- | --------------------------------------------------------------- |
| 1     | Turn the mirrors            | The light is on, and every tap shows where it goes now          |
| 2     | Turn the mirrors            | The shutter is closed: first think, then let the sun in         |
| 3     | Where does the light go?    | One to three mirrors: which animal will wake up?                |
| 4     | Turn the mirrors            | Three to five mirrors, some that nobody needs, and pillars      |
| 5     | Turn the mirrors            | Crystals that the light has to pass on its way                  |
| 6     | Turn the mirrors            | A bat that must not get any light                               |
| 7     | Place the mirrors           | One or two mirrors in the hand, more places than mirrors        |
| 8     | Where does the light go?    | Three to five mirrors to follow with the eyes                   |
| 9     | Glass, colours and two suns | A pane sends light both ways, and two animals wait              |
| 10    | Glass, colours and two suns | Red, blue and green glass, and animals that wait for one colour |
| 11    | Glass, colours and two suns | Two sunbeams at once, which may cross                           |
| 12    | Place the mirrors           | Three mirrors to put up, with crystals and bats                 |
| 13    | Glass, colours and two suns | Panes and coloured glass together                               |
| 14    | Place the mirrors           | A bit of everything                                             |

A game about light (issue #881), after puzzles with a laser and mirrors that exist as board games ([Laser Maze](https://legacy.thinkfun.com/products/laser-maze/) and its [junior version](https://legacy.thinkfun.com/products/laser-maze-jr/)). The palace, the animals, the levels and all rules around them are our own. Light and mirrors belong to primary science in Germany as well: teaching boxes such as the one of the [University of Education in Heidelberg](https://www.ph-heidelberg.de/fileadmin/ms-didaktische-werkstaetten/DW-Sachunterricht/220223_Lernkiste_Licht_und_Schatten_final.pdf) let children find out that light goes straight on and that a mirror sends it elsewhere.

- **Guess first, then look.** Except in level 1 the shutter is closed while the child thinks. The light is the answer: it takes its time on the way, so a child can see where it went another way than expected ([why light is tricky](https://explorify.wellcome.ac.uk/blog/light-tackle-the-tricky-bits)).
- **A miss is where learning begins.** The light stays on afterwards, and every turn of a mirror shows its work at once.
- **It cannot be tried out by luck.** Of all the ways the mirrors can stand at most every third one is right in most halls, and often only a few in a hundred (`buildBoard` counts them all). Level 1 and the first hall with a pane have two mirrors only, so there it is every second one.
- **Every mirror in the hand is needed**, and when guessing exactly one animal gets light (`ray-stages.spec.ts`).
- **Colours have signs.** Red is a ball, blue a square on its tip, green a triangle, so nobody needs to tell red from green.
- **No help shows the answer.** It shows the way that light takes now, piece by piece; when guessing at most half of it.

With the optional clock the sun goes down. Then the moon shines into the palace: its light wakes the animals as well, and only the bonus is gone.

### Wet Paint!: 20 levels (`pages/paint/paint-stages.ts`)

Levels 1–14 keep the ids they were born with, so a card’s place in the game and its id are not always the same number.

| Level | Topic              | What is new                                                                                   |
| ----- | ------------------ | --------------------------------------------------------------------------------------------- |
| 1     | Every street once  | Four to seven streets, and one of them leads into a trap                                      |
| 2     | Every street once  | A dead end: it has to come last                                                               |
| 3     | Every street once  | The way ends where it began                                                                   |
| 4     | Every street once  | `paint-15`: the golden street comes last of all, so the way there has to be thought backwards |
| 5     | Where do we start? | `paint-4`: the child chooses the corner: two of them work, the others never do                |
| 6     | Where do we start? | `paint-5`: the house of Santa Claus, a fish, a crown, a kite, a boat, a butterfly             |
| 7     | Where do we start? | `paint-16`: a flag says where to end; only one corner leads there                             |
| 8     | Where do we start? | `paint-6`: ten to thirteen streets                                                            |
| 9     | Special streets    | `paint-7`: one-way streets                                                                    |
| 10    | Special streets    | `paint-17`: red and blue in turn, and every street wants one of them                          |
| 11    | Special streets    | `paint-8`: the tank is good for four streets, and there is one shop                           |
| 12    | Special streets    | `paint-18`: a gate that opens only once the key has been fetched                              |
| 13    | Special streets    | `paint-9`: two trucks, and neither can do it alone                                            |
| 14    | Special streets    | `paint-13`: a small tank and one-way streets                                                  |
| 15    | Plan the town      | `paint-10`: one street is missing: which of three has to be built?                            |
| 16    | Plan the town      | `paint-11`: one street is too many: which of three has to be closed?                          |
| 17    | Plan the town      | `paint-12`: islands and bridges, some of them side by side                                    |
| 18    | Plan the town      | `paint-19`: a river, and a tunnel whose two ends count as one corner                          |
| 19    | Plan the town      | `paint-20`: a town that cannot be done without driving one street twice, and one plank for it |
| 20    | Plan the town      | `paint-14`: a bit of everything                                                               |

A game about networks (issue #879): every street of a town exactly once. The puzzle is old and belongs to everybody. Children in Germany draw the [house of Santa Claus](https://mathematische-basteleien.de/house.html) without lifting the pencil, and Euler wrote about the bridges of Königsberg in 1736. NRICH has it for ages seven to eleven as [Networks and Nodes](https://nrich.maths.org/1068), with the question "Is there a node we can start at that won't work?". The town, the chameleon, the levels and all rules around them are our own.

- **The rule is to be found, not told.** Where an odd number of streets meet, the way has to begin or end. No text says so. Help writes the number of white streets on every corner, and `paint-4`, `paint-10`, `paint-11` and `paint-16` only make sense to whoever has begun to notice it.
- **Every town can be done, and none by driving anywhere.** `buildTown` walks a way first and draws the town from it. Then it counts how often somebody who drives at random gets stuck, and takes only towns in the range of the level (`paint-stages.spec.ts` checks many seeds).
- **Looking ahead is worth it.** Going back is free until the truck is stuck, so a child who notices in time still gets the star for that town.
- **Every special rule matters.** A town with a golden street, a flag, two colours, a gate, a tunnel or a plank is taken only if that rule changes something: without the tunnel or the plank it cannot be done at all, and with the others some ways that would do without the rule fail (`paint-stages.spec.ts`).
- **A street that has to wait says why** when it is tapped: it is the last one, it wants the other colour, or the key is still lying somewhere. Colours have shapes, too: a circle for red, a diamond for blue.
- **Exactly one right choice.** Of the three streets to build or to close, one makes the town possible (`paint-stages.spec.ts`).
- **No help shows the way**, and no hint points at a street or a corner.

With the optional clock a rain cloud comes closer. When it is there it rains: the bonus and the rainbow are gone then, and not the star.

### The Ghost Hotel: 14 levels (`pages/hotel/hotel-stages.ts`)

| Level | Topic                | What the letters say                                           |
| ----- | -------------------- | -------------------------------------------------------------- |
| 1     | What the guest wants | One or two things: on, under or in something                   |
| 2     | What the guest wants | There are two of a kind: the colour or the size says which one |
| 3     | What the guest wants | Next to and between                                            |
| 4     | Read closely         | Left and right of something; "not on the chair, but under it"  |
| 5     | Read closely         | "but not the red one", and things that have to go              |
| 6     | Read closely         | "My ball is red. It goes …": what "it" stands for              |
| 7     | Between the lines    | "something to read": the guest does not name the thing         |
| 8     | Between the lines    | All the cups, everything red, nothing under the bed            |
| 9     | Between the lines    | The wish is hidden among sentences that ask for nothing        |
| 10    | Something is wrong   | The room is ready, with one mistake in it                      |
| 11    | Read closely         | "Is there a bed in the room? Then … If not, …"                 |
| 12    | Something is wrong   | Two mistakes                                                   |
| 13    | Between the lines    | What a guest cannot stand, and what they need                  |
| 14    | Something is wrong   | A bit of everything                                            |

A game about reading for meaning (issue #877), after games in which a home is furnished to conditions ([Decorum](https://geekdad.com/2022/04/everyone-needs-a-bit-of-decorum/)) and the read-and-draw sheets of primary schools ([Mildenberger](https://www.mildenberger-verlag.de/fileadmin/downloads/leseproben/notfallpakete/deutsch/2405-11_ABC_der_Tiere_Lesen_Verstehen_Malen_Auswahl_mit_Loesungen_Klasse_2.pdf)). The guests, letters, pictures and rules are our own. By the end of the second year children should read simple texts silently and grasp what they say ([Universität Leipzig](https://www.zls.uni-leipzig.de/fileadmin/Einrichtung_ZLS/StartTraining/StartTraining-Preis_2022/Beitrag_Leseverstehen_2022.pdf)).

- **The picture never gives the answer away.** Whoever does not read can only guess among about twelve places, so the room shows what has been understood.
- **A letter can mean only one thing.** What is named without a colour is the only one of its kind, no two lines want the same place, and riddles never fit two things in the room (`writeLetter`, checked over many seeds in `hotel-stages.spec.ts`).
- **A mistake sends the child back to the text.** The guest marks the lines, not the places. Help underlines the words that matter.
- **Small words come first.** On, under, in, next to, between, left, right, not, all, nothing, it, if: each has its own level, and each is a place in the room or a thing to choose.
- **Every language has its own sentences.** `hotel-words-*.ts` build them with the right article, gender and ending; `hotel-words.spec.ts` keeps one of every kind in all four languages.
- **No reading aloud.** The game is for children who already read words; younger ones have the Pop-up Book.

With the optional clock the moon climbs in the window. At midnight the guest comes in and waits, yawning. The bonus is gone then and not the star.

### The Time Museum: 14 levels (`pages/museum/museum-stages.ts`)

| Level | Topic                  | What there is to do                                                                                                                 |
| ----- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1     | What came first?       | One thing stands there; three more go before it, after it or in between. Worlds apart: dinosaur, pyramid, castle, train, smartphone |
| 2     | Whose time is it from? | Caveman, knight and a child of today: whose is it?                                                                                  |
| 3     | What does not fit?     | One thing in the hall came much later than its owner                                                                                |
| 4     | What came first?       | How people got around, from the ox cart to the rocket                                                                               |
| 5     | All mixed up           | Two of four things have swapped places                                                                                              |
| 6     | Whose time is it from? | Four people, one of them from 1910                                                                                                  |
| 7     | What came first?       | Light, sound and news at home                                                                                                       |
| 8     | What does not fit?     | It came only a little later, or from another part of the world                                                                      |
| 9     | What came first?       | Wrapped up: only the year says where the parcel goes                                                                                |
| 10    | All mixed up           | Five things, two swaps                                                                                                              |
| 11    | What came first?       | Long before the first railway                                                                                                       |
| 12    | Whose time is it from? | Five children from 1900 to 2020: who could see it first?                                                                            |
| 13    | What does not fit?     | Two mistakes, one easy and one hidden                                                                                               |
| 14    | All mixed up           | A bit of everything                                                                                                                 |

A game about the order of time (issue #874), after card games in which inventions and events go into a growing row ([Timeline](https://gamerules.com/rules/timeline/)). The things, pictures, texts and rules are our own. Ordering things in time and telling old from new is part of the primary lessons about time ([Rheinland-Pfalz](https://bildung.rlp.de/fileadmin/user_upload/grundschule.bildung.rlp.de/Lernbereiche/Sachunterricht/Zeit.pdf)). Children of this age order pictures of past times well long before dates mean much to them ([Solé](https://discovery.ucl.ac.uk/10073615/1/s13.pdf)).

- **Before and after, not dates.** Two things stand in one row only if they are clearly apart in time (`isApart`), so nobody has to know a year by heart. The year appears on the sign once the thing stands in its place.
- **Every wrong answer leaves the choice open.** The gap or the person is roped off, the thing rolls back to the trolley, and the line says what it was for. It never says where it belongs.
- **Dates that last.** Old things say "800 years ago" and things without one clear date say "about 1925". Where grown-ups argue about who was first, the texts say only what is certain.
- **A year is a number.** Level 9 has only years, so the row of time and the number line meet.
- **Muddled rows need exactly the swaps they say.** `muddle` counts them, and the ropes between two neighbours show which pairs are right.

With the optional clock the moon sinks until the sun comes up. Then the bonus is gone and not the star. Every level adds a bone to the skeleton in the entrance hall, with something true to tell.

### Snow Dogs: 20 levels (`pages/snow/snow-stages.ts`)

| Topic                     | Levels, easiest first                                                                                                                                                                                                                   |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Letter and number         | go where the radio calls, 4 × 4 · call the square with the flag, 5 × 5 · both in turn, 8 × 8 · so many squares along and up from a flag, 7 × 7                                                                                          |
| Follow your nose          | the dog points on from every hole, 5 × 5 with 4 biscuits · 8 × 8 with 5 · it barks once for every step that is left, 6 × 6 with 4                                                                                                       |
| What lies under the snow? | a sledge, then skis and a shovel, 5 × 5 · up to three things, 6 × 6 · between fourteen trees, 7 × 7 · the ladder, 7 × 7 · up to five things, 8 × 8 · numbers at the edge say how many squares of a row are taken, 6 × 6 with 4 biscuits |
| Against Fips the fox      | turn by turn on one field, 6 × 6 · the fox thinks before it runs, 8 × 8 · both read the numbers at the edge, 7 × 7                                                                                                                      |
| Two numbers               | go and call on the lines, from 0 to 5 · follow the nose from line to line, 0 to 7 · the missing post of a fence · the twin of a post on the other side of a frozen stream                                                               |

A search game on a grid, after Battleships and treasure hunts (issue #838). Finding and naming squares such as C4 is common in German primary schools with town maps, chessboards and "sink the ships" ([worksheets on plans and grid squares](https://www.school-scout.de/vorschau/80882/plaene-lesen-und-wege-beschreiben-wo-ist.pdf), [a grid game for primary maths](https://www.friedrich-verlag.de/friedrich-plus/grundschule/mathematik/geometrie/vierer-komplett-6786)). Pairs of numbers on the lines come after it, because they are read the same way: along first, then up.

- **The mix-up can be seen.** Whoever swaps letter and number sees the dog run to the wrong square, and the game says which square that is.
- **Every call tells something.** A nose rules out all but an area, a long thing goes on beside its first part, and no two things touch, not even at a corner. `snow-game.spec.ts` checks that whoever always goes to the middle of what the nose leaves keeps a biscuit, and plays the search levels as a child of eight: the tin mostly lasts, and not always. Barking leaves a slanted ring of squares, and two rings cross in very few; the trees leave between four and nine places for the ladder; and with the numbers at the edge somebody who reads them all needs hardly an empty hole.
- **The whistle never names the square.** For a call it lights up squares in line with it, but no letter and no number, for a nose or a barking the squares it leaves, from a flag or a post the way up to the square before, and for a search the squares worth trying. The first one in a task is free, the second costs the clean star.
- **The fox can be beaten.** It thinks before one run in four when it first joins in, before six in ten in the next match and before two in three when both can read the numbers, and an odd number of parts means there is always a winner.

The optional snowstorm fills the last three empty holes again, so what the child found out there has to be remembered. Every level adds a dog to the child's team.

### The Nut Machine: 20 levels (`pages/nuts/nuts-stages.ts`)

| Topic             | Levels, easiest first                                                                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Follow the nut    | three rows of boards · five rows with crossings · four rows with mushrooms, which send a nut back to where it came from                                              |
| Build the way     | two boards in three rows · four rows · past two or three sleeping owls · five rows with a crossing to put in · all is built, but one board or two lean the wrong way |
| The switch        | one switch, three nuts in a row · two or three switches, four nuts · two switches on one rope tip together · the golden nut is the third or fourth of five           |
| Two kinds of nuts | two kinds, one switch · three kinds, two switches · the machine is ready, put five nuts in the right order · six nuts, two switches and a crossing                   |
| Halves of halves  | where do exactly 4 of the 8 come out? · build it for numbers such as 2, 2 and 4 · how many nuts have to roll until 3 are in the basket? · the same with four rows    |

A machine for thinking ahead, after Turing Tumble (issue #840), whose [educator guide](https://upperstory.com/turingtumble/assets/ed-guide-full-eng.pdf) names the ideas in the same order: follow a ball, build a way, a part that changes with every ball ([overview](https://en.wikipedia.org/wiki/Turing_Tumble)). The levels, the oak and the parts are our own. It trains three things: following a rule step by step in the head, finding the one place where a plan goes wrong, and seeing that a switch halves what comes in.

- **First think, then see.** The child decides, lets go, and the machine answers with every nut. After a wrong guess there is a fresh machine, so the answer is never read off; at the switches the next nut comes through the machine as the last one left it, because that is what the level is about.
- **Every machine works out.** The generator lets the nuts roll through a whole machine and then takes parts out. `nuts-stages.spec.ts` solves every level with only what lies in the tray, and checks that answers vary, that few ways work and that a count belongs to one place only. The owls leave one way or two, a broken machine cannot be mended with fewer turns than it says, only one order of the nuts works, and the number of nuts is never simply the number on the basket. Any other machine that works is right too.
- **A mistake is information.** A machine that is not right yet stops at the first nut that goes wrong and stays as it was built. One try is free, because trying out is how machines are built.
- **The lantern never names the answer.** It lights up the beginning of the way but not the last part, how many nuts come by but not where to stand, or the first place that is not right but not the part it needs.

The optional autumn wind lets the nuts go when the time is up. That costs the bonus and not the star. Every level adds a nut or seed to the store.

### The Butterfly Ball: 14 levels (`pages/ball/ball-stages.ts`)

| Topic           | Levels, easiest first                                                                        |
| --------------- | -------------------------------------------------------------------------------------------- |
| Who may dance?  | two are dancing, who fits? colour and wings, 3 to choose from · 4 to choose from · with dots |
| Find the trio   | one trio among 5 · among 6, with dots · among 8                                              |
| Trio after trio | nine butterflies, three trios · the same with dots · six trios, new ones come                |
| Against Nox     | turn by turn, seven trios · nine trios, and Nox is wide awake                                |
| The great ball  | the first task with hats too · is there a trio at all? · twelve butterflies, four features   |

A game of looking after the card game Set (issue #842): three belong together when each feature is the same on all three or different on all three. The [rules of the children's edition](https://rulespal.com/set-junior/rulebook) begin with two features and a card to complete, and so do our levels; the butterflies, the ball and the levels are our own. Because every two butterflies have exactly one third ([Wikipedia](<https://en.wikipedia.com/wiki/Set_(game)>)), a child can work out what is missing instead of guessing. Researchers use the game to study [looking and thinking together](https://research.ucc.ie/en/publications/set-as-an-instance-of-a-real-world-visual-cognitive-task/), and schools for sorting and [reasoning about features](https://www.oise.utoronto.ca/robertson/lesson-plans/set). We found no study with children of this age, and sellers name ages from three to six, so the order of the levels is our own judgement.

- **One feature at a time.** The dance card has a row for each feature: = or ≠ as soon as two are there, a tick or a cross with the third. After a miss it says which one is odd ("orange twice, blue once").
- **From completing to finding.** First two are given, then one trio is hidden in a small garden, then a whole garden is to be emptied. Trios that share something come before trios that differ in everything, because likeness is seen first.
- **Every garden works out.** `ball-stages.spec.ts` checks that a level to complete has one answer, a garden to search one trio, and that a garden to be emptied never gets stuck, whichever trio leaves first.
- **"Nobody" is an answer.** In level 13 the child has to look systematically before saying that nobody fits. There the lantern tells what the third would need, and never whether it is there.
- **Nox can be beaten.** An owl moth sees a trio in every second turn, later in most of them; the child begins, and an odd number of trios means there is always a winner.

The optional cloud makes everybody change places when the time is up. That costs the bonus and not the star. Every level adds a real butterfly to the book.

### The Picky Monsters: 14 levels (`pages/picky/picky-stages.ts`)

| Topic              | Levels, easiest first                                                                                      |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| What does it like? | a colour, 3 answers · a kind of thing (wheels, wings, food …) · both together, 4 answers                   |
| Look closely       | much of it goes with a wrong answer too · harder kinds: round, cold, bright, with legs, fruit              |
| Only a few bites   | 3 answers, 2 bites · 4 answers, 2 bites · 6 answers, 3 bites                                               |
| Two at one table   | who eats it: one, the other, both or nobody? 6 things · 8 things · 9 things and 4 answers                  |
| The feast          | two wishes at once ("red, and you can eat it") · the first letter of the word · one of everything together |

A game of finding a rule from examples (issue #845), after _Things in Rings_ (things go into rings, and nobody knows the rule of a ring) and _Zendo_ (one knows the rule, the others test their ideas). The monsters, the pictures and the levels are our own. Finding what things have in common and where they differ is what psychologists call inductive reasoning, and it can be practised: Klauer and Phye's work with [school beginners](https://www.gwern.net/doc/dual-n-back/2002-klauer.pdf) trains exactly these comparisons, and there is a [collection of picture problems](https://researchportalplus.anu.edu.au/en/publications/categories-of-illustrated-problems-for-training-children-in-induc/) for it. Their programmes are taught by an adult; that a game does the same is our hope and not a finding.

- **Seeing before naming.** In the first two topics the child finds everything the monster likes, and what was tried lies on two plates. Only then do the answers come, so the pile on the plate is the reason.
- **Nothing to argue about.** Every thing has a clear yes or no for every taste, or it is left out: a tomato is never asked about as a fruit. `picky-stages.spec.ts` checks that exactly one answer fits what was eaten and what was not.
- **A no tells as much as a yes.** With only a few bites the child picks the test that halves the answers. The bites are always enough when each is chosen well, and one fewer never is; a right answer that is not proven yet counts as a lucky guess.
- **Two rules at once.** Four plates ask who eats a thing: one, the other, both or nobody. That is a Venn diagram with dinner on it.
- **Letters are different in every language.** The word eater uses the words of the language the child plays in, and the words stand under the things.

The optional dinner bell makes the things on the table change places when the time is up. That costs the bonus and not the star. Every level adds a real picky eater to the book, such as the koala.

### Pack My Suitcase: 18 levels (`pages/suitcase/suitcase-levels.ts`)

| Topic          | Levels, easiest first                                                                                                                                                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| First trips    | cottage 1 → 4 things · beach 2 → 5, the child picks every other thing · forest 2 → 6, the sneeze blows everything to a new place                                                                                                                                                           |
| Look-alikes    | snow 2 → 5 in red and blue · castle 3 → 6 in four colours                                                                                                                                                                                                                                  |
| Backwards      | island 2 → 4 · city 2 → 5: the last thing goes in first                                                                                                                                                                                                                                    |
| Long trips     | round the world 3 → 7 · moon 4 → 8 with look-alikes (needs three stars) · rainbow 3 → 12, until three turns were not by heart (needs three stars)                                                                                                                                          |
| Tricky trips   | night train 2 → 8, two new things a turn · harbour 3 → 7, an arrow shows only after the sneeze which way round to pack · jungle 4 → 7, one thing stays at home every turn · volcano 3 → 7 backwards in four colours                                                                        |
| Memory masters | desert 3 → 6, a whole new list every turn · under the sea 3 → 9, two a turn, look-alikes and the arrow · castle in the clouds 4 → 7, a new list every turn with four colours · to the stars from 3, a new list and the arrow every turn, until three were not by heart (needs three stars) |

The one game that is not maths (issue #616). It trains remembering things in order. The list is built up one thing at a time and said again from the start on every turn, so a child packs the beginning of the list many times before it gets long. Backwards lists are harder than forward ones, so those trips end at four and five things. The game does not promise more than practice at remembering: training studies find that people get better at tasks like the one they train, with no convincing evidence that it carries over to reading or arithmetic ([Melby-Lervåg, Redick and Hulme 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4968033)).

Levels 11–18 (issue #699) are harder in what the child does with the list, not only in its length. A list that grows by one is said again every turn, so its beginning is practised many times. Two new things a turn halve that practice, and a new list every turn (`fresh`) takes it away: three to six new things then ask for more than eight things in a growing list. The arrow (`way: 'either'`) comes only after the sneeze, so the list has to be held in a way that works in both directions; it never points the same way three times running. When a thing stays at home (`staysHome`) the list has to be put together again without it. Each rule comes in on a trip of its own before two are mixed. On the way to the stars a miss keeps the length, and five and six things earn two and three stars.

`suitcase-levels.ts` holds the rules as pure functions. A slip on a place asks what comes after the last thing; the second slip on it, or "Look again", shows the whole list once more. A turn with a slip or a look still counts and still grows the list, but it is not "by heart". Stars: three when all but one turn were by heart, two for half of them, always at least one; on the endless trip the longest list by heart counts (eight and six). On the look-alike trips the shelf holds the same thing in several colours, so the colour has to be remembered too.

## Adding a level

1. Give it a new id. Never reuse or renumber an existing one.
2. Put it in the game's list where its difficulty belongs, with a `group` (topic).
3. Size its round so it lasts about two to four minutes, using the table above.
4. Add its title and help in all four languages in `core/messages/curriculum-<locale>.ts`.
5. If the game's route matches ids with a pattern (`app.routes.ts`), widen the pattern.

### The Mushroom Drums: 20 levels (`pages/drums/drum-stages.ts`)

| Topic             | Levels, easiest first                                                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Big steps         | tens 0, 10, 20 · fives 0, 5, 10 · twos 0, 2, 4 · there and back: an arrow sign turns the numbers round · fill the gaps 5, 10, ?, 20, and the number in the middle |
| Off the tens      | tens from any number 3, 13, 23 · odd twos 25, 27, 29, 31 · fives off the tens 3, 8, 13, 18 · big jump, little jump 4, 14, 15, 25                                  |
| Backwards         | tens back 97, 87, 77 · twos and fives back 40, 38, 36 · back over the tens 52, 51, 50, 49                                                                         |
| Times-table steps | threes 0, 3, 6, 9 · fours 0, 4, 8, 12 · nines 0, 9, 18, 27                                                                                                        |
| Past a hundred    | over the hundred 90, 100, 110 · giant steps to 1,000 in hundreds, fifties and twenties                                                                            |
| Drum master       | growing jumps 1, 2, 4, 7 · two songs at once 10, 1, 20, 2 · every step both ways past 100, 87, 97, 107 (needs three stars for mastery)                            |

Eight levels came in December 2026 (issue #908). Their addresses are `drums-13` to `drums-20`, but they stand where they belong by difficulty (`DRUM_ORDER`), and every level shows its place, not its address. What a verse does beyond one steady step is its `twist` (`DrumTwist`), and each twist shows in the forest: an arrow sign stands where the numbers turn round, drums behind a gap show their number from afar, a little jump lands on a smaller cap, jumps that change leave their arcs up (and stand between the numbers in the prompt), and the two songs are pink and green. The first wrong answer is always the one the twist invites: the way on after the sign, the old jump again, the other song's next number. Over the hundred the chart shows 51 to 150, and for the giant steps every cell is worth ten, so hundreds make the picture that tens made.

A round has three verses and a drum solo. Verse 1 counts from an easy start and verse 2 from an awkward start or the other way; both open with Pom hopping two steps by himself so the child sees the pattern. Verse 3 is call and response: eight fresh starts, the band plays two numbers and the child plays the third, and every fourth call asks for the number before. A path stops early rather than leave the level's range (0 to 100 in tens has room for eight answers after the demo), so verses hold 7–10 questions. The four solo drums pay double and do not count for stars; three stars need 32 of 36 first tries (as a share of the verse questions), two need 24. When the child misses a verse drum that counts forwards, the solo is rebuilt to run through that step (missed 28 → 30 in twos, the solo goes 24, 26, 28, 30, 32), so the tricky drum comes back a few beats later; its title says a tricky drum is coming back without showing which. Finished levels add band extras for good (cricket after 1, snail after 3, woodpecker after 5, squirrel after 7, fireflies after 9, owl after 12, hare after 16, mole after all 20, counted from `progress.completed`); they stand on the log and play their own part in every song.

The answer buttons are the answer plus the mistakes children really make, most telling first: in German the digits swap (27 and 72, because "siebenundzwanzig" says the ones first); in French 71–79 and 91–99 drop to the ten before (77 becomes 67, "soixante-dix-sept"); at a ten crossing the old ten repeats (28 → 20, 31 → 39); then the next number instead of the next step, a ten skipped or repeated, and the wrong direction. After a first miss Pom names the step ("+10 each jump"), after a second a rule card shows the rule with other numbers (never a run holding the answer), and from the third miss one more wrong button greys out each time, always leaving two.
