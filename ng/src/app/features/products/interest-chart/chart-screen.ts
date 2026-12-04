import { Directive, inject, input } from '@angular/core';
import { ProductDialogs } from '../common/product-ui';
import { DepositProductsApi, depositKind } from '../common/deposit-products.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';

/**
 * Route inputs and breadcrumb links of the interest rate chart screens
 * (`…/:productId/:productName/:productType`, productType `fixeddepositproduct` or `recurringdepositproduct`).
 */
@Directive()
export abstract class ChartScreen {
  readonly productId = input<string | null>(null);
  readonly productName = input<string | null>(null);
  readonly productType = input<string | null>(null);
  protected readonly api = inject(DepositProductsApi);
  protected readonly nav = inject(NavigationService);
  protected readonly dialogs = inject(ProductDialogs);
  protected readonly fmt = inject(FormatService);

  get productsLink(): string {
    const kind = depositKind(this.productType());
    return kind ?? '';
  }

  get viewProductLink(): string {
    const kind = depositKind(this.productType());
    return kind ? 'view' + kind.replace(/s$/, '') : '';
  }

  /** Back to the product's chart list. */
  protected chartsPath(): string {
    return '/interestratecharts/' + this.productId() + '/' + this.productName() + '/' + this.productType();
  }
}
