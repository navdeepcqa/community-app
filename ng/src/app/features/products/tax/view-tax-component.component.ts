import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewTaxComponentController, ViewTaxComponentControllerDeps } from './view-tax-component.ctrl';

/**
 * `#/viewtaxcomponent/:taxComponentId` (S4-R045). Port of `views/products/tax/ViewTaxComponent.html` + ViewTaxComponentController.
 */
@Component({
  selector: 'mifos-p-view-tax-component',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './view-tax-component.html',
})
export class ViewTaxComponentComponent extends LegacyScreen {
  protected readonly controllerFn = ViewTaxComponentController;
  protected readonly controllerDeps = ViewTaxComponentControllerDeps;
}
