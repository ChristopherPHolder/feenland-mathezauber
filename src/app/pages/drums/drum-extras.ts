import {
  BoxGeometry,
  CylinderGeometry,
  ConeGeometry,
  CircleGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  QuadraticBezierCurve3,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { Spring } from '../../shared/three/motion';
import { capWobble, nod, stickLift } from './drum-groove';
import { Groove, groove, mat, mergeStatic, partyHop, pivot, sphere } from './drum-models';

/** One band extra: it stands with the band on the log and plays on the beat once it joined. */
interface Extra {
  readonly group: Group;
  update(g: Groove): void;
}

export interface BandExtras {
  /** In the band's own space: stand it in the band's group. */
  readonly group: Group;
  /** `joined` extras show and play, in the order of `BAND_EXTRAS`. */
  update(g: Groove, joined: number): void;
}

/** The extras stand on the moss in front of the log, between the lanterns. */
const FRONT = 0.55;
const FRONT_SCALE = 1.35;
const SLOTS = {
  hare: -1.72,
  cricket: -1.06,
  snail: -0.4,
  squirrel: 0.4,
  woodpecker: 1.06,
  mole: 1.72,
} as const;
/** The owl's post and the fireflies' twig stand behind the log at its two ends. */
const BACK = -0.34;
const OWL_X = 1.86;
const TWIG_X = -2.04;
const OWL_POST = 0.86;
const TWIG_TOP = 1.28;

const eyes = (head: Group, x: number, y: number, z: number, radius = 0.018) => {
  const black = mat('#120e14', { r: 0.2 });
  for (const side of [-1, 1]) {
    const eye = sphere(radius, black, 8);
    eye.position.set(side * x, y, z);
    head.add(eye);
  }
};

/** A green cricket sawing a tiny fiddle, its long back legs folded and antennae waving. */
function cricket(): Extra {
  const group = new Group();
  const green = mat('#5fbf4a');
  const dark = mat('#3d7a30');
  const body = pivot(group, 0, 0, 0);
  const abdomen = sphere(0.1, green);
  abdomen.scale.set(0.85, 0.75, 1.7);
  abdomen.position.set(0, 0.12, -0.05);
  body.add(abdomen);
  for (const side of [-1, 1]) {
    // A folded back leg: thigh up, shin back down to the ground.
    const thigh = new Mesh(new CylinderGeometry(0.022, 0.016, 0.2, 6), dark);
    thigh.position.set(side * 0.09, 0.17, -0.07);
    thigh.rotation.set(-0.9, 0, side * 0.2);
    const shin = new Mesh(new CylinderGeometry(0.012, 0.01, 0.22, 5), dark);
    shin.position.set(side * 0.1, 0.11, -0.2);
    shin.rotation.set(0.75, 0, 0);
    const front = new Mesh(new CylinderGeometry(0.008, 0.008, 0.12, 5), dark);
    front.position.set(side * 0.06, 0.05, 0.1);
    front.rotation.set(0.3, 0, side * 0.5);
    body.add(thigh, shin, front);
  }
  const head = pivot(body, 0, 0.16, 0.13);
  const skull = sphere(0.075, green, 12);
  skull.scale.set(0.95, 1, 1.05);
  head.add(skull);
  eyes(head, 0.05, 0.03, 0.05);
  const feelers: Group[] = [];
  for (const side of [-1, 1]) {
    const feeler = pivot(head, side * 0.03, 0.06, 0.03);
    const strand = new Mesh(new CylinderGeometry(0.004, 0.003, 0.3, 4), dark);
    strand.position.y = 0.15;
    feeler.add(strand);
    feeler.rotation.set(-0.5, 0, -side * 0.45);
    feelers.push(feeler);
  }
  const fiddle = new Group();
  const box = sphere(0.06, mat('#c4743a', { r: 0.4 }), 12);
  box.scale.set(0.75, 1, 0.35);
  const neck = new Mesh(new CylinderGeometry(0.008, 0.008, 0.1, 5), mat('#6b3a17'));
  neck.position.y = 0.09;
  fiddle.add(box, neck);
  fiddle.position.set(-0.07, 0.2, 0.17);
  fiddle.rotation.set(0.3, 0, 0.6);
  body.add(fiddle);
  const bow = pivot(body, 0.07, 0.2, 0.2);
  const stick = new Mesh(new CylinderGeometry(0.005, 0.005, 0.24, 4), mat('#f1e2c0'));
  stick.rotation.z = Math.PI / 2;
  stick.position.x = -0.06;
  bow.add(stick);
  mergeStatic(body, [head, bow]);
  return {
    group,
    update(g) {
      groove(body, head, g, true, -0.1);
      // The bow saws across on every beat, back on the off-beat.
      bow.rotation.z = 0.25 + Math.sin(Math.PI * (g.count + g.phase)) * 0.45 * g.level;
      feelers.forEach((feeler, index) => {
        const side = index ? 1 : -1;
        feeler.rotation.z = -side * (0.45 + capWobble(g.phase, side) * 0.35 * g.level);
      });
      group.position.y = partyHop(g, 0.5);
    },
  };
}

/** A snail with a striped shell, ringing the triangle that hangs from a twig beside it. */
function snail(): Extra {
  const group = new Group();
  const skin = mat('#e9c9a0');
  const body = pivot(group, 0, 0, 0);
  const foot = sphere(0.1, skin);
  foot.scale.set(0.7, 0.4, 2);
  foot.position.set(0, 0.04, 0.02);
  const shell = sphere(0.13, mat('#f08a4b', { r: 0.45 }));
  shell.scale.set(0.8, 1, 1);
  shell.position.set(0, 0.17, -0.05);
  const spiral = new Mesh(new TorusGeometry(0.07, 0.016, 6, 20), mat('#a8471f'));
  spiral.rotation.y = Math.PI / 2;
  spiral.position.set(0.105, 0.17, -0.05);
  const inner = spiral.clone();
  inner.scale.setScalar(0.45);
  inner.position.x = 0.11;
  const spiralLeft = spiral.clone();
  spiralLeft.position.x = -0.105;
  body.add(foot, shell, spiral, inner, spiralLeft);
  const head = pivot(body, 0, 0.08, 0.17);
  for (const side of [-1, 1]) {
    const stalk = new Mesh(new CylinderGeometry(0.01, 0.012, 0.14, 5), skin);
    stalk.position.set(side * 0.03, 0.07, 0);
    stalk.rotation.z = -side * 0.25;
    const eye = sphere(0.018, mat('#2b2233', { r: 0.2 }), 8);
    eye.position.set(side * 0.05, 0.145, 0);
    head.add(stalk, eye);
  }
  const twig = new Mesh(new CylinderGeometry(0.012, 0.016, 0.5, 5), mat('#6b4a2f'));
  twig.position.set(0.2, 0.25, 0.04);
  const gold = mat('#ffd23f', { r: 0.25, emissive: '#7a5200', e: 0.6 });
  gold.metalness = 0.6;
  const triangle = pivot(group, 0.2, 0.46, 0.08);
  const rodShape = new CylinderGeometry(0.007, 0.007, 0.13, 5);
  [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].forEach((angle) => {
    const rod = new Mesh(rodShape, gold);
    rod.rotation.z = angle;
    // Each side of the triangle sits at the same distance from its centre.
    rod.position.set(Math.sin(angle) * 0.038, -0.12 - Math.cos(angle) * 0.038, 0);
    triangle.add(rod);
  });
  const thread = new Mesh(new CylinderGeometry(0.002, 0.002, 0.08, 3), mat('#f4f1ea'));
  thread.position.y = -0.04;
  triangle.add(thread);
  group.add(twig);
  mergeStatic(body, [head]);
  return {
    group,
    update(g) {
      groove(body, head, g, true, 0.1);
      // A slow sway over two beats, and the triangle rings out at the top of every other bar.
      body.rotation.z = Math.sin(Math.PI * ((g.count + g.phase) / 2)) * 0.08 * g.level;
      const ring = ((g.count % 8) + 8) % 8 === 0 ? 1 : 0.25;
      triangle.rotation.z = capWobble(g.phase, 1) * 0.6 * ring * g.level;
      gold.emissiveIntensity = 0.5 + (ring === 1 ? g.pulse * 1.4 : 0);
      group.position.y = partyHop(g, 2.5);
    },
  };
}

/** A woodpecker on a stump, nodding on the beat and drumming a fast fill at the end of a bar. */
function woodpecker(): Extra {
  const group = new Group();
  const bark = mat('#8a5a35', { r: 0.95 });
  const stump = new Mesh(new CylinderGeometry(0.13, 0.15, 0.24, 14), bark);
  stump.position.y = 0.12;
  const top = new Mesh(new CircleGeometry(0.13, 14), mat('#c69c6d'));
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.241;
  group.add(stump, top);
  const black = mat('#2a2a33');
  const white = mat('#f4f1ea');
  const body = pivot(group, 0, 0.24, -0.02);
  const torso = sphere(0.09, black);
  torso.scale.set(0.8, 1.35, 0.85);
  torso.position.y = 0.12;
  const belly = sphere(0.07, white);
  belly.scale.set(0.7, 1.2, 0.6);
  belly.position.set(0, 0.11, 0.04);
  const tail = new Mesh(new ConeGeometry(0.04, 0.16, 6), black);
  tail.position.set(0, 0.02, -0.08);
  tail.rotation.x = -2.4;
  body.add(torso, belly, tail);
  const head = pivot(body, 0, 0.25, 0.01);
  const skull = sphere(0.065, black, 12);
  skull.position.y = 0.04;
  const cap = sphere(0.045, mat('#e0453a'), 10);
  cap.scale.set(1, 0.7, 1.2);
  cap.position.set(0, 0.09, -0.01);
  const cheek = sphere(0.035, white, 8);
  cheek.position.set(0, 0.03, 0.04);
  cheek.scale.set(1.6, 0.8, 1);
  const beak = new Mesh(new ConeGeometry(0.018, 0.1, 6), mat('#e7b53c'));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.04, 0.1);
  head.add(skull, cap, cheek, beak);
  eyes(head, 0.04, 0.06, 0.04, 0.012);
  mergeStatic(body, [head]);
  mergeStatic(head);
  return {
    group,
    update(g) {
      const beat = ((g.count % 8) + 8) % 8;
      // Beat 8 of every two bars: four quick pecks; otherwise one nod a beat.
      const peck =
        beat === 7 ? Math.abs(Math.sin(g.phase * 4 * Math.PI)) * 0.9 : nod(g.phase) * 0.35;
      head.rotation.x = peck * g.level;
      body.rotation.x = peck * 0.25 * g.level;
      group.position.y = partyHop(g, 3.5);
    },
  };
}

