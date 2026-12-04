import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ChartEditorOptions } from '../interest-chart/deposit-chart';
import { DepositProductEditBase, depositFormFields } from '../common/deposit-product-edit';
import { DepositProduct, DepositProductForm } from '../common/deposit-product.model';

/** `#/editfixeddepositproduct/:productId` (S4-R024), EditFixedDepositProductController.js. */
@Component({
  selector: 'mifos-p-editfixeddepositproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editfixeddepositproduct.html',
})
export class EditfixeddepositproductComponent extends DepositProductEditBase {
  protected readonly kind = 'fixeddepositproducts';

  protected chartOptions(): ChartEditorOptions {
    return { firstPeriodType: () => '', idKey: 'first', dropEmptyChartFields: true, editIncentives: true, initIncentivesOnOpen: true };
  }

  protected initialForm(data: DepositProduct): DepositProductForm {
    return { ...depositFormFields(data), withHoldTax: data.withHoldTax == true ? 'true' : 'false' };
  }

  /** Each mapped account only when the product has it. */
  protected mapAccounts(data: DepositProduct): void {
    const m = data.accountingMappings;
    const f = this.formData;
    if (m?.savingsReferenceAccount) f.savingsReferenceAccountId = m.savingsReferenceAccount.id;
    if (m?.savingsControlAccount) f.savingsControlAccountId = m.savingsControlAccount.id;
    if (m?.transfersInSuspenseAccount) f.transfersInSuspenseAccountId = m.transfersInSuspenseAccount.id;
    if (m?.escheatLiabilityAccount) f.escheatLiabilityId = m.escheatLiabilityAccount.id;
    if (m?.incomeFromFeeAccount) f.incomeFromFeeAccountId = m.incomeFromFeeAccount.id;
    if (m?.incomeFromPenaltyAccount) f.incomeFromPenaltyAccountId = m.incomeFromPenaltyAccount.id;
    if (m?.interestOnSavingsAccount) f.interestOnSavingsAccountId = m.interestOnSavingsAccount.id;
    if (m?.writeOffAccount) f.writeOffAccountId = m.writeOffAccount.id;
    if (m?.overdraftPortfolioControl) f.overdraftPortfolioControlId = m.overdraftPortfolioControl.id;
    if (m?.incomeFromInterest) f.incomeFromInterestId = m.incomeFromInterest.id;
  }
}
