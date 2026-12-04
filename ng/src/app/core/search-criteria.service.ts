import { Injectable, inject } from '@angular/core';
import { LocalStorageService } from './local-storage.service';

/**
 * The remembered list filters (MainController's `searchCriteria` + `saveSC()`): one object per page load, loaded from
 * the `searchCriteria` storage key and written back whole on every change, shared by the shell and every screen.
 */
@Injectable({ providedIn: 'root' })
export class SearchCriteriaService {
  private readonly storage = inject(LocalStorageService);
  private criteria: Record<string, unknown> = {};

  constructor() {
    this.load();
  }

  /** `scope.loadSC()`: an empty object is stored on first use. */
  load(): void {
    if (!this.storage.get('searchCriteria')) {
      this.storage.set('searchCriteria', {});
    }
    const value = this.storage.get<Record<string, unknown>>('searchCriteria');
    this.criteria = value && typeof value === 'object' ? value : {};
  }

  /** The shared criteria object (screens read and write keys on it, then call `save()`). */
  all(): Record<string, unknown> {
    return this.criteria;
  }

  /** `scope.saveSC()` */
  save(): void {
    this.storage.set('searchCriteria', this.criteria);
  }

  /**
   * A list screen's remembered filter text: `if (!searchCriteria[key]) { searchCriteria[key] = null; saveSC(); }`,
   * then `searchCriteria[key] || ''`.
   */
  read(key: string): string {
    if (!this.criteria[key]) {
      this.criteria[key] = null;
      this.save();
    }
    return (this.criteria[key] as string) || '';
  }

  /** `searchCriteria[key] = value; saveSC()` */
  write(key: string, value: unknown): void {
    this.criteria[key] = value;
    this.save();
  }

  /** The raw value under `key` (without the read side effect). */
  get<T = unknown>(key: string): T | undefined {
    return this.criteria[key] as T | undefined;
  }
}

/**
 * Filter-text memory of one list screen under `key`: `read()` is
 * `if (!sc[key]) { sc[key] = null; saveSC(); } filterText = sc[key] || ''`, `write(text)` is the keyup handler.
 * Call in an injection context.
 */
export function injectFilterMemory(key: string): { read: () => string; write: (text: string) => void } {
  const criteria = inject(SearchCriteriaService);
  return {
    read: () => criteria.read(key),
    write: (text: string) => criteria.write(key, text),
  };
}
