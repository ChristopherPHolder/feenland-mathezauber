import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router, RouteReuseStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LevelReuse } from './level-reuse';

let made = 0;
let left = 0;

@Component({ template: 'level' })
class Game {
  constructor() {
    made++;
  }
  ngOnDestroy() {
    left++;
  }
}

/** Goes through the browser's history and waits until the router has followed. */
async function travel(go: (location: Location) => void) {
  const { events } = TestBed.inject(Router);
  const arrived = firstValueFrom(events.pipe(filter((event) => event instanceof NavigationEnd)));
  go(TestBed.inject(Location));
  await arrived;
}

describe('LevelReuse', () => {
  beforeEach(() => {
    made = 0;
    left = 0;
    TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        provideRouter([{ path: 'adventure/:id', component: Game }]),
        { provide: RouteReuseStrategy, useExisting: LevelReuse },
      ],
    });
  });

  it('keeps the game when a level is picked, and builds it afresh on Back and Forward', async () => {
    const harness = await RouterTestingHarness.create();
    TestBed.inject(Router).setUpLocationChangeListener();
    await harness.navigateByUrl('/adventure/post-1');
    await harness.navigateByUrl('/adventure/post-2');
    expect([made, left]).toEqual([1, 0]);

    await travel((location) => location.back());
    expect(TestBed.inject(Router).url).toBe('/adventure/post-1');
    expect([made, left]).toEqual([2, 1]);

    await travel((location) => location.forward());
    expect(TestBed.inject(Router).url).toBe('/adventure/post-2');
    expect([made, left]).toEqual([3, 2]);
  });

  it('keeps the page when only the query changes on Back', async () => {
    const harness = await RouterTestingHarness.create();
    TestBed.inject(Router).setUpLocationChangeListener();
    await harness.navigateByUrl('/adventure/post-1');
    await harness.navigateByUrl('/adventure/post-1?page=2');
    await travel((location) => location.back());
    expect(TestBed.inject(Router).url).toBe('/adventure/post-1');
    expect([made, left]).toEqual([1, 0]);
  });
});
