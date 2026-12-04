import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { DepositProductCreateBase } from '../common/deposit-product-create';

/** `#/createfixeddepositproduct` (S4-R023), CreateFixedDepositProductController.js. */
@Component({
  selector: 'mifos-p-createfixeddepositproduct',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './createfixeddepositproduct.html',
})
export class CreatefixeddepositproductComponent extends DepositProductCreateBase {
  protected readonly kind = 'fixeddepositproducts';
}
