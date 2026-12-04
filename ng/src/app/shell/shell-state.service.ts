import { Injectable, inject, signal } from '@angular/core';
import { LocalStorageService } from '../core/local-storage.service';

/**
 * The session/UI state MainController kept on its scope (S11: typed, outside any scope). Screens read it directly
 * (`searchCriteria`, `df`), and the shell exposes it to not-yet-rewritten screens through the bridge (see
 * shell-bridge.ts).
 */
@Injectable({ providedIn: 'root' })
export class ShellState {
  private readonly storage = inject(LocalStorageService);

  /** Saved list filters per screen (`searchCriteria` storage key), shared by every screen. */
  searchCriteria: Record<string, unknown> = {};
  /** User date format (`dateformat` key), `df`, and `dft` (with time). */
  dateformat = 'dd MMMM yyyy';
  df = 'dd MMMM yyyy';
  dft = 'dd MMMM yyyy HH:mm:ss';

  /** The address (path) of every route visited (`Location` key), latest last. */
  activity = '';
  activityQueue: string[] = [];

  readonly version = signal<string | undefined>(undefined);
  readonly releasedate = signal<string | undefined>(undefined);

  constructor() {
    this.loadSC();
    this.setDf();
    const queue = this.storage.get<string[]>('Location');
    if (Array.isArray(queue)) {
      this.activityQueue = queue;
    }
  }

  /** `scope.loadSC()`: an empty object is stored on first use. */
  loadSC(): void {
    if (!this.storage.get('searchCriteria')) {
      this.storage.set('searchCriteria', {});
    }
    const value = this.storage.get<Record<string, unknown>>('searchCriteria');
    this.searchCriteria = value && typeof value === 'object' ? value : {};
  }

  /** `scope.saveSC()` */
  saveSC(): void {
    this.storage.set('searchCriteria', this.searchCriteria);
  }

  /**
   * A screen's saved filter text: `if (!searchCriteria[key]) { searchCriteria[key] = null; saveSC(); }`, then
   * `searchCriteria[key] || ''`.
   */
  criteria(key: string): string {
    if (!this.searchCriteria[key]) {
      this.searchCriteria[key] = null;
      this.saveSC();
    }
    return (this.searchCriteria[key] as string) || '';
  }

  /** `searchCriteria[key] = value; saveSC()` */
  saveCriteria(key: string, value: unknown): void {
    this.searchCriteria[key] = value;
    this.saveSC();
  }

  /** `scope.setDf()` */
  setDf(): void {
    const stored = this.storage.get<string>('dateformat');
    if (stored) {
      this.dateformat = String(stored);
    } else {
      this.storage.set('dateformat', 'dd MMMM yyyy');
      this.dateformat = 'dd MMMM yyyy';
    }
    this.df = this.dateformat;
    this.dft = this.dateformat + ' ' + 'HH:mm:ss';
  }

  /** `scope.updateDf(format)` (user settings). */
  updateDf(dateFormat: string): void {
    this.storage.set('dateformat', dateFormat);
    this.dateformat = dateFormat;
    this.setDf();
  }

  /** The route watcher: every path change is appended to the `Location` history. */
  recordActivity(path: string): void {
    this.activity = path;
    this.activityQueue.push(path);
    this.storage.set('Location', this.activityQueue);
  }
}
