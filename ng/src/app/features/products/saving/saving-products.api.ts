import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AccountName, SavingsAccountingMappings, SummaryMappingRow, ChargeAccountMapping, ChargeSummary, CurrencyOption, EnumOption, FormValue, Id, NamedOption, PaymentChannelMapping, seg } from '../common/product-http';
import { ProductFormMappings, ProductFormSource } from '../common/product-form';
import { CommandResult, apiPath } from '../../../core/api-url';

/** `GET /savingsproducts/template` (also part of `?template=true`). */
export interface SavingProductTemplate extends ProductFormSource {
  currencyOptions?: CurrencyOption[];
  interestCompoundingPeriodType?: EnumOption;
  interestPostingPeriodType?: EnumOption;
  interestCalculationType?: EnumOption;
  interestCalculationDaysInYearType?: EnumOption;
  interestCompoundingPeriodTypeOptions?: EnumOption[];
  interestPostingPeriodTypeOptions?: EnumOption[];
  interestCalculationTypeOptions?: EnumOption[];
  interestCalculationDaysInYearTypeOptions?: EnumOption[];
  lockinPeriodFrequencyTypeOptions?: EnumOption[];
  taxGroupOptions?: NamedOption[];
  accountMappingForPayment?: string;
}

export interface SavingProduct extends SavingProductTemplate {
  id: number;
  name?: string;
  shortName?: string;
  description?: string;
  currency?: CurrencyOption;
  nominalAnnualInterestRate?: number;
  minRequiredOpeningBalance?: number;
  lockinPeriodFrequency?: number;
  lockinPeriodFrequencyType?: EnumOption;
  withdrawalFeeForTransfers?: boolean;
  allowOverdraft?: boolean;
  overdraftLimit?: number;
  nominalAnnualInterestRateOverdraft?: number;
  minOverdraftForInterestCalculation?: number;
  minBalanceForInterestCalculation?: number;
  enforceMinRequiredBalance?: boolean;
  minRequiredBalance?: number;
  lienAllowed?: boolean;
  maxAllowedLienLimit?: number;
  withHoldTax?: boolean;
  taxGroup?: NamedOption;
  isDormancyTrackingActive?: boolean;
  daysToInactive?: number;
  daysToDormancy?: number;
  daysToEscheat?: number;
  accountingRule?: EnumOption;
  charges?: ChargeSummary[];
  accountingMappings?: SavingsAccountingMappings;
  paymentChannelToFundSourceMappings?: PaymentChannelMapping[];
  feeToIncomeAccountMappings?: ChargeAccountMapping[];
  penaltyToIncomeAccountMappings?: ChargeAccountMapping[];
}

/** Request body of savings product create/update. */
export interface SavingProductForm extends ProductFormMappings {
  name?: FormValue;
  shortName?: FormValue;
  description?: FormValue;
  currencyCode?: FormValue;
  digitsAfterDecimal?: FormValue;
  inMultiplesOf?: FormValue;
  nominalAnnualInterestRate?: FormValue;
  minRequiredOpeningBalance?: FormValue;
  lockinPeriodFrequency?: FormValue;
  lockinPeriodFrequencyType?: FormValue;
  withdrawalFeeForTransfers?: FormValue;
  interestCompoundingPeriodType?: FormValue;
  interestPostingPeriodType?: FormValue;
  interestCalculationType?: FormValue;
  interestCalculationDaysInYearType?: FormValue;
  accountingRule?: FormValue;
  allowOverdraft?: FormValue;
  overdraftLimit?: FormValue;
  nominalAnnualInterestRateOverdraft?: FormValue;
  minOverdraftForInterestCalculation?: FormValue;
  minBalanceForInterestCalculation?: FormValue;
  enforceMinRequiredBalance?: FormValue;
  minRequiredBalance?: FormValue;
  lienAllowed?: FormValue;
  maxAllowedLienLimit?: FormValue;
  withHoldTax?: FormValue;
  taxGroupId?: FormValue;
  isDormancyTrackingActive?: FormValue;
  daysToInactive?: FormValue;
  daysToDormancy?: FormValue;
  daysToEscheat?: FormValue;
  savingsReferenceAccountId?: FormValue;
  savingsControlAccountId?: FormValue;
  transfersInSuspenseAccountId?: FormValue;
  escheatLiabilityId?: FormValue;
  incomeFromFeeAccountId?: FormValue;
  incomeFromPenaltyAccountId?: FormValue;
  interestOnSavingsAccountId?: FormValue;
  writeOffAccountId?: FormValue;
  overdraftPortfolioControlId?: FormValue;
  incomeFromInterestId?: FormValue;
}

/** The create wizard's summary step: form values plus the labels of the chosen options. */
export interface SavingProductPreview extends SavingProductForm {
  currency?: { name?: string };
  interestCompoundingPeriodOption?: { value?: string };
  interestPostingPeriodOption?: { value?: string };
  interestCalculationOption?: { value?: string };
  interestCalculationDaysInYearOption?: { value?: string };
  lockinPeriodFrequencyOption?: { value?: string };
  taxGroup?: { name?: string };
  accountingMappings?: SavingsAccountingMappings;
  paymentChannelToFundSourceMappings?: SummaryMappingRow[];
  feeToIncomeAccountMappings?: SummaryMappingRow[];
  penaltyToIncomeAccountMappings?: SummaryMappingRow[];
}

/** `savingProductResource` (`/savingsproducts/:savingProductId/:resourceType`). */
@Injectable({ providedIn: 'root' })
export class SavingProductsApi {
  private readonly http = inject(HttpClient);

  getAll(): Observable<SavingProduct[]> {
    return this.http.get<SavingProduct[]>(apiPath('/savingsproducts'));
  }

  get(id: Id): Observable<SavingProduct> {
    return this.http.get<SavingProduct>(apiPath('/savingsproducts' + seg(id), { template: 'true' }));
  }

  template(): Observable<SavingProductTemplate> {
    return this.http.get<SavingProductTemplate>(apiPath('/savingsproducts/template'));
  }

  create(body: SavingProductForm): Observable<CommandResult> {
    return this.http.post<CommandResult>(apiPath('/savingsproducts'), body);
  }

  update(id: Id, body: SavingProductForm): Observable<CommandResult> {
    return this.http.put<CommandResult>(apiPath('/savingsproducts' + seg(id)), body);
  }
}

/** Accounts a payment channel can be mapped to, per `accountMappingForPayment` (asset/liability/expense/income). */
export function paymentAccounts(config: string | undefined, accounts: { asset: NamedOption[]; liability: NamedOption[]; expense: NamedOption[]; income: NamedOption[] }): NamedOption[] {
  const c = (config ?? '').toLowerCase();
  let out: NamedOption[] = [];
  if (c.indexOf('asset') > -1) out = out.concat(accounts.asset);
  if (c.indexOf('liability') > -1) out = out.concat(accounts.liability);
  if (c.indexOf('expense') > -1) out = out.concat(accounts.expense);
  if (c.indexOf('income') > -1) out = out.concat(accounts.income);
  return out;
}
