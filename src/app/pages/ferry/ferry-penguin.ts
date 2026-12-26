import { Component, computed, input } from '@angular/core';
import type { PassengerId } from './ferry-passengers';

/** Scarves, so that a crowd is a crowd of somebodies. */
export const SCARVES = ['#e8556d', '#f2a93b', '#3fae8a', '#8a6be0', '#4f8fe6', '#f07fb0'] as const;
/** Who comes at the last moment is easy to spot. */
export const LATE_SCARF = '#ffe03a';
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
      @case ('firefighter') {
        <svg:path fill="#d8342b" d="M-36 -88Q-30 -120 0 -120Q30 -120 36 -88Q0 -98 -36 -88Z" />
        <svg:path fill="#a81f1c" d="M-4 -124H4V-96H-4Z" />
        <svg:path
          fill="#ffd23f"
          stroke="#b97a00"
          stroke-width="2"
          d="M-10 -112H10V-102Q10 -95 0 -92Q-10 -95 -10 -102Z"
        />
        <svg:path class="line" stroke="#d8342b" d="M34 -26Q50 -30 46 -46T54 -62" />
        <svg:path fill="#ffd23f" d="M48 -62H60L57 -74H51Z" />
      }
      @case ('knight') {
        <svg:path fill="#e8556d" d="M0 -112C-4 -136 22 -142 30 -124C20 -128 12 -122 8 -110Z" />
        <svg:path
          fill="#c3cedd"
          stroke="#7f8da3"
          stroke-width="2"
          d="M-30 -68V-88Q-28 -116 0 -116Q28 -116 30 -88V-68L20 -64V-88H-20V-64Z"
        />
        <svg:path fill="#9fadc2" d="M-24 -94H24V-87H-24Z" />
        <svg:path
          fill="#4f8fe6"
          stroke="#ffffff"
          stroke-width="3"
          d="M28 -50H56V-30Q54 -16 42 -10Q30 -16 28 -30Z"
        />
        <svg:path fill="#ffd23f" d="M40 -46H45V-36H53V-31H45V-18H40V-31H31V-36H40Z" />
      }
      @case ('drummer') {
        <svg:path fill="#c23a6a" d="M-20 -94V-122H20V-94Z" />
        <svg:path fill="#ffd23f" d="M-22 -99H22V-92H-22ZM-20 -122H20V-118H-20Z" />
        <svg:path fill="#ffffff" d="M-5 -122Q-8 -140 0 -142Q8 -140 5 -122Z" />
        <svg:path fill="#e2574c" d="M-24 -36H24V-10Q0 -2 -24 -10Z" />
        <svg:path class="line thin" stroke="#ffd23f" d="M-24 -32L-12 -8L0 -30L12 -8L24 -32" />
        <svg:ellipse
          cx="0"
          cy="-36"
          rx="25"
          ry="7"
          fill="#fff7e6"
          stroke="#b97a00"
          stroke-width="2"
        />
        <svg:path class="line" stroke="#a87b4a" d="M-40 -56L-10 -38M40 -56L10 -38" />
      }
      @case ('postie') {
        <svg:path fill="#ffc531" d="M-27 -94Q-26 -116 0 -116Q26 -116 27 -94Z" />
        <svg:path
          fill="#26304d"
          d="M-27 -98H27V-91H-27ZM-22 -91H22Q12 -84 0 -84Q-12 -84 -22 -91Z"
        />
        <svg:path class="line" stroke="#7a5630" d="M-26 -56L28 -26" />
        <svg:rect
          x="24"
          y="-46"
          width="36"
          height="26"
          rx="3"
          fill="#ffffff"
          stroke="#8b98ad"
          stroke-width="2"
        />
        <svg:path class="line thin" stroke="#8b98ad" d="M25 -44L42 -31L59 -44" />
        <svg:circle cx="42" cy="-31" r="4" fill="#e8556d" />
      }
      @case ('beekeeper') {
        <svg:path fill="#ffffff" fill-opacity="0.4" d="M-34 -94H34L30 -58Q0 -48 -30 -58Z" />
        <svg:path
          class="line thin"
          stroke="#c9b27a"
          d="M-34 -94L-30 -58M34 -94L30 -58M-17 -92V-56M17 -92V-56"
        />
        <svg:ellipse cx="0" cy="-95" rx="40" ry="8" fill="#f3dfa4" />
        <svg:path fill="#f3dfa4" d="M-20 -96Q-20 -118 0 -118Q20 -118 20 -96Z" />
        <svg:path fill="#a87b4a" d="M-20 -102H20V-96H-20Z" />
        <svg:ellipse cx="46" cy="-122" rx="6" ry="9" fill="#d9f3ff" />
        <svg:ellipse cx="46" cy="-112" rx="11" ry="8" fill="#ffd23f" />
        <svg:path class="line thin" stroke="#26304d" d="M42 -119V-105M49 -119V-105" />
      }
      @case ('chick') {
        <svg:path class="line" stroke="#aab4c6" d="M-6 -98L-12 -112M0 -99V-116M6 -98L12 -112" />
        <svg:circle cx="-21" cy="-68" r="6" fill="#f7a8cc" />
        <svg:circle cx="21" cy="-68" r="6" fill="#f7a8cc" />
        <svg:path fill="#fff7e6" stroke="#d9c79c" stroke-width="2" [attr.d]="shell" />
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
  protected readonly coat = computed(() => {
    const who = this.who();
    return who === 'grandma' ? '#5b6787' : who === 'chick' ? '#a7b1c4' : '#35426b';
  });
  /** The chick still sits in the lower half of its egg. */
  protected readonly shell =
    'M-40 -34L-30 -44L-20 -34L-10 -44L0 -34L10 -44L20 -34L30 -44L40 -34Q38 0 0 2Q-38 0 -40 -34Z';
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
