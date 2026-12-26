import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { faceArt, houseArt, HOUSE_LOOKS } from './post-art';
import { FILM_VILLAGE, filmFrame, filmOf } from './post-films';
import type { PostFrame } from './post-frame';
import { PostMap } from './post-map';
import { PostPlan } from './post-plan';
import { PostStrip } from './post-strip';
import { fieldName, VILLAGERS } from './post-village';

const film = filmOf('lay');
const frame: PostFrame = {
  ...filmFrame(film, film.shots[0]!),
  village: {
    ...FILM_VILLAGE,
    cats: [{ x: 2, y: 2 }],
    winds: [{ at: { x: 4, y: 0 }, to: 3 }],
  },
  loose: [
    { at: { x: 2, y: 0 }, taken: true },
    { at: { x: 0, y: 0 }, taken: false },
  ],
  trail: [
    { x: 1, y: 2 },
    { x: 2, y: 3 },
  ],
};
function show<T>(type: new () => T, inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(type);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, root: fixture.nativeElement as HTMLElement };
}

describe('the houses', () => {
  it('differ by shape and sign, not by colour alone', () => {
    const shapes = VILLAGERS.map((who) =>
      houseArt(who)
        .map((part) => part.d)
        .join(),
    );
    expect(new Set(shapes).size).toBe(VILLAGERS.length);
    expect(new Set(VILLAGERS.map((who) => houseArt(who)[0]!.d)).size).toBeGreaterThan(5);
    expect(
      new Set(
        VILLAGERS.map((who) =>
          faceArt(who)
            .map((part) => part.d)
            .join(),
        ),
      ).size,
    ).toBe(VILLAGERS.length);
    expect(new Set(Object.values(HOUSE_LOOKS).map((look) => JSON.stringify(look))).size).toBe(
      VILLAGERS.length,
    );
  });
});

describe('the flat village', () => {
  it('has everything in its place, and the dragon looking the way it flies', () => {
    const { root } = show(PostMap, { frame });
    expect(root.querySelectorAll('.cat')).toHaveLength(1);
    expect(root.querySelectorAll('.water')).toHaveLength(1);
    expect(root.querySelectorAll('.loose.taken')).toHaveLength(1);
    expect(root.querySelectorAll('.dot')).toHaveLength(2);
    expect(root.querySelectorAll('.wanted')).toHaveLength(1);
    expect(root.querySelector<HTMLElement>('.dragon')!.getAttribute('style')).toContain(
      'rotate(0deg)',
    );
    expect(root.querySelectorAll('.name')).toHaveLength(0);
  });

  it('writes letters and numbers beside it where squares have names', () => {
    const { root } = show(PostMap, { frame: { ...frame, names: true } });
    expect(
      [...root.querySelectorAll('.name')].map((one) => one.textContent!.trim()).sort(),
    ).toEqual(['1', '2', '3', '4', '5', 'A', 'B', 'C', 'D', 'E']);
  });

  it('has signs for north on any side, a rainbow and the numbers of a mail round', () => {
    const { root } = show(PostMap, {
      frame: {
        ...frame,
        compass: { north: 1, letters: ['N', 'O', 'S', 'W'] },
        stops: [
          { who: 'fox', nr: 1, done: true },
          { who: 'bear', nr: 2, done: false },
        ],
        village: {
          ...frame.village,
          rainbow: [
            { x: 0, y: 4 },
            { x: 4, y: 1 },
          ],
        },
      },
    });
    // At the back, on the right, in front, on the left.
    expect([...root.querySelectorAll('.point')].map((one) => one.textContent)).toEqual([
      'W',
      'N',
      'O',
      'S',
    ]);
    expect(root.querySelectorAll('.band')).toHaveLength(6);
    expect([...root.querySelectorAll('.stop text')].map((one) => one.textContent)).toEqual([
      '✓',
      '2',
    ]);
    expect(root.querySelectorAll('.wanted')).toHaveLength(2);
  });

  it('gives nothing away on the plan: all roofs alike, no dragon, no wanted house', () => {
    const { root } = show(PostMap, { frame, plan: true });
    expect(root.querySelectorAll('.roof')).toHaveLength(FILM_VILLAGE.houses.length);
    expect(root.querySelector('.dragon')).toBeNull();
    expect(root.querySelector('.wanted')).toBeNull();
    expect(root.querySelector('.dot')).toBeNull();
  });
});

