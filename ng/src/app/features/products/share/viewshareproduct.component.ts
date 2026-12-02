import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewShareProductController, ViewShareProductControllerDeps } from './view-share-product.ctrl';

/**
 * `#/viewshareproduct/:id` (S4-R019). Port of `views/products/viewshareproduct.html` + ViewShareProductController.
 */
@Component({
  selector: 'mifos-p-viewshareproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewshareproduct.html',
})
export class ViewshareproductComponent extends LegacyScreen {
  protected readonly controllerFn = ViewShareProductController;
  protected readonly controllerDeps = ViewShareProductControllerDeps;
}
