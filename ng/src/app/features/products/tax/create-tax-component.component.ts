import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';
import { CreateTaxComponentController, CreateTaxComponentControllerDeps } from './create-tax-component.ctrl';

/**
 * `#/createtaxcomponent` (S4-R043). Port of `views/products/tax/CreateTaxComponent.html` + CreateTaxComponentController.
 */
@Component({
  selector: 'mifos-p-create-tax-component',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './create-tax-component.html',
})
export class CreateTaxComponentComponent extends LegacyScreen {
  protected readonly controllerFn = CreateTaxComponentController;
  protected readonly controllerDeps = CreateTaxComponentControllerDeps;
}
