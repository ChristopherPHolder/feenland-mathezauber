import { Component, computed, input } from '@angular/core';
import { WeaverBead } from './weaver-bead';
import type { WeaverFrame } from './weaver-frame';
import { placeRibbon, placeStairs, project, tallestStep, type Loom } from './weaver-layout';

interface Sign {
  readonly x: number;
  readonly y: number;
}

/** What is written over the loom, in pixels of a scene of this size. */
export function signsOf(frame: WeaverFrame, loom: Loom) {
  const at = (x: number, y: number): Sign => project(loom, x, y);
  const { slots, stairs } = frame;
  // Letters keep a size that can be read, except on the film's tiny loom: that is blown up.
  const sized = (share: number, least: number, most: number) =>
    Math.min(most, Math.max(Math.min(least, loom.scale * 0.36), loom.scale * share));
  const ribbon = placeRibbon(loom, slots.length, frame);
  const steps = placeStairs(
    loom,
    Math.max(1, stairs.length),
    tallestStep(stairs),
    slots.length ? null : frame.gapAfter,
  );
  // Two ribbons share one row of place numbers, under the lower one.
  const numbered = !frame.places ? [] : slots.slice(frame.pair ? slots.length / 2 : 0);
  const first = slots.length - numbered.length;
  const last = slots.length - 1;
  const labels = numbered.map((slot, n) => {
    const { x, y } = ribbon.spots[first + n];
    // The place that is asked for; where two stars meet it shows only once it is found.
    const mine = first + n === last && (!frame.pair || frame.solved);
    return { ...at(x, y - ribbon.label), text: `${slot.place}`, mine, step: false };
  });
  stairs.forEach((stair, n) => {
    labels.push({
      ...at(steps.feet[n].x, steps.floor - 0.34),
      text: `${stair.step}`,
      mine: stair.mine,
      step: true,
    });
  });
  // Steps whose jumps are the riddle say how high they are, so nobody has to count thin tiles.
  if (frame.jumps)
    stairs.forEach(({ tiles, mine }, n) => {
      if (!tiles) return;
      const high = steps.floor + tiles * steps.rise + 0.26;
      labels.push({ ...at(steps.feet[n].x, high), text: `${tiles}`, mine, step: false });
    });
  const counted = slots.flatMap(({ bead }, n) => (bead === frame.counted ? [n] : []));
  const asked = stairs.findIndex((stair) => stair.tiles === null);
  const gap = slots.length ? ribbon.gap : steps.gap;
  const band = ribbon.bands[0];
  return {
    labels,
    font: sized(numbered.length > 12 ? 0.26 : 0.34, 13, 24),
    small: sized(0.3, 15, 15),
    dots: sized(0.6, 26, 26),
    question:
      asked < 0
        ? null
        : {
            ...at(steps.feet[asked].x, steps.floor + steps.rise * 1.4),
            size: Math.max(44, steps.rise * 2.2 * loom.scale),
          },
    gap:
      gap && frame.gapAfter !== null
        ? at(gap.x, gap.y + (slots.length ? 0 : steps.rise * 0.6))
        : null,
    // Bows from number to number, for ribbons whose jumps are the riddle. They get their number
    // when the help is on, and only between numbers that show.
    jumps:
      frame.jumps && ribbon.bands.length === 1
        ? slots.slice(1).flatMap((slot, n) => {
            const before = slots[n].number;
            if (slot.number === null || before === null) return [];
            const from = ribbon.spots[n];
            const by = slot.number - before;
            const x = from.x + ribbon.pitch / 2;
            return [
              {
                ...at(x, from.y + from.size * 0.52),
                wide: ribbon.pitch * loom.scale * 0.66,
                text: frame.light ? `${by > 0 ? '+' : '−'}${Math.abs(by)}` : '',
              },
            ];
          })
        : [],
    // The proof: the beads that were asked for are counted out, and the two stars that meet are
    // held together.
    tally:
      frame.solved && frame.counted
        ? counted.map((slot, n) => {
            const { x, y, size } = ribbon.spots[slot];
            return { ...at(x, y), text: `${n + 1}`, font: sized(size * 0.46, 12, 40) };
          })
        : [],
    meeting:
      frame.solved && frame.pair && frame.places
        ? {
            ...at(ribbon.spots[last].x, (ribbon.spots[last].y + ribbon.spots[first - 1].y) / 2),
            wide: ribbon.pitch * loom.scale * 0.98,
            high:
              (ribbon.spots[first - 1].y - ribbon.spots[last].y + ribbon.pitch * 0.98) * loom.scale,
          }
        : null,
    // The magic mirror's rule hangs over it for as long as it is needed.
    swap:
      frame.swap && band
        ? {
            ...at(0, band.y + band.height / 2 + 0.36),
            beads: frame.swap,
            size: Math.max(20, Math.min(38, loom.scale * 0.46)),
          }
        : null,
  };
}

/**
 * Numbers and signs over the beads: places, steps, the jumps between numbers, what a magic mirror
 * swaps, and the dots where a ribbon rolls on unseen. The game and the film share them. They are
 * for the eye only: the page says the same in words.
 */
@Component({
  selector: 'app-weaver-signs',
  imports: [WeaverBead],
  template: `
    @let s = signs();
    @if (s.meeting; as meeting) {
      <span
        class="meeting"
        [style.left.px]="meeting.x"
        [style.top.px]="meeting.y"
        [style.width.px]="meeting.wide"
        [style.height.px]="meeting.high"
      ></span>
    }
    @for (label of s.labels; track $index) {
      <span
        class="place"
        [class.step]="label.step"
        [class.mine]="label.mine"
        [style.left.px]="label.x"
        [style.top.px]="label.y"
        [style.font-size.px]="s.font"
        >{{ label.text }}</span
      >
    }
    @for (jump of s.jumps; track $index) {
      <span
        class="jump"
        [class.told]="jump.text"
        [style.left.px]="jump.x"
        [style.top.px]="jump.y"
        [style.width.px]="jump.wide"
        [style.font-size.px]="s.small"
        ><b>{{ jump.text }}</b></span
      >
    }
    @for (count of s.tally; track $index) {
      <span
        class="tally"
        [style.left.px]="count.x"
        [style.top.px]="count.y"
        [style.font-size.px]="count.font"
        >{{ count.text }}</span
      >
    }
    @if (s.gap; as gap) {
      <span
        class="rolled"
        [style.left.px]="gap.x"
        [style.top.px]="gap.y"
        [style.font-size.px]="s.dots"
        >…</span
      >
    }
    @if (s.question; as ask) {
      <span
        class="asked"
        [style.left.px]="ask.x"
        [style.top.px]="ask.y"
        [style.width.px]="ask.size"
        [style.font-size.px]="ask.size * 0.62"
        >?</span
      >
    }
    @if (s.swap; as swap) {
      <span
        class="swap"
        [style.left.px]="swap.x"
        [style.top.px]="swap.y"
        [style.--size.px]="swap.size"
      >
        <app-weaver-bead [bead]="swap.beads[0]" />
        <svg viewBox="0 0 24 24"><path d="M3 8h16M14 3l5 5-5 5M21 16H5M10 11l-5 5 5 5" /></svg>
        <app-weaver-bead [bead]="swap.beads[1]" />
      </span>
    }
  `,
  styleUrl: './weaver-signs.css',
  host: { 'aria-hidden': 'true' },
})
export class WeaverSigns {
  readonly frame = input.required<WeaverFrame>();
  readonly loom = input.required<Loom>();
  protected readonly signs = computed(() => signsOf(this.frame(), this.loom()));
}
