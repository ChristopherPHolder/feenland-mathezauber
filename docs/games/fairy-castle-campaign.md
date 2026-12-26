# Fairy Tower Defense: twenty-wave castle adventure

Play through twenty turn-based waves focused on making ten. The castle has three hearts. Every third incorrect spell against the current monster costs a heart and returns that monster to its starting position; thinking time never causes damage. Losing all hearts restarts only the current wave, after the child chooses to retry. Each completed wave restores all hearts.

## Progression

| Waves | Encounters                              | Learning support                                                         |
| ----- | --------------------------------------- | ------------------------------------------------------------------------ |
| 1–4   | Two to four monsters using energies 5–9 | Ten-frame always visible; the first visit explains counting empty spaces |
| 5     | Three-layer shield boss                 | Counting help on request or automatically after a mistake                |
| 6–9   | Four varied monsters per wave           | Spells 1–5, optional counting help                                       |
| 10    | Four-layer shield boss                  | Reinforce the first five number pairs                                    |
| 11–12 | Four monsters per wave                  | Introduce spells 0–10, including zero; optional counting help            |
| 13–14 | Four monsters per wave                  | Shorter independent prompts; help remains available                      |
| 15    | Four-layer shield boss                  | Mixed pairs across the complete range                                    |
| 16–19 | Four monsters per wave                  | Independent practice of every number pair                                |
| 20    | Five-layer shield boss                  | Final mixed challenge and castle celebration                             |

Wave 1 stays 9 then 8. Other waves reshuffle their configured numbers on every start or retry. Only the active monster shows its number. A boss transforms only after its last shield breaks. Broken layers stay broken after heart loss, but losing all hearts resets the entire boss wave.

There are 76 successful spells in a complete campaign. This is intended for multiple sittings; no timer or speed scoring is used.

## Saving and replay

Completing a wave immediately saves its result locally. Play highlights the first unfinished wave, and returning later starts there with three hearts. Leaving mid-wave restarts that wave, preserving completed waves. The wave path is always open and lists all twenty waves as tappable buttons; nothing is locked, completed waves show a check and can be replayed, and bosses show a cup. Saved results may therefore have gaps; stars still require all twenty. Pause includes a wave-path option.

Campaign saves use `feenland.castle-campaign.v1`. Audio and tutorial preferences retain the original `feenland.playtest.*` keys for compatibility. The original two-monster playtest checkpoint does not count as completed campaign content. Corrupt/future saves are ignored safely; valid contiguous prefixes are retained. When storage is unavailable, play continues in memory with a visible save warning.

## Stars and mastery

Full-level completion is awarded only after all twenty waves. The first four teaching waves never count against stars. The remaining 64 encounters, including individual boss shields, measure independent first-attempt answers without counting help.

- One star: finish all twenty waves.
- Two stars: at least two thirds of assessed encounters independently correct (43 of 64).
- Three stars: all 64 assessed encounters independently correct.

Requested help and automatic help after mistakes are both tracked. Retries reset the current wave's attempt results. Saved campaign results keep the best independent score for each completed wave, so children can improve by replaying a specific wave. Existing earned stars and mastery never decrease. Two or three stars mark the level mastered; one star records completion and encourages practice. The final screen uses the existing completion flow with Castle saved, localized encouragement, and replay/chapter actions. Demo preview completions cannot enter this real campaign or grant real progress.

## The 3D battlefield

`castle-world.ts` draws the battle in 3D over the painted 2D scene, which stays as the fallback without WebGL. It only reads the game's state; every control stays in the page.

- **A spell:** the fairy winds up while the gem gathers on her wand, flings it on an arc with a comet trail, and it lands with a small glint just before the game decides.
- **A right answer:** a white flash, a ring of light and a slight camera shake; the creature recoils, pops up spinning and vanishes in a puff of cloud and stars, and a butterfly flutters out. A boss only staggers while a shield ring shatters.
- **A wrong answer:** no flash; the gem glances off and tumbles away in a grey puff, the creature puffs itself up and giggles, then waddles to the next stone. Nothing points at the right spell.
- **Monsters walk:** the walk cycle runs on the distance covered, so they bob over each foot, rock from side to side, squash as the weight lands and kick up dust, at any speed. Idle monsters breathe and grow restless as the thinking ring runs down.
- **The castle lives:** pennants ripple, windows flicker with candlelight and two small fairies circle the towers. As a monster nears, the windows flash red, the flags whip and the small fairies fly out to guard the gate.
- **Wave won:** the castle glows, stars burst from the towers, petals and glitter rain down and fireworks go up. **Wave lost:** the monster stomps a little dance at the gate while dusk falls, the windows go dark and the flags droop. The outcome card waits 1.2 s so the moment can be seen.

