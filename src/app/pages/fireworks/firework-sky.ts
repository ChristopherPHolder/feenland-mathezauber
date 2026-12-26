import { Component, computed, input } from '@angular/core';
import { FireworkFrame } from './firework-frame';
import { Flick, FlickPose } from './firework-flick';
import { FireworkBurst } from './firework-burst';
import { HUES } from './firework-levels';
import { shapePath } from './firework-outlines';

/** Where the show's fireworks burst, in percent of the sky. */
const SHOW_SPOTS = [
  [22, 30],
  [74, 26],
  [48, 18],
  [32, 52],
  [66, 50],
  [12, 14],
  [88, 12],
  [50, 42],
  [16, 40],
  [84, 40],
  [38, 10],
  [62, 12],
  [50, 60],
] as const;

/** The town's windows, and where the paper lanterns float, in percent of the scene. */
const WINDOWS = [
  6, 14, 26, 38, 52, 62, 72, 80, 94, 106, 120, 130, 142, 152, 162, 172, 184, 192,
].map((x, index) => [x, index % 3 === 0 ? 24 : 33] as const);
const LANTERN_SEATS = [
  [50, 78],
  [26, 80],
  [73, 77],
  [38, 83],
  [86, 81],
  [62, 82],
  [15, 77],
  [93, 77],
  [32, 77],
  [68, 85],
  [44, 85],
  [80, 85],
  [56, 86],
] as const;

/**
 * The firework show drawn flat: a dusk sky over the lake, the harbour town with its castle and
 * Ferris wheel, the crowd on the shore and Flick on the jetty. A paper lantern floats out for
 * every firework and the windows light up through the round, with the spark pattern bursting in the sky. It is the picture on
 * the intro and the whole scene wherever 3D is missing, so it keeps the game's timing: the burst
 * glows up, holds for the look and dims away. Decorative only; the game's controls and live text
 * carry the same information.
 */
@Component({
  selector: 'app-firework-sky',
  imports: [Flick, FireworkBurst],
  templateUrl: './firework-sky.html',
  styleUrl: './firework-sky.css',
  host: {
    'aria-hidden': 'true',
    '[attr.data-phase]': 'frame().phase',
    '[class.is-big-show]': 'frame().bigShow',
    '[class.is-finale]': 'frame().finale',
    '[style.--hue]': 'hue()',
    '[style.--look]': 'frame().look + "s"',
  },
})
export class FireworkSky {
  readonly frame = input.required<FireworkFrame>();

  protected readonly hue = computed(() => HUES[this.frame().pattern.hue]);
  protected readonly hues = HUES;
  protected readonly windows = WINDOWS;
  protected readonly seats = LANTERN_SEATS;
  /** How many of every thirteen windows are lit. */
  protected readonly lit = computed(() => 4 + (this.frame().launched.length * 9) / 13);
  /** One element per burst, so a new burst (a peek, a try again) glows up afresh. */
  protected readonly burstKey = computed(() => [`${this.frame().firework}-${this.frame().bursts}`]);
  protected readonly pose = computed<FlickPose>(() => {
    const { phase } = this.frame();
    return phase === 'launch'
      ? 'light'
      : phase === 'fizzle'
        ? 'duck'
        : phase === 'bloom' || phase === 'show'
          ? 'cheer'
          : 'stand';
  });
  protected readonly showBursts = computed(() =>
    this.frame().launched.map((hue, index) => ({
      color: HUES[hue],
      x: SHOW_SPOTS[index % SHOW_SPOTS.length][0],
      y: SHOW_SPOTS[index % SHOW_SPOTS.length][1],
      delay: `${(index * 0.28).toFixed(2)}s`,
    })),
  );
  protected readonly shapePath = computed(() => shapePath(this.frame().shape));
}
