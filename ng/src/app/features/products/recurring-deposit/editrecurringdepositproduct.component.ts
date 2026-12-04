import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ChartEditorOptions } from '../interest-chart/deposit-chart';
import { DepositProductEditBase, depositFormFields } from '../common/deposit-product-edit';
import { DepositProduct, DepositProductForm } from '../common/deposit-product.model';

/**
 * `#/editrecurringdepositproduct/:productId` (S4-R028), EditRecurringDepositProductController.js: like the fixed
 * deposit edit plus the recurring deposit settings; the chart goes back without its name and description.
 */
@Component({
  selector: 'mifos-p-editrecurringdepositproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './editrecurringdepositproduct.html',
})
export class EditrecurringdepositproductComponent extends DepositProductEditBase {
  protected readonly kind = 'recurringdepositproducts';

  protected chartOptions(): ChartEditorOptions {
    return { firstPeriodType: () => '', idKey: 'first', dropEmptyChartFields: true, editIncentives: true, omitNameAndDescription: true };
  }

  protected initialForm(data: DepositProduct): DepositProductForm {
    return {
      ...depositFormFields(data),
      isMandatoryDeposit: data.isMandatoryDeposit,
      allowWithdrawal: data.allowWithdrawal,
      adjustAdvanceTowardsFuturePayments: data.adjustAdvanceTowardsFuturePayments,
      minBalanceForInterestCalculation: data.minBalanceForInterestCalculation,
      withHoldTax: data.withHoldTax == true ? 'true' : 'false',
    };
  }

  /** The recurring deposit edit always reads these six accounts. */
  protected mapAccounts(data: DepositProduct): void {
    const m = data.accountingMappings;
    const f = this.formData;
    f.savingsReferenceAccountId = m?.savingsReferenceAccount?.id;
    f.savingsControlAccountId = m?.savingsControlAccount?.id;
    f.transfersInSuspenseAccountId = m?.transfersInSuspenseAccount?.id;
    f.incomeFromFeeAccountId = m?.incomeFromFeeAccount?.id;
    f.incomeFromPenaltyAccountId = m?.incomeFromPenaltyAccount?.id;
    f.interestOnSavingsAccountId = m?.interestOnSavingsAccount?.id;
  }
}
