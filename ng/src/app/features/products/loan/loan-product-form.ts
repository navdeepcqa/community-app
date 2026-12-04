import { Directive, inject } from '@angular/core';
import { ChargesApi } from '../charges/charges.api';
import { ChargeIncomeRow, FundSourceRow, chargeIds, chargeIncomeMappings, fundSourceMappings, toggleShowOrHide } from '../common/product-accounting';
import { NamedOption } from '../common/product-http';
import { LoanProductForm } from './loan-product-form.model';
import { AttributeOverride, BorrowerCycleVariation, LoanCharge, LoanProduct, LoanRate, Lookup } from './loan-product.model';
import { LoanProductsApi } from './loan-products.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { sameValue } from '../../../shared/forms';

/** Variation lists of the loan product form. */
type VariationList = 'principalVariationsForBorrowerCycle' | 'interestRateVariationsForBorrowerCycle' | 'numberOfRepaymentVariationsForBorrowerCycle';

/**
 * What CreateLoanProductController.js and EditLoanProductController.js share: option lists, charges, rates, borrower
 * cycle variations, accounting mapping rows, the "allow overriding" flags and the request clean-up on submit.
 */
@Directive()
export abstract class LoanProductFormBase {
  protected readonly api = inject(LoanProductsApi);
  protected readonly chargesApi = inject(ChargesApi);
  protected readonly nav = inject(NavigationService);
  protected readonly fmt = inject(FormatService);

  readonly cmp = sameValue;
  readonly restrictDate = new Date();
  /** Day of month 1–28 for the interest recalculation "on day" selects. */
  readonly interestRecalculationOnDayTypeOptions = Array.from({ length: 28 }, (_, i) => i + 1);
  attempted: Record<string, boolean> = {};
  abstract formData: LoanProductForm;
  product: LoanProduct | null = null;
  date: { first?: Date | string; second?: Date | string; recalculationRestFrequencyDate?: Date | string; recalculationCompoundingFrequencyDate?: Date | string } = {};
  charges: LoanCharge[] = [];
  chargeId: number | string | null = null;
  penalityId: number | string | null = null;
  showOrHideValue = 'show';
  configureFundOptions: FundSourceRow[] = [];
  specificIncomeAccountMapping: ChargeIncomeRow[] = [];
  penaltySpecificIncomeaccounts: ChargeIncomeRow[] = [];
  assetAccountOptions: NamedOption[] = [];
  incomeAccountOptions: NamedOption[] = [];
  expenseAccountOptions: NamedOption[] = [];
  liabilityAccountOptions: NamedOption[] = [];
  incomeAndLiabilityAccountOptions: NamedOption[] = [];
  penaltyOptions: LoanCharge[] = [];
  chargeOptions: LoanCharge[] = [];
  overduecharges: LoanCharge[] = [];
  floatingRateOptions: Lookup[] | undefined;
  pvFlag = false;
  rvFlag = false;
  irFlag = false;
  // "Allow overriding select attributes" checkboxes.
  allowAttributeConfiguration: boolean | undefined;
  amortization: boolean | undefined;
  arrearsTolerance: boolean | undefined;
  graceOnArrearsAging: boolean | undefined;
  interestCalcPeriod: boolean | undefined;
  interestMethod: boolean | undefined;
  graceOnPrincipalAndInterest: boolean | undefined;
  repaymentFrequency: boolean | undefined;
  transactionProcessingStrategy: boolean | undefined;
  // Rates module.
  rateOptions: LoanRate[] = [];
  currentRate: LoanRate | string | null = null;
  calculatedRatePerPeriod: number | undefined;
  enableRates: boolean | undefined;
  rateFlag = false;

  /** The rates chosen for the product (create keeps its own list, edit the form's `rates`). */
  protected abstract rateList(): LoanRate[];

  /** Account option lists and charge/penalty lists of the template or product. */
  protected setOptions(data: LoanProduct): void {
    const accounts = data.accountingMappingOptions ?? {};
    this.assetAccountOptions = accounts.assetAccountOptions || [];
    this.incomeAccountOptions = accounts.incomeAccountOptions || [];
    this.expenseAccountOptions = accounts.expenseAccountOptions || [];
    this.liabilityAccountOptions = accounts.liabilityAccountOptions || [];
    this.incomeAndLiabilityAccountOptions = this.incomeAccountOptions.concat(this.liabilityAccountOptions);
    this.penaltyOptions = data.penaltyOptions || [];
    this.chargeOptions = data.chargeOptions || [];
  }

