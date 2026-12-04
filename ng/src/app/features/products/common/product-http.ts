import { API_VERSION_PATH } from '../../../core/api-config';

/** Scalar query parameter value; `null`/`undefined` are left out like `$httpParamSerializer` did. */
export type QueryValue = string | number | boolean | null | undefined;

/** AngularJS `encodeUriQuery` (the encoding `$http` used for query strings). */
function encodeQuery(value: string): string {
  return encodeURIComponent(value)
    .replace(/%40/gi, '@')
    .replace(/%3A/gi, ':')
    .replace(/%24/g, '$')
    .replace(/%2C/gi, ',')
    .replace(/%3B/gi, ';')
    .replace(/%20/g, '+');
}

/** AngularJS `encodeUriSegment` (path parameters such as product names in chart URLs). */
export function encodeSegment(value: string | number): string {
  return encodeURIComponent(String(value))
    .replace(/%40/gi, '@')
    .replace(/%3A/gi, ':')
    .replace(/%24/g, '$')
    .replace(/%2C/gi, ',')
    .replace(/%3B/gi, ';')
    .replace(/%26/gi, '&')
    .replace(/%3D/gi, '=')
    .replace(/%2B/gi, '+');
}

/**
 * Query string with the same bytes the legacy `$resource` calls produced: keys sorted, empty values skipped, objects
 * as JSON, AngularJS encoding. Building the string ourselves (instead of HttpParams, which keeps insertion order and
 * encodes differently) keeps the request URLs identical to the original app.
 */
export function ngQuery(params: Record<string, QueryValue | object>): string {
  const parts: string[] = [];
  for (const key of Object.keys(params).sort()) {
    const value = params[key];
    if (value === null || value === undefined) {
      continue;
    }
    const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
    parts.push(encodeQuery(key) + '=' + encodeQuery(text));
  }
  return parts.join('&');
}

/** `API_VERSION_PATH + path`, plus the query string when there is one. */
export function apiUrl(path: string, params: Record<string, QueryValue | object> = {}): string {
  const qs = ngQuery(params);
  return API_VERSION_PATH + path + (qs ? '?' + qs : '');
}

/** Write responses of Fineract commands. */
export interface CommandResult {
  resourceId?: number;
  productId?: number;
  changes?: Record<string, unknown>;
}

/** `{id, value, code}` enum options Fineract returns in templates. */
export interface EnumOption {
  id: number;
  code?: string;
  value?: string;
}

/** `{id, name}` options (products, accounts, payment types…). */
export interface NamedOption {
  id: number;
  name?: string;
  glCode?: string;
}

export interface CurrencyOption {
  code: string;
  name?: string;
  decimalPlaces?: number;
  inMultiplesOf?: number;
  displaySymbol?: string;
  nameCode?: string;
  displayLabel?: string;
}

/** Fineract local dates (`[yyyy, M, d]`). */
export type ApiDate = number[] | string;

/** A route parameter used as a path segment (`$routeParams` values). */
export type Id = string | number | null | undefined;

/** `/<id>` for a path parameter; nothing when it is missing (`$resource` dropped empty segments). */
export function seg(id: Id): string {
  return id === null || id === undefined || id === '' ? '' : '/' + encodeSegment(id);
}

/** A form value as typed or chosen (text inputs give strings, selects ids, checkboxes booleans). */
export type FormValue = string | number | boolean | null | undefined;

/** Accounting rule, GL account and charge pieces shared by the product payloads. */
export interface ChargeSummary {
  id: number;
  chargeId?: number;
  name?: string;
  amount?: number;
  penalty?: boolean;
  currency?: CurrencyOption;
  chargeTimeType?: EnumOption;
  chargeCalculationType?: EnumOption;
  chargeAppliesTo?: EnumOption;
}

export interface AccountingMappingOptions {
  assetAccountOptions?: NamedOption[];
  incomeAccountOptions?: NamedOption[];
  expenseAccountOptions?: NamedOption[];
  liabilityAccountOptions?: NamedOption[];
  equityAccountOptions?: NamedOption[];
  assetAndLiabilityAccountOptions?: NamedOption[];
}

/** `{name}` of a mapped GL account in a product's `accountingMappings` (and the wizard summaries). */
export interface AccountName {
  id?: number;
  name?: string;
  glCode?: string;
}

/** The GL accounts a savings or deposit product maps (`accountingMappings`). */
export type SavingsAccountingMappings = Partial<
  Record<
    | 'savingsReferenceAccount'
    | 'savingsControlAccount'
    | 'transfersInSuspenseAccount'
    | 'escheatLiabilityAccount'
    | 'incomeFromFeeAccount'
    | 'incomeFromPenaltyAccount'
    | 'interestOnSavingsAccount'
    | 'writeOffAccount'
    | 'overdraftPortfolioControl'
    | 'incomeFromInterest',
    AccountName
  >
>;

/** A mapping row as the create wizards' summary shows it (request ids plus the chosen labels). */
export interface SummaryMappingRow {
  paymentTypeId?: FormValue;
  fundSourceAccountId?: FormValue;
  chargeId?: FormValue;
  incomeAccountId?: FormValue;
  paymentType?: { name?: string; value?: string };
  fundSourceAccount?: { name?: string };
  charge?: { name?: string };
  incomeAccount?: { name?: string };
}

/** One "configure fund source for payment channels" row in API data. */
export interface PaymentChannelMapping {
  paymentType?: NamedOption & { value?: string };
  fundSourceAccount?: AccountName;
}

/** One "map fees/penalties to income accounts" row in API data. */
export interface ChargeAccountMapping {
  charge?: NamedOption;
  incomeAccount?: AccountName;
}
