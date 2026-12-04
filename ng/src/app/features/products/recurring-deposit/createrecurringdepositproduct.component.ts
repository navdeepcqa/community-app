import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { DepositProductCreateBase } from '../common/deposit-product-create';

/** `#/createrecurringdepositproduct` (S4-R027), CreateRecurringDepositProductController.js. */
@Component({
  selector: 'mifos-p-createrecurringdepositproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './createrecurringdepositproduct.html',
})
export class CreaterecurringdepositproductComponent extends DepositProductCreateBase {
  protected readonly kind = 'recurringdepositproducts';
}
