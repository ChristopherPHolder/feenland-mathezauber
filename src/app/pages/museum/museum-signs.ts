import { Component, computed, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { signOf } from './museum-facts';
import { BOARD_STEP, CHEST_STEP, FLAG_UP } from './museum-boxes';
import type { MuseumFrame, Slot, Who } from './museum-frame';
import { carried, type Carry, type MuseumLayout, postsOf, type Target } from './museum-layout';
import { museumText, type MuseumMessageKey } from './museum-messages';
import type { ThingId } from './museum-things';

/** The biggest letters with which a text fits on a sign: on narrow plinths the words need lines. */
export function fitText(text: string, width: number, height: number, most = 19): number {
  const words = text.split(' ');
  for (let size = most; size > 9; size -= 0.5) {
    const wide = (word: string) => word.length * size * 0.57;
    let lines = 1;
    let line = 0;
    for (const word of words) {
      const next = line ? line + size * 0.3 + wide(word) : wide(word);
      if (line && next > width) {
        lines++;
        line = wide(word);
      } else line = next;
    }
    if (words.every((word) => wide(word) <= width) && lines * size * 1.1 <= height) return size;
  }
  return 9;
}

interface Sign {
  readonly key: string;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly font: number;
  readonly glad: boolean;
  readonly tag: boolean;
  /** Nobody knows yet what belongs here. */
  readonly open?: boolean;
}

/**
 * What lies over the hall, in 3D and flat alike: the signs with the years on the plinths, the gaps in
 * the row, and the ropes. The words are real text, so they stay sharp and grow with the letters.
 */
@Component({
  selector: 'app-museum-signs',
  template: `
    @let at = layout();
    @for (sign of signs(); track sign.key) {
      <span
        class="sign"
        [class.glad]="sign.glad"
        [class.tag]="sign.tag"
        [class.open]="sign.open"
        [style.left.px]="sign.x"
        [style.top.px]="sign.y"
        [style.width.px]="sign.width"
        [style.height.px]="sign.height"
        [style.font-size.px]="sign.font"
        ><span>{{ sign.text }}</span></span
      >
    }
    @if (ends(); as ends) {
      <span class="end" [class.deep]="ends.deep" [style.top.px]="ends.y" [style.left.px]="ends.x">
        <svg viewBox="0 0 24 24"><path d="M14 5l-7 7 7 7M7 12h13" /></svg>{{ t('earlier') }}
      </span>
      <span
        class="end last"
        [class.deep]="ends.deep"
        [style.top.px]="ends.top"
        [style.right.px]="ends.right"
      >
        {{ t('later') }}<svg viewBox="0 0 24 24"><path d="M10 5l7 7-7 7M17 12H4" /></svg>
      </span>
    }
    <svg class="ropes" [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height">
      @for (one of gaps(); track one.n) {
        <g
          class="gap"
          [class.struck]="one.struck"
          [class.over]="one.over"
          [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'"
        >
          <circle [attr.r]="one.r" />
          @if (one.struck) {
            <path class="cross" d="M-7 -7L7 7M7 -7L-7 7" />
          } @else {
            <path class="arrow" d="M0 9V-8M-7 -2L0 -9L7 -2" />
          }
        </g>
      }
      @for (rope of ropes(); track $index) {
        <path class="rope" [class.wrong]="!rope.right" [attr.d]="rope.d" />
        <g
          class="knot"
          [class.wrong]="!rope.right"
          [attr.transform]="'translate(' + rope.x + ' ' + rope.y + ')'"
        >
          <circle r="13" />
          <path [attr.d]="rope.right ? 'M-6 0L-2 5L6 -5' : 'M-5 -5L5 5M5 -5L-5 5'" />
        </g>
      }
      @for (one of shut(); track one.key) {
        <path class="rope wrong" [attr.d]="one.d" />
        <g class="knot wrong" [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'">
          <circle r="11" />
          <path d="M-4 -4L4 4M4 -4L-4 4" />
        </g>
      }
      @for (one of ranks(); track one.key) {
        <g class="rank" [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'">
          <circle r="15" />
          <text y="6">{{ one.rank }}</text>
        </g>
      }
      @if (ring(); as ring) {
        <rect
          class="ring"
          [attr.x]="ring.x"
          [attr.y]="ring.y"
          [attr.width]="ring.w"
          [attr.height]="ring.h"
          rx="14"
        />
      }
    </svg>
  `,
  styleUrl: './museum-signs.css',
  host: { 'aria-hidden': 'true' },
})
export class MuseumSigns {
  readonly frame = input.required<MuseumFrame>();
  readonly layout = input.required<MuseumLayout>();
  /** What the finger with a thing is over right now. */
  readonly over = input<Target | null>(null);
  readonly carry = input<Carry | null>(null);
  private readonly i = inject(LocaleService);

  protected t(key: MuseumMessageKey) {
    return museumText(this.i.locale(), key);
  }
  private textOf(who: Who): string {
    if ('person' in who) return this.t(who.person);
    if ('kid' in who) return `${who.kid}`;
    return 'thing' in who ? this.when(who.thing) : '';
  }
  private when(thing: ThingId): string {
    return signOf(this.i.locale(), thing, (n) => this.i.format(n));
  }

  protected readonly signs = computed((): readonly Sign[] => {
    const { slots, guest, mood } = this.frame();
    const at = this.layout();
    if (mood === 'party' || mood === 'leaves') return [];
    const pitch = at.slots.length > 1 ? Math.abs(at.slots[1]!.x - at.slots[0]!.x) : at.width;
    if (at.fields.length) return [...this.written(slots, at), ...this.tags(guest, at)];
    const all = slots.flatMap(({ key, who, dated, glad, job }, n): Sign[] => {
      if (!dated && !job) return [];
      const { x, y, size } = at.slots[n]!;
      const text = job ? this.t(`job_${job}`) : this.textOf(who);
      const shelf = at.shelved[n]!;
      const width = shelf
        ? Math.min(pitch * 0.97, Math.max(size * 0.9, 62))
        : size * at.broad * 0.9;
      const height = shelf ? 26 : at.plinth - 7;
      const top = shelf ? y - 4 : y + 7;
      return [{ key, text, x, y: top, width, height, font: fitText(text, width - (shelf ? 10 : 6), height), glad, tag: shelf }]; // prettier-ignore
    });
    return [...all, ...this.tags(guest, at)];
  });

  /** In the ground a time on every layer; on the rope what the knots say, and when something was. */
  private written(slots: readonly Slot[], at: MuseumLayout): readonly Sign[] {
    if (at.pit)
      return slots.map(({ key, layer, glad }, n) => {
        const { x, y, w, h } = at.fields[n]!;
        const width = Math.min(118, w * 0.32);
        const height = Math.min(44, h - 8);
        const text = layer ? this.t(layer) : '?';
        return { key, text, x: x + w - width / 2 - 6, y: y + (h - height) / 2, width, height, font: fitText(text, width - 10, height), glad, tag: true, open: !layer }; // prettier-ignore
      });
    const { rope } = this.frame();
    const size = at.slots[0]!.size;
    const flags = postsOf(at).map(({ x, size: step }, n): Sign => {
      const text = rope[n] ? this.knot(rope[n]) : this.t('today');
      const [width, height] = [step * 0.86, size * 0.26];
      const y = at.slots[0]!.y - (size * FLAG_UP) / 4 - height / 2;
      return { key: `flag ${n}`, text, x, y, width, height, font: fitText(text, width - 4, height), glad: false, tag: false }; // prettier-ignore
    });
    return [
      ...flags,
      ...slots.flatMap(({ key, glad, gifts }, n): Sign[] => {
        const thing = gifts.at(-1);
        if (!glad || !thing) return [];
        const { x, y, w } = at.fields[n]!;
        const [text, height] = [this.when(thing), at.plinth - 7];
        return [{ key, text, x: x + w / 2, y: y + at.fields[n]!.h - at.plinth + 7, width: w * 0.97, height, font: fitText(text, w * 0.97 - 10, height), glad, tag: false }]; // prettier-ignore
      }),
    ];
  }
  private knot(year: number): string {
    return year < 0 ? this.i.format(-year) : `${year}`;
  }

  /** What is written on the thing on the trolley, or on every one of them. */
  private tags(guest: MuseumFrame['guest'], at: MuseumLayout): readonly Sign[] {
    if (!guest?.dated) return [];
    const { who } = guest;
    // The dates go along with what a finger carries.
    const carry = this.carry();
    const place = carry?.key === guest.key ? carried(at.guest, carry, 'chest' in who) : at.guest;
    const things = 'chest' in who ? who.chest : 'pair' in who ? who.pair : null;
    if (things) {
      const unit = place.size / 4;
      const [step, up] = 'chest' in who ? [CHEST_STEP, 1.2] : [BOARD_STEP * 2, 1.85];
      return things.map((thing, n) => {
        const text = this.when(thing);
        const [width, height] = [unit * ('chest' in who ? 1.34 : 1.7), unit * 1.05];
        const x = place.x + (n - (things.length - 1) / 2) * step * unit;
        return { key: `${guest.key} ${thing}`, text, x, y: place.y - up * unit, width, height, font: fitText(text, width - 4, height), glad: false, tag: true }; // prettier-ignore
      });
    }
    const text = this.textOf(guest.who);
    const { x, y, size } = place;
    const height = Math.max(24, Math.min(40, size * 0.24));
    const width = Math.min(Math.max(size * 1.1, 96), at.width * 0.5);
    const top = Math.min(at.front - height, 'person' in guest.who ? at.front - height : y - height * 0.3); // prettier-ignore
    return [{ key: guest.key, text, x, y: top, width, height, font: fitText(text, width - 14, height, 23), glad: false, tag: true }]; // prettier-ignore
  }

  /** Which end of the row is the early one. */
  protected readonly ends = computed(() => {
    const { kind, mood } = this.frame();
    if (mood === 'party' || !['gap', 'sort', 'dig', 'rope'].includes(kind)) return null;
    const { floor, height, left, pit, width } = this.layout();
    // In the ground the early end is the deep one.
    if (pit)
      return { deep: true, x: pit.x, y: Math.min(floor + 5, height - 26), top: pit.y - 25, right: width - pit.x - pit.w }; // prettier-ignore
    const y = Math.min(floor + (kind === 'gap' ? 52 : 18), height - 26);
    return { deep: false, x: left + 6, y, top: y, right: 6 };
  });
  protected readonly gaps = computed(() => {
    const over = this.over();
    const { gaps } = this.layout();
    return this.frame().gaps.flatMap(({ n, struck }) => {
      const at = gaps[n];
      if (!at) return [];
      return [{ n, struck, over: over?.on === 'gap' && over.n === n, x: at.x, y: at.y, r: at.size / 2 }]; // prettier-ignore
    });
  });
  protected readonly ropes = computed(() => {
    const { slots, floor } = this.layout();
    const { links, mood } = this.frame();
    if (!links || mood === 'party') return [];
    return links.flatMap((right, n) => {
      const [a, b] = [slots[n], slots[n + 1]];
      if (!a || !b) return [];
      const x = (a.x + b.x) / 2;
      const y = floor + 3;
      return [{ right, x, y: y + 10, d: `M${a.x + 6} ${y - 6}Q${x} ${y + 26} ${b.x - 6} ${y - 6}` }]; // prettier-ignore
    });
  });
  /** A parade: who was called first, second, third. */
  protected readonly ranks = computed(() => {
    const { slots, mood } = this.frame();
    if (mood === 'party' || mood === 'leaves') return [];
    return slots.flatMap(({ key, rank }, n) => {
      const at = this.layout().slots[n];
      if (!rank || !at) return [];
      const half = Math.min(at.size * 0.5, this.layout().width / 2);
      return [{ key, rank, x: at.x + half - 13, y: at.y - at.size * 0.98 + 14 }];
    });
  });
  /** People and things that are ruled out stand behind a rope. */
  protected readonly shut = computed(() => {
    const { slots, mood } = this.frame();
    if (mood === 'party') return [];
    return slots.flatMap(({ key, struck }, n) => {
      const at = this.layout().slots[n];
      if (!struck || !at) return [];
      const field = this.layout().fields[n];
      const half = field ? field.w * 0.46 : at.size * 0.44;
      const x = field ? field.x + field.w / 2 : at.x;
      const y = field && this.layout().pit ? field.y + field.h / 2 - 9 : at.y - at.size * 0.3;
      return [{ key, x, y: y + 9, d: `M${x - half} ${y}Q${x} ${y + 20} ${x + half} ${y}` }]; // prettier-ignore
    });
  });
  protected readonly ring = computed(() => {
    const over = this.over();
    const at = over?.on === 'slot' ? this.layout().slots[over.n] : null;
    if (!at || !over || over.on === 'guest') return null;
    const field = this.layout().fields[over.n];
    if (field) return field;
    const half = at.size * 0.52;
    return { x: at.x - half, y: at.y - at.size * 1.04, w: half * 2, h: at.size * 1.08 };
  });
}
