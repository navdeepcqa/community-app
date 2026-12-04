import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { LoanProductForm } from './loan-product-form.model';
import { BorrowerCycleVariation, LoanProduct, LoanRate } from './loan-product.model';
import { LoanProductFormBase } from './loan-product-form';

/** A product's borrower cycle variations as form rows. */
function variationRows(list: LoanProduct['principalVariationsForBorrowerCycle']): BorrowerCycleVariation[] {
  return (list ?? []).map((v) => ({
    id: v.id,
    borrowerCycleNumber: v.borrowerCycleNumber,
    valueConditionType: v.valueConditionType?.id,
    minValue: v.minValue,
    maxValue: v.maxValue,
    defaultValue: v.defaultValue,
  }));
}

/** `#/editloanproduct/:id` (S4-R003), EditLoanProductController.js: the loan product form filled from the product. */
@Component({
  selector: 'mifos-p-editloanproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editloanproduct.html',
})
export class EditloanproductComponent extends LoanProductFormBase implements OnInit {
  readonly id = input<string | null>(null);

  formData: LoanProductForm = {};
  ratesEnabled: boolean | undefined;

  protected rateList(): LoanRate[] {
    return (this.formData.rates ??= []);
  }

  ngOnInit(): void {
    this.setFlag();
    this.api.get(this.id()).subscribe((data) => this.load(data));
  }

  /** Variation sections open when the lists exist. */
  private setFlag(): void {
    if (this.formData.principalVariationsForBorrowerCycle) this.pvFlag = true;
    if (this.formData.numberOfRepaymentVariationsForBorrowerCycle) this.rvFlag = true;
    if (this.formData.interestRateVariationsForBorrowerCycle) this.irFlag = true;
  }

