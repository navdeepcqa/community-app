import { Pipe, PipeTransform, inject } from '@angular/core';
import { LegacyBridgeService } from '../core/legacy-bridge.service';

/**
 * `legacyTranslate`: translation through the legacy angular-translate filter, for the few Angular components that
 * render at start-up (sign-in). ngx-translate and its loader are part of the lazily loaded feature bundle, so using
 * them here would delay the login form; the legacy filter is already loaded and gives exactly the baseline text.
 * Impure: re-evaluated on every change detection, so it follows language changes and the late-loading table.
 */
@Pipe({ name: 'legacyTranslate', standalone: true, pure: false })
export class LegacyTranslatePipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);

  transform(key: string | null | undefined, params?: unknown): string {
    if (!key) {
      return '';
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter = this.bridge.get<any>('$filter');
    return filter ? filter('translate')(key, params) : key;
  }
}
