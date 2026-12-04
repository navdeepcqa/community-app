/**
 * List helpers with the original app's semantics (AngularJS 1.8 `filter`, `orderBy`, `limitTo`, `lowercase`,
 * `uppercase`, `json`), so lists keep the same rows in the same order.
 */

type Comparator = (actual: unknown, expected: unknown) => boolean;
type Item = Record<string, unknown>;

const isObject = (v: unknown): v is Item => v !== null && typeof v === 'object';
const typeForFilter = (v: unknown): string => (v === null ? 'null' : typeof v);

function hasCustomToString(obj: object): boolean {
  return typeof obj.toString === 'function' && obj.toString !== Object.prototype.toString;
}

function isArrayLike(obj: unknown): obj is ArrayLike<unknown> {
  if (obj == null || (typeof window !== 'undefined' && obj === window)) return false;
  if (Array.isArray(obj) || typeof obj === 'string') return true;
  const o = Object(obj) as Item;
  const length = 'length' in o && o['length'];
  return typeof length === 'number' && ((length >= 0 && length - 1 in o) || typeof o['item'] === 'function');
}

/** AngularJS `angular.equals` (used by `filter:expr:true`). */
export function deepEquals(o1: unknown, o2: unknown): boolean {
  if (o1 === o2) return true;
  if (o1 === null || o2 === null) return false;
  // eslint-disable-next-line no-self-compare
  if (o1 !== o1 && o2 !== o2) return true; // NaN === NaN
  const t1 = typeof o1;
  if (t1 !== typeof o2 || t1 !== 'object') return false;
  if (Array.isArray(o1)) {
    if (!Array.isArray(o2)) return false;
    if (o1.length !== o2.length) return false;
    return o1.every((v, i) => deepEquals(v, o2[i]));
  }
  if (o1 instanceof Date) {
    return o2 instanceof Date && (o1.getTime() === o2.getTime() || (isNaN(o1.getTime()) && isNaN(o2.getTime())));
  }
  if (o1 instanceof RegExp) {
    return o2 instanceof RegExp && o1.toString() === o2.toString();
  }
  if (Array.isArray(o2) || o2 instanceof Date || o2 instanceof RegExp) return false;
  const a = o1 as Item;
  const b = o2 as Item;
  const keys = new Set<string>();
  for (const key in a) {
    if (key.charAt(0) === '$' || typeof a[key] === 'function') continue;
    if (!deepEquals(a[key], b[key])) return false;
    keys.add(key);
  }
  for (const key in b) {
    if (!keys.has(key) && key.charAt(0) !== '$' && b[key] !== undefined && typeof b[key] !== 'function') return false;
  }
  return true;
}

function deepCompare(
  actual: unknown,
  expected: unknown,
  comparator: Comparator,
  anyPropertyKey: string,
  matchAgainstAnyProp: boolean,
  dontMatchWholeObject = false,
): boolean {
  const actualType = typeForFilter(actual);
  const expectedType = typeForFilter(expected);

  if (expectedType === 'string' && (expected as string).charAt(0) === '!') {
    return !deepCompare(actual, (expected as string).substring(1), comparator, anyPropertyKey, matchAgainstAnyProp);
  }
  if (Array.isArray(actual)) {
    return actual.some((item) => deepCompare(item, expected, comparator, anyPropertyKey, matchAgainstAnyProp));
  }
  if (actualType === 'object') {
    const act = actual as Item;
    if (matchAgainstAnyProp) {
      for (const key in act) {
        if (key.charAt && key.charAt(0) !== '$' && deepCompare(act[key], expected, comparator, anyPropertyKey, true)) {
          return true;
        }
      }
      return dontMatchWholeObject ? false : deepCompare(actual, expected, comparator, anyPropertyKey, false);
    }
    if (expectedType === 'object') {
      const exp = expected as Item;
      for (const key in exp) {
        const expectedVal = exp[key];
        if (typeof expectedVal === 'function' || expectedVal === undefined) {
          continue;
        }
        const matchAnyProperty = key === anyPropertyKey;
        const actualVal = matchAnyProperty ? actual : act[key];
        if (!deepCompare(actualVal, expectedVal, comparator, anyPropertyKey, matchAnyProperty, matchAnyProperty)) {
          return false;
        }
      }
      return true;
    }
    return comparator(actual, expected);
  }
  if (actualType === 'function') {
    return false;
  }
  return comparator(actual, expected);
}

