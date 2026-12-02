import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateLoanProductController, CreateLoanProductControllerDeps } from './create-loan-product.ctrl';

/**
 * `#/createloanproduct` (S4-R002). Port of `views/products/createloanproduct.html` + CreateLoanProductController.
 */
@Component({
  selector: 'mifos-p-createloanproduct',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './createloanproduct.html',
})
export class CreateloanproductComponent extends LegacyScreen {
  protected readonly controllerFn = CreateLoanProductController;
  protected readonly controllerDeps = CreateLoanProductControllerDeps;
}
