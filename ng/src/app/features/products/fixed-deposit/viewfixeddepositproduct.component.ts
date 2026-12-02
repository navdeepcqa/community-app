import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewFixedDepositProductController, ViewFixedDepositProductControllerDeps } from './view-fixed-deposit-product.ctrl';

/**
 * `#/viewfixeddepositproduct/:productId` (S4-R022). Port of `views/products/viewfixeddepositproduct.html` + ViewFixedDepositProductController.
 */
@Component({
  selector: 'mifos-p-viewfixeddepositproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewfixeddepositproduct.html',
})
export class ViewfixeddepositproductComponent extends LegacyScreen {
  protected readonly controllerFn = ViewFixedDepositProductController;
  protected readonly controllerDeps = ViewFixedDepositProductControllerDeps;
}
