import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { askText, missingSaid, tapSaid, troubleSaid } from './wild-ask';
import { answerOf, change, startDay, startPlay, tap, type WildPlay } from './wild-game';
import { GAPS_4, type KindId, type Place, PLACES, WINTERS_4 } from './wild-kinds';
import { wildText } from './wild-messages';
import { openRound, type TaskSpec, type WildTask } from './wild-stages';

const home = (...kinds: readonly KindId[]): readonly Place[] =>
  PLACES.filter((place) => place.kinds.join() === kinds.join()).slice(0, 1);
const MEADOW = home('clover', 'hare', 'fox');
const FROGS = home('grass', 'grasshopper', 'frog', 'snake');
const task = (spec: TaskSpec, fits: (task: WildTask) => boolean = () => true): WildPlay => {
  for (let seed = 1; ; seed++) {
    const [one] = openRound({ tasks: [spec] }, seeded(seed));
    if (fits(one!)) return startPlay(one!);
  }
};
const put = (play: WildPlay, kind: KindId, n: number): WildPlay => {
  for (let i = 0; i < n; i++) {
    const next = change(play, kind, 1);
    if (typeof next === 'string') throw new Error(next);
    play = next;
  }
  return play;
};
const settle = task({ kind: 'settle', from: MEADOW, hunters: 1, spare: 1 });

describe('what is asked and said', () => {
  it('names the hunters and how much they eat', () => {
    expect(askText('en', settle)).toBe('The fox wants to live here. Who else has to move in?');
    const two = task({ kind: 'settle', from: MEADOW, hunters: 2, spare: 1, eats: 2 });
    expect(askText('en', two)).toContain('2 foxes');
    expect(askText('en', two)).toContain('eats 2 a day');
  });

  it('says what is new in the later places, without the number that is asked for', () => {
    const gap = task({ kind: 'gap', from: GAPS_4.filter((one) => one.gap === 'frog') });
    expect(askText('en', gap)).toBe('Who is missing here? It eats the grasshoppers, and the grass snakes eat it.'); // prettier-ignore
    const scarce = task({ kind: 'between', from: MEADOW, hunters: 1, slack: 0 });
    expect(askText('en', scarce)).toMatch(/^No more clover will grow here\./);
    expect(askText('en', scarce)).not.toMatch(/\d/);
    const guest = task({ kind: 'guest', from: MEADOW, spare: 1 });
    expect(askText('en', guest)).toContain('Now there are 2 foxes.');
    const other = task({ kind: 'guest', from: home('clover', 'hare', 'mouse', 'fox', 'owl'), spare: 1 }); // prettier-ignore
    expect(askText('en', other)).toMatch(/^The barn owl wants to live here too!/);
    const winter = task({ kind: 'winter', from: WINTERS_4.slice(0, 1) });
    expect(askText('en', winter)).toBe(wildText('en', 'askFlies'));
    expect(askText('en', tap(winter, 'swallow').play)).toBe(wildText('en', 'askSleeps'));
    const bees = put(task({ kind: 'settle', from: home('clover', 'bee', 'hare'), hunters: 2, spare: 1 }), 'clover', 4); // prettier-ignore
    const { day, play } = startDay(put(bees, 'bee', 1));
    expect(troubleSaid('en', day, play)).toEqual({ key: 'missAlone', values: { them: 'the clover' } }); // prettier-ignore
  });

  it('says who is hungry, and of whom nobody is left', () => {
    expect(missingSaid('en', settle)?.values).toEqual({ them: 'the clover and the hares' });
    const said = (hares: number, clover: number) => {
      const play = put(put(settle, 'hare', hares), 'clover', clover);
      const { day } = startDay(play);
      const trouble = troubleSaid('en', day, play);
      return trouble && wildText('en', trouble.key, trouble.values);
    };
    expect(said(2, 1)).toBe('There is not enough to eat for the hares!');
    expect(said(2, 2)).toMatch(/^The clover: all eaten up!/);
    expect(said(1, 2)).toMatch(/^The hares: all eaten up!/);
    expect(said(2, 3)).toBeNull();
  });

  it('says why a card is not the one, without naming the one that is', () => {
    const taps = (play: WildPlay, kind: KindId) => {
      const said = tapSaid('en', { before: play, kind, result: tap(play, kind).result });
      return said && wildText('en', said.key, said.values);
    };
    const chain = task({ kind: 'chain', from: MEADOW });
    expect(taps(chain, 'fox')).toBe(wildText('en', 'missPlant'));
    const grown = tap(chain, 'clover').play;
    expect(taps(grown, 'fox')).toBe('The foxes do not eat the clover.');
    expect(taps(grown, 'hare')).toBe('Yes, the hares eat the clover!');

    const frogs = (one: WildTask) => one.kind === 'gone' && one.lost === 'frog';
    const hungry = task({ kind: 'gone', from: FROGS, asks: 'hungry' }, frogs);
    expect(answerOf(hungry)).toBe('snake');
    expect(taps(hungry, 'grasshopper')).toBe('The grasshoppers can still eat the grass.');
    const more = task({ kind: 'gone', from: FROGS, asks: 'more' }, frogs);
    expect(answerOf(more)).toBe('grasshopper');
    expect(taps(more, 'snake')).toBe('The grass snakes used to eat the frogs. Now they have less!');
    expect(taps(more, 'grass')).toBe('The frogs did not eat the grass.');
  });
});
