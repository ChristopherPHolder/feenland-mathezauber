import {
  Color,
  CatmullRomCurve3,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { ParticleShape, ParticleSystem } from './particles';

const mint = new Color('#80fff1');
const trail = 42;

// Local forward is +Y. The forewing sweeps out to a point and the hindwing
// tapers into the long curling tail of a luna moth.
function wing() {
  const shape = new Shape();
  shape.moveTo(0, 0.15);
  shape.bezierCurveTo(0.26, 0.65, 0.85, 0.82, 1.14, 0.79);
  shape.bezierCurveTo(1, 0.54, 1.15, 0.06, 0.63, -0.04);
  shape.bezierCurveTo(0.98, -0.28, 0.54, -0.74, 0.94, -1.03);
  shape.bezierCurveTo(0.56, -0.97, 0.61, -0.58, 0.35, -0.53);
  shape.quadraticCurveTo(0.05, -0.51, 0, 0.03);
  const geometry = new ShapeGeometry(shape);
  geometry.rotateY(-Math.PI / 2);
  // Paint the eyespots and fine veins in the wing's own coordinates.
  const material = new ShaderMaterial({
    side: DoubleSide,
    vertexShader: `
 varying vec2 wing;
 void main(){
 wing=position.zy;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `
 varying vec2 wing;
 void main(){
 float r=length(wing);
 float angle=atan(wing.y-.06,wing.x);
 float vein=pow(.5+.5*cos(angle*26.+3.*r),18.);
 vec3 color=mix(vec3(.03,.16,.68),vec3(.08,1.,.85),smoothstep(.05,.94,r));
 color+=vec3(.52,.3,.06)*smoothstep(.86,1.25,r);
 color+=.26*vein;
 float spot=min(length(wing-vec2(.65,.34)),length(wing-vec2(.46,-.25)));
 color=mix(vec3(1.,.76,.18),color,smoothstep(.095,.12,spot));
 color=mix(vec3(.04,.08,.36),color,smoothstep(.052,.073,spot));
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
  });
  return new Mesh(geometry, material);
}

/** A visitor crosses the valley once every other reward cycle. */
export class MoonMoth extends Group {
  private readonly left = wing();
  private readonly right = this.left.clone();
  private readonly dust = new ParticleSystem({
    capacity: trail + 1,
    pinned: trail,
    blending: 'additive',
  });
  private readonly body = new Group();
  constructor() {
    super();
    this.add(this.body, this.dust);
    const silk = new MeshBasicMaterial({ color: '#fff6b8' });
    const thorax = new Mesh(new SphereGeometry(0.08, 14, 10), silk);
    thorax.scale.y = 4;
    this.body.add(this.left, this.right, thorax);
    this.right.scale.z = -1;
    for (const side of [-1, 1]) {
      const arc = new CatmullRomCurve3([
        new Vector3(0, 0.26, 0),
        new Vector3(0.1, 0.45, 0.08 * side),
        new Vector3(0.12, 0.54, 0.22 * side),
      ]);
      this.body.add(new Mesh(new TubeGeometry(arc, 10, 0.014, 5), silk));
    }
  }

  fly(seconds: number) {
    this.visible = seconds >= 0 && seconds < 6;
    if (!this.visible) return;
    const u = seconds / 5;
    const bank = 0.45 * Math.sin(u * 9);
    const flap = 0.9 * Math.sin(seconds * 13) * (0.65 + 0.35 * Math.cos(seconds * 3));
    this.body.position.set(u * 18 - 9, this.altitude(u), -0.5);
    this.body.rotation.set(1.02 + bank, 0.18 + bank, -Math.PI / 2 + 0.24 * Math.cos(u * 11));
    this.body.scale.setScalar(0.36 + 0.24 * Math.sin(u * Math.PI));
    this.left.rotation.y = flap;
    this.right.rotation.y = -flap;
    for (let i = 0; i < trail; i++) {
      const age = i / trail;
      const past = u - age * 0.17;
      this.dust.pin(
        i,
        past * 18 - 9,
        this.altitude(past) + age * 0.24 * Math.sin(i * 42) - age * age * 0.45,
        -0.5,
        0.16 + 0.15 * Math.sin(i * 7) ** 2,
        mint,
        1 - age,
        i % 5 ? ParticleShape.Glow : ParticleShape.Sparkle,
      );
    }
    this.dust.update(0);
  }

  private altitude(u: number) {
    return 1.68 + 0.46 * Math.sin(u * 11) + 0.13 * Math.sin(u * 31);
  }
}
