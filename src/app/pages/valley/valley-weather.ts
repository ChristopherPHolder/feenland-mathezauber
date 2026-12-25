import { InstancedMesh, MeshBasicMaterial, Object3D, SphereGeometry } from 'three';
import type { LandId } from '../../core/valley/lands';

interface Drift {
  readonly color: string;
  readonly count: number;
  readonly size: number;
  /** How fast it sinks, or rises when negative. */
  readonly fall: number;
}

/** What floats in the air of a land. */
const DRIFTS: Partial<Record<LandId, Drift>> = {
  snow: { color: '#ffffff', count: 110, size: 0.045, fall: 0.6 },
  cave: { color: '#a5fff0', count: 46, size: 0.035, fall: -0.16 },
  sky: { color: '#fff3b0', count: 46, size: 0.04, fall: 0.12 },
};
const TOP = 6;

/** Snowflakes, glowing dust or star dust: small balls drifting through the land. */
export class Weather extends InstancedMesh<SphereGeometry, MeshBasicMaterial> {
  private readonly seeds: readonly (readonly [number, number, number])[];
  private readonly at = new Object3D();

  static of(land: LandId): Weather | null {
    const drift = DRIFTS[land];
    return drift ? new Weather(drift) : null;
  }

  private constructor(private readonly drift: Drift) {
    super(
      new SphereGeometry(drift.size, 6, 5),
      new MeshBasicMaterial({ color: drift.color }),
      drift.count,
    );
    this.frustumCulled = false;
    this.seeds = Array.from({ length: drift.count }, () => [
      (Math.random() - 0.5) * 16,
      Math.random() * TOP,
      (Math.random() - 0.5) * 13 - 1.5,
    ]);
    this.update(0);
  }

  update(t: number) {
    this.seeds.forEach(([x, y, z], i) => {
      const height = (((y - t * this.drift.fall * (0.7 + (i % 5) * 0.12)) % TOP) + TOP) % TOP;
      this.at.position.set(
        x + Math.sin(t * 0.6 + i) * 0.3,
        height,
        z + Math.cos(t * 0.5 + i) * 0.2,
      );
      this.at.updateMatrix();
      this.setMatrixAt(i, this.at.matrix);
    });
    this.instanceMatrix.needsUpdate = true;
  }

  override dispose() {
    this.geometry.dispose();
    this.material.dispose();
    return super.dispose();
  }
}
