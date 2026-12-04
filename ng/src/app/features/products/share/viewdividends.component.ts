import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PRODUCT_UI_IMPORTS } from '../common/product-ui';
import { ShareDividendsBase } from './share-dividends';

/**
 * `#/dividends/:productId/dividend/:dividendId/:status` (S4-R052), ViewShareProductDividendController.js: the
 * dividend's per-account rows and "Post dividends" (approve) unless it is already approved or posted.
 */
@Component({
  selector: 'mifos-p-viewdividends',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: PRODUCT_UI_IMPORTS,
  templateUrl: './viewdividends.html',
})
export class ViewdividendsComponent extends ShareDividendsBase {
  readonly dividendId = input<string | null>(null);
  readonly status = input<string | null>(null);

  get isdividendPosted(): boolean {
    const status = this.status();
    return !!status && (status == 'Dividend Approved' || status == 'Dividend Posted');
  }

  protected dividendKey(): string | null {
    return this.dividendId();
  }

  postDividends(): void {
    this.api.approveDividend(this.productId(), this.dividendId()).subscribe(() => this.nav.go('/dividends/' + this.productId()));
  }
}
