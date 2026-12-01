import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateFixedDepositProductController, CreateFixedDepositProductControllerDeps } from './create-fixed-deposit-product.ctrl';

/**
 * `#/createfixeddepositproduct` (S4-R023). Port of `views/products/createfixeddepositproduct.html` + CreateFixedDepositProductController.
 */
@Component({
  selector: 'mifos-p-createfixeddepositproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './createfixeddepositproduct.html',
})
export class CreatefixeddepositproductComponent extends LegacyScreen {
  protected readonly controllerFn = CreateFixedDepositProductController;
  protected readonly controllerDeps = CreateFixedDepositProductControllerDeps;
}
