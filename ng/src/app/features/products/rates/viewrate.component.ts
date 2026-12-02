import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewRateController, ViewRateControllerDeps } from './view-rate.ctrl';

/**
 * `#/viewrate/:rateId` (S4-R057). Port of `views/products/viewrate.html` + ViewRateController.
 */
@Component({
  selector: 'mifos-p-viewrate',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewrate.html',
})
export class ViewrateComponent extends LegacyScreen {
  protected readonly controllerFn = ViewRateController;
  protected readonly controllerDeps = ViewRateControllerDeps;
}
