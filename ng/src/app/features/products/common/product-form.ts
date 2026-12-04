import { Directive, inject } from '@angular/core';
import { ChargesApi } from '../charges/charges.api';
import { ChargeIncomeRow, FundSourceRow, chargeIds, chargeIncomeMappings, fundSourceMappings, toggleShowOrHide } from './product-accounting';
import { AccountingMappingOptions, ChargeAccountMapping, ChargeSummary, FormValue, NamedOption, PaymentChannelMapping } from './product-http';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** What the shared form part reads from a product template / product. */
export interface ProductFormSource {
  chargeOptions?: ChargeSummary[];
  penaltyOptions?: ChargeSummary[];
  paymentTypeOptions?: NamedOption[];
  accountingMappingOptions?: AccountingMappingOptions;
  paymentChannelToFundSourceMappings?: PaymentChannelMapping[];
  feeToIncomeAccountMappings?: ChargeAccountMapping[];
  penaltyToIncomeAccountMappings?: ChargeAccountMapping[];
}

/** The request fields the shared part adds on submit. */
export interface ProductFormMappings {
  paymentChannelToFundSourceMappings?: { paymentTypeId?: FormValue; fundSourceAccountId?: FormValue }[];
  feeToIncomeAccountMappings?: { chargeId?: FormValue; incomeAccountId?: FormValue }[];
  penaltyToIncomeAccountMappings?: { chargeId?: FormValue; incomeAccountId?: FormValue }[];
  charges?: { id: number }[];
  locale?: string;
}

/**
 * The part the savings, fixed deposit and recurring deposit product forms share (their legacy controllers repeated
 * it): charges, the accounting mapping rows (fund sources, fee and penalty income accounts), the "advanced accounting
 * rules" toggle and the request fields built from them.
 */
@Directive()
export abstract class ProductFormBase<P extends ProductFormSource, F extends ProductFormMappings> {
  private readonly chargesApi = inject(ChargesApi);
  protected readonly nav = inject(NavigationService);
  protected readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
  attempted: Record<string, boolean> = {};
  abstract formData: F;
  product: P | null = null;
  charges: ChargeSummary[] = [];
  chargeId: number | string | null = null;
  showOrHideValue = 'show';
  configureFundOptions: FundSourceRow[] = [];
  specificIncomeaccounts: ChargeIncomeRow[] = [];
  penaltySpecificIncomeaccounts: ChargeIncomeRow[] = [];
  assetAccountOptions: NamedOption[] = [];
  liabilityAccountOptions: NamedOption[] = [];
  incomeAccountOptions: NamedOption[] = [];
  expenseAccountOptions: NamedOption[] = [];

  /** Accounts offered for a new fund source row (savings: the payment account mapping; deposits: asset accounts). */
  protected fundSourceAccounts(): NamedOption[] {
    return this.assetAccountOptions;
  }

  /** Account option lists of the template's `accountingMappingOptions`. */
  protected setAccountOptions(product: P): void {
    const accounts = product.accountingMappingOptions ?? {};
    this.assetAccountOptions = accounts.assetAccountOptions || [];
    this.liabilityAccountOptions = accounts.liabilityAccountOptions || [];
    this.incomeAccountOptions = accounts.incomeAccountOptions || [];
    this.expenseAccountOptions = accounts.expenseAccountOptions || [];
  }

  /** Edit forms: rows for the product's existing mappings. */
  protected loadMappings(data: P): void {
    for (const fundSource of data.paymentChannelToFundSourceMappings ?? []) {
      this.configureFundOptions.push({
        paymentTypeId: fundSource.paymentType?.id,
        fundSourceAccountId: fundSource.fundSourceAccount?.id,
        paymentTypeOptions: data.paymentTypeOptions,
        assetAccountOptions: this.assetAccountOptions,
      });
    }
    for (const fee of data.feeToIncomeAccountMappings ?? []) {
      this.specificIncomeaccounts.push({
        chargeId: fee.charge?.id,
        incomeAccountId: fee.incomeAccount?.id,
        chargeOptions: data.chargeOptions,
        incomeAccountOptions: this.incomeAccountOptions,
      });
    }
    for (const penalty of data.penaltyToIncomeAccountMappings ?? []) {
      this.penaltySpecificIncomeaccounts.push({
        chargeId: penalty.charge?.id,
        incomeAccountId: penalty.incomeAccount?.id,
        penaltyOptions: data.penaltyOptions,
        incomeAccountOptions: this.incomeAccountOptions,
      });
    }
  }

  showOrHide(value: string): void {
    this.showOrHideValue = toggleShowOrHide(value);
  }

  chargeSelected(chargeId: number | string | null): void {
    if (chargeId) {
      this.chargesApi.get(chargeId, true).subscribe((data) => {
        this.charges.push({ ...data, chargeId: data.id });
        this.chargeId = '';
      });
    }
  }

  deleteCharge(index: number): void {
    this.charges.splice(index, 1);
  }

  addConfigureFundSource(): void {
    const p = this.product;
    const accounts = this.fundSourceAccounts();
    if (p?.paymentTypeOptions && p.paymentTypeOptions.length > 0 && accounts && accounts.length > 0) {
      this.configureFundOptions.push({
        paymentTypeId: p.paymentTypeOptions[0].id,
        fundSourceAccountId: accounts[0].id,
        paymentTypeOptions: p.paymentTypeOptions,
        assetAccountOptions: accounts,
      });
    }
  }

  mapFees(): void {
    const p = this.product;
    if (p?.chargeOptions && p.chargeOptions.length > 0 && this.incomeAccountOptions && this.incomeAccountOptions.length > 0) {
      this.specificIncomeaccounts.push({
        chargeId: p.chargeOptions[0].id,
        incomeAccountId: this.incomeAccountOptions[0].id,
        chargeOptions: p.chargeOptions,
        incomeAccountOptions: p.accountingMappingOptions?.incomeAccountOptions,
      });
    }
  }

  mapPenalty(): void {
    const p = this.product;
    if (p?.penaltyOptions && p.penaltyOptions.length > 0 && this.incomeAccountOptions && this.incomeAccountOptions.length > 0) {
      this.penaltySpecificIncomeaccounts.push({
        chargeId: p.penaltyOptions[0].id,
        incomeAccountId: this.incomeAccountOptions[0].id,
        penaltyOptions: p.penaltyOptions,
        incomeAccountOptions: this.incomeAccountOptions,
      });
    }
  }

  deleteFund(index: number): void {
    this.configureFundOptions.splice(index, 1);
  }

  deleteFee(index: number): void {
    this.specificIncomeaccounts.splice(index, 1);
  }

  deletePenalty(index: number): void {
    this.penaltySpecificIncomeaccounts.splice(index, 1);
  }

  /** Mapping rows, charges and locale, appended to the form data like the legacy submit. */
  protected completeMappings(): void {
    const f = this.formData;
    f.paymentChannelToFundSourceMappings = fundSourceMappings(this.configureFundOptions);
    f.feeToIncomeAccountMappings = chargeIncomeMappings(this.specificIncomeaccounts);
    f.penaltyToIncomeAccountMappings = chargeIncomeMappings(this.penaltySpecificIncomeaccounts);
    f.charges = chargeIds(this.charges);
    f.locale = this.fmt.localeCode;
  }
}
