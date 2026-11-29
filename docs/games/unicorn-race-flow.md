# Auto pace: races that stay close

In the Unicorn Rainbow Race the friends used to run at one of three fixed paces. A quick child won every race by half a track, a child who takes her time lost every one, and Cloud, Minty and Peach always finished in that order. Auto is the pace a child now races at unless a grown-up picks Relaxed, Normal or Fast. It sets the rivals from how the child has been racing, so she wins most races, but only just. The plan is issue #495.

## Targets

| What                          | Target         |
| ----------------------------- | -------------- |
| Ordinary races and chases     | 75–80% wins    |
| Winning margin (median)       | 1–5 s          |
| Losing margin (median)        | under 5 s      |
| Cup finals (must be won)      | about 85% wins |
| Each friend best of the three | about a third  |

## Form: her time over par

`race-form.ts` holds the model. A child's form is her finish time divided by the heat's par. 1 is the reference child (about 4 s a sum, 85% right), 0.6 a quick one, 1.2 one who takes her time. Her time does not depend on the rivals, so it is a clean measure, and par is longer where the maths is slower, so form means the same on every track.

- **Par for every heat.** `stageFor` gives each heat a `parMs`. The shadow run (heat 3) keeps the par it always had. The other heats scale it by `(length + 30) / (track length + 30)`: every race opens with a trot that builds into a gallop, which costs about 30 track units whatever the length, and without it a child's form looked a tenth worse on the short warm-up than on the long final.
- **Two estimates.** The save keeps an overall form and one per track (per lesson for school-book lessons), each with a race count. Each race moves an estimate halfway toward what she ran, and never by more than 15%. Her very first race is taken as it is.
- **Blending.** A track's own form counts `n / (n + 2)`: half after two races there, three quarters after six. A track she has never run uses the overall form.
- **Walking away.** A race with more than 15 s without an answer is not counted.
- **Storage.** `form` is an optional field of the race save, which stays version 2. `readForm` drops anything that is not a sane number. A save without `form` is one from before Auto: its `normal` pace moves to Auto once, a chosen Relaxed or Fast stays.

## Setting the rivals

`planRace` turns her expected time (`par × form`) into the time the rival to beat is given:

- **Room.** The rival is planned a little slower than she is expected to be. A quick child is also a steady one, so she gets none (−4% at form 0.46); a child at form 0.88 or slower gets 7%, because her races differ more from one to the next.
- **Cup finals** add 3–6% on top, again more for the slower child.
- **The staircase.** A lost race eases the next ones by 3.5%, so two in a row ease them clearly; a win takes 1% back. Up is three and a half times down, which is where such a staircase settles at 78% wins, however steady or streaky the child is. Shadow runs and fixed-pace races leave it alone.
- **Chase.** Storm keeps the heat's head start and is given the same time from there to the gate.
- **Shadow.** The shadow runs her own typical time made 2% quicker, or her best time for the heat once that is faster, as before.
- **Ceiling.** The rivals never plan for a form under 0.42 (about a sum every two seconds with hardly a slip) or over 2.4.

`createRace` takes the planned time as `rivalMs`. Without one, Auto runs for a child exactly on par. The fixed paces ignore all of this: their speeds, their catch-up steps and the shadow's par are as they were.

## Catch-up in the race

A child's own time varies by 10–15% from one race to the next (when a stumble lands matters a lot), which is 6–10 s on a one-minute race. No planned pace can turn that into wins by 1–5 s, so in Auto the rivals also react while the race runs: a rival eases off 1.8% for every track unit it leads by (at most 22%) and pushes 1.8% for every unit it trails (at most 18%). A rival always gives back less than she gained, so every right answer still moves her up and every stumble still costs her; `race.spec.ts` checks that answering faster always finishes further ahead. Storm's lead is measured against the head start he has left.

## Who wins among the friends

Every race draws who is keen, steady and dreamy, and a new rhythm for each of them. At a fixed pace the three keep the old spread (1, 0.88, 0.76); in Auto they stay closer (1, 0.95, 0.9) and each has a slightly better or worse day (±4%). The keenest is always scaled to exactly the pace's or the plan's speed, so the shuffle never changes how hard a race is. `createRace` takes the random it draws from, so tests are repeatable.

## Stretch sums

When her form on a track is at the ceiling and she still beats the capped rivals, a quarter of that track's sums come from the harder end of the same skill (`stretchFact` in `race-questions.ts`). They go again once she loses a race there or drifts 12% off the ceiling. A stretch sum never brings in a new operation or the maths of a later track.

