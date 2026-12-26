import { Group, Mesh, type BufferGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Dragon } from '../../core/dragons/dragons';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, EventCounter } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Dweller, type Spot } from './pasture-dweller';
import { hillLayout, tileSize, type HillLayout, type Slot } from './pasture-hill-layout';
import { Land } from './pasture-land';
import { cellMiddle, DISTANCE, PITCH, worldX, worldZ } from './pasture-layout';
import {
  Kit,
  makeHalfSod,
  makePanel,
  makePond,
  makePeg,
  makeSod,
  makeSoil,
  placePanel,
  placeSlant,
  SOD_LOOKS,
  SOD_TOP,
} from './pasture-models';
import type { Meadow } from './pasture-scores';
import {
  colOf,
  halfCell,
  halfCorner,
  homeFence,
  placeOfEdge,
  pondsIn,
  rowOf,
} from './pasture-shapes';
import { funIn, type Play } from './pasture-tasks';
import { lightHill } from './pasture-light';

/** A finished meadow and who lives there. */
export interface Home {
  readonly meadow: Meadow;
  readonly who: Dragon;
  readonly stage: number;
}
export interface HillState {
  /** One place per level; null while it is still free. */
  readonly homes: readonly (Home | null)[];
  readonly night: boolean;
  /** Counts up with every hello, for the dragon at `slot`. */
  readonly hello: { readonly slot: number; readonly count: number };
}
interface Resident {
  readonly dweller: Dweller;
  readonly play: Play;
  /** Where it goes for a walk. */
  readonly walk: readonly Spot[];
  readonly tall: number;
  step: number;
  next: number;
}

