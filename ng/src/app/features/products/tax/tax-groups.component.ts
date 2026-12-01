import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { TaxGroupController, TaxGroupControllerDeps } from './tax-group.ctrl';

/**
 * `#/taxgroups` (S4-R048). Port of `views/products/tax/TaxGroups.html` + TaxGroupController.
 */
@Component({
  selector: 'mifos-p-tax-groups',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './tax-groups.html',
})
export class TaxGroupsComponent extends LegacyScreen {
  protected readonly controllerFn = TaxGroupController;
  protected readonly controllerDeps = TaxGroupControllerDeps;
}
