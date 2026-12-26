import { at, bird, eyes } from '../../shared/three/toy-animals';
import type { Kit } from '../../shared/three/toy-kit';
import { box, tube } from '../../shared/three/toy-shapes';
import { type Build, group, moved, TOY, turn } from '../../shared/three/toy-things';
import { cone, face } from './wild-parts';

const { dark: DARK, white: WHITE } = TOY;

export const bee: Build = (kit) => {
  const gold = kit.mat('#ffc52e', { roughness: 0.9 });
  const dark = kit.mat('#4a3326', { roughness: 0.9 });
  const wing = kit.mat('#dff1ff', { roughness: 0.2 });
  const g = group(
    kit.blob(gold, 0.34, 0.24, 0.23, 0.1, 0.4, 0),
    kit.blob(kit.mat('#e8a94a', { roughness: 1 }), 0.21, 0.21, 0.2, -0.18, 0.44, 0),
    kit.blob(dark, 0.17, 0.17, 0.16, -0.38, 0.42, 0),
    // Eyes and a smile.
    moved(eyes(kit, 0.07, 0.03, 0.135, 0.04), -0.42, 0.43, 0),
    kit.blob(kit.mat('#ff9c8a'), 0.03, 0.02, 0.02, -0.5, 0.37, 0.11),
    cone(kit, '#4a3326', 0.04, 0.13),
  );
  moved(turn(g.children[5]!, 0, 0, -1.57), 0.47, 0.38, 0);
  for (const [x, r] of [
    [0.02, 0.238],
    [0.17, 0.236],
    [0.31, 0.188],
  ] as const)
    g.add(kit.blob(dark, 0.05, r, r * 0.97, x, 0.4, 0));
  for (const z of [0.1, -0.1])
    g.add(
      turn(kit.blob(wing, 0.15, 0.27, 0.025, 0.02 + z, 0.77, z), z * 2, 0, z > 0 ? -0.55 : 0.1),
      tube(dark, [[-0.44, 0.55, z * 0.6], [-0.52, 0.7, z * 0.8], [-0.62, 0.74, z]], 0.014), // prettier-ignore
      kit.blob(dark, 0.028, 0.028, 0.028, -0.63, 0.74, z),
      ...[-0.2, -0.05, 0.1].map((x) => kit.rod(dark, at(x, 0.24, z), at(x - 0.04, 0.1, z * 1.4), 0.018, 0.012)), // prettier-ignore
    );
  // Pollen on its leg.
  g.add(kit.blob(kit.mat('#ff9f1c', { roughness: 1 }), 0.055, 0.06, 0.05, 0.08, 0.17, 0.14));
  return g;
};

export const thistle: Build = (kit) => {
  const green = kit.mat('#5f9150');
  const pale = kit.mat('#86b26c');
  const g = group(
    kit.rod(green, at(0, 0), at(0.02, 0.62, 0), 0.035, 0.028),
    kit.rod(green, at(0.01, 0.3), at(0.27, 0.56, 0.02), 0.024, 0.02),
  );
  // Leaves with points.
  for (const [x, y, lean, size] of [
    [-0.02, 0.1, 1.2, 1],
    [0.02, 0.16, -1.2, 1],
    [0, 0.34, 1, 0.75],
  ] as const) {
    const leaf = group(kit.blob(pale, 0.045 * size, 0.2 * size, 0.02, 0, 0.18 * size, 0));
    for (let n = 0; n < 6; n++)
      leaf.add(
        turn(
          moved(cone(kit, '#86b26c', 0.03 * size, 0.13 * size), (n % 2 ? 0.07 : -0.07) * size, (0.08 + Math.floor(n / 2) * 0.1) * size, 0), // prettier-ignore
          0,
          0,
          n % 2 ? -1 : 1,
        ),
      );
    g.add(moved(turn(leaf, 0.15, 0, lean), x, y, 0.04));
  }
  const head = (size: number) => {
    const one = group(kit.blob(kit.mat('#4f7d46'), 0.15, 0.15, 0.15, 0, 0, 0));
    for (let n = 0; n < 16; n++) {
      const a = n * 2.4;
      const y = -0.09 + (n / 16) * 0.2;
      one.add(
        kit.rod(pale, at(Math.cos(a) * 0.13, y, Math.sin(a) * 0.13), at(Math.cos(a) * 0.2, y + 0.05, Math.sin(a) * 0.2), 0.016, 0.004), // prettier-ignore
      );
    }
    for (let n = 0; n < 22; n++) {
      const a = n * 2.4;
      const far = Math.sqrt(n / 22);
      one.add(
        kit.rod(kit.mat(n % 2 ? '#c05bd0' : '#a03fb8'), at(Math.cos(a) * far * 0.08, 0.1, Math.sin(a) * far * 0.08), at(Math.cos(a) * far * 0.21, 0.36 - far * 0.09, Math.sin(a) * far * 0.21), 0.022, 0.013), // prettier-ignore
      );
    }
    one.scale.setScalar(size);
    return one;
  };
  g.add(moved(turn(head(1.05), 0.12, 0, 0.1), 0, 0.7, 0), moved(turn(head(0.68), 0.12, 0, -0.35), 0.31, 0.63, 0.02)); // prettier-ignore
  return g;
};

