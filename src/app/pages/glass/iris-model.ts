import {
  CatmullRomCurve3,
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

/** Two cut-glass lobes share a hinge at each shoulder. */
function wing(side: number) {
  const hinge = new Group();
  hinge.position.set(side * 0.08, 0.12, -0.08);
  const lead = paint('#599fba');
  for (const upper of [true, false]) {
    const outline = new Shape();
    outline.moveTo(0, 0);
    if (upper) {
      outline.bezierCurveTo(side * 0.08, 0.31, side * 0.29, 0.52, side * 0.5, 0.53);
      outline.bezierCurveTo(side * 0.52, 0.31, side * 0.31, 0.04, 0, 0);
    } else {
      outline.bezierCurveTo(side * 0.21, 0.1, side * 0.41, 0.02, side * 0.4, -0.17);
      outline.bezierCurveTo(side * 0.25, -0.23, side * 0.08, -0.15, 0, 0);
    }
    const glass = new MeshStandardMaterial({
      color: upper ? '#b7eafb' : '#a59ee6',
      roughness: 0.24,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: DoubleSide,
    });
    hinge.add(new Mesh(new ExtrudeGeometry(outline, { depth: 0.008, bevelEnabled: false }), glass));
    const tip: Point = upper ? [side * 0.49, 0.52, 0.012] : [side * 0.39, -0.16, 0.012];
    stroke(hinge, lead, 0.006, [0, 0, 0.012], [side * 0.22, upper ? 0.16 : -0.05, 0.012], tip);
  }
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
  const white = paint('#fff9e8');
  const cheek = paint('#ef9f86');
  for (const side of [-1, 1]) {
    oval(head, skin, [side * 0.17, 0.002, 0], [0.039, 0.061, 0.032]).rotation.z = -side * 0.48;
    oval(head, white, [side * 0.063, 0.022, 0.14], [0.043, 0.051, 0.021]);
    oval(head, ink, [side * 0.062 + 0.009, 0.022, 0.157], [0.029, 0.04, 0.012]);
    oval(head, white, [side * 0.062 + 0.017, 0.038, 0.169], [0.01, 0.012, 0.006]);
    oval(head, cheek, [side * 0.109, -0.035, 0.117], [0.034, 0.015, 0.011]);
  }
  oval(head, skin, [0, -0.022, 0.154], [0.031, 0.028, 0.028]);
  stroke(head, ink, 0.007, [-0.041, -0.064, 0.14], [0, -0.078, 0.143], [0.042, -0.062, 0.14]);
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
  for (const side of [-1, 1]) {
    const raised = side > 0;
    const hand: Point = raised ? [0.28, 0.18, 0.11] : [-0.227, -0.008, 0.08];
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
    const foot: Point = [side * 0.086, raised ? -0.48 : -0.53, raised ? -0.066 : 0.045];
    stroke(root, skin, 0.034, [side * 0.083, -0.24, 0], [side * 0.083, -0.37, 0.022], foot);
    oval(root, gold, foot, [0.049, 0.043, 0.089]).rotation.x = 0.42;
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
  mergeStatic(root, new Set([head, wandTip, ...wings]));
  return { root, head, wings, wandTip };
}
