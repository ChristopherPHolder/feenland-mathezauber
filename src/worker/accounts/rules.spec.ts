// @vitest-environment node
import { ApiError } from './http';
import { hashPattern, isPattern, newPattern, verifyPattern } from './patterns';
import { base64url, bearer, newToken, pairingCode, sha256Hex } from './tokens';
import { isUsername, randomUsername } from './usernames';
import {
  parseAvatar,
  parseKidFields,
  parseNewKids,
  parsePlayEvents,
  parseSaveDocs,
  MAX_AVATAR_BYTES,
  NEW_KID_FIELDS,
} from './validation';

/** A whole avatar as the avatar creator sends it. */
const CHILD = {
  v: 2,
  kind: 'rider',
  figure: 'girl',
  skin: '#f7d0b4',
  eyes: '#7d4fd0',
  hair: 'ponytail',
  hairColour: '#9e3e1f',
  freckles: true,
  glasses: 'none',
  top: 'vest',
  topColour: '#8e4ec6',
  bottom: 'leggings',
  bottomColour: '#3b3350',
  shoes: 'boots',
  shoesColour: '#7a4a2b',
  cape: 'cape',
  capeColour: '#8e4ec6',
  gear: true,
  held: 'none',
  hat: 'goggles',
  wings: 'butterfly',
  wingColour: '#ffa6d8',
  dragon: 'star',
  dragonColour: '#8e4ec6',
} as const;

const code = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    if (error instanceof ApiError) return `${error.status} ${error.code}`;
    throw error;
  }
  return 'ok';
};

