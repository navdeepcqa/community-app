import { ChangeDetectionStrategy, Component, DoCheck, OnInit, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { WizardComponent } from '../../../shared/wizard.component';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { deepCopy, extendSummary, setSummary, setSummaryValue } from '../common/product-wizard';
import { LoanProductForm, LoanProductPreview } from './loan-product-form.model';
import { LoanRate } from './loan-product.model';
import { LoanProductFormBase } from './loan-product-form';

/**
 * `#/createloanproduct` (S4-R002), CreateLoanProductController.js: the loan product wizard. Defaults come from the
 * loan product template; the last step summarises the choices.
 */
@Component({
  selector: 'mifos-p-createloanproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './createloanproduct.html',
})
export class CreateloanproductComponent extends LoanProductFormBase implements OnInit, DoCheck {
  @ViewChild(WizardComponent) private wizard?: WizardComponent;

  readonly setSummary = setSummary;
  readonly setSummaryValue = setSummaryValue;
  readonly accountingOptions = ['None', 'Cash', 'Accrual(Periodic)', 'Accrual(Upfront)'];
  formData: LoanProductForm = {};
  loanproduct: LoanProductPreview = {};
  isClicked = false;
  rates: LoanRate[] = [];
  chargeFlag = false;
  penalityFlag = false;
  frFlag = false;
  fiFlag = false;
  piFlag = false;

  constructor() {
    super();
    this.amortization = true;
    this.arrearsTolerance = true;
    this.graceOnArrearsAging = true;
    this.interestCalcPeriod = true;
    this.interestMethod = true;
    this.graceOnPrincipalAndInterest = true;
    this.repaymentFrequency = true;
    this.transactionProcessingStrategy = true;
    this.allowAttributeConfiguration = true;
  }

  protected rateList(): LoanRate[] {
    return this.rates;
  }

  protected override beforeRateAdded(): void {
    this.rateFlag = true;
  }

  ngOnInit(): void {
    this.api.template().subscribe((data) => {
      this.product = data;
      this.setOptions(data);
      this.setOverdueCharges();
      const f = this.formData;
      const recalculation = data.interestRecalculationData;
      f.currencyCode = data.currencyOptions?.[0]?.code;
      f.includeInBorrowerCycle = 'false';
      f.useBorrowerCycle = false;
      f.digitsAfterDecimal = '2';
      f.inMultiplesOf = '0';
      f.repaymentFrequencyType = data.repaymentFrequencyType?.id;
      f.interestRateFrequencyType = data.interestRateFrequencyType?.id;
      f.amortizationType = data.amortizationType?.id;
      f.interestType = data.interestType?.id;
      f.interestCalculationPeriodType = data.interestCalculationPeriodType?.id;
      f.transactionProcessingStrategyId = data.transactionProcessingStrategyOptions?.[0]?.id;
      f.principalVariationsForBorrowerCycle = (data.principalVariationsForBorrowerCycle ?? []) as LoanProductForm['principalVariationsForBorrowerCycle'];
      f.interestRateVariationsForBorrowerCycle = (data.interestRateVariationsForBorrowerCycle ?? []) as LoanProductForm['interestRateVariationsForBorrowerCycle'];
      f.numberOfRepaymentVariationsForBorrowerCycle = (data.numberOfRepaymentVariationsForBorrowerCycle ??
        []) as LoanProductForm['numberOfRepaymentVariationsForBorrowerCycle'];
      f.multiDisburseLoan = false;
      f.accountingRule = '1';
      f.daysInYearType = data.daysInYearType?.id;
      f.daysInMonthType = data.daysInMonthType?.id;
      f.isInterestRecalculationEnabled = data.isInterestRecalculationEnabled;
      f.interestRecalculationCompoundingMethod = recalculation?.interestRecalculationCompoundingType?.id;
      f.rescheduleStrategyMethod = recalculation?.rescheduleStrategyType?.id;
      f.preClosureInterestCalculationStrategy = recalculation?.preClosureInterestCalculationStrategy?.id;
      if (recalculation?.recalculationRestFrequencyType) {
        f.recalculationRestFrequencyType = recalculation.recalculationRestFrequencyType.id;
      }
      this.floatingRateOptions = data.floatingRateOptions;
      f.isFloatingInterestRateCalculationAllowed = false;
      f.isLinkedToFloatingInterestRates = false;
      f.allowVariableInstallments = false;
      data.interestRecalculationNthDayTypeOptions?.push({ code: 'onDay', id: -2, value: 'on day' });
      this.loanproduct = deepCopy(this.formData) as LoanProductPreview;
      this.isClicked = false;
      this.rateOptions = data.rateOptions || [];
      this.enableRates = data.isRatesEnabled;
    });
  }

  /** Summary step: the accounting rule name (`accountingRule` is 1–4). */
  accountingOptionName(): string | undefined {
    return this.accountingOptions[(this.formData.accountingRule as number) - 1];
  }

  ngDoCheck(): void {
    extendSummary(this.loanproduct, this.formData);
  }

  goNext(form: NgForm): void {
    this.wizard?.checkValid(form);
    this.isClicked = true;
  }

  chargeSelected(chargeId: number | string | null): void {
    if (chargeId) {
      this.chargesApi.get(chargeId, true).subscribe((data) => {
        this.charges.push({ ...data, chargeId: data.id });
        if (data.penalty) {
          this.penalityFlag = true;
          this.penalityId = '';
        } else {
          this.chargeFlag = true;
          this.chargeId = '';
        }
      });
    }
  }

  addConfigureFundSource(): void {
    this.frFlag = true;
    const paymentTypes = this.product?.paymentTypeOptions ?? [];
    this.configureFundOptions.push({
      paymentTypeId: paymentTypes.length > 0 ? paymentTypes[0].id : '',
      fundSourceAccountId: this.assetAccountOptions.length > 0 ? this.assetAccountOptions[0].id : '',
      paymentTypeOptions: paymentTypes.length > 0 ? paymentTypes : [],
      assetAccountOptions: this.assetAccountOptions.length > 0 ? this.assetAccountOptions : [],
    });
  }

  mapFees(): void {
    this.fiFlag = true;
    this.specificIncomeAccountMapping.push({
      chargeId: this.chargeOptions.length > 0 ? this.chargeOptions[0].id : '',
      incomeAccountId: this.incomeAndLiabilityAccountOptions.length > 0 ? this.incomeAndLiabilityAccountOptions[0].id : '',
    });
  }

  mapPenalty(): void {
    this.piFlag = true;
    this.penaltySpecificIncomeaccounts.push({
      chargeId: this.penaltyOptions.length > 0 ? this.penaltyOptions[0].id : '',
      incomeAccountId: this.incomeAccountOptions.length > 0 ? this.incomeAccountOptions[0].id : '',
    });
  }

  cancel(): void {
    this.nav.go('/loanproducts');
  }

  submit(): void {
    const reqFirstDate = this.fmt.date(this.date.first);
    const reqSecondDate = this.fmt.date(this.date.second);
    const f = this.formData;
    this.addMappings();
    f.allowAttributeOverrides = this.attributeOverrides();
    f.locale = this.fmt.localeCode;
    f.dateFormat = this.fmt.dateFormat;
    f.startDate = reqFirstDate;
    f.closeDate = reqSecondDate;
    f.rates = this.rates;
    this.cleanUp();
    this.api.create(f).subscribe((data) => this.nav.go('/viewloanproduct/' + data.resourceId));
  }
}
