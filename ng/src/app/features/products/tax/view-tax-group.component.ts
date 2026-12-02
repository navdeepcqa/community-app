import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { ViewTaxGroupController, ViewTaxGroupControllerDeps } from './view-tax-group.ctrl';

/**
 * `#/viewtaxgroup/:taxGroupId` (S4-R049). Port of `views/products/tax/ViewTaxGroup.html` + ViewTaxGroupController.
 */
@Component({
  selector: 'mifos-p-view-tax-group',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './view-tax-group.html',
})
export class ViewTaxGroupComponent extends LegacyScreen {
  protected readonly controllerFn = ViewTaxGroupController;
  protected readonly controllerDeps = ViewTaxGroupControllerDeps;
}
