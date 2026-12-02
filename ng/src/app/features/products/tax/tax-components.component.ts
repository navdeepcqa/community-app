import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { TaxComponentController, TaxComponentControllerDeps } from './tax-component.ctrl';

/**
 * `#/taxcomponents` (S4-R044). Port of `views/products/tax/TaxComponents.html` + TaxComponentController.
 */
@Component({
  selector: 'mifos-p-tax-components',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './tax-components.html',
})
export class TaxComponentsComponent extends LegacyScreen {
  protected readonly controllerFn = TaxComponentController;
  protected readonly controllerDeps = TaxComponentControllerDeps;
}
