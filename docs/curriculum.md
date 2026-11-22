# Curriculum and level design

Feenland has 259 selectable levels across nineteen games (plus the castle's twenty waves and six heats per race track). Every level practises one thing, takes about two to four minutes, and sits in a topic inside its game. Inside each game, levels are listed easiest first.

## How long a level should be

The research on session length for young children is thin. This is what it supports:

- **Short, frequent sessions beat long ones.** Practitioner guidance for primary maths points to about 10–15 minutes a day, split into calm, short sessions. Fluency programmes ask for about 10 minutes, at least three times a week. ([Brilliant parent guide](https://brilliant.org/practice/guides/how-long-should-a-child-practice-math/), [Math Fact Lab](https://mathfactlab.helpscoutdocs.com/article/49-suggested-amount-of-student-usage), [Mathnasium](https://www.mathnasium.com/math-centers/woodbridge/news/effective-daily-math-routine))
- **Spacing helps.** Distributed practice for maths facts is studied directly, for example massed versus short and long distributed practice ([Oklahoma State](https://openresearch.okstate.edu/entities/publication/f6a09b20-c244-4d7a-b05b-681bf3159d5d)), and the general finding is that spread-out practice helps.
- **Attention is the stopping cue.** The common rule of thumb is two to three minutes of attention per year of age, so 14–21 minutes for a seven-year-old. It is an estimate, not a measured result. Guidance also says to stop when answers become rushed or frustration rises.
- **One goal per chunk.** Microlearning guidance for children, mostly from education publishers, suggests 5–15 minute sessions with one clear objective each ([Twinkl](https://www.twinkl.com/news/buzzwords-in-education-2024-microlearning), [Night Zookeeper](https://www.nightzookeeper.com/blog/articles/what-is-microlearning)).

**What we built from this:** a level is a 2–4 minute chunk with one skill, so a 10–15 minute sitting is three to five levels, often across games. Finishing always counts, and stars reward care, not speed.

## Timing per game

These estimates assume a seven-year-old answering steadily, animations included.

| Game                 | One level is                                                     | Estimate                                                    |
| -------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------- |
| Defend the Castle    | a battle of 10 questions (`STAGE_QUESTIONS`)                     | 10 × (8–15 s + spell) ≈ 2–3 min                             |
| The Hungry Crocodile | 15 snacks (plain numbers), 12 (one sum), 10 (two sums or tables) | 15 × 6 s ≈ 1.5–2.5 min; 10 × 15 s ≈ 2.5–3.5 min             |
| Magic walls          | 8 two-brick walls, 5–6 three-row walls, 4 four-row walls         | 8 × 15 s ≈ 2 min … 4 × 60 s ≈ 4 min                         |
| Unicorn Rainbow Race | one heat (six per track)                                         | 60–90 s per heat; two or three heats in a sitting           |
| The Treasure Lock    | 6 chests of 2–6 hops each, a second try, the big chest last      | 6–7 × 20–30 s ≈ 2–3.5 min                                   |
| The Potion Cauldron  | 6 potions of 2–4 bottles, the big cauldron last                  | 6 × 20–40 s ≈ 2–4 min                                       |
| The Firework Show    | 12 fireworks and the grand finale, then the show                 | 12 × 8–12 s + finale and show ≈ 2–3 min                     |
| The Star Catcher     | 10 stars (8 on sum levels) and a 3-star finale                   | 13 × 6–10 s ≈ 1.5–2.5 min; 11 × 15–20 s ≈ 2.5–3.5 min       |
| The Mushroom Drums   | 3 verses of 7–10 drums plus a 4-drum solo, about 34 answers      | 34 × 2.5–3.5 s + demos and titles ≈ 2.5–3.5 min             |
| The Fairy Bakery     | 6 trays and the party cake (cut, two pieces, a total)            | 7 × 25–35 s ≈ 3–4 min; level 1 (no cut) ≈ 2 min             |
| The Mountain Gondola | 8–10 cabins (8 on two-digit levels), the big summit cabin last   | 10 × 12–15 s ≈ 2.5 min; 8 × 18–25 s ≈ 3 min                 |
| The Fairy Picnic     | 6 shares and the big cake (cut, name, compare or deal)           | 7 × 15–30 s ≈ 2–3.5 min                                     |
| The Giant’s Scales   | 6 recipe lines and the feast dish (weigh, read, pour or compare) | 7 × 20–30 s ≈ 2.5–3.5 min; level 1 ≈ 1.5 min                |
| The Fairy Market     | 6–7 treats and the big buy (two questions a treat on level 5)    | 7 × 15–25 s ≈ 2–3 min; spree 7 × 25–35 s ≈ 3–4 min          |
| The Meadow Count     | 2 counts of 8–21 creatures with chart and 3–4 questions, 1 read  | count 30–50 s + chart 20 s + 3 × 10 s, ×2, + 40 s ≈ 3–4 min |
| Dragon Duels         | one duel: 34–46 sprite energy, 2–5 a hit (15–19 sums), boss 50   | 16 × 7–10 s + attacks ≈ 2.3 min; boss 22 sums ≈ 3.7 min     |
| The Clock Tower      | 8 events and the midnight bell, up to 2 missed times again       | 9 × 12–20 s ≈ 2–3 min; typing and how long ≈ 3–4 min        |
| The Glass Workshop   | 5 windows or towers and a showpiece (fewer on the piece levels)  | 6 × 20–35 s ≈ 2.5–3.5 min; pieces ≈ 3.5–4 min (child model) |
| The Gem Mine         | 6 orders and the royal order, plus up to 2 missed orders again   | 7 × 15–20 s ≈ 2 min building; 7 × 25–35 s ≈ 3–4 min         |

The race heats stay at 60–90 seconds because their pace is tuned by simulation (see the race balance notes). A track's six heats are its sub-levels.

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

### The Hungry Crocodile: 17 levels (`pages/crocodile/comparison.ts`)

| Topic             | Levels, easiest first                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| Compare numbers   | to 10 · to 20 · to 100 · to 1000 (408 ○ 480)                                                           |
| Work it out first | sums to 10 · sums to 20 · differences to 10 · differences to 20 · two sums to 20                       |
| Up to 100         | the big number buffet (40 + 8 ○ 50) · two calculations to 100 (30 + 15 ○ 50 − 4)                       |
| Times tables      | ×2 ×5 ×10 against a number (5 × 3 ○ 12) · tables to 30 (4 × 5 ○ 3 × 7) · tables to 100 (6 × 7 ○ 8 × 5) |
| Sharing           | halves (½ of 16 ○ 7) · share by 2, 5 and 10 (30 ÷ 5 ○ 7) · times or sharing (4 × 3 ○ 24 ÷ 2)           |

On a halving side the screen shows a ½ tile, the word "of" in the child's language and a number; the Halves level adds the "forgot to halve" trap (½ of 16 ○ 10). Every division is a times-table fact backwards.

The seven original levels keep their hats; the new ones add rounds, not hats.

A snack the child needed help with, or lost to the heron, swims back two snacks later with its sides swapped (`snack-return.ts`, at most three per round, never after the big fish), so a round only ends once each comparison has been seen through on a first try or the cap is reached. While Kiki shakes her head after a wrong pick, further taps are ignored, so tapping all three answers in a row does not get through a snack.

### Magic walls: 11 levels (`pages/number-wall/number-wall.ts`)

| Topic           | Levels, easiest first                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| Two-brick walls | tiny walls to 10 · the top brick to 20 · a bottom brick missing · walls of whole tens to 100                |
| Three rows      | build it up (only the bottom row given) · one brick missing · two missing · two missing with numbers to 100 |
| Four rows       | a tall tower (build it up) · three gaps to 50 · the giant wall to 100                                       |

Every wall is checked to have exactly one solution. Missing-brick patterns are `top`, `bottom`, `any`, `buildUp` and `mixed` (one bottom brick plus others).

### Unicorn Rainbow Race: 22 tracks (`pages/unicorn-race/race-questions.ts`)

| Cup (topic)              | Tracks, easiest first                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Meadow · up to 20        | make ten 6 + ? = 10 · adding to 10 · taking away within 10 · plus and minus to 20                                                          |
| Sky · up to 100          | doubles · halves (half of 18) · across ten 8 + 5, 13 − 6 · plus and minus to 100 · two-digit, no carrying                                  |
| Starlight · times tables | ×2 ×5 ×10 · ×3 ×4 · share by 2, 5, 10 (35 ÷ 5) · missing factor · ×6 ×7 ×8 ×9                                                              |
| Castle · missing numbers | missing numbers · hard tables to 9 × 9 (7 × 8, 6 × ? = 54) · two-digit across a ten 37 + 25 · sharing to 100 (42 ÷ 6) · castle cup (mixed) |
| Rainbow · everything     | every table to 10 × 10 · carrying, filling up to a ten 46 + ? = 80 and halves · grand prix (all of it, 63 ÷ 9)                             |

A cup's keepsake needs three of its tracks finished, so the keepsakes children already earned stay theirs now that cups have four or five tracks. Maths that is slower than the rest of its cup gets an `ease` on its track (sharing to 100 has 0.9, the hard tables 0.93, both with a shorter length), so the rivals stay a fair race. Later cups have slower sums, so their tracks are shorter in units (200–220 against the sky cup's 220) to keep every heat inside 60–90 seconds for a child who needs about four seconds a sum. The shadow's par is set for Normal; Relaxed gives it 30% more time and Fast 30% less.

### The Treasure Lock: 9 levels (`pages/treasure-lock/lock-puzzles.ts`)

| Topic                | Levels, easiest first                                                                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hops to 20           | hops of five +5 +5 −1 → 9 · threes and twos +3 +3 +2 → 8                                                                                                         |
| Tens tricks          | tens and ones +10 +10 +1 → 21 · the nine trick +10 +10 −1 → 19 · hopping back 50 −10 −1 → 39                                                                     |
| Doubling and halving | doubling magic 1 +1 ×2 ×2 → 8 · halving back 40 ÷2 ÷2 → 10 · treasure master on a dial to 100 with thorns +10 ×2 ×2 −1 → 39 · double and halve 40 ×2 +10 ÷2 → 45 |

Every lock is checked by the solver in `lock-puzzles.ts`, which picks targets whose fewest hops fall in the level's `par` range, so a round never asks for more hops than its level allows. The ÷2 spell only works on an even number; on an odd one the button is greyed out with a line saying why, and the solver follows the same rule. Halving levels only pick locks where ÷2 is part of every fewest-hops way, thorns included. A gem lies on any number from which the keyhole can still be reached within one hop more than the fewest (`gemSpots`), so it is as often a hop off the best way as on it and never gives away a stop.

The same solver tells the game when Pip has hopped somewhere the keyhole can't be reached from (past it with only + spells, 1 short when +2 is the smallest hop, or behind a thorn). The status then says so and "Back to the start" lights up, without naming any hop. Before the big chest, the lock that won the fewest keys (if any won fewer than three) comes back once, and the better of the two tries counts for that chest. A try that wins keys back flashes the chest's slot in the HUD, and the reward card shows the old and new key counts ("1 → 3").

On the doubling and halving levels (`plan: true`) the child plans first: spells go on a scroll that holds the fewest hops plus two, and one cast hops Pip through them all (`runPlan`). The plan is only checked on casting, so no spell is greyed out while planning. A plan that misses leaves Pip where it ended, shows the numbers it landed on, and costs one key (`lockKeys`); after two misses the child may hop that lock one spell at a time, for one key. The level card plays a short film on a made-up dial (`lock-demo.ts`), and the ? button replays it during play.

### The Potion Cauldron: 8 levels (`pages/potions/potion-puzzles.ts`)

| Topic                  | Levels, easiest first                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Plus and minus         | plus or minus? 9 − 4 → 5 · three bottles 8 + 5 − 3 → 10 · friends of ten 27 + 3 − 10 → 20                                     |
| Times potions          | times potions 2 × 5 + 3 → 13 · four bottles 3 × 4 + 2 − 1 → 13                                                                |
| Sharing and all spells | sharing potions 12 ÷ 3 + 2 → 6 · potion master with all four spells 8 ÷ 2 × 3 + 1 → 13 · five bottles 10 ÷ 2 × 6 + 3 − 1 → 32 |

A potion is built by mixing random bottles with random spells, so it always brews, and the solver in `potion-puzzles.ts` then checks it: the potion never equals one of its bottles, and a level's `needs` spells (− for three bottles and friends of ten, × for the times levels, ÷ for sharing, × or ÷ for the master and five bottles) must be part of every recipe. Friends of ten puts two bottles that make a full ten (7 and 3, or 27 and 3) beside tens bottles and asks for a round number; since adding everything never brews it, the two friends have to be mixed into a ten or taken away together. Five bottles is the top challenge: the first mixes are forgiving, but only a plan that works backwards from the cauldron gets the last bottles right (a child mixing at random fizzles about 16 times a potion there, against about 3 on friends of ten). The built recipe keeps to table facts (no ×1, nothing past 10 × 10, sharing only within the tables), though a child may brew a potion any way that works. A bottle never goes empty or below zero, never holds more than the level's limit, and only shares evenly; a bottle the chosen spell cannot pour in is greyed out with a line saying why.

A potion brewed after a fizzle comes back before the big cauldron with the same bottles and a new number (`encorePotion`), at most twice a round. Brewing it without a fizzle wins one star back for the potion it came back for; encores add no stars of their own, so a round still counts six potions.

### The Fairy Bakery: 12 levels (`pages/bakery/bakery-levels.ts`)

| Topic             | Levels, easiest first                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------- |
| Friendly trays    | read the tray (×2, ×5, ×10, 2–5 rows, no cut) · turn it round 5 × 7 = 7 × 5                   |
| One more row      | ×3 = ×2 + a row 3 × 6 = 2 × 6 + 6 · ×6 = ×5 + a row 6 × 7 = 5 × 7 + 7                         |
| Doubling          | ×4 = double ×2 · ×8 = double ×4 (up to three cuts) · ×6 = double ×3                           |
| One row less      | ×9 = ×10 − a row 9 × 6 = 10 × 6 − 6, with one ×4 = ×5 − a row order                           |
| Big trays         | ×7 = ×5 + ×2 · your choice (×3, ×4, ×6–×9 up to 60)                                           |
| Baker’s challenge | area model, all facts to 100 · master baker (missed facts first, then the hardest; needs ★★★) |

The bakery is the "derive" step between the friendly facts and recall: the child cuts a tray along a gap into trays they know, names each piece from four choices, then types the total. Any cut along a gap is right; the level's trick only decides which gap glows and which cut earns the clever-trick bonus. Trays fade from cookies (1–6) to cookies with labelled sides and 5 × 5 blocks (7–10) to a bare area model (11–12, with a "Show the cookies" switch). From level 9 a baked tray can be cut another way for a bonus, and both sums then show side by side (35 + 7 = 42 and 30 + 12 = 42). From level 3 every tray offers "I know it!": the child may say the total from memory for a bonus and a star on its slot, and a slip hands the knife back. The master baker (level 12) is the step to recall: every tray starts on the number pad, only trays said from memory count towards its stars, and a tray that needed the knife counts as missed. A fact the child slipped on comes back two orders later in the same round and early in the next round of any bakery level whose range includes it (`BakeryScores.missed`). Help never shows a product: it names the rows' pattern, restates the child's own piece values, and then shows a recipe card with other numbers.

### The Firework Show: 12 levels (`pages/fireworks/firework-levels.ts`)

| Topic          | Levels, easiest first                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| First sparks   | dice sparks 1–6 · little groups 1–5 (lines, triangles, squares, small clusters)                         |
| Fives and tens | five and more 5 + 3 = 8 · ten-frames 1–10 · make ten (count the empty spaces, 0–9)                      |
| Two bursts     | two dice 4 + 3 = 7 · ten and more 10 + 4 = 14                                                           |
| Doubles        | mirror doubles to 10 + 10 · double and one more 6 + 7 · doubles both ways (one more, one less, doubles) |
| Grand show     | twenty-frames and rows of five, 11–20, with a shorter look · the grand show, every pattern mixed to 20  |

The game trains conceptual subitizing: seeing a number as groups instead of counting by ones. Patterns follow the arrangement order from Clements (1999): dice faces, then five- and ten-frames, two groups side by side, doubles as mirror images, near doubles and twenty-frames. Every pattern is rotated, mirrored and recoloured (and jittered a little from level 3), so no picture becomes memorised, and the same picture, answer or colour never comes twice in a row. Two-burst fireworks differ by place and spark shape (round and star), never by colour alone; a near double "one less" shows the missing spark as a hollow ring.

Only the look is timed, never the answer. Three remembered paces set how long a burst glows (Gentle glow 3 s with free peeks, Glow 2 s, Pop 1.5 s); within a round the look gets 0.2 s shorter after three first looks in a row and 0.3 s longer after a miss or a peek, kept inside the pace's range (2.5–4 s, 1.5–2.5 s, 1–2 s). Two-burst fireworks glow 0.4 s longer. Level 11 starts a little shorter and level 12 at the pace's shortest look, and level 12 needs three stars to master.

### The Star Catcher: 12 levels (`pages/star-catcher/star-levels.ts`)

| Topic           | Levels, easiest first                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Small bridges   | numbers to 10, every post numbered · find the middle (only 0, 5, 10 written) · bridge to 20, teens past the middle       |
| Bridges to 100  | tens with 50 as the middle · small numbers with every ten written · neighbours of a ten (59, 61) · only the ends written |
| Sums in the sky | sums and differences within 20 (8 + 5) · tens sums and 47 + 5 · estimate two-digit sums (38 + 25 is about 60)            |
| Big bridges     | bridge to 1000 with 500 as the middle · mystery bridge, the far end hidden, count steps of 10 or 100                     |

The generator spreads a round's numbers across the bridge, one from each equal slice, because feedback works by adding local reference points. Levels 5 and 11 put at least 30% of their stars in the squash zone (11–30 and 100–250), where children squeeze big numbers toward 0, and level 11 starts with three hundreds. Level 6 adds two pairs either side of a ten (59 then 61) against left-digit bias. No number repeats within a round until a small pool (1–9, the nine tens) runs out, and then never twice in a row. Stars avoid the last 3% at either end except on levels 1–2. Sum levels make sure every result stays on the bridge. The catch and golden windows are shares of the bridge (±10%/±3% on the small bridges down to ±7%/±2%), and from the third miss on a star the catch window widens by half its size each time, up to a quarter of the bridge each way, so a child is never stuck; the star is still only caught where its number belongs. A miss says which way and whether it was nearly there (within two catch windows) or far off, and leaves a mark on the bridge where that try landed, so the child can close in between tries; nothing ever marks the star's own spot. A star that took more than one try comes back once, two stars later and before the finale, as a close neighbour (within 6% of the bridge, in the level's own steps; a sum gets a new sum), up to two per round. From level 5 on, about one star in five is another item type: where did it land (pick the number of an unlabelled star), which is further (two numbers either side of a landmark), and on levels 6–7 a middle star.

### The Mountain Gondola: 12 levels (`pages/gondola/gondola-levels.ts`)

| Topic             | Levels, easiest first                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------- |
| Fill the cabin    | one empty seat 9 + 4 → 10 + 3 · two empty seats 8 + 5 · sevens and sixes 7 + 6 · either order 5 + 8 → 8 + 5     |
| Down the mountain | back to ten 13 − 5 → 10 − 2 · take from the ten 13 − 9 → 1 + 3                                                  |
| Bigger mountains  | bigger mountain up 47 + 6 → 50 + 3 · bigger mountain down 43 − 6 → 40 − 3 · tens and a bridge 38 + 25 → 40 + 23 |
| Clever tricks     | the express 34 + 9 → 44 − 1 · express both ways 63 − 9 → 53 + 1 · mountain master (mixed, numbers only)         |

Every cabin holds ten, in two rows of five. Every item crosses a ten (the generator filters for it), no item repeats in a round, and the last cabin is a big summit cabin from a harder pool that pays double. Single-digit levels (1–6) play 8 or 10 cabins with four answer buttons; levels 1 and 2 have only 8 different sums, so they play 8. Two-digit levels play 8 cabins with a number pad laid out in fives. The split must fill the cabin exactly (or, from level 6, take everything from a full ten; from level 10, send the express): a wrong split bounces a bunny off or jams the door, and after two slips Gusti shows a picture card with other numbers. Levels 1–6 show bunnies, 7–9 show full tens as "10" cabins, and 10–12 show numbers with a split diagram and a "Show the bunnies" button. Within a level, three quick first-try turns in a row bring a snow tarp over the cabins until the next miss. Level 10 asks for +9 and +8 rather than the issue's +11, because +11 only crosses a ten after a number ending in 9. Round stars come from first-try splits (three for 75%, two for half), and the master level needs three to be mastered.

### The Fairy Picnic: 12 levels (`pages/picnic/picnic-levels.ts`)

| Topic          | Levels, easiest first                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| Fair halves    | halves (cut in two, and "is it fair?") · quarters (halve the halves) · thirds and sixths                   |
| Name the piece | one of many ½ ⅓ ¼ ⅙ ⅛ · more than one piece ¾ ⅔ ⅝ · ribbons (fractions of a length, fifths and tenths too) |
| Who gets more? | more friends, smaller slices ⅓ > ⅙ (pictures, then under a cloth) · same size? ½ = 2⁄4, ⅓ = 2⁄6            |
| Sharing groups | berries for everyone (½ ⅓ ¼ of a group to 24) · bigger baskets (to 60) · some for later ¾ of 12            |
| The big picnic | picnic master (everything mixed; needs ★★★)                                                                |

The picnic is the first fractions game and leads with cutting and sharing objects, not number lines (a fraction number-line game showed no transfer in a 2022 randomised trial). Pies, cakes, honey bars and ribbons have twelve cut marks, so every cut task (2, 3, 4 or 6 friends) snaps to a fair answer and an unfair one is always possible; a pie keeps its top cut, so n friends take n − 1 cuts, the same as a bar. A cut is a tap on a mark or a finger slid like a knife (from the middle of a pie to its rim, right across it for two cuts at once, or down across a bar), snapping to the nearest mark. Quarters start halved on their first two shares ("halve the halves"). Naming offers four fractions that are real slips (the shares the other way round, one piece more or fewer, a neighbour unit fraction) and never one that is the same amount as the answer; picking a plate always offers the share cut unfairly, the wrong number of pieces and the wrong jam. Comparisons on level 7 are unit fractions only, the last three under a cloth so the child reasons from the number of friends; level 8 mixes three equal pairs with three pairs that only look alike, and offers "the same". Berries are dealt in handfuls to every plate at once (1 or 2 each, 5 and 10 on the bigger baskets), so a share is always fair and the question is what one plate, or the friends' plates when some are kept for later, holds. Help names what to look at, never the answer: the smallest and biggest piece side by side after an unfair cut, and marked on the food itself until the next cut, the bottom or top number after a wrong name, "More friends, so each slice is …" for the child to finish after a unit comparison, and "count one plate" after a wrong group answer. A right unit comparison says why ("fewer friends, bigger slices"), and the 3D picnic seats each blanket's own friends round its pie and hands every one of them a slice. On every other share the guests sit round the blanket with a plate each, and the slices land on the plates and get eaten in bites. The first slip on a share brings a share like it back two shares later as a "second helping" (the same friends, fraction or kind of comparison with a new food or new numbers), never in place of the cake. Fractions are always stacked (`ui-fraction`) and spoken as words in all four languages.

### The Giant’s Scales: 12 levels (`pages/scales/scales-levels.ts`)

| Topic           | Levels, easiest first                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------ |
| Heavy and light | which is heavier? (by the tilt, then by labelled sacks) · level it with blocks (1 and 5)         |
| Kilograms       | kilogram weights 1, 2, 5, 10 kg (fewest weights) · read the scale in kg (marks of 1 or 2)        |
| Grams           | grams with 100, 200, 500 g, one line a whole 1 kg · read the kitchen scale (marks of 50/100)     |
| Both sides      | same on both sides 7 + □ = 4 + 5 · balance puzzles □ + □ = 14 · times on the scale 3 × 4 = □ + 2 |
| Pour it         | jugs of 1 l and 0,5 l · millilitres with 1 l, 500 ml and 250 ml jugs                             |
| The feast       | giant’s feast: every kind mixed, three stars to master it                                        |

A round is six recipe lines and a feast dish that pays double. The beam is the only feedback: Bramble holds it level while the child puts weights on, and when they tap Weigh it swings (a damped spring, past level and back) toward the heavier side, with the help line naming the side that went down, never how much is missing. A wrong mystery-box number is swapped onto the pan as a weight of that number, so the tilt answers it. A wrong dial reading only says to count the marks from 0 to the first number; dials always point at an unnumbered mark. Pouring says over or under the line. Generators are checked by tests to always be solvable with the weights or jugs offered, within twelve pieces; the fewest-weights bonus uses an exact coin-change solver. Equations stay within 20 and mystery-box scales within 40 kg. Amounts are written with the locale's decimal comma (1,5 l in de, es and fr) and 1000 g shows as 1 kg. Round stars come from first-try lines (three for six of seven, two for four), and three first tries in a row make the pot glow gold and double points until a slip.

### The Fairy Market: 12 levels (`pages/market/market-levels.ts`)

| Topic           | Levels, easiest first                                                                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Coins and notes | coin by coin (1 € and 2 € up to 10 €) · notes join in (up to 20 €, fewest coins)                                                                                 |
| Enough money?   | can Lumi buy it? (purse against price up to 20 €)                                                                                                                |
| What's left?    | what's left? (purse up to 10 €) · shopping spree (20 €, enough? then what's left)                                                                                |
| Adding up       | two treats (add two prices up to 20 €, then pay the total) · shopping list (three treats from 20 €: total, then what's left)                                     |
| Change          | change from 10 € (count up from the price) · change from 20 € (count up through a ten) · Lumi at the till (count out change to a customer, fewest coins)         |
| Plan and save   | party plan (10 €: the cupcake is a need, add up to two wants that fit, then what's left) · the wish jar (save pocket money day by day: how much more is needed?) |

Money is in euro values drawn in the game's own style, whole euros first; cents come in a later topic. The purse shows every coin on the coin levels and the first three "enough?" turns, then only a tag with its amount, so the child moves from counting coins to working with numbers. The tray never shows a running total and screen readers hear the coins on it, not their sum, because counting is the skill. Paying too little or too much gets a rule ("Olli needs a little more", "take a coin back"), never an amount; typing the price, the whole purse or purse + price for "what's left" each get their own hint. A missed turn comes back two turns later with a different treat (the spree keeps its order, because its purse carries over). Level 2 pays a bonus for the fewest coins; level 5 refills the purse to 20 € after a treat that costs too much, and needs three stars to be mastered. Adding up shows the list with each price; typing one treat's price or forgetting one treat on a list of three get their own hints, and once the total is right the game says it, since the child found it. Each level card plays a short film with made-up numbers (coins counted onto the tray, a purse against two prices, hops counted up to the purse, a price counted on), and `?` opens it during play while the sun waits; when the turn on screen uses the film's numbers the film shows another set. Change asks for the change as a typed amount (adding the price on, typing the price or typing the note each get a hint that names the rule, never a number); at the till the roles swap: a fox, rabbit, hedgehog or squirrel pays with the smallest note that covers the price, and Lumi counts the change out of a till drawer that can always make it, with a bonus for the fewest coins. Plan and save brings in the money habits the frameworks ask for at this age: needs before wants (any party plan within the budget is right, so the child chooses; more than the budget or more than two wants get a hint) and waiting and saving for something (the jar fills with the day's pocket money, typing what is in the jar or the whole price get their own hints, and the last day buys the wish). The plan for the next topics ( plan and save with a wish jar, cents) is in issue #264.

### The Clock Tower: 14 levels (`pages/clock/clock-levels.ts`)

| Topic         | Levels, easiest first                                                                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full and half | o'clock 3:00 · half past 3:30 (German "halb vier")                                                                                                                                            |
| Quarters      | quarter past and to 3:15 · 3:45 · all the quarters 7:45                                                                                                                                       |
| Minutes       | five-minute steps 4:25 · clock to digital 8:40 (type it) · to the minute 2:17                                                                                                                 |
| Day and night | afternoon times 15:00 (24-hour clock) · morning or evening? 7:00 · 19:00 (read the sky)                                                                                                       |
| How long?     | whole hours later 3:30 + 2 h · minutes until 3:40 → 4:15 (time line) · how long ago? 6:15 ← 5:40 (count back) · across noon 11:40 → 13:05 (24-hour clock) · tower master (mixed, three stars) |

The time maths and the spoken wording per language live in `clock-time.ts` and are tested on their own, including German _halb_ (3:30 is "halb vier", 3:25 "fünf vor halb vier"), French _et demie_, _moins le quart_, _midi_ and _minuit_, and Spanish _y media_ and _menos cuarto_. Times not on a five-minute mark are only shown digitally. Each round is eight different events in the order of the day plus the midnight bell, each at an hour that suits it (breakfast in the morning, fireworks in the evening), so the sky makes sense on the 24-hour levels; no clock picture repeats within a round and no two events share a time of day. The kinds of turn a level mixes take turns (set the hands, pick from three, type the digital time, how long), and pick-from-three offers the mix-ups children really make: the hour after (the _halb_ slip), the hands swapped, the quarter the wrong way round, or the other half of the day. Wrong choices keep to the minute words the level teaches (on the o'clock level the hands-swapped slip is "twelve o'clock", never "twenty to one"), and a slip to the next hour gets its own rule: "halfway to the next hour" at half past, "the next hour has not come yet" for quarter to and the other "to" times. "Minutes until" always starts before a full hour so the first hop on the time line goes to it; durations run from 15 minutes to just under two hours. The child builds the hops on the time line: tap where each hop lands (the full hour first, then one whole hour at a time, then the end), type how long that hop is, and add the hops at the end; the pad still takes the total straight away for children who don't need the line. A stop that skips the full hour or more than an hour gets the rule ("hop to the full hour first") and costs nothing; a wrong hop size is a slip and gets a counting rule naming the hop's two ends, never its size. "How long ago?" shows now on the clock and counts back: first back to the full hour, then whole hours, then back to the start. "Across noon" asks the same on the 24-hour clock with every end after 12:00, so midday durations hop over 12:00 to 13:00; it uses the seven events from lunch on and the midnight bell. The candle burns per kind of turn: picking from three takes the pace's seconds (Relaxed 40, Normal 25, Fast 15), setting the hands ×1.3, whole hours on and typing ×1.4, and building hops ×2; the level card shows the level's range. A missed time comes back once before the midnight bell (at most two per round, for half points), and stars come from first tries on the round's own nine times.

### Dragon Duels: 8 levels (`pages/dragon-duel/duel.ts`)

| Topic          | Levels, easiest first                                                                       |
| -------------- | ------------------------------------------------------------------------------------------- |
| Meadow sprites | Pebble Pixie (adding to 10) · Puddle Pixie (taking away within 10) · Bramble Imp (± to 20)  |
| Sky sprites    | Gusty (doubles and near doubles) · Cinder Imp (± tens to 100) · Moon Moth (2, 5, 10 tables) |
| Night sprites  | Frost Wisp (missing numbers to 20) · Grumble, the storm sprite (everything mixed, boss)     |

Each level is one sprite. Questions come from `duel-questions.ts`, and every topic has three steps: adding to ten goes from sums of 4 to 8 (never + 1) to sums up to ten to three numbers or the small number first; taking away goes from 6 − 2 to 9 − 4 to a big take-away like 10 − 7; ± to 20 goes from inside the teens to adding across ten to taking across ten; doubles go from 3 + 3 to 8 + 8 and 5 + 6 to 7 + 8 and 7 + 9; tens go from 30 + 40 to 34 + 20 to 83 − 50; the tables go from twos and tens to fives to the big end of all three; missing numbers go from 3 + ? = 8 to 7 + ? = 15 to 15 − ? = 9 and ? − 4 = 9. Grumble mixes the later topics. A duel starts at the sprite's step (Frost and Grumble one up), climbs a step after two quick first tries in a row and drops one after a slip or a zap. Four choices: up to two are the slips children really make (adding everything for a missing number, 19 for 7 + ? = 12; the next or last answer in a times row or the two numbers added; the ones changed instead of the tens, 36 for 34 + 20; forgetting the ten across ten; the double of either number for a near double), the rest near misses. No sum or its turned-round twin comes back within six sums, and a missed sum comes back once, two sums later, with its choices shuffled. A right answer hits for 2 on the first try and 1 after a miss; a first try within 6 s (stretched by the sprite's `slow`, up to 1.4 for the later sprites) is a critical hit (+1), the sprite's weak-spot element +1, and every third first try in a row is a power hit (+1). Every element is some sprite's weak spot. A wrong answer is struck out and the sum stays until it is solved; after two slips the dragon whispers the sprite's trick in words, never with numbers. With a charge pace (Relaxed 24 s, Normal 15 s, Fast 10 s, times `slow`; Relaxed for a new player) the sprite fills its charge while the child thinks and a wrong answer adds a third; a full charge zaps one of three hearts and the sprite wins back 3 energy, and three zaps send the dragon for a nap (no stars, try again). No zaps stays one tap away. At half energy Grumble starts a storm: it charges a quarter faster and its sums step up. Stars: three for no heart lost and at most one slip, two for at most one heart and three slips, else one; three stars master a level. Every right answer warms the egg and a won duel adds 5 warmth.

`duel-balance.spec.ts` plays 300 duels per sprite with a child model (first try right 90 %, 80 % and 68 % at the three steps, a little lower on later sprites; 4 s thinking plus 1.6 s per step and 0.3 s per sprite) and checks the lengths: a typical child needs about 2.3 minutes (15–19 sums) for every sprite and 3.7 minutes (22 sums) for Grumble, about 1.6 minutes with the weak-spot dragon. On Relaxed such a child wins 90–96 % of the sprites and 72 % of the Grumble duels; a strong child reaches the top step for about 40 % of the sums. Run it with `BALANCE=1` to print the table.

### The Meadow Count: 12 levels (`pages/meadow/meadow-levels.ts`)

| Topic          | Levels, easiest first                                                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tally          | tally marks (count in bundles of five) · read the tally (Fern's finished tallies to 17)                                                                          |
| Picture charts | picture chart (1 picture = 1) · two to a picture (1 picture = 2, half pictures)                                                                                  |
| Bar charts     | bar chart (draw bars from the tally) · read the bars (most, fewest, how many) · bigger meadow (axes in twos and fives, to 40)                                    |
| Questions      | how many more? · altogether · Fern’s mix-up (find and fix the wrong row) · two steps (axes in 2s, 5s and 10s, to 100) · ranger master (mixed; needs three stars) |

The first data game. A round is three pages: two counts and one of Fern's finished sheets to read. On a count, creatures cross the meadow path one by one; each tap on a tally button counts the creature of that kind that has been on the path the longest, and a tap no creature matches adds no mark, so the tally only becomes less exact when a creature slips past. The pace (No rush, Relaxed 3.4 s, Normal 2.5 s, Fast 2.1 s between creatures) is remembered; No rush lets every creature wait in front of Fern until it is counted. Fast was 1.8 s at first, but a child model (one tap at a time, a reaction time that grows with the number of buttons) gave a typical 7-year-old a perfect count only 13–24 % of the time; at 2.1 s it is about 55–70 %. The child then draws the chart from their own tally (picture rows with +, − and a ½ picture, or bars dragged to whole numbers), and Fern's questions are worked out from that tally (`makeQuestions`), so the counting matters; a question a tie can't answer becomes "how many". Sheet numbers always have one clear biggest and one clear smallest, and a count stays at 21 creatures or fewer. Help never shows a number: a wrong chart names the creature to check and lights its tally row, a wrong "how many more" lights both bars with a gap marker, and adding the two or typing the bigger number gets its own hint. On scaled charts, typing the number of pictures, leaving out the half picture or counting the lines of an axis in 2s or 5s each get a rule hint, and while drawing a bar on such an axis the bar shows no number, so the child reads the height off the axis. The first question missed on a page comes back once at the end of that page as a new question of the same kind about other creatures (most and least swap, a missed total asks for a pair). A picture row's label sits in a chip behind a ruled line, so it can't be counted as a picture. Three first-try answers bring the fireflies (double points until a slip). Round stars come from first-try answers and charts: all but one for three, seven in ten for two. About one count in four, a moon moth flutters past for the field guide.

Fern’s mix-up (`meadow-11`, round 3 of the game, issue #324) follows the German Klasse 3 _Daten_ goal of spotting a chart that doesn't match its data: on every page Fern draws the chart from a tally (the child's own count first, then her finished tallies) with one row a step off (`mixUp`: one picture, one line of the axis, or one or two on an axis in ones), and the child finds and fixes it with the same −, + and ½ buttons or bar sliders. A wrong check names the rule ("check each row against the tally") and never lights or shakes the wrong row. Two steps (`meadow-12`) follows US 3.MD.3: "How many more frogs and snails together than butterflies?" and "How many fewer …?" (`together`, `fewer`) on bars in 2s, 5s and 10s up to 100. Help names the step that was missed (only the two added, or one creature left out) without its result. Ranger master now has one two-step question and one of Fern's mix-ups. Answers take up to three digits. The level numbers stay as ids: Ranger master keeps `meadow-10` and is still the last card.

### The Glass Workshop: 13 levels (`pages/glass/glass-levels.ts`)

| Topic          | Levels, easiest first                                                                                    |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Mirror windows | butterfly window (vertical line) · lake reflections (horizontal line) · is it symmetric? · big mirror    |
| Glass pieces   | first pieces (3–4, no turning) · turn it · flip it (parallelograms, name the shape) · seven-piece puzzle |
| Crystal towers | count the cubes (with hidden ones) · build from the plan · build from the views · which view?            |
| Master glazier | mirror, spot or line, flip pieces, count, view and a build showpiece (needs three stars for mastery)     |

A commission is five windows or towers and a showpiece worth double; the turn and flip levels have four and a showpiece (from at least eight outlines each, so a replay brings new windows), the seven-piece level two and a showpiece. `glass-balance.spec.ts` times the piece levels with a child model (choosing, each turn or flip press, carrying, the odd bounce): a seven-piece window takes about 70 s, so the level runs about 3.5 minutes, and four of them ran past 4.5. A tower to build that needed a second go comes back once before the showpiece (at most two per commission; choices never come back, a second go at the same picture would test memory); encores earn points but not stars. Mirror windows come from a pattern book written as their made half and mirrored in code, so every window is symmetric by construction; the first level starts with single-colour windows and finishes with a big three-colour one, and the big-mirror level plays two windows each of a vertical, horizontal and corner-to-corner line. "Is it symmetric?" alternates three windows to compare (one changed cell on the paint side makes the other two lopsided) with "where is the line?", which only uses windows symmetric about exactly one line. Glass pieces are made of quarter cells (each grid cell split by both diagonals), so every piece stays on the grid when it turns by a quarter or flips over; an outline is written as text, its pieces are listed, and the game's solver finds one way to fill it (the spec checks every outline). Level 5 lays the pieces in the tray as they fit, level 6 turns each one, level 7 flips them first (a parallelogram cannot be turned into its mirror image), and level 8 lays them any way. Any way of filling the outline counts, a piece snaps in when it is dropped within 0.85 of a cell of a place where it fits, and a window still counts as a first try after one bounce. Towers have up to three squares each way and four cubes high. On the plan level each tile of the plate pad shows its plan number; on the views level (`glass-13`, slotted at 11) the pad has no numbers, the child builds from a picture from the front and one from the right, and any tower that looks like both counts, so the bigger plates have several right answers; a miss names the picture that does not match yet, never a square or a number; counting offers the cubes you can see from the front corner as one of the wrong answers, and the view pictures are drawn from the tower (from above the squares a cube stands on, from the front and the right the tallest stack in each line) with look-alikes from the other side, the turned tower, the mirror image and one stack changed.

### The Gem Mine: 13 levels (`pages/mine/mine-math.ts`)

| Topic         | Levels, easiest first                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| Bars and gems | bars and gems 47 · crystal blocks 347 · empty bins 406 · ten and a hundred more 357 + 10                 |
| Fusing        | fuse the gems 38 + 5 · two carts 38 + 25 · big carts 456 + 278 (one or two fuses)                        |
| Cracking      | crack a bar 42 − 7 · pay the order 62 − 27 · crack a block 403 − 128 (through a zero, or the bars short) |
| A thousand    | a thousand 999 + 1 (`mine-13`: ten blocks fuse into a giant crystal; 1000 − 1 cracks it)                 |
| Close enough  | which shelf? (nearest 10 for two- and three-digit numbers, then nearest 100, out of four shelves)        |
| Mine master   | everything mixed, the piles shown as digits (needs three stars for mastery)                              |

A gem is a one, ten gems fuse into a bar (a ten), ten bars into a crystal block (a hundred) and, on the thousand level, ten blocks into a giant crystal (a thousand). The cart shows its piles like a number: blocks left, bars in the middle, gems right, gems in ten-frames and bars with a gap after five. Building taps the bins (+ and − per pile) and sends the cart; a wrong cart bumps back and only the wrong pile's bin wobbles ("look at the bars"), never a count. Adding pours the second cart in pile by pile, ones first, and the child must tap Fuse for every pile of ten: moving on with ten in a pile is a slip ("ten gems in one pile? They want to become a bar"), and Fuse on fewer than ten is one too. Taking away pays pile by pile; a short pile asks "can a bar help?", and the child taps Crack on the nearest pile above (cracking when there is enough, or skipping a nearer pile, is a slip). The game never fuses or cracks on its own. While adding or taking away, the order scroll shows the sum as a written column that follows the child's own taps: every fuse writes the small carried 1 over the next column, and every crack crosses the digit out and writes the new one over it (403 − 128 becomes 3, 9 and 13 after a block and a bar), so the written method grows out of the gems before Mine master hides them. The answer row stays empty until the child types or the cart is sent. After adding or taking away the child reads the cart: four choices on levels 5 and 8 (the no-fuse and no-crack slips among them, in counting order), the number pad elsewhere. Rounding offers four shelves in a row, four tens (or hundreds) with the number between two of them, so the child first finds the two it sits between and then the nearer one; a guess is right one time in four, and where the right pair sits in the row comes from the number, so the answer is in every spot about equally often. A 5 rolls up. A far shelf bumps the cart back with "which two shelves does the number sit between?", a neighbour with the rule for the deciding pile; neither names a shelf, and no shelf is ever taken away.

Every generator guarantees its level's regrouping, and the tests check it over many seeded rounds: levels 5 and 6 fuse exactly once in the ones and stay under 100, level 7 fuses once in the ones, once in the tens or both (the royal order always twice), levels 8 and 9 crack exactly one bar, and level 10 always cracks a block, through a zero on every other order and on the royal one. The thousand level (`mine-13`, places 4) adds to exactly 1000 on even orders and the royal one (999 + 1, 970 + 30, 456 + 544: the blocks always fuse) and takes away from 1000 on odd orders (1000 − 1, 1000 − 40, 1000 − 358: the giant crystal always cracks first), with a one-digit, ten or three-digit second number by position; its pads leave out the one pile without a button, so three pads stay readable on a phone. Levels 1–4 and 11 never regroup: level 4's steps stay inside one pile. A round is six orders and the royal crown order (double points); an order missed on the first try comes back once before the royal order (at most two) with new numbers from the same generator position, so it asks for the same regroup but can't be answered from memory, but stars count only the seven first orders (six first tries for three stars, four for two). Three first tries in a row start the mother lode (points double until a slip). The lantern (No rush, Relaxed, Normal, Fast, remembered) burns as long as the order takes: `orderEffort` adds up a typical eight-year-old's seconds for the order's moves (read 4 s, a tap 0.9 s, deciding a pile 1.6 s, a fuse or crack 3.2 s, counting a pile 2.2 s, a digit 1 s, picking a choice 2.6 s), and the oil is 1.8× that + 4 s on Relaxed, 1.25× + 3 s on Normal and 0.95× + 1 s on Fast. The child-model simulation in `mine-pace.spec.ts` (each child their own speed, every move varying on top) checks that on Normal 83–91% of children finish each level's orders with a median 5–8 s spare, Relaxed lets 99% finish and Fast about 40–60%. The level card shows the round's average (about 32 s for 456 + 278 sums on Normal, 14 s for a ten-more step). When it goes out Moss lights a new one and only the 15-point lantern bonus is lost.

## Adding a level

1. Give it a new id. Never reuse or renumber an existing one.
2. Put it in the game's list where its difficulty belongs, with a `group` (topic).
3. Size its round so it lasts about two to four minutes, using the table above.
4. Add its title and help in all four languages in `core/curriculum-messages.ts`.
5. If the game's route matches ids with a pattern (`app.routes.ts`), widen the pattern.

### The Mushroom Drums: 12 levels (`pages/drums/drum-patterns.ts`)

| Topic             | Levels, easiest first                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------ |
| Big steps         | tens 0, 10, 20 · fives 0, 5, 10 · twos 0, 2, 4                                             |
| Off the tens      | tens from any number 3, 13, 23 · odd twos 25, 27, 29, 31 · fives off the tens 3, 8, 13, 18 |
| Backwards         | tens back 97, 87, 77 · twos and fives back 40, 38, 36 · back over the tens 52, 51, 50, 49  |
| Times-table steps | threes 0, 3, 6, 9 · fours 0, 4, 8, 12                                                      |
| Drum master       | every step both ways past 100, 87, 97, 107 (needs three stars for mastery)                 |

A round has three verses and a drum solo. Verse 1 counts from an easy start and verse 2 from an awkward start or the other way; both open with Pom hopping two steps by himself so the child sees the pattern. Verse 3 is call and response: eight fresh starts, the band plays two numbers and the child plays the third, and every fourth call asks for the number before. A path stops early rather than leave the level's range (0 to 100 in tens has room for eight answers after the demo), so verses hold 7–10 questions. The four solo drums pay double and do not count for stars; three stars need 32 of 36 first tries (as a share of the verse questions), two need 24. When the child misses a verse drum that counts forwards, the solo is rebuilt to run through that step (missed 28 → 30 in twos, the solo goes 24, 26, 28, 30, 32), so the tricky drum comes back a few beats later; its title says a tricky drum is coming back without showing which. Finished levels add band extras for good (cricket after 1, snail after 3, woodpecker after 5, squirrel after 7, fireflies after 9, owl after all 12, counted from `progress.completed`); they stand on the log and play their own part in every song.

The answer buttons are the answer plus the mistakes children really make, most telling first: in German the digits swap (27 and 72, because "siebenundzwanzig" says the ones first); in French 71–79 and 91–99 drop to the ten before (77 becomes 67, "soixante-dix-sept"); at a ten crossing the old ten repeats (28 → 20, 31 → 39); then the next number instead of the next step, a ten skipped or repeated, and the wrong direction. After a first miss Pom names the step ("+10 each jump"), after a second a rule card shows the rule with other numbers (never a run holding the answer), and from the third miss one more wrong button greys out each time, always leaving two.
