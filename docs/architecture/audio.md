# Game audio

The music is played by real instruments, live in the browser. Each instrument is one small file of short recordings (`public/sounds/`), and each game has a score that says who plays what. Because the notes are played live and not from a finished song, the band can grow with the game, hurry when the timer runs low, and finish with a fanfare in the same key.

| Piece                 | Where                          | Job                                                                                                                                                                            |
| --------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `AudioEngine`         | `core/audio/audio-engine.ts`   | The app's one `AudioContext`: the settings switches as bus fades, ducking, unlock on the first tap, suspend in a hidden tab.                                                   |
| `createMixer`         | `core/audio/mixer.ts`          | The mixing desk: a music and an effects bus, a small hall, a limiter.                                                                                                          |
| `RecordedInstruments` | `core/audio/recorded.ts`       | Loads and plays the recordings. A note plays the nearest recorded one, bent to the exact pitch; softer notes are darker.                                                       |
| `recordings.ts`       | `core/audio/recordings.ts`     | Written by `scripts/instruments/build.ts`: where each note starts in each file.                                                                                                |
| `Score`               | `core/audio/score.ts`          | The format of a game's music: players, chords, lines, patterns, sections and form.                                                                                             |
| `Ensemble`            | `core/audio/ensemble.ts`       | Plays a score in a loop on the audio clock. Nobody is exactly on time, beats are stronger than off-beats, high notes lift.                                                     |
| A game's score        | `pages/<game>/<game>-music.ts` | The music itself. `game-scores.spec.ts` checks all of them.                                                                                                                    |
| `Synth`               | `core/audio/synth.ts`          | What the games' own effects are written for. Marimba, bells, harp, clarinet, brass and most drums play recordings once they are loaded (`PLAYED_BY`), the rest is synthesised. |
| Stingers              | `core/audio/stingers.ts`       | The shared moments: `fanfare` (by stars), `sadTrombone`, `nearly`, `timeUp`, `streak`, `count`, `tick`, `chime`, `oops`, `hurt`, `magic`, `sparkle`, `applause`.               |
| `GameMusic`           | `shared/game-music.ts`         | What a game uses: provide it in the game component.                                                                                                                            |

## What the music should be

Written for a family that hears the same tune for an hour. The first music was synthesised, squeaky and tiring; this is what replaced it and what every new tune is held to.

- **A tune you could hum**, played by real instruments, that somebody would leave on without the game. Never bare oscillators, chiptune or a stock "happy kids" loop.
- **Warm, not shrill.** Nothing whistles, beeps or tinkles for long. This holds for sound effects as well: they stay below about 2 kHz.
- **It tells what the game is.** Think of the scene first: who is playing, where do they sit, what time of day is it? The bakery is a café trio on a slow morning, the crocodile is a bassoon, the gondola has two horns calling across the valley. That sentence is the comment above the score.
- **Unlike every other game.** Its own scene, and a mix of lead instrument, metre, tempo and key that no other game has.
- **It leaves room to think.** Calm in the menu, moving in a round, full only on a streak or in the last seconds. Nothing in it sounds like a mistake or an alarm.

### Music for a new game, step by step

