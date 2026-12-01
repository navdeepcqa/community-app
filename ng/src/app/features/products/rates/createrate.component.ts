import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateRateController, CreateRateControllerDeps } from './create-rate.ctrl';

/**
 * `#/createrate` (S4-R056). Port of `views/products/createrate.html` + CreateRateController.
 */
@Component({
  selector: 'mifos-p-createrate',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './createrate.html',
})
export class CreaterateComponent extends LegacyScreen {
  protected readonly controllerFn = CreateRateController;
  protected readonly controllerDeps = CreateRateControllerDeps;
}
