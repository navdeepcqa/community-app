import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { EditTaxComponentController, EditTaxComponentControllerDeps } from './edit-tax-component.ctrl';

/**
 * `#/edittaxcomponent/:taxComponentId` (S4-R046). Port of `views/products/tax/EditTaxComponent.html` + EditTaxComponentController.
 */
@Component({
  selector: 'mifos-p-edit-tax-component',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './edit-tax-component.html',
})
export class EditTaxComponentComponent extends LegacyScreen {
  protected readonly controllerFn = EditTaxComponentController;
  protected readonly controllerDeps = EditTaxComponentControllerDeps;
}