/** A squirrel shaking two maracas, its big curly tail swishing after the beat. */
function squirrel(): Extra {
  const group = new Group();
  const fur = mat('#e08a45');
  const deep = mat('#c9692e');
  const cream = mat('#f6d2a8');
  const body = pivot(group, 0, 0, 0);
  const torso = sphere(0.11, fur);
  torso.scale.set(0.9, 1.15, 0.9);
  torso.position.y = 0.13;
  const belly = sphere(0.08, cream);
  belly.scale.set(0.8, 1.1, 0.6);
  belly.position.set(0, 0.12, 0.06);
  body.add(torso, belly);
  for (const side of [-1, 1]) {
    const foot = sphere(0.035, deep, 8);
    foot.scale.set(1, 0.5, 1.6);
    foot.position.set(side * 0.06, 0.015, 0.07);
    body.add(foot);
  }
  const head = pivot(body, 0, 0.27, 0.02);
  const skull = sphere(0.08, fur, 14);
  skull.scale.set(1, 0.95, 1.05);
  skull.position.y = 0.03;
  const muzzle = sphere(0.04, cream, 10);
  muzzle.position.set(0, 0.01, 0.07);
  head.add(skull, muzzle);
  for (const side of [-1, 1]) {
    const ear = new Mesh(new ConeGeometry(0.025, 0.07, 6), deep);
    ear.position.set(side * 0.045, 0.12, -0.01);
    head.add(ear);
  }
  eyes(head, 0.035, 0.05, 0.065, 0.013);
  const tail = pivot(body, 0, 0.08, -0.1);
  const curl = new Mesh(new TorusGeometry(0.11, 0.05, 8, 18, Math.PI * 1.4), deep);
  curl.rotation.set(0, Math.PI / 2, -0.9);
  curl.position.set(0, 0.13, -0.06);
  tail.add(curl);
  const shakers: Group[] = [];
  const colours = ['#ffd23f', '#ff7ab8'];
  for (const side of [-1, 1]) {
    const hand = pivot(body, side * 0.1, 0.15, 0.06);
    const handle = new Mesh(new CylinderGeometry(0.008, 0.01, 0.09, 5), mat('#8a5a35'));
    handle.position.y = 0.045;
    const ball = sphere(0.035, mat(colours[side < 0 ? 0 : 1]!, { r: 0.4 }), 10);
    ball.position.y = 0.11;
    hand.add(handle, ball);
    shakers.push(hand);
  }
  mergeStatic(body, [head, tail, ...shakers]);
  mergeStatic(head);
  const swish = new Spring(0, { frequency: 2, damping: 0.4 });
  return {
    group,
    update(g) {
      groove(body, head, g, true, -0.05);
      shakers.forEach((hand, index) => {
        // Left on the beat, right on the off-beat: the shake that keeps the eighths going.
        const turn = (g.count + index) % 2 === 0;
        const lift = (turn ? stickLift(g.phase) : 0.4) * g.level;
        hand.rotation.set(-0.5 - lift * 0.8, 0, (index ? -1 : 1) * 0.35);
      });
      const sway = Math.sin(Math.PI * (g.count + g.phase)) * 0.12 * g.level;
      tail.rotation.z = swish.step(g.dt, -sway * 2);
      group.position.y = partyHop(g, 1.5);
    },
  };
}

