import { describe, expect, it } from 'vite-plus/test';
import {
  countBought,
  isItemKey,
  itemGood,
  keepOwned,
  ownedItems,
  parseRoomSave,
  placeItem,
  putBack,
  toyBox,
} from './market-room-arrange';

describe('The hero’s room arrangement', () => {
  it('owns one item per treat on the shelf, more when she bought copies, at most three', () => {
    expect(ownedItems(['apple', 'book'], { apple: 2, book: 9 })).toEqual([
      'apple-1',
      'apple-2',
      'book-1',
      'book-2',
      'book-3',
    ]);
    expect(ownedItems(['kite'], {})).toEqual(['kite-1']);
    expect(ownedItems([], { apple: 2 })).toEqual([]);
  });

  it('counts bought treats in, treating a treat already on the shelf as one', () => {
    const first = countBought({}, [], ['apple', 'apple', 'cookie']);
    expect(first).toEqual({ counts: { apple: 2, cookie: 1 }, added: 3 });
    // Bought before the room counted copies: the shelf already holds one.
    expect(countBought({}, ['honey'], ['honey'])).toEqual({ counts: { honey: 2 }, added: 1 });
    expect(countBought({ apple: 3 }, ['apple'], ['apple'])).toEqual({
      counts: { apple: 3 },
      added: 0,
    });
  });

  it('places from the toy box, and a treat on that spot goes back into the box', () => {
    const placed = placeItem({}, 'apple-1', 'sill-1');
    expect(placed).toEqual({ 'sill-1': 'apple-1' });
    expect(placeItem(placed, 'book-1', 'sill-1')).toEqual({ 'sill-1': 'book-1' });
  });

  it('moves a placed treat, swapping with a treat already on the new spot', () => {
    const placed = { 'sill-1': 'apple-1', 'bed-1': 'teddy-1' } as const;
    expect(placeItem(placed, 'apple-1', 'table-2')).toEqual({
      'table-2': 'apple-1',
      'bed-1': 'teddy-1',
    });
    expect(placeItem(placed, 'apple-1', 'bed-1')).toEqual({
      'sill-1': 'teddy-1',
      'bed-1': 'apple-1',
    });
    expect(placeItem(placed, 'apple-1', 'sill-1')).toBe(placed);
    expect(placeItem(placed, 'apple-1', 'roof')).toBe(placed);
  });

  it('puts a treat back and lists the toy box grouped by treat', () => {
    const placed = putBack({ 'sill-1': 'apple-1', 'bed-1': 'teddy-1' }, 'apple-1');
    expect(placed).toEqual({ 'bed-1': 'teddy-1' });
    expect(toyBox(['apple-1', 'apple-2', 'teddy-1', 'kite-1'], placed)).toEqual([
      { good: 'apple', items: ['apple-1', 'apple-2'] },
      { good: 'kite', items: ['kite-1'] },
    ]);
  });

  it('forgets spots holding treats the hero does not own', () => {
    const placed = { 'sill-1': 'apple-1', 'bed-1': 'apple-2' } as const;
    expect(keepOwned(placed, ['apple-1'])).toEqual({ 'sill-1': 'apple-1' });
    expect(keepOwned(placed, ['apple-1', 'apple-2'])).toBe(placed);
  });

  it('reads item keys and saves, dropping anything that does not fit', () => {
    expect(isItemKey('dragon-3')).toBe(true);
    expect(isItemKey('dragon-4')).toBe(false);
    expect(isItemKey('pony-1')).toBe(false);
    expect(itemGood('dragon-2')).toBe('dragon');
    expect(parseRoomSave(null)).toEqual({ counts: {}, placed: {}, seen: [] });
    expect(parseRoomSave({ version: 2, counts: { apple: 2 } }).counts).toEqual({});
    expect(
      parseRoomSave({
        version: 1,
        counts: { apple: 2, pony: 1, book: 0, kite: 1.5 },
        placed: { 'sill-1': 'apple-1', 'sill-2': 'apple-1', roof: 'book-1', 'bed-1': 'x-1' },
        seen: ['apple-1', 'apple-1', 7],
      }),
    ).toEqual({ counts: { apple: 2 }, placed: { 'sill-1': 'apple-1' }, seen: ['apple-1'] });
  });
});
