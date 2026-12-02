import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { AddProductMixController, AddProductMixControllerDeps } from './add-product-mix.ctrl';

/**
 * `#/addproductmix` (S4-R041). Port of `views/products/productmix/addproductmix.html` + AddProductMixController.
 */
@Component({
  selector: 'mifos-p-addproductmix',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './addproductmix.html',
})
export class AddproductmixComponent extends LegacyScreen {
  protected readonly controllerFn = AddProductMixController;
  protected readonly controllerDeps = AddProductMixControllerDeps;
}
