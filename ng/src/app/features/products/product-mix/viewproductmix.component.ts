import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewProductMixController, ViewProductMixControllerDeps } from './view-product-mix.ctrl';

/**
 * `#/viewproductmix/:id` (S4-R039). Port of `views/products/productmix/viewproductmix.html` + ViewProductMixController.
 */
@Component({
  selector: 'mifos-p-viewproductmix',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewproductmix.html',
})
export class ViewproductmixComponent extends LegacyScreen {
  protected readonly controllerFn = ViewProductMixController;
  protected readonly controllerDeps = ViewProductMixControllerDeps;
}
