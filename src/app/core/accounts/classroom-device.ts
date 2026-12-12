import { DOCUMENT } from '@angular/common';
import { computed, inject, InjectionToken, Service, signal } from '@angular/core';
import type { SignedInPlayer } from './grown-up-api';

/** Device storage, never per player (`feenland.device.*` stays put when players switch). */
export const CLASSROOM_DEVICE_KEY = 'feenland.device.classroom';

/** This device is a shared classroom device for one group. */
export interface ClassroomDeviceSetting {
  /** The device's id, for a grown-up to revoke it. */
  readonly id: string;
  /** Bearer token for `GET /api/devices/roster` only. */
  readonly token: string;
  readonly group: { readonly id: string; readonly name: string };
}

/**
 * "Use this device for class 2b" (issue #514): a teacher turns a shared iPad into a classroom
 * device. The device token it gets reads only the class list, so kids can tap their avatar and
 * then their picture password; the player session reads it from here.
 */
@Service()
export class ClassroomDevice {
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage ?? null;
  private readonly setting = signal<ClassroomDeviceSetting | null>(this.read());

  readonly current = this.setting.asReadonly();
  readonly isSet = computed(() => this.setting() !== null);

  set(setting: ClassroomDeviceSetting) {
    this.setting.set(setting);
    try {
      this.storage?.setItem(CLASSROOM_DEVICE_KEY, JSON.stringify(setting));
    } catch {
      // Without storage the device stays a classroom device for this visit only.
    }
  }

  clear() {
    this.setting.set(null);
    try {
      this.storage?.removeItem(CLASSROOM_DEVICE_KEY);
    } catch {
      // Nothing was kept.
    }
  }

  private read(): ClassroomDeviceSetting | null {
    try {
      const value: unknown = JSON.parse(this.storage?.getItem(CLASSROOM_DEVICE_KEY) ?? 'null');
      return isSetting(value) ? value : null;
    } catch {
      return null;
    }
  }
}

function isSetting(value: unknown): value is ClassroomDeviceSetting {
  if (typeof value !== 'object' || value === null) return false;
  const { id, token, group } = value as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    typeof token === 'string' &&
    typeof group === 'object' &&
    group !== null &&
    typeof (group as Record<string, unknown>)['id'] === 'string' &&
    typeof (group as Record<string, unknown>)['name'] === 'string'
  );
}

/**
 * Where the grown-up pages hand a player token they fetched for this device: a kid signed in by
 * a parent (`POST /api/kids/:id/token`) or the grown-up's own player (`POST /api/me/player/token`).
 * The player session provides it; until it does, the pages do not offer to sign a player in here.
 */
export const PLAYER_HANDOFF = new InjectionToken<(signedIn: SignedInPlayer) => void>(
  'PLAYER_HANDOFF',
);
