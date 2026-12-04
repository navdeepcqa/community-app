import { Injectable, inject } from '@angular/core';
import { LocalStorageService } from '../../../core/local-storage.service';
import { NgjsDatePipe } from '../../../shared/ngjs-pipes';
import { ShellComponent } from '../../../shell/shell.component';

/** A language of the user menu (`mifosX.models.Langs`). */
export interface Lang {
  name: string;
  code: string;
}

/**
 * The parts of the application shell (MainController state on `ShellComponent`) that screens read: the search memory,
 * the user's date format and language, sign-out and the signed-in user. Screens are created inside the shell's
 * `<router-outlet>`, so the shell instance is an ancestor in the element injector.
 */
export interface ShellState {
  searchCriteria?: Record<string, unknown>;
  saveSC?: () => void;
  df?: string;
  optlang?: Lang;
  langs?: Lang[];
  changeLang?: (lang: Lang) => void;
  updateDf?: (df: string) => void;
  logout?: () => void;
  currentSession?: { user?: { userId?: number } };
  /** True while API requests run (the legacy `$rootScope.blockUI`). */
  blockUI?: boolean;
}

/** The shell's state, or null when the screen is rendered outside the shell (unit tests). */
export function injectShell(): ShellState | null {
  return inject(ShellComponent, { optional: true }) as unknown as ShellState | null;
}

/**
 * MainController's search memory (`searchCriteria` + `saveSC()`), used by the list screens to keep the
 * filter text. Without a shell the `searchCriteria` storage key (same key as MainController) is used directly.
 */
@Injectable({ providedIn: 'root' })
export class SearchCriteriaStore {
  private readonly storage = inject(LocalStorageService);
  private fallback: Record<string, unknown> | null = null;

  /** The criteria object of `shell` (the same object the legacy screens share). */
  criteria(shell: ShellState | null): Record<string, unknown> {
    if (shell?.searchCriteria) {
      return shell.searchCriteria;
    }
    if (!this.fallback) {
      const stored = this.storage.get<Record<string, unknown>>('searchCriteria');
      this.fallback = stored && typeof stored === 'object' ? stored : {};
    }
    return this.fallback;
  }

  save(shell: ShellState | null): void {
    if (shell?.saveSC) {
      shell.saveSC();
    } else {
      this.storage.set('searchCriteria', this.criteria(shell));
    }
  }
}

/**
 * Filter-text memory of one list screen under `key`: `read()` is the legacy
 * `if (!sc[key]) { sc[key] = null; saveSC(); } filterText = sc[key] || ''`, `write(text)` is the keyup handler.
 */
export function injectFilterMemory(key: string): { read: () => string; write: (text: string) => void } {
  const shell = injectShell();
  const store = inject(SearchCriteriaStore);
  return {
    read: () => {
      const sc = store.criteria(shell);
      if (!sc[key]) {
        sc[key] = null;
        store.save(shell);
      }
      return (sc[key] as string) || '';
    },
    write: (text: string) => {
      store.criteria(shell)[key] = text;
      store.save(shell);
    },
  };
}

/** The user's date format and language code, as MainController exposed them (`df`, `optlang.code`). */
@Injectable({ providedIn: 'root' })
export class UserPrefs {
  private readonly storage = inject(LocalStorageService);

  get df(): string {
    return this.storage.dateFormat();
  }

  get localeCode(): string {
    return this.storage.languageCode();
  }
}

/**
 * The AngularJS `dateFilter` (locale-aware, identical output to the original app) as a function:
 * `date(value, format)`. Falsy values are returned unchanged, other values go through `new Date(value)`.
 * Call in an injection context.
 */
export function injectLegacyDate(): (value: unknown, format: string) => string {
  const pipe = new NgjsDatePipe();
  return (value: unknown, format: string): string => {
    if (!value) {
      return value as string;
    }
    return pipe.transform(value instanceof Date ? value : new Date(value as string | number), format);
  };
}

/**
 * `<select ng-options>` equality: the placeholder option (`value=""`) is selected for undefined/null/'' models, like
 * AngularJS, and options match by value.
 */
export function sameOption(a: unknown, b: unknown): boolean {
  const empty = (v: unknown) => v === null || v === undefined || v === '';
  return a === b || (empty(a) && empty(b));
}

/** Focuses the first matching element of a screen after it renders, like the legacy `ng-autofocus="true"`. */
export function autofocus(host: HTMLElement, selector = 'input'): void {
  setTimeout(() => host.querySelector<HTMLElement>(selector)?.focus());
}
