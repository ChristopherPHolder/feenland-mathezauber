import { Box3, Group, Vector3 } from 'three';
import type { Dragon } from '../../core/dragons/dragons';
import { DragonModel } from '../../shared/three/dragons/dragon-model';
import { approach, clamp01, smooth } from '../../shared/three/motion';
import { disposeTree } from '../../shared/three/stage';
import { LEAN } from './pasture-layout';

/** Straight up on the slope, like everything that stands there. */
const STAND = LEAN;
export interface Spot {
  readonly x: number;
  readonly z: number;
}
interface Hop {
  readonly from: Spot;
  readonly to: Spot;
  readonly start: number;
  readonly time: number;
  readonly high: number;
  readonly fromSize: number;
  readonly toSize: number;
  readonly landed?: () => void;
}

/**
 * A dragon that lives on the hill. It hops from place to place, turns to where it goes and does
 * what it came for; `size` is how tall it stands, in tiles.
 */
export class Dweller {
  /** Stands on the ground; its feet are at the origin. */
  readonly root = new Group();
  readonly model: DragonModel;
  private readonly turn = new Group();
  private readonly unit: number;
  private hops: Hop[] = [];
  private yaw = 0;
  private yawGoal = 0;
  private readonly at = { x: 0, z: 0, y: 0 };
  private size = 1;
  private squash = -9;
  private curled = 0;
  curlGoal = 0;
  /** How deep it ducks, 0 to 1: a dragon behind its bush. */
  duck = 0;

  constructor(dragon: Dragon, stage: number) {
    this.model = new DragonModel(dragon, stage);
    this.model.update(0, false, true);
    const box = new Box3().setFromObject(this.model.root);
    const tall = box.getSize(new Vector3()).y;
    this.unit = 1 / Math.max(0.1, tall);
    this.model.root.position.y = -box.min.y;
    this.turn.add(this.model.root);
    this.root.add(this.turn);
    this.root.rotation.x = -STAND;
  }

  /** Off the hill for good: every dragon has a body of its own on the graphics card. */
  dispose() {
    this.root.removeFromParent();
    disposeTree(this.root);
  }

  /** Puts it down here at once. */
  place(spot: Spot, size: number, yaw = 0) {
    this.hops = [];
    Object.assign(this.at, spot, { y: 0 });
    this.size = size;
    this.yaw = this.yawGoal = yaw;
    this.apply();
  }
  /** Lines up a hop after those that are planned already; returns when it lands. */
  hop(
    to: Spot,
    now: number,
    options: {
      time?: number;
      high?: number;
      size?: number;
      wait?: number;
      landed?: () => void;
    } = {},
  ): number {
    const last = this.hops[this.hops.length - 1];
    const from = last ? last.to : { x: this.at.x, z: this.at.z };
    const start = Math.max(now, last ? last.start + last.time : now) + (options.wait ?? 0.05);
    const time = options.time ?? 0.42;
    const fromSize = last ? last.toSize : this.size;
    this.hops.push({
      from,
      to,
      start,
      time,
      high: options.high ?? 0.45,
      fromSize,
      toSize: options.size ?? fromSize,
      landed: options.landed,
    });
    return start + time;
  }
  get busy(): boolean {
    return this.hops.length > 0;
  }
  get tall(): number {
    return this.size;
  }
  get spot(): Spot {
    return { x: this.at.x, z: this.at.z };
  }
  /** Turns towards an angle: 0 faces the child, positive to the right. */
  face(yaw: number) {
    this.yawGoal = yaw;
  }

  update(now: number, dt: number, calm: boolean) {
    const hop = this.hops[0];
    if (hop && now >= hop.start) {
      const t = clamp01((now - hop.start) / hop.time);
      const k = smooth(t);
      this.at.x = hop.from.x + (hop.to.x - hop.from.x) * k;
      this.at.z = hop.from.z + (hop.to.z - hop.from.z) * k;
      this.at.y = Math.sin(t * Math.PI) * hop.high;
      this.size = hop.fromSize + (hop.toSize - hop.fromSize) * k;
      const dx = hop.to.x - hop.from.x;
      const dz = hop.to.z - hop.from.z;
      if (Math.hypot(dx, dz) > 0.2)
        this.yawGoal = Math.atan2(dx, Math.max(0.35, Math.abs(dz)) * 1.1);
      if (t >= 1) {
        this.at.y = 0;
        this.squash = now;
        this.hops.shift();
        if (!this.hops.length) this.yawGoal = 0;
        hop.landed?.();
      }
    }
    this.yaw = approach(this.yaw, this.yawGoal, 11, dt);
    this.curled = approach(this.curled, this.curlGoal, 2.6, dt);
    this.model.curl = this.curled;
    this.model.sleeping = this.curlGoal > 0.5 && this.curled > 0.6;
    this.model.update(now, true, calm);
    this.apply(now);
  }
  private apply(now = 0) {
    const since = now - this.squash;
    const flat = since >= 0 && since < 0.3 ? 0.2 * Math.sin((since / 0.3) * Math.PI) : 0;
    const low = 1 - 0.55 * this.duck;
    const unit = this.unit * this.size;
    this.turn.scale.set(unit * (1 + flat * 0.6), unit * (1 - flat) * low, unit * (1 + flat * 0.6));
    this.turn.rotation.y = this.yaw;
    this.root.position.set(this.at.x, this.at.y + this.ground, this.at.z);
  }
  /** How high the grass is it stands on. */
  ground = 0;
}