/** A string of firefly lanterns from a twig to the owl's post, a light chasing along it. */
function fireflies(): Extra {
  const group = new Group();
  const twig = new Mesh(new CylinderGeometry(0.02, 0.03, TWIG_TOP, 6), mat('#6b4a2f'));
  twig.position.set(TWIG_X, TWIG_TOP / 2, BACK);
  group.add(twig);
  const curve = new QuadraticBezierCurve3(
    new Vector3(TWIG_X, TWIG_TOP, BACK),
    new Vector3(0, 1.0, BACK - 0.05),
    new Vector3(OWL_X, OWL_POST + 0.02, BACK),
  );
  const thread = new Mesh(new TubeGeometry(curve, 30, 0.006, 4), mat('#c9b2ff'));
  group.add(thread);
  const lanterns: MeshStandardMaterial[] = [];
  const shape = new SphereGeometry(0.055, 10, 7);
  const count = 7;
  for (let index = 0; index < count; index++) {
    const light = mat('#fff1a8', { emissive: '#ffd36b', e: 0.6 });
    const lamp = new Mesh(shape, light);
    lamp.position.copy(curve.getPoint((index + 1) / (count + 1))).add(new Vector3(0, -0.07, 0));
    lanterns.push(light);
    group.add(lamp);
  }
  return {
    group,
    update(g) {
      // A glow runs along the string, two lanterns a beat.
      const lead = (((g.count + g.phase) * 2) % count) + 0.5;
      lanterns.forEach((light, index) => {
        const gap = Math.min(Math.abs(index - lead), count - Math.abs(index - lead));
        const chase = g.calm ? 0.3 : Math.exp(-gap * gap) * g.level;
        light.emissiveIntensity = 0.55 + chase * 1.6 + g.pulse * 0.3 + (g.party >= 0 ? 0.8 : 0);
      });
    },
  };
}

