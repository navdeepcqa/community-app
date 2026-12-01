import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditRateController, EditRateControllerDeps } from './edit-rate.ctrl';

/**
 * `#/editrate/:rateId` (S4-R058). Port of `views/products/editrate.html` + EditRateController.
 */
@Component({
  selector: 'mifos-p-editrate',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editrate.html',
})
export class EditrateComponent extends LegacyScreen {
  protected readonly controllerFn = EditRateController;
  protected readonly controllerDeps = EditRateControllerDeps;
}
