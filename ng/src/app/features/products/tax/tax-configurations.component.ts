import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';

/** `#/taxconfiguration` (S4-R042): links to tax components and tax groups (views/products/tax/TaxConfigurations.html). */
@Component({
  selector: 'mifos-p-tax-configurations',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './tax-configurations.html',
})
export class TaxConfigurationsComponent {}
