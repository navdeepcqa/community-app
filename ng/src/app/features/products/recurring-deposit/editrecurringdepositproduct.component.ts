import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditRecurringDepositProductController, EditRecurringDepositProductControllerDeps } from './edit-recurring-deposit-product.ctrl';

/**
 * `#/editrecurringdepositproduct/:productId` (S4-R028). Port of `views/products/editrecurringdepositproduct.html` + EditRecurringDepositProductController.
 */
@Component({
  selector: 'mifos-p-editrecurringdepositproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editrecurringdepositproduct.html',
})
export class EditrecurringdepositproductComponent extends LegacyScreen {
  protected readonly controllerFn = EditRecurringDepositProductController;
  protected readonly controllerDeps = EditRecurringDepositProductControllerDeps;
}
