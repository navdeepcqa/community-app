import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewLoanProductController, ViewLoanProductControllerDeps } from './view-loan-product.ctrl';

/**
 * `#/viewloanproduct/:id` (S4-R032). Port of `views/products/viewloanproduct.html` + ViewLoanProductController.
 */
@Component({
  selector: 'mifos-p-viewloanproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewloanproduct.html',
})
export class ViewloanproductComponent extends LegacyScreen {
  protected readonly controllerFn = ViewLoanProductController;
  protected readonly controllerDeps = ViewLoanProductControllerDeps;
}
