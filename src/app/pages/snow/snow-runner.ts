import { DIGS, LOOKS, RUN } from './snow-frame';
import type { Outcome } from './snow-game';
import { alongWay, type Place, wayTo } from './snow-layout';

/** What a dog is doing just now. */
export type Act = 'waits' | 'runs' | 'digs' | 'glad' | 'sad';
export interface Pose {
  readonly x: number;
  readonly y: number;
  /** Which way it looks: 0, 0 is at us. */
  readonly dx: number;
  readonly dy: number;
  readonly act: Act;
  /** Seconds since it began to do that. */
  readonly since: number;
}
/** Back to its place on the path. */
const BACK = 0.85;
/** It steps back from the hole, so everybody can see what is in it. */
const STEP = 1;
const STEPS = 0.22;

/** One dog between its place on the path and the squares it is sent to. */
export class Runner {
  private way: readonly Place[] = [];
  private from = Number.NEGATIVE_INFINITY;
  private outcome: Outcome | null = null;

  constructor(
    private home: Place,
    private lane: number,
  ) {}
  /** The field has another size now. */
  settle(home: Place, lane: number) {
    this.home = home;
    this.lane = lane;
    this.way = [];
  }
  go(t: number, to: Place) {
    const { x, y } = this.pose(t);
    this.way = wayTo([x, y], to, this.lane);
    this.from = t;
    this.outcome = null;
  }
  finds(outcome: Outcome) {
    this.outcome = outcome;
  }
  pose(t: number): Pose {
    const [x, y] = this.home;
    const { way, outcome } = this;
    const waits = { x, y, dx: 0, dy: 0, act: 'waits', since: t } as const;
    if (!way.length) return waits;
    const since = t - this.from;
    if (since < RUN) return { ...alongWay(way, since / RUN), act: 'runs', since };
    const [tx, ty] = way[way.length - 1]!;
    const digs = since - RUN;
    if (digs < DIGS) return { x: tx, y: ty, dx: 0, dy: 1, act: 'digs', since: digs };
    const looks = digs - DIGS;
    const beside = ty - STEP * Math.min(1, looks / STEPS);
    if (looks < LOOKS)
      return {
        x: tx,
        y: beside,
        dx: 0,
        dy: 0,
        act: outcome === 'empty' ? 'sad' : 'glad',
        since: looks,
      };
    const back = looks - LOOKS;
    if (back >= BACK) return { ...waits, since: back - BACK };
    return {
      ...alongWay(wayTo([tx, beside], this.home, this.lane), back / BACK),
      act: 'runs',
      since: back,
    };
  }
}
