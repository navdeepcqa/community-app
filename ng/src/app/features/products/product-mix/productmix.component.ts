import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ProductMixController, ProductMixControllerDeps } from './product-mix.ctrl';

/**
 * `#/productmix` (S4-R038). Port of `views/products/productmix/productmix.html` + ProductMixController.
 */
@Component({
  selector: 'mifos-p-productmix',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './productmix.html',
})
export class ProductmixComponent extends LegacyScreen {
  protected readonly controllerFn = ProductMixController;
  protected readonly controllerDeps = ProductMixControllerDeps;
}
