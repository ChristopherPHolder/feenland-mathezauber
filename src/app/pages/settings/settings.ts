import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, PRIMARY_OUTLET, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { LocaleService } from '../../core/locale';
import { Locale } from '../../core/messages';
import { Icon } from '@feenland/ui';
import { MotionPreference } from '../../core/motion';
import { PlaytestStore } from '../../core/playtest-store';
import { UsageAnalytics } from '../../core/analytics/usage-analytics';
import { Players } from '../../core/players/players';
import { Offline } from '../../core/offline/offline';
import { skillText } from '../../core/skills/skill-messages';
import { OfflineSettings } from './offline-settings';
@Component({
  selector: 'app-settings',
  imports: [RouterLink, Icon, OfflineSettings],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {
  protected readonly i = inject(LocaleService);
  /** Every game reads its music and effects from here, so these switches cover them all. */
  protected readonly sound = inject(PlaytestStore);
  protected readonly audio = this.sound.audio;
  protected readonly motion = inject(MotionPreference);
  /** Anonymous statistics: on unless a parent switches them off here. */
  protected readonly usage = inject(UsageAnalytics);
  /** A player linked to an account has their progress saved online, not only on this device. */
  private readonly players = inject(Players);
  protected readonly linked = computed(() => !!this.players.current()?.account);
  /** Not every browser and address can store the games. */
  protected readonly offline = inject(Offline);
  protected readonly skillReport = computed(() => skillText(this.i.locale(), 'linkPlain'));
  private readonly router = inject(Router);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly backTarget = computed(() => {
    const value = this.query()?.get('returnTo');
    if (!value?.startsWith('/') || value.startsWith('//')) return this.router.parseUrl('/');
    try {
      const target = this.router.parseUrl(value);
      return target.root.children[PRIMARY_OUTLET]?.segments[0]?.path === 'settings'
        ? this.router.parseUrl('/')
        : target;
    } catch {
      return this.router.parseUrl('/');
    }
  });
  protected readonly languages: readonly { id: Locale; name: string }[] = [
    { id: 'de', name: 'Deutsch' },
    { id: 'en', name: 'English' },
    { id: 'es', name: 'Español' },
    { id: 'fr', name: 'Français' },
  ];
}
