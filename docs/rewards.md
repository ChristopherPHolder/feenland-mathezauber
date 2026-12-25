# Rewards

What a child collects outside the games, and the rules every reward keeps.

## The rules

- **Everything runs on new level stars.** A star counts once, when a level first reaches it.
  Playing a level again is always allowed and brings no reward, so a new level is always the best
  next step.
- **Nothing is lost.** No streaks, no timers, no waiting in real time, nothing taken away. What a
  reward does not need goes on to the next one.
- **Nothing costs money, and nothing locks a level.**
- **There is always a next thing.** A child who has finished one collection finds the next one
  already open.

## The dragon hatchery

`core/dragons` holds the rules (`dragons.ts`, `treasures.ts`) and the store; `pages/hatchery` shows
them. Each new star is worth 5 dragon points.

1. Points warm an egg. Twelve dragons hatch, first the six everyday ones, then the six starlight
   ones.
2. With the book complete, points help one dragon at a time evolve through three forms.
3. With every dragon in its final form, points fill treasure chests.

### Mixed eggs

From the complete book on, a child can mix two dragons of different kinds into a new egg. The first
gives the body and its colour, the second the wings, tail, crest and accents, so the same two make
two different dragons: 120 in all.

- A mixed dragon's id is `mix:<body>+<wings>`, for example `mix:ember+puff-starlight`. It is part
  of the save. `dragonById` knows these ids, so a mixed dragon works wherever a dragon does.
- One mixed egg fits in the nest. It takes the points first; what it does not need goes on to the
  dragon evolving or the chests. A dragon that is ready to evolve still gets its turn before an egg
  that needs more warmth.
- Its name is made of its parents' names (`mixed-names.ts`), different for all 120 in every language.
- `DragonRig.trim` is the kind that shapes the parts from the second parent. A new part of the
  model has to choose between `dragon.element` (body, face) and `trim` (wings, tail, crest, mane).