export const goldfinch: Build = (kit) => {
  const g = bird(kit, { body: '#c99a68', wing: '#2f2b33', belly: '#fbf1e2', beak: '#f3d9b8', tail: '#2f2b33' }); // prettier-ignore
  g.add(
    // The red face, white cheeks and a black cap.
    kit.blob(kit.mat('#d8342c'), 0.12, 0.13, 0.12, -0.32, 0.68, 0.04),
    kit.blob(kit.mat(WHITE), 0.09, 0.12, 0.05, -0.18, 0.66, 0.145),
    kit.blob(kit.mat('#2f2b33'), 0.15, 0.09, 0.14, -0.19, 0.81, 0),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.034, 0.038, 0.02, -0.31, 0.72, 0.165),
    kit.blob(kit.mat(WHITE), 0.012, 0.012, 0.01, -0.302, 0.735, 0.184),
    // The golden bar on the wing.
    turn(box(kit.mat('#ffd02e'), 0.3, 0.07, 0.03, [0.12, 0.45, 0.255], 0.015), 0, 0, -0.35),
  );
  return g;
};

export const hedgehog: Build = (kit) => {
  const fur = { coat: '#d8b48a', dark: '#6b4a34', pale: '#f6e6d0' };
  const g = group(
    kit.blob(kit.mat('#7a5a44', { roughness: 1 }), 0.4, 0.3, 0.28, 0.12, 0.34, -0.02),
    kit.blob(kit.mat(fur.pale), 0.3, 0.14, 0.2, 0.02, 0.2, 0.08),
    face(kit, fur, -0.32, 0.32, 0.1, 0.95),
    // A pointed nose.
    kit.rod(kit.mat(fur.pale), at(-0.34, 0.27, 0.2), at(-0.4, 0.27, 0.36), 0.075, 0.035),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.042, 0.038, 0.035, -0.405, 0.28, 0.37),
    ...[-1, 1].map((side) => kit.blob(kit.mat('#b98a62'), 0.055, 0.055, 0.03, -0.32 + side * 0.15, 0.45, 0.13)), // prettier-ignore
    ...[-0.24, 0.02, 0.3].map((x) =>
      kit.blob(kit.mat('#b98a62'), 0.07, 0.035, 0.06, x, 0.035, 0.2),
    ),
  );
  // Spines everywhere but on the face and the belly.
  const count = 150;
  for (let n = 0; n < count; n++) {
    const y = 1 - (n / (count - 1)) * 1.35;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = n * 2.39996;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    if (x < -0.62 && y < 0.55) continue;
    const from = at(0.12 + x * 0.36, 0.34 + y * 0.27, -0.02 + z * 0.25);
    const to = at(0.17 + x * 0.52, 0.36 + y * 0.42, -0.02 + z * 0.38);
    g.add(kit.rod(kit.mat(['#5a4030', '#8a6a50', '#e2caa8'][n % 3]!), from, to, 0.026, 0.005));
  }
  return g;
};

/** On its hind legs, looking out for the others. */
export const marmot: Build = (kit) => {
  const fur = { coat: '#b98a56', dark: '#5f4630', pale: '#f0dcb8' };
  const coat = kit.mat(fur.coat, { roughness: 1 });
  return group(
    kit.blob(coat, 0.29, 0.38, 0.25, 0.02, 0.4, 0),
    kit.blob(kit.mat(fur.pale, { roughness: 1 }), 0.19, 0.28, 0.12, -0.03, 0.39, 0.16),
    kit.blob(kit.mat('#8f6a44', { roughness: 1 }), 0.24, 0.3, 0.18, 0.09, 0.42, -0.1),
    face(kit, fur, -0.04, 0.88, 0.05, 1.1),
    // The dark cap, small ears, and the two big teeth.
    kit.blob(kit.mat(fur.dark), 0.17, 0.08, 0.15, -0.02, 1.03, 0),
    ...[-1, 1].map((side) => kit.blob(coat, 0.055, 0.055, 0.035, -0.03 + side * 0.2, 0.98, 0.02)),
    box(kit.mat(WHITE), 0.06, 0.06, 0.02, [-0.06, 0.755, 0.24], 0.01),
    ...[-1, 1].flatMap((side) => [
      kit.rod(coat, at(side * 0.22, 0.58, 0.1), at(side * 0.09, 0.47, 0.27), 0.065, 0.05),
      kit.blob(kit.mat(fur.dark), 0.045, 0.04, 0.045, side * 0.08, 0.46, 0.28),
      kit.blob(kit.mat('#8f6a44'), 0.1, 0.05, 0.14, side * 0.15, 0.05, 0.16),
    ]),
    tube(kit.mat(fur.dark, { roughness: 1 }), [[0.24, 0.14, -0.08], [0.44, 0.1, -0.08], [0.6, 0.2, -0.06]], 0.075), // prettier-ignore
  );
};

