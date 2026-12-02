import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { SavingProductController, SavingProductControllerDeps } from './saving-product.ctrl';

/**
 * `#/savingproducts` (S4-R015). Port of `views/products/savingproducts.html` + SavingProductController.
 */
@Component({
  selector: 'mifos-p-savingproducts',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './savingproducts.html',
})
export class SavingproductsComponent extends LegacyScreen {
  protected readonly controllerFn = SavingProductController;
  protected readonly controllerDeps = SavingProductControllerDeps;
}