describe('Account rules', () => {
  it('makes tokens of 32 random bytes and keeps only their SHA-256', async () => {
    const token = newToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newToken()).not.toBe(token);
    expect(await sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    const request = (value: string) =>
      new Request('https://x.dev', { headers: { Authorization: value } });
    expect(bearer(request(`Bearer ${token}`))).toBe(token);
    expect(bearer(request(`Basic ${token}`))).toBeNull();
    expect(bearer(request('Bearer short'))).toBeNull();
    expect(pairingCode()).toMatch(/^\d{6}$/);
  });

  it('draws four-dot patterns and checks them against a salted hash', async () => {
    for (let i = 0; i < 50; i++) {
      const pattern = newPattern();
      expect(pattern).toHaveLength(4);
      expect(isPattern(pattern)).toBe(true);
    }
    const hash = await hashPattern([0, 4, 8, 5]);
    expect(hash).toMatch(/^pbkdf2-sha256\$\d+\$/);
    expect(await hashPattern([0, 4, 8, 5])).not.toBe(hash);
    expect(await verifyPattern([0, 4, 8, 5], hash)).toBe(true);
    expect(await verifyPattern([5, 8, 4, 0], hash)).toBe(false);
    expect(await verifyPattern([0, 4, 8, 5], null)).toBe(false);
  });

  it('never matches a picture password stored before the pattern lock', async () => {
    // The old scheme hashed the bare ids, "0-4-8-5" for this sequence; patterns hash "pattern:…".
    const salt = new Uint8Array(16);
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode('0-4-8-5'),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    const bits = new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 1000 },
        key,
        256,
      ),
    );
    const old = `pbkdf2-sha256$1000$${base64url(salt)}$${base64url(bits)}`;
    expect(await verifyPattern([0, 4, 8, 5], old)).toBe(false);
  });

  it('names children like otter-427 and accepts word-12 to word-1234', () => {
    for (let i = 0; i < 50; i++) expect(randomUsername()).toMatch(/^[a-z]+-[1-9]\d{2}$/);
    expect(isUsername('otter-12')).toBe(true);
    expect(isUsername('otter-1234')).toBe(true);
    expect(isUsername('otter-1')).toBe(false);
    expect(isUsername('Otter-123')).toBe(false);
    expect(isUsername('otter-12345')).toBe(false);
  });

  it('validates profiles field by field', () => {
    const fields = (body: Record<string, unknown>) => () => parseKidFields(body, NEW_KID_FIELDS);
    expect(parseKidFields({ name: '  Mia   Rose ', age: 7, unknown: 'x' }, NEW_KID_FIELDS)).toEqual(
      {
        name: 'Mia Rose',
        age: 7,
      },
    );
    expect(code(fields({ name: '' }))).toBe('400 invalid_name');
    expect(code(fields({ name: 'x'.repeat(31) }))).toBe('400 invalid_name');
    expect(code(fields({ name: 'Mia‮' }))).toBe('400 invalid_name');
    expect(code(fields({ age: 3 }))).toBe('400 invalid_age');
    expect(code(fields({ age: 7.5 }))).toBe('400 invalid_age');
    expect(code(fields({ gender: 'other' }))).toBe('400 invalid_gender');
    expect(code(fields({ colour: 'black' }))).toBe('400 invalid_colour');
    expect(code(fields({ classYear: 5 }))).toBe('400 invalid_class_year');
    expect(code(fields({ birthMonth: 13 }))).toBe('400 invalid_birth_month');
    expect(code(fields({ readAloud: 'yes' }))).toBe('400 invalid_read_aloud');
    expect(parseKidFields({ age: null, gender: null }, NEW_KID_FIELDS)).toEqual({
      age: null,
      gender: null,
    });
  });

  it('accepts only the avatar spec, and lowercases its colours', () => {
    expect(parseAvatar({ ...CHILD, skin: '#F7D0B4', capeColour: '#AA00ff' })).toEqual({
      ...CHILD,
      capeColour: '#aa00ff',
    });
    expect(parseAvatar(null)).toBeNull();
    for (const [part, wrong] of [
      ['kind', 'unicorn'],
      ['hair', 'mohawk'],
      ['hat', 'sombrero'],
      ['dragon', 'kraken'],
      ['cape', 'blanket'],
      ['held', 'sword'],
      ['topColour', 'red'],
      ['eyes', '#12345'],
      ['freckles', 'yes'],
      ['gear', 1],
      ['figure', undefined],
    ] as const) {
      expect(
        code(() => parseAvatar({ ...CHILD, [part]: wrong })),
        part,
      ).toBe('400 invalid_avatar');
    }
    expect(code(() => parseAvatar('{"v":2}'))).toBe('400 invalid_avatar');
    expect(code(() => parseAvatar({ ...CHILD, v: 3 }))).toBe('400 invalid_avatar');
  });

  it('fills in the parts a slightly older avatar creator did not send, and drops unknown ones', () => {
    const later = ['cape', 'capeColour', 'gear', 'held'];
    const older = Object.fromEntries(Object.entries(CHILD).filter(([key]) => !later.includes(key)));
    expect(parseAvatar({ ...older, sparkle: true })).toEqual({
      ...older,
      cape: 'none',
      capeColour: CHILD.topColour,
      gear: false,
      held: 'none',
    });
  });

  it('keeps a first-version avatar from a client that is not updated yet', () => {
    expect(
      parseAvatar({ creature: 'otter', body: '#AA00ff', accent: '#000000', hat: 'crown' }),
    ).toEqual({
      creature: 'otter',
      body: '#aa00ff',
      accent: '#000000',
      hat: 'crown',
    });
    expect(
      code(() => parseAvatar({ creature: 'cat', body: '#000000', accent: '#000000', hat: 'none' })),
    ).toBe('400 invalid_avatar');
    expect(
      code(() => parseAvatar({ creature: 'fairy', body: 'red', accent: '#000000', hat: 'none' })),
    ).toBe('400 invalid_avatar');
    expect(code(() => parseAvatar('{"creature":"fairy"}'))).toBe('400 invalid_avatar');
  });

  it('fits a whole avatar in the size limit', () => {
    expect(new TextEncoder().encode(JSON.stringify(CHILD)).length).toBeLessThan(
      MAX_AVATAR_BYTES / 2,
    );
  });

  it('takes 1 to 40 new kids, with optional UUIDs', () => {
    const kids = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `Kid ${i}` }));
    expect(parseNewKids({ kids: kids(40) })).toHaveLength(40);
    expect(code(() => parseNewKids({ kids: kids(41) }))).toBe('400 invalid_kids');
    expect(code(() => parseNewKids({ kids: [] }))).toBe('400 invalid_kids');
    expect(code(() => parseNewKids({ kids: [{ name: 'A', id: 'not-a-uuid' }] }))).toBe(
      '400 invalid_id',
    );
    const id = '0b6f4f3e-5d1a-4c1e-9e2b-6a7d8c9e0f12';
    expect(
      code(() =>
        parseNewKids({
          kids: [
            { name: 'A', id },
            { name: 'B', id },
          ],
        }),
      ),
    ).toBe('400 duplicate_id');
  });

  it('accepts save docs with feenland keys and string or null values', () => {
    expect(
      parseSaveDocs({
        docs: [
          { key: 'feenland.bakery.v1', value: '{"a":1}' },
          { key: 'feenland.room', value: null },
          { key: 'feenland.bakery.v1', value: '{"a":2}' },
        ],
      }),
    ).toEqual([
      { key: 'feenland.room', value: null },
      { key: 'feenland.bakery.v1', value: '{"a":2}' },
    ]);
    expect(code(() => parseSaveDocs({ docs: [{ key: 'other.key', value: '' }] }))).toBe(
      '400 invalid_key',
    );
    expect(code(() => parseSaveDocs({ docs: [{ key: 'feenland.x', value: { a: 1 } }] }))).toBe(
      '400 invalid_value',
    );
    expect(
      code(() =>
        parseSaveDocs({ docs: [{ key: 'feenland.x', value: 'x'.repeat(256 * 1024 + 1) }] }),
      ),
    ).toBe('400 value_too_large');
    const many = Array.from({ length: 201 }, (_, i) => ({ key: `feenland.k${i}`, value: '' }));
    expect(code(() => parseSaveDocs({ docs: many }))).toBe('400 invalid_docs');
  });

  it('accepts play events with ISO or millisecond start times', () => {
    const now = Date.UTC(2026, 11, 7);
    const event = {
      game: 'bakery',
      level: 'bakery-3',
      seconds: 90,
      correct: 9,
      mistakes: 1,
      stars: 3,
    };
    const [iso, ms] = parsePlayEvents(
      {
        events: [
          { ...event, startedAt: '2026-12-06T10:00:00.000Z' },
          { ...event, startedAt: Date.UTC(2026, 11, 6, 10) },
        ],
      },
      now,
    );
    expect(iso?.startedAt).toBe(Date.UTC(2026, 11, 6, 10));
    expect(ms?.startedAt).toBe(iso?.startedAt);
    const bad = (patch: Record<string, unknown>) => () =>
      parsePlayEvents({ events: [{ ...event, startedAt: now, ...patch }] }, now);
    expect(code(bad({ stars: 4 }))).toBe('400 invalid_stars');
    expect(code(bad({ game: 'Bakery!' }))).toBe('400 invalid_game');
    expect(code(bad({ startedAt: now + 2 * 24 * 3600_000 }))).toBe('400 invalid_started_at');
    expect(code(bad({ seconds: -1 }))).toBe('400 invalid_seconds');
  });
});