| Skill           | Stretch sums                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| `bonds10`       | The big missing part: 1–4 + ? = 10                                                |
| `plus10`        | Totals of 7–10 from two parts of at least 3: 4 + 5                                |
| `minus10`       | From 7–10, taking at least 3 and leaving at least 2: 9 − 6                        |
| `plusMinus20`   | Totals of 13–20 with both parts at least 4: 8 + 7, 17 − 9                         |
| `doubles`       | Doubles and near doubles of 6–9: 8 + 8, 7 + 8                                     |
| `halves`        | Odd tens, so a ten is split: half of 70, half of 56                               |
| `crossTen`      | Both numbers 6–9: 7 + 8, 16 − 9                                                   |
| `plusMinus100`  | A one-digit step across a ten: 47 + 8, 63 − 7                                     |
| `twoDigit`      | Still no carrying, both numbers at least 20: 45 + 34, 87 − 43                     |
| `easyTimes`     | 2, 5 and 10 times 6–9: 5 × 8                                                      |
| `times34`       | 3 and 4 times 6–9: 4 × 7                                                          |
| `shareEasy`     | Sharing by 2 and 5 with an answer of 6–9: 45 ÷ 5                                  |
| `missingFactor` | A hidden factor of 5–10 in the 3 and 4 rows: 3 × ? = 27                           |
| `times6789`     | Both factors 6–9: 7 × 8                                                           |
| `missingAddend` | The missing part crosses ten: 7 + ? = 15, 16 − ? = 9                              |
| `hardTimes`     | Both factors 6–9, every other one hidden: 7 × ? = 63                              |
| `twoDigitCarry` | Big ones on both sides: 48 + 37, 85 − 47                                          |
| `shareHard`     | Sharing by 6–9 with an answer of 6–9: 56 ÷ 7                                      |
| `mixed`         | Products of 18–30 without the easy rows, and the stretch of its other parts       |
| `bigTimes`      | Both factors 6–9, every other one hidden                                          |
| `bigMix`        | Stretch carrying, filling across more than two tens (27 + ? = 80), odd-ten halves |
| `grandMix`      | Stretch tables, sharing by 6–9, stretch carrying and filling                      |

## Rewards for a close finish

- **Photo finish.** A win by less than 2 s shows "Photo finish!" on the line with one camera flash (none with reduced motion) and a shutter click, and adds 25 sparkles. The race stops as she crosses the line, so a beaten rival's time is read off the ground it still had to cover (`finishMarginMs`).
- **Personal best.** Beating her best form on a track shows "Your fastest gallop on this track!" on the finish card. It replaces the heat's "New best time!" when both apply.

## School-book lessons

A lesson race keeps its form under the lesson's id and is planned the same way, with the star cup's par for its 210 units. In Auto the lesson round follows her overall form: the easy round from form 1.25 up, the hard formats at 0.7 and under, the medium round between.

## The numbers

`race-balance.spec.ts` plays the real engine with a child model: log-normal think time (spread 0.35) scaled by `1 / CUP_EASE` and the track's `ease`, a first-try success rate, and 0.6 s plus about a second for another look after a slip. Each child races tracks 1, 7, 11 and 15: three warm-up races, then every heat three times, with form and best times carried along. With 200 careers per track (`BALANCE=1 npx vp test src/app/pages/unicorn-race/race-balance.spec.ts --silent=false`):

| Child       | Races (heats 1, 4)   | Chases               | Cup finals           | At Normal, before     |
| ----------- | -------------------- | -------------------- | -------------------- | --------------------- |
| 6 s / 80%   | 79%, +4.6 s / −2.0 s | 78%, +4.4 s / −2.2 s | 85%, +6.0 s / −2.0 s | 22%, +4.7 s / −12.9 s |
| 4 s / 85%   | 78%, +4.7 s / −2.1 s | 78%, +4.8 s / −2.6 s | 84%, +7.3 s / −2.2 s | 83%, +12.4 s / −4.8 s |
| 2.5 s / 92% | 78%, +2.3 s / −1.8 s | 78%, +2.6 s / −1.7 s | 85%, +3.2 s / −1.5 s | 100%, +26.7 s         |
| 1.8 s / 95% | 80%, +1.2 s / −1.0 s | 81%, +1.2 s / −0.9 s | 85%, +1.4 s / −0.9 s | 100%, +33.6 s         |
| 1.3 s / 98% | 90%, +0.9 s / −0.6 s | 87%, +0.9 s / −0.5 s | 91%, +1.0 s / −0.5 s | 100%, +38.1 s         |

Each cell is wins, then the median winning and losing margin. The last child is quicker than the rivals ever get: she is the one stretch sums are for.

- **A child who changes.** Three races after a typical child turns quick she wins 85% by 3.5 s; three races after a quick child has a bad day she wins 76% by 4.9 s.
- **A new hard track.** After only meadow races, the first race on the castle's hard tables or the grand mix is won 77–93% of the time. It errs on the easy side for the slowest and the quickest child, because par cannot match every child's slowdown on harder maths; the track's own form takes over from the second race.
- **The friends.** Each of the three is best about a third of the time, and all six orders happen, at a fixed pace too.
- **Race length.** Her own time is untouched: 44–85 s for the typical child, as before.
- **Shadow runs** stay the hard heat: 42–48% the first time, about one in four once the shadow is her best time.

The model is rough. The staircase is what holds the win rate for a real child whose races are steadier or streakier than the model's.
