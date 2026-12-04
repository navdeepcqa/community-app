import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { DepositProductView } from '../common/deposit-product-screens';

/** `#/viewrecurringdepositproduct/:productId` (S4-R026), ViewRecurringDepositProductController.js. */
@Component({
  selector: 'mifos-p-viewrecurringdepositproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewrecurringdepositproduct.html',
})
export class ViewrecurringdepositproductComponent extends DepositProductView {
  protected readonly kind = 'recurringdepositproducts';
}
