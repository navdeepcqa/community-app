import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateSavingProductController, CreateSavingProductControllerDeps } from './create-saving-product.ctrl';

/**
 * `#/createsavingproduct` (S4-R004). Port of `views/products/createsavingproduct.html` + CreateSavingProductController.
 */
@Component({
  selector: 'mifos-p-createsavingproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './createsavingproduct.html',
})
export class CreatesavingproductComponent extends LegacyScreen {
  protected readonly controllerFn = CreateSavingProductController;
  protected readonly controllerDeps = CreateSavingProductControllerDeps;
}
