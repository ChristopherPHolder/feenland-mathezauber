import { describe, expect, it } from 'vite-plus/test';
import { translations } from '../../core/messages/all';
import { buildCase } from './suitcase-room';
import { Kit } from './suitcase-models';
import { stickerSvg } from './suitcase-stickers';
import {
  dragonPicks,
  fillShelf,
  freePlaces,
  goesBack,
  isMastered,
  judgedTurns,
  newPlaces,
  nextLength,
  packOrder,
  packSeconds,
  parseSuitcasePace,
  suitcaseLevels,
  suitcaseStage,
  suitcaseStages,
  swapped,
  swapPlaces,
  thingsOut,
  TRIPS,
  tripStars,
  turnCount,
  turnPoints,
} from './suitcase-levels';

/** A little repeatable random source. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

describe('the trips', () => {
  it('has a level, a title and a help line for each', () => {
    expect(suitcaseLevels.map((level) => level.id)).toEqual(
      suitcaseStages.map((stage) => `suitcase-${stage.stage}`),
    );
    for (const locale of ['en', 'de', 'es', 'fr'] as const)
      for (const level of suitcaseLevels) {
        expect(translations[locale][level.title], `${locale} ${level.id}`).toBeTruthy();
        expect(translations[locale][level.description], `${locale} ${level.id}`).toBeTruthy();
        expect(translations[locale][level.group!], `${locale} ${level.id}`).toBeTruthy();
      }
    expect(suitcaseStage('suitcase-10')?.trip).toBe('rainbow');
    expect(suitcaseStage('suitcase-18')?.trip).toBe('stars');
    expect(suitcaseStage('suitcase-19')?.trip).toBe('mill');
    expect(suitcaseStage('suitcase-21')).toBeUndefined();
  });

  it('plays its twenty trips in this order, the one without an end last', () => {
    expect(suitcaseStages.map((stage) => stage.stage)).toEqual([
      1, 2, 3, 4, 5, 19, 6, 7, 8, 9, 10, 11, 12, 13, 20, 14, 15, 16, 17, 18,
    ]);
  });

  it('has a place on the case and a sticker of its own for each trip', () => {
    expect(new Set(suitcaseStages.map((stage) => stage.trip)).size).toBe(TRIPS.length);
    // Saved stickers go by the level's number, so the trips stand in that order.
    for (const stage of suitcaseStages) expect(TRIPS[stage.stage - 1]).toBe(stage.trip);
    expect(new Set(TRIPS.map(stickerSvg)).size).toBe(TRIPS.length);
    const kit = new Kit();
    const { stickers, dispose } = buildCase(kit);
    expect(stickers).toHaveLength(TRIPS.length);
    stickers.forEach((one, index) => {
      // On the lid, and off its neighbours but for the paper's corners.
      expect(Math.abs(one.position.x) + 0.14).toBeLessThanOrEqual(0.95);
      expect(one.position.z - 0.14).toBeGreaterThan(0);
      expect(one.position.z + 0.14).toBeLessThan(1.12);
      for (const other of stickers.slice(index + 1))
        expect(
          Math.hypot(one.position.x - other.position.x, one.position.z - other.position.z),
        ).toBeGreaterThan(0.26);
    });
    dispose();
    kit.dispose();
  });

  it('brings a few more things to the shelf every turn where everything else is packed', () => {
    const mill = suitcaseStage('suitcase-19')!;
    expect([3, 4, 5, 6].map((length) => thingsOut(mill, length))).toEqual([5, 7, 8, 10]);
    expect(mill.others).toHaveLength(turnCount(mill));
    expect(mill.shelf).toBe(thingsOut(mill, mill.to));
    for (let seed = 1; seed < 60; seed++) {
      const random = seeded(seed * 31);
      let places = freePlaces(mill, [], 5, random);
      for (const out of [5, 7, 8, 10]) {
        places = [...places, ...freePlaces(mill, places, out - places.length, random)];
        expect(new Set(places).size).toBe(out);
        expect(Math.max(...places)).toBeLessThan(mill.shelf);
        const next = newPlaces(places, random, mill.shelf);
        expect(new Set(next).size).toBe(out);
        next.forEach((place, index) => expect(place).not.toBe(places[index]));
        places = next;
      }
    }
    // Everywhere else the shelf is full from the start.
    for (const stage of suitcaseStages.filter((one) => !one.others))
      expect(thingsOut(stage, stage.from)).toBe(stage.shelf);
  });

  it('lets two things change places, further apart later on, and never just back again', () => {
    const circus = suitcaseStage('suitcase-20')!;
    expect(circus.swaps).toHaveLength(turnCount(circus));
    for (let seed = 1; seed < 200; seed++) {
      const random = seeded(seed * 101);
      let list: string[] = [];
      let last: string[] = [];
      for (const [turn, length] of [3, 4, 5, 6].entries()) {
        while (list.length < length) list.push(`thing-${list.length}`);
        const places = swapPlaces(circus, list, last, random);
        expect(places[1] - places[0]).toBe(circus.swaps![turn]);
        const pair = places.map((place) => list[place]);
        expect(pair.every((id) => last.includes(id))).toBe(false);
        const next = swapped(list, places);
        expect([next[places[1]], next[places[0]]]).toEqual(pair);
        // Nobody else moves, and a swap is never the whole list turned round but in the middle.
        next.forEach((id, place) => {
          if (!places.includes(place)) expect(id).toBe(list[place]);
        });
        expect(next).not.toEqual([...list].reverse());
        last = pair;
        list = next;
      }
    }
  });

  it('fills every shelf with different things, enough for the longest list and one to spare', () => {
    for (const stage of suitcaseStages)
      for (let seed = 1; seed < 40; seed++) {
        const things = fillShelf(stage, seeded(seed));
        expect(things, `level ${stage.stage}`).toHaveLength(stage.shelf);
        expect(new Set(things.map((one) => one.id)).size).toBe(stage.shelf);
        if (!stage.endless) expect(stage.shelf).toBeGreaterThan(stage.to);
        if (stage.twins) {
          // Every look-alike has its twins beside it, so its colour matters.
          const tinted = things.filter((one) => one.tint);
          for (const one of tinted)
            expect(tinted.filter((other) => other.kind === one.kind)).toHaveLength(
              stage.twins.tints.length,
            );
          expect(tinted.length).toBeGreaterThan(0);
          // A twin without a colour would be a trap: its name would fit two things.
          for (const one of things.filter((other) => !other.tint))
            expect(tinted.some((other) => other.kind === one.kind)).toBe(false);
        }
      }
  });

  it('blows everything to a new place', () => {
    for (let seed = 1; seed < 60; seed++) {
      const places = [0, 1, 2, 3, 4, 5, 6, 7];
      const next = newPlaces(places, seeded(seed));
      expect([...next].sort((a, b) => a - b)).toEqual(places);
      next.forEach((place, index) => expect(place).not.toBe(places[index]));
    }
  });

  it('lets the child and the dragon take turns once the trip has started', () => {
    const beach = suitcaseStage('suitcase-2')!;
    expect([1, 2, 3, 4, 5].map((length) => dragonPicks(beach, length))).toEqual([
      true,
      false,
      true,
      false,
      true,
    ]);
    const cottage = suitcaseStage('suitcase-1')!;
    expect([1, 2, 3, 4].every((length) => dragonPicks(cottage, length))).toBe(true);
  });

  it('reaches the last list in whole turns, with a free thing left to choose', () => {
    for (const stage of suitcaseStages) {
      expect(Number.isInteger(turnCount(stage)), `level ${stage.stage}`).toBe(true);
      let length = stage.from;
      for (let turn = 1; turn < turnCount(stage); turn++) length = nextLength(stage, length, true);
      expect(length, `level ${stage.stage}`).toBe(stage.to);
      // What stayed at home never comes back, so every turn after the first uses up one more.
      if (stage.staysHome)
        expect(stage.shelf).toBeGreaterThanOrEqual(stage.to + turnCount(stage) - 1);
    }
    expect(turnCount(suitcaseStage('suitcase-11')!)).toBe(4);
  });

  it('turns the list round by surprise, but never three times the same way', () => {
    const harbour = suitcaseStage('suitcase-12')!;
    for (let seed = 1; seed < 80; seed++) {
      const random = seeded(seed * 7919);
      const ways: boolean[] = [];
      for (let turn = 0; turn < turnCount(harbour); turn++)
        ways.push(goesBack(harbour, ways, random));
      expect(new Set(ways).size, `seed ${seed}`).toBe(2);
      ways.forEach((way, index) => {
        if (index > 1) expect(way && ways[index - 1] && ways[index - 2]).toBe(false);
      });
    }
    // Both ways can come first, so there is nothing to get ready for.
    const first = Array.from({ length: 40 }, (_, seed) =>
      goesBack(harbour, [], seeded(seed * 104729 + 1)),
    );
    expect(new Set(first).size).toBe(2);
    expect(goesBack(suitcaseStage('suitcase-2')!, [])).toBe(false);
    expect(goesBack(suitcaseStage('suitcase-14')!, [true, true])).toBe(true);
  });

  it('asks for the same length again after a miss where every list is new', () => {
    const stars = suitcaseStage('suitcase-18')!;
    expect(nextLength(stars, 5, true)).toBe(6);
    expect(nextLength(stars, 5, false)).toBe(5);
    expect(nextLength(suitcaseStage('suitcase-10')!, 5, false)).toBe(6);
    expect(nextLength(suitcaseStage('suitcase-15')!, 5, false)).toBe(6);
  });

  it('packs the last thing first on the way home', () => {
    expect(packOrder(['hat', 'ball', 'key'], false)).toEqual(['hat', 'ball', 'key']);
    expect(packOrder(['hat', 'ball', 'key'], true)).toEqual(['key', 'ball', 'hat']);
  });
});

describe('time, points and stars', () => {
  it('gives more time for longer lists and for calmer paces', () => {
    for (const length of [1, 4, 8, 12]) {
      expect(packSeconds('relaxed', length)).toBeGreaterThan(packSeconds('normal', length));
      expect(packSeconds('normal', length)).toBeGreaterThan(packSeconds('fast', length));
      expect(packSeconds('fast', length + 1)).toBeGreaterThan(packSeconds('fast', length));
    }
    expect(packSeconds('off', 6)).toBe(0);
    expect(parseSuitcasePace('fast')).toBe('fast');
    expect(parseSuitcasePace('warp')).toBe('off');
  });

  it('pays by heart, golden and last cases double', () => {
    const plain = { length: 4, byHeart: false, inTime: false, golden: false, finale: false };
    expect(turnPoints(plain)).toBe(20);
    expect(turnPoints({ ...plain, byHeart: true })).toBe(40);
    expect(turnPoints({ ...plain, byHeart: true, golden: true })).toBe(80);
    expect(turnPoints({ ...plain, byHeart: true, golden: true, finale: true })).toBe(160);
    expect(turnPoints({ ...plain, inTime: true })).toBe(35);
  });

  it('always gives a star, and three for all but one turn by heart', () => {
    const beach = suitcaseStage('suitcase-2')!;
    expect(turnCount(beach)).toBe(4);
    expect([0, 1, 2, 3, 4].map((count) => tripStars(beach, count, 5))).toEqual([1, 1, 2, 3, 3]);
    const endless = suitcaseStage('suitcase-10')!;
    expect([3, 5, 6, 7, 8, 12].map((longest) => tripStars(endless, 0, longest))).toEqual([
      1, 1, 2, 2, 3, 3,
    ]);
    const stars = suitcaseStage('suitcase-18')!;
    expect([4, 5, 6].map((longest) => tripStars(stars, 0, longest))).toEqual([1, 2, 3]);
    expect(isMastered(beach, 2)).toBe(true);
    expect(isMastered(endless, 2)).toBe(false);
  });

  it('hands every list to the play history, but not the ones past three stars', () => {
    const beach = suitcaseStage('suitcase-2')!;
    expect(judgedTurns(beach, [true, false, true])).toEqual([true, false, true]);
    // Lists of 3 to 8 by heart, then three misses at 9, 10 and 11 end the trip.
    const far = [true, true, true, true, true, true, false, false, false];
    expect(judgedTurns(suitcaseStage('suitcase-10')!, far)).toEqual(far.slice(0, 6));
    expect(judgedTurns(suitcaseStage('suitcase-10')!, [true, false, false, false])).toHaveLength(4);
    // 3 to 6 by heart, then three misses at 7: only the lists up to 6 count.
    const stars = suitcaseStage('suitcase-18')!;
    expect(judgedTurns(stars, [true, true, true, true, false, false, false])).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(judgedTurns(stars, [true, false, false, false])).toHaveLength(4);
  });
});
