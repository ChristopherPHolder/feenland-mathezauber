/**
 * The coins and gems that burst from an opened chest: thrown up and out, they tumble, bounce on
 * whatever they land on and come to rest lying flat. Plain arrays and numbers only, no Three.js,
 * so it tests fast; `lock-fx.ts` draws it. Nothing allocates after construction.
 */

/** How high the ground is at a distance `r` from the dial's middle. */
export type Ground = (r: number) => number;

export class Spill {
  readonly position: Float32Array;
  readonly velocity: Float32Array;
  /** Tumble angles about x and z, and the turn about y, per piece. */
  readonly turn: Float32Array;
  readonly spin: Float32Array;
  /** 0 empty, 1 flying, 2 resting. */
  readonly state: Uint8Array;
  private next = 0;

  constructor(
    readonly capacity: number,
    private readonly ground: Ground,
    /** Half the thickness of a piece, so it rests on its face rather than in the floor. */
    private readonly half = 0.02,
  ) {
    this.position = new Float32Array(capacity * 3);
    this.velocity = new Float32Array(capacity * 3);
    this.turn = new Float32Array(capacity * 3);
    this.spin = new Float32Array(capacity * 2);
    this.state = new Uint8Array(capacity);
  }

  /**
   * Throws `count` pieces up and out of a point in a ring of directions. With `calm`, they
   * appear already resting around it instead of flying.
   */
  throw(
    count: number,
    x: number,
    y: number,
    z: number,
    random: () => number,
    calm = false,
    reach = 1,
  ) {
    for (let k = 0; k < Math.min(count, this.capacity); k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.capacity;
      const a = (k / count) * Math.PI * 2 + random() * 0.6;
      const out = (1.3 + random() * 1.3) * reach;
      const p = i * 3;
      this.turn[p] = random() * 6;
      this.turn[p + 1] = random() * 6;
      this.turn[p + 2] = random() * 6;
      this.spin[i * 2] = (random() - 0.5) * 24;
      this.spin[i * 2 + 1] = (random() - 0.5) * 24;
      if (calm) {
        const r = (0.95 + random() * 1.1) * reach;
        this.position[p] = x + Math.cos(a) * r;
        this.position[p + 2] = z + Math.sin(a) * r;
        this.position[p + 1] =
          this.ground(Math.hypot(this.position[p]!, this.position[p + 2]!)) + this.half;
        this.turn[p] = 0;
        this.turn[p + 2] = 0;
        this.velocity.fill(0, p, p + 3);
        this.state[i] = 2;
        continue;
      }
      this.position[p] = x;
      this.position[p + 1] = y;
      this.position[p + 2] = z;
      this.velocity[p] = Math.cos(a) * out;
      this.velocity[p + 1] = 4.2 + random() * 2.2;
      this.velocity[p + 2] = Math.sin(a) * out;
      this.state[i] = 1;
    }
  }

  /** Moves every flying piece on by `dt`; returns true while any still moves. */
  step(dt: number, gravity = -11): boolean {
    let moving = false;
    for (let i = 0; i < this.capacity; i++) {
      if (this.state[i] === 2) this.settle(i, dt);
      if (this.state[i] !== 1) continue;
      moving = true;
      const p = i * 3;
      const v = this.velocity;
      v[p + 1]! += gravity * dt;
      this.position[p]! += v[p]! * dt;
      this.position[p + 1]! += v[p + 1]! * dt;
      this.position[p + 2]! += v[p + 2]! * dt;
      this.turn[p]! += this.spin[i * 2]! * dt;
      this.turn[p + 2]! += this.spin[i * 2 + 1]! * dt;
      const floor = this.ground(Math.hypot(this.position[p]!, this.position[p + 2]!)) + this.half;
      if (this.position[p + 1]! > floor || v[p + 1]! > 0) continue;
      // A bounce: most of the fall is lost, the slide slows, the tumble calms.
      this.position[p + 1] = floor;
      v[p + 1] = -v[p + 1]! * 0.38;
      v[p]! *= 0.55;
      v[p + 2]! *= 0.55;
      this.spin[i * 2]! *= 0.5;
      this.spin[i * 2 + 1]! *= 0.5;
      if (v[p + 1]! < 0.7) {
        v.fill(0, p, p + 3);
        this.state[i] = 2;
      }
    }
    return moving;
  }

  /** A resting piece rolls onto its nearest flat face. */
  private settle(i: number, dt: number) {
    const p = i * 3;
    const ease = 1 - Math.exp(-14 * dt);
    this.flatten(p, ease);
    this.flatten(p + 2, ease);
  }

  private flatten(index: number, ease: number) {
    const angle = this.turn[index]!;
    const flat = Math.round(angle / Math.PI) * Math.PI;
    this.turn[index] = angle + (flat - angle) * ease;
  }

  /** Empties the pool. */
  clear() {
    this.state.fill(0);
  }
}
