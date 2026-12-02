import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateFloatingRateController, CreateFloatingRateControllerDeps } from './create-floating-rate.ctrl';

/**
 * `#/createfloatingrate` (S4-R012). Port of `views/products/floatingrates/CreateFloatingRate.html` + CreateFloatingRateController.
 */
@Component({
  selector: 'mifos-p-create-floating-rate',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './create-floating-rate.html',
})
export class CreateFloatingRateComponent extends LegacyScreen {
  protected readonly controllerFn = CreateFloatingRateController;
  protected readonly controllerDeps = CreateFloatingRateControllerDeps;
}
