import { formatDate } from '@angular/common';
import { Pipe, PipeTransform, inject } from '@angular/core';
import { LegacyBridgeService } from '../core/legacy-bridge.service';
import { LocalStorageService } from '../core/local-storage.service';

/**
 * Formats a Fineract date (`[yyyy, M, d]` array or anything `new Date()` accepts) with the user's date format.
 * Port of app/scripts/filters/DateFormat.js. While the hybrid runs it uses the legacy `dateFilter`, which follows the
 * user's locale through tmhDynamicLocale (French month names etc.), so output matches the baseline exactly.
 */
export function formatFineractDate(
  input: unknown,
  format: string,
  legacyDateFilter: ((value: Date, format: string) => string) | null,
): string {
  if (!input) {
    return '';
  }
  const date = new Date(input as string);
  if (isNaN(date.getTime())) {
    return '';
  }
  return legacyDateFilter ? legacyDateFilter(date, format) : formatDate(date, format, 'en-US');
}

@Pipe({ name: 'dateFormat', standalone: true, pure: false })
export class DateFormatPipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);
  private readonly storage = inject(LocalStorageService);

  transform(input: unknown): string {
    return formatFineractDate(input, this.storage.dateFormat(), this.bridge.dateFilter());
  }
}

/** Port of app/scripts/filters/DotRemove.js: drops every `.` (used for `nameDecorated`). */
export function dotRemove(input: string | null | undefined): string | undefined {
  if (!input) {
    return undefined;
  }
  return input.split('.').join('');
}

@Pipe({ name: 'dotRemove', standalone: true })
export class DotRemovePipe implements PipeTransform {
  transform(input: string | null | undefined): string | undefined {
    return dotRemove(input);
  }
}

/** Port of app/scripts/filters/TranslateDataTableColumn.js (`prettifyDataTableColumn`). */
export function prettifyDataTableColumn(input: string): string {
  const pick = (split: string) => {
    const parts = input.split(split);
    return parts[1] && parts[1] !== '' ? parts[1] : parts[0];
  };
  if (input.indexOf('_cd_') > 0) {
    return pick('_cd_');
  }
  if (input.indexOf('_cv_') > 0) {
    return pick('_cv_');
  }
  if (input.indexOf('_cd') > 0) {
    return pick('_cd');
  }
  if (input.indexOf('_cv') > 0) {
    return pick('_cv');
  }
  return input;
}

@Pipe({ name: 'prettifyDataTableColumn', standalone: true })
export class PrettifyDataTableColumnPipe implements PipeTransform {
  transform(input: string): string {
    return prettifyDataTableColumn(input);
  }
}