/** An owl on a post conducting the band: the baton beats out one, two, three, four. */
function owl(): Extra {
  const group = new Group();
  const post = new Mesh(new CylinderGeometry(0.05, 0.07, OWL_POST, 7), mat('#6b4a2f'));
  post.position.y = OWL_POST / 2;
  group.add(post);
  const brown = mat('#8a6440');
  const body = pivot(group, 0, OWL_POST, 0);
  const torso = sphere(0.16, brown);
  torso.scale.set(1, 1.15, 0.9);
  torso.position.y = 0.16;
  const belly = sphere(0.11, mat('#d9b98a'));
  belly.scale.set(0.9, 1.1, 0.5);
  belly.position.set(0, 0.13, 0.08);
  body.add(torso, belly);
  const head = pivot(body, 0, 0.3, 0);
  const skull = sphere(0.13, brown, 14);
  skull.scale.set(1.1, 0.9, 0.9);
  skull.position.y = 0.06;
  head.add(skull);
  const disc = new CircleGeometry(0.05, 14);
  for (const side of [-1, 1]) {
    const face = new Mesh(disc, mat('#f4ead2'));
    face.position.set(side * 0.055, 0.07, 0.115);
    const pupil = sphere(0.022, mat('#1b1410', { r: 0.2 }), 8);
    pupil.position.set(side * 0.055, 0.07, 0.12);
    const tuft = new Mesh(new ConeGeometry(0.03, 0.09, 5), brown);
    tuft.position.set(side * 0.09, 0.16, 0);
    tuft.rotation.z = -side * 0.4;
    head.add(face, pupil, tuft);
  }
  const beak = new Mesh(new ConeGeometry(0.022, 0.06, 5), mat('#e7b53c'));
  beak.rotation.x = Math.PI / 2 + 0.4;
  beak.position.set(0, 0.025, 0.13);
  head.add(beak);
  const wing = pivot(body, 0.15, 0.2, 0.03);
  const feathers = sphere(0.06, mat('#6b4a2f'), 10);
  feathers.scale.set(0.6, 1.2, 0.8);
  feathers.position.y = -0.04;
  const baton = new Mesh(new CylinderGeometry(0.006, 0.006, 0.26, 4), mat('#f4f1ea'));
  baton.position.set(0.05, 0.1, 0.06);
  baton.rotation.z = -0.4;
  wing.add(feathers, baton);
  mergeStatic(body, [head, wing]);
  mergeStatic(head);
  // Where the baton points on each beat of the bar: down, in, out, up.
  const PATTERN: readonly (readonly [number, number])[] = [
    [0.7, 0],
    [0.2, 0.6],
    [0.2, -0.5],
    [-0.5, 0],
  ];
  return {
    group,
    update(g) {
      const beat = ((g.count % 4) + 4) % 4;
      const from = PATTERN[(beat + 3) % 4]!;
      const to = PATTERN[beat]!;
      const p = Math.min(1, g.phase / 0.35);
      const ease = p * p * (3 - 2 * p);
      const live = g.calm ? 0.3 : g.level;
      wing.rotation.x = (from[0] + (to[0] - from[0]) * ease) * live - 0.2;
      wing.rotation.z = (from[1] + (to[1] - from[1]) * ease) * live;
      head.rotation.z = Math.sin(Math.PI * ((g.count + g.phase) / 2)) * 0.12 * g.level;
      head.rotation.x = nod(g.phase) * 0.12 * g.level;
      body.position.y = OWL_POST + partyHop(g, 5) * 0.6;
    },
  };
}

