import {
  BufferAttribute,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  smooth,
  Spring,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { GAGS, thingArt } from './calendar-art';
import { type Season, SEASONS, seasonOf } from './calendar-dates';
import { buildTree, buildVisitor, floats, Tilo, type TreeKind } from './calendar-folk';
import type { CalendarFrame } from './calendar-frame';
import { bubbleAt, CalendarNight } from './calendar-night';
import { type Box, layoutFor, type SceneLayout, SIGN_SHARE, type Stand } from './calendar-layout';
import {
  INK,
  lookOf,
  MILD,
  NO_HEAD,
  SEASON_LOOKS,
  SEASON_THINGS,
  type SeasonLook,
  toneOf,
  HEAD_COLORS,
  WEEKDAY_COLORS,
} from './calendar-look';
import {
  block,
  buildBulbs,
  buildCasing,
  buildCross,
  buildCushion,
  buildDoor,
  buildGarland,
  buildGoldFrame,
  buildHouse,
  buildLegs,
  buildPuff,
  buildShutter,
  buildTuft,
  buildWheel,
  Prints,
} from './calendar-models';
import { type Answer, type Visitor, VISITORS } from './calendar-tasks';

const FOV = 24;
/** The picture is always ten units high; how wide it is depends on the screen. */
const HIGH = 10;
const DISTANCE = HIGH / 2 / Math.tan((FOV / 2) * (Math.PI / 180));
/** How long a hop on the way to the answer takes, and when the first one starts. */
export const HOP = { first: 0.35, each: 0.26 } as const;
const CONFETTI = ['#ff6f91', '#ffd35c', '#6fc3e8', '#8fd46b', '#b98be0', '#ff9f4a'] as const;
const TREES: Readonly<Record<Season, TreeKind>> = {
  spring: 'blossom',
  summer: 'green',
  autumn: 'gold',
  winter: 'snow',
};
/** How far a door swings, in turns of a radian. */
const WIDE = 1.95;

/** One thing that opens: a door on one hinge, or a window's two shutters. */
interface Opening {
  readonly key: Answer;
  readonly root: Group;
  readonly leaves: readonly { readonly hinge: Group; readonly side: -1 | 1 }[];
  readonly swing: Spring;
  /** Middle and size of the opening in the world. */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Its place in the wave in which a new board is set up. */
  readonly wave: number;
  readonly inside: Mesh;
}

/**
 * The Calendar House in 3D: the wheel of the week, the house with a window for each month, and
 * the page of a month as a wall of little doors. It is seen straight from the front, so every
 * door is exactly where `calendar-layout` puts the page's button for it.
 *
 * It only draws the frame the game gives it.
 */
export class CalendarWorld extends Stage implements StateWorld<CalendarFrame> {
  private readonly kit = new Kit();
  private readonly prints = new Prints();
  private readonly board = new Group();
  private readonly land = new Group();
  private readonly sky: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly tilo: Tilo;
  private readonly hostSpot = new Group();
  private readonly guestSpot = new Group();
  private readonly crowd = new Group();
  private readonly gag: Mesh;
  private readonly prize: Mesh;
  private readonly fx = new ParticleSystem({ capacity: 520 });
  private readonly night: CalendarNight;
  private sleptAt = -100;
  private readonly guests = new Map<Visitor, Mesh>();

  private place?: SceneLayout;
  private frame?: CalendarFrame;
  private openings = new Map<Answer, Opening>();
  private bulbs?: { plain: Mesh; lit: Mesh };
  private built = '';
  private dressed = '';
  private task = -1;
  private bornAt = 0;
  private wonAt = -100;
  private slipAt = -100;
  private hopped = 0;
  private drift = 0;
  private snore = 0;
  private doze = 0;
  private readonly cheers = new EventCounter();
  private readonly slips = new EventCounter();
  private readonly tint = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: FOV,
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      background: '#bfe6f7',
    });
    const { scene, kit } = this;
    this.sun.color.set('#fff2d8');
    this.sun.intensity = 2.3;
    this.sun.position.set(-6, 15, 15);
    this.sun.target.position.set(0, 4, 0);
    scene.add(this.sun.target);
    const { shadow } = this.sun;
    shadow.camera.left = -12;
    shadow.camera.right = 12;
    shadow.camera.top = 9;
    shadow.camera.bottom = -9;
    shadow.camera.near = 4;
    shadow.camera.far = 42;
    shadow.mapSize.set(2048, 2048);
    shadow.bias = -0.0006;
    shadow.normalBias = 0.03;
    this.fill.intensity = 0.8;
    // A soft light from the right, so the sides away from the sun keep their colour.
    const side = new DirectionalLight('#dbe8ff', 0.7);
    side.position.set(9, 5, 10);
    scene.add(side);
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    studio.dispose();

    const plane = new PlaneGeometry(1, 1, 1, 6);
    plane.setAttribute(
      'color',
      new BufferAttribute(new Float32Array(plane.getAttribute('position').count * 3), 3),
    );
    this.sky = new Mesh(
      plane,
      new MeshBasicMaterial({ vertexColors: true, toneMapped: false, depthWrite: false }),
    );
    this.sky.position.set(0, 9, -26);
    this.sky.scale.set(130, 34, 1);

    this.tilo = new Tilo(kit);
    this.night = new CalendarNight(kit, scene, this.sun, this.fill, this.sky.material, this.fx);
    this.tilo.head.add(this.night.bubble);
    this.hostSpot.add(this.tilo.root);
    for (const who of VISITORS) this.guests.set(who, buildVisitor(kit, who));
    for (const who of VISITORS) this.crowd.add(buildVisitor(kit, who));
    this.gag = new Mesh(kit.plane, this.prints.of('gag-0', GAGS[0]!));
    this.prize = new Mesh(kit.plane, this.prints.of('present', thingArt(null)));
    this.gag.visible = this.prize.visible = this.crowd.visible = false;
    this.gag.renderOrder = 4;
    this.prize.renderOrder = 5;
    scene.add(
      this.sky,
      this.night.root,
      this.land,
      this.board,
      this.hostSpot,
      this.guestSpot,
      this.crowd,
      this.gag,
      this.prize,
      this.fx,
    );
  }

  setState(frame: CalendarFrame) {
    const fresh = frame.task !== this.task;
    this.frame = frame;
    if (fresh) {
      this.task = frame.task;
      this.bornAt = this.elapsed;
      this.wonAt = this.slipAt = -100;
      this.hopped = 0;
      this.openings.clear();
      this.night.settle();
      this.guestSpot.clear();
      this.guestSpot.add(this.guests.get(frame.visitor)!);
    }
    this.build(fresh);
    if (frame.slip) {
      const gag = frame.slip.gag % GAGS.length;
      this.gag.material = this.prints.of(`gag-${gag}`, GAGS[gag]!);
    }
    if (frame.thing !== undefined) {
      const { thing } = frame;
      this.prize.material = this.prints.of(
        thing ? `thing-${thing.month}-${thing.nr}` : 'present',
        thingArt(thing),
      );
    }
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    this.camera.position.set(0, HIGH / 2, DISTANCE);
    this.camera.lookAt(0, HIGH / 2, 0);
    this.build(false);
  }

  // ---- From pixels to the world ----------------------------------------------------------------

  private get unit() {
    return this.height / HIGH;
  }
  private x(px: number) {
    return (px - this.width / 2) / this.unit;
  }
  private y(px: number) {
    return (this.height - px) / this.unit;
  }
  /** Somebody whose feet are at a point of the picture stands this far in front of the house. */
  private stand(spot: Group, { x, y, size }: Stand, ground: number, lift?: number) {
    const feet = this.y(y);
    const middle = HIGH / 2;
    const z =
      lift ?? Math.min(9, Math.max(0.35, DISTANCE * (1 - (middle - ground) / (middle - feet))));
    const near = (DISTANCE - z) / DISTANCE;
    spot.position.set(this.x(x) * near, lift === undefined ? ground : feet, z);
    spot.scale.setScalar((size / this.unit) * near);
  }

  // ---- Setting up a board -------------------------------------------------------------------------

  private build(fresh: boolean) {
    const { frame } = this;
    if (!frame || this.width < 8 || this.height < 8) return;
    const { page, signs, start, end, asked, today } = frame;
    const key = JSON.stringify([
      this.width,
      this.height,
      frame.task,
      frame.timed,
      page?.turn,
      signs,
      start,
      end,
      asked,
      today,
    ]);
    if (key === this.built && !fresh) return;
    this.built = key;
    const place = layoutFor(frame.board, page, this.width, this.height, frame.timed);
    this.place = place;
    const was = new Map([...this.openings].map(([answer, one]) => [answer, one.swing.value]));
    this.openings.clear();
    this.board.clear();
    this.bulbs = undefined;
    const ground = this.y(place.ground);
    if (frame.board === 'wheel') this.buildWheel(place, frame);
    else if (frame.board === 'house') this.buildHouse(place, frame);
    else this.buildPage(place, frame);
    for (const [answer, value] of was) this.openings.get(answer)?.swing.snap(value);
    this.dress(frame.board === 'page' ? lookOf(frame.month) : MILD, ground);
    this.stand(this.hostSpot, place.host, ground, frame.board === 'wheel' ? 0.42 : undefined);
    this.stand(this.guestSpot, place.guest, ground);
    this.arrangeCrowd(place, ground);
  }

  private text(key: string, text: string, ink: string, width: number, height: number): Mesh {
    const long = Math.min(1024, Math.max(128, Math.round((128 * width) / height)));
    const mesh = new Mesh(
      this.kit.plane,
      this.kit.label(`${key}|${ink}|${long}|${text}`, text, { ink, width: long, height: 128 }),
    );
    mesh.scale.set((height * long) / 128, height, 1);
    return mesh;
  }

  /** An opening in the wall over the box, with what is behind it; its leaves come from `hang`. */
  private opening(
    key: Answer,
    box: Box,
    wave: number,
    hang: (root: Group, w: number, h: number) => Opening['leaves'],
  ): Opening {
    const [w, h] = [box.w / this.unit, box.h / this.unit];
    const [x, y] = [this.x(box.x + box.w / 2), this.y(box.y + box.h / 2)];
    const root = new Group();
    root.position.set(x, y, 0);
    const inside = new Mesh(this.kit.plane, this.kit.mat('#5b3b26'));
    // In front of the dark back of a window's casing.
    inside.position.z = 0.055;
    inside.scale.set(w * 0.96, h * 0.96, 1);
    inside.visible = false;
    root.add(inside);
    const one: Opening = {
      key,
      root,
      leaves: hang(root, w, h),
      swing: new Spring(0, { frequency: 1.7, damping: 0.42 }),
      x,
      y,
      w,
      h,
      wave,
      inside,
    };
    this.openings.set(key, one);
    this.board.add(root);
    return one;
  }

  /** A door of this colour with something written on it, hinged on its left. */
  private hangDoor(root: Group, w: number, h: number, color: string, label: Mesh | null) {
    const hinge = new Group();
    hinge.position.set(-w / 2, 0, 0.035);
    const door = buildDoor(this.kit, color);
    door.scale.set(w, h, Math.min(w, h));
    hinge.add(door);
    if (label) {
      label.position.set(w / 2, 0, Math.min(w, h) * 0.118);
      hinge.add(label);
    }
    root.add(hinge);
    return hinge;
  }

  private gold(root: Group, w: number, h: number) {
    const frame = buildGoldFrame(this.kit);
    frame.scale.set(w * 0.96, h * 0.96, Math.min(w, h));
    root.add(frame);
  }

  private buildPage(place: SceneLayout, frame: CalendarFrame) {
    const { kit, unit } = this;
    const { wall, title, foot, heads, doors, cells } = place;
    const look = lookOf(frame.month);
    const page = frame.page!;
    const [w, h] = [wall.w / unit, wall.h / unit];
    const [x, y] = [this.x(wall.x + wall.w / 2), this.y(wall.y + wall.h / 2)];
    this.board.add(block(kit, look.wall, [x, y, -0.3], [w * 0.995, h * 0.995, 0.6]));
    const edge = (heads[0]!.x - wall.x) / unit;
    for (const side of [-1, 1]) {
      this.board.add(
        block(kit, look.frame, [x + side * (w / 2 - edge * 0.36), y, -0.02], [edge * 0.8, h, 0.5]),
        block(kit, look.frame, [x, y + side * (h / 2 - edge * 0.36), -0.02], [w, edge * 0.8, 0.5]),
      );
    }
    const garland = buildGarland(kit, seasonOf(page.month));
    garland.scale.set(w * 1.01, w * 0.62, Math.min(w, 6));
    garland.position.set(x, y + h / 2 - 0.02, 0.2);
    this.board.add(garland);

    const sign = (box: Box, text: string, color: string) => {
      const [sw, sh] = [box.w / unit, box.h / unit];
      const at = [this.x(box.x + box.w / 2), this.y(box.y + box.h / 2)] as const;
      const plate = Math.min(sw * 0.96, Math.max(sh * 5.4, text.length * sh * 0.5));
      this.board.add(block(kit, color, [at[0], at[1], 0.06], [plate, sh * 0.82, 0.12]));
      const label = this.text('sign', text, INK, plate * 0.95, sh * 1.04);
      label.position.set(at[0], at[1], 0.135);
      this.board.add(label);
      for (const side of [-1, 1])
        this.board.add(
          kit.blob(
            kit.mat('#ffc93c'),
            0.06,
            0.06,
            0.05,
            at[0] + side * (plate / 2 - 0.12),
            at[1],
            0.13,
          ),
        );
    };
    if (title) sign(title, frame.signs.page || '?', '#fffaf0');
    if (title && !frame.signs.page) {
      // Without its name the page has the picture of its season on either side.
      const season = seasonOf(page.month);
      const print = this.prints.of(`season-${season}`, thingArt(SEASON_THINGS[season]));
      const size = (title.h / unit) * 1.15;
      for (const side of [-1, 1]) {
        const picture = new Mesh(kit.plane, print);
        picture.position.set(
          this.x(title.x + title.w / 2) + side * size * 1.4,
          this.y(title.y + title.h / 2),
          0.16,
        );
        picture.scale.setScalar(size);
        this.board.add(picture);
      }
    }
    if (foot) sign(foot, frame.signs.next, '#ece2fb');

    heads.forEach((box, index) => {
      const [hw, hh] = [box.w / unit, box.h / unit];
      const root = new Group();
      root.position.set(this.x(box.x + box.w / 2), this.y(box.y + box.h / 2), 0);
      const name = frame.signs.short[index]!;
      root.add(
        block(kit, name ? HEAD_COLORS[index]! : NO_HEAD, [0, 0, 0.07], [hw, hh * 0.94, 0.16]),
      );
      const label = this.text(
        'head',
        name || '?',
        '#ffffff',
        hw,
        // All seven the same size, however wide their letters are.
        Math.min(hh * 1.18, hw * 0.62),
      );
      label.position.z = 0.156;
      root.add(label);
      const key: Answer = `w${index + 1}`;
      this.board.add(root);
      const inside = new Mesh(kit.plane, kit.mat('#ffc21a'));
      inside.visible = false;
      this.openings.set(key, {
        key,
        root,
        leaves: [],
        swing: new Spring(0, { frequency: 1.7, damping: 0.42 }),
        x: root.position.x,
        y: root.position.y,
        w: hw,
        h: hh,
        wave: index * 0.5,
        inside,
      });
    });

    for (const { answer, column, row, next, date } of doors) {
      const box = cells.get(answer)!;
      const blank = page.blank.includes(answer);
      this.opening(answer, box, column + row, (root, dw, dh) => {
        const color = next
          ? (['#c9b8ec', '#b9cdf2', '#e3bfe6'] as const)[toneOf(column, row)]!
          : look.doors[toneOf(column, row)];
        const size = Math.min(dw, dh);
        const label = blank
          ? buildPuff(kit, look.puff)
          : this.text('day', `${date.day}`, INK, size * 0.98, size * 0.98);
        const hinge = this.hangDoor(root, dw, dh, color, label);
        if (blank) label.scale.setScalar(size);
        if (answer === frame.start || answer === frame.end) {
          const end = answer === frame.end;
          const pin = new Mesh(
            kit.plane,
            end ? this.prints.of('present', thingArt(null)) : this.prints.of('gag-3', GAGS[3]!),
          );
          pin.scale.setScalar(size * 0.5);
          pin.position.set(dw * 0.2, dh * 0.37, size * 0.17);
          hinge.add(pin);
          this.gold(root, dw, dh);
        }
        return [{ hinge, side: -1 }];
      });
    }
  }

  private buildHouse(place: SceneLayout, frame: CalendarFrame) {
    const { kit, unit } = this;
    const { wall, cells, roof } = place;
    const boxes = [...cells.values()];
    const rows = [...new Set(boxes.map(({ y }) => Math.round(y * 10) / 10))];
    const cellHigh = boxes[0]!.h;
    const pitch = rows[1]! - rows[0]!;
    this.board.add(
      buildHouse(kit, {
        x: this.x(wall.x + wall.w / 2),
        bottom: this.y(wall.y + wall.h),
        top: this.y(wall.y),
        width: wall.w / unit,
        roof: (roof - 8) / unit,
        beams: rows.slice(1).map((y) => this.y(y - (pitch - cellHigh) / 2)),
      }),
    );
    const columns = boxes.filter(({ y }) => Math.abs(y - boxes[0]!.y) < 1).length;
    [...cells].forEach(([answer, cell], index) => {
      const [column, row] = [index % columns, Math.floor(index / columns)];
      const sign = cell.h * SIGN_SHARE;
      const window: Box = {
        x: cell.x + cell.w * 0.06,
        y: cell.y + cell.h * 0.03,
        w: cell.w * 0.88,
        h: cell.h - sign - cell.h * 0.07,
      };
      this.opening(answer, window, column + row, (root, w, h) => {
        const casing = buildCasing(kit);
        casing.scale.set(w, h, Math.min(1, h));
        root.add(casing);
        const color = MILD.doors[toneOf(column, row)]!;
        const leaves = ([-1, 1] as const).map((side) => {
          const hinge = new Group();
          hinge.position.set((side * w) / 2, 0, 0.05);
          const shutter = buildShutter(kit, color, side);
          shutter.scale.set(w, h, Math.min(1, h));
          hinge.add(shutter);
          root.add(hinge);
          return { hinge, side };
        });
        if (frame.asked === answer) {
          this.gold(root, w * 1.04, h * 1.06);
          const label = this.text('ask', '?', INK, h, h * 1.05);
          label.position.z = 0.22;
          label.userData['ask'] = true;
          root.add(label);
        }
        const text = frame.signs.months[index]!;
        const [pw, ph] = [(cell.w / unit) * 0.98, (sign / unit) * 0.86];
        const py = -h / 2 - (cell.h * 0.045 + sign * 0.46) / unit;
        root.add(block(kit, text ? '#fffaf0' : '#e6d3b0', [0, py, 0.13], [pw, ph, 0.1]));
        if (text) {
          const label = this.text('month', text, INK, pw * 0.98, ph * 1.12);
          label.position.set(0, py, 0.186);
          root.add(label);
        }
        return leaves;
      });
    });
  }

  private buildWheel(place: SceneLayout, frame: CalendarFrame) {
    const { kit, unit } = this;
    const wheel = place.wheel!;
    const r = wheel.r / unit;
    const [x, y] = [this.x(wheel.x), this.y(wheel.y)];
    const root = new Group();
    root.position.set(x, y, 0);
    root.scale.setScalar(r);
    const legs = buildLegs(kit, (y - this.y(place.ground)) / r);
    this.bulbs = { plain: buildBulbs(kit, false), lit: buildBulbs(kit, true) };
    const cushion = buildCushion(kit);
    const host = place.host;
    cushion.scale.setScalar((host.size / wheel.r) * 0.82);
    cushion.position.set(0, (wheel.y - host.y) / wheel.r - 0.01, 0.42 / r);
    root.add(legs, buildWheel(kit), this.bulbs.plain, this.bulbs.lit, cushion);
    this.board.add(root);
    [...place.cells].forEach(([answer, box], index) => {
      this.opening(answer, box, index, (group, w, h) => {
        const name = frame.signs.weekdays[index]!;
        this.hangDoor(
          group,
          w,
          h,
          WEEKDAY_COLORS[index]!,
          this.text('weekday', name, INK, w * 0.84, h * 0.36),
        );
        if (answer === frame.today) this.gold(group, w, h);
        return [{ hinge: group.children.find((one) => one instanceof Group) as Group, side: -1 }];
      });
    });
  }

  // ---- The land round it ------------------------------------------------------------------------------

  private dress(look: SeasonLook, ground: number) {
    const { kit, land, frame } = this;
    const { board, month } = frame!;
    const wide = (HIGH / 2) * (this.width / this.height);
    const key = `${look.ground}|${ground.toFixed(2)}|${wide.toFixed(2)}|${board}`;
    if (key === this.dressed) return;
    this.dressed = key;
    land.clear();
    const colors = this.sky.geometry.getAttribute('color') as BufferAttribute;
    const [high, low] = look.sky.map((one) => new Color(one));
    for (let at = 0; at < colors.count; at++) {
      const share = clamp01(this.sky.geometry.getAttribute('position').getY(at) + 0.5);
      this.tint.copy(low!).lerp(high!, smooth((share - 0.2) * 1.5));
      colors.setXYZ(at, this.tint.r, this.tint.g, this.tint.b);
    }
    colors.needsUpdate = true;

    const flat = (color: string, x: number, z: number, w: number, d: number, up = 0) => {
      const mesh = new Mesh(kit.plane, this.lawn(color));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, ground + up, z);
      mesh.scale.set(w, d, 1);
      mesh.receiveShadow = true;
      land.add(mesh);
    };
    const hill = (color: string, x: number, z: number, w: number, h: number) => {
      const mesh = kit.blob(this.lawn(color), w, h, 3, x, ground - 0.2, z);
      land.add(mesh);
    };
    const put = (mesh: Mesh, x: number, z: number, size: number) => {
      mesh.position.set(x, ground, z);
      mesh.scale.setScalar(size);
      land.add(mesh);
    };
    // Things at depth z reach the edge of the picture at this x.
    const edge = (z: number) => (wide * (DISTANCE - z)) / DISTANCE;
    if (board === 'house') {
      // The whole year round the house: spring on the left, winter on the right.
      const floor = new Mesh(
        kit.shape(`year-${wide.toFixed(1)}`, () => yearGround(wide * 0.62)),
        kit.mat('#ffffff', { roughness: 0.95, vertexColors: true }),
      );
      floor.position.set(0, ground, -2);
      floor.receiveShadow = true;
      land.add(floor);
      SEASONS.forEach((season, nr) => {
        const own = SEASON_LOOKS[season];
        const share = (nr - 1.5) / 2;
        hill(
          own.hill,
          share * edge(-13) * 1.05,
          -13 + (nr % 2),
          edge(-13) * 0.42,
          2.7 + (nr % 2) * 0.6,
        );
        const near = nr === 0 || nr === 3;
        const z = near ? -1.4 : -4.4;
        put(
          buildTree(kit, TREES[season]),
          share * edge(z) * (near ? 1.16 : 1.34),
          z,
          near ? 1.5 : 1.7,
        );
        put(buildTuft(kit, season), share * edge(2.6) * (near ? 1.18 : 0.7), near ? 2.8 : 3.8, 0.9);
        if (!near) return;
        // The outer two go on past the edges of the board.
        const side = Math.sign(share);
        hill(own.hill, side * (edge(-15) + 10), -15, 12, 3.4);
        for (const [past, far, size] of [
          [3.4, -5, 1.6],
          [7, -2.4, 1.7],
          [11, -5.4, 1.6],
        ] as const)
          put(buildTree(kit, TREES[season]), side * (edge(far) + past), far, size);
      });
      return;
    }
    const season = month ? seasonOf(month) : 'spring';
    // Close up to the camera: under a small board the page goes on for a while.
    flat(look.ground, 0, -2, 150, 48);
    hill(look.hill, -edge(-13) * 0.62, -13, edge(-13) * 0.62, 3);
    hill(look.hill, edge(-13) * 0.6, -14, edge(-13) * 0.7, 2.5);
    hill(look.ground, edge(-10) * 0.06, -10, edge(-10) * 0.7, 1.4);
    // On past both edges of the board: the picture goes on behind the desk beside it.
    for (const side of [-1, 1]) {
      hill(look.hill, side * (edge(-15) + 9), -15, 11, 3.2);
      hill(look.ground, side * (edge(-10) + 8), -10, 12, 1.9);
    }
    const tree = TREES[season];
    for (const [past, z, size] of [
      [2.6, -5, 1.5],
      [5.6, -2.6, 1.7],
      [8.8, -6, 1.6],
      [12, -3.4, 1.6],
    ] as const) {
      put(buildTree(kit, tree), edge(z) + past, z, size);
      put(buildTree(kit, tree), -edge(z) - past, z - 0.8, size);
    }
    put(buildTree(kit, tree), -edge(-2.2) * 0.9, -2.2, 1.75);
    put(buildTree(kit, tree), edge(-3) * 0.93, -3, 1.5);
    put(buildTree(kit, tree), edge(-7) * 0.55, -7, 1.6);
    put(buildTree(kit, tree), -edge(-7) * 0.42, -7.6, 1.3);
    for (const [share, z, size] of [
      [-0.93, 1.6, 0.8],
      [0.95, 1.5, 0.85],
      [-0.3, 4.6, 0.75],
      [0.32, 4.9, 0.7],
    ] as const)
      put(buildTuft(kit, season), share * edge(z), z, size);
  }
  private lawn(color: string): MeshStandardMaterial {
    return this.kit.mat(color, { roughness: 0.95 });
  }

  /** At the feast everybody comes, in a row between Tilo and the last visitor. */
  private arrangeCrowd({ host, guest, board, width }: SceneLayout, ground: number) {
    const left = board === 'wheel' ? width * 0.12 : host.x + host.size * 0.62;
    const right = guest.x - guest.size * 0.7;
    const others = VISITORS.filter((who) => who !== this.frame!.visitor);
    const fits = Math.max(1, Math.min(5, Math.floor((right - left) / (guest.size * 0.5)) + 1));
    this.crowd.children.forEach((one, index) => {
      const nr = others.indexOf(VISITORS[index]!);
      one.visible = nr >= 0 && nr < fits;
      if (!one.visible) return;
      const x = fits > 1 ? left + ((right - left) * nr) / (fits - 1) : (left + right) / 2;
      this.stand(one as Group, { x, y: guest.y, size: guest.size * 0.72 }, ground);
      one.userData['ground'] = ground;
    });
  }

  // ---- Every frame -----------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { frame, place, calm } = this;
    if (!frame || !place) return;
    if (this.cheers.take(frame.cheers)) this.won(t, frame);
    if (this.slips.take(frame.slip?.nr ?? 0)) this.slipAt = t;
    this.moveOpenings(dt, t, frame, calm);
    this.moveSurprises(t, frame, calm);
    this.moveFolk(dt, t, frame, calm);
    this.weather(dt, frame, calm);
    if (this.bulbs) {
      const lit = frame.golden && (calm || Math.sin(t * 7) > -0.6);
      this.bulbs.lit.visible = lit;
      this.bulbs.plain.visible = !lit;
    }
    this.fx.update(dt);
  }

  private moveOpenings(dt: number, t: number, frame: CalendarFrame, calm: boolean) {
    const born = t - this.bornAt;
    const since = t - this.wonAt;
    for (const one of this.openings.values()) {
      const { key, root, leaves, swing, inside } = one;
      const right = frame.open.includes(key);
      const slipped = frame.slip?.at === key;
      const goal = right || slipped ? 1 : 0;
      if (calm) swing.snap(goal);
      else swing.step(dt, goal);
      // The little doors rattle with every snore, and stay shut.
      const rattle =
        calm || frame.doze < 1 || frame.happy
          ? 0
          : bubbleAt(t - this.sleptAt) * Math.max(0, Math.sin(t * 31 + one.wave * 2)) * 0.024;
      const open = Math.max(0, swing.value) + (goal ? 0 : rattle);
      for (const { hinge, side } of leaves) hinge.rotation.y = side * open * WIDE;
      inside.visible = open > 0.03 && leaves.length > 0;
      if (inside.visible && right && inside.userData['shown'] !== frame.thing) {
        inside.userData['shown'] = frame.thing;
        this.furnish(one, frame);
      }
      // A new board comes in as a wave from its first corner.
      const k = calm ? 1 : easeOutBack(clamp01((born - 0.05 - one.wave * 0.035) / 0.34));
      let size = Math.max(0.001, k);
      // On the way to the answer each door hops when it is counted.
      const hop = frame.hops.lastIndexOf(key);
      let forward = 0;
      if (hop >= 0 && !calm) {
        const into = (since - HOP.first - hop * HOP.each) / 0.34;
        if (into > 0 && into < 1) {
          forward = Math.sin(into * Math.PI) * 0.4;
          size *= 1 + Math.sin(into * Math.PI) * 0.1;
        }
      }
      if (leaves.length === 0 && right) {
        forward += 0.12;
        size *= calm ? 1.08 : 1.08 + Math.sin(t * 5) * 0.03;
      }
      root.scale.setScalar(size);
      root.position.z = forward;
      const cross = root.getObjectByName('cross');
      const tried = frame.tried.includes(key) && !slipped;
      if (tried && !cross) this.mark(one);
      else if (cross) cross.visible = tried;
      for (const child of root.children) if (child.userData['ask']) child.visible = open < 0.15;
    }
    // Sparkles jump along with the count.
    while (!calm && this.hopped < frame.hops.length && since > HOP.first + this.hopped * HOP.each) {
      const one = this.openings.get(frame.hops[this.hopped]!);
      if (one) this.sparkle(one.x, one.y + one.h * 0.3, 5, 0.9);
      this.hopped++;
    }
  }

  /** What is seen behind an open door: the picture, or only a warm light in a second window. */
  private furnish({ key, inside, w, h }: Opening, frame: CalendarFrame) {
    const { thing, open } = frame;
    if (thing === undefined || open.at(-1) !== key) {
      inside.material = this.kit.mat('#ffd98a', { emissive: '#ffb84a', emissiveIntensity: 0.5 });
      return;
    }
    inside.material = this.prints.of(
      thing ? `thing-${thing.month}-${thing.nr}` : 'present',
      thingArt(thing),
      'picture',
      w / h,
    );
  }

  private mark({ root, w, h }: Opening) {
    const cross = buildCross(this.kit);
    cross.name = 'cross';
    const size = Math.min(w, h);
    cross.scale.setScalar(size * 0.9);
    cross.position.set(w / 2 - size * 0.17, h / 2 - size * 0.17, 0.05 + size * 0.15);
    root.add(cross);
  }

  /** The gag on its spring, and the thing for the house on its way to the visitor. */
  private moveSurprises(t: number, frame: CalendarFrame, calm: boolean) {
    const { gag, prize, guestSpot } = this;
    const at = frame.slip ? this.openings.get(frame.slip.at) : undefined;
    gag.visible = !!at && !!frame.slip;
    if (at) {
      const since = t - this.slipAt;
      const k = calm ? 1 : easeOutBack(clamp01((since - 0.12) / 0.3));
      const size = Math.min(Math.min(at.w, at.h) * 1.5, 2.3);
      gag.position.set(at.x, at.y + k * size * 0.24, 0.35 + k * 0.7);
      gag.scale.setScalar(Math.max(0.001, size * k));
      gag.rotation.z = calm ? 0 : Math.sin(since * 13) * 0.28 * Math.max(0, 1 - since / 1.5);
    }
    const from = this.openings.get(frame.open.at(-1) ?? 'p0');
    prize.visible = frame.happy && frame.thing !== undefined;
    if (!prize.visible) return;
    const since = t - this.wonAt;
    const { x, y, z } = guestSpot.position;
    const tall = guestSpot.scale.x;
    const size = Math.min(from ? Math.min(from.w, from.h) * 1.7 : 2, 2.4);
    const pop = calm ? 1 : easeOutBack(clamp01((since - 0.15) / 0.35));
    const go = calm ? 1 : smooth(clamp01((since - 1.15) / 0.6));
    const held = tall * 0.62;
    const [hx, hy, hz] = [x - tall * 0.36, y + tall * 0.62, z + tall * 0.42];
    const [fx, fy] = from ? [from.x, from.y] : [0, HIGH * 0.6];
    prize.position.set(
      fx + (hx - fx) * go,
      fy + pop * size * 0.16 + (hy - fy) * go + Math.sin(go * Math.PI) * 1.1,
      0.5 + pop * 0.8 + (hz - 1.3) * go,
    );
    prize.scale.setScalar(Math.max(0.001, pop * size + (held - pop * size) * go));
    prize.rotation.z = calm ? 0 : Math.sin(t * 5) * 0.09 * (1 - go * 0.4);
  }

  private moveFolk(dt: number, t: number, frame: CalendarFrame, calm: boolean) {
    const { tilo, guestSpot, crowd } = this;
    this.doze = calm ? frame.doze : approach(this.doze, frame.doze, 5, dt);
    const jump = tilo.animate(
      dt,
      t,
      {
        doze: frame.doze >= 1 ? 1 : this.doze,
        happy: frame.happy,
        fight: frame.doze < 1 ? clamp01((this.doze - 0.75) / 0.1) : 0,
      },
      frame.cheers,
      frame.slip?.nr ?? 0,
      calm,
    );
    tilo.root.position.y = jump;
    this.breathe(dt, frame, calm);
    const asleep = frame.doze >= 1 && !frame.happy;
    if (!asleep) this.sleptAt = t;
    this.night.update(dt, t, calm, {
      doze: frame.doze,
      asleep,
      wide: (HIGH / 2) * (this.width / this.height),
      ground: this.y(this.place!.ground),
    });

    const guest = guestSpot.children[0];
    if (!guest) return;
    const born = t - this.bornAt;
    // In from the side in a few hops, and up and down for joy.
    const come = calm ? 1 : easeOut(clamp01((born - 0.1) / 0.9));
    const steps = calm || come >= 1 ? 0 : Math.abs(Math.sin(come * Math.PI * 3)) * 0.14;
    const since = t - this.wonAt;
    const glad =
      frame.happy && !calm
        ? Math.abs(Math.sin(since * 6)) * 0.2 * Math.max(0.25, 1 - since / 2.4)
        : 0;
    const float = floats(frame.visitor) ? 0.12 + (calm ? 0 : Math.sin(t * 3) * 0.04) : 0;
    guest.position.set((1 - come) * 1.6, steps + glad + float, 0);
    const idle = calm ? 0 : Math.sin(t * 1.9) * 0.05;
    guest.rotation.set(0, -0.42 + idle, calm ? 0 : Math.sin(t * 2.3) * 0.02);
    guest.scale.set(1, 1 + (calm ? 0 : Math.sin(t * 2.6) * 0.012), 1);

    crowd.visible = frame.feast && frame.happy;
    if (!crowd.visible) return;
    crowd.children.forEach((one, index) => {
      if (!one.visible) return;
      const k = calm ? 1 : easeOutBack(clamp01((since - 0.5 - index * 0.13) / 0.4));
      const base = one.userData['ground'] as number;
      one.position.y =
        base - (1 - k) * 1.2 + (calm ? 0 : Math.abs(Math.sin(since * 5 + index)) * 0.22 * k);
      one.rotation.y = Math.sin(index * 2) * 0.3;
    });
  }

  /** Asleep he sends little stars and bubbles up: everybody sees that he snores. */
  private breathe(dt: number, frame: CalendarFrame, calm: boolean) {
    if (frame.doze < 1 || frame.happy || calm) return;
    this.snore += dt;
    if (this.snore < 0.55) return;
    this.snore = 0;
    const { x, y, z } = this.hostSpot.position;
    const tall = this.hostSpot.scale.x;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.cover = 0.85;
    spec.color.set('#dfeaff');
    spec.life = 1.6;
    spec.size = tall * 0.09;
    spec.grow = 1.4;
    spec.fall = -0.3;
    spec.curl = 0.4;
    spec.curlRate = 0.7;
    this.fx.emit(x + tall * 0.2, y + tall * 0.86, z + tall * 0.25, 0.25, 0.5, 0);
  }

  // ---- Weather and celebrations ---------------------------------------------------------------------

  private won(t: number, frame: CalendarFrame) {
    this.wonAt = t;
    this.hopped = 0;
    if (this.calm) return;
    const from = this.openings.get(frame.open.at(-1) ?? 'p0');
    const [x, y] = from ? [from.x, from.y] : [0, HIGH * 0.6];
    this.sparkle(x, y, 22, 3.4);
    this.confetti(x, y, frame.feast ? 90 : frame.golden ? 54 : 26);
    if (!frame.feast) return;
    const wide = (HIGH / 2) * (this.width / this.height);
    for (let rocket = 0; rocket < 5; rocket++) {
      const spec = this.fx.spec.reset();
      spec.shape = ParticleShape.Star;
      spec.life = 1.3;
      spec.size = 0.32;
      spec.fall = 1.6;
      spec.drag = 1.3;
      spec.delay = 0.5 + rocket * 0.38;
      spec.color.set(CONFETTI[rocket]!);
      const [rx, ry] = [(((rocket * 2) % 5) / 4 - 0.5) * wide * 1.5, 7.6 + (rocket % 2) * 1.2];
      for (let one = 0; one < 26; one++) {
        const turn = (one / 26) * Math.PI * 2;
        const fast = 2.6 + (one % 3) * 0.8;
        this.fx.emit(rx, ry, 2, Math.cos(turn) * fast, Math.sin(turn) * fast, 0);
      }
    }
  }

  private sparkle(x: number, y: number, count: number, fast: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.drag = 1.6;
    for (let one = 0; one < count; one++) {
      const turn = Math.random() * Math.PI * 2;
      const push = fast * (0.4 + Math.random() * 0.6);
      spec.size = 0.2 + Math.random() * 0.22;
      spec.color.set(one % 3 ? '#ffd23f' : '#fff6c8');
      this.fx.emit(x, y, 0.8, Math.cos(turn) * push, Math.sin(turn) * push + 0.4, 0.5);
    }
  }

  private confetti(x: number, y: number, count: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.fall = 5;
    spec.drag = 0.9;
    spec.curl = 0.7;
    spec.curlRate = 1.2;
    for (let one = 0; one < count; one++) {
      spec.color.set(CONFETTI[one % CONFETTI.length]!);
      spec.life = 1.5 + Math.random() * 0.9;
      spec.size = 0.13 + Math.random() * 0.1;
      this.fx.emit(
        x + (Math.random() - 0.5) * 0.6,
        y,
        0.9,
        (Math.random() - 0.5) * 6.4,
        2.4 + Math.random() * 4.4,
        Math.random() * 1.6,
      );
    }
  }

  /** Snow in winter, petals in spring, leaves in autumn; summer has a few bright motes. */
  private weather(dt: number, frame: CalendarFrame, calm: boolean) {
    if (calm || frame.board !== 'page' || !frame.month) return;
    const season = seasonOf(frame.month);
    this.drift += dt * (season === 'winter' ? 9 : season === 'summer' ? 1.2 : 2.4);
    const wide = (HIGH / 2) * (this.width / this.height) * 1.15;
    while (this.drift > 1) {
      this.drift--;
      const spec = this.fx.spec.reset();
      spec.shape = season === 'summer' ? ParticleShape.Glow : ParticleShape.Disc;
      spec.cover = season === 'summer' ? 0.2 : 1;
      spec.life = 7;
      spec.fadeIn = 0.5;
      spec.hold = 0.8;
      spec.curl = 0.5;
      spec.curlRate = 0.25 + Math.random() * 0.2;
      spec.size = season === 'winter' ? 0.09 + Math.random() * 0.08 : 0.15;
      spec.color.set(
        season === 'winter'
          ? '#ffffff'
          : season === 'spring'
            ? '#fbb8d0'
            : season === 'autumn'
              ? (['#e0762c', '#f0b04a', '#c94f2a'] as const)[Math.floor(Math.random() * 3)]!
              : '#fff3b0',
      );
      // Behind the wall, so nothing drifts over the numbers.
      const x = (Math.random() * 2 - 1) * wide;
      if (season === 'summer') this.fx.emit(x, 2 + Math.random() * 6, -1.6, 0.2, 0.15);
      else this.fx.emit(x, 10.8, -1.4 - Math.random() * 2, 0.15, season === 'winter' ? -1.7 : -1.3);
    }
  }

  override dispose() {
    this.night.dispose();
    this.scene.environment?.dispose();
    super.dispose();
    this.prints.dispose();
    this.kit.dispose();
  }
}

/** Four gardens side by side in one ground, with soft edges: the seasons run into one another. */
function yearGround(outer: number): PlaneGeometry {
  const soft = 0.5;
  const edges = [-outer, 0, outer];
  const columns = [-80, ...edges.flatMap((x) => [x - soft, x + soft]), 80];
  const plane = new PlaneGeometry(1, 48, columns.length - 1, 1).rotateX(-Math.PI / 2);
  const at = plane.getAttribute('position');
  const colors = new Float32Array(at.count * 3);
  for (let n = 0; n < at.count; n++) {
    const column = n % columns.length;
    at.setX(n, columns[column]!);
    new Color(SEASON_LOOKS[SEASONS[column >> 1]!].ground).toArray(colors, n * 3);
  }
  plane.setAttribute('color', new BufferAttribute(colors, 3));
  plane.computeBoundingSphere();
  return plane;
}
