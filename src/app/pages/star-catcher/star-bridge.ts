import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { boardX, BRIDGE, StarFrame } from './star-frame';
import { StarNumber } from './star-number';
import { StarPicture } from './star-picture';

/** Where the falling star's top edge is, as a share of the board: high up, then above Nova. */
const SKY_TOP = 0.08;
/** With a timer the star starts below the time track. */
const SKY_TOP_TIMED = 0.18;
const SKY_LOW = 0.5;
const HOVER = 0.35;

/**
 * The night bridge drawn flat: the sky with this level's constellation, the bridge with its
 * posts, Nova with her lantern net and the falling star. It is the picture on the intro and
 * the scene wherever 3D is missing. It lines the bridge up with the slider laid over the
 * board (`BRIDGE`), so it plays the same. Decorative only: the game's slider, buttons and
 * live text carry the same information.
 */
@Component({
  selector: 'app-star-bridge',
  imports: [NgTemplateOutlet, StarNumber, StarPicture],
  templateUrl: './star-bridge.html',
  styleUrls: ['./star-bridge.css', './star-bridge-looks.css'],
  host: {
    'aria-hidden': 'true',
    '[style.--bridge-left.%]': 'bridge.left * 100',
    '[style.--bridge-right.%]': '(1 - bridge.right) * 100',
    '[style.--bridge-y.%]': 'bridge.y * 100',
    '[class.is-comet]': 'frame().comet',
    '[class.is-finale]': 'frame().finale',
    '[class.is-dark]': 'down()',
    '[attr.data-look]': 'frame().look',
  },
})
export class StarBridge {
  readonly frame = input.required<StarFrame>();
  protected readonly bridge = BRIDGE;
  protected readonly dots = [
    [6, 10],
    [14, 30],
    [22, 6],
    [33, 22],
    [64, 8],
    [72, 28],
    [81, 12],
    [90, 34],
    [95, 6],
    [44, 4],
    [8, 52],
    [92, 56],
  ] as const;
  /** Snow falls on the half below zero only. */
  protected readonly flakes = Array.from({ length: 14 }, (_, index) => [
    (index * 37) % 49,
    (index * 23) % 70,
  ]);
  protected readonly netX = computed(() => boardX(this.frame().net) * 100);
  /** The falling star hangs above Nova's lantern, high up at first and lower as it falls. */
  protected readonly starTop = computed(() => {
    const frame = this.frame();
    const fall = frame.hover ? HOVER : frame.fall;
    const top = frame.timed ? SKY_TOP_TIMED : SKY_TOP;
    return (top + (SKY_LOW - top) * fall) * 100;
  });
  /** Its stardust is spent: the star has thudded onto the bridge, and the lamps are out. */
  protected readonly down = computed(() => {
    const { hover, fall, phase } = this.frame();
    return !hover && fall >= 1 && (phase === 'falling' || phase === 'bounced');
  });
  /** How red the falling star glows, 0 to 1. */
  protected readonly heat = computed(() => {
    const { hover, fall, phase } = this.frame();
    return hover || phase === 'caught' || this.down() ? 0 : Math.max(0, fall - 0.3) / 0.7;
  });
  protected readonly trail = computed(() => Math.max(0.12, this.frame().stardust));
  protected readonly pairSpots = computed(() => {
    const frame = this.frame();
    return frame.landed.length === 2 ? frame.landed.map((at) => boardX(at) * 100) : [36, 64];
  });
  protected readonly queue = computed(() =>
    Array.from({ length: this.frame().queued }, (_, index) => index),
  );
  protected readonly partsLit = computed(() => {
    const parts = this.frame().parts;
    return parts ? Array.from({ length: parts.cut }, (_, index) => index < parts.lit) : [];
  });
  protected readonly frogX = computed(() => boardX(this.frame().frog?.at ?? 0) * 100);
  protected readonly landedX = computed(() => boardX(this.frame().landed[0] ?? 0.5) * 100);
}
