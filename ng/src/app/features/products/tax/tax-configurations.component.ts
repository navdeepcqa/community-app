import { Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { LegacyScreen } from '../legacy-screen';
import { PRODUCT_IMPORTS } from '../product-imports';

/**
 * `#/taxconfiguration` (S4-R042). Port of `views/products/tax/TaxConfigurations.html`.
 */
@Component({
  selector: 'mifos-p-tax-configurations',
  standalone: true,
  preserveWhitespaces: true,
  schemas: [NO_ERRORS_SCHEMA],
  imports: PRODUCT_IMPORTS,
  templateUrl: './tax-configurations.html',
})
export class TaxConfigurationsComponent extends LegacyScreen {
  protected readonly controllerFn = (): void => undefined;
  protected readonly controllerDeps: string[] = [];
}
