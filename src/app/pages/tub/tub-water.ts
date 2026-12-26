/** Waves on the water between two walls: a row of columns that pull each other along. */
export class Surface {
  readonly high: Float32Array;
  private readonly speed: Float32Array;
  private rest = 0;
  private time = 0;

  constructor(
    readonly from: number,
    readonly to: number,
    readonly columns = 61,
  ) {
    this.high = new Float32Array(columns);
    this.speed = new Float32Array(columns);
  }
  get gap(): number {
    return (this.to - this.from) / (this.columns - 1);
  }
  /** Something goes in here: the water gives way, and comes back as a wave. */
  splash(x: number, power: number, wide = 0.45) {
    const { speed, gap, from, columns } = this;
    let sum = 0;
    for (let n = 0; n < columns; n++) {
      const off = (from + n * gap - x) / wide;
      const push = -power * Math.exp(-off * off);
      speed[n]! += push;
      sum += push;
    }
    // Water is neither made nor lost.
    for (let n = 0; n < columns; n++) speed[n]! -= sum / columns;
  }
  step(dt: number) {
    const { high, speed, columns, gap } = this;
    this.time += dt;
    const pull = 14 / (gap * gap);
    const most = Math.min(1 / 90, (gap / Math.sqrt(14)) * 0.7);
    this.rest = Math.min(0.1, this.rest + dt);
    while (this.rest > 0) {
      const t = Math.min(most, this.rest);
      this.rest -= t;
      for (let n = 0; n < columns; n++) {
        const here = high[n]!;
        const left = high[n ? n - 1 : 0]!;
        const right = high[n < columns - 1 ? n + 1 : n]!;
        speed[n]! += ((left + right - 2 * here) * pull - here * 5) * t;
      }
      const calms = Math.exp(-1.5 * t);
      for (let n = 0; n < columns; n++) {
        speed[n]! *= calms;
        high[n]! = Math.max(-0.8, Math.min(0.8, high[n]! + speed[n]! * t));
      }
    }
  }
  /** The height of the water here, with a little life of its own. */
  at(x: number, calm = false): number {
    const { high, from, gap, columns, time } = this;
    const at = Math.max(0, Math.min(columns - 1.001, (x - from) / gap));
    const n = Math.floor(at);
    const wave = high[n]! + (high[n + 1]! - high[n]!) * (at - n);
    return calm ? wave : wave + Math.sin(time * 1.3 + x * 1.1) * 0.022 + Math.sin(time * 2.1 - x * 1.9) * 0.014; // prettier-ignore
  }
  still() {
    this.high.fill(0);
    this.speed.fill(0);
  }
}
