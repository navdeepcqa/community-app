import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { LoanProductController, LoanProductControllerDeps } from './loan-product.ctrl';

/**
 * `#/loanproducts` (S4-R006). Port of `views/products/loanproducts.html` + LoanProductController.
 */
@Component({
  selector: 'mifos-p-loanproducts',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './loanproducts.html',
})
export class LoanproductsComponent extends LegacyScreen {
  protected readonly controllerFn = LoanProductController;
  protected readonly controllerDeps = LoanProductControllerDeps;
}
