/* eslint-disable @typescript-eslint/no-explicit-any */
import { EMPTY, OperatorFunction, catchError } from 'rxjs';

/**
 * AngularJS `filter:text` with a string expression (filterFilter, "deep" match): an item matches when any of its
 * properties at any depth (keys starting with `$` skipped) contains the text, case-insensitively. Empty text matches all.
 */
export function ngFilterMatch(item: unknown, text: string | null | undefined): boolean {
  const needle = (text ?? '').toString().toLowerCase();
  if (!needle) {
    return true;
  }
  const visit = (value: unknown): boolean => {
    if (value === null || value === undefined) {
      return false;
    }
    if (typeof value === 'object') {
      if (Array.isArray(value)) {
        return value.some(visit);
      }
      return Object.entries(value as Record<string, unknown>).some(([k, v]) => k.charAt(0) !== '$' && visit(v));
    }
    if (typeof value === 'function') {
      return false;
    }
    return String(value).toLowerCase().includes(needle);
  };
  return visit(item);
}

export function ngFilter(items: any[] | null | undefined, text: string | null | undefined): any[] {
  return (items ?? []).filter((i) => ngFilterMatch(i, text));
}

function typeOf(value: unknown): string {
  if (value === null) {
    return 'null';
  }
  return typeof value;
}

/** AngularJS `orderBy:'key':reverse` (1.8 default comparator, stable). Dotted keys read nested values. */
export function ngOrderBy(items: any[] | null | undefined, key: string, reverse = false): any[] {
  const read = (item: any): unknown => key.split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), item);
  const decorated = (items ?? []).map((value, index) => ({ value, index, key: read(value) }));
  decorated.sort((a, b) => {
    let result = compare(a.key, b.key);
    if (reverse) {
      result = -result;
    }
    return result !== 0 ? result : a.index - b.index;
  });
  return decorated.map((d) => d.value);
}

function compare(v1: unknown, v2: unknown): number {
  const t1 = typeOf(v1);
  const t2 = typeOf(v2);
  if (t1 === t2) {
    let a: any = v1;
    let b: any = v2;
    if (t1 === 'string') {
      a = (a as string).toLowerCase();
      b = (b as string).toLowerCase();
    } else if (t1 === 'object') {
      a = String(a);
      b = String(b);
    }
    if (a === b) {
      return 0;
    }
    return a < b ? -1 : 1;
  }
  if (t1 === 'undefined') {
    return 1;
  }
  if (t2 === 'undefined') {
    return -1;
  }
  if (t1 === 'null') {
    return 1;
  }
  if (t2 === 'null') {
    return -1;
  }
  return t1 < t2 ? -1 : 1;
}

/** `$routeParams` values arrive as strings; legacy code used them as-is in URLs. */
export function idOf(value: unknown): string {
  return value === undefined || value === null ? '' : String(value);
}

/** Port of the `ng-hide` class (AngularJS injects `.ng-hide{display:none!important}`). */
export const NG_HIDE = 'ng-hide';

/**
 * Legacy `$resource` GETs without an error callback just leave the screen as it is on failure (the HTTP interceptor
 * shows the API error); swallow the error the same way instead of reaching Angular's ErrorHandler.
 */
export function quiet<T>(): OperatorFunction<T, T> {
  return catchError(() => EMPTY);
}
