import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ShareDividendsBase } from './share-dividends';

/** `#/dividends/:productId/` (S4-R051), ShareProductDividendController.js: the product's dividends. */
@Component({
  selector: 'mifos-p-dividendlisting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './dividendlisting.html',
})
export class DividendlistingComponent extends ShareDividendsBase {
  protected dividendKey(): string | null {
    return null;
  }

  routeTo(id: number, status: string | undefined): void {
    this.nav.go('/dividends/' + this.productId() + '/dividend/' + id + '/' + status);
  }
}