describe('the weather over the flat village', () => {
  it('draws the clouds in with the time, and rains at the end of it', () => {
    const { root, fixture } = show(PostMap, { frame: { ...frame, sky: 0.9 } });
    const gloom = () => Number(root.style.getPropertyValue('--gloom'));
    const early = gloom();
    expect(root.classList).not.toContain('is-late');
    expect(root.querySelector('.rainfall')).toBeNull();

    fixture.componentRef.setInput('frame', { ...frame, sky: 0.1 });
    fixture.detectChanges();
    expect(gloom()).toBeGreaterThan(early);
    expect(root.classList).toContain('is-late');

    fixture.componentRef.setInput('frame', { ...frame, sky: 0, rain: true });
    fixture.detectChanges();
    expect(root.querySelector('.rainfall')).not.toBeNull();
    // Everybody has an umbrella, so none of them points at the house.
    expect(root.querySelectorAll('.umbrella').length).toBe(frame.village.houses.length);
    expect(root.querySelector('.hat')).not.toBeNull();
  });

  it('has no weather without a timer, nor on the plan', () => {
    const { root } = show(PostMap, { frame: { ...frame, sky: null, rain: false } });
    expect(root.querySelector('.weather')).toBeNull();
    const plan = show(PostMap, { frame: { ...frame, rain: true }, plan: true }).root;
    expect(plan.querySelector('.weather, .umbrella, .puddle')).toBeNull();
  });
});

describe('the plan on the desk', () => {
  it('has a button on every roof, named by its square on the plan', () => {
    const picked: string[] = [];
    const { fixture, root } = show(PostPlan, {
      frame,
      asks: true,
      label: 'Plan',
      houseLabel: 'House {n}',
      tried: ['bear'],
    });
    fixture.componentInstance.pick.subscribe((who) => picked.push(who));
    const spots = [...root.querySelectorAll<HTMLButtonElement>('.spot')];
    expect(spots.map((spot) => spot.getAttribute('aria-label'))).toEqual([
      'House B4',
      'House D4',
      'House A3',
      'House E2',
    ]);
    expect(spots[1]!.getAttribute('aria-disabled')).toBe('true');
    spots[2]!.click();
    expect(picked).toEqual(['hedgehog']);
  });

  it('turns the buttons along with the plan', () => {
    const { root } = show(PostPlan, { frame, asks: true, label: 'Plan', turn: 1 });
    const fox = [...root.querySelectorAll<HTMLElement>('.spot')].map(
      ({ style }) => `${style.gridColumn}/${style.gridRow}`,
    );
    // The fox lives at (1, 1): a quarter turn to the right puts it at (3, 1).
    expect(fox).toContain('4/2');
    expect(fieldName({ x: 3, y: 1 })).toBe('D4');
  });
});

describe('the laid way', () => {
  const inputs = {
    tokens: ['ahead', 'open', 'left', 'close'],
    names: ['one', 'two', 'three', 'four'],
    label: 'Your way',
    endLabel: 'Go on at the end',
    moves: true,
  };

  it('lights the card being flown and names every place', () => {
    const { root } = show(PostStrip, { ...inputs, lit: 2, round: '2/3', busy: true });
    const tiles = [...root.querySelectorAll('.tile')];
    expect(tiles.map((tile) => tile.getAttribute('aria-label'))).toEqual([
      'one',
      'two',
      'three',
      'four',
      'Go on at the end',
    ]);
    expect(root.querySelectorAll('.lit')).toHaveLength(1);
    expect(tiles[2]!.getAttribute('aria-current')).toBe('step');
    expect(root.querySelectorAll('.in-loop')).toHaveLength(3);
    expect(root.querySelector('.end')!.textContent!.trim()).toBe('2/3');
  });

  it('writes the number of a loop at its end, and keeps the gap for one inside it', () => {
    const { root, fixture } = show(PostStrip, { ...inputs, tokens: ['open', 'left', 'gap'] });
    expect(root.querySelectorAll('.in-loop')).toHaveLength(3);
    expect(root.querySelector('.end')).toBeNull();
    fixture.componentRef.setInput('tokens', ['open', 'left', 'x4']);
    fixture.detectChanges();
    expect(root.querySelector('.end')!.textContent!.trim()).toBe('×4');
  });

  it('tells which place was tapped, and null for its end', () => {
    const { fixture, root } = show(PostStrip, inputs);
    const taps: (number | null)[] = [];
    fixture.componentInstance.tap.subscribe((at) => taps.push(at));
    root.querySelectorAll<HTMLButtonElement>('.tile')[2]!.click();
    root.querySelector<HTMLButtonElement>('.end-place')!.click();
    expect(taps).toEqual([2, null]);
  });

  it('finds the gap a card is dragged into, also in the second row', () => {
    const { fixture, root } = show(PostStrip, inputs);
    [...root.querySelectorAll('.tile:not(.end-place)')].forEach((tile, index) => {
      const [left, top] = [(index % 2) * 50, Math.floor(index / 2) * 50];
      tile.getBoundingClientRect = () =>
        ({ left, top, width: 44, height: 44, right: left + 44, bottom: top + 44 }) as DOMRect;
    });
    const at = (x: number, y: number, inside = true) =>
      fixture.componentInstance.landing({ x, y, inside });
    expect(at(5, 20)).toBe(0);
    expect(at(40, 20)).toBe(1);
    expect(at(90, 20)).toBe(2);
    expect(at(5, 70)).toBe(2);
    expect(at(90, 70)).toBe(4);
    expect(at(5, 20, false)).toBeNull();
  });
});
