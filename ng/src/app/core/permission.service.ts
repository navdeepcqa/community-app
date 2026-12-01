import { Injectable, inject } from '@angular/core';
import { LocalStorageService } from './local-storage.service';

/**
 * BR-3: permission checks. Port of `$rootScope.hasPermission` in MainController.js.
 * Permissions are read from the `userPermissions` storage key on every check, like the baseline.
 */
@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly storage = inject(LocalStorageService);

  permissions(): string[] {
    const list = this.storage.get<string[]>('userPermissions');
    return Array.isArray(list) ? list : [];
  }

  has(permission: string): boolean {
    const wanted = (permission || '').trim();
    const list = this.permissions();
    if (list.length && list.includes('ALL_FUNCTIONS')) {
      return true;
    }
    if (list.length && wanted !== '') {
      if (wanted.substring(0, 5) === 'READ_' && list.includes('ALL_FUNCTIONS_READ')) {
        return true;
      }
      return list.includes(wanted);
    }
    return false;
  }

  /** `has-permission="!X"` semantics: visible when the user lacks X. */
  isVisible(expression: string): boolean {
    let value = (expression || '').trim();
    const negate = value.startsWith('!');
    if (negate) {
      value = value.slice(1).trim();
    }
    const has = this.has(value);
    return negate ? !has : has;
  }
}
