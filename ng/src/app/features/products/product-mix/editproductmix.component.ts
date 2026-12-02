import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewProductMixController, ViewProductMixControllerDeps } from './view-product-mix.ctrl';

/**
 * `#/editproductmix/:id` (S4-R040). Port of `views/products/productmix/editproductmix.html` + ViewProductMixController.
 */
@Component({
  selector: 'mifos-p-editproductmix',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editproductmix.html',
})
export class EditproductmixComponent extends LegacyScreen {
  protected readonly controllerFn = ViewProductMixController;
  protected readonly controllerDeps = ViewProductMixControllerDeps;
}