Calm motion (the device setting or the Settings switch) keeps every reaction that carries meaning and drops idle wobble, spins, flutter and camera shake; the outcome card then shows at once.

## Play locally

```sh
npm ci
vp dev --host 127.0.0.1 --port 4301 --strictPort
```

Open <http://127.0.0.1:4301/adventure/defend-fairy-castle>, or choose Number Kingdom → Friends of Ten → Defend the castle. To test a phone on the same network, use `--host 0.0.0.0` and your computer's local network address.

The visible play surface centers the equation and optional ten-frame beneath the battlefield, with an icon-only help control when counting support is hidden. Pause sits beside the hearts; the game title, live instructions and spell-group legend remain available to assistive technology without visible text rows. Audio starts after Play. Pause contains full explanatory text, speech replay, the unavailable-voice notice, and separate remembered music, effects, voice, and language controls. Explicitly requested explanation or replay speech can run while the battle remains paused. English, German, Spanish, and French have matching instructions and optional device voices. If no matching voice is available, the equation, counting support and text in Pause keep the game playable. Keyboard users can Tab to every spell and press Enter; single digits are shortcuts for spells 0–9, while spell 10 remains available through normal keyboard navigation.

Active gameplay fits one tablet screen in portrait and landscape. A height-aware `100dvh` flex layout accounts for safe areas, reserves space for the equation, counting support and spells, and lets the battlefield and characters resize within the remaining height. Pause and menus can still scroll as needed for explanatory text and accessibility.

## Verify

```sh
vp build
vp test run
npm install --prefix /tmp/scoluna-browser-check playwright @axe-core/playwright
NODE_PATH=/tmp/scoluna-browser-check/node_modules node scripts/verify-fairy-campaign.cjs
```

The Chrome script uses a controlled browser clock to play all twenty waves. It checks boss damage, full boss retry, broken-layer persistence, wave-boundary saving and resume, zero and ten spells, completion/mastery, replay, image loading, and all four languages. It audits AXE and overflow at 1366×1000, 820×1180, 393×852 and 320×700 for representative waves 1, 5, 11 and 20, plus setback, completion, wave selection and language states. Captures are ignored under `.impeccable/review/campaign/`. Set `FAIRY_BASE_URL` to test another local port. `scripts/verify-fairy-playtest.cjs`, from the original two-monster playtest, remains as a compatibility entry point for this check.

The focused tablet-fit check runs separately with the dev server and browser dependencies above:

```sh
NODE_PATH=/tmp/scoluna-browser-check/node_modules node scripts/verify-fairy-tablet.cjs
```

It checks active waves 1, 11 and 20 with counting dots visible at 768×1024, 1024×768, 820×1180, 1180×820, 600×960, 960×600, 1024×600 and 1024×550. It asserts page scroll height within the viewport (with a 1px rounding tolerance), the spell bar’s bottom within the screen, no horizontal overflow, battlefield height of at least 170px and zero AXE violations. Captures go under `.impeccable/review/tablet-fit/`. This fit check applies to active play, not scrolling Pause or menu text.

Unit tests cover all wave definitions, solvability, staged help, shuffling, damage, locked input, hint independence, shield retries, save validation, progression, star thresholds, speech fallback and compatibility with existing navigation/results.

The creatures are 3D models in `src/app/pages/fairy-defense/creatures/`: each kind has its own body, walk and way of laughing, being hit and dancing (`Creature.act(mood)`). The little dragon that lives on the towers is `SkyDragon` in `src/app/shared/three/sky-dragon.ts`; Magic Walls and both loading scenes use the same one. It flies by steering (`steer(goal, dt)`), so it banks into turns, glides and beats its wings harder on the way up. The flat scene shows pictures of the same models. The painted forest and the crystals, and their prompts, are in `public/images/fairy-defense/`.

For the child test, observe whether the wave path and Continue action are clear, whether counting support fades comfortably, whether zero makes sense, whether boss shields are understandable, and whether they want to return for another wave. Device voice quality and enjoyment require human testing; no analytics or tracking is added.

## Selectable campaign maths

