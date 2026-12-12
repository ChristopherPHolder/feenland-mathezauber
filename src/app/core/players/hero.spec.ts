import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { LocaleService } from '../locale';
import { Hero, LUMI_AVATAR } from './hero';
import { defaultAvatar } from './player-colours';
import {
  freshProfile,
  type PlayerProfile,
  type PlayerRegistry,
  TRIAL,
  writeRegistry,
} from './player-storage';
import { Players } from './players';

function heroFor(registry: Partial<PlayerRegistry>, player?: Partial<PlayerProfile>) {
  localStorage.clear();
  const profile = { ...freshProfile('p1', 0, { name: 'Mia' }), ...player };
  writeRegistry(localStorage, {
    version: 1,
    active: 'p1',
    players: [profile],
    trialAvatar: null,
    ...registry,
  });
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [{ provide: Players, useClass: Players }] });
  return TestBed.inject(Hero);
}

describe('Hero', () => {
  it('is the player who plays, with their name, gender and avatar', () => {
    const avatar = {
      creature: 'dragon',
      body: '#3e63dd',
      accent: '#ffc53d',
      hat: 'crown',
    } as const;
    const hero = heroFor({}, { gender: 'boy', avatar });
    expect(hero.name()).toBe('Mia');
    expect(hero.form()).toBe('boy');
    expect(hero.avatar()).toEqual(avatar);
    expect(hero.creature()).toBe('dragon');
  });

  it('has no name in a trial, and plays as the trial avatar', () => {
    const avatar = defaultAvatar('green', 'otter');
    const hero = heroFor({ active: TRIAL, trialAvatar: avatar });
    expect(hero.name()).toBeNull();
    expect(hero.form()).toBe('you');
    expect(hero.avatar()).toEqual(avatar);
  });

  it('falls back to the favourite colour, then to Lumi’s look', () => {
    expect(heroFor({}, { colour: 'purple' }).avatar()).toEqual(defaultAvatar('purple'));
    expect(heroFor({ active: null }).avatar()).toEqual(LUMI_AVATAR);
    expect(heroFor({}, { name: '  ' }).form()).toBe('you');
  });

  it('tells the app’s hero lines about the player', () => {
    heroFor({}, { gender: 'girl' });
    const i = TestBed.inject(LocaleService);
    i.select('en');
    expect(i.t('market3')).toBe('Can Mia buy it?');
    i.select('fr');
    expect(i.t('market3')).toBe('Mia peut-elle l’acheter ?');
  });
});
