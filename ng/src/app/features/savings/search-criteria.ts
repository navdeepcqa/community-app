import { Injectable, inject } from '@angular/core';
import { LocalStorageService } from '../../core/local-storage.service';

/**
 * MainController's legacy `searchCriteria` + legacy `saveSC()` (the `searchCriteria` local storage key, which the shell
 * reads at start-up), for the saved search forms of this module. The shell's in-memory copy is not reachable without
 * the legacy bridge; a central SearchCriteria service would remove the difference (see build-s11-savings.md).
 */
@Injectable({ providedIn: 'root' })
export class SearchCriteriaStore {
  private readonly storage = inject(LocalStorageService);

  get<T>(key: string): T | undefined {
    return this.all()[key] as T | undefined;
  }

  set(key: string, value: unknown): void {
    const all = this.all();
    all[key] = value;
    this.storage.set('searchCriteria', all);
  }

  private all(): Record<string, unknown> {
    const stored = this.storage.get<Record<string, unknown>>('searchCriteria');
    return stored && typeof stored === 'object' ? stored : {};
  }
}
