import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewChargeController, ViewChargeControllerDeps } from './view-charge.ctrl';

/**
 * `#/viewcharge/:id` (S4-R008). Port of `views/products/viewcharge.html` + ViewChargeController.
 */
@Component({
  selector: 'mifos-p-viewcharge',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewcharge.html',
})
export class ViewchargeComponent extends LegacyScreen {
  protected readonly controllerFn = ViewChargeController;
  protected readonly controllerDeps = ViewChargeControllerDeps;
}
