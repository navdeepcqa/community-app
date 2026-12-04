import { Injectable, inject } from '@angular/core';
import { LocalStorageService } from '../../core/local-storage.service';

/** MainController's `searchCriteria` object (one entry per list screen). */
export type SearchCriteria = Record<string, unknown>;

/**
 * MainController's `searchCriteria` memory (`scope.searchCriteria.x`, `scope.saveSC()`), kept under the same
 * `searchCriteria` storage key. The shell keeps its own in-memory copy of that key, which the accounting screens can
 * no longer reach without the compatibility bridge: a screen loads the stored object when it opens and writes it back
 * on save, so the persisted value is the same (the build notes list a central SearchCriteria service as needed).
 */
@Injectable({ providedIn: 'root' })
export class SearchCriteriaStore {
  private readonly storage = inject(LocalStorageService);

  load(): SearchCriteria {
    const stored = this.storage.get<SearchCriteria>('searchCriteria');
    return stored && typeof stored === 'object' ? stored : {};
  }

  /** `scope.saveSC()`. */
  save(criteria: SearchCriteria): void {
    this.storage.set('searchCriteria', criteria);
  }
}
