# Game audio

Every sound in the app is synthesised in the browser; nothing downloads. The pieces:

| Piece         | Where                        | Job                                                                                                                                                                                                                                                                                                                                                     |
| ------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AudioEngine` | `core/audio/audio-engine.ts` | The app's one `AudioContext`. A music bus and an effects bus, a little room reverb, a limiter, the settings switches as bus fades, unlock on the first tap, suspend in a hidden tab.                                                                                                                                                                    |
| `Synth`       | `core/audio/synth.ts`        | The instruments (marimba, bell, celesta, glock, plucked strings, harp, flute, whistle, clarinet, brass, horn, strings, pad, accordion, steel pan, kalimba, glass, basses) and drums (kick, snare, brush, hats, shaker, clap, toms, woodblock, triangle, crash, timpani, anvil…), plus `whoosh`, `slide`, `hiss` and `partial` for a game's own effects. |
| Themes        | `core/audio/themes.ts`       | One tune per game, written as chords and melody lines. `themes.spec.ts` checks every bar adds up.                                                                                                                                                                                                                                                       |
| `Band`        | `core/audio/band.ts`         | Plays a theme in a loop on the audio clock, with layers that join as the intensity rises.                                                                                                                                                                                                                                                               |
| Stingers      | `core/audio/stingers.ts`     | The shared moments: `fanfare` (by stars), `sadTrombone`, `nearly`, `timeUp`, `streak`, `count`, `tick`, `chime`, `oops`, `hurt`, `magic`, `sparkle`, `applause`, `cheer`.                                                                                                                                                                               |
| `GameMusic`   | `shared/game-music.ts`       | What a game uses: provide it in the game component.                                                                                                                                                                                                                                                                                                     |

## Wiring a game

```ts
@Component({ providers: [GameMusic, MySounds] })
export class MyGame {
  private readonly music = inject(GameMusic);

  constructor() {
    this.music.play('bakery', 0); // the menu: calm
  }
  start() {
    this.music.play('bakery', 1); // a round: drums and chords join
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

- `win(stars)`: 0 is a "ta-da", 1 a short fanfare, 2 adds a long chord and bells, 3 adds a cheering, clapping crowd. `win(stars, 'resume')` brings the tune back afterwards, for a win inside a game (a wall built, a wave cleared).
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

## Hearing it

The tunes are tested for shape, not sound. To listen while changing one, render it offline: bundle `Band` and `Synth` with esbuild into a page that creates an `OfflineAudioContext`, calls `band.cue(0, intensity)` and `band.scheduleUntil(seconds)`, and writes the rendered buffer to a WAV. The RMS per second of that render is also the quickest loudness check: the themes sit around 0.06–0.11 at intensity 1.
