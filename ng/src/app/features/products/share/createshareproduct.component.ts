import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateShareProductController, CreateShareProductControllerDeps } from './create-share-product.ctrl';

/**
 * `#/createshareproduct` (S4-R017). Port of `views/products/createshareproduct.html` + CreateShareProductController.
 */
@Component({
  selector: 'mifos-p-createshareproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './createshareproduct.html',
})
export class CreateshareproductComponent extends LegacyScreen {
  protected readonly controllerFn = CreateShareProductController;
  protected readonly controllerDeps = CreateShareProductControllerDeps;
}
