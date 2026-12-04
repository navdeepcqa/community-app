import { encodeUriSegment } from '../../../core/api-url';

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
  return id === null || id === undefined || id === '' ? '' : '/' + encodeUriSegment(String(id));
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
