import { Component, computed, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { whenOf } from './museum-facts';
import type { MuseumFrame, Who } from './museum-frame';
import type { MuseumLayout, Target } from './museum-layout';
import { museumText, type MuseumMessageKey } from './museum-messages';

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
        [style.left.px]="sign.x"
        [style.top.px]="sign.y"
        [style.width.px]="sign.width"
        [style.height.px]="sign.height"
        [style.font-size.px]="sign.font"
        ><span>{{ sign.text }}</span></span
      >
    }
    @if (ends(); as ends) {
      <span class="end" [style.top.px]="ends.y" [style.left.px]="ends.x">
        <svg viewBox="0 0 24 24"><path d="M14 5l-7 7 7 7M7 12h13" /></svg>{{ t('earlier') }}
      </span>
      <span class="end last" [style.top.px]="ends.y">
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
  private readonly i = inject(LocaleService);

  protected t(key: MuseumMessageKey) {
    return museumText(this.i.locale(), key);
  }
  private textOf(who: Who): string {
    if ('person' in who) return this.t(who.person);
    if ('kid' in who) return `${who.kid}`;
    return whenOf(this.i.locale(), who.thing, (n) => this.i.format(n));
  }

  protected readonly signs = computed((): readonly Sign[] => {
    const { slots, guest, mood } = this.frame();
    const at = this.layout();
    if (mood === 'party' || mood === 'leaves') return [];
    const pitch = at.slots.length > 1 ? Math.abs(at.slots[1]!.x - at.slots[0]!.x) : at.width;
    const all = slots.flatMap(({ key, who, dated, glad }, n): Sign[] => {
      if (!dated) return [];
      const { x, y, size } = at.slots[n]!;
      const text = this.textOf(who);
      const width = Math.min(pitch * 0.97, Math.max(size * 0.9, 62));
      const shelf = at.shelved[n]!;
      const height = shelf ? 26 : at.plinth - 7;
      const top = shelf ? y - 4 : y + 7;
      return [{ key, text, x, y: top, width, height, font: fitText(text, width - 6, height), glad, tag: false }]; // prettier-ignore
    });
    if (!guest?.dated) return all;
    const text = this.textOf(guest.who);
    const { x, y, size } = at.guest;
    const height = Math.max(24, Math.min(40, size * 0.24));
    const width = Math.min(Math.max(size * 1.1, 96), at.width * 0.5);
    const top = Math.min(at.front - height, 'person' in guest.who ? at.front - height : y - height * 0.3); // prettier-ignore
    return [...all, { key: guest.key, text, x, y: top, width, height, font: fitText(text, width - 14, height, 23), glad: false, tag: true }]; // prettier-ignore
  });

  /** Which end of the row is the early one. */
  protected readonly ends = computed(() => {
    const { kind, mood } = this.frame();
    if (mood === 'party' || (kind !== 'gap' && kind !== 'sort')) return null;
    const { floor, height, left } = this.layout();
    return { x: left + 6, y: Math.min(floor + (kind === 'gap' ? 52 : 18), height - 26) };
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
  /** People and things that are ruled out stand behind a rope. */
  protected readonly shut = computed(() => {
    const { slots, mood } = this.frame();
    if (mood === 'party') return [];
    return slots.flatMap(({ key, struck }, n) => {
      const at = this.layout().slots[n];
      if (!struck || !at) return [];
      const half = at.size * 0.44;
      const y = at.y - at.size * 0.3;
      return [{ key, x: at.x, y: y + 9, d: `M${at.x - half} ${y}Q${at.x} ${y + 20} ${at.x + half} ${y}` }]; // prettier-ignore
    });
  });
  protected readonly ring = computed(() => {
    const over = this.over();
    const at = over?.on === 'slot' ? this.layout().slots[over.n] : null;
    if (!at) return null;
    const half = at.size * 0.52;
    return { x: at.x - half, y: at.y - at.size * 1.04, w: half * 2, h: at.size * 1.08 };
  });
}