/** A hare on its hind legs, one long ear flopping over, tapping a tambourine between the beats. */
function hare(): Extra {
  const group = new Group();
  const fur = mat('#b9a18a');
  const pale = mat('#f1e6d6');
  const pink = mat('#e9a7a0');
  const body = pivot(group, 0, 0, 0);
  const torso = sphere(0.1, fur);
  torso.scale.set(0.9, 1.35, 0.9);
  torso.position.y = 0.15;
  const belly = sphere(0.075, pale);
  belly.scale.set(0.8, 1.3, 0.6);
  belly.position.set(0, 0.14, 0.05);
  const scut = sphere(0.04, pale, 8);
  scut.position.set(0, 0.07, -0.1);
  body.add(torso, belly, scut);
  for (const side of [-1, 1]) {
    const foot = sphere(0.035, fur, 8);
    foot.scale.set(0.9, 0.5, 2);
    foot.position.set(side * 0.055, 0.016, 0.06);
    body.add(foot);
  }
  const head = pivot(body, 0, 0.29, 0.02);
  const skull = sphere(0.075, fur, 14);
  skull.scale.set(0.95, 1, 1.05);
  skull.position.y = 0.04;
  const muzzle = sphere(0.04, pale, 10);
  muzzle.position.set(0, 0.015, 0.06);
  const nose = sphere(0.012, pink, 8);
  nose.position.set(0, 0.03, 0.1);
  head.add(skull, muzzle, nose);
  eyes(head, 0.045, 0.055, 0.055, 0.013);
  const ears: Group[] = [];
  for (const side of [-1, 1]) {
    const ear = pivot(head, side * 0.03, 0.1, 0);
    const outer = sphere(0.03, fur, 10);
    outer.scale.set(0.8, 3, 0.4);
    outer.position.y = 0.085;
    const inner = sphere(0.02, pink, 8);
    inner.scale.set(0.7, 3.2, 0.4);
    inner.position.set(0, 0.08, 0.008);
    ear.add(outer, inner);
    ears.push(ear);
  }
  const hand = pivot(body, 0.1, 0.19, 0.06);
  const hoop = new Mesh(new TorusGeometry(0.065, 0.012, 6, 20), mat('#c4743a'));
  hoop.position.set(0.05, 0.07, 0.02);
  const skin = new Mesh(new CircleGeometry(0.06, 18), mat('#fff3d6'));
  skin.position.copy(hoop.position);
  hand.add(hoop, skin);
  const gold = mat('#ffd23f', { r: 0.25, emissive: '#7a5200', e: 0.4 });
  for (let index = 0; index < 5; index++) {
    const angle = (index / 5) * Math.PI * 2;
    const jingle = sphere(0.014, gold, 6);
    jingle.position.set(0.05 + Math.cos(angle) * 0.066, 0.07 + Math.sin(angle) * 0.066, 0.02);
    hand.add(jingle);
  }
  const paw = pivot(body, -0.08, 0.2, 0.06);
  const arm = sphere(0.028, fur, 8);
  arm.scale.set(2.4, 0.8, 0.9);
  arm.position.set(0.055, 0.02, 0.06);
  paw.add(arm);
  mergeStatic(body, [head, hand, paw]);
  mergeStatic(head, ears);
  const flop = new Spring(0, { frequency: 2.4, damping: 0.35 });
  return {
    group,
    update(g) {
      groove(body, head, g, true, 0.08);
      // The tambourine rings on two and four, and shakes a little in between.
      const beat = ((g.count % 4) + 4) % 4;
      const tap = (beat % 2 ? stickLift(g.phase) : 0.3) * g.level;
      hand.rotation.z = -0.2 + tap * 0.5;
      paw.rotation.y = 0.5 - tap * 0.9;
      const swing = flop.step(g.dt, Math.sin(Math.PI * (g.count + g.phase)) * 0.18 * g.level);
      ears[0]!.rotation.z = 0.15 + swing * 0.5;
      ears[1]!.rotation.set(0.25, 0, -0.75 + swing);
      group.position.y = partyHop(g, 4);
    },
  };
}

