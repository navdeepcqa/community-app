import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateRecurringDepositProductController, CreateRecurringDepositProductControllerDeps } from './create-recurring-deposit-product.ctrl';

/**
 * `#/createrecurringdepositproduct` (S4-R027). Port of `views/products/createrecurringdepositproduct.html` + CreateRecurringDepositProductController.
 */
@Component({
  selector: 'mifos-p-createrecurringdepositproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './createrecurringdepositproduct.html',
})
export class CreaterecurringdepositproductComponent extends LegacyScreen {
  protected readonly controllerFn = CreateRecurringDepositProductController;
  protected readonly controllerDeps = CreateRecurringDepositProductControllerDeps;
}
