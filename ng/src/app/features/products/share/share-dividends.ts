import { Directive, OnInit, inject, input } from '@angular/core';
import { ShareProduct } from './share-product.model';
import { Dividend, OffsetPaginator, ShareProductsApi } from './share-products.api';
import { FormatService } from '../../../shared/format/format.service';
import { NavigationService } from '../../../core/navigation.service';
import { SearchCriteriaService } from '../../../core/search-criteria.service';

/**
 * Shared part of the dividend screens (ShareProductDividendController.js / ViewShareProductDividendController.js):
 * the product, the remembered filter (`searchCriteria.savingP`) and the dividends paged 10 at a time.
 *
 * Their pager links call `entries.previous()/next()`, a name neither controller defined, so in the original they
 * never page and always render disabled; the templates keep that (static `disabled`, no click handler).
 */
@Directive()
export abstract class ShareDividendsBase implements OnInit {
  readonly productId = input<string | null>(null);
  protected readonly api = inject(ShareProductsApi);
  protected readonly nav = inject(NavigationService);
  private readonly criteria = inject(SearchCriteriaService);
  private readonly fmt = inject(FormatService);

  shareproduct: ShareProduct | null = null;
  dividendTransactions: OffsetPaginator<Dividend> | null = null;
  filterText = '';

  /** The dividend whose rows are listed (none for the product's dividend list). */
  protected abstract dividendKey(): string | null;

  ngOnInit(): void {
    this.api.get(this.productId()).subscribe((data) => (this.shareproduct = data));
    // `if (!sc.savingP) sc.savingP = null` without saving; the fetch below saves the criteria anyway.
    this.filterText = this.criteria.read('savingP');
    this.dividendTransactions = new OffsetPaginator<Dividend>((offset, limit, done) => {
      this.api
        .dividends(this.productId(), this.dividendKey(), { offset, limit, locale: this.fmt.localeCode, dateFormat: this.fmt.dateFormat })
        .subscribe((page) => done(page));
    }, 10);
  }

  onFilter(): void {
    this.criteria.write('savingP', this.filterText);
  }
}
