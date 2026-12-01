import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewRecurringDepositProductController, ViewRecurringDepositProductControllerDeps } from './view-recurring-deposit-product.ctrl';

/**
 * `#/viewrecurringdepositproduct/:productId` (S4-R026). Port of `views/products/viewrecurringdepositproduct.html` + ViewRecurringDepositProductController.
 */
@Component({
  selector: 'mifos-p-viewrecurringdepositproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewrecurringdepositproduct.html',
})
export class ViewrecurringdepositproductComponent extends LegacyScreen {
  protected readonly controllerFn = ViewRecurringDepositProductController;
  protected readonly controllerDeps = ViewRecurringDepositProductControllerDeps;
}
