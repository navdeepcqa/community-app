import { Pipe, PipeTransform, inject } from '@angular/core';
import { LegacyBridgeService } from '../core/legacy-bridge.service';
import { matchesFilter } from '../features/offices/office-list.component';

/**
 * AngularJS filters for ported templates (S3 onward): `filter`, `orderBy`, `limitTo`, `number`, `date`, plus
 * `ngjsPage` (dir-paginate) and `ngjsEntries` (`(k, v) in obj`).
 *
 * While the hybrid runs, each pipe calls the legacy AngularJS `$filter` of the same name, so sorting, matching and
 * number/date output are exactly the baseline's. Without AngularJS (unit tests, after S10) they fall back to small ports
 * of the AngularJS semantics. Results are memoised on the input reference and arguments, so impure pipes return the same
 * array to `*ngFor` until something changes (no needless re-rendering).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

function legacyFilter(bridge: LegacyBridgeService, name: string): ((...args: Any[]) => Any) | null {
  const $filter = bridge.get<(n: string) => (...args: Any[]) => Any>('$filter');
  if (!$filter) {
    return null;
  }
  try {
    return $filter(name);
  } catch {
    return null;
  }
}

class Memo {
  private lastInput: unknown = undefined;
  private lastArgs = '';
  private lastOut: unknown = undefined;
  private primed = false;

  run<T>(input: unknown, args: unknown[], fn: () => T): T {
    let key: string;
    try {
      key = JSON.stringify(args);
    } catch {
      key = String(args);
    }
    // arrays: also re-run when the length changes (items pushed in place, like scope.codes.push)
    const lenKey = Array.isArray(input) ? ':' + input.length : '';
    if (this.primed && input === this.lastInput && key + lenKey === this.lastArgs) {
      return this.lastOut as T;
    }
    this.primed = true;
    this.lastInput = input;
    this.lastArgs = key + lenKey;
    this.lastOut = fn();
    return this.lastOut as T;
  }
}

/** Fallback for `filter:expr` with a string or `{field: text}` pattern (case-insensitive substring). */
export function filterFallback(list: Any[], expression: Any): Any[] {
  if (!Array.isArray(list) || expression === undefined || expression === null || expression === '') {
    return list;
  }
  if (typeof expression === 'function') {
    return list.filter(expression);
  }
  if (typeof expression === 'object') {
    return list.filter((item) =>
      Object.entries(expression).every(([key, text]) =>
        key === '$' ? matchesFilter(item, String(text ?? '')) : matchesFilter(item?.[key], String(text ?? '')),
      ),
    );
  }
  return list.filter((item) => matchesFilter(item, String(expression)));
}

/** Fallback for `orderBy:'field'` / `'-field'` / `['a','b']` / reverse flag. */
export function orderByFallback(list: Any[], expression: Any, reverse?: boolean): Any[] {
  if (!Array.isArray(list)) {
    return list;
  }
  const keys: string[] = (Array.isArray(expression) ? expression : [expression]).filter((k) => typeof k === 'string');
  const parsed = keys.map((k) => ({ desc: k.startsWith('-'), path: k.replace(/^[-+]/, '') }));
  const get = (o: Any, path: string) => (path ? path.split('.').reduce((v, p) => (v == null ? v : v[p]), o) : o);
  const norm = (v: Any) => (typeof v === 'string' ? v.toLowerCase() : v);
  const out = list
    .map((value, index) => ({ value, index }))
    .sort((a, b) => {
      for (const k of parsed.length ? parsed : [{ desc: false, path: '' }]) {
        const x = norm(get(a.value, k.path));
        const y = norm(get(b.value, k.path));
        if (x !== y) {
          const r = x < y ? -1 : 1;
          return k.desc ? -r : r;
        }
      }
      return a.index - b.index;
    })
    .map((e) => e.value);
  return reverse ? out.reverse() : out;
}

@Pipe({ name: 'ngjsFilter', standalone: true, pure: false })
export class NgjsFilterPipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);
  private readonly memo = new Memo();
  transform(list: Any[], ...args: Any[]): Any[] {
    return this.memo.run(list, args, () => {
      const f = legacyFilter(this.bridge, 'filter');
      return f ? f(list, ...args) : filterFallback(list, args[0]);
    });
  }
}

