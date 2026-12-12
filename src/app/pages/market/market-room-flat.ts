import { Component, input } from '@angular/core';
import { Avatar, type AvatarSpec } from '@feenland/ui';
import {
  BED_Y,
  BED_Z,
  projectRoom,
  ROOM_ASPECT,
  SHELF_Y,
  SILL_Y,
  TABLE_Y,
  TABLE_Z,
  WALL_Z,
} from './market-room-layout';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

/** Stage units: the SVG is 100 tall and `ROOM_ASPECT` times as wide. */
const W = 100 * ROOM_ASPECT;
const at = (x: number, y: number, z: number) => {
  const point = projectRoom([x, y, z]);
  return { x: point.x * W, y: point.y * 100 };
};

/** A box between two corners seen through the room camera, as SVG rect numbers. */
const box = (a: [number, number, number], b: [number, number, number]) => {
  const p = at(...a);
  const q = at(...b);
  return {
    x: Math.min(p.x, q.x),
    y: Math.min(p.y, q.y),
    width: Math.abs(q.x - p.x),
    height: Math.abs(q.y - p.y),
  };
};

const BACK = -2.15;
const floorLine = at(0, 0, BACK).y;
const windowCentre = at(-1.75, SILL_Y + 0.72, BACK);
const windowRadius = at(-1.75 + 0.66, SILL_Y + 0.72, BACK).x - windowCentre.x;
const table = at(0.78, TABLE_Y, TABLE_Z);
const tableEdge = at(0.78 + 0.74, TABLE_Y, TABLE_Z);
const rug = at(0.55, 0, 1.55);
const rugEdge = at(0.55 + 1.75, 0, 1.55);
const heroFoot = at(0.05, 1.05, 1.2);
const heroTop = at(0.05, 2.0, 1.2);
const hero = { x: heroFoot.x, y: heroTop.y, size: heroFoot.y - heroTop.y };

/** The room's layout, worked out once from the same camera as the 3D world. */
const ROOM = {
  width: W,
  floorLine,
  window: { ...windowCentre, r: windowRadius },
  sill: box([-2.75, SILL_Y, WALL_Z], [-0.75, SILL_Y - 0.09, WALL_Z]),
  bookcase: box([0.3, 3.35, BACK + 0.5], [3.0, 0, BACK + 0.5]),
  shelves: [...SHELF_Y, 1.0].map((y) =>
    box([0.42, y, WALL_Z + 0.25], [2.88, y - 0.08, WALL_Z + 0.25]),
  ),
  bed: box([-2.95, 0.38, BED_Z + 0.6], [-0.45, 0.1, BED_Z + 0.6]),
  quilt: box([-2.2, BED_Y, BED_Z + 0.6], [-0.45, 0.38, BED_Z + 0.6]),
  pillow: at(-2.65, BED_Y, BED_Z),
  headboard: box([-3.0, 1.35, BED_Z], [-2.86, 0, BED_Z]),
  table: { ...table, rx: tableEdge.x - table.x },
  leg: box([0.72, TABLE_Y, TABLE_Z], [0.84, 0, TABLE_Z]),
  rug: { ...rug, rx: rugEdge.x - rug.x },
  /** The hero floats in the open air between the bed and the table, as in the 3D room. */
  hero: hero,
};

/**
 * The hero's room drawn flat, for devices without WebGL and while the 3D room loads. It is a
 * picture only: the treats and their spots are buttons laid over it by the page.
 */