  /** Penalties charged on overdue installments (the overdue charge select). */
  protected setOverdueCharges(): void {
    this.overduecharges = this.penaltyOptions.filter((p) => p.chargeTimeType?.code == 'chargeTimeType.overdueInstallment');
  }

  isAccountingEnabled(): boolean {
    const rule = this.formData.accountingRule;
    return rule == 2 || rule == 3 || rule == 4;
  }

  isAccrualAccountingEnabled(): boolean {
    const rule = this.formData.accountingRule;
    return rule == 3 || rule == 4;
  }

  /** Unticking "allow overriding" clears every attribute flag. */
  setAttributeValues(): void {
    if (this.allowAttributeConfiguration == false) {
      this.amortization = false;
      this.arrearsTolerance = false;
      this.graceOnArrearsAging = false;
      this.interestCalcPeriod = false;
      this.interestMethod = false;
      this.graceOnPrincipalAndInterest = false;
      this.repaymentFrequency = false;
      this.transactionProcessingStrategy = false;
    }
  }

  /** Charges offered: same currency, and disbursement charges (time type 12) only for multi-disbursal loans. */
  filterCharges(currencyCode: unknown, multiDisburseLoan: unknown): (item: LoanCharge) => boolean {
    return (item) => {
      if (multiDisburseLoan != true && item.chargeTimeType?.id == 12) {
        return false;
      }
      return item.currency?.code == currencyCode;
    };
  }

  showOrHide(value: string): void {
    this.showOrHideValue = toggleShowOrHide(value);
  }

  deleteCharge(index: number): void {
    this.charges.splice(index, 1);
  }

  deleteFund(index: number): void {
    this.configureFundOptions.splice(index, 1);
  }

  deleteFee(index: number): void {
    this.specificIncomeAccountMapping.splice(index, 1);
  }

  deletePenalty(index: number): void {
    this.penaltySpecificIncomeaccounts.splice(index, 1);
  }

  private addVariation(list: VariationList): void {
    (this.formData[list] ??= []).push({ valueConditionType: this.product?.valueConditionTypeOptions?.[0]?.id });
  }

  addPrincipalVariation(): void {
    this.pvFlag = true;
    this.addVariation('principalVariationsForBorrowerCycle');
  }

  addInterestRateVariation(): void {
    this.irFlag = true;
    this.addVariation('interestRateVariationsForBorrowerCycle');
  }

  addNumberOfRepaymentVariation(): void {
    this.rvFlag = true;
    this.addVariation('numberOfRepaymentVariationsForBorrowerCycle');
  }

  deletePrincipalVariation(index: number): void {
    this.formData.principalVariationsForBorrowerCycle?.splice(index, 1);
  }

  deleteInterestRateVariation(index: number): void {
    this.formData.interestRateVariationsForBorrowerCycle?.splice(index, 1);
  }

  deleterepaymentVariation(index: number): void {
    this.formData.numberOfRepaymentVariationsForBorrowerCycle?.splice(index, 1);
  }

  rateSelected(currentRate: LoanRate | string | null): void {
    if (currentRate && typeof currentRate === 'object') {
      this.beforeRateAdded();
      this.rateList().push(currentRate);
      this.rateOptions.splice(this.rateOptions.indexOf(currentRate), 1);
      this.currentRate = '';
      this.calculateRates();
    }
  }

  /** Create sets the rate flag when a rate is added; edit does not. */
  protected beforeRateAdded(): void {
    // nothing by default
  }

  /** The interest rate range follows the chosen rates: min = lowest rate, default = max = their sum. */
  calculateRates(): void {
    let total: number | undefined = 0;
    let minRate: number | undefined = 0;
    for (const rate of this.rateList()) {
      if (rate.percentage < (minRate as number) || minRate === 0) {
        minRate = rate.percentage;
      }
      total = (total as number) + rate.percentage;
    }
    if (minRate === 0) {
      minRate = undefined;
    }
    if (total === 0) {
      total = undefined;
      this.rateFlag = false;
    }
    this.formData.minInterestRatePerPeriod = minRate;
    this.formData.interestRatePerPeriod = total;
    this.formData.maxInterestRatePerPeriod = total;
    this.calculatedRatePerPeriod = total;
  }