@Pipe({ name: 'ngjsOrderBy', standalone: true, pure: false })
export class NgjsOrderByPipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);
  private readonly memo = new Memo();
  transform(list: Any[], ...args: Any[]): Any[] {
    return this.memo.run(list, args, () => {
      const f = legacyFilter(this.bridge, 'orderBy');
      return f ? f(list, ...args) : orderByFallback(list, args[0], args[1]);
    });
  }
}

@Pipe({ name: 'ngjsLimitTo', standalone: true, pure: false })
export class NgjsLimitToPipe implements PipeTransform {
  private readonly memo = new Memo();
  transform(list: Any, limit: number, begin = 0): Any {
    return this.memo.run(list, [limit, begin], () => {
      if (list == null) {
        return list;
      }
      const n = Number(limit);
      if (typeof list === 'string' || Array.isArray(list)) {
        return n >= 0 ? list.slice(begin, begin + n) : list.slice(n);
      }
      return list;
    });
  }
}

/** `dir-paginate … | itemsPerPage:n` → the rows of the current page (1-based). */
@Pipe({ name: 'ngjsPage', standalone: true, pure: false })
export class NgjsPagePipe implements PipeTransform {
  private readonly memo = new Memo();
  transform(list: Any[], page: number, perPage: number): Any[] {
    return this.memo.run(list, [page, perPage], () => {
      if (!Array.isArray(list)) {
        return [];
      }
      const p = Math.max(1, Number(page) || 1);
      const n = Number(perPage) || list.length;
      return list.slice((p - 1) * n, p * n);
    });
  }
}

/** `(key, value) in object` → `[{key, value}]` in AngularJS order (insertion order of own keys, `$$` keys skipped). */
@Pipe({ name: 'ngjsEntries', standalone: true, pure: false })
export class NgjsEntriesPipe implements PipeTransform {
  private readonly memo = new Memo();
  transform(obj: Any): { key: string; value: Any }[] {
    return this.memo.run(obj, [obj ? Object.keys(obj).length : 0], () =>
      obj && typeof obj === 'object'
        ? Object.keys(obj)
            .filter((k) => k.charAt(0) !== '$' || k.charAt(1) !== '$')
            .map((key) => ({ key, value: obj[key] }))
        : [],
    );
  }
}

@Pipe({ name: 'ngjsNumber', standalone: true, pure: false })
export class NgjsNumberPipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);
  transform(value: Any, fractionSize?: number): string {
    const f = legacyFilter(this.bridge, 'number');
    if (f) {
      return f(value, fractionSize);
    }
    const n = Number(value);
    if (value === null || value === undefined || value === '' || isNaN(n)) {
      return '';
    }
    return n.toLocaleString('en-US', {
      minimumFractionDigits: fractionSize ?? 0,
      maximumFractionDigits: fractionSize ?? 3,
    });
  }
}

@Pipe({ name: 'ngjsDate', standalone: true, pure: false })
export class NgjsDatePipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);
  transform(value: Any, format?: string): string {
    const f = legacyFilter(this.bridge, 'date');
    if (f) {
      return f(value, format);
    }
    if (value === null || value === undefined || value === '') {
      return '';
    }
    const d = new Date(value);
    return isNaN(d.getTime()) ? String(value) : d.toISOString();
  }
}

/** Port of app/scripts/filters/YesOrNo.js. */
@Pipe({ name: 'ngjsYesOrNo', standalone: true })
export class NgjsYesOrNoPipe implements PipeTransform {
  transform(value: Any): string {
    return value ? 'Yes' : 'No';
  }
}

/**
 * Any legacy AngularJS filter by name while the hybrid runs (`value | ngjs:'number':2` is the old `value | number:2`),
 * through the very same `$filter`, so formatted output stays identical. Used by the converted legacy-port templates
 * (slice S4 onward); falls back to the raw value when AngularJS is not attached.
 */
@Pipe({ name: 'ngjs', standalone: true, pure: false })
export class NgjsPipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);
  transform(value: Any, name: string, ...args: Any[]): Any {
    const $filter = this.bridge.get<Any>('$filter');
    return $filter ? $filter(name)(value, ...args) : value;
  }
}

export const NGJS_PIPES = [
  NgjsFilterPipe,
  NgjsOrderByPipe,
  NgjsLimitToPipe,
  NgjsPagePipe,
  NgjsEntriesPipe,
  NgjsNumberPipe,
  NgjsDatePipe,
  NgjsYesOrNoPipe,
] as const;