  private load(p: LoanProduct): void {
    this.product = p;
    this.ratesEnabled = p.ratesEnabled;
    this.setOptions(p);
    this.charges = p.charges || [];
    if (p.startDate) {
      this.date.first = new Date(p.startDate as string);
    }
    if (p.closeDate) {
      this.date.second = new Date(p.closeDate as string);
    }
    this.setOverdueCharges();
    p.interestRecalculationNthDayTypeOptions?.push({ code: 'onDay', id: -2, value: 'on day' });
    this.formData = {
      name: p.name,
      shortName: p.shortName,
      description: p.description,
      fundId: p.fundId,
      includeInBorrowerCycle: p.includeInBorrowerCycle,
      useBorrowerCycle: p.useBorrowerCycle,
      currencyCode: p.currency?.code,
      digitsAfterDecimal: p.currency?.decimalPlaces,
      inMultiplesOf: p.currency?.inMultiplesOf,
      principal: p.principal,
      minPrincipal: p.minPrincipal,
      maxPrincipal: p.maxPrincipal,
      numberOfRepayments: p.numberOfRepayments,
      minNumberOfRepayments: p.minNumberOfRepayments,
      maxNumberOfRepayments: p.maxNumberOfRepayments,
      repaymentEvery: p.repaymentEvery,
      repaymentFrequencyType: p.repaymentFrequencyType?.id,
      interestRatePerPeriod: p.interestRatePerPeriod,
      minInterestRatePerPeriod: p.minInterestRatePerPeriod,
      maxInterestRatePerPeriod: p.maxInterestRatePerPeriod,
      interestRateFrequencyType: p.interestRateFrequencyType?.id,
      amortizationType: p.amortizationType?.id,
      fixedPrincipalPercentagePerInstallment: p.fixedPrincipalPercentagePerInstallment,
      interestType: p.interestType?.id,
      interestCalculationPeriodType: p.interestCalculationPeriodType?.id,
      allowPartialPeriodInterestCalcualtion: p.allowPartialPeriodInterestCalcualtion,
      inArrearsTolerance: p.inArrearsTolerance,
      transactionProcessingStrategyId: p.transactionProcessingStrategyId,
      graceOnPrincipalPayment: p.graceOnPrincipalPayment,
      graceOnInterestPayment: p.graceOnInterestPayment,
      graceOnInterestCharged: p.graceOnInterestCharged,
      graceOnArrearsAgeing: p.graceOnArrearsAgeing,
      overdueDaysForNPA: p.overdueDaysForNPA,
      accountMovesOutOfNPAOnlyOnArrearsCompletion: p.accountMovesOutOfNPAOnlyOnArrearsCompletion,
      accountingRule: p.accountingRule?.id,
      principalVariationsForBorrowerCycle: variationRows(p.principalVariationsForBorrowerCycle),
      interestRateVariationsForBorrowerCycle: variationRows(p.interestRateVariationsForBorrowerCycle),
      numberOfRepaymentVariationsForBorrowerCycle: variationRows(p.numberOfRepaymentVariationsForBorrowerCycle),
      multiDisburseLoan: p.multiDisburseLoan,
      maxTrancheCount: p.maxTrancheCount,
      outstandingLoanBalance: p.outstandingLoanBalance,
      daysInYearType: p.daysInYearType?.id,
      daysInMonthType: p.daysInMonthType?.id,
      isInterestRecalculationEnabled: p.isInterestRecalculationEnabled,
      holdGuaranteeFunds: p.holdGuaranteeFunds,
      minimumDaysBetweenDisbursalAndFirstRepayment: p.minimumDaysBetweenDisbursalAndFirstRepayment,
      principalThresholdForLastInstallment: p.principalThresholdForLastInstallment,
      installmentAmountInMultiplesOf: p.installmentAmountInMultiplesOf,
      canDefineInstallmentAmount: p.canDefineInstallmentAmount,
      isEqualAmortization: p.isEqualAmortization,
    };
    const f = this.formData;
    const r = p.interestRecalculationData;
    if (p.isInterestRecalculationEnabled && r) {
      f.interestRecalculationCompoundingMethod = r.interestRecalculationCompoundingType?.id;
      f.rescheduleStrategyMethod = r.rescheduleStrategyType?.id;
      f.recalculationRestFrequencyType = r.recalculationRestFrequencyType?.id;
      f.recalculationRestFrequencyInterval = r.recalculationRestFrequencyInterval;
      f.isArrearsBasedOnOriginalSchedule = r.isArrearsBasedOnOriginalSchedule;
      f.preClosureInterestCalculationStrategy = r.preClosureInterestCalculationStrategy?.id;
      if (r.recalculationRestFrequencyOnDay != null) {
        f.recalculationRestFrequencyNthDayType = -2;
        f.recalculationRestFrequencyOnDayType = r.recalculationRestFrequencyOnDay;
      } else {
        if (r.recalculationRestFrequencyNthDay != null) f.recalculationRestFrequencyNthDayType = r.recalculationRestFrequencyNthDay.id;
        if (r.recalculationRestFrequencyWeekday != null) f.recalculationRestFrequencyDayOfWeekType = r.recalculationRestFrequencyWeekday.id;
      }
      if (f.interestRecalculationCompoundingMethod != 0) {
        f.recalculationCompoundingFrequencyType = r.recalculationCompoundingFrequencyType?.id;
        f.recalculationCompoundingFrequencyInterval = r.recalculationCompoundingFrequencyInterval;
        if (r.recalculationCompoundingFrequencyOnDay != null) {
          f.recalculationCompoundingFrequencyNthDayType = -2;
          f.recalculationCompoundingFrequencyOnDayType = r.recalculationCompoundingFrequencyOnDay;
        } else {
          if (r.recalculationCompoundingFrequencyNthDay != null) f.recalculationCompoundingFrequencyNthDayType = r.recalculationCompoundingFrequencyNthDay.id;
          if (r.recalculationCompoundingFrequencyWeekday != null) f.recalculationCompoundingFrequencyDayOfWeekType = r.recalculationCompoundingFrequencyWeekday.id;
        }
      }
    }
    const overrides = p.allowAttributeOverrides;
    if (overrides != null) {
      this.amortization = overrides.amortizationType;
      this.arrearsTolerance = overrides.inArrearsTolerance;
      this.graceOnArrearsAging = overrides.graceOnArrearsAgeing;
      this.interestCalcPeriod = overrides.interestCalculationPeriodType;
      this.interestMethod = overrides.interestType;
      this.graceOnPrincipalAndInterest = overrides.graceOnPrincipalAndInterestPayment;
      this.repaymentFrequency = overrides.repaymentEvery;
      this.transactionProcessingStrategy = overrides.transactionProcessingStrategyId;
    }
    // The legacy test read an undefined `graceOnArrearsAgeing` here instead of `graceOnArrearsAging`.
    this.allowAttributeConfiguration = !!(
      this.amortization ||
      this.arrearsTolerance ||
      this.interestCalcPeriod ||
      this.interestMethod ||
      this.graceOnPrincipalAndInterest ||
      this.repaymentFrequency ||
      this.transactionProcessingStrategy == true
    );
    if (p.holdGuaranteeFunds) {
      f.mandatoryGuarantee = p.productGuaranteeData?.mandatoryGuarantee;
      f.minimumGuaranteeFromOwnFunds = p.productGuaranteeData?.minimumGuaranteeFromOwnFunds;
      f.minimumGuaranteeFromGuarantor = p.productGuaranteeData?.minimumGuaranteeFromGuarantor;
    }
    this.setFlag();
    if (this.isAccountingEnabled()) {
      const m = p.accountingMappings;
      f.fundSourceAccountId = m?.fundSourceAccount?.id;
      f.loanPortfolioAccountId = m?.loanPortfolioAccount?.id;
      if (this.isAccrualAccountingEnabled()) {
        f.receivableInterestAccountId = m?.receivableInterestAccount?.id;
        f.receivableFeeAccountId = m?.receivableFeeAccount?.id;
        f.receivablePenaltyAccountId = m?.receivablePenaltyAccount?.id;
      }
      f.transfersInSuspenseAccountId = m?.transfersInSuspenseAccount?.id;
      f.interestOnLoanAccountId = m?.interestOnLoanAccount?.id;
      f.incomeFromFeeAccountId = m?.incomeFromFeeAccount?.id;
      f.incomeFromPenaltyAccountId = m?.incomeFromPenaltyAccount?.id;
      f.incomeFromRecoveryAccountId = m?.incomeFromRecoveryAccount?.id;
      f.writeOffAccountId = m?.writeOffAccount?.id;
      f.overpaymentLiabilityAccountId = m?.overpaymentLiabilityAccount?.id;
      for (const fundSource of p.paymentChannelToFundSourceMappings ?? []) {
        this.configureFundOptions.push({
          paymentTypeId: fundSource.paymentType?.id,
          fundSourceAccountId: fundSource.fundSourceAccount?.id,
          paymentTypeOptions: p.paymentTypeOptions,
          assetAccountOptions: this.assetAccountOptions,
        });
      }
      for (const fee of p.feeToIncomeAccountMappings ?? []) {
        this.specificIncomeAccountMapping.push({ chargeId: fee.charge?.id, incomeAccountId: fee.incomeAccount?.id });
      }
      for (const penalty of p.penaltyToIncomeAccountMappings ?? []) {
        this.penaltySpecificIncomeaccounts.push({ chargeId: penalty.charge?.id, incomeAccountId: penalty.incomeAccount?.id });
      }
    }
    f.isLinkedToFloatingInterestRates = p.isLinkedToFloatingInterestRates;
    f.floatingRatesId = p.floatingRateId;
    f.interestRateDifferential = p.interestRateDifferential;
    f.isFloatingInterestRateCalculationAllowed = p.isFloatingInterestRateCalculationAllowed;
    f.minDifferentialLendingRate = p.minDifferentialLendingRate;
    f.defaultDifferentialLendingRate = p.defaultDifferentialLendingRate;
    f.maxDifferentialLendingRate = p.maxDifferentialLendingRate;
    this.floatingRateOptions = p.floatingRateOptions;
    f.allowVariableInstallments = p.allowVariableInstallments;
    f.minimumGap = p.minimumGap;
    f.maximumGap = p.maximumGap;
    f.canUseForTopup = p.canUseForTopup;
    f.rates = p.rates;
    this.rateOptions = p.rateOptions || [];
    this.calculatedRatePerPeriod = p.interestRatePerPeriod as number | undefined;
    this.enableRates = p.isRatesEnabled;
    if (this.enableRates) {
      if (f.rates && f.rates.length > 0) {
        this.rateFlag = true;
      }
      for (const rate of f.rates ?? []) {
        this.rateOptions.forEach((option, index, array) => {
          if (rate.name === option.name) {
            array.splice(index, 1);
          }
        });
      }
    }
  }

