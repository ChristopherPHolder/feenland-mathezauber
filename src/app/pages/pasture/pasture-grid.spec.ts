import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { PastureGrid, type Stroke } from './pasture-grid';
import { cellBox, edgeSpot, layoutFor } from './pasture-layout';
import { allCells, fenceLength, type Cells, type Grid } from './pasture-shapes';

const GRID: Grid = { cols: 4, rows: 3 };
const SIZE = { width: 366, height: 434 };

describe('the plot under the finger', () => {
  beforeEach(() => TestBed.inject(LocaleService).select('en'));

  function show(mode: 'cell' | 'row' | 'edge', plot: Cells, laid: Cells = []) {
    const fixture = TestBed.createComponent(PastureGrid);
    const strokes: Stroke[] = [];
    fixture.componentInstance.stroke.subscribe((stroke) => strokes.push(stroke));
    for (const [name, value] of Object.entries({ mode, grid: GRID, plot, laid, ...SIZE }))
      fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const box = root.querySelector('.plot')!;
    const at = layoutFor(SIZE.width, SIZE.height, GRID);
    const point = (type: string, { x, y }: { x: number; y: number }, pointerId = 1) => {
      box.dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId, button: 0 }),
      );
      fixture.detectChanges();
    };
    const middle = (cell: number) => {
      const { x, y, width, height } = cellBox(at, cell);
      return { x: x + width / 2, y: y + height / 2 };
    };
    const key = (name: string) => {
      (root.querySelector('button[tabindex="0"]') as HTMLElement).dispatchEvent(
        new KeyboardEvent('keydown', { key: name, bubbles: true }),
      );
      fixture.detectChanges();
      return Number(root.querySelector<HTMLElement>('button[tabindex="0"]')!.dataset['id']);
    };
    return { fixture, root, strokes, point, middle, at, key };
  }

  it('lays a tile with a tap and picks one up with the next', () => {
    const { strokes, point, middle } = show('cell', allCells(GRID), [5]);
    point('pointerdown', middle(6));
    point('pointerup', middle(6));
    point('pointerdown', middle(5));
    point('pointerup', middle(5));
    expect(strokes).toEqual([
      { id: 6, on: true },
      { id: 5, on: false },
    ]);
  });

  it('goes on with what the finger began, once for each tile', () => {
    const { strokes, point, middle } = show('cell', allCells(GRID), [2]);
    point('pointerdown', middle(0));
    for (const cell of [1, 1, 2, 3, 2, 7]) point('pointermove', middle(cell));
    // A second finger does not join in.
    point('pointermove', middle(9), 2);
    point('pointerup', middle(7));
    point('pointermove', middle(11));
    expect(strokes).toEqual([0, 1, 3, 7].map((id) => ({ id, on: true })));
  });

  it('rolls out rows, and puts a piece of fence on the side nearest to the finger', () => {
    const rows = show('row', allCells(GRID));
    rows.point('pointerdown', rows.middle(6));
    expect(rows.strokes).toEqual([{ id: 1, on: true }]);

    const edges = show('edge', [5, 6]);
    const all = [...edges.root.querySelectorAll('button')];
    expect(all).toHaveLength(fenceLength(GRID, [5, 6]));
    const id = Number(all[2].dataset['id']);
    const spot = edgeSpot(edges.at, id);
    edges.point('pointerdown', { x: spot.x + 3, y: spot.y - 3 });
    expect(edges.strokes).toEqual([{ id, on: true }]);
  });

  it('is one stop for the keyboard; the arrows walk over the plot and skip what is missing', () => {
    const { root, key, strokes } = show('cell', [0, 1, 3, 4, 8]);
    expect(root.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
    expect(key('ArrowRight')).toBe(1);
    expect(key('ArrowRight')).toBe(3);
    expect(key('ArrowLeft')).toBe(1);
    expect(key('ArrowLeft')).toBe(0);
    expect(key('ArrowDown')).toBe(4);
    expect(key('ArrowDown')).toBe(8);
    expect(key('ArrowDown')).toBe(8);
    (root.querySelector('button[tabindex="0"]') as HTMLElement).click();
    expect(strokes).toEqual([{ id: 8, on: true }]);
  });

  it('reaches every side of a fence with the arrows', () => {
    const { root, key } = show('edge', [1, 5, 6]);
    const ids = [...root.querySelectorAll('button')].map((b) => Number(b.dataset['id']));
    const seen = new Set<number>([ids[0]]);
    // A long walk in all directions.
    for (let n = 0; n < 400; n++)
      seen.add(key(['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'][(n * 7 + (n >> 3)) % 4]));
    expect(seen.size).toBe(ids.length);
  });

  it('gives every tile a name and says whether grass lies there', () => {
    const { root } = show('cell', allCells(GRID), [0]);
    const labels = [...root.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'));
    expect(new Set(labels).size).toBe(12);
    expect(root.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
  });
});