@Component({
  selector: 'app-market-room-flat',
  imports: [AvatarPicturePipe, Avatar],
  template: `<svg [attr.viewBox]="'0 0 ' + room.width + ' 100'" aria-hidden="true">
    <rect class="wall" [attr.width]="room.width" [attr.height]="room.floorLine" />
    <rect
      class="floor"
      [attr.y]="room.floorLine"
      [attr.width]="room.width"
      [attr.height]="100 - room.floorLine"
    />
    <ellipse
      class="rug"
      [attr.cx]="room.rug.x"
      [attr.cy]="room.rug.y"
      [attr.rx]="room.rug.rx"
      ry="5"
    />
    <circle
      class="sky"
      [attr.cx]="room.window.x"
      [attr.cy]="room.window.y"
      [attr.r]="room.window.r"
    />
    <circle
      class="frame"
      [attr.cx]="room.window.x"
      [attr.cy]="room.window.y"
      [attr.r]="room.window.r"
    />
    <rect
      class="wood"
      [attr.x]="room.sill.x"
      [attr.y]="room.sill.y"
      [attr.width]="room.sill.width"
      [attr.height]="room.sill.height + 1"
      rx="0.6"
    />
    <rect
      class="mint"
      [attr.x]="room.bookcase.x"
      [attr.y]="room.bookcase.y"
      [attr.width]="room.bookcase.width"
      [attr.height]="room.bookcase.height"
      rx="1.5"
    />
    @for (shelf of room.shelves; track $index) {
      <rect
        class="mint-deep"
        [attr.x]="shelf.x"
        [attr.y]="shelf.y"
        [attr.width]="shelf.width"
        [attr.height]="shelf.height + 0.8"
        rx="0.4"
      />
    }
    <rect
      class="wood-deep"
      [attr.x]="room.headboard.x"
      [attr.y]="room.headboard.y"
      [attr.width]="room.headboard.width + 1"
      [attr.height]="room.headboard.height"
      rx="1.5"
    />
    <rect
      class="wood"
      [attr.x]="room.bed.x"
      [attr.y]="room.bed.y"
      [attr.width]="room.bed.width"
      [attr.height]="room.bed.height"
      rx="1"
    />
    <rect
      class="quilt"
      [attr.x]="room.quilt.x"
      [attr.y]="room.quilt.y"
      [attr.width]="room.quilt.width"
      [attr.height]="room.quilt.height"
      rx="1.2"
    />
    <ellipse
      class="pillow"
      [attr.cx]="room.pillow.x"
      [attr.cy]="room.pillow.y - 1"
      rx="5"
      ry="2.4"
    />
    <rect
      class="wood"
      [attr.x]="room.leg.x"
      [attr.y]="room.leg.y"
      [attr.width]="room.leg.width"
      [attr.height]="room.leg.height"
    />
    <ellipse
      class="cloth"
      [attr.cx]="room.table.x"
      [attr.cy]="room.table.y"
      [attr.rx]="room.table.rx"
      ry="2.6"
    />
    <foreignObject
      [attr.x]="room.hero.x - room.hero.size / 2"
      [attr.y]="room.hero.y"
      [attr.width]="room.hero.size"
      [attr.height]="room.hero.size"
    >
      <ui-avatar class="hero" [spec]="hero()" [picture]="(hero() | avatarPicture)()" />
    </foreignObject>
  </svg>`,
  styles: `
    :host {
      display: block;
      height: 100%;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .wall {
      fill: #d9a46c;
    }
    .floor {
      fill: #a86d3e;
    }
    .rug {
      fill: #e899b0;
    }
    .sky {
      fill: #a9dcf7;
    }
    .frame {
      fill: none;
      stroke: #6b4226;
      stroke-width: 1.2;
    }
    .wood {
      fill: #c48a52;
    }
    .wood-deep {
      fill: #a8713a;
    }
    .mint {
      fill: #c8eadb;
      stroke: #9fd8c0;
      stroke-width: 1.4;
    }
    .mint-deep {
      fill: #9fd8c0;
    }
    .quilt {
      fill: #f7b6c8;
    }
    .pillow {
      fill: #fffaf0;
    }
    .hero {
      display: block;
      width: 100%;
    }
    .cloth {
      fill: #fff6e6;
      stroke: #f7b6c8;
      stroke-width: 0.6;
    }
  `,
})
export class MarketRoomFlat {
  /** The player's avatar. */
  readonly hero = input.required<AvatarSpec>();
  protected readonly room = ROOM;
}
