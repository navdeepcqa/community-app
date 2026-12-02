import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditSavingProductController, EditSavingProductControllerDeps } from './edit-saving-product.ctrl';

/**
 * `#/editsavingproduct/:id` (S4-R005). Port of `views/products/editsavingproduct.html` + EditSavingProductController.
 */
@Component({
  selector: 'mifos-p-editsavingproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editsavingproduct.html',
})
export class EditsavingproductComponent extends LegacyScreen {
  protected readonly controllerFn = EditSavingProductController;
  protected readonly controllerDeps = EditSavingProductControllerDeps;
}
