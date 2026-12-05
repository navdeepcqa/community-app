import { Injectable, inject } from '@angular/core';
import { LocalStorageService } from '../../core/local-storage.service';
import { formatDate } from './date-format';
import { formatNumber } from './number-format';

/**
 * What screens need for request bodies and dates: the user's date format and language code (stored keys
 * `dateformat` / `Language`, read on every call as the original controllers read `scope.df` / `scope.optlang.code`)
 * and the date/number output of the formatting module.
 */
@Injectable({ providedIn: 'root' })
export class FormatService {
  private readonly storage = inject(LocalStorageService);

  /** The user's date format (`scope.df`). */
  get dateFormat(): string {
    return this.storage.dateFormat();
  }

  /** The user's language code (`scope.optlang.code`), the `locale` of request bodies. */
  get localeCode(): string {
    return this.storage.languageCode();
  }

  /** `dateFilter(value, format ?? df)`: dates, milliseconds and ISO strings formatted; anything else returned as is. */
  date(value: unknown, format?: string | null): string {
    return formatDate(value, format ?? this.dateFormat) as string;
  }

  /**
   * `dateFilter(value, df)` as the request-building controllers called it: falsy values are returned unchanged (so an
   * empty date leaves its key out of the body), anything else goes through `new Date(value)` first.
   */
  dateOrValue<T>(value: T, format: string = this.dateFormat): string | T {
    if (!value) {
      return value;
    }
    const d = value instanceof Date ? value : new Date(value as unknown as string);
    // A typed text JavaScript cannot parse (e.g. "10/diciembre/2026") went to the server unchanged in the original
    // (`dateFilter(text, df)` returns text it cannot parse); it must not become null.
    if (!(value instanceof Date) && isNaN(d.getTime())) {
      return value;
    }
    return formatDate(d, format) as string;
  }

  /** `number` filter output (locale-aware). */
  number(value: unknown, fractionSize?: number): string {
    return formatNumber(value, fractionSize) as string;
  }
}

/**
 * `dateFilter(value, format)` as a function, the way the request-building controllers called it (falsy values
 * unchanged, anything else through `new Date(value)`). Call in an injection context.
 */
export function injectDateFormatter(): (value: unknown, format: string) => string {
  const fmt = inject(FormatService);
  return (value: unknown, format: string): string => fmt.dateOrValue(value, format) as string;
}
