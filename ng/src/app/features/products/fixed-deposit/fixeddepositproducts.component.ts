import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { FixedDepositProductController, FixedDepositProductControllerDeps } from './fixed-deposit-product.ctrl';

/**
 * `#/fixeddepositproducts` (S4-R021). Port of `views/products/fixeddepositproducts.html` + FixedDepositProductController.
 */
@Component({
  selector: 'mifos-p-fixeddepositproducts',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './fixeddepositproducts.html',
})
export class FixeddepositproductsComponent extends LegacyScreen {
  protected readonly controllerFn = FixedDepositProductController;
  protected readonly controllerDeps = FixedDepositProductControllerDeps;
}
