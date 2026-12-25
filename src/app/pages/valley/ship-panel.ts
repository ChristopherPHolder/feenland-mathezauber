import { Component, computed, effect, inject, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { LandId, landOf, CreatureId } from '../../core/valley/lands';
import { ValleyStore } from '../../core/valley/valley-store';
import { VoyageStore } from '../../core/valley/voyage-store';
import { ShipMessageKey, shipText } from './ship-messages';
import { nameOf } from './valley-names';
import { ValleyPicture } from './valley-picture';
import { ValleyPictures } from './valley-pictures';

/** How many of the next land's creatures show as dark shapes. */
const SHAPES = 4;

/**
 * The flying ship: how far it is, where it goes and who lives there, as dark shapes. When it is
 * finished one button sets sail. Under it every land that is open, to go back and forth.
 */
@Component({
  selector: 'app-ship-panel',
  imports: [Icon, RouterLink, ValleyPicture],
  templateUrl: './ship-panel.html',
  styleUrl: './ship-panel.css',
})
export class ShipPanel {
  protected readonly voyage = inject(VoyageStore);
  private readonly valley = inject(ValleyStore);
  private readonly i = inject(LocaleService);
  /** Off to the next land, or to one that is open already. */
  readonly sail = output();
  readonly go = output<LandId>();

  protected readonly shapes = computed(() => {
    const next = this.voyage.next();
    return next
      ? landOf(next)
          .creatures.slice(-SHAPES)
          .map(({ id }) => id as CreatureId)
      : [];
  });
  protected readonly lands = computed(() => {
    const waiting = this.valley.waiting();
    return this.voyage.lands().map((id) => ({
      id,
      waiting: landOf(id).creatures.some((one) =>
        waiting.some(({ creature }) => creature === one.id),
      ),
    }));
  });

  constructor() {
    const pictures = inject(ValleyPictures);
    effect(() => {
      const next = this.voyage.next();
      pictures.loadLands([...this.voyage.lands(), ...(next ? [next] : [])]);
      if (next) pictures.load(next);
    });
  }

  protected t(key: ShipMessageKey, values: Record<string, string | number> = {}) {
    return shipText(this.i.locale(), key, values);
  }
  protected n(value: number) {
    return this.i.format(value);
  }
  protected name(land: LandId) {
    return nameOf(this.i.locale(), land);
  }
  protected landLabel({ id, waiting }: { id: LandId; waiting: boolean }) {
    const label = this.t(id === this.voyage.here() ? 'here' : 'go', { land: this.name(id) });
    return waiting ? `${label}. ${this.t('waiting')}` : label;
  }
}
