import { Directive, OnInit, input } from '@angular/core';
import { ChartEditorOptions } from '../interest-chart/deposit-chart';
import { DepositProductFormBase } from './deposit-product-form';
import { DepositProduct, DepositProductForm } from './deposit-product.model';

/** Edit Fixed/RecurringDepositProductController.js: the form filled from the product, its chart and mappings. */
@Directive()
export abstract class DepositProductEditBase extends DepositProductFormBase implements OnInit {
  readonly productId = input<string | null>(null);

  /** The form values read from the product (the two products differ in a few fields). */
  protected abstract initialForm(data: DepositProduct): DepositProductForm;

  /** Accounting rule "Cash" (2): the mapped accounts of the product. */
  protected abstract mapAccounts(data: DepositProduct): void;

  /** How the chart is sent back (the two legacy controllers differed slightly). */
  protected abstract chartOptions(): ChartEditorOptions;

  ngOnInit(): void {
    this.createEditor(this.chartOptions());
    this.api.get<DepositProduct>(this.kind, this.productId(), true).subscribe((data) => this.load(data));
  }

  private load(data: DepositProduct): void {
    this.product = data;
    this.charges = data.charges ?? [];
    this.setAccountOptions(data);
    this.formData = this.initialForm(data);
    if (data.withHoldTax) {
      this.formData.taxGroupId = data.taxGroup?.id;
    }
    this.editor.loadChart(data.activeChart ?? {});
    if (data.lockinPeriodFrequencyType) {
      this.formData.lockinPeriodFrequencyType = data.lockinPeriodFrequencyType.id;
    }
    if (this.formData.accountingRule == 2) {
      this.mapAccounts(data);
      this.loadMappings(data);
    }
  }

  cancel(): void {
    this.nav.go('/view' + this.kind.replace(/s$/, '') + '/' + this.productId());
  }

  submit(): void {
    this.completeBody();
    // removeEmptyValues: null, undefined and '' top-level values are not sent.
    const body = this.formData as Record<string, unknown>;
    for (const key of Object.keys(body)) {
      if (body[key] === null || body[key] === undefined || body[key] === '') {
        delete body[key];
      }
    }
    this.api
      .update(this.kind, this.productId(), this.formData)
      .subscribe((data) => this.nav.go('/view' + this.kind.replace(/s$/, '') + '/' + data.resourceId));
  }
}

/** `x == null ? '' : x.id` for the optional enum fields of the edit forms. */
export function idOrBlank(option: { id?: number } | null | undefined): number | '' {
  return option === null || option === undefined ? '' : (option.id as number);
}

/** The form fields both deposit products share, in the legacy key order up to the deposit terms. */
export function depositFormFields(data: DepositProduct): DepositProductForm {
  return {
    name: data.name,
    shortName: data.shortName,
    description: data.description,
    currencyCode: data.currency?.code,
    digitsAfterDecimal: data.currency?.decimalPlaces,
    inMultiplesOf: data.currency?.inMultiplesOf,
    minDepositAmount: data.minDepositAmount,
    depositAmount: data.depositAmount,
    maxDepositAmount: data.maxDepositAmount,
    nominalAnnualInterestRate: data.nominalAnnualInterestRate,
    minRequiredOpeningBalance: data.minRequiredOpeningBalance,
    lockinPeriodFrequency: data.lockinPeriodFrequency,
    interestCompoundingPeriodType: data.interestCompoundingPeriodType?.id,
    interestPostingPeriodType: data.interestPostingPeriodType?.id,
    interestCalculationType: data.interestCalculationType?.id,
    interestCalculationDaysInYearType: data.interestCalculationDaysInYearType?.id,
    accountingRule: data.accountingRule?.id,
    preClosurePenalApplicable: data.preClosurePenalApplicable,
    preClosurePenalInterest: data.preClosurePenalInterest,
    preClosurePenalInterestOnTypeId: idOrBlank(data.preClosurePenalInterestOnType),
    minDepositTerm: data.minDepositTerm,
    maxDepositTerm: data.maxDepositTerm,
    minDepositTermTypeId: idOrBlank(data.minDepositTermType),
    maxDepositTermTypeId: idOrBlank(data.maxDepositTermType),
    inMultiplesOfDepositTerm: data.inMultiplesOfDepositTerm,
    inMultiplesOfDepositTermTypeId: idOrBlank(data.inMultiplesOfDepositTermType),
  };
}
