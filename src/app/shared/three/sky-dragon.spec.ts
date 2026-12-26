import { Vector3 } from 'three';
import { SkyDragon } from './sky-dragon';
import { Kit } from './toy-kit';

const STEP = 1 / 60;
function fly(dragon: SkyDragon, goal: Vector3, seconds: number, speed = 3) {
  for (let t = 0; t < seconds; t += STEP) {
    dragon.steer(goal, STEP, { speed });
    dragon.animate(STEP);
  }
}

describe('the little dragon', () => {
  it('flies to its goal and stays there', () => {
    const dragon = new SkyDragon(new Kit());
    const goal = new Vector3(3, 2, -1);
    fly(dragon, goal, 4);
    expect(dragon.root.position.distanceTo(goal)).toBeLessThan(0.05);
    expect(dragon.velocity.length()).toBeLessThan(0.05);
  });

  it('heads the way it flies and leans into the turn', () => {
    const dragon = new SkyDragon(new Kit());
    fly(dragon, new Vector3(0, 0, 20), 1.5);
    expect(dragon.root.rotation.y).toBeCloseTo(0, 1);
    // Off to its left (+x when it looks along +z): that wing drops, the other way it is the other.
    fly(dragon, new Vector3(20, 0, dragon.root.position.z), 0.35);
    const left = dragon.root.rotation.z;
    expect(dragon.root.rotation.y).toBeGreaterThan(0.2);
    expect(left).toBeLessThan(-0.1);
  });

  it('never outruns the speed it is given', () => {
    const dragon = new SkyDragon(new Kit());
    for (let t = 0; t < 3; t += STEP) {
      dragon.steer(new Vector3(40, 5, 0), STEP, { speed: 4 });
      expect(dragon.velocity.length()).toBeLessThan(4.05);
    }
  });

  it('holds quite still on a calm screen', () => {
    const dragon = new SkyDragon(new Kit());
    dragon.place(new Vector3(1, 2, 3), 0.5);
    dragon.animate(0, true);
    const before = JSON.stringify(dragon.root.toJSON().object);
    for (let n = 0; n < 5; n++) dragon.animate(0, true);
    expect(JSON.stringify(dragon.root.toJSON().object)).toBe(before);
  });
});
