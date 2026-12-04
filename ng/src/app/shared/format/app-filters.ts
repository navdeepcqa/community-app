import { formatDate } from './date-format';
import { formatNumber } from './number-format';

/**
 * The app's own display filters (app/scripts/filters/*.js of the original app), with the same output.
 * `statusLookup`, `prettifyDataTableColumn`, `dotRemove` and `urlToString` live in shared/pipes.ts.
 */

/** DateFormat.js: a truthy value as `new Date(value)` in the user's date format, `''` otherwise. */
export function userDate(input: unknown, dateFormat: string): unknown {
  if (input) {
    return formatDate(new Date(input as string), dateFormat);
  }
  return '';
}

const MONTH_NAMES: Record<number, string> = {
  1: 'January',
  2: 'Febraury',
  3: 'March',
  4: 'April',
  5: 'May',
  6: 'June',
  7: 'July',
  8: 'August',
  9: 'September',
  10: 'October',
  11: 'November',
  12: 'December',
};

/** DayMonthFormat.js: `[month, day]` → `'<day> <Month>'` (the original spelling, "Febraury", kept). */
export function dayMonthFormat(input: unknown): string | undefined {
  if (input) {
    const parts = input as unknown[];
    return parts[1] + ' ' + MONTH_NAMES[parts[0] as number];
  }
  return undefined;
}

/** FormatNumber.js: numbers through the `number` filter; NaN input unchanged; `''`/undefined → undefined. */
export function formatAmount(input: unknown, fractionSize?: number | string): unknown {
  if (isNaN(input as number)) {
    return input;
  }
  // eslint-disable-next-line eqeqeq
  if (input != '' && input != undefined) {
    return formatNumber(input, fractionSize);
  }
  return undefined;
}

/** AddUpTotalFor.js: sum of `row[key]` over the rows, optionally where `row[conditionfield] == conditionvalue`. */
export function addUpTotalFor(data: unknown, key: string, conditionfield?: string, conditionvalue?: unknown): unknown {
  if (typeof data === 'undefined' && typeof key === 'undefined') {
    return 0;
  }
  if (!data) {
    return 0;
  }
  const rows = data as Record<string, unknown>[];
  let sum: unknown = 0;
  const add = (row: Record<string, unknown>) => {
    sum = (sum as number) + (row[key] as number);
  };
  const at = (row: unknown, path: string[]) =>
    path.reduce<unknown>((v, p) => (v as Record<string, unknown>)[p], row);
  for (let i = 0; i < rows.length; i++) {
    if (!rows[i][key]) {
      continue;
    }
    if (conditionfield) {
      const condFields = conditionfield.split('.');
      // eslint-disable-next-line eqeqeq
      if (condFields.length <= 3 && at(rows[i], condFields) == conditionvalue) {
        add(rows[i]);
      }
    } else {
      add(rows[i]);
    }
  }
  return sum;
}

/** A GL account row as the SearchFilter matched it. */
export interface GlAccountLike {
  name: string;
  glCode: string | number;
  type: { value: string };
}

/** SearchFilter.js: GL accounts whose name, GL code or type matches `searchText` (a case-insensitive RegExp). */
export function searchFilter<T extends GlAccountLike>(list: T[], searchText: string | undefined): T[] {
  const searchRegx = new RegExp(searchText as string, 'i');
  if (searchText == undefined) {
    return list;
  }
  const result: T[] = [];
  for (let i = 0; i < list.length; i++) {
    if (
      list[i].name.search(searchRegx) != -1 ||
      list[i].glCode.toString().search(searchRegx) != -1 ||
      list[i].type.value.search(searchRegx) != -1
    ) {
      result.push(list[i]);
    }
  }
  return result;
}

/** YesOrNo.js: `'Yes'` when the value `== true`, else `'No'`. */
export function yesOrNo(input: unknown): string {
  // eslint-disable-next-line eqeqeq
  return input == true ? 'Yes' : 'No';
}

/** sort.js: sorts the array in place (default sort) and returns it. */
export function sortList<T>(input: T[]): T[] {
  return input.sort();
}
