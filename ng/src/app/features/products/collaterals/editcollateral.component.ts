import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditCollateralController, EditCollateralControllerDeps } from './edit-collateral.ctrl';

/**
 * `#/editcollateral/:id` (S4-R036). Port of `views/products/editcollateral.html` + EditCollateralController.
 */
@Component({
  selector: 'mifos-p-editcollateral',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './editcollateral.html',
})
export class EditcollateralComponent extends LegacyScreen {
  protected readonly controllerFn = EditCollateralController;
  protected readonly controllerDeps = EditCollateralControllerDeps;
}
