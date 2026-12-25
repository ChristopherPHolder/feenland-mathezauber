import { Component, computed, input } from '@angular/core';
import type { PassengerId } from './ferry-passengers';

/** Scarves, so that a crowd is a crowd of somebodies. */
export const SCARVES = ['#e8556d', '#f2a93b', '#3fae8a', '#8a6be0', '#4f8fe6', '#f07fb0'] as const;
export const scarfOf = (index: number): string => SCARVES[(index * 7 + 2) % SCARVES.length]!;

/** One penguin, 100 units tall, its feet at 0, 0. Special ones bring what they are known by. */
@Component({
  selector: 'g[appFerryPenguin]',
  template: `
    @if (who() === 'gardener') {
      <svg:path class="line" stroke="#4c8a3f" d="M32 -30C44 -44 40 -58 46 -70" />
      <svg:circle cx="47" cy="-74" r="10" fill="#f07fb0" />
      <svg:circle cx="47" cy="-74" r="4" fill="#ffd23f" />
    }
    <svg:ellipse cx="-13" cy="-3" rx="12" ry="5" fill="#f2962e" />
    <svg:ellipse cx="13" cy="-3" rx="12" ry="5" fill="#f2962e" />
    <svg:path
      [attr.fill]="coat()"
      d="M0 -100C24 -100 31 -82 30 -64C40 -50 40 -4 0 -3C-40 -4 -40 -50 -30 -64C-31 -82 -24 -100 0 -100Z"
    />
    <svg:path
      [attr.fill]="coat()"
      d="M-30 -58C-46 -46 -46 -30 -42 -20C-34 -26 -30 -36 -29 -46ZM30 -58C46 -46 46 -30 42 -20C34 -26 30 -36 29 -46Z"
    />
    <svg:path fill="#ffffff" d="M0 -56C26 -56 28 -8 0 -7C-28 -8 -26 -56 0 -56Z" />
    <svg:path
      fill="#ffffff"
      d="M0 -82C6 -94 24 -92 23 -76C22 -64 10 -62 0 -62C-10 -62 -22 -64 -23 -76C-24 -92 -6 -94 0 -82Z"
    />
    @if (asleep()) {
      <svg:path
        class="line thin"
        stroke="#26304d"
        d="M-16 -76Q-11 -71 -6 -76M6 -76Q11 -71 16 -76"
      />
    } @else {
      <svg:circle cx="-10" cy="-78" r="4" fill="#26304d" />
      <svg:circle cx="10" cy="-78" r="4" fill="#26304d" />
    }
    <svg:path fill="#f2962e" d="M-7 -72H7L0 -63Z" />
    <svg:path [attr.fill]="scarf()" d="M-29 -62Q0 -50 29 -62L30 -54Q0 -41 -30 -54Z" />
    <svg:path [attr.fill]="scarf()" d="M12 -50L24 -53L27 -33L15 -31Z" />
    @switch (who()) {
      @case ('captain') {
        <svg:path fill="#ffffff" d="M-26 -94Q-30 -112 0 -113Q30 -112 26 -94Z" />
        <svg:path fill="#2b3d7a" d="M-26 -99H26V-92H-26Z" />
        <svg:path fill="#1c2750" d="M-20 -92H20Q12 -85 0 -85Q-12 -85 -20 -92Z" />
        <svg:circle cx="0" cy="-103" r="4.5" fill="#ffd23f" />
      }
      @case ('cook') {
        <svg:path
          fill="#ffffff"
          stroke="#b8c6da"
          stroke-width="2"
          d="M-20 -94V-106C-36 -108 -30 -128 -14 -124C-8 -134 8 -134 14 -124C30 -128 36 -108 20 -106V-94Z"
        />
      }
      @case ('artist') {
        <svg:ellipse
          cx="-4"
          cy="-98"
          rx="27"
          ry="10"
          fill="#c23a6a"
          transform="rotate(-10 -4 -98)"
        />
        <svg:circle cx="-2" cy="-109" r="4" fill="#c23a6a" />
        <svg:ellipse cx="42" cy="-30" rx="15" ry="11" fill="#d9a86c" />
        <svg:circle cx="36" cy="-33" r="3" fill="#e8556d" />
        <svg:circle cx="43" cy="-36" r="3" fill="#4f8fe6" />
        <svg:circle cx="49" cy="-30" r="3" fill="#ffd23f" />
      }
      @case ('diver') {
        <svg:path fill="#2a8fb0" d="M-28 -87H28V-68H-28Z" />
        <svg:rect x="-22" y="-86" width="20" height="16" rx="6" fill="#bfeeff" />
        <svg:rect x="2" y="-86" width="20" height="16" rx="6" fill="#bfeeff" />
        <svg:path class="line" stroke="#f2a93b" d="M31 -72V-104" />
      }
      @case ('sleeper') {
        <svg:path fill="#8a6be0" d="M-27 -90Q-18 -122 14 -116Q40 -110 38 -84Q26 -96 26 -90Z" />
        <svg:path fill="#e4dbff" d="M-28 -94H27V-86H-28Z" />
        <svg:circle cx="38" cy="-82" r="7" fill="#ffffff" />
      }
      @case ('gardener') {
        <svg:ellipse cx="0" cy="-93" rx="36" ry="8" fill="#e8c46a" />
        <svg:path fill="#e8c46a" d="M-20 -94Q-20 -115 0 -115Q20 -115 20 -94Z" />
        <svg:path fill="#4c8a3f" d="M-20 -100H20V-94H-20Z" />
      }
      @case ('wizard') {
        <svg:path fill="#4a3fa8" d="M-30 -92Q0 -84 30 -92L6 -142Z" />
        <svg:path
          fill="#ffd23f"
          d="M4 -118l3 6 6 1-5 4 1 7-5-4-6 3 2-6-4-5 6 0zM-10 -98l2 4 4 0-3 3 1 4-4-2-4 2 1-4-3-3 4 0z"
        />
      }
      @case ('queen') {
        <svg:path
          fill="#ffd23f"
          stroke="#b97a00"
          stroke-width="2"
          d="M-22 -92L-26 -118L-12 -106L0 -124L12 -106L26 -118L22 -92Z"
        />
        <svg:circle cx="0" cy="-101" r="4" fill="#e8556d" />
      }
      @case ('pirate') {
        <svg:path fill="#2a2438" d="M-36 -92Q-30 -116 0 -118Q30 -116 36 -92Q0 -104 -36 -92Z" />
        <svg:path fill="#ffffff" d="M-5 -110H5V-104H-5ZM-8 -102L8 -99L8 -102L-8 -99Z" />
        <svg:circle cx="10" cy="-78" r="8" fill="#2a2438" />
        <svg:path class="line thin" stroke="#2a2438" d="M-24 -92L18 -72" />
      }
      @case ('astronaut') {
        <svg:circle cx="0" cy="-80" r="37" fill="#cfeaff" fill-opacity="0.55" />
        <svg:circle class="line" cx="0" cy="-80" r="37" stroke="#ffffff" />
        <svg:path class="line" stroke="#c4d2e4" d="M-26 -52Q0 -36 26 -52" />
        <svg:path class="line thin" stroke="#ffffff" d="M-22 -96Q-16 -106 -6 -108" />
      }
      @case ('dancer') {
        <svg:path fill="#f7a8cc" d="M-28 -40Q-58 -26 -46 -16Q0 -2 46 -16Q58 -26 28 -40Z" />
        <svg:path fill="#e8556d" d="M-3 -104L-20 -114V-96ZM3 -104L20 -114V-96Z" />
        <svg:circle cx="0" cy="-104" r="5" fill="#c23a6a" />
      }
      @case ('skier') {
        <svg:path fill="#e8556d" d="M-28 -92Q-26 -118 0 -118Q26 -118 28 -92Z" />
        <svg:path fill="#ffffff" d="M-30 -97H30V-89H-30Z" />
        <svg:circle cx="0" cy="-121" r="8" fill="#ffffff" />
        <svg:path class="line" stroke="#4f8fe6" d="M-34 0H36M42 -4V-62" />
      }
      @case ('detective') {
        <svg:path fill="#a87b4a" d="M-34 -90Q-26 -118 0 -118Q26 -118 34 -90Q0 -98 -34 -90Z" />
        <svg:path fill="#7a5630" d="M-26 -100H26V-94H-26Z" />
        <svg:circle class="line" cx="40" cy="-42" r="11" stroke="#7a5630" />
        <svg:path class="line" stroke="#7a5630" d="M33 -33L25 -23" />
      }
      @case ('grandma') {
        <svg:circle cx="0" cy="-107" r="13" fill="#dfe5ee" />
        <svg:path
          fill="#dfe5ee"
          d="M-27 -84Q-26 -104 0 -104Q26 -104 27 -84Q12 -97 0 -96Q-12 -97 -27 -84Z"
        />
        <svg:circle class="line thin" cx="-10" cy="-78" r="9" stroke="#8a4a6b" />
        <svg:circle class="line thin" cx="10" cy="-78" r="9" stroke="#8a4a6b" />
      }
    }
  `,
  styles: `
    .line {
      fill: none;
      stroke-width: 5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .thin {
      stroke-width: 3;
    }
  `,
})
export class FerryPenguin {
  readonly who = input<PassengerId | null>(null);
  readonly scarf = input<string>(SCARVES[0]);
  protected readonly asleep = computed(() => this.who() === 'sleeper');
  protected readonly coat = computed(() => (this.who() === 'grandma' ? '#5b6787' : '#35426b'));
}

/** A page of the album: the passenger on its floe, or an empty floe with the level's number. */
@Component({
  selector: 'app-ferry-portrait',
  imports: [FerryPenguin],
  template: `<svg viewBox="-64 -150 128 170" aria-hidden="true">
    <ellipse cx="0" cy="4" rx="54" ry="13" fill="#b9e2f5" />
    <ellipse cx="0" cy="0" rx="54" ry="13" fill="#ffffff" />
    @if (who(); as who) {
      <g appFerryPenguin [who]="who" [scarf]="scarf()" />
    }
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class FerryPortrait {
  readonly who = input<PassengerId | null>(null);
  readonly at = input(0);
  protected readonly scarf = computed(() => scarfOf(this.at()));
}
