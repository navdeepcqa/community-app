import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewFloatingRateController, ViewFloatingRateControllerDeps } from './view-floating-rate.ctrl';

/**
 * `#/viewfloatingrate/:floatingRateId` (S4-R013). Port of `views/products/floatingrates/ViewFloatingRate.html` + ViewFloatingRateController.
 */
@Component({
  selector: 'mifos-p-view-floating-rate',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './view-floating-rate.html',
})
export class ViewFloatingRateComponent extends LegacyScreen {
  protected readonly controllerFn = ViewFloatingRateController;
  protected readonly controllerDeps = ViewFloatingRateControllerDeps;
}
