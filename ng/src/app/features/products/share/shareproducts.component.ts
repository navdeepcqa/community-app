import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ShareProductController, ShareProductControllerDeps } from './share-product.ctrl';

/**
 * `#/shareproducts` (S4-R016). Port of `views/products/shareproducts.html` + ShareProductController.
 */
@Component({
  selector: 'mifos-p-shareproducts',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './shareproducts.html',
})
export class ShareproductsComponent extends LegacyScreen {
  protected readonly controllerFn = ShareProductController;
  protected readonly controllerDeps = ShareProductControllerDeps;
}
