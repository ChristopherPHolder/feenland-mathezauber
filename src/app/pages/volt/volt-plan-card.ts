import { Component, computed, input } from '@angular/core';
import { COLOURS } from './volt-frame';
import { batteryAt, footAt, houseOf, lampAt, lampsOf, pathOf, type Plan, type PlanId, PLANS, roomBox, switchAt, switchesOf, wayOf } from './volt-plans'; // prettier-ignore

/** A small plan of a house: its rooms, its lamps and the way the cables run, on blue paper. */
@Component({
  selector: 'app-volt-plan',
  template: `
    @let one = drawn();
    <svg [attr.viewBox]="one.box" aria-hidden="true">
      @for (room of one.rooms; track $index) {
        <rect
          class="room"
          [attr.x]="room.x"
          [attr.y]="room.y"
          [attr.width]="room.w"
          [attr.height]="room.h"
        />
      }
      @for (wire of one.wires; track $index) {
        <path class="wire" [attr.d]="wire.path" [attr.stroke]="wire.color" />
      }
      <g [attr.transform]="'translate(' + one.battery + ')'">
        <rect class="case" x="-7" y="-9.500" width="14" height="19" rx="2.500" />
        <path class="sign" d="M-3-4.500h6M0-7.500v6M-3 4.500h6" />
      </g>
      @for (lamp of one.lamps; track $index) {
        <g [attr.transform]="'translate(' + lamp + ')'">
          <path class="arm" d="M-9 0h18" />
          <circle class="bulb" cy="5.500" r="6" />
        </g>
      }
      @for (posts of one.switches; track $index) {
        <path class="lever" [attr.d]="posts.lever" />
        @for (post of posts.at; track $index) {
          <circle class="post" [attr.cx]="post[0]" [attr.cy]="post[1]" r="2.600" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
      min-height: 0;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .room {
      fill: #2f4f96;
      stroke: #cfe0ff;
      stroke-width: 1.2;
    }
    .wire {
      fill: none;
      stroke-width: 3;
      stroke-linecap: round;
    }
    .case {
      fill: #fff;
      stroke: #14254f;
      stroke-width: 1;
    }
    .sign {
      fill: none;
      stroke: #14254f;
      stroke-width: 2.2;
    }
    .arm {
      stroke: #ffcf70;
      stroke-width: 2;
    }
    .bulb {
      fill: #ffe14d;
      stroke: #14254f;
      stroke-width: 1;
    }
    .lever {
      stroke: #fff;
      stroke-width: 3;
    }
    .post {
      fill: #ffcf70;
      stroke: #14254f;
      stroke-width: 0.8;
    }
  `,
})
export class VoltPlanCard {
  readonly plan = input.required<PlanId>();
  protected readonly drawn = computed(() => {
    const plan: Plan = PLANS[this.plan()];
    const house = houseOf(plan.rooms);
    const { width, top, bottom } = house;
    const cellar = { x: 0, y: roomBox(house, 1).h, w: width, h: bottom - roomBox(house, 1).h };
    return {
      box: `-1 ${top - 1} ${width + 2} ${bottom - top + 2}`,
      rooms: [...lampsOf(plan).map((n) => roomBox(house, n)), cellar],
      wires: plan.cables.map((cable, n) => ({
        path: pathOf(wayOf(plan, cable), 3),
        color: COLOURS[n % COLOURS.length]!,
      })),
      battery: batteryAt(house).join(' '),
      lamps: lampsOf(plan).map((n) => lampAt(house, n).join(' ')),
      switches: switchesOf(plan).map((n) => {
        const at = ['a', 'b'].map((side) => footAt(house, plan.spots, `s${n}${side}`));
        const [x, y] = switchAt(house, plan.spots[n - 1]!).at;
        return { at, lever: `M${at[0]!.join(' ')}L${x} ${y}L${at[1]!.join(' ')}` };
      }),
    };
  });
}
