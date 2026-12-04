import { ChangeDetectionStrategy, Component, DoCheck, OnInit, ViewChild, inject } from '@angular/core';
import { NgForm } from '@angular/forms';
import { WizardComponent } from '../../../shared/wizard.component';
import { ProductFormBase } from '../common/product-form';
import { NamedOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { deepCopy, extendSummary, setSummary } from '../common/product-wizard';
import { SavingProductForm, SavingProductPreview, SavingProductTemplate, SavingProductsApi, paymentAccounts } from './saving-products.api';

/** `#/createsavingproduct` (S4-R004), CreateSavingProductController.js: the savings product wizard and its summary. */
@Component({
  selector: 'mifos-p-createsavingproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './createsavingproduct.html',
})
export class CreatesavingproductComponent extends ProductFormBase<SavingProductTemplate, SavingProductForm> implements OnInit, DoCheck {
  private readonly api = inject(SavingProductsApi);

  @ViewChild(WizardComponent) private wizard?: WizardComponent;

  readonly setSummary = setSummary;
  formData: SavingProductForm = {};
  savingproduct: SavingProductPreview = {};
  isClicked = false;
  paymentOptions: NamedOption[] = [];

  ngOnInit(): void {
    this.api.template().subscribe((data) => {
      this.product = data;
      data.chargeOptions = data.chargeOptions || [];
      this.setAccountOptions(data);
      this.paymentOptions = paymentAccounts(data.accountMappingForPayment, {
        asset: this.assetAccountOptions,
        liability: this.liabilityAccountOptions,
        expense: this.expenseAccountOptions,
        income: this.incomeAccountOptions,
      });
      const f = this.formData;
      f.currencyCode = data.currencyOptions?.[0]?.code;
      f.digitsAfterDecimal = data.currencyOptions?.[0]?.decimalPlaces;
      f.interestCompoundingPeriodType = data.interestCompoundingPeriodType?.id;
      f.interestPostingPeriodType = data.interestPostingPeriodType?.id;
      f.interestCalculationType = data.interestCalculationType?.id;
      f.interestCalculationDaysInYearType = data.interestCalculationDaysInYearType?.id;
      f.accountingRule = '1';
      this.savingproduct = deepCopy(this.formData);
    });
  }

  ngDoCheck(): void {
    extendSummary(this.savingproduct, this.formData);
  }

  protected override fundSourceAccounts(): NamedOption[] {
    return this.paymentOptions;
  }

  goNext(form: NgForm): void {
    this.wizard?.checkValid(form);
    this.isClicked = true;
  }

  cancel(): void {
    this.nav.go('/savingproducts');
  }

  submit(): void {
    this.completeMappings();
    this.api.create(this.formData).subscribe((data) => this.nav.go('/viewsavingproduct/' + data.resourceId));
  }
}
