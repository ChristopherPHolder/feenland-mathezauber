import { Group, MeshStandardMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { LUMI } from './horse';
import type { HairChain } from './race-hair';
import { FORELEG, HIND_LEG, HorseLeg, LegAngles, TOE } from '../../shared/three/horse/legs';
import { Pony } from './race-pony';

function leg(plan = FORELEG) {
  const body = new Group();
  const material = new MeshStandardMaterial();
  const rig = new HorseLeg(plan, 1, body, { coat: material, sock: material, hoof: material });
  body.updateMatrixWorld(true);
  rig.bind();
  return { body, rig };
}

/** Where the front of the toe is, in the body's space, after posing the bones. */
function toe(rig: HorseLeg, body: Group) {
  body.updateMatrixWorld(true);
  return rig.bones[5].localToWorld(new Vector3(0, TOE[0], TOE[1]));
}

describe('HorseLeg', () => {
  for (const plan of [FORELEG, HIND_LEG])
    it(`puts the ${plan.front ? 'front' : 'hind'} toe where it is asked`, () => {
      const { body, rig } = leg(plan);
      const pose: LegAngles = [];
      for (const [y, z] of [
        [0, plan.stand],
        [0, plan.stand - 0.35],
        [0.02, plan.stand + 0.1],
      ]) {
        const { rest } = rig;
        rig.solve(y, z, rest[0], rest[3] - rest[2], rest[4] - 0.3, 0, pose);
        rig.apply(pose);
        const at = toe(rig, body);
        expect(at.y).toBeCloseTo(y, 3);
        expect(at.z).toBeCloseTo(z, 3);
      }
    });

  it('stretches straight toward a toe out of reach instead of breaking', () => {
    const { body, rig } = leg();
    const pose: LegAngles = [];
    const { rest } = rig;
    rig.solve(-2, -0.6, rest[0], 0, rest[4], 0, pose);
    rig.apply(pose);
    expect(pose.every(Number.isFinite)).toBe(true);
    expect(toe(rig, body).y).toBeGreaterThan(-2);
  });
});

describe('Pony gait', () => {
  /** Gallops a pony down the track, noting every hoof's height and travel each frame. */
  function gallop(speed: number) {
    const pony = new Pony('mint');
    const dt = 1 / 60;
    const hoof = new Vector3();
    const last = [0, 1, 2, 3].map(() => new Vector3());
    let lowest = Infinity;
    let slide = 0;
    let worst = 0;
    let planted = 0;
    for (let frame = 0; frame < 240; frame++) {
      pony.root.position.z -= speed * dt;
      pony.update(
        {
          now: frame * dt,
          dt,
          speed,
          moving: true,
          waiting: false,
          celebrating: false,
          cheering: false,
        },
        false,
      );
      pony.root.updateMatrixWorld(true);
      for (let index = 0; index < 4; index++) {
        pony.hoof(index, hoof);
        // After the pony has got going, a hoof on the ground must stay where it landed.
        if (frame > 60) {
          lowest = Math.min(lowest, hoof.y);
          if (hoof.y < 0.01 && last[index].y < 0.01) {
            const moved = Math.abs(hoof.z - last[index].z) / dt;
            slide += moved;
            worst = Math.max(worst, moved);
            planted++;
          }
        }
        last[index].copy(hoof);
      }
    }
    return { lowest, slide: slide / planted, worst, planted };
  }

  for (const speed of [2.2, 6.6])
    it(`keeps planted hooves still and above the grass at ${speed} m/s`, () => {
      const { lowest, slide, worst, planted } = gallop(speed);
      expect(planted).toBeGreaterThan(20);
      expect(lowest).toBeGreaterThan(-0.02);
      // A hoof on the ground stays put while the pony passes over it; only the moment it
      // touches down may it settle by a centimetre or two.
      expect(slide).toBeLessThan(speed * 0.05);
      expect(worst).toBeLessThan(speed * 0.5);
    });
});

describe('Pony mane', () => {
  for (const hair of ['flowing', 'long'] as const)
    it(`keeps a ${hair} mane on the neck at a full gallop`, () => {
      const pony = new Pony('player', null, { ...LUMI, hair });
      // The mane's locks follow the three forelock chains.
      const { locks } = pony as unknown as { locks: HairChain[] };
      const mane = locks.slice(3);
      const dt = 1 / 60;
      const along = new Vector3();
      let steepest = -1;
      for (let frame = 0; frame < 360; frame++) {
        pony.root.position.z -= 6.6 * dt;
        pony.update({
          now: frame * dt,
          dt,
          speed: 6.6,
          moving: true,
          waiting: false,
          celebrating: false,
          cheering: false,
        });
        if (frame < 120) continue;
        for (const lock of mane) {
          along.subVectors(lock.point(lock.segments), lock.point(0)).normalize();
          steepest = Math.max(steepest, along.y);
        }
      }
      // Locks stream back and lift a little (under about 30 degrees), but never stand up off
      // the crest; before the poll's locks were held, they reached 55 to 65 degrees.
      expect(steepest).toBeLessThan(0.55);
    });
});
