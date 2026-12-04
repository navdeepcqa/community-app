import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { DepositProductList } from '../common/deposit-product-screens';

/** `#/recurringdepositproducts` (S4-R025), RecurringDepositProductController.js: name filter remembered in `searchCriteria.rdp`. */
@Component({
  selector: 'mifos-p-recurringdepositproducts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './recurringdepositproducts.html',
})
export class RecurringdepositproductsComponent extends DepositProductList {
  protected readonly kind = 'recurringdepositproducts';
  protected readonly criteriaKey = 'rdp';
  readonly RecurringDepositsPerPage = 15;
}
