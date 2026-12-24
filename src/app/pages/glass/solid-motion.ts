import { DestroyRef, inject, Injectable, signal, untracked } from '@angular/core';
import { MotionPreference } from '../../core/motion';
import type { PictureThing, SolidPicture } from './solid-picture';
import { DEG, type Placed, type Turn } from './solid-view';

/** How fast things glide to their place, per second. */
const RATE = 9;
const SWAY = { angle: 34 * DEG, speed: 1.5 } as const;
/** A solid that is not the one shakes its head this long, in seconds. */
const NOD = 0.5;
const CLOSE = 0.004;

interface Live {
  at: Placed;
  glow: number;
  shown: number;
  /** When it came, for the swaying to start from the middle. */
  born: number;
  nod: number;
}

/**
 * Moves the solids stage from one picture to the next: things glide, turn, sway and shake. There
 * is one moving picture (`live`), and the flat scene, the 3D world and the buttons all read it,
 * so they can never drift apart. With calm motion everything is simply where it belongs.
 */
@Injectable()
export class SolidMotion {
  private readonly preference = inject(MotionPreference);
  private readonly state = signal<SolidPicture | null>(null);
  readonly live = this.state.asReadonly();
  private target: SolidPicture | null = null;
  private readonly things = new Map<string, Live>();
  private cloth = 0;
  private held: Turn | null = null;
  private handle = 0;
  private last = 0;
  private clock = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.handle));
  }

  get calm(): boolean {
    return (
      this.preference.calm() ||
      !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
  }

  /** The picture to move to. `fresh` starts a new task: everything stands where it belongs. */
  aim(picture: SolidPicture | null, fresh = false) {
    untracked(() => this.move(picture, fresh));
  }

  private move(picture: SolidPicture | null, fresh: boolean) {
    const before = this.target;
    this.target = picture;
    if (fresh) {
      this.things.clear();
      this.cloth = 0;
      this.held = null;
    }
    if (!picture) {
      this.state.set(null);
      return;
    }
    // A hint that opens under the stage makes it smaller: what is in flight flies on, scaled.
    if (before && !fresh && before.width > 0) {
      const wide = picture.width / before.width;
      const tall = picture.height / before.height;
      if (wide !== 1 || tall !== 1)
        for (const live of this.things.values())
          live.at = {
            ...live.at,
            x: live.at.x * wide,
            y: live.at.y * tall,
            size: live.at.size * Math.min(wide, tall),
          };
    }
    this.step(0);
    this.run();
  }

  /** While a finger drags the solid round, it follows the finger. */
  hold(turn: Turn | null) {
    this.held = turn;
    this.step(0);
    this.run();
  }

  /** The turn the first solid has right now. */
  turn(): Turn | null {
    const live = this.things.get(this.target?.things[0]?.key ?? '');
    return live ? { yaw: live.at.yaw, pitch: live.at.pitch } : null;
  }

  /** Shakes a solid that is not the one. */
  nod(key: string) {
    const live = this.things.get(key);
    if (!live || this.calm) return;
    live.nod = this.clock;
    this.run();
  }

  private run() {
    if (this.handle || typeof requestAnimationFrame === 'undefined') return;
    this.last = 0;
    this.handle = requestAnimationFrame((time) => this.loop(time));
  }

  private loop(time: number) {
    this.handle = 0;
    const dt = this.last ? Math.min(0.05, (time - this.last) / 1000) : 1 / 60;
    this.last = time;
    if (this.step(dt)) this.handle = requestAnimationFrame((next) => this.loop(next));
  }

  /** Moves everything on by `dt` seconds; false once all is at rest. */
  private step(dt: number): boolean {
    const target = this.target;
    if (!target) return false;
    const calm = this.calm;
    this.clock += dt;
    let moving = false;
    const share = calm ? 1 : 1 - Math.exp(-RATE * dt);
    const glide = (from: number, to: number, unit = 1) => {
      if (Math.abs(to - from) * unit < CLOSE) return to;
      moving = true;
      return from + (to - from) * share;
    };
    const keys = new Set(target.things.map((thing) => thing.key));
    for (const key of [...this.things.keys()]) if (!keys.has(key)) this.things.delete(key);
    const things = target.things.flatMap((thing, index): PictureThing[] => {
      let live = this.things.get(thing.key);
      if (!live) {
        // Something that is on its way out when first seen (a resize) is already gone.
        const at = (!calm && thing.from) || thing.at;
        live = { at, glow: thing.glow, shown: thing.shown, born: this.clock, nod: -9 };
        this.things.set(thing.key, live);
      }
      const goal = this.held && index === 0 ? { ...thing.at, ...this.held } : thing.at;
      const turnShare = this.held && index === 0 ? 1e6 : 1;
      live.at = {
        x: glide(live.at.x, goal.x),
        y: glide(live.at.y, goal.y),
        size: glide(live.at.size, goal.size),
        yaw: turnShare > 1 ? goal.yaw : glide(live.at.yaw, goal.yaw, 100),
        pitch: turnShare > 1 ? goal.pitch : glide(live.at.pitch, goal.pitch, 100),
      };
      live.glow = glide(live.glow, thing.glow, 10);
      live.shown = glide(live.shown, thing.shown, 10);
      if (live.shown < 0.02 && thing.shown === 0) return [];
      let at = live.at;
      if (thing.sways && !calm) {
        moving = true;
        const angle = Math.sin((this.clock - live.born) * SWAY.speed) * SWAY.angle;
        at = { ...at, yaw: at.yaw + angle };
      }
      const nodding = this.clock - live.nod;
      if (nodding < NOD && !calm) {
        moving = true;
        const fade = 1 - nodding / NOD;
        at = { ...at, x: at.x + Math.sin(nodding * 40) * 8 * fade };
      }
      return [{ ...thing, at, glow: live.glow, shown: live.shown }];
    });
    this.cloth = glide(this.cloth, target.cloth?.off ?? 0, 10);
    // The outline is laid over the face once the solid has come up, not while it is flying.
    const held = target.things.find((thing) => thing.key === target.match?.key);
    const up = held && arrived(this.things.get(held.key), held.at);
    this.state.set({
      ...target,
      things,
      cloth: target.cloth && { ...target.cloth, off: this.cloth },
      match: up ? target.match : null,
    });
    return moving;
  }
}

const arrived = (live: Live | undefined, at: Placed) =>
  !!live &&
  Math.hypot(live.at.x - at.x, live.at.y - at.y) < 2 &&
  Math.abs(live.at.yaw - at.yaw) < 0.02;
