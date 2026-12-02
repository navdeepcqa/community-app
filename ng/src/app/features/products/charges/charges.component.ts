import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ChargeController, ChargeControllerDeps } from './charge.ctrl';

/**
 * `#/charges` (S4-R007). Port of `views/products/charges.html` + ChargeController.
 */
@Component({
  selector: 'mifos-p-charges',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './charges.html',
})
export class ChargesComponent extends LegacyScreen {
  protected readonly controllerFn = ChargeController;
  protected readonly controllerDeps = ChargeControllerDeps;
}
