import { Pipe, PipeTransform, inject } from '@angular/core';
import { LocalStorageService } from '../../core/local-storage.service';
import { PrettifyDataTableColumnPipe, StatusLookupPipe } from '../pipes';
import { addUpTotalFor, dayMonthFormat, formatAmount, GlAccountLike, searchFilter, userDate, yesOrNo } from './app-filters';
import { entriesOf, filterList, limitTo, lowercase, orderByList, pageOf, SortPredicate, uppercase } from './collections';
import { formatDate } from './date-format';
import { formatCurrency, formatNumber } from './number-format';

/**
 * Template pipes over the formatting module (same output as the original app's filters). Number and date pipes are
 * impure because they follow the user's language; list pipes are impure and memoised on the input reference plus a
 * snapshot of the input's content and the arguments, so `*ngFor` gets the same array until something (even a property
 * of a row) changes. Inputs that cannot be snapshotted are recomputed on every check.
 */

class Memo {
  private lastInput: unknown = undefined;
  private lastKey: string | null = null;
  private lastOut: unknown = undefined;

  run<T>(input: unknown, args: unknown[], fn: () => T): T {
    let key: string | null;
    try {
      key = JSON.stringify([args, input]);
    } catch {
      key = null;
    }
    if (key !== null && input === this.lastInput && key === this.lastKey) {
      return this.lastOut as T;
    }
    this.lastInput = input;
    this.lastKey = key;
    this.lastOut = fn();
    return this.lastOut as T;
  }
}

/** `value | fmtNumber[:fractionSize]` (the `number` filter). */
@Pipe({ name: 'fmtNumber', standalone: true, pure: false })
export class FormatNumberPipe implements PipeTransform {
  transform(value: unknown, fractionSize?: number | string | null): string | null | undefined {
    return formatNumber(value, fractionSize ?? undefined) as string | null | undefined;
  }
}

/** `value | fmtCurrency[:symbol[:fractionSize]]` (the `currency` filter). */
@Pipe({ name: 'fmtCurrency', standalone: true, pure: false })
export class FormatCurrencyPipe implements PipeTransform {
  transform(value: unknown, symbol?: string, fractionSize?: number | string | null): string | null | undefined {
    return formatCurrency(value, symbol, fractionSize ?? undefined) as string | null | undefined;
  }
}

/** `value | fmtDate[:format[:timezone]]` (the `date` filter). */
@Pipe({ name: 'fmtDate', standalone: true, pure: false })
export class FormatDatePipe implements PipeTransform {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(value: unknown, format?: string | null, timezone?: string): any {
    return formatDate(value, format, timezone);
  }
}

/** `value | userDate` (DateFormat.js): a date in the user's date format. */
@Pipe({ name: 'userDate', standalone: true, pure: false })
export class UserDatePipe implements PipeTransform {
  private readonly storage = inject(LocalStorageService);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(value: unknown): any {
    return userDate(value, this.storage.dateFormat());
  }
}

/** `list | fmtFilter:expression[:comparator]` (the `filter` filter). */
@Pipe({ name: 'fmtFilter', standalone: true, pure: false })
export class FilterListPipe implements PipeTransform {
  private readonly memo = new Memo();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(list: any, expression?: unknown, comparator?: boolean): any {
    return this.memo.run(list, [expression, comparator], () => filterList(list, expression, comparator));
  }
}

/** `list | fmtOrderBy:predicate[:reverse]` (the `orderBy` filter). */
@Pipe({ name: 'fmtOrderBy', standalone: true, pure: false })
export class OrderByPipe implements PipeTransform {
  private readonly memo = new Memo();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(list: any, predicate?: SortPredicate | readonly SortPredicate[] | null, reverse?: unknown): any {
    return this.memo.run(list, [predicate, reverse], () => orderByList(list, predicate, reverse));
  }
}

