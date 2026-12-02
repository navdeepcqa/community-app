import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateChargeController, CreateChargeControllerDeps } from './create-charge.ctrl';

/**
 * `#/createcharge` (S4-R033). Port of `views/products/createcharge.html` + CreateChargeController.
 */
@Component({
  selector: 'mifos-p-createcharge',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './createcharge.html',
})
export class CreatechargeComponent extends LegacyScreen {
  protected readonly controllerFn = CreateChargeController;
  protected readonly controllerDeps = CreateChargeControllerDeps;
}
