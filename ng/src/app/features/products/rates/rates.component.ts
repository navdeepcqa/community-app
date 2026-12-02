import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { RateController, RateControllerDeps } from './rate.ctrl';

/**
 * `#/rates` (S4-R055). Port of `views/products/rates.html` + RateController.
 */
@Component({
  selector: 'mifos-p-rates',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './rates.html',
})
export class RatesComponent extends LegacyScreen {
  protected readonly controllerFn = RateController;
  protected readonly controllerDeps = RateControllerDeps;
}
