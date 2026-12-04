import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { DepositProductView } from '../common/deposit-product-screens';

/** `#/viewfixeddepositproduct/:productId` (S4-R022), ViewFixedDepositProductController.js. */
@Component({
  selector: 'mifos-p-viewfixeddepositproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewfixeddepositproduct.html',
})
export class ViewfixeddepositproductComponent extends DepositProductView {
  protected readonly kind = 'fixeddepositproducts';
}