/** A round velvet mole with a pink nose, squeezing a little red accordion in and out. */
function mole(): Extra {
  const group = new Group();
  const velvet = mat('#4a4458');
  const pink = mat('#f0a3a0');
  const red = mat('#d8443f', { r: 0.4 });
  const body = pivot(group, 0, 0, 0);
  const torso = sphere(0.13, velvet);
  torso.scale.set(1, 1.15, 0.9);
  torso.position.y = 0.14;
  body.add(torso);
  const head = pivot(body, 0, 0.27, 0.03);
  const skull = sphere(0.085, velvet, 14);
  skull.position.y = 0.02;
  const snout = new Mesh(new ConeGeometry(0.045, 0.12, 10), velvet);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.01, 0.09);
  const nose = sphere(0.024, pink, 10);
  nose.position.set(0, 0.012, 0.15);
  head.add(skull, snout, nose);
  // Small round glasses: a mole sees little, and hears everything.
  const rim = new TorusGeometry(0.026, 0.005, 5, 16);
  const gold = mat('#ffd23f', { r: 0.3 });
  for (const side of [-1, 1]) {
    const glass = new Mesh(rim, gold);
    glass.position.set(side * 0.036, 0.05, 0.078);
    head.add(glass);
  }
  eyes(head, 0.036, 0.05, 0.07, 0.012);
  const bellows = new Group();
  const folds = new Mesh(new BoxGeometry(0.12, 0.12, 0.07), mat('#f7e3c4'));
  bellows.add(folds);
  for (let index = -1; index <= 1; index++) {
    const fold = new Mesh(new BoxGeometry(0.012, 0.128, 0.078), red);
    fold.position.x = index * 0.035;
    bellows.add(fold);
  }
  bellows.position.set(0, 0.16, 0.14);
  body.add(bellows);
  const sides: Group[] = [];
  for (const side of [-1, 1]) {
    const end = pivot(body, side * 0.08, 0.16, 0.14);
    const box = new Mesh(new BoxGeometry(0.04, 0.15, 0.09), red);
    const paw = sphere(0.036, pink, 8);
    paw.scale.set(0.7, 1, 1);
    paw.position.set(side * 0.03, 0, 0.01);
    end.add(box, paw);
    sides.push(end);
  }
  mergeStatic(body, [head, bellows, ...sides]);
  mergeStatic(head);
  return {
    group,
    update(g) {
      groove(body, head, g, true, 0.06);
      // Out over two beats and in over two: a long breath to every bar.
      const pull = 0.5 - Math.cos((Math.PI * (g.count + g.phase)) / 2) * 0.5 * g.level;
      const wide = 0.75 + pull * 0.75;
      bellows.scale.x = wide;
      sides.forEach((end, index) => {
        const side = index ? 1 : -1;
        end.position.x = side * (0.06 * wide + 0.02);
        end.rotation.z = -side * pull * 0.2;
      });
      group.position.y = partyHop(g, 2);
    },
  };
}

