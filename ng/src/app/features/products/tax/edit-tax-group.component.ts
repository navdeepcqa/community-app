import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditTaxGroupController, EditTaxGroupControllerDeps } from './edit-tax-group.ctrl';

/**
 * `#/edittaxgroup/:taxGroupId` (S4-R050). Port of `views/products/tax/EditTaxGroup.html` + EditTaxGroupController.
 */
@Component({
  selector: 'mifos-p-edit-tax-group',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './edit-tax-group.html',
})
export class EditTaxGroupComponent extends LegacyScreen {
  protected readonly controllerFn = EditTaxGroupController;
  protected readonly controllerDeps = EditTaxGroupControllerDeps;
}