export const eagle: Build = (kit) => {
  const brown = kit.mat('#7a4f2e');
  const deep = kit.mat('#5a3a24');
  const gold = kit.mat('#d9a24a');
  const yellow = kit.mat('#ffc62e');
  const g = group(
    turn(kit.blob(brown, 0.24, 0.38, 0.21, 0.02, 0.5, 0), 0, 0, 0.18),
    kit.blob(brown, 0.18, 0.17, 0.17, -0.1, 0.96, 0.02),
    // The golden neck that gives it its name.
    kit.blob(gold, 0.15, 0.2, 0.17, 0, 0.88, -0.03),
    ...[-0.08, 0.04, 0.14].map((x, n) => turn(kit.blob(gold, 0.04, 0.12, 0.05, x, 0.78 - n * 0.04, 0.13), 0, 0, 0.4)), // prettier-ignore
    kit.blob(yellow, 0.09, 0.065, 0.07, -0.27, 0.93, 0.05),
    tube(kit.mat('#3f3a48'), [[-0.31, 0.945, 0.05], [-0.38, 0.93, 0.05], [-0.42, 0.87, 0.05], [-0.415, 0.81, 0.05]], (share) => 0.05 * (1 - share * 0.85)), // prettier-ignore
    turn(box(deep, 0.15, 0.035, 0.05, [-0.17, 1.04, 0.15], 0.012), 0, 0, 0.12),
    kit.blob(yellow, 0.042, 0.04, 0.025, -0.17, 0.99, 0.158),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.024, 0.026, 0.02, -0.175, 0.99, 0.176),
  );
  // Long wings, folded.
  for (let n = 0; n < 4; n++)
    g.add(turn(kit.blob(n % 2 ? brown : deep, 0.085, 0.36 - n * 0.03, 0.05, 0.08 + n * 0.055, 0.46 - n * 0.035, 0.18 - n * 0.02), 0, 0, 0.24 + n * 0.05)); // prettier-ignore
  g.add(turn(kit.blob(deep, 0.12, 0.26, 0.06, 0.27, 0.16, -0.05), 0, 0, 0.45));
  for (const x of [-0.08, 0.1])
    g.add(
      kit.blob(brown, 0.09, 0.15, 0.09, x, 0.2, 0.07),
      kit.rod(yellow, at(x, 0.14, 0.07), at(x - 0.02, 0.04, 0.09), 0.035),
      ...[-0.05, 0, 0.05].map((z) =>
        kit.blob(yellow, 0.075, 0.026, 0.024, x - 0.06, 0.025, 0.1 + z),
      ),
    );
  return g;
};

export const dormouse: Build = (kit) => {
  const fur = { coat: '#a9aab4', dark: '#6d6e7c', pale: '#ffffff' };
  const coat = kit.mat(fur.coat, { roughness: 1 });
  return group(
    turn(kit.blob(coat, 0.3, 0.26, 0.22, 0.08, 0.29, 0), 0, 0, 0.15),
    kit.blob(kit.mat(fur.pale), 0.2, 0.17, 0.14, -0.04, 0.22, 0.1),
    face(kit, fur, -0.24, 0.46, 0.08, 1.02),
    // Big dark eyes: it is out at night.
    ...[-1, 1].flatMap((side) => [
      kit.blob(kit.mat(fur.dark), 0.075, 0.07, 0.03, -0.25 + side * 0.095, 0.5, 0.215),
      kit.blob(kit.mat(DARK, { roughness: 0.15 }), 0.055, 0.058, 0.03, -0.25 + side * 0.095, 0.5, 0.235), // prettier-ignore
      kit.blob(kit.mat(WHITE), 0.018, 0.018, 0.012, -0.235 + side * 0.095, 0.525, 0.262),
      kit.blob(coat, 0.085, 0.09, 0.035, -0.24 + side * 0.16, 0.65, 0.03),
      kit.blob(kit.mat('#f2b3b0'), 0.055, 0.06, 0.03, -0.24 + side * 0.16, 0.645, 0.05),
    ]),
    // A tail as bushy as a squirrel's.
    tube(
      kit.mat('#bfc0ca', { roughness: 1 }),
      [
        [0.32, 0.2, -0.04],
        [0.56, 0.2, -0.06],
        [0.7, 0.42, -0.06],
        [0.66, 0.68, -0.06],
      ],
      (share) => 0.045 + 0.085 * Math.sin(Math.PI * Math.min(1, share * 0.88 + 0.08)),
    ),
    ...[-0.2, -0.04, 0.22].map((x) => kit.blob(kit.mat('#f2b3b0'), 0.065, 0.03, 0.045, x, 0.03, 0.17)), // prettier-ignore
  );
};

