import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewCollateralController, ViewCollateralControllerDeps } from './view-collateral.ctrl';

/**
 * `#/viewcollateral/:id` (S4-R010). Port of `views/products/viewcollateral.html` + ViewCollateralController.
 */
@Component({
  selector: 'mifos-p-viewcollateral',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './viewcollateral.html',
})
export class ViewcollateralComponent extends LegacyScreen {
  protected readonly controllerFn = ViewCollateralController;
  protected readonly controllerDeps = ViewCollateralControllerDeps;
}
