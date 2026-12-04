import { Pipe, PipeTransform, inject } from '@angular/core';
import { LocalStorageService } from '../core/local-storage.service';
import { formatDate } from './format/date-format';
import { formatNumber } from './format/number-format';

/**
 * Formats a Fineract date (`[yyyy, M, d]` array or anything `new Date()` accepts) with the user's date format, in the
 * user's language (French month names etc.); `''` for empty or invalid input. Port of app/scripts/filters/DateFormat.js.
 */
export function formatFineractDate(input: unknown, format: string): string {
  if (!input) {
    return '';
  }
  const date = new Date(input as string);
  if (isNaN(date.getTime())) {
    return '';
  }
  return formatDate(date, format) as string;
}

@Pipe({ name: 'dateFormat', standalone: true, pure: false })
export class DateFormatPipe implements PipeTransform {
  private readonly storage = inject(LocalStorageService);

  transform(input: unknown): string {
    return formatFineractDate(input, this.storage.dateFormat());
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

export const STATUS_CLASSES: Record<string, string> = {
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

/** The `number` filter with its default fraction size (up to 3 decimals, locale grouping); `''` for non-numbers. */
export function angularNumber(value: unknown): string {
  return (formatNumber(value) ?? '') as string;
}
