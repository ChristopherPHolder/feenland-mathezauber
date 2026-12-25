import { type BufferGeometry, type Color, InstancedMesh, type Material, Matrix4 } from 'three';

/** Every copy of one shape in the scene, placed anew each frame, in one draw. */
export class Stamps {
  readonly mesh: InstancedMesh;
  private count = 0;
  private readonly at = new Matrix4();
  constructor(shape: BufferGeometry, material: Material, most: number) {
    this.mesh = new InstancedMesh(shape, material, most);
    this.mesh.count = 0;
    // Placed all over the picture: the box round the first copy says nothing.
    this.mesh.frustumCulled = false;
  }
  begin() {
    this.count = 0;
  }
  put(parent: Matrix4, local: Matrix4, color?: Color) {
    if (this.count >= this.mesh.instanceMatrix.count) return;
    this.mesh.setMatrixAt(this.count, this.at.multiplyMatrices(parent, local));
    if (color) this.mesh.setColorAt(this.count, color);
    this.count++;
  }
  end() {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
