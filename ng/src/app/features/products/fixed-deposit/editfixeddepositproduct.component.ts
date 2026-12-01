import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditFixedDepositProductController, EditFixedDepositProductControllerDeps } from './edit-fixed-deposit-product.ctrl';

/**
 * `#/editfixeddepositproduct/:productId` (S4-R024). Port of `views/products/editfixeddepositproduct.html` + EditFixedDepositProductController.
 */
@Component({
  selector: 'mifos-p-editfixeddepositproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editfixeddepositproduct.html',
})
export class EditfixeddepositproductComponent extends LegacyScreen {
  protected readonly controllerFn = EditFixedDepositProductController;
  protected readonly controllerDeps = EditFixedDepositProductControllerDeps;
}
