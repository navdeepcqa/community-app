import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CollateralController, CollateralControllerDeps } from './collateral.ctrl';

/**
 * `#/collaterals` (S4-R009). Port of `views/products/collaterals.html` + CollateralController.
 */
@Component({
  selector: 'mifos-p-collaterals',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './collaterals.html',
})
export class CollateralsComponent extends LegacyScreen {
  protected readonly controllerFn = CollateralController;
  protected readonly controllerDeps = CollateralControllerDeps;
}
