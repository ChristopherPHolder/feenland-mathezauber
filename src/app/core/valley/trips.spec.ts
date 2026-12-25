import { describe, expect, it } from 'vite-plus/test';
import {
  FIRST_TRIP,
  freshTrips,
  isBack,
  LONGEST_TRIP,
  MAX_WIND,
  offers,
  openCard,
  parseTrips,
  send,
  showInGlobe,
  travel,
  tripLength,
  Trips,
} from './trips';

const PLACES = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => `place-${id}`);
const fly = (trips: Trips, place: string, dragon = 'ember') =>
  openCard(travel(send(trips, dragon, place), LONGEST_TRIP));

describe('dragon trips', () => {
  it('takes one new star for each leg, then the postcard can be opened', () => {
    let trips = send(freshTrips, 'ember', 'market');
    trips = travel(trips, FIRST_TRIP - 1);
    expect(isBack(trips)).toBe(false);
    expect(openCard(trips)).toBe(trips);
    trips = travel(trips, 1);
    expect(isBack(trips)).toBe(true);
    trips = openCard(trips);
    expect(trips).toMatchObject({ out: null, flown: 1, globe: 'market' });
    expect(trips.cards).toEqual([{ place: 'market', dragon: 'ember' }]);
  });

  it('keeps stars nobody flew with as wind, which never flies the whole way', () => {
    const trips = travel(freshTrips, 50);
    expect(trips.wind).toBe(MAX_WIND);
    const sent = send(trips, 'ember', 'market');
    expect(sent.wind).toBe(0);
    expect(sent.out!.legs).toBe(sent.out!.needed - 1);
    expect(travel(sent, 3).wind).toBe(2);
  });

  it('nobody else leaves while a dragon is out', () => {
    const trips = send(freshTrips, 'ember', 'market');
    expect(send(trips, 'fern', 'clock-tower')).toBe(trips);
  });

  it('gets a little longer with every trip, up to a limit', () => {
    const lengths = Array.from({ length: 20 }, (_, flown) => tripLength({ ...freshTrips, flown }));
    expect(lengths[0]).toBe(FIRST_TRIP);
    expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    expect(Math.max(...lengths)).toBe(LONGEST_TRIP);
  });

  it('offers three places without a card, the same ones until the trip is over', () => {
    let trips = freshTrips;
    const seen: string[] = [];
    for (let i = 0; i < PLACES.length; i++) {
      const offered = offers(trips, PLACES);
      expect(offered).toEqual(offers(travel(trips, 1), [...PLACES].reverse()));
      expect(offered).toHaveLength(3);
      expect(seen).not.toContain(offered[0]);
      seen.push(offered[0]!);
      trips = fly(trips, offered[0]!);
    }
    expect(trips.cards).toHaveLength(PLACES.length);
    // With the album full the dragons fly on: the card then shows the last visitor.
    const again = fly(trips, offers(trips, PLACES)[0]!, 'fern');
    expect(again.cards).toHaveLength(PLACES.length);
    expect(again.cards[0]!.dragon).toBe('fern');
  });

  it('shows only places with a card in the snow globe', () => {
    const trips = fly(fly(freshTrips, 'market'), 'garden');
    expect(showInGlobe(trips, 'market').globe).toBe('market');
    expect(showInGlobe(trips, 'moon').globe).toBe('garden');
  });

  it('reads its own save back and leaves out what is damaged', () => {
    const trips = send(fly(fly(freshTrips, 'market'), 'garden'), 'fern', 'clock-tower');
    expect(parseTrips(JSON.parse(JSON.stringify(trips)))).toEqual(trips);
    expect(parseTrips(null)).toEqual(freshTrips);
    expect(
      parseTrips({
        version: 1,
        out: { dragon: 5, place: 'x', legs: 1, needed: 3 },
        wind: 99,
        flown: -2,
        cards: [{ place: 'market', dragon: 'ember' }, { place: 3 }, null],
        globe: 'nowhere',
      }),
    ).toEqual({
      ...freshTrips,
      wind: MAX_WIND,
      cards: [{ place: 'market', dragon: 'ember' }],
    });
  });
});
