import { describe, expect, it } from 'vite-plus/test';
import { bodyOf } from './xray-bodies';
import type { Dot } from './xray-draw';
import { CRACK_SIZE, startPlay, targetAt, THING_SIZE } from './xray-game';
import { ORGANS, PATIENTS } from './xray-parts';
import { PART_SETS, WAYS } from './xray-stages';

const far = ([x, y]: Dot, [a, b]: Dot) => Math.hypot(x - a, y - b);

describe('the patients of The X-ray Clinic', () => {
  it.each(PATIENTS)('%s: has bones that all lie on the sheet, each in a place of its own', (id) => {
    const { bones } = bodyOf(id);
    expect(bones.length).toBeGreaterThan(1);
    expect(new Set(bones.map((bone) => bone.id)).size).toBe(bones.length);
    for (const { id: part, hits } of bones) {
      expect(hits.length, part).toBeGreaterThan(0);
      for (const [x, y, r] of hits) {
        expect(Math.min(x, y, r), part).toBeGreaterThan(0);
        expect(Math.max(x, y), part).toBeLessThan(120);
      }
    }
  });

  it.each(PATIENTS)('%s: whoever taps a bone means that bone', (patient) => {
    for (const { id, hits } of bodyOf(patient).bones) {
      const play = startPlay({ kind: 'part', patient, part: id });
      // Where two bones meet, a tap may mean either of them; the rest of the bone is its own.
      const mine = hits.filter(([x, y]) => {
        const target = targetAt(play, [x, y]);
        return target?.on === 'part' && target.part === id;
      });
      const asked = Object.values(PART_SETS).flat().some(([who, part]) => who === patient && part === id); // prettier-ignore
      expect(mine.length / hits.length, id).toBeGreaterThanOrEqual(asked ? 0.5 : 0.3);
    }
  });

  it('has room in every tummy for things that lie side by side', () => {
    for (const patient of PATIENTS) {
      const { belly } = bodyOf(patient);
      for (const [n, one] of belly.entries())
        for (const other of belly.slice(n + 1))
          expect(far(one, other), `${patient} ${one.join()} ${other.join()}`).toBeGreaterThan(
            THING_SIZE * 1.7,
          );
    }
  });

  it('cracks a bone where there is one, and nowhere twice', () => {
    for (const patient of PATIENTS) {
      const { cracks, bones } = bodyOf(patient);
      const hits = bones.flatMap((bone) => bone.hits);
      for (const [n, { at, wide }] of cracks.entries()) {
        expect(wide).toBeGreaterThan(1);
        expect(
          hits.some(([x, y, r]) => far([x, y], at) < r + 3),
          `${patient} ${at.join()}`,
        ).toBe(true);
        for (const other of cracks.slice(n + 1))
          expect(far(at, other.at), patient).toBeGreaterThan(CRACK_SIZE);
      }
    }
  });

  it('shows the child from the brain to the gut', () => {
    const { organs } = bodyOf('child');
    expect(new Set(organs.map(({ id }) => id))).toEqual(new Set(ORGANS));
    // On the way of the food every station can be tapped, and is not another one.
    for (const way of ['food', 'air'] as const)
      for (const part of WAYS[way]) {
        const task = {
          kind: 'way',
          patient: 'child',
          way,
          toy: null,
          stations: WAYS[way],
        } as const;
        const hits = organs.find(({ id }) => id === part)!.hits;
        const [x, y] = hits[Math.floor(hits.length / 2)]!;
        expect(targetAt(startPlay(task), [x, y]), part).toEqual({ on: 'part', part });
      }
  });

  it('only asks for parts that the patient has', () => {
    for (const [set, all] of Object.entries(PART_SETS))
      for (const [patient, part] of all) {
        const { bones, organs } = bodyOf(patient);
        expect(
          [...bones, ...organs].map(({ id }) => id),
          `${set} ${patient}`,
        ).toContain(part);
      }
  });
});
