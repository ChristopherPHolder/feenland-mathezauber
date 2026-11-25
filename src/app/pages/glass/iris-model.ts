import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeStatic } from '../../shared/three/merge-static';

type Point = [number, number, number];
const paint = (color: string) => new MeshStandardMaterial({ color, roughness: 0.65 });

function oval(parent: Group, material: MeshStandardMaterial, position: Point, radii: Point) {
  const mesh = new Mesh(new SphereGeometry(1, 16, 12), material);
  mesh.position.set(...position);
  mesh.scale.set(...radii);
  parent.add(mesh);
  return mesh;
}

function stroke(parent: Group, material: MeshStandardMaterial, radius: number, ...points: Point[]) {
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  parent.add(new Mesh(new TubeGeometry(path, 10, radius, 6, false), material));
}

/** Bow the panes out from the central rib, like the cambered wing of a dragonfly. */
function glassWing(hinge: Group, side: number, upper: boolean) {
  const cells = upper
    ? ['#6ab8cb', '#98dace', '#fae0a8', '#b4d9f3']
    : ['#9594cd', '#cec2ea', '#e6c9da', '#9fbadf'];
  const glass = cells.map(
    (color) =>
      new MeshStandardMaterial({
        color,
        roughness: 0.28,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        side: DoubleSide,
      }),
  );
  const leading = paint('#548899');
  const tipX = upper ? 0.52 : 0.43;
  const tipY = upper ? 0.53 : -0.16;
  const length = Math.hypot(tipX, tipY);
  function point(t: number, across: number): Point {
    const width = Math.sin(Math.PI * t) ** 0.82 * (upper ? 0.14 : 0.095);
    return [
      side * (tipX * t - (across * width * tipY) / length),
      tipY * t + (across * width * tipX) / length + 0.04 * Math.sin(t * Math.PI),
      -0.08 * t * t + (1 - Math.abs(across)) * width * 0.22,
    ];
  }
  // Each band meets the next on a slant. Adjacent panes share their lead seam.
  const bands = [0, 0.34, 0.68, 1];
  for (const edge of [-1, 1]) {
    const boundary = (t: number) => (t === 0 || t === 1 ? t : t - 0.13);
    for (let i = 1; i < bands.length; i++) {
      const start = bands[i - 1],
        end = bands[i];
      const positions: number[] = [];
      for (let j = 0; j < 5; j++) {
        const row = (step: number) => {
          const u = step / 5;
          return [
            point(start + u * (end - start), 0),
            point(boundary(start) + u * (boundary(end) - boundary(start)), edge),
          ];
        };
        const [a, b] = row(j),
          [c, d] = row(j + 1);
        positions.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
      const pane = new BufferGeometry();
      pane.setAttribute('position', new Float32BufferAttribute(positions, 3));
      pane.computeVertexNormals();
      hinge.add(new Mesh(pane, glass[(i + edge + 1) % glass.length]));
      if (end < 1)
        stroke(
          hinge,
          leading,
          0.0045,
          point(end, 0),
          point(end - 0.06, edge * 0.55),
          point(boundary(end), edge),
        );
    }
    stroke(
      hinge,
      leading,
      0.006,
      ...[0, 0.15, 0.35, 0.55, 0.75, 0.91, 1].map((t) => point(t, edge)),
    );
  }
  stroke(hinge, leading, 0.006, ...bands.map((t) => point(t, 0)));
}

function wing(side: number) {
  const hinge = new Group();
  hinge.position.set(side * 0.08, 0.12, -0.08);
  glassWing(hinge, side, true);
  glassWing(hinge, side, false);
  return hinge;
}

export function buildIris() {
  const root = new Group();
  const head = new Group();
  head.position.y = 0.34;
  const skin = paint('#ffc6a1');
  const hair = paint('#dc9b42');
  const highlight = paint('#ffcf74');
  const blue = paint('#6cbcea');
  const teal = paint('#25778e');
  const gold = paint('#e9ab40');
  const ink = paint('#353048');

  oval(head, skin, [0, 0, 0], [0.18, 0.19, 0.155]);
  oval(head, hair, [0, 0.065, -0.038], [0.19, 0.166, 0.146]);
  oval(head, hair, [-0.048, 0.201, -0.075], [0.124, 0.105, 0.114]);
  oval(head, teal, [-0.035, 0.168, -0.069], [0.119, 0.023, 0.11]);
  const fringe = oval(head, highlight, [-0.055, 0.111, 0.107], [0.128, 0.045, 0.041]);
  fringe.rotation.z = 0.34;
  const curl = oval(head, hair, [0.107, 0.089, 0.09], [0.079, 0.045, 0.05]);
  curl.rotation.z = -0.72;
  const eyeBlue = paint('#38708a');
  const white = paint('#fff9e8');
  const cheek = paint('#ef9f86');
  for (const side of [-1, 1]) {
    oval(head, skin, [side * 0.17, 0.002, 0], [0.039, 0.061, 0.032]).rotation.z = -side * 0.48;
    oval(head, white, [side * 0.063, 0.022, 0.14], [0.043, 0.051, 0.021]);
    oval(head, eyeBlue, [side * 0.062 + 0.009, 0.022, 0.157], [0.031, 0.04, 0.012]);
    oval(head, ink, [side * 0.062 + 0.012, 0.025, 0.166], [0.019, 0.028, 0.007]);
    oval(head, white, [side * 0.062 + 0.017, 0.04, 0.172], [0.01, 0.012, 0.006]);
    stroke(
      head,
      hair,
      0.009,
      [side * 0.032, 0.084, 0.142],
      [side * 0.066, 0.091, 0.13],
      [side * 0.095, 0.076, 0.117],
    );
    oval(head, cheek, [side * 0.109, -0.035, 0.117], [0.034, 0.015, 0.011]);
  }
  oval(head, skin, [0, -0.022, 0.154], [0.031, 0.028, 0.028]);
  stroke(head, ink, 0.007, [-0.041, -0.064, 0.14], [0, -0.078, 0.143], [0.042, -0.062, 0.14]);
  // A side braid falls clear of her cheek and follows the turn of her head.
  for (let i = 0; i < 5; i++) {
    const radius = 0.055 - i * 0.006;
    const lock = oval(
      head,
      i % 2 ? highlight : hair,
      [-0.148 - 0.009 * i, 0.055 - i * 0.052, 0.075],
      [radius, 0.055, radius * 0.8],
    );
    lock.rotation.z = i % 2 ? -0.48 : 0.48;
  }
  oval(head, teal, [-0.188, -0.178, 0.075], [0.028, 0.017, 0.025]);
  // A tiny enamel flower pins the braid into the bun.
  const enamel = paint('#ecab91');
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5;
    oval(
      head,
      enamel,
      [-0.134 + Math.sin(angle) * 0.032, 0.192 + Math.cos(angle) * 0.032, 0.021],
      [0.022, 0.033, 0.021],
    ).rotation.z = -angle;
  }
  oval(head, gold, [-0.134, 0.192, 0.045], [0.02, 0.02, 0.012]);
  root.add(head);

  // A fitted bodice above a fluted bell skirt, with a glazier's apron and a brass clasp.
  const profile = [
    [0.23, -0.29],
    [0.25, -0.275],
    [0.225, -0.21],
    [0.15, -0.09],
    [0.086, 0],
    [0.11, 0.11],
    [0.105, 0.16],
    [0.045, 0.19],
  ];
  const dress = new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    48,
  );
  const apron = new LatheGeometry(
    [
      new Vector2(0.248, -0.24),
      new Vector2(0.232, -0.21),
      new Vector2(0.157, -0.09),
      new Vector2(0.093, 0),
    ],
    12,
    -Math.PI / 4,
    Math.PI / 2,
  );
  for (const geometry of [dress, apron]) {
    const vertices = geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        y = vertices.getY(i),
        z = vertices.getZ(i);
      const fold = 1 + Math.max(0, -y) * 0.42 * Math.cos(8 * Math.atan2(x, z));
      vertices.setXYZ(i, x * fold, y, z * fold * 0.82);
    }
    geometry.computeVertexNormals();
  }
  root.add(new Mesh(dress, blue));
  root.add(new Mesh(apron, teal));
  oval(root, teal, [0, 0.083, 0.084], [0.062, 0.088, 0.018]);
  oval(root, gold, [0, 0.002, 0], [0.098, 0.022, 0.086]);
  // Follow the flutes along the lower edge of the apron with a stitched hem.
  const hem: Point[] = [];
  const apronVertices = apron.getAttribute('position');
  const profileLength = apron.parameters.points.length;
  for (let i = 0; i < apronVertices.count; i += profileLength) {
    hem.push([apronVertices.getX(i), apronVertices.getY(i), apronVertices.getZ(i)]);
  }
  stroke(root, gold, 0.007, ...hem);
  oval(root, gold, [0, 0.105, 0.102], [0.023, 0.03, 0.01]);
  for (const side of [-1, 1]) {
    const raised = side > 0;
    const hand: Point = raised ? [0.28, 0.18, 0.11] : [-0.267, 0.036, 0.06];
    stroke(
      root,
      skin,
      0.032,
      [side * 0.09, 0.13, 0],
      [side * 0.18, raised ? 0.068 : 0.02, 0.04],
      hand,
    );
    oval(root, blue, [side * 0.112, 0.12, 0.008], [0.068, 0.069, 0.066]);
    oval(root, skin, hand, [0.039, 0.043, 0.039]);
    const foot: Point = raised ? [0.15, -0.409, -0.17] : [-0.12, -0.535, 0.024];
    stroke(
      root,
      skin,
      0.034,
      [side * 0.083, -0.24, 0],
      [side * 0.098, raised ? -0.385 : -0.37, raised ? 0.064 : 0.022],
      foot,
    );
    oval(root, gold, foot, [0.049, 0.043, 0.089]).rotation.x = raised ? 1.1 : 0.65;
  }
  const wandTip = new Group();
  wandTip.position.set(0.41, 0.42, 0.13);
  stroke(root, gold, 0.013, [0.25, 0.12, 0.1], [0.33, 0.27, 0.115], [0.41, 0.42, 0.13]);
  const star = new Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.033 : 0.073;
    if (i === 0) star.moveTo(0, r);
    else star.lineTo(r * Math.cos(angle), r * Math.sin(angle));
  }
  star.closePath();
  const starMesh = new Mesh(
    new ExtrudeGeometry(star, {
      depth: 0.023,
      bevelThickness: 0.009,
      bevelSize: 0.006,
      bevelSegments: 1,
    }),
    gold,
  );
  wandTip.add(starMesh);
  const wings = [wing(-1), wing(1)];
  root.add(wandTip, ...wings);
  root.rotation.z = -0.085;
  root.scale.setScalar(1.06);
  head.rotation.z = 0.11;
  mergeStatic(root, new Set([head, wandTip, ...wings]));
  return { root, head, wings, wandTip };
}