/**
 * The forest band's extras, built once and shown as they join: the cricket, snail, squirrel and
 * woodpecker on the moss in front of the log, the firefly lanterns strung behind it, the owl
 * conducting from its post, and the hare and the mole at the two ends. They play whenever the song grooves, in every level.
 */
export function buildExtras(): BandExtras {
  const group = new Group();
  const members = [
    cricket(),
    snail(),
    woodpecker(),
    squirrel(),
    fireflies(),
    owl(),
    hare(),
    mole(),
  ];
  const [cricketExtra, snailExtra, woodpeckerExtra, squirrelExtra, , owlExtra, ...ends] = members;
  // The small ones stand a size up, so they read next to the musicians on the log.
  for (const small of [cricketExtra, snailExtra, woodpeckerExtra, squirrelExtra, ...ends])
    small!.group.scale.setScalar(FRONT_SCALE);
  cricketExtra!.group.position.set(SLOTS.cricket, 0, FRONT);
  snailExtra!.group.position.set(SLOTS.snail, 0, FRONT);
  squirrelExtra!.group.position.set(SLOTS.squirrel, 0, FRONT);
  woodpeckerExtra!.group.position.set(SLOTS.woodpecker, 0, FRONT - 0.05);
  owlExtra!.group.position.set(OWL_X, 0, BACK);
  ends[0]!.group.position.set(SLOTS.hare, 0, FRONT);
  ends[1]!.group.position.set(SLOTS.mole, 0, FRONT);
  for (const member of members) {
    member.group.visible = false;
    group.add(member.group);
  }
  return {
    group,
    update(g, joined) {
      members.forEach((member, index) => {
        member.group.visible = index < joined;
        if (index < joined) member.update(g);
      });
    },
  };
}
