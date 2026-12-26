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
const stageOf = (n: number) => hotelStage(`hotel-${n}`)!;
const all = (n: number): readonly Letter[] =>
  SEEDS.flatMap((seed) => lettersOf(stageOf(n), seeded(seed * 7919 + n)));
/** Every line of this kind in the letters of a level, with its letter. */
const says = <T extends Say['t']>(n: number, t: T) =>
  all(n).flatMap(
    (letter) =>
    letter.lines.flatMap((say) => (say.t === t ? [{ letter, say: say as Extract<Say, { t: T }> }] : [])), // prettier-ignore
  );
/** What a line speaks of by name. */
const named = (say: Say): readonly Thing[] =>
  [...('thing' in say ? [say.thing] : []), ...('other' in say && 'kind' in say.other ? [say.other] : []), ...('others' in say ? say.others : [])]; // prettier-ignore
const LEVELS = hotelStages.map(({ stage }) => stage);

describe('the levels of The Ghost Hotel', () => {
  it('has a level in the catalog for every stage', () => {
    expect(hotelStages).toHaveLength(TOTAL_STAGES);
    expect(hotelLevels.map(({ id }) => hotelStage(id)?.stage)).toEqual(LEVELS);
    expect([...LEVELS].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, n) => n + 1));
    expect(LEVELS.at(-1)).toBe(14);
    expect(hotelStage('hotel-21')).toBeUndefined();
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
    const letters = lettersOf(stageOf(n), seeded(n));
    expect(letters.at(-1)!.guest).toBe(n);
    expect(new Set(letters.map(({ guest }) => guest)).size).toBe(letters.length);
  });
});
describe('the levels with something of their own', () => {
  it('in the same place: of something that is there, or that another line puts there', () => {
    const found = says(15, 'same');
    for (const { letter, say } of found) {
      const other = keyOf(say.other);
      const wants = letter.lines.filter((one) => one.t !== 'same').flatMap((one) => wantsOf(letter, one)); // prettier-ignore
      const wanted = wants.some(({ key }) => key === other);
      expect(wanted).toBe(!letter.start[other]);
      expect(letter.start[keyOf(say.thing)]).toBeNull();
      // Something else lies in the room, too: seeing only what is there does not help.
      expect(Object.values(letter.start).filter(Boolean).length).toBeGreaterThan(wanted ? 0 : 1);
      // Wherever they are together, the line is right.
      const spot = spotsOf(letter.room)[0]!;
      const together = { ...letter.start, [other]: spot, [keyOf(say.thing)]: spot };
      expect(isDone(letter, together, say)).toBe(true);
      expect(isDone(letter, { ...together, [other]: null }, say)).toBe(false);
    }
    expect(found.length).toBeGreaterThan(SEEDS.length * 4);
  });

  it('the sofa stands only in its own level, and most letters are about it', () => {
    for (const n of LEVELS)
      for (const { room } of all(n)) expect(room.floor.includes('sofa')).toBe(n === 16);
    const about = all(16).filter(({ lines }) => JSON.stringify(lines).includes('"sofa"'));
    expect(about.length).toBeGreaterThan(SEEDS.length * 4 * 0.8);
  });

  it('neither … nor: exactly one of the kind is left over', () => {
    for (const { letter, say } of says(17, 'neither')) {
      const same = letter.things.filter(({ kind }) => kind === say.thing.kind).map(keyOf);
      const not = say.others.map(keyOf);
      expect(same).toHaveLength(3);
      expect(same.filter((key) => !not.includes(key))).toEqual([keyOf(say.thing)]);
    }
  });

  it('an ink blot is on a piece that stands in the room', () => {
    const found = says(18, 'blot');
    for (const { letter, say } of found) {
      expect(say.claim.rel).not.toBe('between');
      expect(wantsOf(letter, say)[0]!.spots!.length).toBeGreaterThan(0);
    }
    expect(new Set(found.map(({ say }) => say.claim.piece)).size).toBe(7);
  });

  it('swapping: nothing new is wanted where something is taken away', () => {
    for (const { letter, say } of says(19, 'swap')) {
      const [one, two] = [keyOf(say.thing), keyOf(say.other)];
      const where = solved(letter);
      expect([where[one], where[two]]).toEqual([letter.start[two], letter.start[one]]);
      expect(where[one]).not.toBe(where[two]);
    }
    for (const { letter, say } of says(19, 'move')) {
      const from = wantsOf(letter, say).map(({ key }) => letter.start[key]);
      expect(from.length).toBeGreaterThan(0);
      expect(Object.values(solved(letter))).not.toContain(from[0]);
    }
    for (const { letter, say } of says(19, 'stay'))
      expect(solved(letter)[keyOf(say.thing)]).toBe(letter.start[keyOf(say.thing)]);
  });

  it('a P.S. takes back a line that stands before it', () => {
    const sorts = new Set<string>();
    for (const letter of all(20)) {
      const ps = letter.lines.at(-1)!;
      const [once, more] = letter.lines.filter(({ t }) => t === 'once');
      if (ps.t !== 'ps' || once?.t !== 'once') throw new Error('No P.S.');
      expect(more).toBeUndefined();
      expect(letter.lines.filter(({ t }) => t === 'ps')).toHaveLength(1);
      sorts.add(ps.sort);
      const old = keyOf(once.thing);
      // Whoever does what the first line says, and stops reading there, has it wrong.
      const spot = wantsOf(letter, { ...once, t: 'put' })[0]!.spots![0]!;
      const hasty = { ...solved(letter), [old]: spot };
      expect(isDone(letter, hasty, ps)).toBe(false);
      expect(isDone(letter, hasty, once)).toBe(false);
      expect(isDone(letter, solved(letter), once)).toBe(true);
      expect(solved(letter)[old]).not.toBe(spot);
    }
    expect([...sorts].sort()).toEqual(['none', 'other', 'place']);
  });
});
const isDoneAll = (letter: Letter, where: Letter['start']) =>
  letter.lines.every((say) => isDone(letter, where, say));
