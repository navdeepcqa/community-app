import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditChargeController, EditChargeControllerDeps } from './edit-charge.ctrl';

/**
 * `#/editcharge/:id` (S4-R035). Port of `views/products/editcharge.html` + EditChargeController.
 */
@Component({
  selector: 'mifos-p-editcharge',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editcharge.html',
})
export class EditchargeComponent extends LegacyScreen {
  protected readonly controllerFn = EditChargeController;
  protected readonly controllerDeps = EditChargeControllerDeps;
}
