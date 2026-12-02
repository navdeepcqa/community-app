import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { FloatingRatesController, FloatingRatesControllerDeps } from './floating-rates.ctrl';

/**
 * `#/floatingrates` (S4-R011). Port of `views/products/floatingrates/FloatingRates.html` + FloatingRatesController.
 */
@Component({
  selector: 'mifos-p-floating-rates',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './floating-rates.html',
})
export class FloatingRatesComponent extends LegacyScreen {
  protected readonly controllerFn = FloatingRatesController;
  protected readonly controllerDeps = FloatingRatesControllerDeps;
}
