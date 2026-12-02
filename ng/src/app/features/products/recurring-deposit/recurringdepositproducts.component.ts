import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { RecurringDepositProductController, RecurringDepositProductControllerDeps } from './recurring-deposit-product.ctrl';

/**
 * `#/recurringdepositproducts` (S4-R025). Port of `views/products/recurringdepositproducts.html` + RecurringDepositProductController.
 */
@Component({
  selector: 'mifos-p-recurringdepositproducts',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './recurringdepositproducts.html',
})
export class RecurringdepositproductsComponent extends LegacyScreen {
  protected readonly controllerFn = RecurringDepositProductController;
  protected readonly controllerDeps = RecurringDepositProductControllerDeps;
}
