import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { disposeTree } from '../../shared/three/stage';
import { wallCameraFrame, WALL_FOV, WALL_PITCH } from './wall-camera';
import { BRICK, brickCentre, Castle } from './wall-models';

function corners(box: Box3): Vector3[] {
  return [box.min.x, box.max.x].flatMap((x) =>
    [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => new Vector3(x, y, z))),
  );
}

describe('Magic walls camera framing', () => {
  for (const rows of [2, 3, 4, 5]) {
    for (const [width, height] of [
      [358, 220],
      [343, 180],
      [730, 520],
      [650, 600],
      [430, 320],
      [358, 600],
      [640, 180],
    ]) {
      it(`keeps the ${rows}-row wall, tower tops and fairy inside ${width}x${height}`, () => {
        const castle = new Castle(rows, rows);
        const framing = wallCameraFrame(
          width,
          height,
          rows,
          castle.halfWidth,
          castle.towerX,
          castle.towerTop,
        );
        const camera = new PerspectiveCamera(WALL_FOV, width / height, 0.1, 200);
        camera.position.set(
          framing.lookX,
          framing.lookY + framing.distance * Math.sin(WALL_PITCH),
          framing.distance * Math.cos(WALL_PITCH),
        );
        camera.lookAt(framing.lookX, framing.lookY, 0);
        camera.updateMatrixWorld();
        // The road is background scenery; the plinth and victory flag must fit, and the towers
        // up to their middles (their outer halves may run off a narrow box).
        const [plinth, ...towers] = castle.group.children.slice(0, 3);
        const points = [plinth!, castle.flag].flatMap((object) =>
          corners(new Box3().setFromObject(object)),
        );
        for (const tower of towers) {
          const box = new Box3().setFromObject(tower);
          const middle = (box.min.x + box.max.x) / 2;
          if (middle > 0) box.max.x = middle;
          else box.min.x = middle;
          points.push(...corners(box));
        }
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < rows - row; col++) {
            const centre = brickCentre(row, col, rows);
            const extent = new Vector3(BRICK.w / 2, BRICK.h / 2, BRICK.d / 2);
            points.push(
              ...corners(new Box3(centre.clone().sub(extent), centre.clone().add(extent))),
            );
          }
        }
        const fairy = new Vector3(
          -(castle.halfWidth + 0.15),
          BRICK.base + rows * BRICK.rise + 0.15,
          1.1,
        );
        // Include her sprite and idle bob, rather than just her centre.
        points.push(
          ...corners(
            new Box3(
              fairy.clone().add(new Vector3(-0.8, -0.65, 0)),
              fairy.clone().add(new Vector3(0.8, 0.65, 0)),
            ),
          ),
        );
        try {
          for (const point of points) {
            const projected = point.clone().project(camera);
            expect(
              Math.abs(projected.x),
              `horizontal clipping of ${point.toArray().join(', ')}`,
            ).toBeLessThan(0.98);
            expect(
              Math.abs(projected.y),
              `vertical clipping of ${point.toArray().join(', ')}`,
            ).toBeLessThan(0.98);
          }
        } finally {
          disposeTree(castle.group);
        }
      });
    }
  }

  it('gives a very low box to the bricks, clear of the troll track over them', () => {
    const castle = new Castle(5, 5);
    const { distance, lookX, lookY } = wallCameraFrame(
      320,
      117,
      5,
      castle.halfWidth,
      castle.towerX,
      castle.towerTop,
    );
    const camera = new PerspectiveCamera(WALL_FOV, 320 / 117, 0.1, 200);
    camera.position.set(
      lookX,
      lookY + distance * Math.sin(WALL_PITCH),
      distance * Math.cos(WALL_PITCH),
    );
    camera.lookAt(lookX, lookY, 0);
    camera.updateMatrixWorld();
    const top = new Vector3(0, BRICK.base + 5 * BRICK.rise, BRICK.d / 2).project(camera).y;
    const ground = new Vector3(0, 0, BRICK.d / 2).project(camera).y;
    expect(top).toBeLessThan(0.5);
    expect(ground).toBeGreaterThan(-1);
    // Each of the five rows gets at least a tenth of the box.
    expect((top - ground) / 2).toBeGreaterThan(0.5);
    disposeTree(castle.group);
  });
});