Before Play, choose from easy to hard (the default), making ten, mixed addition/subtraction and missing-number sums to 30, or mixed sums to 100. From easy to hard, the numbers grow with every boss that is beaten: waves 1–5 make ten, 6–10 go to 20, 11–15 to 30 and 16–20 to 100 (`waveRange`). The choice is remembered in `feenland.campaign-math.v2`; the older `feenland.campaign-math` still counts when it is 10 or 100, because 30 was saved there without anybody choosing it. Difficulty further filters the question pool; pace remains independent. The existing twenty-wave path, bosses, encounter counts and saved results are retained. Higher ranges use five answer spells; keyboard keys 1–5 choose their positions. Quantities above ten use numerals without misleading counting dots. The nine dedicated practice stages retain their own skill and range.

Mixed campaign waves alternate crossing-ten addition with subtraction; Hard uses missing starting numbers for subtraction. Medium and relaxed pace remain the defaults, and explicitly saved range choices are respected.

## Practice stages: choices, missed facts and stars

Each of the 40 practice stages plays one round of ten facts. The five gems for a fact are fixed when the round starts (`spell-choices.ts`) and always run smallest first, with the answer able to sit in any position:

- A product (7 × 8 = □) offers the facts it is mixed up with: a jump or two more or fewer in either row (49, 63, 42, 70, 48, 64, 40, 72) and the sum of the two numbers (15).
- Every other fact offers five numbers in a row around the answer, never below 0 or above the stage's range. Sharing and missing factors stay at 12 or below.

A fact rescued only after a slip (a wrong spell or a run-out ring) comes back as the same creature two creatures later, with its gems in a new order (at most three per round). The bubble says "This one is back! Remember it?". Missed facts also go into the memory all games share ([facts](../facts.md)). A practice stage brings up to four facts back that are due and that it asks at the chosen difficulty, whichever game they slipped in, and its start card lists them. When some are still waiting, the outcome card says so.

The ring is shorter for facts that are recalled rather than worked out step by step: times tables, sharing, halves and bonds to ten get 20 s at Steady and 12 s at Quick, while the other stages keep 45 s and 20 s (`thinking-time.ts`).

Before a round, the start card lists the facts that are coming back ("8 × 7 = □"), never their answers, so a parent can see what to practise. A creature coming back wears a plaster on its head, in 3D and in the painted 2D scene. The speed cards show the stage's own ring length, so a times stage says "Quick · 12 seconds".

### Lightning spells

A right spell on the first try within the first third of the ring is a lightning spell: a gold bolt strikes the creature, the bubble says "Lightning fast!", a bolt chip counts them in the HUD and the finish card shows the total. Relaxed has no ring, so it uses the Steady ring's third. Lightning never adds gems, so the stars stay the same for everyone (`lightningSeconds` in `thinking-time.ts`, `lightning` in `battle.ts`).

### Ring lengths by simulation

`ring-balance.spec.ts` plays the ×6, ×7, ×8, ×9 and mixed big-rows stages through the real battle rules with three modelled children: log-normal think times around 8 s (still learning the rows), 5 s (typical) and 2.5 s (fluent), longer for facts with bigger numbers, with 72%, 85% and 95% right on the first try. Run it with `BALANCE=1` to print the table. Results with the current 20 s / 12 s rings:

| Child    | Pace    | Ring ran out | Lightning | Round lost | Minutes |
| -------- | ------- | ------------ | --------- | ---------- | ------- |
| learning | Steady  | 7%           | 21%       | 0%         | 3.1     |
| learning | Quick   | 31%          | 5%        | 3%         | 3.1     |
| typical  | Relaxed | 0%           | 55%       | 0%         | 1.7     |
| typical  | Steady  | 1%           | 54%       | 0%         | 1.8     |
| typical  | Quick   | 7%           | 24%       | 0%         | 1.8     |
| fluent   | Steady  | 0%           | 91%       | 0%         | 0.9     |
| fluent   | Quick   | 0%           | 74%       | 0%         | 0.9     |

Quick bites a typical child about once a round without running out on most facts, and leaves a fluent child alone; a child still learning the rows belongs on Steady. A 10 s Quick ring doubled the typical child's run-outs (14%) and pushed a learner to 43%, so 12 s stays. The spec fails if these drift out of range.

A finished stage saves its stars from the gems in the pouch, like a campaign wave: all first tries earn three stars, at least half earn two, and finishing earns one. Two or more stars master the stage. The games hub shows these stars on the stage cards.