  chargeSelected(chargeId: number | string | null): void {
    if (chargeId) {
      this.chargesApi.get(chargeId, true).subscribe((data) => {
        this.charges.push({ ...data, chargeId: data.id });
        this.chargeId = '';
        this.penalityId = '';
      });
    }
  }

  addConfigureFundSource(): void {
    const paymentTypes = this.product?.paymentTypeOptions;
    if (paymentTypes && paymentTypes.length > 0 && this.assetAccountOptions && this.assetAccountOptions.length > 0) {
      this.configureFundOptions.push({
        paymentTypeId: paymentTypes[0].id,
        fundSourceAccountId: this.assetAccountOptions[0].id,
        paymentTypeOptions: paymentTypes,
        assetAccountOptions: this.assetAccountOptions,
      });
    }
  }

  mapFees(): void {
    if (this.product?.chargeOptions && this.product.chargeOptions.length > 0 && this.incomeAccountOptions && this.incomeAccountOptions.length > 0) {
      this.specificIncomeAccountMapping.push({
        chargeId: this.chargeOptions.length > 0 ? this.chargeOptions[0].id : '',
        incomeAccountId: this.incomeAndLiabilityAccountOptions.length > 0 ? this.incomeAndLiabilityAccountOptions[0].id : '',
      });
    }
  }

  mapPenalty(): void {
    if (this.product?.penaltyOptions && this.product.penaltyOptions.length > 0 && this.incomeAccountOptions && this.incomeAccountOptions.length > 0) {
      this.penaltySpecificIncomeaccounts.push({
        chargeId: this.penaltyOptions.length > 0 ? this.penaltyOptions[0].id : '',
        incomeAccountId: this.incomeAccountOptions.length > 0 ? this.incomeAccountOptions[0].id : '',
      });
    }
  }

  cancel(): void {
    this.nav.go('/viewloanproduct/' + this.id());
  }

  submit(): void {
    const reqFirstDate = this.fmt.date(this.date.first);
    const reqSecondDate = this.fmt.date(this.date.second);
    const f = this.formData;
    this.addMappings();
    f.allowAttributeOverrides = this.attributeOverrides();
    f.dateFormat = this.fmt.dateFormat;
    f.locale = this.fmt.localeCode;
    f.startDate = reqFirstDate;
    f.closeDate = reqSecondDate;
    this.cleanUp();
    this.api.update(this.id(), f).subscribe((data) => this.nav.go('/viewloanproduct/' + data.resourceId));
  }
}