  deleteRate(index: number): void {
    this.rateOptions.push(this.rateList()[index]);
    this.rateList().splice(index, 1);
    this.calculateRates();
  }

  /** `allowAttributeOverrides` of the request (all false when overriding is not allowed). */
  protected attributeOverrides(): Record<AttributeOverride, boolean> {
    this.setAttributeValues();
    return {
      amortizationType: this.amortization as boolean,
      interestType: this.interestMethod as boolean,
      transactionProcessingStrategyId: this.transactionProcessingStrategy as boolean,
      interestCalculationPeriodType: this.interestCalcPeriod as boolean,
      inArrearsTolerance: this.arrearsTolerance as boolean,
      repaymentEvery: this.repaymentFrequency as boolean,
      graceOnPrincipalAndInterestPayment: this.graceOnPrincipalAndInterest as boolean,
      graceOnArrearsAgeing: this.graceOnArrearsAging as boolean,
    };
  }

  /** Mapping rows and charges, the first request fields both forms add on submit. */
  protected addMappings(): void {
    const f = this.formData;
    f.paymentChannelToFundSourceMappings = fundSourceMappings(this.configureFundOptions);
    f.feeToIncomeAccountMappings = chargeIncomeMappings(this.specificIncomeAccountMapping);
    f.penaltyToIncomeAccountMappings = chargeIncomeMappings(this.penaltySpecificIncomeaccounts);
    f.charges = chargeIds(this.charges);
  }

  /** The submit clean-up both legacy controllers did after building the request. */
  protected cleanUp(): void {
    const f = this.formData;
    if (f.isInterestRecalculationEnabled) {
      f.recalculationRestFrequencyDate = this.fmt.date(this.date.recalculationRestFrequencyDate);
      f.recalculationCompoundingFrequencyDate = this.fmt.date(this.date.recalculationCompoundingFrequencyDate);
    } else {
      delete f.interestRecalculationCompoundingMethod;
      delete f.rescheduleStrategyMethod;
      delete f.recalculationRestFrequencyType;
      delete f.recalculationRestFrequencyInterval;
    }
    if (f.isLinkedToFloatingInterestRates) {
      delete f.interestRatePerPeriod;
      delete f.minInterestRatePerPeriod;
      delete f.maxInterestRatePerPeriod;
      delete f.interestRateFrequencyType;
    } else {
      delete f.floatingRatesId;
      delete f.interestRateDifferential;
      delete f.isFloatingInterestRateCalculationAllowed;
      delete f.minDifferentialLendingRate;
      delete f.defaultDifferentialLendingRate;
      delete f.maxDifferentialLendingRate;
    }
    if (!f.allowVariableInstallments) {
      delete f.minimumGap;
      delete f.maximumGap;
    }
    if (f.interestCalculationPeriodType == 0) {
      f.allowPartialPeriodInterestCalcualtion = false;
    }
    if (f.amortizationType != 0) {
      f.fixedPrincipalPercentagePerInstallment = null;
    }
    if (f.recalculationCompoundingFrequencyType == 4) {
      if (f.recalculationCompoundingFrequencyNthDayType == -2) {
        delete f.recalculationCompoundingFrequencyNthDayType;
        delete f.recalculationCompoundingFrequencyDayOfWeekType;
      } else {
        delete f.recalculationCompoundingFrequencyOnDayType;
      }
    } else if (f.recalculationCompoundingFrequencyType == 3) {
      delete f.recalculationCompoundingFrequencyOnDayType;
      delete f.recalculationCompoundingFrequencyNthDayType;
    }
    if (f.recalculationRestFrequencyType == 4) {
      if (f.recalculationRestFrequencyNthDayType == -2) {
        delete f.recalculationRestFrequencyNthDayType;
        delete f.recalculationRestFrequencyDayOfWeekType;
      } else {
        delete f.recalculationRestFrequencyOnDayType;
      }
    } else if (f.recalculationRestFrequencyType == 3) {
      delete f.recalculationRestFrequencyOnDayType;
      delete f.recalculationRestFrequencyNthDayType;
    }
  }
}
