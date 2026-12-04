import { inject } from '@angular/core';
import { LocalStorageService } from '../../core/local-storage.service';
import { SearchCriteriaService } from '../../core/search-criteria.service';
import { formatFineractDate } from '../../shared/pipes';

export { STATUS_CLASSES as STATUS_CLASS, StatusLookupPipe, statusLookup } from '../../shared/pipes';
export { yesOrNo } from '../../shared/format/app-filters';

/**
 * `angular.toJson` semantics for request bodies built from `scope.formData`: keys whose value is `undefined` are left
 * out (AngularJS ng-model only creates keys the user or the controller set). We also drop `null`, which is how an
 * untouched reactive-form control reads; callers that must send an explicit `null` pass it through `keepNull`.
 */
export function cleanBody<T extends Record<string, unknown>>(body: T, keepNull: string[] = []): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body)) {
    if (v === undefined) {
      continue;
    }
    if (v === null && !keepNull.includes(k)) {
      continue;
    }
    out[k] = v;
  }
  return out as Partial<T>;
}

/** Shared helpers the ported controllers used through `scope.optlang`, `scope.df` and `dateFilter`. */
export function useLegacyFormat(): {
  locale: () => string;
  df: () => string;
  /** `dateFilter(value, df)`: Date/array formatted; strings pass through; empty gives undefined. */
  date: (value: unknown, format?: string) => string | undefined;
  /** Edit controllers: `new Date(dateFilter(apiDate, df))`. */
  editDate: (apiDate: unknown) => Date | string | null;
} {
  const storage = inject(LocalStorageService);
  const date = (value: unknown, format?: string): string | undefined => {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }
    if (typeof value === 'string') {
      return value;
    }
    return formatFineractDate(value, format ?? storage.dateFormat());
  };
  return {
    locale: () => storage.languageCode(),
    df: () => storage.dateFormat(),
    date,
    editDate: (apiDate: unknown) => {
      if (!apiDate) {
        return null;
      }
      const text = formatFineractDate(apiDate, storage.dateFormat());
      const d = new Date(text);
      return isNaN(d.getTime()) ? text : d;
    },
  };
}

/** A list screen's remembered filter text under `key` (MainController's `searchCriteria[key]` + `saveSC()`). */
export function useSearchCriteria(key: string): {
  read: () => string;
  save: (value: string | null) => void;
} {
  const criteria = inject(SearchCriteriaService);
  return {
    read: () => criteria.read(key),
    save: (value) => criteria.write(key, value),
  };
}

/** AngularJS `filter:{field: text}`: case-insensitive substring match on one property (empty text matches all). */
export function fieldContains(value: unknown, text: string | null | undefined): boolean {
  const needle = (text ?? '').toLowerCase();
  if (!needle) {
    return true;
  }
  return value !== null && value !== undefined && String(value).toLowerCase().includes(needle);
}

/** `ng-pattern="/(^[A-z])[A-z.'-]*\/"` as used on employee/teller names (unanchored end, like the original). */
export const NAME_PATTERN = /(^[A-z])[A-z.'-]*/;
/** `ng-pattern="/^[0-9]+$/"`. */
export const DIGITS_PATTERN = /^[0-9]+$/;