const substringComparator: Comparator = (actual, expected) => {
  if (actual === undefined) return false;
  if (actual === null || expected === null) return actual === expected;
  if (isObject(expected) || (isObject(actual) && !hasCustomToString(actual))) return false;
  return ('' + actual).toLowerCase().indexOf(('' + expected).toLowerCase()) !== -1;
};

/**
 * `list | filter:expression[:comparator[:anyPropertyKey]]`: a string/number/boolean matches any property
 * (case-insensitive substring, `!` negates), an object matches per property (`$` = any property), a function is a
 * predicate; `comparator === true` means strict equality.
 */
export function filterList<T>(
  array: readonly T[] | null | undefined,
  expression: unknown,
  comparator?: boolean | Comparator,
  anyPropertyKey?: string,
): T[] | null | undefined {
  if (!isArrayLike(array)) {
    if (array == null) {
      return array as null | undefined;
    }
    throw new Error('[filter:notarray] Expected array but received: ' + JSON.stringify(array));
  }
  const anyKey = anyPropertyKey || '$';
  const expressionType = typeForFilter(expression);
  let predicate: (item: T) => boolean;
  if (expressionType === 'function') {
    predicate = expression as (item: T) => boolean;
  } else if (['boolean', 'null', 'number', 'string', 'object'].includes(expressionType)) {
    const matchAgainstAnyProp = expressionType !== 'object';
    const compare: Comparator = comparator === true ? deepEquals : typeof comparator === 'function' ? comparator : substringComparator;
    const shouldMatchPrimitives = isObject(expression) && anyKey in expression;
    predicate = (item: T) =>
      shouldMatchPrimitives && !isObject(item)
        ? deepCompare(item, (expression as Item)[anyKey], compare, anyKey, false)
        : deepCompare(item, expression, compare, anyKey, matchAgainstAnyProp);
  } else {
    return array as T[];
  }
  return Array.prototype.filter.call(array, predicate) as T[];
}

/** A property path getter for an `orderBy` predicate string (`name`, `type.value`, `rateperiod.fromDate`, `2`). */
function predicateGetter(expression: string): (value: unknown) => unknown {
  const text = expression.trim();
  const quoted = /^'([^']*)'$|^"([^"]*)"$/.exec(text);
  if (quoted || /^\d+(\.\d+)?$/.test(text)) {
    // a constant expression: AngularJS sorted by `value[constant]`
    const key = quoted ? (quoted[1] ?? quoted[2]) : String(Number(text));
    return (value) => (value as Item)[key];
  }
  const path = text.split('.');
  return (value) => {
    let v: unknown = value;
    for (const key of path) {
      if (v === null || v === undefined) return undefined;
      v = (v as Item)[key];
    }
    return v;
  };
}

interface Compared {
  value: unknown;
  type: string;
  index: number;
}

function objectValue(value: object): unknown {
  let v: unknown = value;
  if (typeof (v as object).valueOf === 'function') {
    v = (v as object).valueOf();
    if (['number', 'boolean', 'string'].includes(typeof v)) return v;
  }
  if (hasCustomToString(v as object)) {
    v = (v as object).toString();
    if (['number', 'boolean', 'string'].includes(typeof v)) return v;
  }
  return v;
}

function predicateValue(value: unknown, index: number): Compared {
  let type: string = typeof value;
  let v = value;
  if (value === null) {
    type = 'null';
  } else if (type === 'object') {
    v = objectValue(value as object);
  }
  return { value: v, type, index };
}

function defaultCompare(v1: Compared, v2: Compared): number {
  let result = 0;
  if (v1.type === v2.type) {
    let value1 = v1.value;
    let value2 = v2.value;
    if (v1.type === 'string') {
      value1 = (value1 as string).toLowerCase();
      value2 = (value2 as string).toLowerCase();
    } else if (v1.type === 'object') {
      if (isObject(value1)) value1 = v1.index;
      if (isObject(value2)) value2 = v2.index;
    }
    if (value1 !== value2) {
      result = (value1 as number) < (value2 as number) ? -1 : 1;
    }
  } else {
    result =
      v1.type === 'undefined' ? 1 : v2.type === 'undefined' ? -1 : v1.type === 'null' ? 1 : v2.type === 'null' ? -1 : v1.type < v2.type ? -1 : 1;
  }
  return result;
}

export type SortPredicate = string | ((value: never) => unknown);

