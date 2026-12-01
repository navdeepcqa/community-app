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

const STATUS_CLASSES: Record<string, string> = {
  true: 'statusactive',
  false: 'statusdeleted',
  Active: 'statusactive',
  'loanStatusType.submitted.and.pending.approval': 'statuspending',
  'loanStatusType.approved': 'statusApproved',
  'loanStatusType.active': 'statusactive',
  'loanStatusType.overpaid': 'statusoverpaid',
  'savingsAccountStatusType.submitted.and.pending.approval': 'statuspending',
  'savingsAccountStatusType.approved': 'statusApproved',
  'savingsAccountStatusType.active': 'statusactive',
  'savingsAccountStatusType.activeInactive': 'statusactiveoverdue',
  'savingsAccountStatusType.activeDormant': 'statusactiveoverdue',
  'savingsAccountStatusType.matured': 'statusmatured',
  'loanProduct.active': 'statusactive',
  'clientStatusType.pending': 'statuspending',
  'clientStatusType.closed': 'statusclosed',
  'clientStatusType.rejected': 'statusrejected',
  'clientStatusType.withdraw': 'statuswithdraw',
  'clientStatusType.active': 'statusactive',
  'clientStatusType.submitted.and.pending.approval': 'statuspending',
  'clientStatusTYpe.approved': 'statusApproved',
  'clientStatusType.transfer.in.progress': 'statustransferprogress',
  'clientStatusType.transfer.on.hold': 'statustransferonhold',
  'groupingStatusType.active': 'statusactive',
  'groupingStatusType.pending': 'statuspending',
  'groupingStatusType.submitted.and.pending.approval': 'statuspending',
  'groupingStatusType.approved': 'statusApproved',
  'shareAccountStatusType.submitted.and.pending.approval': 'statuspending',
  'shareAccountStatusType.approved': 'statusApproved',
  'shareAccountStatusType.active': 'statusactive',
  'shareAccountStatusType.rejected': 'statusrejected',
  'purchasedSharesStatusType.applied': 'statuspending',
  'purchasedSharesStatusType.approved': 'statusApproved',
  'purchasedSharesStatusType.rejected': 'statusrejected',
  'charges.StatusType.active.true': 'statusactive',
  'employees.StatusType.active.true': 'statusactive',
};

/** Port of app/scripts/filters/StatusLookup.js: status code/value → CSS class (`''` when unknown). */
export function statusLookup(input: unknown): string {
  return STATUS_CLASSES[String(input)] ?? '';
}

@Pipe({ name: 'statusLookup', standalone: true })
export class StatusLookupPipe implements PipeTransform {
  transform(input: unknown): string {
    return statusLookup(input);
  }
}

/** Port of app/scripts/filters/UrlToString.js: keeps characters between 'A' and 'z' (`/viewclient/2` → `viewclient`). */
export function urlToString(input: string): string {
  let out = '';
  for (const ch of input) {
    if (ch >= 'A' && ch <= 'z') {
      out += ch;
    }
  }
  return out;
}

@Pipe({ name: 'urlToString', standalone: true })
export class UrlToStringPipe implements PipeTransform {
  transform(input: string): string {
    return urlToString(input ?? '');
  }
}

/** AngularJS `number` filter (default fraction size: up to 3 decimals, grouping with commas). */
export function angularNumber(value: unknown): string {
  if (value === null || value === undefined || value === '' || isNaN(Number(value))) {
    return '';
  }
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: 3 });
}

/** Uses the legacy `number` filter during the hybrid (locale-aware like the baseline), else `angularNumber`. */
@Pipe({ name: 'ngNumber', standalone: true, pure: false })
export class AngularNumberPipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);
  transform(value: unknown): string {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const legacy = this.bridge.get<any>('$filter');
    return legacy ? legacy('number')(value) : angularNumber(value);
  }
}
