import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditShareProductController, EditShareProductControllerDeps } from './edit-share-product.ctrl';

/**
 * `#/editshareproduct/:id` (S4-R018). Port of `views/products/editshareproduct.html` + EditShareProductController.
 */
@Component({
  selector: 'mifos-p-editshareproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editshareproduct.html',
})
export class EditshareproductComponent extends LegacyScreen {
  protected readonly controllerFn = EditShareProductController;
  protected readonly controllerDeps = EditShareProductControllerDeps;
}
