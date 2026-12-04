import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { ProductFormBase } from '../common/product-form';
import { NamedOption } from '../common/product-http';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { SavingProduct, SavingProductForm, SavingProductsApi, paymentAccounts } from './saving-products.api';

/** `#/editsavingproduct/:id` (S4-R005), EditSavingProductController.js. */
@Component({
  selector: 'mifos-p-editsavingproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editsavingproduct.html',
})
export class EditsavingproductComponent extends ProductFormBase<SavingProduct, SavingProductForm> implements OnInit {
  readonly id = input<string | null>(null);
  private readonly api = inject(SavingProductsApi);

  formData: SavingProductForm = {};
  paymentOptions: NamedOption[] = [];

  ngOnInit(): void {
    this.api.get(this.id()).subscribe((data) => this.load(data));
  }

  protected override fundSourceAccounts(): NamedOption[] {
    return this.paymentOptions;
  }

  private load(data: SavingProduct): void {
    this.product = data;
    this.charges = data.charges ?? [];
    this.setAccountOptions(data);
    this.formData = {
      name: data.name,
      shortName: data.shortName,
      description: data.description,
      currencyCode: data.currency?.code,
      digitsAfterDecimal: data.currency?.decimalPlaces,
      inMultiplesOf: data.currency?.inMultiplesOf,
      nominalAnnualInterestRate: data.nominalAnnualInterestRate,
      minRequiredOpeningBalance: data.minRequiredOpeningBalance,
      lockinPeriodFrequency: data.lockinPeriodFrequency,
      withdrawalFeeForTransfers: data.withdrawalFeeForTransfers == true ? 'true' : 'false',
      interestCompoundingPeriodType: data.interestCompoundingPeriodType?.id,
      interestPostingPeriodType: data.interestPostingPeriodType?.id,
      interestCalculationType: data.interestCalculationType?.id,
      interestCalculationDaysInYearType: data.interestCalculationDaysInYearType?.id,
      accountingRule: data.accountingRule?.id,
      allowOverdraft: data.allowOverdraft == true ? 'true' : 'false',
      overdraftLimit: data.overdraftLimit,
      nominalAnnualInterestRateOverdraft: data.nominalAnnualInterestRateOverdraft,
      minOverdraftForInterestCalculation: data.minOverdraftForInterestCalculation,
      minBalanceForInterestCalculation: data.minBalanceForInterestCalculation,
      enforceMinRequiredBalance: data.enforceMinRequiredBalance,
      minRequiredBalance: data.minRequiredBalance,
      withHoldTax: data.withHoldTax == true ? 'true' : 'false',
      isDormancyTrackingActive: data.isDormancyTrackingActive == true ? 'true' : 'false',
      daysToInactive: data.daysToInactive,
      daysToDormancy: data.daysToDormancy,
      daysToEscheat: data.daysToEscheat,
    };
    this.paymentOptions = paymentAccounts(data.accountMappingForPayment, {
      asset: this.assetAccountOptions,
      liability: this.liabilityAccountOptions,
      expense: this.expenseAccountOptions,
      income: this.incomeAccountOptions,
    });
    const f = this.formData;
    if (data.withHoldTax) {
      f.taxGroupId = data.taxGroup?.id;
    }
    if (data.lockinPeriodFrequencyType) {
      f.lockinPeriodFrequencyType = data.lockinPeriodFrequencyType.id;
    }
    const m = data.accountingMappings ?? {};
    if (m.savingsReferenceAccount) f.savingsReferenceAccountId = m.savingsReferenceAccount.id;
    if (m.savingsControlAccount) f.savingsControlAccountId = m.savingsControlAccount.id;
    if (m.transfersInSuspenseAccount) f.transfersInSuspenseAccountId = m.transfersInSuspenseAccount.id;
    if (m.escheatLiabilityAccount) f.escheatLiabilityId = m.escheatLiabilityAccount.id;
    if (m.incomeFromFeeAccount) f.incomeFromFeeAccountId = m.incomeFromFeeAccount.id;
    if (m.incomeFromPenaltyAccount) f.incomeFromPenaltyAccountId = m.incomeFromPenaltyAccount.id;
    if (m.interestOnSavingsAccount) f.interestOnSavingsAccountId = m.interestOnSavingsAccount.id;
    if (m.writeOffAccount) f.writeOffAccountId = m.writeOffAccount.id;
    if (m.overdraftPortfolioControl) f.overdraftPortfolioControlId = m.overdraftPortfolioControl.id;
    if (m.incomeFromInterest) f.incomeFromInterestId = m.incomeFromInterest.id;
    this.loadMappings(data);
  }

  cancel(): void {
    this.nav.go('/viewsavingproduct/' + this.id());
  }

  submit(): void {
    this.completeMappings();
    this.api.update(this.id(), this.formData).subscribe((data) => this.nav.go('/viewsavingproduct/' + data.resourceId));
  }
}
