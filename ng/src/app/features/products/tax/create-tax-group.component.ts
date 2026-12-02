import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateTaxGroupController, CreateTaxGroupControllerDeps } from './create-tax-group.ctrl';

/**
 * `#/createtaxgroup` (S4-R047). Port of `views/products/tax/CreateTaxGroup.html` + CreateTaxGroupController.
 */
@Component({
  selector: 'mifos-p-create-tax-group',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './create-tax-group.html',
})
export class CreateTaxGroupComponent extends LegacyScreen {
  protected readonly controllerFn = CreateTaxGroupController;
  protected readonly controllerDeps = CreateTaxGroupControllerDeps;
}
