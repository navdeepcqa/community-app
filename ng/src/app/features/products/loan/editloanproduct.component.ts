import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditLoanProductController, EditLoanProductControllerDeps } from './edit-loan-product.ctrl';

/**
 * `#/editloanproduct/:id` (S4-R003). Port of `views/products/editloanproduct.html` + EditLoanProductController.
 */
@Component({
  selector: 'mifos-p-editloanproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editloanproduct.html',
})
export class EditloanproductComponent extends LegacyScreen {
  protected readonly controllerFn = EditLoanProductController;
  protected readonly controllerDeps = EditLoanProductControllerDeps;
}
