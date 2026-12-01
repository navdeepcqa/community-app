import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateCollateralController, CreateCollateralControllerDeps } from './create-collateral.ctrl';

/**
 * `#/createcollateral` (S4-R034). Port of `views/products/createcollateral.html` + CreateCollateralController.
 */
@Component({
  selector: 'mifos-p-createcollateral',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './createcollateral.html',
})
export class CreatecollateralComponent extends LegacyScreen {
  protected readonly controllerFn = CreateCollateralController;
  protected readonly controllerDeps = CreateCollateralControllerDeps;
}