/**
 * `list | orderBy:predicate[:reverse[:comparator]]`: string predicates are property paths (`-` prefix = descending),
 * strings compare case-insensitively, the sort is stable (ties keep the input order).
 */
export function orderByList<T>(
  array: readonly T[] | null | undefined,
  sortPredicate?: SortPredicate | readonly SortPredicate[] | null,
  reverseOrder?: unknown,
  compareFn?: (a: Compared, b: Compared) => number,
): T[] | null | undefined {
  if (array == null) return array as null | undefined;
  if (!isArrayLike(array)) {
    throw new Error('[orderBy:notarray] Expected array but received: ' + JSON.stringify(array));
  }
  let list: unknown[] = Array.isArray(sortPredicate) ? [...sortPredicate] : [sortPredicate];
  if (list.length === 0) {
    list = ['+'];
  }
  const predicates = list.map((p) => {
    let descending = 1;
    let get: (value: unknown) => unknown = (v) => v;
    if (typeof p === 'function') {
      get = p as (value: unknown) => unknown;
    } else if (typeof p === 'string') {
      let predicate = p;
      if (predicate.charAt(0) === '+' || predicate.charAt(0) === '-') {
        descending = predicate.charAt(0) === '-' ? -1 : 1;
        predicate = predicate.substring(1);
      }
      if (predicate !== '') {
        get = predicateGetter(predicate);
      }
    }
    return { get, descending };
  });
  const descending = reverseOrder ? -1 : 1;
  const compare = typeof compareFn === 'function' ? compareFn : defaultCompare;
  const values = Array.prototype.map.call(array, (value: unknown, index: number) => ({
    value,
    tieBreaker: { value: index, type: 'number', index } as Compared,
    predicateValues: predicates.map((p) => predicateValue(p.get(value), index)),
  })) as { value: T; tieBreaker: Compared; predicateValues: Compared[] }[];
  values.sort((v1, v2) => {
    for (let i = 0; i < predicates.length; i++) {
      const result = compare(v1.predicateValues[i], v2.predicateValues[i]);
      if (result) {
        return result * predicates[i].descending * descending;
      }
    }
    return (compare(v1.tieBreaker, v2.tieBreaker) || defaultCompare(v1.tieBreaker, v2.tieBreaker)) * descending;
  });
  return values.map((v) => v.value);
}

/** `input | limitTo:limit[:begin]` for arrays, strings and numbers (negative limit = from the end). */
export function limitTo<T>(input: T, limit: unknown, begin?: unknown): T | string | unknown[] {
  let n: number = Math.abs(Number(limit)) === Infinity ? Number(limit) : parseInt(String(limit), 10);
  if (Number.isNaN(n)) return input;
  let value: unknown = input;
  if (typeof value === 'number') value = value.toString();
  if (!isArrayLike(value)) return input;
  const len = value.length;
  let start = !begin || isNaN(begin as number) ? 0 : parseInt(String(begin), 10);
  start = start < 0 ? Math.max(0, len + start) : start;
  const slice = (from: number, to: number) =>
    typeof value === 'string' ? value.slice(from, to) : Array.prototype.slice.call(value, from, to);
  if (n >= 0) {
    return slice(start, start + n);
  }
  if (start === 0) {
    return slice(n, len);
  }
  n = Math.max(0, start + n);
  return slice(n, start);
}

/** `lowercase` filter: strings lower-cased, anything else unchanged. */
export function lowercase<T>(value: T): T | string {
  return typeof value === 'string' ? value.toLowerCase() : value;
}

/** `uppercase` filter: strings upper-cased, anything else unchanged. */
export function uppercase<T>(value: T): T | string {
  return typeof value === 'string' ? value.toUpperCase() : value;
}

/** `dir-paginate … | itemsPerPage:n`: the rows of the 1-based `page`. */
export function pageOf<T>(list: readonly T[] | null | undefined, page: unknown, perPage: unknown): T[] {
  if (!Array.isArray(list)) {
    return [];
  }
  const p = Math.max(1, Number(page) || 1);
  const n = Number(perPage) || list.length;
  return list.slice((p - 1) * n, p * n);
}

/** `(key, value) in object`: own keys in insertion order, `$$` keys skipped. */
export function entriesOf(obj: unknown): { key: string; value: unknown }[] {
  return obj && typeof obj === 'object'
    ? Object.keys(obj)
        .filter((k) => k.charAt(0) !== '$' || k.charAt(1) !== '$')
        .map((key) => ({ key, value: (obj as Item)[key] }))
    : [];
}
