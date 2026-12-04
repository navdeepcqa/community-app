import { Directive, DoCheck, OnInit, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { WizardComponent } from '../../../shared/wizard.component';
import { DepositProductFormBase } from './deposit-product-form';
import { DepositProductPreview, DepositProductTemplate } from './deposit-product.model';
import { deepCopy, extendSummary, setSummary } from './product-wizard';

/** Create Fixed/Recurring DepositProductController.js: the product wizard and its summary step. */
@Directive()
export abstract class DepositProductCreateBase extends DepositProductFormBase implements OnInit, DoCheck {
  @ViewChild(WizardComponent) private wizard?: WizardComponent;

  readonly setSummary = setSummary;
  isClicked = false;
  depositproduct: DepositProductPreview = {};

  ngOnInit(): void {
    this.createEditor({ firstPeriodType: () => ({}), idKey: 'none', dropEmptyChartFields: true, editIncentives: false });
    this.api.template<DepositProductTemplate>(this.kind).subscribe((data) => {
      this.product = data;
      data.chargeOptions = data.chargeOptions || [];
      this.setAccountOptions(data);
      const f = this.formData;
      f.currencyCode = data.currencyOptions?.[0]?.code;
      f.digitsAfterDecimal = data.currencyOptions?.[0]?.decimalPlaces;
      f.interestCompoundingPeriodType = data.interestCompoundingPeriodType?.id;
      f.interestPostingPeriodType = data.interestPostingPeriodType?.id;
      f.interestCalculationType = data.interestCalculationType?.id;
      f.interestCalculationDaysInYearType = data.interestCalculationDaysInYearType?.id;
      f.preClosurePenalInterestOnTypeId = data.preClosurePenalInterestOnTypeOptions?.[0]?.id;
      this.editor.chart = data.chartTemplate ?? {};
      this.editor.chart.chartSlabs = [];
      f.accountingRule = '1';
      this.depositproduct = deepCopy(this.formData);
    });
  }

  ngDoCheck(): void {
    extendSummary(this.depositproduct, this.formData);
  }

  goNext(form: NgForm): void {
    this.wizard?.checkValid(form);
    this.isClicked = true;
  }

  cancel(): void {
    this.nav.go('/' + this.kind);
  }

  submit(): void {
    this.completeBody();
    this.api.create(this.kind, this.formData).subscribe((data) => this.nav.go('/view' + this.kind.replace(/s$/, '') + '/' + data.resourceId));
  }
}