1. Read the comments above the other scores (`grep -A6 '^/\*\*' src/app/pages/*/*-music.ts`), so the new one takes a character, a lead and a tempo nobody has.
2. Write the scene as the comment, then the score in `pages/<game>/<game>-music.ts`. Start from the tune and the bass; add the others one at a time.
3. Run `vp test run src/app/game-scores.spec.ts`. It finds the file by itself.
4. Render it, look at the numbers and listen: see [Hearing it](#hearing-it).
5. Play it in the game with `GameMusic`, at 0 in the menu and 1 in a round.
6. Say in the pull request whether a person has listened to it. The specs and the numbers find what is wrong with a tune; only ears find out whether it is good.

## Writing a score

```ts
export const BAKERY_MUSIC: Score = {
  bpm: 124,
  stepsPerBar: 8, // eighths in 4/4
  stepsPerBeat: 2,
  tonic: 65, // F
  parts: {
    clarinet: { instrument: 'clarinet', as: 'line', pan: -0.1, space: 0.25 },
    guitar: { instrument: 'guitar', as: 'chords', pattern: 'o.x-o.x-', at: 57, strum: 0.011 },
    bass: { instrument: 'bass', as: 'bass', pattern: 'R---5-a-', at: 29 },
    strings: { instrument: 'strings', as: 'line', from: 2 },
  },
  drums: { shaker: { drum: 'eggshaker', pattern: 'o.xoo.xo' } },
  sections: {
    A: { chords: 'F6 | D7', play: { clarinet: 'r C5 A4 C5 D5:2 C5 A4 | F#4:8' } },
  },
  form: ['A'],
};
```

What makes it pleasant for hours, and for the grown-up in the same room:

- **Low and warm.** The tune lives between about G3 and C5, never above D6. Whistles, high bells and recorders are for single notes, not for tunes.
- **Complete at level 0.** The menu hears a small, finished arrangement. Level 1 adds the rhythm, level 2 a counter-line or a richer sound, not simply more volume.
- **Somebody else takes over.** Two or three players share the tune, sections differ in who plays and how loud (`dynamics`), and there are bars of rest. The loop is longer than a minute.
- **Its own world.** A game has its own instruments, metre, tempo and key. Avoid the clichés of its genre in the shrill version.

`checkScore` finds long notes that rub against the chord or another player, wild leaps and shrill notes.

## The instruments

`scripts/instruments/catalogue.ts` lists every instrument with its sources: recordings from the [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) and [FreePats](https://freepats.zenvoid.org), all dedicated to the public domain (CC0). To add or change one, edit the list and run `vpx scripts/instruments/build.ts <download folder> <instrument>`; it needs ffmpeg. The files have their content in the name, so they are cached for good.

A game loads only its own players, about a megabyte, after the first tap; the game never waits for them. Fanfares and effects have their own small set, loaded next. Until a recording is there, effects are synthesised and the music stays quiet.

## Wiring a game

```ts
@Component({ providers: [GameMusic, MySounds] })
export class MyGame {
  private readonly music = inject(GameMusic);

  constructor() {
    this.music.play(BAKERY_MUSIC, 0); // the menu: calm
  }
  start() {
    this.music.play(BAKERY_MUSIC, 1); // a round: drums and chords join
  }
  onStreak() {
    this.music.intensity(2); // everything plays
  }
  onTimerLow() {
    this.music.hurry(true); // faster
  }
  finish(stars: number) {
    const ms = stars > 0 ? this.music.win(stars) : this.music.nearly();
    // show the finish card; `ms` is how long the fanfare lasts
  }
}
```

- `win(stars)`: 0 is a "ta-da", 1 a short fanfare, 2 adds a long chord and a harp, 3 adds a clapping crowd. `win(stars, 'resume')` brings the tune back afterwards, for a win inside a game (a wall built, a wave cleared).
- `lose()` is the sad trombone, for a race or duel that was lost. `nearly()` is a gentle "aww" for a round that ended without a win. `timeUp()` rings an alarm bell.
- `correct(streak)`, `wrong()`, `hurt()`, `magic()`, `streak(n)`, `count(go)`, `tick(urgent)`, `sparkle()`, `applause()` are there for games that have no sound of their own for that moment.
- Music follows the music switch, everything else the effects switch. The sound button in a game header calls `PlaytestStore.toggleSound()`, which switches both.

## A game's own sounds

A game's `*-sounds.ts` extends `SoundEffects` (`shared/sound-effects.ts`) and only says what each cue sounds like. The base gives it the game's own channel into the effects bus, the tune's key, the sound button and the lifecycle:

```ts
@Injectable()
export class MySounds extends SoundEffects {
  play(kind: MySound, delay = 0) {
    this.schedule(({ synth, out, tonic }, t) => {
      synth.note('marimba', out, t, tonic + 12, 0.2);
      synth.drum('woodblock', out, t + 0.1);
      synth.hiss(out, t, 0.1, 2400, 0.2);
    }, delay);
  }
}
```

`silence()` fades out what the game still has ringing and drops cues that have not started, so stale feedback never plays over a new answer. Leaving the game does the same; the shared context stays open. Specs stub Web Audio with `fakeAudio()` from `core/audio/fake-audio.ts`.

## The Mushroom Drums

The drums are the one game whose music leads the game: Pom lands on the beat, so `pages/drums/drum-sounds.ts` keeps its own audio context and clock and does not use `Ensemble`. The twenty songs are written in `drum-songs.ts` (a chord a bar and a tune, checked by `drum-songs.spec.ts`), and `drum-players.ts` says who plays them as the band grows. It uses the same mixer and the same recordings as every other game.

## Hearing it

The specs read the notes, they do not listen. This renders scores as the game plays them, one WAV file per score and intensity, and measures them:

```sh
node scripts/music/render.cjs <output folder> -l 0,1,2 bakery
```

Without a name it renders every game's score, in about a minute. It needs ffmpeg, Chrome and Playwright (`PLAYWRIGHT=/path/to/playwright` if it is not installed where Node finds it). What to aim for at intensity 1:

| Measure             | Aim                                   | Otherwise                                                   |
| ------------------- | ------------------------------------- | ----------------------------------------------------------- |
| Loudness            | −17 to −20 LUFS, like the other games | set the score's `volume`                                    |
| Range               | About 2 LU or more                    | the sections sound the same: use `dynamics`, rests, players |
| 2–4 kHz, over 4 kHz | −20 dB or lower                       | this is the squeak: move the part down or make it softer    |

The Mushroom Drums are not covered, as they do not use `Ensemble`.
