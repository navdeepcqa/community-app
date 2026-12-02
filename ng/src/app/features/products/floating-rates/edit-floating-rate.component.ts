import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditFloatingRateController, EditFloatingRateControllerDeps } from './edit-floating-rate.ctrl';

/**
 * `#/editfloatingrate/:floatingRateId` (S4-R014). Port of `views/products/floatingrates/EditFloatingRate.html` + EditFloatingRateController.
 */
@Component({
  selector: 'mifos-p-edit-floating-rate',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './edit-floating-rate.html',
})
export class EditFloatingRateComponent extends LegacyScreen {
  protected readonly controllerFn = EditFloatingRateController;
  protected readonly controllerDeps = EditFloatingRateControllerDeps;
}
