import { ChargeSummary, FormValue, NamedOption } from './product-http';

/** "Configure fund sources for payment channels" row of the product forms. */
export interface FundSourceRow {
  paymentTypeId?: FormValue;
  fundSourceAccountId?: FormValue;
  paymentTypeOptions?: NamedOption[];
  assetAccountOptions?: NamedOption[];
  /** Create wizards: labels for the summary step. */
  paymentType?: { name?: string; value?: string };
  fundSourceAccount?: { name?: string };
}

/** "Map fees / penalties to specific income accounts" row of the product forms. */
export interface ChargeIncomeRow {
  chargeId?: FormValue;
  incomeAccountId?: FormValue;
  chargeOptions?: ChargeSummary[];
  penaltyOptions?: ChargeSummary[];
  incomeAccountOptions?: NamedOption[];
  /** Create wizards: labels for the summary step. */
  charge?: { name?: string };
  incomeAccount?: { name?: string };
}

/** Request rows `{paymentTypeId, fundSourceAccountId}`. */
export function fundSourceMappings(rows: FundSourceRow[]): { paymentTypeId?: FormValue; fundSourceAccountId?: FormValue }[] {
  return rows.map((r) => ({ paymentTypeId: r.paymentTypeId, fundSourceAccountId: r.fundSourceAccountId }));
}

/** Request rows `{chargeId, incomeAccountId}`. */
export function chargeIncomeMappings(rows: ChargeIncomeRow[]): { chargeId?: FormValue; incomeAccountId?: FormValue }[] {
  return rows.map((r) => ({ chargeId: r.chargeId, incomeAccountId: r.incomeAccountId }));
}

/** Request rows `{id}` of the selected charges. */
export function chargeIds(charges: { id: number }[]): { id: number }[] {
  return charges.map((c) => ({ id: c.id }));
}

/** The "advanced accounting rules" show/hide link. */
export function toggleShowOrHide(value: string): string {
  if (value == 'show') {
    return 'hide';
  }
  if (value == 'hide') {
    return 'show';
  }
  return value;
}