/** `input | fmtLimitTo:limit[:begin]` (the `limitTo` filter). */
@Pipe({ name: 'fmtLimitTo', standalone: true, pure: false })
export class LimitToPipe implements PipeTransform {
  private readonly memo = new Memo();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(input: any, limit: unknown, begin?: unknown): any {
    return this.memo.run(input, [limit, begin], () => limitTo(input, limit, begin));
  }
}

/** `dir-paginate … | itemsPerPage:n` → the rows of the current page (1-based). */
@Pipe({ name: 'fmtPage', standalone: true, pure: false })
export class PagePipe implements PipeTransform {
  private readonly memo = new Memo();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(list: any, page: unknown, perPage: unknown): any[] {
    return this.memo.run(list, [page, perPage], () => pageOf(list, page, perPage));
  }
}

/** `(key, value) in object` → `[{key, value}]` in insertion order (`$$` keys skipped). */
@Pipe({ name: 'fmtEntries', standalone: true, pure: false })
export class EntriesPipe implements PipeTransform {
  private readonly memo = new Memo();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(obj: unknown): { key: string; value: any }[] {
    return this.memo.run(obj, [obj && typeof obj === 'object' ? Object.keys(obj).length : 0], () => entriesOf(obj));
  }
}

/** `value | fmtLowercase` (strings only; other values unchanged). */
@Pipe({ name: 'fmtLowercase', standalone: true })
export class LowercasePipe implements PipeTransform {
  transform<T>(value: T): T | string {
    return lowercase(value);
  }
}

/** `value | fmtUppercase` (strings only; other values unchanged). */
@Pipe({ name: 'fmtUppercase', standalone: true })
export class UppercasePipe implements PipeTransform {
  transform<T>(value: T): T | string {
    return uppercase(value);
  }
}

/** `value | yesOrNo` (YesOrNo.js). */
@Pipe({ name: 'yesOrNo', standalone: true })
export class YesOrNoPipe implements PipeTransform {
  transform(value: unknown): string {
    return yesOrNo(value);
  }
}

/** `[month, day] | dayMonth` (DayMonthFormat.js). */
@Pipe({ name: 'dayMonth', standalone: true })
export class DayMonthPipe implements PipeTransform {
  transform(value: unknown): string | undefined {
    return dayMonthFormat(value);
  }
}

/** `value | formatAmount[:fractionSize]` (FormatNumber.js). */
@Pipe({ name: 'formatAmount', standalone: true, pure: false })
export class FormatAmountPipe implements PipeTransform {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(value: unknown, fractionSize?: number | string | null): any {
    return formatAmount(value, fractionSize ?? undefined);
  }
}

/** `rows | addUpTotalFor:key[:conditionField:conditionValue]` (AddUpTotalFor.js). */
@Pipe({ name: 'addUpTotalFor', standalone: true, pure: false })
export class AddUpTotalForPipe implements PipeTransform {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(data: unknown, key: string, conditionfield?: string, conditionvalue?: unknown): any {
    return addUpTotalFor(data, key, conditionfield, conditionvalue);
  }
}

/** `glAccounts | searchFilter:text` (SearchFilter.js). */
@Pipe({ name: 'searchFilter', standalone: true, pure: false })
export class SearchFilterPipe implements PipeTransform {
  private readonly memo = new Memo();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transform(list: any, searchText: string | null | undefined): any {
    return this.memo.run(list, [searchText], () => searchFilter(list as GlAccountLike[], searchText ?? undefined));
  }
}

export const FORMAT_PIPES = [
  FormatNumberPipe,
  FormatCurrencyPipe,
  FormatDatePipe,
  UserDatePipe,
  FilterListPipe,
  OrderByPipe,
  LimitToPipe,
  PagePipe,
  EntriesPipe,
  LowercasePipe,
  UppercasePipe,
  YesOrNoPipe,
  DayMonthPipe,
  FormatAmountPipe,
  AddUpTotalForPipe,
  SearchFilterPipe,
  StatusLookupPipe,
  PrettifyDataTableColumnPipe,
] as const;
