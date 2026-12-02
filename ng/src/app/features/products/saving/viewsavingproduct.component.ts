import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewSavingProductController, ViewSavingProductControllerDeps } from './view-saving-product.ctrl';

/**
 * `#/viewsavingproduct/:id` (S4-R020). Port of `views/products/viewsavingproduct.html` + ViewSavingProductController.
 */
@Component({
  selector: 'mifos-p-viewsavingproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewsavingproduct.html',
})
export class ViewsavingproductComponent extends LegacyScreen {
  protected readonly controllerFn = ViewSavingProductController;
  protected readonly controllerDeps = ViewSavingProductControllerDeps;
}
