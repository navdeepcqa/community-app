import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { DepositProductList } from '../common/deposit-product-screens';

/** `#/fixeddepositproducts` (S4-R021), FixedDepositProductController.js: name filter remembered in `searchCriteria.fdp`. */
@Component({
  selector: 'mifos-p-fixeddepositproducts',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './fixeddepositproducts.html',
})
export class FixeddepositproductsComponent extends DepositProductList {
  protected readonly kind = 'fixeddepositproducts';
  protected readonly criteriaKey = 'fdp';
  readonly FixedDepositsPerPage = 15;
}