/** A long tail in two points. */
const streamer = (kit: Kit, color: string, side: number) =>
  kit.rod(kit.mat(color), at(0.3, 0.4, side * 0.03), at(0.86, 0.3 + side * 0.13, side * 0.05), 0.055, 0.012); // prettier-ignore
export const swallow: Build = (kit) => {
  const blue = '#27407e';
  const g = group(
    turn(kit.blob(kit.mat(blue, { roughness: 0.35 }), 0.32, 0.19, 0.18, 0.02, 0.44, 0), 0, 0, 0.25),
    turn(kit.blob(kit.mat('#fff4e6'), 0.24, 0.14, 0.15, -0.05, 0.37, 0.05), 0, 0, 0.25),
    kit.blob(kit.mat(blue, { roughness: 0.35 }), 0.18, 0.17, 0.165, -0.26, 0.64, 0),
    // Red on its throat and forehead.
    kit.blob(kit.mat('#c0452c'), 0.11, 0.09, 0.11, -0.32, 0.56, 0.05),
    kit.blob(kit.mat('#c0452c'), 0.05, 0.05, 0.07, -0.42, 0.68, 0.02),
    turn(kit.blob(kit.mat(DARK), 0.075, 0.03, 0.05, -0.46, 0.62, 0.02), 0, 0, 0.1),
    kit.blob(kit.mat(WHITE), 0.04, 0.045, 0.02, -0.29, 0.69, 0.142),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.028, 0.032, 0.02, -0.297, 0.69, 0.155),
    // Long narrow wings.
    turn(kit.blob(kit.mat('#1c2f60', { roughness: 0.4 }), 0.36, 0.075, 0.05, 0.2, 0.46, 0.17), 0, 0, -0.18), // prettier-ignore
    streamer(kit, '#1c2f60', 1),
    streamer(kit, '#27407e', -1),
    // Short legs.
    ...[-0.06, 0.06].flatMap((x) => [
      kit.rod(kit.mat('#5a4030'), at(x, 0.28, 0.05), at(x - 0.01, 0.16, 0.07), 0.02),
      kit.blob(kit.mat('#5a4030'), 0.06, 0.02, 0.035, x - 0.04, 0.155, 0.09),
    ]),
  );
  return g;
};

export const cuckoo: Build = (kit) => {
  const grey = '#8593a8';
  const g = bird(kit, { body: grey, wing: '#66738a', belly: '#f7f5ef', beak: '#4b4a52', tail: '#4f5a6e' }); // prettier-ignore
  g.add(
    // The striped belly, a yellow eye and a long tail with white dots.
    ...[0, 1, 2, 3].map(
      (n) =>
      turn(box(kit.mat('#66738a'), 0.2, 0.022, 0.03, [-0.16 + n * 0.04, 0.43 - n * 0.055, 0.225 - n * 0.006], 0.008), 0, 0, 0.35), // prettier-ignore
    ),
    kit.blob(kit.mat('#ffcf3a'), 0.05, 0.052, 0.02, -0.3, 0.73, 0.152),
    kit.blob(kit.mat(DARK, { roughness: 0.2 }), 0.028, 0.03, 0.02, -0.303, 0.73, 0.168),
    turn(kit.blob(kit.mat('#4f5a6e'), 0.22, 0.045, 0.08, 0.66, 0.33, -0.02), 0, 0, -0.3),
    ...[0.5, 0.64, 0.78].map((x) => kit.blob(kit.mat(WHITE), 0.024, 0.02, 0.02, x, 0.4 - (x - 0.5) * 0.32, 0.075)), // prettier-ignore
  );
  return g;
};
