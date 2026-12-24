# The memory of facts and the starry sky

A child who slips on 7 × 8 in the castle meets it again in the race, in the bakery and in a duel: in the next round, the next day, three days later and a week later. Then its star in the starry sky (`/sky`) is gold (issue #628). The reason for the growing gaps is in issue #613, item 2.

## Rules

- **One fact, one key.** `factKey` (`src/app/core/facts/fact-key.ts`) reads a question as a game writes it. 7 × 8 and 8 × 7 are one fact, and a hidden number is the sum that finds it: 7 + □ = 12 is 12 − 7.
- **First tries only.** A game reports `missed(text)` on a first wrong try and `known(text)` on a right one. An answer after help, a second try, or a fact this round has already missed (8 × 7 after a slip on 7 × 8) is not "known". The memory checks the last one itself: call `startRound()` when a round begins.
- **One step a day it is due.** `fact-schedule.ts` is pure: a slip makes a fact due at once, and right answers move it on after 1, 3 and 7 days to gold. More right answers in between change nothing.
- **Gold never fades.** A gold fact that slips comes back like any other, but its star stays gold.
- **At most a third.** The race and the duels ask a due fact as every third sum (`COMEBACK_EVERY`), the castle up to four of ten, the bakery two of seven.
- **Only where it fits.** `drawDue` draws from the level's own questions until a due fact comes up, so a fact never appears in a level that does not ask it, and always in that level's form.
- **Nothing says "wrong".** The sky knows four looks: gold, shining, on its way, still asleep. Only a gold star shows its answer.

## In a new game that asks plain sums

```ts
private readonly facts = inject(FactMemory);

// when a round begins
this.facts.startRound();

// when the child answers, on the first try only
if (correct) this.facts.known(question.text);
else this.facts.missed(question.text);

// when the round draws a question
const question = drawDue(draw, new Set(this.facts.due())) ?? draw();
```

## Where it is kept

`feenland.facts.v1`, a save like any other: per player, moved with the player, synced for a linked one. Chart facts are kept for good; sums beyond the chart (47 + 5) only while they are tricky, at most 40. The lists the castle and the bakery kept before move in once (`old-facts.ts`).

Every star has a level that can light it (`fact-levels.ts`); `race-facts.spec.ts` checks all of them. That is why × 1 and ÷ 1 have no star.