/** The hillside to visit: every finished meadow with its dragon, by day and by night. */
export class PastureHillWorld extends Stage implements StateWorld<HillState> {
  private readonly kit = new Kit();
  private readonly land = new Land(this.kit, this.sun, this.fill);
  private readonly fx = new ParticleSystem({ capacity: 240 });
  private readonly plots = new Group();
  private readonly merged: BufferGeometry[] = [];
  private residents = new Map<number, Resident>();
  private at: HillLayout = hillLayout(0, 0, 0);
  private state?: HillState;
  private homes?: HillState['homes'];
  private readonly hellos = new EventCounter();
  private share = 1;
  private snoreAt = 0;
  private sleeper = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: 12,
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      background: '#e4f6ff',
    });
    lightHill(this, 5);
    this.scene.add(this.land.root, this.plots, this.fx);
  }

  protected override layout() {
    this.at = hillLayout(this.width, this.height, this.state?.homes.length ?? 0);
    aimFarCamera(this.camera, this.at, { pitch: PITCH, distance: DISTANCE });
    this.land.layout(this.at, this.camera);
    this.homes = undefined;
    if (this.state) this.setState(this.state);
  }

  setState(state: HillState) {
    this.state = state;
    // The first homes: there is a plot for each of them only now. This comes back here.
    if (this.at.slots.length !== state.homes.length) return this.layout();
    if (state.homes !== this.homes) {
      this.homes = state.homes;
      this.build(state.homes);
      this.share = state.night ? 0 : 1;
      this.land.tint(this.share);
    }
    for (const [, { dweller, play }] of this.residents)
      dweller.curlGoal = state.night || play === 'nap' ? 1 : 0;
    if (this.hellos.take(state.hello.count)) this.greet(state.hello.slot);
  }

  private build(homes: HillState['homes']) {
    this.plots.clear();
    for (const geometry of this.merged.splice(0)) geometry.dispose();
    for (const [, { dweller }] of this.residents) dweller.dispose();
    this.residents.clear();
    homes.forEach((home, n) => {
      const slot = this.at.slots[n];
      if (home) this.settle(home, slot, n);
      else this.freePlot(slot, n);
    });
  }

  /** One mesh for all the grass and one for the fence, however many tiles there are. */
  private settle({ meadow, who, stage }: Home, slot: Slot, n: number) {
    const { cols, rows, cells, halves } = meadow;
    const cut = new Map(halves?.map((half) => [halfCell(half), halfCorner(half)]));
    const grid = { cols, rows };
    const size = tileSize(meadow);
    const parts: Mesh[] = [];
    for (const cell of cells) {
      const shade = ((colOf(grid, cell) + rowOf(grid, cell)) % 2) as 0 | 1;
      const corner = cut.get(cell);
      const sod =
        corner === undefined
          ? makeSod(this.kit, shade, cell % SOD_LOOKS)
          : makeHalfSod(this.kit, shade, corner);
      const { x, z } = cellMiddle(grid, cell);
      sod.position.set(x, 0, z);
      sod.updateMatrix();
      parts.push(sod);
    }
    for (const [cell, corner] of cut) {
      const { x, z } = cellMiddle(grid, cell);
      const panel = makePanel(this.kit);
      placeSlant(panel, x, 0.05, z, corner);
      parts.push(panel);
    }
    for (const edge of homeFence(grid, cells, halves)) {
      const { x, z, across } = placeOfEdge(grid, edge);
      const panel = makePanel(this.kit);
      placePanel(panel, worldX(grid, x), 0.05, worldZ(grid, z), across);
      parts.push(panel);
    }
    const plot = new Group();
    plot.position.set(slot.x, 0, slot.z);
    plot.scale.setScalar(size);
    const looks = new Map<Material, BufferGeometry[]>();
    for (const { geometry, material, matrix } of parts) {
      const copy = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(
        matrix,
      );
      const list = looks.get(material as Material) ?? [];
      looks.set(material as Material, [...list, copy]);
    }
    for (const [material, list] of looks) {
      const geometry = mergeGeometries(list);
      for (const one of list) one.dispose();
      if (!geometry) continue;
      this.merged.push(geometry);
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      plot.add(mesh);
    }
    for (const { col, row, wide, high } of pondsIn(grid, cells)) {
      const pond = makePond(this.kit, wide, high);
      pond.position.set(worldX(grid, col + wide / 2), 0, worldZ(grid, row + high / 2));
      plot.add(pond);
    }
    this.plots.add(plot);

    const dweller = new Dweller(who, stage);
    dweller.root.traverse((part) => {
      if (part instanceof Mesh) part.castShadow = true;
    });
    const fun = funIn(grid, cells);
    const walk = fun.cells.map((cell) => {
      const { x, z } = cellMiddle(grid, cell);
      return { x: slot.x + x * size, z: slot.z + (z + 0.25) * size };
    });
    const tall = 0.42 + stage * 0.03;
    dweller.ground = SOD_TOP * size;
    dweller.place(walk[n % walk.length], tall);
    this.scene.add(dweller.root);
    this.residents.set(n, { dweller, play: fun.play, walk, tall, step: n, next: 1 + n * 0.7 });
  }

  /** Bare earth with a peg at each corner: here a meadow is still to come. */
  private freePlot({ x, z }: Slot, n: number) {
    const plot = new Group();
    plot.position.set(x, 0, z);
    plot.scale.setScalar(0.2);
    for (const [dx, dz] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ]) {
      const soil = makeSoil(this.kit, n + dx * 2 + dz);
      soil.position.set(dx, 0, dz);
      soil.receiveShadow = true;
      const peg = makePeg(this.kit);
      peg.position.set(dx * 2.1, 0, dz * 2.1);
      peg.castShadow = true;
      plot.add(soil, peg);
    }
    this.plots.add(plot);
  }

  private greet(slot: number) {
    const one = this.residents.get(slot);
    if (!one || this.state?.night) return;
    const { dweller } = one;
    const now = this.elapsed;
    if (one.play === 'nap') {
      dweller.curlGoal = 0;
      one.next = now + 2.6;
    }
    if (!this.calm) dweller.hop(dweller.spot, now, { time: 0.4, high: 0.2 });
    dweller.model.cheer(now);
    this.hearts(dweller.spot);
  }

  private hearts({ x, z }: Spot) {
    if (this.calm) return;
    const spec = this.fx.spec.reset();
    spec.life = 1.1;
    spec.fall = 0.4;
    spec.drag = 1.6;
    spec.cover = 1;
    for (let n = 0; n < 12; n++) {
      spec.shape = n % 3 ? ParticleShape.Disc : ParticleShape.Star;
      spec.size = 0.05 + Math.random() * 0.04;
      spec.color.set(['#ff7fa8', '#ffe066', '#ffffff'][n % 3]);
      const a = (n / 12) * Math.PI * 2;
      this.fx.emit(x, 0.25, z, Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.35);
    }
  }
  private snore({ x, z }: Spot, tall: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.life = 1.9;
    spec.size = 0.05;
    spec.grow = 0.9;
    spec.alpha = 0.75;
    spec.cover = 1;
    spec.fadeIn = 0.3;
    spec.curl = 0.1;
    spec.curlRate = 0.7;
    spec.color.set('#ffffff');
    this.fx.emit(x + tall * 0.3, tall * 0.8, z - tall * 0.3, 0.05, 0.2, -0.1);
  }

  protected override update(dt: number, t: number) {
    const { state } = this;
    if (!state) return;
    const goal = state.night ? 0 : 1;
    if (Math.abs(goal - this.share) > 0.002) {
      this.share = this.calm ? goal : approach(this.share, goal, 1.8, dt);
      this.land.tint(this.share);
    }
    for (const [, one] of this.residents) {
      const { dweller, play, walk } = one;
      if (!state.night && !this.calm && t > one.next && !dweller.busy) {
        if (play === 'nap') dweller.curlGoal = 1;
        else if (dweller.curlGoal < 0.5) {
          // A little walk along its favourite tiles, then a look round.
          const to = walk[++one.step % walk.length];
          dweller.hop(to, t, { time: 0.36, high: 0.1 });
          one.next = t + (one.step % 3 ? 0.7 : 3.2);
        }
      }
      dweller.update(t, dt, this.calm);
    }
    if (!this.calm && this.residents.size && t > this.snoreAt) {
      const asleep = [...this.residents.values()].filter(({ dweller }) => dweller.model.sleeping);
      const one = asleep[this.sleeper++ % Math.max(1, asleep.length)];
      if (one) this.snore(one.dweller.spot, one.tall);
      this.snoreAt = t + 1.5 / Math.max(1, asleep.length);
    }
    this.land.update(dt, this.calm);
    this.fx.update(dt);
  }

  override dispose() {
    this.land.dispose();
    for (const geometry of this.merged) geometry.dispose();
    this.scene.environment?.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
