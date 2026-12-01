import { Injectable, inject } from '@angular/core';
import { LegacyBridgeService } from './legacy-bridge.service';

/**
 * BR-9: local storage with the baseline key names. Port of app/scripts/modules/localstorage.js with the
 * `mifosX` prefix from webstorage-configuration.js, so values written by either side are read by the other.
 */
export const STORAGE_PREFIX = 'mifosX.';

@Injectable({ providedIn: 'root' })
export class LocalStorageService {
  private readonly bridge = inject(LegacyBridgeService);

  get<T = unknown>(key: string): T | string | null {
    const item = localStorage.getItem(STORAGE_PREFIX + key);
    if (!item || item === 'null') {
      return null;
    }
    if (item.charAt(0) === '{' || item.charAt(0) === '[') {
      return JSON.parse(item) as T;
    }
    return item;
  }

  set(key: string, value: unknown): void {
    const stored = value === undefined ? null : value;
    const text = stored !== null && typeof stored === 'object' ? JSON.stringify(stored) : String(stored);
    localStorage.setItem(STORAGE_PREFIX + key, text);
    // Same notification the legacy service broadcasts on setItem.
    this.bridge.broadcast('LocalStorageModule.notification.setitem', {
      key,
      newvalue: text,
      storageType: 'localStorage',
    });
  }

  remove(key: string): void {
    localStorage.removeItem(STORAGE_PREFIX + key);
  }

  /** The user's date format (`dateformat` key), default `dd MMMM yyyy` as in MainController.setDf. */
  dateFormat(): string {
    const value = this.get<string>('dateformat');
    return typeof value === 'string' && value ? value : 'dd MMMM yyyy';
  }

  /** The chosen language code (`Language` key holds `{code, name}`), default `en`. */
  languageCode(): string {
    const lang = this.get<{ code?: string }>('Language');
    return lang && typeof lang === 'object' && lang.code ? lang.code : 'en';
  }
}
