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

## The Dragon Valley

`core/valley` holds the rules (`lands.ts`, `valley.ts`) and the store; `pages/valley` shows them.
Every new level star is also one star seed. `ProgressService.record` hands them out, next to the
dragon points.

1. Seeds buy things to plant on ten patches of earth. A thing can move, or go into the box and come
   out again for nothing: no seed is ever wasted.
2. Every creature likes two or three things. When they all stand, it waits at the edge of the
   valley as a dark shape until the child finds it, and from then on it lives there for good, even
   when its things go back into the box.
3. A creature's golden twin comes next and wishes for two of everything.

The wish cards show the three friends nearest to moving in and what each still misses; one tap
plants it. A child who starts gets a few seeds as a gift, and a few more for stars won before.

### Dragon trips

`core/valley/trips.ts` has the rules. A child picks a dragon and one of three islands of the games
map; every new level star is one leg, three for the first trip and up to seven later. Back home the
dragon has a postcard: one per island for the album, and the island goes into the valley's snow
globe. Stars won while nobody is out are a tail wind of up to three legs for the next trip.

A place is a game's chapter id, so **a new game is a new place by itself**. Its postcard and globe
are drawn from its landmark and climate in `shared/archipelago`; only ids are saved.

### The flying ship and the lands

`core/valley/voyage.ts` has the rules. Every new level star is also one piece of a flying ship, which
hovers behind the land as a pale outline and turns real part by part. A finished ship sails to the
next land when the child says so: the meadow, the lagoon (25 pieces), the snow land (40), the crystal
cave (55) and the sky isle (70). A land that is open stays open, the ship panel goes back and forth,
and pieces a ship did not need start the next one.

Every land has its own eight things, eight creatures and their golden twins. To add one:

1. `core/valley/lands.ts`: its things with prices and its creatures with what they like, and one more
   number in `SHIP_PIECES`.
2. `pages/valley/models/`: a model per thing and creature. A creature draws itself in the two
   colours it is given, so its golden twin comes for free; the animals games share need no model.
3. `valley-names.ts` (names and emoji), `SCENERY` in `valley-scenery.ts` (ground, plants, light, and
   what lies round it) and the three things on its little picture in `valley-picture-render.ts`.
