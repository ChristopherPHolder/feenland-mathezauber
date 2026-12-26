import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { put, ring, startPlay } from './hotel-game';
import { solved } from './hotel-letters';
import { hotelLevels, TOTAL_STAGES } from './hotel-levels';
import { MOST, spotsOf } from './hotel-room';
import { hotelStage, hotelStages, lettersOf } from './hotel-stages';
import { keyOf, type Thing } from './hotel-things';
import { extrasOf, isDone, type Letter, type Say, wantsOf } from './hotel-wishes';

const SEEDS = Array.from({ length: 40 }, (_, n) => n + 1);
const all = (n: number): readonly Letter[] =>
  SEEDS.flatMap((seed) => lettersOf(hotelStages[n - 1]!, seeded(seed * 7919 + n)));
/** What a line speaks of by name. */
const named = (say: Say): readonly Thing[] =>
  [...('thing' in say ? [say.thing] : []), ...('other' in say && 'kind' in say.other ? [say.other] : [])]; // prettier-ignore
const LEVELS = hotelStages.map(({ stage }) => stage);

describe('the levels of The Ghost Hotel', () => {
  it('has a level in the catalog for every stage', () => {
    expect(hotelStages).toHaveLength(TOTAL_STAGES);
    expect(hotelLevels.map(({ id }) => hotelStage(id)?.stage)).toEqual(LEVELS);
    expect(hotelStage('hotel-15')).toBeUndefined();
  });

  it.each(LEVELS)('level %i: every letter can be fulfilled, and is not from the start', (n) => {
    for (const letter of all(n)) {
      const where = solved(letter);
      expect(isDoneAll(letter, letter.start)).toBe(false);
      expect(isDoneAll(letter, where)).toBe(true);
      expect(extrasOf(letter, where)).toEqual([]);
      // The rules let a child get there, too.
      let play = startPlay(letter);
      // First everything out of the way, then everything in its place.
      for (const key of Object.keys(where)) if (play.where[key]) play = put(play, key, null);
      for (const [key, spot] of Object.entries(where)) if (spot) play = put(play, key, spot);
      expect(play.where).toEqual(where);
      expect(ring(play).result).toBe('right');
    }
  });

  it.each(LEVELS)('level %i: a letter can mean only one thing', (n) => {
    for (const letter of all(n)) {
      const { room, things, lines, start } = letter;
      const keys = things.map(keyOf);
      expect(new Set(keys).size).toBe(keys.length);
      expect(Object.keys(start).sort()).toEqual([...keys].sort());
      for (const thing of lines.flatMap(named)) {
        expect(keys).toContain(keyOf(thing));
        const same = things.filter(({ kind }) => kind === thing.kind);
        // "The ball" is the only ball; where there are two, the colour or the size is said.
        if (!thing.color && !thing.size) expect(same).toHaveLength(1);
        else expect(same.every((one) => !!one.color === !!thing.color)).toBe(true);
      }
      const wants = lines.flatMap((say) => wantsOf(letter, say));
      const wanted = wants.map(({ key }) => key);
      // Nothing is wanted twice, and no two lines want something in the same place.
      expect(new Set(wanted).size).toBe(wanted.length);
      for (const { spots } of wants) {
        if (!spots) continue;
        expect(spots.length).toBeGreaterThan(0);
        for (const spot of spots) expect(spotsOf(room)).toContain(spot);
      }
      const used = Object.values(solved(letter)).filter(Boolean);
      for (const spot of used) expect(used.filter((one) => one === spot).length).toBeLessThanOrEqual(MOST); // prettier-ignore
      const chats = lines.flatMap((say) => (say.t === 'chat' ? [say.n] : []));
      expect(new Set(chats).size).toBe(chats.length);
      expect(lines.length - chats.length).toBeGreaterThan(0);
    }
  });

  it.each(LEVELS)('level %i: the trolley is never so full that nobody can see it all', (n) => {
    for (const { things } of all(n)) {
      expect(things.length).toBeGreaterThan(1);
      expect(things.length).toBeLessThanOrEqual(8);
    }
  });

  it.each(LEVELS)('level %i: the guest of the level writes the last letter', (n) => {
    const letters = lettersOf(hotelStages[n - 1]!, seeded(n));
    expect(letters.at(-1)!.guest).toBe(n);
    expect(new Set(letters.map(({ guest }) => guest)).size).toBe(letters.length);
  });
});
const isDoneAll = (letter: Letter, where: Letter['start']) =>
  letter.lines.every((say) => isDone(letter, where, say));
