import { Pipe, PipeTransform, inject } from '@angular/core';
import { LegacyBridgeService } from '../../core/legacy-bridge.service';
import { LocalStorageService } from '../../core/local-storage.service';
import { formatFineractDate } from '../../shared/pipes';

/** Port of app/scripts/filters/StatusLookup.js: status key → CSS class used by `.fa-stop` status icons. */
export const STATUS_CLASS: Record<string, string> = {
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

export function statusLookup(input: unknown): string {
  return STATUS_CLASS[String(input)] ?? '';
}

@Pipe({ name: 'statusLookup', standalone: true })
export class StatusLookupPipe implements PipeTransform {
  transform(input: unknown): string {
    return statusLookup(input);
  }
}

/** Port of filters/YesOrNo.js (loose `==` comparison, default "No"). */
export function yesOrNo(input: unknown): string {
  // eslint-disable-next-line eqeqeq
  return input == true ? 'Yes' : 'No';
}

@Pipe({ name: 'yesOrNo', standalone: true })
export class YesOrNoPipe implements PipeTransform {
  transform(input: unknown): string {
    return yesOrNo(input);
  }
}

/**
 * Port of filters/FormatNumber.js: non-numbers pass through; '' and undefined give undefined; numbers go through the
 * AngularJS `number` filter (locale-aware via tmhDynamicLocale) while the hybrid runs, Intl otherwise.
 */
@Pipe({ name: 'formatNumber', standalone: true, pure: false })
export class FormatNumberPipe implements PipeTransform {
  private readonly bridge = inject(LegacyBridgeService);

  transform(input: unknown, fractionSize?: number): unknown {
    if (isNaN(input as number)) {
      return input;
    }
    if (input === '' || input === undefined || input === null) {
      return undefined;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const $filter = this.bridge.get<any>('$filter');
    if ($filter) {
      return $filter('number')(input, fractionSize);
    }
    const n = Number(input);
    return fractionSize === undefined
      ? n.toLocaleString('en-US', { maximumFractionDigits: 3 })
      : n.toLocaleString('en-US', { minimumFractionDigits: fractionSize, maximumFractionDigits: fractionSize });
  }
}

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
  const bridge = inject(LegacyBridgeService);
  const date = (value: unknown, format?: string): string | undefined => {
    if (value === null || value === undefined || value === '') {
      return undefined;
    }
    if (typeof value === 'string') {
      return value;
    }
    return formatFineractDate(value, format ?? storage.dateFormat(), bridge.dateFilter());
  };
  return {
    locale: () => storage.languageCode(),
    df: () => storage.dateFormat(),
    date,
    editDate: (apiDate: unknown) => {
      if (!apiDate) {
        return null;
      }
      const text = formatFineractDate(apiDate, storage.dateFormat(), bridge.dateFilter());
      const d = new Date(text);
      return isNaN(d.getTime()) ? text : d;
    },
  };
}

/**
 * `scope.searchCriteria[key]` + `scope.saveSC()` from MainController, reached through the route scope while the hybrid
 * runs, with the `searchCriteria` storage key as fallback (same pattern as the S1 Offices list).
 */
export function useSearchCriteria(host: () => Element, key: string): {
  read: () => string;
  save: (value: string | null) => void;
} {
  const bridge = inject(LegacyBridgeService);
  const storage = inject(LocalStorageService);
  const stored = (): Record<string, string | null> => {
    const s = storage.get<Record<string, string | null>>('searchCriteria');
    return s && typeof s === 'object' ? s : {};
  };
  return {
    read: () => {
      const scope = bridge.scopeOf(host());
      const criteria = scope?.searchCriteria ?? stored();
      const value = criteria?.[key];
      if (!value) {
        // `if (!scope.searchCriteria.x) { scope.searchCriteria.x = null; scope.saveSC(); }`
        save(null);
      }
      return value || '';
    },
    save: (value) => save(value),
  };
  function save(value: string | null): void {
    const scope = bridge.scopeOf(host());
    if (scope?.searchCriteria && scope.saveSC) {
      scope.searchCriteria[key] = value;
      scope.saveSC();
      return;
    }
    const criteria = stored();
    criteria[key] = value;
    storage.set('searchCriteria', criteria);
  }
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
